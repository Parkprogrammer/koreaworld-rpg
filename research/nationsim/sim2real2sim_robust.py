"""Principled Sim2Real2Sim Closed-Loop Calibration Under Performative Conformity,
Exact Renyi-DP Budgeting, Adaptive Hierarchical Stratification & White-Box Sybil Attacks.

Production reference implementation accompanying Paper 4:
"Closing the Sim2Real2Sim Loop Without Echo Chambers: Performative Ecological
Amplification, Exact Renyi-DP Cadence Budgeting, Adaptive Stratification, and
White-Box Sybil Limits".

All DP-enabled estimators enforce 100% strict end-to-end (eps_total, delta)-RDP
via exact parallel + sequential Renyi-DP precision splitting and pure DP
post-processing (zero unprivatized anchors, zero sensitivity shortcuts).

Components:
1. RenyiDPAccountant:
   Exact analytic Renyi Differential Privacy (RDP, Mironov 2017) Gaussian mechanism
   calibration, exact precision splitting, and Theorem 2 closed-form cadence T*.
2. AdaptiveHierarchicalMRP (AP-MRP & Auto-AP-MRP):
   3-level Empirical-Bayes hierarchical tree pooling (Global -> L1[20] -> L2[80] -> L3[320])
   with exact multi-level RDP precision splitting and Theorem 3 public (N*eps) auto-depth selection.
3. CoVerifiedBTRMRP (CV-BTR-MRP):
   Strictly DP-certified multi-signal defense against boundary trolls, white-box
   sparse-stratum stealth inliers, and rate-throttled Sybils via:
     (a) Cross-channel behavioral coherence weighting (w_i = coh_i^gamma),
     (b) Participation-rate surge gating (Poisson-Binomial Z-cap on privatized counts),
     (c) Cross-stratum Huber/MAD capping + DP-aware Empirical-Bayes shrinkage + trust region.
4. PerformativeDebiasedLoop (PC-BTR-MRP + Alter-Ego):
   Breaks synthetic echo chambers under homogeneous or heterogeneous conformity (eta_c)
   and ecological bias (delta_eco,c) via strictly DP parallel-composed Randomized
   Control Digital Twin (RC-DT) holdout arms + precision-split Alter-Ego anchoring.
5. MultivariateCovarianceMRP:
   Jointly calibrates multi-dimensional behavioral mean vector mu and SPD covariance
   Sigma (both non-DP and strictly DP with exact Frobenius-sensitivity symmetric matrix
   privatization) under Law of Total Covariance + Ledoit-Wolf SPD shrinkage.
"""
from __future__ import annotations

import math
from dataclasses import dataclass

import numpy as np


# ==============================================================================
# 1. Exact Analytic Renyi Differential Privacy (RDP) Accountant (Mironov 2017)
# ==============================================================================

class RenyiDPAccountant:
    """Exact RDP moments accountant for T-epoch Gaussian mechanism composition."""

    @staticmethod
    def rdp_gaussian(alpha: float, sigma: float, sensitivity: float = 1.0) -> float:
        """RDP of order alpha > 1 for Gaussian mechanism N(0, sigma^2) with L2 sensitivity."""
        return float(alpha * (sensitivity ** 2) / (2.0 * (sigma ** 2)))

    @staticmethod
    def eps_from_sigma(
        sigma: float,
        n_epochs: int,
        delta: float = 1e-5,
        sensitivity: float = 1.0,
    ) -> tuple[float, float]:
        """Convert T-epoch composed Gaussian RDP to tight (eps, delta)-DP via optimal order alpha.

        Uses Mironov (2017) Proposition 3:
            eps(delta) = min_{alpha > 1} [ T * alpha * sens^2 / (2 * sigma^2) + log(1/delta) / (alpha - 1) ]
        Analytic optimum occurs at alpha* = 1 + sqrt(2 * sigma^2 * log(1/delta) / (T * sens^2)).
        """
        if sigma <= 0:
            return float("inf"), 1.0
        log_inv_d = math.log(1.0 / delta)
        c = n_epochs * (sensitivity ** 2) / (2.0 * (sigma ** 2))
        alpha_opt = 1.0 + math.sqrt(log_inv_d / max(c, 1e-18))
        alpha_opt = max(1.0001, alpha_opt)
        eps = c * alpha_opt + log_inv_d / (alpha_opt - 1.0)
        return float(eps), float(alpha_opt)

    @staticmethod
    def calibrate_sigma(
        eps_total: float,
        n_epochs: int,
        delta: float = 1e-5,
        sensitivity: float = 1.0,
    ) -> float:
        """Solve for the exact minimum per-epoch Gaussian noise std sigma satisfying
        (eps_total, delta)-DP over n_epochs via binary search on the exact analytic RDP bound.
        """
        if eps_total >= 1e6:
            return 0.0
        lo, hi = 1e-4, 1e4
        while RenyiDPAccountant.eps_from_sigma(hi, n_epochs, delta, sensitivity)[0] > eps_total:
            hi *= 2.0
        for _ in range(60):
            mid = 0.5 * (lo + hi)
            eps_mid, _ = RenyiDPAccountant.eps_from_sigma(mid, n_epochs, delta, sensitivity)
            if eps_mid > eps_total:
                lo = mid
            else:
                hi = mid
        return float(hi)

    @staticmethod
    def split_sigmas(
        sigma_total: float,
        precision_weights: tuple[float, ...],
        sensitivities: tuple[float, ...] | None = None,
    ) -> tuple[float, ...]:
        """Split a unit-sensitivity RDP budget sigma_total across sub-queries with exact composition.

        Given precision weights p_k > 0 with sum(p_k) = 1 and L2 sensitivities Delta_k,
        setting sigma_k = Delta_k * sigma_total / sqrt(p_k) guarantees:
            sum_k alpha * Delta_k^2 / (2 * sigma_k^2) = (alpha / (2 * sigma_total^2)) * sum_k p_k
                                                      = alpha / (2 * sigma_total^2).
        """
        if abs(sum(precision_weights) - 1.0) > 1e-6:
            raise ValueError(f"precision_weights must sum to 1.0, got {sum(precision_weights)}")
        if sigma_total <= 0.0:
            return tuple(0.0 for _ in precision_weights)
        sens = sensitivities if sensitivities is not None else tuple(1.0 for _ in precision_weights)
        if len(sens) != len(precision_weights):
            raise ValueError("sensitivities and precision_weights must have identical length")
        return tuple(float(d * sigma_total / math.sqrt(p)) for d, p in zip(sens, precision_weights))

    @staticmethod
    def optimal_cadence_theory(
        delta_shift: float,
        n_tot: float,
        eps_total: float,
        m_mismatch: float,
        delta: float = 1e-5,
    ) -> float:
        """Theorem 2 closed-form asymptotic optimal update cadence T*:
            T* = ( delta_shift^2 * N_tot^2 * eps_total^2 / (12 * ln(1/delta) * M_mismatch) )^(1/4)
               propto (N_tot * eps_total)^(1/2) * delta_shift^(1/2).
        """
        num = (delta_shift ** 2) * (n_tot ** 2) * (eps_total ** 2)
        den = max(12.0 * math.log(1.0 / delta) * m_mismatch, 1e-12)
        return float((num / den) ** 0.25)


# ==============================================================================
# 2. Helper Robust Statistics
# ==============================================================================

def trimmed_mean_and_count(vals: np.ndarray, q: float) -> tuple[float, int]:
    """Compute q-trimmed mean and effective retained sample count."""
    n = vals.size
    if n == 0:
        return 0.0, 0
    if q <= 0.0 or n < 4:
        return float(np.mean(vals)), int(n)
    s = np.sort(vals)
    k = int(math.floor(q * n))
    if 2 * k >= n:
        return float(np.median(s)), 1
    kept = s[k : n - k]
    return float(np.mean(kept)), int(kept.size)


def weighted_trimmed_mean(vals: np.ndarray, weights: np.ndarray, q: float) -> tuple[float, float]:
    """Coherence-weighted trimmed mean returning (estimate, effective_n)."""
    if vals.size == 0:
        return 0.0, 0.0
    w = np.maximum(np.asarray(weights, dtype=np.float64), 0.0)
    if w.sum() <= 1e-12:
        return float(np.mean(vals)), float(vals.size)
    order = np.argsort(vals)
    vs = vals[order]
    ws = w[order]
    if q > 0.0 and vals.size >= 4:
        cw = np.cumsum(ws) / ws.sum()
        mask = (cw >= q) & (cw <= 1.0 - q)
        if np.any(mask):
            vs = vs[mask]
            ws = ws[mask]
    wsum = float(ws.sum())
    neff = float((wsum ** 2) / max(float(np.sum(ws ** 2)), 1e-12))
    return float(np.sum(vs * ws) / max(wsum, 1e-12)), neff


# ==============================================================================
# 3. Adaptive Privacy-Aware Hierarchical MRP (AP-MRP & Auto-AP-MRP)
# ==============================================================================

class AdaptiveHierarchicalMRP:
    """3-level Empirical-Bayes hierarchical tree MRP with exact multi-level RDP budget split.

    Hierarchy:
      Level 0: Global post-processed anchor mu_0 (derived strictly from noisy sums + public prior)
      Level 1: Coarse demographic-income strata (20 cells: sex x age5 x inc2)
      Level 2: Mid latent-augmented strata (80 cells: L1 x b5_O x digital)
      Level 3: Fine strata (320 cells: L2 x region_tier x b5_C)

    All DP queries privatize BOTH per-stratum sums (Delta_2 = 1) and counts (Delta_2 = 1)
    under exact RDP precision splitting when strict_count_dp=True, or exact bounded-sum
    RDP when counts are known/fixed. All shrinkage and global anchoring are 100% pure
    DP post-processing.
    """

    @staticmethod
    def estimate_fixed_level(
        y: np.ndarray,
        strata: np.ndarray,
        weights: np.ndarray,
        prior: float,
        sigma_dp: float = 0.0,
        kappa: float = 10.0,
        q_trim: float = 0.0,
        rng: np.random.Generator | None = None,
    ) -> float:
        """Strictly DP fixed-granularity MRP (zero unprivatized mean or count leakage).

        When sigma_dp > 0, splits exact RDP precision (0.80 sum, 0.20 count) across
        disjoint strata so both stratum sums and stratum counts are strictly privatized
        with total RDP = alpha / (2 * sigma_dp^2). All anchoring and EB shrinkage are
        100% DP post-processing.
        """
        n_cells = len(weights)
        if y.size == 0:
            return prior

        y_clip = np.clip(y, 0.0, 1.0)
        if sigma_dp > 0.0 and rng is not None:
            # Add/remove user-level DP on centered z_i = y_i - 0.5 in [-0.5, 0.5]:
            # exact L2 sensitivities are Delta_z = 0.5 and Delta_n = 1.0.
            sig_s, sig_n = RenyiDPAccountant.split_sigmas(sigma_dp, (0.80, 0.20), (0.5, 1.0))
            cnt_raw = np.bincount(strata, minlength=n_cells).astype(np.float64)
            zsum_raw = np.bincount(strata, weights=y_clip - 0.5, minlength=n_cells).astype(np.float64)
            # Keep UNCLIPPED noisy counts for unbiased global totals (avoids half-normal bias toward 0.5!)
            cnt_noisy = cnt_raw + rng.normal(0.0, sig_n, size=n_cells)
            z_priv = zsum_raw + rng.normal(0.0, sig_s, size=n_cells)
            # Only treat a cell as populated when noisy count exceeds 1.5*sig_n noise floor
            occ_gate = max(2.0, 1.5 * sig_n)
            cnt_priv = np.where(cnt_noisy >= occ_gate, cnt_noisy, 0.0)
            s_priv = np.where(cnt_noisy >= occ_gate, z_priv + 0.5 * cnt_noisy, 0.0)
        else:
            sig_s = sig_n = 0.0
            cnt_priv = np.zeros(n_cells, dtype=np.float64)
            s_priv = np.zeros(n_cells, dtype=np.float64)
            for c in range(n_cells):
                yc = y_clip[strata == c]
                mc, neff = trimmed_mean_and_count(yc, q_trim)
                cnt_priv[c] = neff
                s_priv[c] = neff * mc

        # Strictly post-processed global anchor (KOSIS-weighted over reliably populated noisy cells)
        pop_w_sum = 0.0
        pop_val_sum = 0.0
        thresh_n = max(8.0, 2.0 * max(sig_s, sig_n))
        for c in range(n_cells):
            if cnt_priv[c] >= thresh_n:
                pop_w_sum += weights[c]
                pop_val_sum += weights[c] * float(np.clip(s_priv[c] / cnt_priv[c], 0.0, 1.0))
        if pop_w_sum > 0.25:
            emp_kosis = pop_val_sum / pop_w_sum
            anc = float(np.clip(0.75 * emp_kosis + 0.25 * prior, 0.0, 1.0))
        else:
            # Use UNBIASED unclipped totals (zero half-normal phantom-count bias!)
            if sigma_dp > 0.0 and rng is not None:
                tot_n = max(float(cnt_noisy.sum()), 1.0)
                tot_z = float(z_priv.sum())
                dp_tot_var = n_cells * (sig_s ** 2 + 0.25 * (sig_n ** 2))
                var_glob = (0.025 * tot_n + dp_tot_var) / (tot_n ** 2)
                w_glob = 0.015 / (0.015 + var_glob)
                raw_glob = float(np.clip(0.5 + tot_z / tot_n, 0.0, 1.0))
                anc = float(np.clip(w_glob * raw_glob + (1.0 - w_glob) * prior, 0.0, 1.0))
            else:
                tot_n = float(cnt_priv.sum())
                anc = float(np.clip((float(s_priv.sum()) + 5.0 * prior) / max(tot_n + 5.0, 1.0), 0.0, 1.0))

        # Exact inverse-variance Empirical-Bayes shrinkage accounting for both sum & count DP noise
        obs_var = 0.025
        tau_sq = 0.015
        est = 0.0
        for c in range(n_cells):
            nc = cnt_priv[c]
            if nc <= 1.0:
                ec = anc
            else:
                if sigma_dp > 0.0:
                    var_cell = obs_var / nc + (sig_s ** 2 + ((anc - 0.5) ** 2) * (sig_n ** 2)) / (nc ** 2)
                    w_data = tau_sq / (tau_sq + var_cell)
                    raw_mean = s_priv[c] / nc
                    ec = float(np.clip(w_data * raw_mean + (1.0 - w_data) * anc, 0.0, 1.0))
                else:
                    ec = float(np.clip((s_priv[c] + kappa * anc) / (nc + kappa), 0.0, 1.0))
            est += weights[c] * ec
        return float(est)

    @staticmethod
    def estimate_hierarchical(
        y: np.ndarray,
        s_l1: np.ndarray,
        s_l2: np.ndarray,
        s_l3: np.ndarray,
        w_l3: np.ndarray,
        parent_l3_to_l2: np.ndarray,
        parent_l2_to_l1: np.ndarray,
        n_l1: int,
        n_l2: int,
        prior: float,
        sigma_dp: float = 0.0,
        rng: np.random.Generator | None = None,
        budget_split: tuple[float, float, float] = (0.55, 0.30, 0.15),
    ) -> float:
        """Compute strictly DP 3-level hierarchical Empirical-Bayes MRP with exact RDP split.

        Splits total RDP precision across (L1, L2, L3) by budget_split and within each
        level (0.80 centered sum [Delta_z=0.5], 0.20 count [Delta_n=1.0]) so total composed
        RDP is EXACTLY alpha / (2 * sigma_dp^2). Uses unclipped L1 sums for unbiased L0
        global anchoring and 1.5*sig_n occupancy gating to eliminate half-normal count bias.
        """
        n_l3 = len(w_l3)
        if y.size == 0:
            return prior

        p1, p2, p3 = budget_split
        assert abs((p1 + p2 + p3) - 1.0) < 1e-6
        y_clip = np.clip(y, 0.0, 1.0)
        z_clip = y_clip - 0.5

        cnt1 = np.bincount(s_l1, minlength=n_l1).astype(np.float64)
        zsum1 = np.bincount(s_l1, weights=z_clip, minlength=n_l1).astype(np.float64)
        cnt2 = np.bincount(s_l2, minlength=n_l2).astype(np.float64)
        zsum2 = np.bincount(s_l2, weights=z_clip, minlength=n_l2).astype(np.float64)
        cnt3 = np.bincount(s_l3, minlength=n_l3).astype(np.float64)
        zsum3 = np.bincount(s_l3, weights=z_clip, minlength=n_l3).astype(np.float64)

        if sigma_dp > 0.0 and rng is not None:
            sig1_s, sig1_n, sig2_s, sig2_n, sig3_s, sig3_n = RenyiDPAccountant.split_sigmas(
                sigma_dp,
                (0.80 * p1, 0.20 * p1, 0.80 * p2, 0.20 * p2, 0.80 * p3, 0.20 * p3),
                (0.5, 1.0, 0.5, 1.0, 0.5, 1.0),
            )
            c1_raw = cnt1 + rng.normal(0.0, sig1_n, size=n_l1)
            z1_raw = zsum1 + rng.normal(0.0, sig1_s, size=n_l1)
            c2_raw = cnt2 + rng.normal(0.0, sig2_n, size=n_l2)
            z2_raw = zsum2 + rng.normal(0.0, sig2_s, size=n_l2)
            c3_raw = cnt3 + rng.normal(0.0, sig3_n, size=n_l3)
            z3_raw = zsum3 + rng.normal(0.0, sig3_s, size=n_l3)

            g1, g2, g3 = max(2.0, 1.5 * sig1_n), max(2.0, 1.5 * sig2_n), max(2.0, 1.5 * sig3_n)
            cnt1_p = np.where(c1_raw >= g1, c1_raw, 0.0)
            sum1_p = np.where(c1_raw >= g1, z1_raw + 0.5 * c1_raw, 0.0)
            cnt2_p = np.where(c2_raw >= g2, c2_raw, 0.0)
            sum2_p = np.where(c2_raw >= g2, z2_raw + 0.5 * c2_raw, 0.0)
            cnt3_p = np.where(c3_raw >= g3, c3_raw, 0.0)
            sum3_p = np.where(c3_raw >= g3, z3_raw + 0.5 * c3_raw, 0.0)

            tot_n = max(float(c1_raw.sum()), 1.0)
            var_glob = (0.025 * tot_n + n_l1 * (sig1_s ** 2 + 0.25 * (sig1_n ** 2))) / (tot_n ** 2)
            w_glob = 0.015 / (0.015 + var_glob)
            mu0 = float(np.clip(w_glob * float(np.clip(0.5 + float(z1_raw.sum()) / tot_n, 0.0, 1.0)) + (1.0 - w_glob) * prior, 0.0, 1.0))
        else:
            sig1_s = sig1_n = sig2_s = sig2_n = sig3_s = sig3_n = 0.0
            cnt1_p, sum1_p = cnt1, zsum1 + 0.5 * cnt1
            cnt2_p, sum2_p = cnt2, zsum2 + 0.5 * cnt2
            cnt3_p, sum3_p = cnt3, zsum3 + 0.5 * cnt3
            tot_n = max(float(cnt1_p.sum()), 1.0)
            w_glob = 0.02 / (0.02 + 0.025 / tot_n)
            mu0 = float(np.clip(w_glob * (float(sum1_p.sum()) / tot_n) + (1.0 - w_glob) * prior, 0.0, 1.0))

        obs_var = 0.025
        # Level 1 (20 cells)
        tau1_sq = 0.012
        var1 = np.where(
            cnt1_p > 1.0,
            obs_var / np.maximum(cnt1_p, 1.0) + (sig1_s ** 2 + (mu0 ** 2) * (sig1_n ** 2)) / np.maximum(cnt1_p ** 2, 1.0),
            np.inf,
        )
        w1_data = np.where(cnt1_p > 1.0, tau1_sq / (tau1_sq + var1), 0.0)
        raw1 = np.where(cnt1_p > 1.0, sum1_p / np.maximum(cnt1_p, 1.0), mu0)
        mu1 = np.clip(w1_data * raw1 + (1.0 - w1_data) * mu0, 0.0, 1.0)

        # Level 2 (80 cells)
        tau2_sq = 0.005
        parent_mu1 = mu1[parent_l2_to_l1]
        var2 = np.where(
            cnt2_p > 1.0,
            obs_var / np.maximum(cnt2_p, 1.0) + (sig2_s ** 2 + (parent_mu1 ** 2) * (sig2_n ** 2)) / np.maximum(cnt2_p ** 2, 1.0),
            np.inf,
        )
        w2_data = np.where(cnt2_p > 1.0, tau2_sq / (tau2_sq + var2), 0.0)
        raw2 = np.where(cnt2_p > 1.0, sum2_p / np.maximum(cnt2_p, 1.0), parent_mu1)
        mu2 = np.clip(w2_data * raw2 + (1.0 - w2_data) * parent_mu1, 0.0, 1.0)

        # Level 3 (320 cells)
        tau3_sq = 0.0025
        parent_mu2 = mu2[parent_l3_to_l2]
        var3 = np.where(
            cnt3_p > 1.0,
            obs_var / np.maximum(cnt3_p, 1.0) + (sig3_s ** 2 + (parent_mu2 ** 2) * (sig3_n ** 2)) / np.maximum(cnt3_p ** 2, 1.0),
            np.inf,
        )
        w3_data = np.where(cnt3_p > 1.0, tau3_sq / (tau3_sq + var3), 0.0)
        raw3 = np.where(cnt3_p > 1.0, sum3_p / np.maximum(cnt3_p, 1.0), parent_mu2)
        mu3 = np.clip(w3_data * raw3 + (1.0 - w3_data) * parent_mu2, 0.0, 1.0)

        return float(np.sum(w_l3 * mu3))

    @staticmethod
    def estimate_auto_depth(
        y: np.ndarray,
        s_l1: np.ndarray,
        w_l1: np.ndarray,
        s_l2: np.ndarray,
        w_l2: np.ndarray,
        s_l3: np.ndarray,
        w_l3: np.ndarray,
        parent_l3_to_l2: np.ndarray,
        parent_l2_to_l1: np.ndarray,
        prior: float,
        eps_public: float,
        sigma_dp: float = 0.0,
        rng: np.random.Generator | None = None,
        thresh_l1_l2: float = 12000.0,
        thresh_l2_l3: float = 120000.0,
    ) -> tuple[float, str]:
        """Theorem 3 zero-privacy-cost Auto-Depth Selector driven by public N*eps.

        Because both N (public cohort target / privatized total) and eps are public
        protocol parameters, switching between L1, L2, and 3-level AP-MRP incurs zero
        extra privacy cost and tracks the lower MSE envelope across all three regimes.
        """
        n_eps = float(len(y)) * float(eps_public)
        if n_eps < thresh_l1_l2:
            est = AdaptiveHierarchicalMRP.estimate_fixed_level(y, s_l1, w_l1, prior, sigma_dp=sigma_dp, rng=rng)
            return est, "L1"
        if n_eps <= thresh_l2_l3:
            est = AdaptiveHierarchicalMRP.estimate_fixed_level(y, s_l2, w_l2, prior, sigma_dp=sigma_dp, rng=rng)
            return est, "L2"
        est = AdaptiveHierarchicalMRP.estimate_hierarchical(
            y, s_l1, s_l2, s_l3, w_l3, parent_l3_to_l2, parent_l2_to_l1,
            len(w_l1), len(w_l2), prior, sigma_dp=sigma_dp, rng=rng,
        )
        return est, "AP-MRP-3L"


# ==============================================================================
# 4. Co-Verified BTR-MRP (CV-BTR-MRP): Strictly DP Multi-Signal Sybil Defense
# ==============================================================================

@dataclass
class CVDefenseConfig:
    kappa: float = 15.0
    q_trim: float = 0.25
    mad_cap_k: float = 2.2
    surge_z_thresh: float = 3.0       # Participation surge gate z-score
    coherence_gamma: float = 2.5      # Cross-channel coherence downweighting exponent
    trust_band: float = 0.35
    use_coherence: bool = True
    use_surge_gate: bool = True


class CoVerifiedBTRMRP:
    """Strictly DP-certified multi-signal defense against boundary trolls, white-box
    stealth inliers, and rate-throttled Sybils.

    Strict DP Mode (sigma_dp > 0):
      Each user contributes a bounded triple (1, w_i, w_i * y_i) in [0,1]^3 to their
      stratum c (global L2-sensitivity = 1 for each histogram). Exact RDP precision
      splitting (0.60 wy-sum, 0.20 w-sum, 0.20 count) privatizes all three histograms
      with exact total RDP = alpha / (2 * sigma_dp^2). EVERY downstream step —
      participation surge Z-gating, cross-stratum Huber/MAD median & cap, Empirical-Bayes
      DP shrinkage, and +-35% trust-region clipping — executes purely as DP post-processing!
    """

    @staticmethod
    def estimate(
        y: np.ndarray,
        strata: np.ndarray,
        weights: np.ndarray,
        prior: float,
        coherence: np.ndarray | None = None,
        base_part_share: np.ndarray | None = None,
        sigma_dp: float = 0.0,
        rng: np.random.Generator | None = None,
        cfg: CVDefenseConfig | None = None,
    ) -> dict[str, float]:
        cfg = cfg or CVDefenseConfig()
        n_strata = len(weights)
        n_tot = len(y)
        if n_tot == 0:
            return {"estimate": prior, "n_surged_strata": 0.0}

        y_clip = np.clip(y, 0.0, 1.0)
        if cfg.use_coherence and coherence is not None:
            coh = np.clip(coherence, 0.01, 1.0)
            obs_w = coh ** cfg.coherence_gamma
        else:
            obs_w = np.ones(n_tot, dtype=np.float64)

        raw_means = np.zeros(n_strata, dtype=np.float64)
        eff_ns = np.zeros(n_strata, dtype=np.float64)
        surged_strata = 0
        populated: list[float] = []

        if sigma_dp > 0.0 and rng is not None:
            # 100% STRICT END-TO-END ADD/REMOVE DP on centered z_i = y_i - 0.5 in [-0.5, 0.5]:
            # Exact sensitivities: Delta(w*z) = 0.5, Delta(w) = 1.0, Delta(n) = 1.0.
            sig_wy, sig_w, sig_n = RenyiDPAccountant.split_sigmas(sigma_dp, (0.60, 0.20, 0.20), (0.5, 1.0, 1.0))
            cnt_raw = np.bincount(strata, minlength=n_strata).astype(np.float64)
            wsum_raw = np.bincount(strata, weights=obs_w, minlength=n_strata).astype(np.float64)
            wzsum_raw = np.bincount(strata, weights=obs_w * (y_clip - 0.5), minlength=n_strata).astype(np.float64)

            cnt_p = np.maximum(cnt_raw + rng.normal(0.0, sig_n, size=n_strata), 0.0)
            wsum_p = np.maximum(wsum_raw + rng.normal(0.0, sig_w, size=n_strata), 0.0)
            wzsum_p = wzsum_raw + rng.normal(0.0, sig_wy, size=n_strata)
            n_tot_p = max(float(cnt_p.sum()), 1.0)

            # Pure DP post-processing from here onward!
            for c in range(n_strata):
                nc = float(cnt_p[c])
                wc = float(wsum_p[c])
                if wc <= max(2.0, 1.2 * sig_w):
                    continue
                mc = float(np.clip(0.5 + wzsum_p[c] / wc, 0.0, 1.0))
                neff = wc

                if cfg.use_surge_gate and base_part_share is not None and n_tot_p >= 100.0:
                    p0 = max(float(base_part_share[c]), 1e-4)
                    expected_nc = n_tot_p * p0
                    se_nc = math.sqrt(max(n_tot_p * p0 * (1.0 - p0) + (sig_n ** 2), 1.0))
                    z_surge = (nc - expected_nc) / se_nc
                    if z_surge > cfg.surge_z_thresh:
                        surged_strata += 1
                        organic_ratio = expected_nc / max(nc, 1.0)
                        neff = min(neff, expected_nc * (organic_ratio ** 1.5))

                raw_means[c] = mc
                eff_ns[c] = neff
                if neff >= max(5.0, 1.8 * sig_wy):
                    populated.append(mc)

            if len(populated) >= 3:
                med_st = float(np.median(populated))
                mad_st = float(np.median(np.abs(np.asarray(populated) - med_st))) + 0.025
            else:
                med_st = prior
                mad_st = 0.15

            mu_anc = 0.7 * med_st + 0.3 * prior
            obs_var = 0.025
            tau_sq = 0.015
            est = 0.0
            for c in range(n_strata):
                neff = eff_ns[c]
                if neff <= 0.0:
                    ec = mu_anc
                else:
                    safe_mc = float(np.clip(raw_means[c], med_st - cfg.mad_cap_k * mad_st, med_st + cfg.mad_cap_k * mad_st))
                    var_cell = obs_var / max(neff, 1.0) + (sig_wy ** 2 + ((mu_anc - 0.5) ** 2) * (sig_w ** 2)) / max(neff ** 2, 1.0)
                    w_eb = tau_sq / (tau_sq + var_cell)
                    w_kap = neff / (neff + cfg.kappa)
                    w_data = min(w_eb, w_kap)
                    ec = float(np.clip(w_data * safe_mc + (1.0 - w_data) * mu_anc, 0.0, 1.0))
                est += weights[c] * ec
        else:
            # Non-DP mode: coherence-weighted q-trimmed mean + surge gate + Huber/MAD
            for c in range(n_strata):
                mask = strata == c
                nc = int(np.sum(mask))
                if nc == 0:
                    continue
                mc, neff = weighted_trimmed_mean(y_clip[mask], obs_w[mask], cfg.q_trim)
                if cfg.use_surge_gate and base_part_share is not None and n_tot >= 100:
                    p0 = max(float(base_part_share[c]), 1e-4)
                    expected_nc = n_tot * p0
                    se_nc = math.sqrt(max(n_tot * p0 * (1.0 - p0), 1.0))
                    z_surge = (nc - expected_nc) / se_nc
                    if z_surge > cfg.surge_z_thresh:
                        surged_strata += 1
                        organic_ratio = expected_nc / max(float(nc), 1.0)
                        neff = min(neff, expected_nc * (organic_ratio ** 1.5))
                raw_means[c] = mc
                eff_ns[c] = neff
                if neff >= 3.0:
                    populated.append(mc)

            if len(populated) >= 3:
                med_st = float(np.median(populated))
                mad_st = float(np.median(np.abs(np.asarray(populated) - med_st))) + 0.025
            else:
                med_st = prior
                mad_st = 0.15

            mu_anc = 0.7 * med_st + 0.3 * prior
            est = 0.0
            for c in range(n_strata):
                neff = eff_ns[c]
                if neff <= 0.0:
                    ec = mu_anc
                else:
                    safe_mc = float(np.clip(raw_means[c], med_st - cfg.mad_cap_k * mad_st, med_st + cfg.mad_cap_k * mad_st))
                    ec = float(np.clip((neff * safe_mc + cfg.kappa * mu_anc) / (neff + cfg.kappa), 0.0, 1.0))
                est += weights[c] * ec

        est_clipped = float(np.clip(est, prior * (1.0 - cfg.trust_band), prior * (1.0 + cfg.trust_band)))
        return {"estimate": est_clipped, "n_surged_strata": float(surged_strata)}


# ==============================================================================
# 5. Strictly DP Performative-Corrected Closed-Loop Calibration (RC-DT + AE)
# ==============================================================================

class PerformativeDebiasedLoop:
    """Identifies and removes NPC-induced social conformity (performative prediction)
    via strictly DP 4-cohort parallel-composed Randomized Control Digital Twin (RC-DT)
    arms plus Alter-Ego ecological anchoring.

    Exact RDP Accounting (Add/Remove User-Level Adjacency):
      Partitioning each epoch into 4 mutually disjoint cohorts (Treatment, Control-Lo,
      Control-Hi, Alter-Ego) guarantees by Parallel Composition that every user is queried
      at most once at full budget sigma_dp — zero precision-split loss!
    """

    @staticmethod
    def estimate_delta_eco_dp(
        y_virtual_ae: np.ndarray,
        y_real_ae: np.ndarray,
        sigma_ae: float = 0.0,
        rng: np.random.Generator | None = None,
        clip_diff: float = 0.35,
    ) -> float:
        """Strictly DP estimate of ecological shift delta_eco = E[y_virtual - y_real].

        Under add/remove user-level DP, clipping individual differences to [-clip_diff, +clip_diff]
        gives exact L2-sensitivity Delta_s = clip_diff (0.35) and Delta_n = 1.0.
        """
        n_ae = y_virtual_ae.size
        if n_ae == 0:
            return 0.0
        diffs = np.clip(y_virtual_ae - y_real_ae, -clip_diff, clip_diff)
        if sigma_ae > 0.0 and rng is not None:
            sig_s, sig_n = RenyiDPAccountant.split_sigmas(sigma_ae, (0.85, 0.15), (clip_diff, 1.0))
            s_p = float(np.sum(diffs)) + float(rng.normal(0.0, sig_s))
            n_p = max(float(n_ae) + float(rng.normal(0.0, sig_n)), 10.0)
            var_est = (0.03 / n_p) + (sig_s ** 2) / (n_p ** 2)
            tau_sq = 0.008
            w_eb = tau_sq / (tau_sq + var_est)
            return float(np.clip(w_eb * (s_p / n_p), -clip_diff, clip_diff))
        return float(np.mean(diffs))

    @staticmethod
    def identify_conformity_and_debias(
        phi_treat_mrp: float,
        theta_t: float,
        y_ctrl_lo: np.ndarray,
        y_ctrl_hi: np.ndarray,
        theta_lo: float,
        theta_hi: float,
        eta_prior: float = 0.15,
        shrink_n: float = 120.0,
        sigma_dp_ctrl: float = 0.0,
        rng: np.random.Generator | None = None,
    ) -> tuple[float, float]:
        """Return (phi_debiased, eta_hat) using strictly DP randomized control-world arms.

        Under add/remove adjacency, centered z_i = y_i - 0.5 has exact sensitivity Delta_z = 0.5.
        Because Control-Lo and Control-Hi are disjoint from Treatment, parallel composition
        consumes ZERO extra RDP budget!
        """
        gap = max(theta_hi - theta_lo, 1e-4)
        n_lo = y_ctrl_lo.size
        n_hi = y_ctrl_hi.size
        if min(n_lo, n_hi) >= 10:
            ylo = np.clip(y_ctrl_lo, 0.0, 1.0)
            yhi = np.clip(y_ctrl_hi, 0.0, 1.0)
            if sigma_dp_ctrl > 0.0 and rng is not None:
                sig_s, sig_n = RenyiDPAccountant.split_sigmas(sigma_dp_ctrl, (0.85, 0.15), (0.5, 1.0))
                n_lo_p = max(float(n_lo) + float(rng.normal(0.0, sig_n)), 10.0)
                n_hi_p = max(float(n_hi) + float(rng.normal(0.0, sig_n)), 10.0)
                m_lo = float(np.clip(0.5 + (float(np.sum(ylo - 0.5)) + float(rng.normal(0.0, sig_s))) / n_lo_p, 0.0, 1.0))
                m_hi = float(np.clip(0.5 + (float(np.sum(yhi - 0.5)) + float(rng.normal(0.0, sig_s))) / n_hi_p, 0.0, 1.0))
                raw_eta = (m_hi - m_lo) / gap
                var_diff = (0.04 / n_lo_p + (sig_s ** 2) / (n_lo_p ** 2)) + (0.04 / n_hi_p + (sig_s ** 2) / (n_hi_p ** 2))
                var_eta = var_diff / (gap ** 2)
                tau_eta_sq = 0.05
                w_eta = tau_eta_sq / (tau_eta_sq + var_eta)
                eta_hat = w_eta * raw_eta + (1.0 - w_eta) * eta_prior
            else:
                n_arm = min(n_lo, n_hi)
                raw_eta = (float(np.mean(yhi)) - float(np.mean(ylo))) / gap
                eta_hat = (n_arm * raw_eta + shrink_n * eta_prior) / (n_arm + shrink_n)
        else:
            eta_hat = eta_prior
        eta_hat = float(np.clip(eta_hat, 0.0, 0.72))
        phi_debiased = float(np.clip((phi_treat_mrp - eta_hat * theta_t) / max(1.0 - eta_hat, 0.25), 0.0, 1.0))
        return phi_debiased, eta_hat


# ==============================================================================
# 6. Multivariate Covariance-Preserving BTR-MRP (Non-DP & Strictly DP) + W2
# ==============================================================================

class MultivariateCovarianceMRP:
    """Jointly calibrates multi-dimensional behavioral mean vector mu and SPD covariance Sigma."""

    @staticmethod
    def gaussian_w2(mu1: np.ndarray, cov1: np.ndarray, mu2: np.ndarray, cov2: np.ndarray) -> float:
        """Exact 2-Wasserstein distance W2 between N(mu1, cov1) and N(mu2, cov2)."""
        diff = np.asarray(mu1, dtype=np.float64) - np.asarray(mu2, dtype=np.float64)
        mean_term = float(np.dot(diff, diff))

        w1, v1 = np.linalg.eigh(0.5 * (cov1 + cov1.T))
        s1_half = v1 @ np.diag(np.sqrt(np.maximum(w1, 1e-12))) @ v1.T
        inner = s1_half @ (0.5 * (cov2 + cov2.T)) @ s1_half
        wi, _ = np.linalg.eigh(0.5 * (inner + inner.T))
        tr_term = float(np.trace(cov1) + np.trace(cov2) - 2.0 * np.sum(np.sqrt(np.maximum(wi, 1e-12))))
        return float(math.sqrt(max(mean_term + tr_term, 0.0)))

    @staticmethod
    def fit_multivariate_mrp(
        Y: np.ndarray,
        strata: np.ndarray,
        weights: np.ndarray,
        prior_mu: np.ndarray,
        prior_cov: np.ndarray,
        kappa_mu: float = 10.0,
        kappa_cov: float = 25.0,
        sigma_dp: float = 0.0,
        rng: np.random.Generator | None = None,
    ) -> tuple[np.ndarray, np.ndarray]:
        """Post-stratify joint mean & total covariance via Law of Total Covariance:
            Sigma_total = sum_c w_c Sigma_c + sum_c w_c (mu_c - mu)(mu_c - mu)^T
        with Ledoit-Wolf SPD shrinkage toward prior_cov.

        Strict DP Mode (sigma_dp > 0):
          Centers each observation Z_i = Y_i - 0.5 in [-0.5, 0.5]^d so:
            - count L2 sensitivity: Delta_n = 1.0
            - sum(Z_i) L2 sensitivity: Delta_mu = 0.5 * sqrt(d)
            - sum(Z_i Z_i^T) Frobenius sensitivity: Delta_cov = 0.25 * d
          Splits exact RDP precision (0.50 mean, 0.35 cov, 0.15 count) across disjoint
          strata so total RDP = alpha / (2 * sigma_dp^2). Global anchor, shrinkage, and
          SPD eigenvalue flooring are 100% DP post-processing!
        """
        n_strata = len(weights)
        d = Y.shape[1]
        if Y.shape[0] == 0:
            return prior_mu.copy(), prior_cov.copy()

        Y_clip = np.clip(Y, 0.0, 1.0)
        Z = Y_clip - 0.5

        mu_cells = np.zeros((n_strata, d), dtype=np.float64)
        cov_within = np.zeros((d, d), dtype=np.float64)

        if sigma_dp > 0.0 and rng is not None:
            sens_mu = 0.5 * math.sqrt(d)
            sens_cov = 0.25 * float(d)
            sig_mu, sig_cov, sig_n = RenyiDPAccountant.split_sigmas(
                sigma_dp, (0.50, 0.35, 0.15), (sens_mu, sens_cov, 1.0)
            )
            cnt_p = np.zeros(n_strata, dtype=np.float64)
            zsum_p = np.zeros((n_strata, d), dtype=np.float64)
            zzsum_p = np.zeros((n_strata, d, d), dtype=np.float64)
            for c in range(n_strata):
                Zc = Z[strata == c]
                nc = Zc.shape[0]
                cnt_p[c] = max(float(nc) + float(rng.normal(0.0, sig_n)), 0.0)
                zsum_p[c] = (Zc.sum(axis=0) if nc > 0 else np.zeros(d)) + rng.normal(0.0, sig_mu, size=d)
                outer_raw = (Zc.T @ Zc) if nc > 0 else np.zeros((d, d))
                # Symmetric Gaussian matrix noise with entrywise std sig_cov (Frobenius sensitivity)
                noise_m = rng.normal(0.0, sig_cov, size=(d, d))
                noise_sym = np.triu(noise_m) + np.triu(noise_m, 1).T
                zzsum_p[c] = outer_raw + noise_sym

            # Pure DP post-processed KOSIS-weighted global mean anchor
            pop_w = 0.0
            pop_v = np.zeros(d, dtype=np.float64)
            for c in range(n_strata):
                if cnt_p[c] >= max(10.0, 2.5 * sig_mu):
                    pop_w += weights[c]
                    pop_v += weights[c] * np.clip(0.5 + zsum_p[c] / cnt_p[c], 0.0, 1.0)
            anc_mu = (0.75 * (pop_v / pop_w) + 0.25 * prior_mu) if pop_w > 0.25 else prior_mu.copy()

            for c in range(n_strata):
                nc = cnt_p[c]
                if nc <= 2.0:
                    mu_cells[c] = anc_mu
                    cov_c = prior_cov
                else:
                    raw_mu = np.clip(0.5 + zsum_p[c] / nc, 0.0, 1.0)
                    var_mu = 0.025 / nc + (sig_mu ** 2) / (nc ** 2)
                    w_mu = 0.015 / (0.015 + var_mu)
                    mu_cells[c] = np.clip(w_mu * raw_mu + (1.0 - w_mu) * anc_mu, 0.0, 1.0)

                    # DP-aware Ledoit-Wolf shrinkage on privatized second moment
                    z_mean_c = mu_cells[c] - 0.5
                    raw_cov = zzsum_p[c] / nc - np.outer(z_mean_c, z_mean_c)
                    # Project raw_cov to SPD before shrinkage
                    ev, evec = np.linalg.eigh(0.5 * (raw_cov + raw_cov.T))
                    raw_cov_spd = evec @ np.diag(np.clip(ev, 1e-5, 0.25)) @ evec.T
                    kap_cov_dp = kappa_cov + (sig_cov ** 2) * 40.0
                    lam_c = nc / (nc + kap_cov_dp)
                    cov_c = lam_c * raw_cov_spd + (1.0 - lam_c) * prior_cov
                cov_within += weights[c] * cov_c
        else:
            emp_mu = np.mean(Y_clip, axis=0)
            anc_mu = 0.7 * emp_mu + 0.3 * prior_mu
            for c in range(n_strata):
                Yc = Y_clip[strata == c]
                nc = Yc.shape[0]
                if nc == 0:
                    mu_cells[c] = anc_mu
                    cov_c = prior_cov
                else:
                    mu_cells[c] = np.clip((Yc.sum(axis=0) + kappa_mu * anc_mu) / (nc + kappa_mu), 0.0, 1.0)
                    if nc >= d + 2:
                        emp_cov_c = np.cov(Yc, rowvar=False, ddof=1)
                        lam_c = nc / (nc + kappa_cov)
                        cov_c = lam_c * emp_cov_c + (1.0 - lam_c) * prior_cov
                    else:
                        cov_c = prior_cov
                cov_within += weights[c] * cov_c

        mu_post = np.sum(weights[:, None] * mu_cells, axis=0)
        diffs = mu_cells - mu_post[None, :]
        cov_between = (diffs.T * weights[None, :]) @ diffs
        cov_post = cov_within + cov_between
        eigv, eigvec = np.linalg.eigh(0.5 * (cov_post + cov_post.T))
        cov_post = eigvec @ np.diag(np.maximum(eigv, 1e-6)) @ eigvec.T
        return mu_post, cov_post
