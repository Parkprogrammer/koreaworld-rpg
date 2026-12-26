#!/usr/bin/env python3
"""Zero-Copy 51M Extension Builder for KO-Personas (Behavioral SWM + Narrative Plan + Prose).

Follows the exact province-streaming architecture (sido 0..16, Zstd level 3,
<= 1,000,000-row batches, gc.collect() per province, peak RAM < 2 GB, keyed
strictly by agent_id uint32 0..N-1) without modifying any of the 5 core
KO-Personas Parquet modules.

Outputs written inside --dir:
1. ext_behavioral_swm.parquet (22 columns, Zstd level 3):
   - agent_id (uint32)
   - Bounded rationality (2-decimal quantized float32):
     loss_aversion_lambda [1.40, 3.20], status_quo_bias [0.15, 0.95],
     decoy_sensitivity [0.10, 0.85], present_bias_beta [0.55, 0.98],
     social_desirability_bias [0.05, 0.75]
   - housing_type_id (uint8, 0..4; forbids 4=원룸고시원 for hh_size>1 or owner/other)
   - dsr_ratio (float32, 3-decimal, [0.0, 0.65]; strictly 0.0 for minors/non-earners)
   - hobby_mask_clean (uint32, 2-3 valid age/income/marital-guarded bits)
   - career_goal_id (uint8, coherent with stage/tenure/household)
   - skill_mask (uint32, 2 valid bits indexing SKILL_CATALOG_32)
   - civic_role_id (uint8, 0..5 PIANO 6 roles)
   - KMP 2024/2025 (2-decimal quantized float32 in [0.0, 1.0], 2024 <= 2025):
     digital_ai_2024, digital_ai_2025, shortform_2024, shortform_2025
   - Pre-sim behavioral history codes: hist_code_0..5 (uint8)
     order: [spending, housing, commute, civic, media, micro_econ]
2. ext_narrative_plan.parquet (10 columns, ultra-lean ~8-12 B/row at scale):
   - agent_id (uint32), narrative_seed (uint32), voice_style_id (uint8),
     life_stage_id (uint8), work_frame_id (uint8), daily_rhythm_id (uint8),
     civic_stance_id (uint8), hobby_primary_id (uint8), hobby_secondary_id (uint8),
     local_flavor_id (uint8)
3. showcase_prose_ko.parquet:
   - Stratified preview across 17 sidos x 7 age bands, ordered by agent_id,
     with key joined fields + 3 Nemotron-style Korean prose columns.
4. Optional --materialize-prose:
   - Province-sharded ext_prose_ko/sido_00.parquet .. sido_16.parquet covering
     100% of rows with (agent_id, sido_id, persona, professional_persona,
     daily_civic_persona), Zstd level 3.
5. ext_swm_narrative_manifest.json:
   - Exact measured run bytes/rows/SHA-256 + honest estimated 51,217,221-row
     GB projections for Compact Modular Mode vs Full Materialized-Prose Mode,
     plus all lookup catalogs.

Self-contained --smoke-n <N> mode builds synthetic 5 core KO-Personas Parquet
modules (exact 67-column schema, intentionally injecting core v1.1 edge cases)
and runs the identical zero-copy pipeline over them for fast offline CI tests.
"""
from __future__ import annotations

import argparse
import gc
import hashlib
import json
import sys
import time
from pathlib import Path
from typing import Any

import numpy as np

SCRIPTS_DIR = Path(__file__).resolve().parent
REPO = SCRIPTS_DIR.parent
if str(SCRIPTS_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPTS_DIR))

from render_ko_personas_prose import (
    BEHAVIORAL_HISTORY_ACTIONS,
    BEHAVIORAL_HISTORY_DOMAINS,
    CAREER_GOAL_CATALOG,
    CIVIC_ROLES,
    COMMUTE_MODES,
    EDU_NAMES,
    GIVEN_NAMES_BUCKETS,
    GIVEN_NAMES_FLAT,
    HOBBY_TAGS,
    HOUSING_TENURES,
    HOUSING_TYPES,
    KSCO_NAMES,
    KSIC_CODES,
    KSIC_KR,
    LFP_NAMES,
    LIFE_STAGES,
    MARITAL_NAMES,
    PROVS,
    SKILL_CATALOG_32,
    SURNAMES_TOP40,
    VOICE_STYLES,
    render_persona_prose,
)

TARGET_51M_ROWS = 51_217_221
WRITE_CHUNK = 1_000_000
PROSE_RENDER_CHUNK = 50_000

# Provincial shares for synthetic smoke mode (MOIS 2024-12 approximation, sums to 1.0)
SMOKE_SIDO_WEIGHTS = np.array([
    0.182, 0.064, 0.046, 0.059, 0.028, 0.028, 0.021, 0.008,
    0.268, 0.030, 0.031, 0.042, 0.034, 0.035, 0.050, 0.061, 0.013,
], dtype=np.float64)

SMOKE_DISTRICTS: tuple[str, ...] = (
    "서울-종로구", "서울-강남구", "서울-송파구", "서울-마포구", "서울-노원구",
    "부산-해운대구", "부산-부산진구", "대구-수성구", "인천-연수구", "광주-서구",
    "대전-유성구", "울산-남구", "세종-세종시", "경기-수원시", "경기-성남시",
    "경기-용인시", "강원-춘천시", "충북-청주시", "충남-천안시", "전북-전주시",
    "전남-순천시", "경북-포항시", "경남-창원시", "제주-제주시",
)

SMOKE_SIDO_TO_DISTS: dict[int, list[int]] = {
    0: [0, 1, 2, 3, 4],
    1: [5, 6],
    2: [7],
    3: [8],
    4: [9],
    5: [10],
    6: [11],
    7: [12],
    8: [13, 14, 15],
    9: [16],
    10: [17],
    11: [18],
    12: [19],
    13: [20],
    14: [21],
    15: [22],
    16: [23],
}


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def hamilton_apportion(weights: np.ndarray, total: int, min_quota: int = 0) -> np.ndarray:
    n = len(weights)
    quotas = np.full(n, min_quota, dtype=np.int64)
    rem_total = int(total) - min_quota * n
    if rem_total <= 0:
        return quotas
    w = np.maximum(weights.astype(np.float64), 0.0)
    s = float(w.sum())
    if s <= 0.0:
        w = np.ones(n, dtype=np.float64)
        s = float(n)
    exact = (w / s) * rem_total
    floors = np.floor(exact).astype(np.int64)
    quotas += floors
    leftover = rem_total - int(floors.sum())
    if leftover > 0:
        fracs = exact - floors
        order = np.argsort(-fracs, kind="mergesort")
        quotas[order[:leftover]] += 1
    return quotas


def _popcount32(arr: np.ndarray) -> np.ndarray:
    v = arr.astype(np.uint32, copy=True)
    v = v - ((v >> np.uint32(1)) & np.uint32(0x55555555))
    v = (v & np.uint32(0x33333333)) + ((v >> np.uint32(2)) & np.uint32(0x33333333))
    v = (v + (v >> np.uint32(4))) & np.uint32(0x0F0F0F0F)
    return ((v * np.uint32(0x01010101)) >> np.uint32(24)).astype(np.uint8)


def _schemas():
    import pyarrow as pa  # type: ignore

    swm_schema = pa.schema([
        ("agent_id", pa.uint32()),
        ("loss_aversion_lambda", pa.float32()),
        ("status_quo_bias", pa.float32()),
        ("decoy_sensitivity", pa.float32()),
        ("present_bias_beta", pa.float32()),
        ("social_desirability_bias", pa.float32()),
        ("housing_type_id", pa.uint8()),
        ("dsr_ratio", pa.float32()),
        ("hobby_mask_clean", pa.uint32()),
        ("career_goal_id", pa.uint8()),
        ("skill_mask", pa.uint32()),
        ("civic_role_id", pa.uint8()),
        ("digital_ai_2024", pa.float32()),
        ("digital_ai_2025", pa.float32()),
        ("shortform_2024", pa.float32()),
        ("shortform_2025", pa.float32()),
        ("hist_code_0", pa.uint8()),
        ("hist_code_1", pa.uint8()),
        ("hist_code_2", pa.uint8()),
        ("hist_code_3", pa.uint8()),
        ("hist_code_4", pa.uint8()),
        ("hist_code_5", pa.uint8()),
    ])

    plan_schema = pa.schema([
        ("agent_id", pa.uint32()),
        ("narrative_seed", pa.uint32()),
        ("voice_style_id", pa.uint8()),
        ("life_stage_id", pa.uint8()),
        ("work_frame_id", pa.uint8()),
        ("daily_rhythm_id", pa.uint8()),
        ("civic_stance_id", pa.uint8()),
        ("hobby_primary_id", pa.uint8()),
        ("hobby_secondary_id", pa.uint8()),
        ("local_flavor_id", pa.uint8()),
    ])

    showcase_schema = pa.schema([
        ("agent_id", pa.uint32()),
        ("sido_id", pa.uint8()),
        ("sido", pa.string()),
        ("sigungu", pa.string()),
        ("sex", pa.string()),
        ("age", pa.uint8()),
        ("birth_year", pa.uint16()),
        ("full_name", pa.string()),
        ("marital_status", pa.string()),
        ("education_level", pa.string()),
        ("housing_type", pa.string()),
        ("housing_tenure", pa.string()),
        ("dsr_ratio", pa.float32()),
        ("civic_role", pa.string()),
        ("hobbies", pa.string()),
        ("skills", pa.string()),
        ("career_goal", pa.string()),
        ("persona", pa.string()),
        ("professional_persona", pa.string()),
        ("daily_civic_persona", pa.string()),
    ])

    prose_shard_schema = pa.schema([
        ("agent_id", pa.uint32()),
        ("sido_id", pa.uint8()),
        ("persona", pa.string()),
        ("professional_persona", pa.string()),
        ("daily_civic_persona", pa.string()),
    ])

    return swm_schema, plan_schema, showcase_schema, prose_shard_schema


# ---------------------------------------------------------------------------
# Self-Contained Synthetic Smoke Core Generator (Exact 67-Column Schema)
# ---------------------------------------------------------------------------

def generate_smoke_core_dataset(out_dir: Path, smoke_n: int, seed: int = 20261403) -> dict[str, Any]:
    """Generate 5 core KO-Personas Parquet modules matching exact 67-col schema.

    Intentionally injects core v1.1 edge cases so tests verify the extension
    pipeline scrubs them cleanly WITHOUT modifying any of the 5 core files:
    - surname_id == 40 ("기타")
    - raw blocked surname+given combinations (e.g. 김+정훈, 윤+상현, 이+은주)
    - raw minor debt_to_income > 0 in economy_finance.parquet
    - raw minor hobby_mask bits {3, 24, 25, 31} in psyche_behavior.parquet
    """
    import pyarrow as pa  # type: ignore
    import pyarrow.parquet as pq  # type: ignore

    if smoke_n < 17:
        raise ValueError(f"--smoke-n must be >= 17 so all 17 sidos are covered (got {smoke_n})")

    out_dir.mkdir(parents=True, exist_ok=True)
    prov_counts = hamilton_apportion(SMOKE_SIDO_WEIGHTS, smoke_n, min_quota=1)

    core_schemas = {
        "core_demographics.parquet": pa.schema([
            ("agent_id", pa.uint32()), ("sido_id", pa.uint8()), ("sigungu_id", pa.uint16()),
            ("sex", pa.uint8()), ("age", pa.uint8()), ("birth_year", pa.uint16()),
            ("marital_id", pa.uint8()), ("edu_id", pa.uint8()), ("lfp_status", pa.uint8()),
            ("ksco7_id", pa.uint8()), ("ksic_id", pa.uint8()),
            ("surname_id", pa.uint8()), ("given_name_id", pa.uint16()),
        ]),
        "spatial_kinship_od.parquet": pa.schema([
            ("agent_id", pa.uint32()), ("household_id", pa.int32()), ("hh_role", pa.uint8()),
            ("hh_size", pa.uint8()), ("spouse_id", pa.int32()), ("mother_id", pa.int32()),
            ("father_id", pa.int32()), ("home_building_id", pa.int32()), ("home_lon", pa.float32()),
            ("home_lat", pa.float32()), ("work_sido_id", pa.int8()), ("work_sigungu_id", pa.int16()),
            ("work_building_id", pa.int32()), ("work_lon", pa.float32()), ("work_lat", pa.float32()),
            ("school_idx", pa.int16()), ("commute_km", pa.float32()), ("commute_mode", pa.uint8()),
        ]),
        "economy_finance.parquet": pa.schema([
            ("agent_id", pa.uint32()), ("annual_wage_krw_k", pa.uint32()),
            ("hh_disposable_krw_k", pa.uint32()), ("income_decile", pa.uint8()),
            ("housing_tenure", pa.uint8()), ("monthly_spend_krw_k", pa.uint16()),
            ("mpc", pa.float32()), ("debt_to_income", pa.float32()), ("wfh_eligible", pa.uint8()),
        ]),
        "psyche_behavior.parquet": pa.schema([
            ("agent_id", pa.uint32()), ("b5_O", pa.float32()), ("b5_C", pa.float32()),
            ("b5_E", pa.float32()), ("b5_A", pa.float32()), ("b5_N", pa.float32()),
            ("life_satisfaction", pa.float32()), ("loneliness_prob", pa.float32()),
            ("stress_prob", pa.float32()), ("social_trust", pa.float32()),
            ("risk_aversion", pa.float32()), ("time_discount", pa.float32()),
            ("prosociality", pa.float32()), ("weather_shelter_elast", pa.float32()),
            ("price_elasticity", pa.float32()), ("speech_register_base", pa.uint8()),
            ("lifestyle_archetype", pa.uint8()), ("hobby_mask", pa.uint32()),
        ]),
        "health_policy_civic.parquet": pa.schema([
            ("agent_id", pa.uint32()), ("chronic_risk_idx", pa.float32()),
            ("mobility_impairment", pa.uint8()), ("social_ties_cnt", pa.uint8()),
            ("digital_literacy", pa.float32()), ("civic_tax_pref", pa.int8()),
            ("civic_welfare_pref", pa.int8()), ("civic_transit_pref", pa.int8()),
            ("civic_housing_pref", pa.int8()),
        ]),
    }

    writers = {
        fname: pq.ParquetWriter(out_dir / fname, sch, compression="zstd", compression_level=3)
        for fname, sch in core_schemas.items()
    }

    agent_offset = 0
    hh_offset = 0
    total_adults = 0

    for pi in range(17):
        n = int(prov_counts[pi])
        rng = np.random.default_rng(seed + 1009 * pi + 17)
        aid = np.arange(agent_offset, agent_offset + n, dtype=np.uint32)
        sido_id = np.full(n, pi, dtype=np.uint8)
        dpool = np.array(SMOKE_SIDO_TO_DISTS[pi], dtype=np.uint16)
        sigungu_id = rng.choice(dpool, size=n).astype(np.uint16)
        sex = rng.integers(0, 2, size=n, dtype=np.uint8)

        # Cover full 0..95 age distribution including preschool, K-12, adults, seniors
        age_u = rng.random(n)
        age = np.where(
            age_u < 0.05, rng.integers(0, 7, size=n),
            np.where(
                age_u < 0.11, rng.integers(7, 13, size=n),
                np.where(
                    age_u < 0.15, rng.integers(13, 16, size=n),
                    np.where(
                        age_u < 0.19, rng.integers(16, 19, size=n),
                        np.where(
                            age_u < 0.34, rng.integers(19, 30, size=n),
                            np.where(
                                age_u < 0.68, rng.integers(30, 60, size=n),
                                rng.integers(60, 96, size=n),
                            ),
                        ),
                    ),
                ),
            ),
        ).astype(np.uint8)
        birth_year = (2025 - age.astype(np.int32)).astype(np.uint16)
        total_adults += int(np.sum(age >= 19))

        marital_id = np.where(
            age < 23, 0,
            np.where(
                age < 35, (rng.random(n) < 0.32).astype(np.uint8),
                np.where(
                    age < 65, np.where(rng.random(n) < 0.72, 1, np.where(rng.random(n) < 0.5, 0, 2)),
                    np.where(rng.random(n) < 0.58, 1, 2),
                ),
            ),
        ).astype(np.uint8)

        edu_id = np.where(
            age <= 6, 0,
            np.where(
                age <= 12, 1,
                np.where(
                    age <= 15, 2,
                    np.where(
                        age <= 18, 3,
                        np.where(
                            age < 65, rng.choice([3, 4, 5, 5, 6], size=n),
                            rng.choice([1, 2, 3, 4, 5], size=n),
                        ),
                    ),
                ),
            ),
        ).astype(np.uint8)

        lfp_u = rng.random(n)
        lfp_status = np.where(
            age < 19, 0,
            np.where(
                age <= 24, np.where(lfp_u < 0.42, 0, np.where(lfp_u < 0.78, 1, 2)),
                np.where(
                    age < 65, np.where(lfp_u < 0.74, 1, np.where(lfp_u < 0.80, 2, 3)),
                    np.where(lfp_u < 0.30, 1, 3),
                ),
            ),
        ).astype(np.uint8)

        emp_mask = lfp_status == 1
        ksco7_id = np.zeros(n, dtype=np.uint8)
        ksic_id = np.full(n, 255, dtype=np.uint8)
        n_emp = int(emp_mask.sum())
        if n_emp > 0:
            ksco_choices = np.array([1, 2, 3, 4, 5, 6, 7, 8, 9], dtype=np.uint8)
            ksco_p = np.array([0.04, 0.22, 0.19, 0.12, 0.11, 0.04 if pi != 0 else 0.0, 0.09, 0.09, 0.10], dtype=np.float64)
            ksco_p /= ksco_p.sum()
            ksco7_id[emp_mask] = rng.choice(ksco_choices, size=n_emp, p=ksco_p)
            ksic_id[emp_mask] = rng.integers(0, 16, size=n_emp, dtype=np.uint8)
            # Keep agriculture in UTIL sector
            ksic_id[ksco7_id == 6] = 0

        # Surnames: 0..40 including ~11% surname_id == 40 ("기타")
        surname_id = np.where(rng.random(n) < 0.11, 40, rng.integers(0, 40, size=n)).astype(np.uint8)
        # Cohort-consistent given_name_id (0..149)
        b_idx = np.where(
            birth_year < 1950, 0,
            np.where(birth_year < 1970, 2, np.where(birth_year < 1990, 4, np.where(birth_year < 2008, 6, 8))),
        ) + sex.astype(np.int32)
        given_name_id = (b_idx * 15 + rng.integers(0, 15, size=n)).astype(np.uint16)

        # Intentionally inject core v1.1 edge cases in Seoul (pi == 0)
        if pi == 0 and n >= 12:
            # 1) surname_id == 40 ("기타")
            surname_id[0] = 40
            # 2) Blocked names: 김(0)+정훈(60), 박(2)+정훈(60), 윤(7)+상현(71), 이(1)+은주(83), 김(0)+영진(73)
            age[1], birth_year[1], sex[1], surname_id[1], given_name_id[1] = 45, 1980, 0, 0, 60
            age[2], birth_year[2], sex[2], surname_id[2], given_name_id[2] = 44, 1981, 0, 2, 60
            age[3], birth_year[3], sex[3], surname_id[3], given_name_id[3] = 46, 1979, 0, 7, 71
            age[4], birth_year[4], sex[4], surname_id[4], given_name_id[4] = 43, 1982, 1, 1, 83
            age[5], birth_year[5], sex[5], surname_id[5], given_name_id[5] = 42, 1983, 0, 0, 73

        # Spatial & household
        hh_size = np.where(age < 19, rng.integers(3, 5, size=n), np.where(marital_id == 1, rng.integers(2, 5, size=n), rng.choice([1, 1, 2, 3], size=n))).astype(np.uint8)
        n_hh = max(1, (n + 1) // 2)
        household_id = (hh_offset + rng.integers(0, n_hh, size=n)).astype(np.int32)
        hh_offset += n_hh
        hh_role = np.where(age < 19, 3, np.where(hh_size == 1, 0, 1)).astype(np.uint8)
        neg1 = np.full(n, -1, dtype=np.int32)
        home_bldg = rng.integers(1, 50_000, size=n, dtype=np.int32)
        home_lon = (126.9 + 0.08 * pi + rng.normal(0.0, 0.05, size=n)).astype(np.float32)
        home_lat = (37.5 - 0.15 * (pi % 8) + rng.normal(0.0, 0.04, size=n)).astype(np.float32)
        work_sido = np.where(emp_mask, np.int8(pi), np.int8(-1)).astype(np.int8)
        work_sgg = np.where(emp_mask, sigungu_id.astype(np.int16), np.int16(-1)).astype(np.int16)
        work_bldg = np.where(emp_mask, rng.integers(1, 50_000, size=n, dtype=np.int32), np.int32(-1)).astype(np.int32)
        work_lon = np.where(emp_mask, home_lon + rng.normal(0.0, 0.03, size=n), np.nan).astype(np.float32)
        work_lat = np.where(emp_mask, home_lat + rng.normal(0.0, 0.03, size=n), np.nan).astype(np.float32)
        school_idx = np.where((age >= 7) & (age <= 18), rng.integers(0, 400, size=n, dtype=np.int16), np.int16(-1)).astype(np.int16)
        commute_km = np.where(emp_mask, np.round(rng.uniform(0.5, 38.0, size=n), 2), 0.0).astype(np.float32)
        commute_mode = np.where(
            ~emp_mask, 0,
            np.where(commute_km < 1.2, 1, np.where(commute_km > 32.0, 4, rng.choice([2, 2, 3], size=n))),
        ).astype(np.uint8)

        # Economy & Finance (intentionally leave raw debt_to_income unguarded on minors like core v1.1!)
        annual_wage_k = np.where(emp_mask, (rng.integers(180, 1400, size=n) * 100), 0).astype(np.uint32)
        hh_disp_k = (rng.integers(160, 1600, size=n) * 100).astype(np.uint32)
        income_decile = rng.integers(1, 11, size=n, dtype=np.uint8)
        housing_tenure = rng.choice([0, 0, 1, 2, 3], size=n).astype(np.uint8)
        mpc = np.round(rng.uniform(0.35, 0.85, size=n), 2).astype(np.float32)
        monthly_spend_k = np.clip((hh_disp_k / 12.0 * mpc / np.maximum(hh_size, 1)), 200, 15000).astype(np.uint16)
        debt_to_income = np.round(rng.uniform(0.2, 3.8, size=n), 2).astype(np.float32)  # raw unguarded!
        wfh_eligible = np.where(emp_mask & ((ksic_id == 6) | (ksic_id == 9)), (rng.random(n) < 0.45), False).astype(np.uint8)

        # Psyche & Behavior (intentionally inject forbidden minor hobby bits {3, 24, 25, 31}!)
        b5_O = np.round(rng.normal(0.0, 1.0, size=n), 2).astype(np.float32)
        b5_C = np.round(rng.normal(0.0, 1.0, size=n), 2).astype(np.float32)
        b5_E = np.round(rng.normal(0.0, 1.0, size=n), 2).astype(np.float32)
        b5_A = np.round(rng.normal(0.0, 1.0, size=n), 2).astype(np.float32)
        b5_N = np.round(rng.normal(0.0, 1.0, size=n), 2).astype(np.float32)
        life_sat = np.round(np.clip(6.4 + rng.normal(0.0, 1.2, size=n), 0.0, 10.0), 1).astype(np.float32)
        loneliness = np.round(np.clip(rng.beta(2.0, 7.0, size=n), 0.02, 0.95), 2).astype(np.float32)
        stress = np.round(np.clip(rng.beta(2.5, 5.5, size=n), 0.03, 0.95), 2).astype(np.float32)
        trust = np.round(np.clip(5.4 + rng.normal(0.0, 1.1, size=n), 0.0, 10.0), 1).astype(np.float32)
        risk_av = np.round(np.clip(rng.uniform(0.15, 0.90, size=n), 0.05, 0.98), 2).astype(np.float32)
        time_disc = np.round(np.clip(rng.uniform(0.85, 0.99, size=n), 0.80, 0.995), 3).astype(np.float32)
        prosoc = np.round(np.clip(rng.uniform(0.15, 0.90, size=n), 0.05, 0.98), 2).astype(np.float32)
        w_elast = np.round(rng.uniform(0.20, 0.85, size=n), 2).astype(np.float32)
        p_elast = np.round(rng.uniform(-1.50, -0.25, size=n), 2).astype(np.float32)
        speech_reg = np.where(age < 13, 0, np.where(age >= 55, 2, 1)).astype(np.uint8)
        archetype = rng.integers(0, 48, size=n, dtype=np.uint8)
        hobby_mask = (
            (np.uint32(1) << rng.integers(0, 11, size=n, dtype=np.uint32))
            | (np.uint32(1) << rng.integers(11, 22, size=n, dtype=np.uint32))
            | (np.uint32(1) << rng.integers(22, 32, size=n, dtype=np.uint32))
        )
        # Explicitly inject forbidden minor bits on first few minors
        minor_idx = np.flatnonzero(age < 19)
        if len(minor_idx) > 0:
            hobby_mask[minor_idx[: min(5, len(minor_idx))]] = (
                np.uint32(1 << 3) | np.uint32(1 << 24) | np.uint32(1 << 31)
            )

        # Health & Civic
        chronic = np.round(np.clip(0.02 + 0.008 * age + rng.uniform(0, 0.08, size=n), 0.002, 0.995), 3).astype(np.float32)
        mob_imp = (rng.random(n) < np.where(age >= 75, 0.18, 0.01)).astype(np.uint8)
        ties_cnt = rng.integers(0, 16, size=n, dtype=np.uint8)
        dig_lit = np.round(np.clip(1.0 / (1.0 + np.exp((age.astype(np.float32) - 62.0) / 10.5)), 0.05, 0.98), 2).astype(np.float32)
        c_tax = rng.integers(-80, 81, size=n, dtype=np.int8)
        c_wel = rng.integers(-80, 81, size=n, dtype=np.int8)
        c_trn = rng.integers(-80, 81, size=n, dtype=np.int8)
        c_hsg = rng.integers(-80, 81, size=n, dtype=np.int8)

        writers["core_demographics.parquet"].write_table(pa.table({
            "agent_id": aid, "sido_id": sido_id, "sigungu_id": sigungu_id,
            "sex": sex, "age": age, "birth_year": birth_year,
            "marital_id": marital_id, "edu_id": edu_id, "lfp_status": lfp_status,
            "ksco7_id": ksco7_id, "ksic_id": ksic_id,
            "surname_id": surname_id, "given_name_id": given_name_id,
        }, schema=core_schemas["core_demographics.parquet"]))

        writers["spatial_kinship_od.parquet"].write_table(pa.table({
            "agent_id": aid, "household_id": household_id, "hh_role": hh_role, "hh_size": hh_size,
            "spouse_id": neg1, "mother_id": neg1, "father_id": neg1,
            "home_building_id": home_bldg, "home_lon": home_lon, "home_lat": home_lat,
            "work_sido_id": work_sido, "work_sigungu_id": work_sgg,
            "work_building_id": work_bldg, "work_lon": work_lon, "work_lat": work_lat,
            "school_idx": school_idx, "commute_km": commute_km, "commute_mode": commute_mode,
        }, schema=core_schemas["spatial_kinship_od.parquet"]))

        writers["economy_finance.parquet"].write_table(pa.table({
            "agent_id": aid, "annual_wage_krw_k": annual_wage_k,
            "hh_disposable_krw_k": hh_disp_k, "income_decile": income_decile,
            "housing_tenure": housing_tenure, "monthly_spend_krw_k": monthly_spend_k,
            "mpc": mpc, "debt_to_income": debt_to_income, "wfh_eligible": wfh_eligible,
        }, schema=core_schemas["economy_finance.parquet"]))

        writers["psyche_behavior.parquet"].write_table(pa.table({
            "agent_id": aid, "b5_O": b5_O, "b5_C": b5_C, "b5_E": b5_E, "b5_A": b5_A, "b5_N": b5_N,
            "life_satisfaction": life_sat, "loneliness_prob": loneliness, "stress_prob": stress,
            "social_trust": trust, "risk_aversion": risk_av, "time_discount": time_disc,
            "prosociality": prosoc, "weather_shelter_elast": w_elast, "price_elasticity": p_elast,
            "speech_register_base": speech_reg, "lifestyle_archetype": archetype, "hobby_mask": hobby_mask,
        }, schema=core_schemas["psyche_behavior.parquet"]))

        writers["health_policy_civic.parquet"].write_table(pa.table({
            "agent_id": aid, "chronic_risk_idx": chronic, "mobility_impairment": mob_imp,
            "social_ties_cnt": ties_cnt, "digital_literacy": dig_lit,
            "civic_tax_pref": c_tax, "civic_welfare_pref": c_wel,
            "civic_transit_pref": c_trn, "civic_housing_pref": c_hsg,
        }, schema=core_schemas["health_policy_civic.parquet"]))

        agent_offset += n

    for w in writers.values():
        w.close()

    # Write dictionaries.json and core SHA256SUMS
    dictionaries = {
        "schema": "ko-personas-smoke/v1",
        "synthetic": True,
        "estimated": True,
        "total_agents": int(smoke_n),
        "adults_19plus": int(total_adults),
        "minors_0_18": int(smoke_n - total_adults),
        "provinces": list(PROVS),
        "districts": list(SMOKE_DISTRICTS),
        "sex": ["남자", "여자"],
        "marital": list(MARITAL_NAMES),
        "education": list(EDU_NAMES),
        "lfp_status": list(LFP_NAMES),
        "ksco7": list(KSCO_NAMES),
        "ksic16": list(KSIC_CODES),
        "ksic16_kr": list(KSIC_KR),
        "housing_tenure": list(HOUSING_TENURES),
        "commute_mode": list(COMMUTE_MODES),
        "surnames": list(SURNAMES_TOP40) + ["기타"],
        "given_names": list(GIVEN_NAMES_FLAT),
        "hobby_tags_32bit": list(HOBBY_TAGS),
    }
    (out_dir / "dictionaries.json").write_text(
        json.dumps(dictionaries, ensure_ascii=False, indent=2), encoding="utf-8"
    )

    core_hashes: dict[str, str] = {}
    lines = []
    for fname in sorted(core_schemas.keys()):
        digest = sha256_file(out_dir / fname)
        core_hashes[fname] = digest
        lines.append(f"{digest}  {fname}\n")
    (out_dir / "SHA256SUMS").write_text("".join(lines), encoding="utf-8")
    return {"total_agents": int(smoke_n), "core_hashes": core_hashes}


# ---------------------------------------------------------------------------
# Vectorized Extension Computations (Zero-Copy Over 5 Core Modules)
# ---------------------------------------------------------------------------

def _compute_life_stage(age: np.ndarray, lfp: np.ndarray, marital: np.ndarray, hh_size: np.ndarray, edu: np.ndarray) -> np.ndarray:
    stage = np.full(len(age), 10, dtype=np.uint8)
    stage = np.where((marital == 1) & (hh_size >= 2) & (age < 65) & (lfp == 3), 9, stage)
    stage = np.where(lfp == 2, 8, stage)
    stage = np.where((lfp == 0) | ((lfp == 3) & (age <= 25) & (edu >= 3)), 4, stage)
    stage = np.where((lfp == 1) & (age >= 55), 7, stage)
    stage = np.where((lfp == 1) & (age >= 35) & (age < 55), 6, stage)
    stage = np.where((lfp == 1) & (age < 35), 5, stage)
    stage = np.where((age >= 16) & (age <= 18), 3, stage)
    stage = np.where((age >= 13) & (age <= 15), 2, stage)
    stage = np.where((age >= 7) & (age <= 12), 1, stage)
    stage = np.where(age <= 6, 0, stage)
    return stage.astype(np.uint8)


def _compute_clean_hobbies(
    raw_mask: np.ndarray,
    age: np.ndarray,
    decile: np.ndarray,
    lfp: np.ndarray,
    marital: np.ndarray,
    hh_size: np.ndarray,
    rng: np.random.Generator,
) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
    n = len(age)
    forbid = np.zeros(n, dtype=np.uint32)
    # bit 3: 골프
    forbid |= np.where((age < 28) | (decile <= 2) | ((lfp != 1) & (age < 50)), np.uint32(1 << 3), np.uint32(0))
    # bit 31: 육아커뮤니티
    forbid |= np.where((age < 25) | (age > 52) | (marital == 0) | (hh_size < 3), np.uint32(1 << 31), np.uint32(0))
    # bit 25: 부동산관심
    forbid |= np.where((age < 25) | ((decile <= 2) & (age < 30)), np.uint32(1 << 25), np.uint32(0))
    # bit 24: 주식투자
    forbid |= np.where((age < 21) | ((lfp == 0) & (decile <= 2)) | ((age >= 75) & (decile <= 2)), np.uint32(1 << 24), np.uint32(0))
    # bits 15, 16: 웹툰, 게임 (age >= 70)
    forbid |= np.where(age >= 70, np.uint32((1 << 15) | (1 << 16)), np.uint32(0))
    # Minors < 19: strictly forbid adult finance/golf/parenting
    forbid |= np.where(age < 19, np.uint32((1 << 3) | (1 << 24) | (1 << 25) | (1 << 31)), np.uint32(0))
    # Young kids < 10: forbid adult cert/club/volunteer/language
    forbid |= np.where(age < 10, np.uint32((1 << 26) | (1 << 27) | (1 << 28) | (1 << 30)), np.uint32(0))

    clean = raw_mask.astype(np.uint32) & (~forbid)

    # Safe age-specific pools (never overlap any forbidden bits for their age band)
    pool_kid = np.array([6, 7, 10, 11, 12, 13, 17, 18, 19, 20, 21, 23], dtype=np.uint32)
    pool_teen = np.array([1, 4, 6, 7, 12, 13, 15, 16, 17, 19, 20, 23], dtype=np.uint32)
    pool_adult = np.array([0, 1, 2, 5, 6, 7, 8, 9, 10, 12, 13, 14, 17, 18, 19, 20, 21, 23], dtype=np.uint32)
    pool_senior = np.array([0, 7, 8, 9, 10, 12, 13, 14, 17, 20, 22, 28, 29, 30], dtype=np.uint32)

    # Top up any row with < 2 active bits (at most 3 quick passes guarantees >= 2 bits)
    for _ in range(4):
        cnt = _popcount32(clean)
        need = cnt < 2
        if not np.any(need):
            break
        idx = np.flatnonzero(need)
        a_sub = age[idx]
        picked = np.empty(len(idx), dtype=np.uint32)
        m_kid = a_sub < 10
        m_teen = (a_sub >= 10) & (a_sub < 19)
        m_sen = a_sub >= 70
        m_ad = ~(m_kid | m_teen | m_sen)
        if np.any(m_kid):
            picked[m_kid] = rng.choice(pool_kid, size=int(m_kid.sum()))
        if np.any(m_teen):
            picked[m_teen] = rng.choice(pool_teen, size=int(m_teen.sum()))
        if np.any(m_sen):
            picked[m_sen] = rng.choice(pool_senior, size=int(m_sen.sum()))
        if np.any(m_ad):
            picked[m_ad] = rng.choice(pool_adult, size=int(m_ad.sum()))
        clean[idx] |= (np.uint32(1) << picked)

    # Deterministic fallback if random draw picked an already-set bit (guaranteed distinct)
    still = np.flatnonzero(_popcount32(clean) < 2)
    if len(still) > 0:
        for i in still:
            # 12 (독서) and 17 (음악감상) are universally safe for all ages 0..100
            clean[i] |= np.uint32(1 << 12)
            if _popcount32(clean[i:i + 1])[0] < 2:
                clean[i] |= np.uint32(1 << 17)

    # Trim if > 3 bits set (keeps lowest 3 bits)
    over = np.flatnonzero(_popcount32(clean) > 3)
    for i in over:
        m = int(clean[i])
        kept = 0
        found = 0
        for b in range(32):
            if (m >> b) & 1:
                kept |= (1 << b)
                found += 1
                if found == 3:
                    break
        clean[i] = np.uint32(kept)

    # Vectorized extraction of primary and secondary bit indices
    # Extract lowest set bit b0 and highest set bit b1 (always distinct since popcount >= 2!)
    lsb = clean & ((~clean) + np.uint32(1))
    b0 = np.rint(np.log2(lsb.astype(np.float64))).astype(np.uint8)
    rem = clean ^ lsb
    lsb2 = rem & ((~rem) + np.uint32(1))
    b1 = np.rint(np.log2(lsb2.astype(np.float64))).astype(np.uint8)

    swap = rng.random(n) < 0.5
    h_prim = np.where(swap, b1, b0).astype(np.uint8)
    h_sec = np.where(swap, b0, b1).astype(np.uint8)
    return clean, h_prim, h_sec


def _compute_skills_and_goals(
    stage: np.ndarray,
    ksco: np.ndarray,
    ksic: np.ndarray,
    tenure: np.ndarray,
    marital: np.ndarray,
    hh_size: np.ndarray,
    age: np.ndarray,
    rng: np.random.Generator,
) -> tuple[np.ndarray, np.ndarray]:
    n = len(stage)
    # 2 distinct bits in SKILL_CATALOG_32 per resident
    sk0 = np.full(n, 4, dtype=np.uint32)
    sk1 = np.full(n, 8, dtype=np.uint32)

    # Employed by KSCO
    ksco_pairs: dict[int, tuple[tuple[int, int], ...]] = {
        1: ((0, 1), (0, 2), (1, 8)),
        2: ((2, 3), (2, 4), (3, 5), (4, 5)),
        3: ((6, 7), (6, 8), (7, 8), (4, 6)),
        4: ((9, 10), (9, 11), (10, 11)),
        5: ((11, 12), (9, 11), (9, 12)),
        6: ((13, 14), (13, 15), (14, 15)),
        7: ((15, 16), (15, 5), (16, 17)),
        8: ((17, 18), (17, 5), (18, 19)),
        9: ((19, 20), (19, 16), (20, 9)),
    }
    emp = (stage >= 5) & (stage <= 7)
    for k_id, pairs in ksco_pairs.items():
        m = emp & (ksco == k_id)
        if np.any(m):
            pick = rng.integers(0, len(pairs), size=int(m.sum()))
            p_arr = np.array(pairs, dtype=np.uint32)
            sk0[m] = p_arr[pick, 0]
            sk1[m] = p_arr[pick, 1]
    # Transport machine operators emphasize safe driving (18)
    m_tr = emp & (ksco == 8) & (ksic == 4)
    if np.any(m_tr):
        sk0[m_tr] = 18
        sk1[m_tr] = 19

    # Non-employed & minors by life stage
    stage_pairs: dict[int, tuple[tuple[int, int], ...]] = {
        0: ((29, 30), (29, 31)),
        1: ((29, 30), (30, 31)),
        2: ((30, 31), (4, 30), (4, 31)),
        3: ((30, 31), (4, 31), (22, 31)),
        4: ((21, 22), (21, 4), (22, 4)),
        8: ((23, 24), (22, 23), (23, 4)),
        9: ((25, 26), (25, 28), (26, 28)),
        10: ((27, 28), (25, 27), (25, 28)),
    }
    for st_id, pairs in stage_pairs.items():
        m = stage == st_id
        if np.any(m):
            pick = rng.integers(0, len(pairs), size=int(m.sum()))
            p_arr = np.array(pairs, dtype=np.uint32)
            sk0[m] = p_arr[pick, 0]
            sk1[m] = p_arr[pick, 1]

    skill_mask = (np.uint32(1) << sk0) | (np.uint32(1) << sk1)

    # Career / life goals coherent with stage, tenure, marital & hh_size
    goal = np.zeros(n, dtype=np.uint8)
    goal = np.where(stage == 0, 0, goal)
    goal = np.where(stage == 1, 1, goal)
    goal = np.where(stage == 2, 2, goal)
    goal = np.where(stage == 3, 3, goal)

    # College / student: 4..6
    m = stage == 4
    if np.any(m):
        goal[m] = rng.choice([4, 5, 6], size=int(m.sum())).astype(np.uint8)
    # Jobseeker: 7..9 (young < 35) vs 10..12 (mid >= 35)
    m = (stage == 8) & (age < 35)
    if np.any(m):
        goal[m] = rng.choice([7, 8, 9], size=int(m.sum())).astype(np.uint8)
    m = (stage == 8) & (age >= 35)
    if np.any(m):
        goal[m] = rng.choice([10, 11, 12], size=int(m.sum())).astype(np.uint8)
    # Homemaker: 13, 14 (15 only when married & hh_size >= 3)
    m = stage == 9
    if np.any(m):
        can_child = (marital == 1) & (hh_size >= 3)
        m_c = m & can_child
        m_nc = m & (~can_child)
        if np.any(m_c):
            goal[m_c] = rng.choice([13, 14, 15], size=int(m_c.sum())).astype(np.uint8)
        if np.any(m_nc):
            goal[m_nc] = rng.choice([13, 14], size=int(m_nc.sum())).astype(np.uint8)
    # Retired: 16..18
    m = stage == 10
    if np.any(m):
        goal[m] = rng.choice([16, 17, 18], size=int(m.sum())).astype(np.uint8)
    # Early career: 19,21 non-owner only; 20,22 always valid
    m = stage == 5
    if np.any(m):
        m_own = m & (tenure == 0)
        m_rent = m & (tenure != 0)
        if np.any(m_own):
            goal[m_own] = rng.choice([20, 22], size=int(m_own.sum())).astype(np.uint8)
        if np.any(m_rent):
            goal[m_rent] = rng.choice([19, 20, 21, 22], size=int(m_rent.sum())).astype(np.uint8)
    # Mid career: 24 only when married & hh_size >= 3
    m = stage == 6
    if np.any(m):
        m_c = m & (marital == 1) & (hh_size >= 3)
        m_nc = m & (~((marital == 1) & (hh_size >= 3)))
        if np.any(m_c):
            goal[m_c] = rng.choice([23, 24, 25, 26], size=int(m_c.sum())).astype(np.uint8)
        if np.any(m_nc):
            goal[m_nc] = rng.choice([23, 25, 26], size=int(m_nc.sum())).astype(np.uint8)
    # Late / senior working: 27..29 (<65) or 30..32 (>=65)
    m = (stage == 7) & (age < 65)
    if np.any(m):
        goal[m] = rng.choice([27, 28, 29], size=int(m.sum())).astype(np.uint8)
    m = (stage == 7) & (age >= 65)
    if np.any(m):
        goal[m] = rng.choice([30, 31, 32], size=int(m.sum())).astype(np.uint8)

    return skill_mask, goal


def _update_sha256sums(data_dir: Path, new_entries: dict[str, str]) -> Path:
    """Update SHA256SUMS preserving existing core hashes and adding/updating new ones."""
    sums_path = data_dir / "SHA256SUMS"
    entries: dict[str, str] = {}
    if sums_path.is_file():
        for raw_line in sums_path.read_text(encoding="utf-8").splitlines():
            line = raw_line.strip()
            if not line:
                continue
            parts = line.split(None, 1)
            if len(parts) == 2 and len(parts[0]) == 64:
                rel = parts[1].strip().lstrip("./")
                entries[rel] = parts[0].lower()
    for rel, digest in new_entries.items():
        entries[rel] = digest.lower()
    ordered = "".join(f"{entries[k]}  {k}\n" for k in sorted(entries.keys()))
    sums_path.write_text(ordered, encoding="utf-8")
    return sums_path


def build_extensions_for_dir(
    data_dir: Path,
    *,
    seed: int = 20261403,
    showcase_n: int = 100_000,
    materialize_prose: bool = False,
    update_checksums: bool = False,
) -> dict[str, Any]:
    """Zero-copy province-streaming extension builder over 5 core KO-Personas modules."""
    import duckdb  # type: ignore
    import pyarrow as pa  # type: ignore
    import pyarrow.parquet as pq  # type: ignore

    t0 = time.perf_counter()
    data_dir = Path(data_dir).resolve()
    core_files = [
        "core_demographics.parquet",
        "spatial_kinship_od.parquet",
        "economy_finance.parquet",
        "psyche_behavior.parquet",
        "health_policy_civic.parquet",
    ]
    for cf in core_files:
        if not (data_dir / cf).is_file():
            raise FileNotFoundError(f"missing core module: {data_dir / cf}")

    districts: list[str] = []
    dict_path = data_dir / "dictionaries.json"
    if dict_path.is_file():
        try:
            d_obj = json.loads(dict_path.read_text(encoding="utf-8"))
            if isinstance(d_obj.get("districts"), list):
                districts = [str(x) for x in d_obj["districts"]]
        except Exception:
            districts = []

    con = duckdb.connect()
    counts_rows = con.execute(
        f"SELECT sido_id, COUNT(*) AS cnt FROM read_parquet('{data_dir.as_posix()}/core_demographics.parquet') "
        "GROUP BY sido_id ORDER BY sido_id"
    ).fetchall()
    prov_counts = np.zeros(17, dtype=np.int64)
    for sid, cnt in counts_rows:
        if 0 <= int(sid) < 17:
            prov_counts[int(sid)] = int(cnt)
    total_agents = int(prov_counts.sum())
    if total_agents <= 0:
        raise ValueError(f"core_demographics.parquet has 0 rows in {data_dir}")

    showcase_target = min(max(1, int(showcase_n)), total_agents)
    nonempty = prov_counts > 0
    showcase_quotas = np.zeros(17, dtype=np.int64)
    if int(nonempty.sum()) > 0:
        min_q = 1 if showcase_target >= int(nonempty.sum()) else 0
        showcase_quotas[nonempty] = hamilton_apportion(prov_counts[nonempty], showcase_target, min_quota=min_q)

    swm_schema, plan_schema, showcase_schema, prose_shard_schema = _schemas()
    out_swm = data_dir / "ext_behavioral_swm.parquet"
    out_plan = data_dir / "ext_narrative_plan.parquet"
    out_showcase = data_dir / "showcase_prose_ko.parquet"
    prose_dir = data_dir / "ext_prose_ko"
    if materialize_prose:
        prose_dir.mkdir(parents=True, exist_ok=True)

    w_swm = pq.ParquetWriter(out_swm, swm_schema, compression="zstd", compression_level=3)
    w_plan = pq.ParquetWriter(out_plan, plan_schema, compression="zstd", compression_level=3)
    w_showcase = pq.ParquetWriter(out_showcase, showcase_schema, compression="zstd", compression_level=3)

    swm_buf: list[Any] = []
    plan_buf: list[Any] = []
    buf_rows = 0
    coalesce_target = 250_000

    def _flush_buffers() -> None:
        nonlocal buf_rows
        if swm_buf:
            w_swm.write_table(pa.concat_tables(swm_buf) if len(swm_buf) > 1 else swm_buf[0])
            swm_buf.clear()
        if plan_buf:
            w_plan.write_table(pa.concat_tables(plan_buf) if len(plan_buf) > 1 else plan_buf[0])
            plan_buf.clear()
        buf_rows = 0

    expected_offset = 0
    total_showcase_written = 0
    shard_stats: dict[str, dict[str, Any]] = {}

    try:
        for sido in range(17):
            q = f"""
                SELECT c.agent_id, c.sido_id, c.sigungu_id, c.sex, c.age, c.birth_year,
                       c.marital_id, c.edu_id, c.lfp_status, c.ksco7_id, c.ksic_id,
                       c.surname_id, c.given_name_id,
                       s.hh_size, s.commute_km, s.commute_mode,
                       e.annual_wage_krw_k, e.hh_disposable_krw_k, e.income_decile,
                       e.housing_tenure, e.debt_to_income, e.wfh_eligible,
                       p.b5_O, p.b5_C, p.b5_E, p.b5_A, p.b5_N,
                       p.loneliness_prob, p.stress_prob, p.social_trust,
                       p.speech_register_base, p.hobby_mask,
                       h.digital_literacy, h.civic_housing_pref, h.civic_transit_pref
                FROM read_parquet('{data_dir.as_posix()}/core_demographics.parquet') c
                JOIN read_parquet('{data_dir.as_posix()}/spatial_kinship_od.parquet') s USING(agent_id)
                JOIN read_parquet('{data_dir.as_posix()}/economy_finance.parquet') e USING(agent_id)
                JOIN read_parquet('{data_dir.as_posix()}/psyche_behavior.parquet') p USING(agent_id)
                JOIN read_parquet('{data_dir.as_posix()}/health_policy_civic.parquet') h USING(agent_id)
                WHERE c.sido_id = {sido}
                ORDER BY c.agent_id
            """
            cols = con.execute(q).fetchnumpy()
            n = len(cols["agent_id"])
            if n == 0:
                if materialize_prose:
                    shard_path = prose_dir / f"sido_{sido:02d}.parquet"
                    pq.write_table(
                        pa.table({f.name: pa.array([], type=f.type) for f in prose_shard_schema}, schema=prose_shard_schema),
                        shard_path,
                        compression="zstd",
                        compression_level=3,
                    )
                    shard_stats[f"ext_prose_ko/sido_{sido:02d}.parquet"] = {
                        "rows": 0,
                        "bytes": shard_path.stat().st_size,
                        "bytes_per_row": 0.0,
                        "sha256": sha256_file(shard_path),
                    }
                continue

            aid = cols["agent_id"].astype(np.uint32)
            # Enforce exact positional alignment with core modules
            if not np.array_equal(aid, np.arange(expected_offset, expected_offset + n, dtype=np.uint32)):
                raise ValueError(f"core agent_id non-contiguous in sido {sido} at offset {expected_offset}")
            expected_offset += n

            rng = np.random.default_rng(seed + sido * 9973)

            sigungu_id = cols["sigungu_id"].astype(np.uint16)
            sex = cols["sex"].astype(np.uint8)
            age = cols["age"].astype(np.uint8)
            age_f = age.astype(np.float64)
            birth_year = cols["birth_year"].astype(np.uint16)
            marital = cols["marital_id"].astype(np.uint8)
            edu = cols["edu_id"].astype(np.uint8)
            lfp = cols["lfp_status"].astype(np.uint8)
            ksco = cols["ksco7_id"].astype(np.uint8)
            ksic = cols["ksic_id"].astype(np.uint8)
            surname_id = cols["surname_id"].astype(np.uint8)
            given_name_id = cols["given_name_id"].astype(np.uint16)
            hh_size = np.maximum(cols["hh_size"].astype(np.uint8), 1)
            comm_km = cols["commute_km"].astype(np.float64)
            comm_mode = cols["commute_mode"].astype(np.uint8)
            wage_k = cols["annual_wage_krw_k"].astype(np.uint32)
            hh_disp_k = cols["hh_disposable_krw_k"].astype(np.uint32)
            decile = np.clip(cols["income_decile"].astype(np.int64), 1, 10)
            tenure = cols["housing_tenure"].astype(np.uint8)
            raw_dti = cols["debt_to_income"].astype(np.float64)
            wfh = cols["wfh_eligible"].astype(np.uint8)
            b5_O = cols["b5_O"].astype(np.float64)
            b5_C = cols["b5_C"].astype(np.float64)
            b5_E = cols["b5_E"].astype(np.float64)
            b5_A = cols["b5_A"].astype(np.float64)
            b5_N = cols["b5_N"].astype(np.float64)
            lonely = cols["loneliness_prob"].astype(np.float64)
            stress = cols["stress_prob"].astype(np.float64)
            trust = cols["social_trust"].astype(np.float64)
            speech_reg = cols["speech_register_base"].astype(np.uint8)
            raw_hobby = cols["hobby_mask"].astype(np.uint32)
            dig_lit = cols["digital_literacy"].astype(np.float64)

            # --------------------------------------------------------------
            # 1. Age/employment-guarded DSR ratio (3-decimal float32)
            # --------------------------------------------------------------
            is_earner = (age >= 19) & (lfp == 1) & (wage_k > 0)
            ten_factor = np.where(tenure == 0, 0.145, np.where(tenure == 1, 0.125, np.where(tenure == 2, 0.055, 0.035)))
            dsr_raw = np.clip(raw_dti * ten_factor * rng.uniform(0.75, 1.25, size=n), 0.0, 0.65)
            dsr = np.where(is_earner, dsr_raw, 0.0)
            # Youth / low-income young cap <= 0.12
            low_debt_young = (age <= 22) | ((age <= 26) & (decile <= 2))
            dsr = np.where(low_debt_young, np.minimum(dsr, 0.12), dsr)
            # Senior owners age >= 70 cap <= 0.18
            senior_owner = (age >= 70) & (tenure == 0)
            dsr = np.where(senior_owner, np.minimum(dsr, 0.18), dsr)
            dsr = np.round(np.clip(dsr, 0.0, 0.65), 3).astype(np.float32)

            # --------------------------------------------------------------
            # 2. Bounded rationality (2-decimal quantized float32)
            # --------------------------------------------------------------
            sig_O = 1.0 / (1.0 + np.exp(-np.clip(b5_O, -5.0, 5.0)))
            sig_C = 1.0 / (1.0 + np.exp(-np.clip(b5_C, -5.0, 5.0)))
            sig_E = 1.0 / (1.0 + np.exp(-np.clip(b5_E, -5.0, 5.0)))
            sig_A = 1.0 / (1.0 + np.exp(-np.clip(b5_A, -5.0, 5.0)))
            sig_N = 1.0 / (1.0 + np.exp(-np.clip(b5_N, -5.0, 5.0)))

            inc_stress = np.where(decile <= 2, 0.28, np.where(decile <= 4, 0.12, np.where(decile >= 9, -0.20, 0.0)))
            loss_lambda = np.round(
                np.clip(
                    2.12 + 0.60 * (sig_N - 0.5) + 0.42 * dsr + inc_stress + 0.16 * (stress > 0.45)
                    + rng.uniform(-0.45, 0.45, size=n),
                    1.40,
                    3.20,
                ),
                2,
            ).astype(np.float32)

            status_quo = np.round(
                np.clip(
                    0.46 + 0.22 * (sig_C - 0.5) - 0.14 * (sig_O - 0.5) + 0.0042 * (age_f - 42.0)
                    + rng.uniform(-0.14, 0.14, size=n),
                    0.15,
                    0.95,
                ),
                2,
            ).astype(np.float32)

            decoy_sens = np.round(
                np.clip(
                    0.44 + 0.18 * (1.0 - sig_C) + 0.14 * (sig_E - 0.5) + 0.08 * (sig_N - 0.5)
                    + rng.uniform(-0.13, 0.13, size=n),
                    0.10,
                    0.85,
                ),
                2,
            ).astype(np.float32)

            present_beta = np.round(
                np.clip(
                    0.81 - 0.14 * (1.0 - sig_C) - 0.10 * dsr - 0.06 * (stress > 0.45) + 0.002 * (age_f - 35.0)
                    + rng.uniform(-0.09, 0.09, size=n),
                    0.55,
                    0.98,
                ),
                2,
            ).astype(np.float32)

            reg_bonus = np.where(speech_reg == 3, 0.12, np.where(speech_reg == 2, 0.07, np.where(speech_reg == 0, -0.06, 0.02)))
            social_desir = np.round(
                np.clip(
                    0.32 + 0.18 * (sig_A - 0.5) + 0.06 * ((trust - 5.0) / 5.0) + reg_bonus
                    + rng.uniform(-0.08, 0.08, size=n),
                    0.05,
                    0.75,
                ),
                2,
            ).astype(np.float32)

            # --------------------------------------------------------------
            # 3. Housing type (0..4; strictly forbids 4 for hh_size>1 or owner/other)
            # --------------------------------------------------------------
            is_metro = sido in (0, 1, 2, 3, 4, 5, 6, 7, 8)
            u_ht = rng.random(n)
            p_apt = np.where(is_metro, 0.54, 0.42) + 0.025 * (decile - 5)
            p_apt = np.clip(p_apt, 0.25, 0.78)
            p_villa = np.clip(np.where(is_metro, 0.22, 0.18), 0.10, 0.30)
            p_house = np.clip(np.where(is_metro, 0.11, 0.34), 0.06, 0.45)
            p_off = np.where((hh_size == 1) & (tenure != 0), 0.12, 0.04)

            can_oneroom = (hh_size == 1) & ((tenure == 1) | (tenure == 2))
            ht = np.where(
                u_ht < p_apt, 0,
                np.where(
                    u_ht < p_apt + p_villa, 1,
                    np.where(
                        u_ht < p_apt + p_villa + p_house, 2,
                        np.where(
                            (~can_oneroom) | (u_ht < p_apt + p_villa + p_house + p_off),
                            3,
                            4,
                        ),
                    ),
                ),
            ).astype(np.uint8)
            # Hard invariant guard
            ht = np.where((ht == 4) & ((hh_size > 1) | (tenure == 0) | (tenure == 3)), 1, ht).astype(np.uint8)

            # --------------------------------------------------------------
            # 4. Life stage, cleaned hobbies, skills, goals, PIANO civic roles
            # --------------------------------------------------------------
            stage = _compute_life_stage(age, lfp, marital, hh_size, edu)
            hobby_clean, h_prim, h_sec = _compute_clean_hobbies(raw_hobby, age, decile, lfp, marital, hh_size, rng)
            skill_mask, career_goal_id = _compute_skills_and_goals(stage, ksco, ksic, tenure, marital, hh_size, age, rng)

            # PIANO 6 civic roles: 0=neighbor_helper, 1=merchant_advocate, 2=commuter_voice,
            # 3=youth_planner, 4=senior_care_ally, 5=quiet_observer
            u_role = rng.random(n)
            civic_role = np.full(n, 5, dtype=np.uint8)
            civic_role = np.where((trust >= 5.8) & (lonely < 0.30) & (u_role < 0.48), 0, civic_role)
            civic_role = np.where((lfp == 1) & ((ksco == 4) | (ksco == 5)) & (u_role < 0.62), 1, civic_role)
            civic_role = np.where((lfp == 1) & (comm_km >= 10.0) & (u_role >= 0.42) & (u_role < 0.80), 2, civic_role)
            civic_role = np.where((age >= 16) & (age <= 34) & (u_role < 0.42), 3, civic_role)
            civic_role = np.where((age >= 60) & (u_role < 0.54), 4, civic_role)
            civic_role = np.where((age < 16) & (u_role < 0.50), 0, civic_role)
            civic_role = civic_role.astype(np.uint8)

            # --------------------------------------------------------------
            # 5. KMP 2024/2025 digital adoption (2-decimal float32, 2024 <= 2025)
            # --------------------------------------------------------------
            band6 = np.where(age < 30, 0, np.where(age < 40, 1, np.where(age < 50, 2, np.where(age < 60, 3, np.where(age < 70, 4, 5)))))
            ai24_base = np.array([0.31, 0.24, 0.15, 0.08, 0.04, 0.02])[band6]
            ai25_base = np.array([0.62, 0.49, 0.35, 0.23, 0.13, 0.06])[band6]
            sf24_base = np.array([0.91, 0.85, 0.76, 0.66, 0.52, 0.36])[band6]
            sf25_base = np.array([0.97, 0.94, 0.90, 0.85, 0.78, 0.66])[band6]

            # Kids under 10 have lower AI / shortform exposure
            kid_scale = np.where(age <= 6, 0.15, np.where(age <= 12, 0.60, 1.0))
            ict_boost = np.where((ksic == 6) | (ksic == 9) | (ksic == 12), 0.10, 0.0)
            lit_adj = 0.12 * (dig_lit - 0.5)
            ai_noise = rng.normal(0.0, 0.06, size=n)
            sf_noise = rng.normal(0.0, 0.05, size=n)

            ai24 = np.round(np.clip((ai24_base + 0.7 * ict_boost + lit_adj + ai_noise) * kid_scale, 0.0, 0.95), 2)
            ai25 = np.round(np.clip((ai25_base + ict_boost + lit_adj + ai_noise) * kid_scale, 0.0, 0.99), 2)
            ai25 = np.maximum(ai24, ai25).astype(np.float32)
            ai24 = ai24.astype(np.float32)

            sf24 = np.round(np.clip((sf24_base + 0.5 * lit_adj + sf_noise) * kid_scale, 0.0, 0.98), 2)
            sf25 = np.round(np.clip((sf25_base + 0.4 * lit_adj + sf_noise) * kid_scale, 0.0, 0.99), 2)
            sf25 = np.maximum(sf24, sf25).astype(np.float32)
            sf24 = sf24.astype(np.float32)

            # --------------------------------------------------------------
            # 6. Compact pre-sim behavioral history codes (hist_code_0..5 uint8)
            # Order: [spending, housing, commute, civic, media, micro_econ]
            # --------------------------------------------------------------
            u_h = rng.random((6, n))
            # 0: spending (0..4)
            high_press = (decile <= 3) | (dsr >= 0.30) | (loss_lambda >= 2.35)
            h0 = np.where(
                high_press, np.where(u_h[0] < 0.58, 0, 1),
                np.where((decile >= 9) & (u_h[0] < 0.42), 3, np.where((present_beta < 0.70) & (u_h[0] < 0.35), 4, 2)),
            ).astype(np.uint8)
            # 1: housing (0..4)
            h1 = np.where(
                tenure == 0, 4,
                np.where(
                    tenure == 2, np.where(dsr > 0.32, np.where(u_h[1] < 0.5, 3, 1), 0),
                    np.where(tenure == 1, np.where(u_h[1] < 0.45, 2, 0), 0),
                ),
            ).astype(np.uint8)
            # 2: commute (0..4; remote_wfh=1 only when wfh==1 and white-collar KSCO 1..3)
            white_collar = (lfp == 1) & ((ksco == 1) | (ksco == 2) | (ksco == 3))
            h2 = np.where(
                (lfp != 1) & (age >= 65), np.where(u_h[2] < 0.55, 2, 4),
                np.where(
                    white_collar & (wfh == 1) & (u_h[2] < 0.45), 1,
                    np.where(comm_mode == 3, 3, np.where(comm_mode == 1, 2, np.where((comm_km >= 18.0) & (u_h[2] < 0.40), 4, 0))),
                ),
            ).astype(np.uint8)
            # 3: civic (0..4)
            h3 = np.where(
                (trust >= 6.0) & (u_h[3] < 0.52), np.where(age >= 55, 1, 0),
                np.where((trust >= 4.8) & (u_h[3] < 0.75), 2, np.where((stress >= 0.50) & (u_h[3] < 0.45), 4, 3)),
            ).astype(np.uint8)
            # 4: media (0..4)
            h4 = np.where(
                (ai25 >= 0.45) & (ai24 < 0.30), 3,
                np.where(ai25 >= 0.45, 0, np.where(sf25 >= 0.55, 1, np.where(age >= 60, 2, 4))),
            ).astype(np.uint8)
            # 5: micro_econ (0..5)
            h5 = np.where(
                status_quo >= 0.58, np.where(u_h[5] < 0.65, 0, 1),
                np.where(
                    (trust >= 5.5) & (u_h[5] < 0.52), 2,
                    np.where(
                        (loss_lambda >= 2.55) & (u_h[5] < 0.50), 5,
                        np.where((status_quo < 0.42) & (u_h[5] < 0.50), 3, 4),
                    ),
                ),
            ).astype(np.uint8)

            # --------------------------------------------------------------
            # 7. Factorized Narrative Plan (10 ultra-lean columns)
            # --------------------------------------------------------------
            narrative_seed = rng.integers(0, 1 << 32, size=n, dtype=np.uint32)
            voice_style_id = (narrative_seed & np.uint32(3)).astype(np.uint8)
            work_frame_id = ((narrative_seed >> np.uint32(4)) & np.uint32(7)).astype(np.uint8)
            daily_rhythm_id = ((narrative_seed >> np.uint32(8)) & np.uint32(7)).astype(np.uint8)
            civic_stance_id = civic_role.copy()
            local_flavor_id = ((narrative_seed >> np.uint32(12)) & np.uint32(7)).astype(np.uint8)

            # Write SWM & Narrative Plan in bounded <= 1M-row chunks (coalescing tiny provinces)
            for st in range(0, n, WRITE_CHUNK):
                ed = min(st + WRITE_CHUNK, n)
                t_swm = pa.table({
                    "agent_id": aid[st:ed],
                    "loss_aversion_lambda": loss_lambda[st:ed],
                    "status_quo_bias": status_quo[st:ed],
                    "decoy_sensitivity": decoy_sens[st:ed],
                    "present_bias_beta": present_beta[st:ed],
                    "social_desirability_bias": social_desir[st:ed],
                    "housing_type_id": ht[st:ed],
                    "dsr_ratio": dsr[st:ed],
                    "hobby_mask_clean": hobby_clean[st:ed],
                    "career_goal_id": career_goal_id[st:ed],
                    "skill_mask": skill_mask[st:ed],
                    "civic_role_id": civic_role[st:ed],
                    "digital_ai_2024": ai24[st:ed],
                    "digital_ai_2025": ai25[st:ed],
                    "shortform_2024": sf24[st:ed],
                    "shortform_2025": sf25[st:ed],
                    "hist_code_0": h0[st:ed],
                    "hist_code_1": h1[st:ed],
                    "hist_code_2": h2[st:ed],
                    "hist_code_3": h3[st:ed],
                    "hist_code_4": h4[st:ed],
                    "hist_code_5": h5[st:ed],
                }, schema=swm_schema)

                t_plan = pa.table({
                    "agent_id": aid[st:ed],
                    "narrative_seed": narrative_seed[st:ed],
                    "voice_style_id": voice_style_id[st:ed],
                    "life_stage_id": stage[st:ed],
                    "work_frame_id": work_frame_id[st:ed],
                    "daily_rhythm_id": daily_rhythm_id[st:ed],
                    "civic_stance_id": civic_stance_id[st:ed],
                    "hobby_primary_id": h_prim[st:ed],
                    "hobby_secondary_id": h_sec[st:ed],
                    "local_flavor_id": local_flavor_id[st:ed],
                }, schema=plan_schema)

                swm_buf.append(t_swm)
                plan_buf.append(t_plan)
                buf_rows += (ed - st)
                if buf_rows >= coalesce_target:
                    _flush_buffers()

            # Helper to build one row dict for prose renderer
            def _row_dict(i: int) -> dict[str, Any]:
                sg = int(sigungu_id[i])
                return {
                    "agent_id": int(aid[i]),
                    "sido_id": sido,
                    "sigungu_name": districts[sg] if 0 <= sg < len(districts) else "",
                    "sex": int(sex[i]),
                    "age": int(age[i]),
                    "birth_year": int(birth_year[i]),
                    "marital_id": int(marital[i]),
                    "edu_id": int(edu[i]),
                    "lfp_status": int(lfp[i]),
                    "ksco7_id": int(ksco[i]),
                    "ksic_id": int(ksic[i]),
                    "surname_id": int(surname_id[i]),
                    "given_name_id": int(given_name_id[i]),
                    "hh_size": int(hh_size[i]),
                    "commute_km": float(comm_km[i]),
                    "commute_mode": int(comm_mode[i]),
                    "annual_wage_krw_k": int(wage_k[i]),
                    "hh_disposable_krw_k": int(hh_disp_k[i]),
                    "housing_tenure": int(tenure[i]),
                    "wfh_eligible": int(wfh[i]),
                    "b5_O": float(b5_O[i]),
                    "b5_C": float(b5_C[i]),
                    "b5_E": float(b5_E[i]),
                    "b5_A": float(b5_A[i]),
                    "b5_N": float(b5_N[i]),
                    "loneliness_prob": float(lonely[i]),
                    "social_trust": float(trust[i]),
                    "housing_type_id": int(ht[i]),
                    "dsr_ratio": float(dsr[i]),
                    "loss_aversion_lambda": float(loss_lambda[i]),
                    "hobby_mask_clean": int(hobby_clean[i]),
                    "career_goal_id": int(career_goal_id[i]),
                    "skill_mask": int(skill_mask[i]),
                    "civic_role_id": int(civic_role[i]),
                    "digital_ai_2025": float(ai25[i]),
                    "shortform_2025": float(sf25[i]),
                    "narrative_seed": int(narrative_seed[i]),
                    "voice_style_id": int(voice_style_id[i]),
                    "life_stage_id": int(stage[i]),
                    "work_frame_id": int(work_frame_id[i]),
                    "daily_rhythm_id": int(daily_rhythm_id[i]),
                    "civic_stance_id": int(civic_stance_id[i]),
                    "hobby_primary_id": int(h_prim[i]),
                    "hobby_secondary_id": int(h_sec[i]),
                    "local_flavor_id": int(local_flavor_id[i]),
                }

            # --------------------------------------------------------------
            # 8. Stratified Showcase Sample (7 age bands inside each sido)
            # --------------------------------------------------------------
            q_show = int(showcase_quotas[sido])
            if q_show > 0:
                if q_show >= n:
                    sel_idx = np.arange(n, dtype=np.int64)
                else:
                    ab = np.where(
                        age < 19, 0,
                        np.where(
                            age < 30, 1,
                            np.where(
                                age < 40, 2,
                                np.where(
                                    age < 50, 3,
                                    np.where(age < 60, 4, np.where(age < 70, 5, 6)),
                                ),
                            ),
                        ),
                    )
                    band_counts = np.bincount(ab, minlength=7)
                    band_quotas = hamilton_apportion(band_counts, q_show, min_quota=0)
                    chosen: list[np.ndarray] = []
                    for b in range(7):
                        k = int(band_quotas[b])
                        if k <= 0:
                            continue
                        b_idx = np.flatnonzero(ab == b)
                        if len(b_idx) <= k:
                            chosen.append(b_idx)
                        else:
                            chosen.append(rng.choice(b_idx, size=k, replace=False))
                    sel_idx = np.sort(np.concatenate(chosen)) if chosen else np.array([], dtype=np.int64)

                if len(sel_idx) > 0:
                    sc_cols: dict[str, list[Any]] = {f.name: [] for f in showcase_schema}
                    for i in sel_idx:
                        ii = int(i)
                        rd = _row_dict(ii)
                        rendered = render_persona_prose(rd)
                        hm = int(hobby_clean[ii])
                        h_list = [HOBBY_TAGS[b] for b in range(32) if (hm >> b) & 1]
                        sm = int(skill_mask[ii])
                        s_list = [SKILL_CATALOG_32[b] for b in range(32) if (sm >> b) & 1]
                        sc_cols["agent_id"].append(int(aid[ii]))
                        sc_cols["sido_id"].append(sido)
                        sc_cols["sido"].append(PROVS[sido])
                        sc_cols["sigungu"].append(rd["sigungu_name"] or PROVS[sido])
                        sc_cols["sex"].append("여자" if int(sex[ii]) == 1 else "남자")
                        sc_cols["age"].append(int(age[ii]))
                        sc_cols["birth_year"].append(int(birth_year[ii]))
                        sc_cols["full_name"].append(rendered["full_name"])
                        sc_cols["marital_status"].append(MARITAL_NAMES[int(marital[ii])])
                        sc_cols["education_level"].append(EDU_NAMES[int(edu[ii])])
                        sc_cols["housing_type"].append(HOUSING_TYPES[int(ht[ii])])
                        sc_cols["housing_tenure"].append(HOUSING_TENURES[int(tenure[ii])])
                        sc_cols["dsr_ratio"].append(float(dsr[ii]))
                        sc_cols["civic_role"].append(CIVIC_ROLES[int(civic_role[ii])])
                        sc_cols["hobbies"].append(", ".join(h_list))
                        sc_cols["skills"].append(", ".join(s_list))
                        sc_cols["career_goal"].append(CAREER_GOAL_CATALOG[int(career_goal_id[ii])])
                        sc_cols["persona"].append(rendered["persona"])
                        sc_cols["professional_persona"].append(rendered["professional_persona"])
                        sc_cols["daily_civic_persona"].append(rendered["daily_civic_persona"])
                    w_showcase.write_table(pa.table(sc_cols, schema=showcase_schema))
                    total_showcase_written += len(sel_idx)

            # --------------------------------------------------------------
            # 9. Optional Full Materialized Prose Province Shard
            # --------------------------------------------------------------
            if materialize_prose:
                shard_path = prose_dir / f"sido_{sido:02d}.parquet"
                w_shard = pq.ParquetWriter(shard_path, prose_shard_schema, compression="zstd", compression_level=3)
                try:
                    for st in range(0, n, PROSE_RENDER_CHUNK):
                        ed = min(st + PROSE_RENDER_CHUNK, n)
                        p_list: list[str] = []
                        pr_list: list[str] = []
                        dc_list: list[str] = []
                        for ii in range(st, ed):
                            rendered = render_persona_prose(_row_dict(ii))
                            p_list.append(rendered["persona"])
                            pr_list.append(rendered["professional_persona"])
                            dc_list.append(rendered["daily_civic_persona"])
                        w_shard.write_table(pa.table({
                            "agent_id": aid[st:ed],
                            "sido_id": np.full(ed - st, sido, dtype=np.uint8),
                            "persona": pa.array(p_list, type=pa.string()),
                            "professional_persona": pa.array(pr_list, type=pa.string()),
                            "daily_civic_persona": pa.array(dc_list, type=pa.string()),
                        }, schema=prose_shard_schema))
                finally:
                    w_shard.close()
                sz = shard_path.stat().st_size
                shard_stats[f"ext_prose_ko/sido_{sido:02d}.parquet"] = {
                    "rows": int(n),
                    "bytes": int(sz),
                    "bytes_per_row": round(sz / max(n, 1), 3),
                    "sha256": sha256_file(shard_path),
                }

            del cols, aid, age, age_f, sigungu_id, sex, birth_year, marital, edu, lfp, ksco, ksic
            del surname_id, given_name_id, hh_size, comm_km, comm_mode, wage_k, hh_disp_k, decile
            del tenure, raw_dti, wfh, b5_O, b5_C, b5_E, b5_A, b5_N, lonely, stress, trust, speech_reg
            del raw_hobby, dig_lit, dsr, loss_lambda, status_quo, decoy_sens, present_beta, social_desir
            del ht, stage, hobby_clean, h_prim, h_sec, skill_mask, career_goal_id, civic_role
            del ai24, ai25, sf24, sf25, h0, h1, h2, h3, h4, h5
            del narrative_seed, voice_style_id, work_frame_id, daily_rhythm_id, civic_stance_id, local_flavor_id
            gc.collect()
        _flush_buffers()
    finally:
        w_swm.close()
        w_plan.close()
        w_showcase.close()
        con.close()

    elapsed = round(time.perf_counter() - t0, 3)

    # Measure exact file bytes and hashes
    core_measured: dict[str, dict[str, Any]] = {}
    core_total_bytes = 0
    for cf in core_files:
        p = data_dir / cf
        sz = p.stat().st_size
        core_total_bytes += sz
        core_measured[cf] = {
            "rows": total_agents,
            "bytes": int(sz),
            "bytes_per_row": round(sz / total_agents, 3),
            "sha256": sha256_file(p),
        }

    ext_files_measured: dict[str, dict[str, Any]] = {}
    for fname, rcount in [
        ("ext_behavioral_swm.parquet", total_agents),
        ("ext_narrative_plan.parquet", total_agents),
        ("showcase_prose_ko.parquet", total_showcase_written),
    ]:
        p = data_dir / fname
        sz = p.stat().st_size
        ext_files_measured[fname] = {
            "rows": int(rcount),
            "bytes": int(sz),
            "bytes_per_row": round(sz / max(rcount, 1), 3),
            "sha256": sha256_file(p),
        }

    prose_total_bytes = sum(v["bytes"] for v in shard_stats.values()) if materialize_prose else 0
    prose_bpr = (prose_total_bytes / total_agents) if (materialize_prose and total_agents > 0) else None

    core_bpr = core_total_bytes / total_agents
    swm_bpr = ext_files_measured["ext_behavioral_swm.parquet"]["bytes"] / total_agents
    plan_bpr = ext_files_measured["ext_narrative_plan.parquet"]["bytes"] / total_agents
    showcase_bpr = ext_files_measured["showcase_prose_ko.parquet"]["bytes"] / max(total_showcase_written, 1)

    gb = float(1024 ** 3)
    proj_core_gb = round(core_bpr * TARGET_51M_ROWS / gb, 3)
    proj_swm_gb = round(swm_bpr * TARGET_51M_ROWS / gb, 3)
    proj_plan_gb = round(plan_bpr * TARGET_51M_ROWS / gb, 3)
    proj_showcase_100k_gb = round(showcase_bpr * 100_000 / gb, 4)
    compact_total_gb = round(proj_core_gb + proj_swm_gb + proj_plan_gb + proj_showcase_100k_gb, 3)

    if prose_bpr is not None:
        proj_prose_gb = round(prose_bpr * TARGET_51M_ROWS / gb, 3)
        full_prose_total_gb = round(compact_total_gb + proj_prose_gb, 3)
        prose_basis = "measured_materialized_shards"
    else:
        # Conservative fallback from showcase prose bytes/row when --materialize-prose not run
        est_prose_bpr = round(showcase_bpr * 0.72, 3)
        proj_prose_gb = round(est_prose_bpr * TARGET_51M_ROWS / gb, 3)
        full_prose_total_gb = round(compact_total_gb + proj_prose_gb, 3)
        prose_basis = "estimated_from_showcase_ratio"

    manifest: dict[str, Any] = {
        "schema": "ko-personas-swm-narrative/1.2",
        "synthetic": True,
        "estimated": True,
        "pii_free": True,
        "target_full_population": TARGET_51M_ROWS,
        "measured_run": {
            "measured": True,
            "seed": int(seed),
            "total_agents": int(total_agents),
            "showcase_rows": int(total_showcase_written),
            "materialized_prose": bool(materialize_prose),
            "elapsed_s": elapsed,
            "core_modules": core_measured,
            "extension_modules": ext_files_measured,
            "prose_shards": shard_stats,
            "totals": {
                "core_bytes": int(core_total_bytes),
                "core_bytes_per_row": round(core_bpr, 3),
                "ext_behavioral_swm_bytes": int(ext_files_measured["ext_behavioral_swm.parquet"]["bytes"]),
                "ext_behavioral_swm_bytes_per_row": round(swm_bpr, 3),
                "ext_narrative_plan_bytes": int(ext_files_measured["ext_narrative_plan.parquet"]["bytes"]),
                "ext_narrative_plan_bytes_per_row": round(plan_bpr, 3),
                "showcase_bytes": int(ext_files_measured["showcase_prose_ko.parquet"]["bytes"]),
                "showcase_bytes_per_row": round(showcase_bpr, 3),
                "ext_prose_ko_bytes": int(prose_total_bytes),
                "ext_prose_ko_bytes_per_row": round(prose_bpr, 3) if prose_bpr is not None else None,
            },
        },
        "projections_51m": {
            "estimated": True,
            "synthetic": True,
            "target_rows": TARGET_51M_ROWS,
            "note": (
                "Linear bytes/row projection from measured_run Zstd level-3 Parquet outputs. "
                "Small-N runs include fixed Parquet footer and dictionary metadata overhead, "
                "so actual 51,217,221-row bytes/row is slightly lower at full scale."
            ),
            "compact_modular_mode": {
                "core_5_modules_gb": proj_core_gb,
                "ext_behavioral_swm_gb": proj_swm_gb,
                "ext_narrative_plan_gb": proj_plan_gb,
                "showcase_100k_gb": proj_showcase_100k_gb,
                "total_gb": compact_total_gb,
            },
            "full_materialized_prose_mode": {
                "prose_projection_basis": prose_basis,
                "ext_prose_ko_17shards_gb": proj_prose_gb,
                "total_gb": full_prose_total_gb,
            },
        },
        "catalogs": {
            "provinces": list(PROVS),
            "housing_types": list(HOUSING_TYPES),
            "housing_tenures": list(HOUSING_TENURES),
            "civic_roles": list(CIVIC_ROLES),
            "life_stages": list(LIFE_STAGES),
            "voice_styles": list(VOICE_STYLES),
            "hobby_tags_32bit": list(HOBBY_TAGS),
            "skill_catalog_32": list(SKILL_CATALOG_32),
            "career_goal_catalog": list(CAREER_GOAL_CATALOG),
            "behavioral_history_domains": list(BEHAVIORAL_HISTORY_DOMAINS),
            "behavioral_history_actions": {k: list(v) for k, v in BEHAVIORAL_HISTORY_ACTIONS.items()},
        },
    }

    manifest_path = data_dir / "ext_swm_narrative_manifest.json"
    manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    if update_checksums:
        new_sums: dict[str, str] = {
            "ext_behavioral_swm.parquet": ext_files_measured["ext_behavioral_swm.parquet"]["sha256"],
            "ext_narrative_plan.parquet": ext_files_measured["ext_narrative_plan.parquet"]["sha256"],
            "showcase_prose_ko.parquet": ext_files_measured["showcase_prose_ko.parquet"]["sha256"],
            "ext_swm_narrative_manifest.json": sha256_file(manifest_path),
        }
        for rel, info in shard_stats.items():
            new_sums[rel] = info["sha256"]
        _update_sha256sums(data_dir, new_sums)

    return manifest


def run_cli(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(
        description="Build zero-copy SWM behavioral & Nemotron-style Korean narrative extensions for KO-Personas."
    )
    ap.add_argument("--scale", choices=["10pct", "51m"], default="51m", help="Default target scale when --dir is omitted")
    ap.add_argument("--dir", default=None, help="Target dataset directory")
    ap.add_argument("--smoke-n", type=int, default=None, help="Self-contained synthetic smoke core size N (>= 17)")
    ap.add_argument("--showcase-n", type=int, default=100_000, help="Stratified showcase preview rows (auto-clamped to N)")
    ap.add_argument("--materialize-prose", action="store_true", help="Write 17 province-sharded ext_prose_ko/sido_XX.parquet files")
    ap.add_argument("--update-checksums", action="store_true", help="Update SHA256SUMS cleanly preserving core hashes")
    ap.add_argument("--seed", type=int, default=20261403, help="Deterministic RNG seed")
    args = ap.parse_args(argv)

    if args.dir:
        target_dir = Path(args.dir)
    else:
        sub = "ko-personas-10pct" if args.scale == "10pct" else "ko-personas-51m"
        target_dir = REPO / "data" / sub

    if args.smoke_n is not None:
        generate_smoke_core_dataset(target_dir, args.smoke_n, seed=args.seed)

    manifest = build_extensions_for_dir(
        target_dir,
        seed=args.seed,
        showcase_n=args.showcase_n,
        materialize_prose=args.materialize_prose,
        update_checksums=args.update_checksums,
    )
    m_tot = manifest["measured_run"]["totals"]
    p_cmp = manifest["projections_51m"]["compact_modular_mode"]
    p_full = manifest["projections_51m"]["full_materialized_prose_mode"]
    print(
        json.dumps(
            {
                "ok": True,
                "dir": str(target_dir),
                "total_agents": manifest["measured_run"]["total_agents"],
                "showcase_rows": manifest["measured_run"]["showcase_rows"],
                "materialized_prose": manifest["measured_run"]["materialized_prose"],
                "elapsed_s": manifest["measured_run"]["elapsed_s"],
                "measured_bytes_per_row": {
                    "core_5": m_tot["core_bytes_per_row"],
                    "ext_behavioral_swm": m_tot["ext_behavioral_swm_bytes_per_row"],
                    "ext_narrative_plan": m_tot["ext_narrative_plan_bytes_per_row"],
                    "showcase": m_tot["showcase_bytes_per_row"],
                    "ext_prose_ko": m_tot["ext_prose_ko_bytes_per_row"],
                },
                "projected_51m_gb": {
                    "compact_modular_total_gb": p_cmp["total_gb"],
                    "full_materialized_prose_total_gb": p_full["total_gb"],
                },
            },
            ensure_ascii=False,
            indent=2,
        )
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(run_cli())
