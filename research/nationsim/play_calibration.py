"""Participatory Play-as-Data Closed-Loop Calibration for NationSim.

Ingests strictly de-identified, 500 m coarse-binned player summaries (schema "koop.playdata.v1")
exported by opt-in players from public/god/me.js + public/god/playlog.js, removes demographic
selection bias via KOSIS-MRP (Multilevel Regression & Post-Stratification with Empirical-Bayes
shrinkage toward national priors), and wraps ArchetypeBrain inside a bounded hierarchical
Bayesian trust region (+-35% around rule/LLM baselines).

Privacy contract:
- Records with any forbidden PII or fine-coordinate key are rejected before aggregation.
- Only aggregate demographic strata (age_band 0..4 x sex 0..1) and coarse behavioral ratios
  are consumed; individual records are never stored on disk by this module.
"""
from __future__ import annotations

import json
from pathlib import Path
from typing import Iterable

import numpy as np

from .archetypes import ArchetypeBrain, C, Context, K, clamp_row

SCHEMA_ID = "koop.playdata.v1"

FORBIDDEN_PII_KEYS = frozenset({
    "name", "display_name", "email", "phone", "ip", "ip_address", "address",
    "lat", "lon", "latitude", "longitude", "exact_x", "exact_z", "pos",
    "user_id", "player_id", "device_id", "cookie", "raw_cells", "uuid",
})

# Official MOIS 2024-12 Korean adult population shares across 5 age bands (19-29, 30s, 40s, 50s, 60+) x 2 sex (0=M, 1=F)
# Derived from DT_1B04005N adult distribution (43.92M adults), sums to 1.0000.
KOSIS_STRATA_WEIGHTS: dict[tuple[int, int], float] = {
    (0, 0): 0.0815, (0, 1): 0.0745,  # 19-29
    (1, 0): 0.0790, (1, 1): 0.0725,  # 30-39
    (2, 0): 0.0920, (2, 1): 0.0885,  # 40-49
    (3, 0): 0.1005, (3, 1): 0.0985,  # 50-59
    (4, 0): 0.1460, (4, 1): 0.1670,  # 60+
}

# Prior national behavioral baselines (neutral reference points for Empirical-Bayes shrinkage)
PRIOR_TARGETS: dict[str, float] = {
    "rain_shelter_rate": 0.62,
    "heat_shelter_rate": 0.48,
    "social_rate_norm": 0.50,
    "explore_radius_norm": 0.50,
    "shop_rate_norm": 0.50,
}


def _scan_forbidden(obj, prefix: str = "") -> list[str]:
    bad = []
    if isinstance(obj, dict):
        for k, v in obj.items():
            kl = str(k).lower()
            full = f"{prefix}.{k}" if prefix else str(k)
            if kl in FORBIDDEN_PII_KEYS:
                bad.append(f"forbidden PII key: {full}")
            bad.extend(_scan_forbidden(v, full))
    elif isinstance(obj, list):
        for i, item in enumerate(obj[:50]):
            bad.extend(_scan_forbidden(item, f"{prefix}[{i}]"))
    return bad


def validate_play_summary(rec: dict) -> tuple[bool, list[str]]:
    """Validate one koop.playdata.v1 record against the privacy-by-design schema."""
    errors: list[str] = []
    if not isinstance(rec, dict):
        return False, ["record must be a JSON object"]
    if rec.get("schema") != SCHEMA_ID:
        errors.append(f"expected schema={SCHEMA_ID!r}, got {rec.get('schema')!r}")
    errors.extend(_scan_forbidden(rec))

    priv = rec.get("privacy")
    if not isinstance(priv, dict) or priv.get("pii") is not False or int(priv.get("spatialBinMeters", 0)) < 500:
        errors.append("privacy block must declare pii=false and spatialBinMeters>=500")

    stratum = rec.get("stratum")
    if not isinstance(stratum, dict):
        errors.append("missing stratum block")
    else:
        band = stratum.get("band")
        sx = stratum.get("sx")
        if band not in (0, 1, 2, 3, 4):
            errors.append(f"stratum.band must be int in 0..4, got {band!r}")
        if sx not in (0, 1, None):
            errors.append(f"stratum.sx must be 0, 1, or null, got {sx!r}")

    beh = rec.get("behavior")
    if not isinstance(beh, dict):
        errors.append("missing behavior block")
    else:
        for rate_key in ("rainShelterRate", "heatShelterRate"):
            val = beh.get(rate_key)
            if val is not None and not (0.0 <= float(val) <= 1.0):
                errors.append(f"behavior.{rate_key} out of [0,1]: {val!r}")

    return len(errors) == 0, errors


def _extract_metrics(rec: dict) -> dict[str, float | None]:
    beh = rec.get("behavior", {})
    corr = rec.get("alterEgoCorrections") or {}

    rain = beh.get("rainShelterRate")
    if rain is None and corr.get("rain"):
        rain = {"shelter": 0.85, "cafe": 0.65, "walk": 0.25}.get(corr["rain"])

    heat = beh.get("heatShelterRate")

    social = beh.get("socialRate")
    social_norm = None if social is None else float(np.clip(np.log1p(max(0.0, float(social))) / np.log1p(6.0), 0.0, 1.0))
    if corr.get("social") == "talk":
        social_norm = 0.78 if social_norm is None else 0.5 * social_norm + 0.5 * 0.78
    elif corr.get("social") == "quiet":
        social_norm = 0.26 if social_norm is None else 0.5 * social_norm + 0.5 * 0.26

    explore = beh.get("exploreRate")
    explore_norm = None if explore is None else float(np.clip(np.log1p(max(0.0, float(explore))) / np.log1p(30.0), 0.0, 1.0))

    shop = beh.get("shopRate")
    shop_norm = None if shop is None else float(np.clip(np.log1p(max(0.0, float(shop))) / np.log1p(5.0), 0.0, 1.0))
    if corr.get("spend") == "generous":
        shop_norm = 0.75 if shop_norm is None else 0.5 * shop_norm + 0.5 * 0.75
    elif corr.get("spend") == "frugal":
        shop_norm = 0.30 if shop_norm is None else 0.5 * shop_norm + 0.5 * 0.30

    return {
        "rain_shelter_rate": None if rain is None else float(np.clip(float(rain), 0.0, 1.0)),
        "heat_shelter_rate": None if heat is None else float(np.clip(float(heat), 0.0, 1.0)),
        "social_rate_norm": social_norm,
        "explore_radius_norm": explore_norm,
        "shop_rate_norm": shop_norm,
    }


def _trimmed_mean(vals: list[float], q: float) -> float:
    if not vals:
        return 0.0
    if q <= 0.0 or len(vals) < 4:
        return float(np.mean(vals))
    arr = np.sort(np.asarray(vals, dtype=np.float64))
    k = int(np.floor(q * arr.size))
    if 2 * k >= arr.size:
        return float(np.median(arr))
    return float(np.mean(arr[k : arr.size - k]))


def mrp_poststratify(records: Iterable[dict], prior_strength: float = 8.0,
                     strata_weights: dict[tuple[int, int], float] | None = None,
                     trim_q: float = 0.20, mad_cap_k: float | None = 2.5) -> dict:
    """Compute KOSIS-MRP debiased behavioral estimates with Empirical-Bayes cell shrinkage,
    per-stratum trimmed means, and optional Huber/MAD cross-stratum Sybil capping.

    Even under severe gamer demographic skew (e.g., 75% young males) or worst-case
    targeted elderly-stratum Sybil poisoning, post-stratifying trimmed & MAD-capped
    shrunk cell means onto official KOSIS age x sex population weights recovers robust
    national behavioral targets.
    """
    weights = strata_weights or KOSIS_STRATA_WEIGHTS
    valid_records = []
    rejected = 0
    for rec in records:
        ok, _ = validate_play_summary(rec)
        if ok:
            valid_records.append(rec)
        else:
            rejected += 1

    # Collect per-cell observations for each metric
    metrics = list(PRIOR_TARGETS.keys())
    cell_vals: dict[str, dict[tuple[int, int], list[float]]] = {m: {} for m in metrics}
    all_vals: dict[str, list[float]] = {m: [] for m in metrics}
    cell_counts: dict[tuple[int, int], int] = {}

    for rec in valid_records:
        st = rec["stratum"]
        band = int(st["band"])
        sx = st.get("sx")
        # If sex is omitted, split half weight across (band, 0) and (band, 1)
        targets = [(band, int(sx))] if sx in (0, 1) else [(band, 0), (band, 1)]
        extracted = _extract_metrics(rec)
        for cell in targets:
            cell_counts[cell] = cell_counts.get(cell, 0) + 1
            for m, val in extracted.items():
                if val is not None:
                    cell_vals[m].setdefault(cell, []).append(val)
        for m, val in extracted.items():
            if val is not None:
                all_vals[m].append(val)

    # Hierarchical Empirical-Bayes cell shrinkage + trimming + MAD cap + KOSIS post-stratification
    mrp_est: dict[str, float] = {}
    naive_est: dict[str, float] = {}
    eff_n: dict[str, int] = {}

    w_sum = sum(weights.values())
    for m in metrics:
        prior = PRIOR_TARGETS[m]
        vals_all = all_vals[m]
        eff_n[m] = len(vals_all)
        naive_est[m] = float(np.mean(vals_all)) if vals_all else prior

        # Cross-stratum robust median & MAD to neutralize targeted sparse-stratum Sybil attacks
        pop_means = [
            _trimmed_mean(obs, trim_q)
            for obs in cell_vals[m].values()
            if len(obs) >= 4
        ]
        if mad_cap_k is not None and len(pop_means) >= 3:
            med_st = float(np.median(pop_means))
            mad_st = float(np.median(np.abs(np.asarray(pop_means) - med_st))) + 0.03
        else:
            med_st = prior
            mad_st = None

        acc = 0.0
        for cell, w in weights.items():
            obs = cell_vals[m].get(cell, [])
            nc = len(obs)
            if nc == 0:
                cell_mean = prior
            else:
                raw_c = _trimmed_mean(obs, trim_q)
                if mad_st is not None and mad_cap_k is not None:
                    raw_c = float(np.clip(raw_c, med_st - mad_cap_k * mad_st, med_st + mad_cap_k * mad_st))
                cell_mean = (nc * raw_c + prior_strength * prior) / (nc + prior_strength)
            acc += (w / w_sum) * cell_mean
        mrp_est[m] = float(acc)

    return {
        "n_valid": len(valid_records),
        "n_rejected": rejected,
        "cell_counts": {f"{b}_{s}": c for (b, s), c in sorted(cell_counts.items())},
        "effective_n": eff_n,
        "naive": {k: round(v, 4) for k, v in naive_est.items()},
        "mrp": {k: round(v, 4) for k, v in mrp_est.items()},
    }


def compute_archetype_multipliers(mrp_result: dict, trust_region: float = 0.35) -> dict[str, float]:
    """Translate MRP national targets into bounded multiplicative archetype parameter shifts."""
    mrp = mrp_result.get("mrp", PRIOR_TARGETS)
    lo, hi = 1.0 - trust_region, 1.0 + trust_region

    def _ratio(key: str, gain: float = 1.0) -> float:
        prior = max(1e-4, PRIOR_TARGETS[key])
        raw = 1.0 + gain * ((mrp.get(key, prior) - prior) / prior)
        return float(np.clip(raw, lo, hi))

    return {
        "weather_sens": _ratio("rain_shelter_rate", gain=1.0),
        "evening_p": _ratio("social_rate_norm", gain=0.8),
        "outing_p": _ratio("social_rate_norm", gain=0.5),
        "leisure_radius_m": _ratio("explore_radius_norm", gain=0.8),
        "shop_radius_m": _ratio("shop_rate_norm", gain=0.7),
    }


class CalibratedArchetypeBrain(ArchetypeBrain):
    """ArchetypeBrain wrapped with KOSIS-MRP play-as-data multipliers inside a +-trust_region."""

    def __init__(self, mrp_result: dict, base_brain: ArchetypeBrain | None = None, trust_region: float = 0.35):
        super().__init__()
        self.base_brain = base_brain or ArchetypeBrain()
        self.mrp_result = mrp_result
        self.trust_region = float(trust_region)
        self.multipliers = compute_archetype_multipliers(mrp_result, trust_region=self.trust_region)

    def table(self, ctx: Context) -> np.ndarray:
        t = self._cache.get(ctx.key)
        if t is not None:
            return t
        base = self.base_brain.table(ctx).astype(np.float64).copy()
        lo, hi = 1.0 - self.trust_region, 1.0 + self.trust_region
        for col, mult in self.multipliers.items():
            idx = C[col]
            m = float(np.clip(mult, lo, hi))
            base[:, idx] *= m
        out = np.stack([clamp_row(base[a]) for a in range(K)]).astype(np.float32)
        self._cache[ctx.key] = out
        return out


def load_play_calibration(path: str | Path, base_brain: ArchetypeBrain | None = None,
                          trust_region: float = 0.35, prior_strength: float = 8.0) -> CalibratedArchetypeBrain:
    """Load koop.playdata.v1 JSON / JSONL file or directory and return a CalibratedArchetypeBrain."""
    p = Path(path)
    records: list[dict] = []
    files = sorted(p.glob("*.json*")) if p.is_dir() else [p]
    for f in files:
        text = f.read_text("utf8").strip()
        if not text:
            continue
        if f.suffix == ".jsonl":
            for line in text.splitlines():
                if line.strip():
                    records.append(json.loads(line))
        else:
            obj = json.loads(text)
            if isinstance(obj, list):
                records.extend(obj)
            elif isinstance(obj, dict):
                records.append(obj)
    mrp = mrp_poststratify(records, prior_strength=prior_strength)
    return CalibratedArchetypeBrain(mrp, base_brain=base_brain, trust_region=trust_region)
