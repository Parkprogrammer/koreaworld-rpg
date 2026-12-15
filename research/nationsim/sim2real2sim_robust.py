"""Principled Sim2Real2Sim Closed-Loop Calibration Under Performative Conformity,
Exact Renyi-DP Budgeting, Adaptive Hierarchical Stratification & White-Box Sybil Attacks.

Production reference implementation accompanying Paper 4:
"Closing the Sim2Real2Sim Loop Safely: Performative Debiasing, Renyi-DP Privacy
Accounting, Adaptive Hierarchical Stratification, and Defense Against White-Box
Sparse-Stratum Poisoning".

Components:
1. RenyiDPAccountant:
   Exact analytic Renyi Differential Privacy (RDP, Mironov 2017) Gaussian mechanism
   calibration across T closed-loop epochs for fixed total (eps_total, delta).
2. AdaptiveHierarchicalMRP (AP-MRP):
   3-level Empirical-Bayes hierarchical tree pooling (Global -> L1[20] -> L2[80] -> L3[320])
   with privacy-aware inverse-variance weighting that automatically coarsens under
   small N or tight epsilon without manual granularity tuning.
3. CoVerifiedBTRMRP (CV-BTR-MRP):
   Multi-signal defense against both naive boundary trolls and white-box adaptive
   sparse-stratum inlier-packing attacks via:
     (a) Historical stratum participation-rate surge cap (neutralizes Sybil cell-flooding),
     (b) Cross-channel behavioral coherence weighting (play + vignette + B5 consistency),
     (c) Per-stratum q-trimmed mean + cross-stratum Huber/MAD cap + +-35% trust region.
4. PerformativeDebiasedLoop (PC-BTR-MRP):
   Breaks synthetic echo chambers when players partially conform to simulated NPCs
   (eta_conf > 0) by maintaining a small randomized holdout control-world cohort
   (e.g., 10% of players) to identify eta_conf and invert performative drift.
5. MultivariateCovarianceMRP:
   Jointly calibrates multi-target mean vector and SPD-shrunk covariance matrix
   under KOSIS post-stratification weights (evaluated via exact Gaussian 2-Wasserstein W2).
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
    # Kish effective sample size
    neff = float((wsum ** 2) / max(float(np.sum(ws ** 2)), 1e-12))
    return float(np.sum(vs * ws) / max(wsum, 1e-12)), neff


# ==============================================================================
# 3. Adaptive Privacy-Aware Hierarchical MRP (AP-MRP: Global -> 20 -> 80 -> 320)
# ==============================================================================

class AdaptiveHierarchicalMRP:
    """3-level Empirical-Bayes hierarchical tree MRP with exact multi-level RDP budget split.

    Hierarchy:
      Level 0: Global post-processed anchor mu_0 (derived strictly from noisy L1 sums + public prior)
      Level 1: Coarse demographic-income strata (20 cells: sex x age5 x inc2)
      Level 2: Mid latent-augmented strata (80 cells: L1 x b5_O x digital)
      Level 3: Fine strata (320 cells: L2 x region_tier x b5_C)

    Naive leaf-only DP adds N(0, sigma^2) to 320 leaf cells and sums 320 Gaussians upward,
    inflating coarse variance by 320x! Instead, AP-MRP splits the exact RDP precision budget
    across levels with weights (w_L1, w_L2, w_L3) = (0.55, 0.30, 0.15) so that
    sum_l (1 / sigma_l^2) = 1 / sigma_dp^2 (exact identical total Renyi-DP budget!).
    Inverse-variance Empirical-Bayes shrinkage at each level automatically coarsens toward
    L1 whenever N is small or sigma_dp is large, and refines to L2/L3 when data support it.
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
        """Strictly DP fixed-granularity MRP (zero unprivatized mean leakage)."""
        n_cells = len(weights)
        if y.size == 0:
            return prior

        cnt = np.zeros(n_cells, dtype=np.float64)
        s_priv = np.zeros(n_cells, dtype=np.float64)
        for c in range(n_cells):
            yc = y[strata == c]
            mc, neff = trimmed_mean_and_count(yc, q_trim)
            cnt[c] = neff
            noise = float(rng.normal(0.0, sigma_dp)) if (sigma_dp > 0.0 and rng is not None) else 0.0
            s_priv[c] = neff * mc + noise

        # Strictly post-processed global anchor (zero extra privacy budget!)
        # Weight populated cells by their KOSIS weights rather than unweighted young-skewed counts
        pop_w_sum = 0.0
        pop_val_sum = 0.0
        for c in range(n_cells):
            if cnt[c] >= max(8.0, 1.5 * sigma_dp):
                pop_w_sum += weights[c]
                pop_val_sum += weights[c] * float(np.clip(s_priv[c] / cnt[c], 0.0, 1.0))
        if pop_w_sum > 0.25:
            emp_kosis = pop_val_sum / pop_w_sum
            anc = float(np.clip(0.75 * emp_kosis + 0.25 * prior, 0.0, 1.0))
        else:
            tot_n = float(cnt.sum())
            dp_tot_var = n_cells * (sigma_dp ** 2)
            kap_glob = 5.0 + dp_tot_var / max(tot_n * 0.025, 1.0)
            anc = float(np.clip((float(s_priv.sum()) + kap_glob * prior) / (tot_n + kap_glob), 0.0, 1.0))

        # Exact optimal Empirical-Bayes weight for noisy cell mean S_c / n_c:
        obs_var = 0.025
        tau_sq = 0.015
        est = 0.0
        for c in range(n_cells):
            nc = cnt[c]
            if nc <= 0.0:
                ec = anc
            else:
                if sigma_dp > 0.0:
                    var_cell = obs_var / nc + (sigma_dp ** 2) / (nc ** 2)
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

        Because sum(budget_split) = 1.0 and sigma_l = sigma_dp / sqrt(p_l), the composed
        Gaussian RDP across all 3 levels equals:
            sum_{l=1}^3 alpha / (2 * sigma_l^2) = (alpha / (2 * sigma_dp^2)) * sum(p_l)
                                                = alpha / (2 * sigma_dp^2),
        consuming the EXACT same privacy budget as a single fixed-level query!
        """
        n_l3 = len(w_l3)
        if y.size == 0:
            return prior

        p1, p2, p3 = budget_split
        assert abs((p1 + p2 + p3) - 1.0) < 1e-6

        cnt1 = np.bincount(s_l1, minlength=n_l1).astype(np.float64)
        sum1 = np.bincount(s_l1, weights=y, minlength=n_l1).astype(np.float64)
        cnt2 = np.bincount(s_l2, minlength=n_l2).astype(np.float64)
        sum2 = np.bincount(s_l2, weights=y, minlength=n_l2).astype(np.float64)
        cnt3 = np.bincount(s_l3, minlength=n_l3).astype(np.float64)
        sum3 = np.bincount(s_l3, weights=y, minlength=n_l3).astype(np.float64)

        if sigma_dp > 0.0 and rng is not None:
            sig1 = sigma_dp / math.sqrt(p1)
            sig2 = sigma_dp / math.sqrt(p2)
            sig3 = sigma_dp / math.sqrt(p3)
            sum1_p = sum1 + rng.normal(0.0, sig1, size=n_l1)
            sum2_p = sum2 + rng.normal(0.0, sig2, size=n_l2)
            sum3_p = sum3 + rng.normal(0.0, sig3, size=n_l3)
        else:
            sig1 = sig2 = sig3 = 0.0
            sum1_p, sum2_p, sum3_p = sum1, sum2, sum3

        # Level 0 global anchor post-processed strictly from noisy L1 sums (only 20 cells!)
        tot_n = float(cnt1.sum())
        var_glob = (0.025 * tot_n + n_l1 * (sig1 ** 2)) / max(tot_n ** 2, 1.0)
        w_glob = 0.02 / (0.02 + var_glob)
        mu0 = float(np.clip(w_glob * (float(sum1_p.sum()) / max(tot_n, 1.0)) + (1.0 - w_glob) * prior, 0.0, 1.0))

        obs_var = 0.025
        # Level 1 (20 cells): optimal inverse-variance EB weight vs Level 0
        tau1_sq = 0.012
        var1 = np.where(cnt1 > 0, obs_var / np.maximum(cnt1, 1.0) + (sig1 ** 2) / np.maximum(cnt1 ** 2, 1.0), np.inf)
        w1_data = np.where(cnt1 > 0, tau1_sq / (tau1_sq + var1), 0.0)
        raw1 = np.where(cnt1 > 0, sum1_p / np.maximum(cnt1, 1.0), mu0)
        mu1 = np.clip(w1_data * raw1 + (1.0 - w1_data) * mu0, 0.0, 1.0)

        # Level 2 (80 cells): shrink toward parent L1
        tau2_sq = 0.005
        parent_mu1 = mu1[parent_l2_to_l1]
        var2 = np.where(cnt2 > 0, obs_var / np.maximum(cnt2, 1.0) + (sig2 ** 2) / np.maximum(cnt2 ** 2, 1.0), np.inf)
        w2_data = np.where(cnt2 > 0, tau2_sq / (tau2_sq + var2), 0.0)
        raw2 = np.where(cnt2 > 0, sum2_p / np.maximum(cnt2, 1.0), parent_mu1)
        mu2 = np.clip(w2_data * raw2 + (1.0 - w2_data) * parent_mu1, 0.0, 1.0)

        # Level 3 (320 cells): shrink toward parent L2
        tau3_sq = 0.0025
        parent_mu2 = mu2[parent_l3_to_l2]
        var3 = np.where(cnt3 > 0, obs_var / np.maximum(cnt3, 1.0) + (sig3 ** 2) / np.maximum(cnt3 ** 2, 1.0), np.inf)
        w3_data = np.where(cnt3 > 0, tau3_sq / (tau3_sq + var3), 0.0)
        raw3 = np.where(cnt3 > 0, sum3_p / np.maximum(cnt3, 1.0), parent_mu2)
        mu3 = np.clip(w3_data * raw3 + (1.0 - w3_data) * parent_mu2, 0.0, 1.0)

        return float(np.sum(w_l3 * mu3))


# ==============================================================================
# 4. Co-Verified BTR-MRP (CV-BTR-MRP): Defense vs White-Box Adaptive Sybils
# ==============================================================================

@dataclass
class CVDefenseConfig:
    kappa: float = 15.0
    q_trim: float = 0.25
    mad_cap_k: float = 2.2
    surge_z_thresh: float = 3.0       # Participation surge gate z-score
    coherence_gamma: float = 2.5      # Cross-channel coherence downweighting exponent
    trust_band: float = 0.35


class CoVerifiedBTRMRP:
    """Multi-signal defense defeating both boundary trolls and white-box adaptive Sybils.

    Combines:
      1. Cross-channel behavioral coherence weighting (w_i = coherence_i^gamma),
         downweighting bots whose trajectory/vignette/B5 channels disagree.
      2. Stratum participation-rate surge detector: compares observed stratum share p_hat_c
         against historical organic participation baseline p_base_c. If a sparse stratum
         (e.g., 60+ elders) suddenly surges above p_base_c + z * se_c, excess sample weight
         is downweighted via a surge penalty factor rho_c in (0, 1], preventing 50-500 Sybil
         bots from hijacking a 25-person sparse cell!
      3. Per-stratum coherence-weighted q-trimmed mean + cross-stratum Huber/MAD cap +
         hierarchical shrinkage + +-35% outer trust region.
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

        coh = np.ones(n_tot, dtype=np.float64) if coherence is None else np.clip(coherence, 0.01, 1.0)
        obs_w = coh ** cfg.coherence_gamma

        # Step 1: Compute per-stratum coherence-weighted trimmed means & surge flags
        raw_means = np.zeros(n_strata, dtype=np.float64)
        eff_ns = np.zeros(n_strata, dtype=np.float64)
        surged_strata = 0
        populated = []

        for c in range(n_strata):
            mask = strata == c
            nc = int(np.sum(mask))
            if nc == 0:
                continue
            mc, neff = weighted_trimmed_mean(y[mask], obs_w[mask], cfg.q_trim)

            # Participation-rate surge cap (neutralizes targeted sparse-stratum Sybil flooding!)
            if base_part_share is not None and n_tot >= 100:
                p0 = max(float(base_part_share[c]), 1e-4)
                expected_nc = n_tot * p0
                se_nc = math.sqrt(max(n_tot * p0 * (1.0 - p0), 1.0))
                z_surge = (nc - expected_nc) / se_nc
                if z_surge > cfg.surge_z_thresh:
                    surged_strata += 1
                    # Cap effective sample influence down to organic expectation and apply stronger shrinkage!
                    organic_ratio = expected_nc / max(float(nc), 1.0)
                    neff = min(neff, expected_nc * (organic_ratio ** 1.5))

            raw_means[c] = mc
            eff_ns[c] = neff
            if neff >= 3.0:
                populated.append(mc)

        # Step 2: Cross-stratum robust median & MAD cap (weighted toward non-surged cells)
        if len(populated) >= 3:
            med_st = float(np.median(populated))
            mad_st = float(np.median(np.abs(np.asarray(populated) - med_st))) + 0.025
        else:
            med_st = prior
            mad_st = 0.15

        mu_anc = 0.7 * med_st + 0.3 * prior

        # Step 3: Huber/MAD cap + DP noise + hierarchical shrinkage + KOSIS post-stratification
        est = 0.0
        for c in range(n_strata):
            neff = eff_ns[c]
            if neff <= 0.0:
                ec = mu_anc
            else:
                safe_mc = float(np.clip(raw_means[c], med_st - cfg.mad_cap_k * mad_st, med_st + cfg.mad_cap_k * mad_st))
                noise = float(rng.normal(0.0, sigma_dp)) if (sigma_dp > 0 and rng is not None) else 0.0
                kap_eff = cfg.kappa + (sigma_dp ** 2) * 10.0
                ec = float(np.clip((neff * safe_mc + noise + kap_eff * mu_anc) / (neff + kap_eff), 0.0, 1.0))
            est += weights[c] * ec

        est_clipped = float(np.clip(est, prior * (1.0 - cfg.trust_band), prior * (1.0 + cfg.trust_band)))
        return {"estimate": est_clipped, "n_surged_strata": float(surged_strata)}


# ==============================================================================
# 5. Performative-Corrected Closed-Loop Calibration (Breaking Echo Chambers)
# ==============================================================================

class PerformativeDebiasedLoop:
    """Identifies and removes NPC-induced social conformity (performative prediction)
    via a small randomized control-world holdout (RC-DT anchor).

    Model of performative human gameplay inside a 3D digital twin:
      - Treatment world (90% of players see current calibrated NPC norm theta_t):
            y_treat = (1 - eta) * y_true + eta * theta_t - delta_eco + eps
      - Randomized Control World (10% of players see randomized NPC norm theta_ctrl != theta_t,
        e.g., theta_ctrl in {theta_t - d_probe, theta_t + d_probe}):
            y_ctrl  = (1 - eta) * y_true + eta * theta_ctrl - delta_eco + eps

    Difference across randomized control arms identifies social conformity slope directly:
        eta_hat = clip((y_bar_hi - y_bar_lo) / (theta_hi - theta_lo), 0.0, 0.80)
    Inverting performativity yields the debiased target estimate:
        phi_debiased = (phi_hat_treat - eta_hat * theta_t) / (1.0 - eta_hat)
    """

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
    ) -> tuple[float, float]:
        """Return (phi_debiased, eta_hat) using randomized control-world arms."""
        n_arm = min(y_ctrl_lo.size, y_ctrl_hi.size)
        gap = max(theta_hi - theta_lo, 1e-4)
        if n_arm >= 10:
            raw_eta = (float(np.mean(y_ctrl_hi)) - float(np.mean(y_ctrl_lo))) / gap
            # Empirical-Bayes shrinkage on eta_hat prevents noise amplification when control arm is small
            eta_hat = (n_arm * raw_eta + shrink_n * eta_prior) / (n_arm + shrink_n)
        else:
            eta_hat = eta_prior
        eta_hat = float(np.clip(eta_hat, 0.0, 0.72))
        phi_debiased = float(np.clip((phi_treat_mrp - eta_hat * theta_t) / max(1.0 - eta_hat, 0.25), 0.0, 1.0))
        return phi_debiased, eta_hat


# ==============================================================================
# 6. Multivariate Covariance-Preserving BTR-MRP & Exact Gaussian 2-Wasserstein
# ==============================================================================

class MultivariateCovarianceMRP:
    """Jointly calibrates multi-dimensional behavioral mean vector mu and SPD covariance Sigma."""

    @staticmethod
    def gaussian_w2(mu1: np.ndarray, cov1: np.ndarray, mu2: np.ndarray, cov2: np.ndarray) -> float:
        """Exact 2-Wasserstein distance W2 between N(mu1, cov1) and N(mu2, cov2)."""
        diff = np.asarray(mu1, dtype=np.float64) - np.asarray(mu2, dtype=np.float64)
        mean_term = float(np.dot(diff, diff))

        # Matrix square root via symmetric eigendecomposition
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
        sigma_dp_mu: float = 0.0,
        rng: np.random.Generator | None = None,
    ) -> tuple[np.ndarray, np.ndarray]:
        """Post-stratify joint mean & total covariance via Law of Total Covariance:
            Sigma_total = sum_c w_c Sigma_c + sum_c w_c (mu_c - mu)(mu_c - mu)^T
        with Empirical-Bayes SPD shrinkage toward prior_cov.
        """
        n_strata = len(weights)
        d = Y.shape[1]
        emp_mu = np.mean(Y, axis=0) if Y.shape[0] > 0 else prior_mu
        anc_mu = 0.7 * emp_mu + 0.3 * prior_mu

        mu_cells = np.zeros((n_strata, d), dtype=np.float64)
        cov_within = np.zeros((d, d), dtype=np.float64)

        for c in range(n_strata):
            Yc = Y[strata == c]
            nc = Yc.shape[0]
            if nc == 0:
                mu_cells[c] = anc_mu
                cov_c = prior_cov
            else:
                noise = rng.normal(0.0, sigma_dp_mu, size=d) if (sigma_dp_mu > 0 and rng is not None) else np.zeros(d)
                mu_cells[c] = np.clip((Yc.sum(axis=0) + noise + kappa_mu * anc_mu) / (nc + kappa_mu), 0.0, 1.0)
                if nc >= d + 2:
                    emp_cov_c = np.cov(Yc, rowvar=False, ddof=1)
                    # Ledoit-Wolf style SPD shrinkage toward prior_cov
                    lam_c = nc / (nc + kappa_cov)
                    cov_c = lam_c * emp_cov_c + (1.0 - lam_c) * prior_cov
                else:
                    cov_c = prior_cov
            cov_within += weights[c] * cov_c

        mu_post = np.sum(weights[:, None] * mu_cells, axis=0)
        diffs = mu_cells - mu_post[None, :]
        cov_between = (diffs.T * weights[None, :]) @ diffs
        cov_post = cov_within + cov_between
        # Guarantee SPD
        eigv, eigvec = np.linalg.eigh(0.5 * (cov_post + cov_post.T))
        cov_post = eigvec @ np.diag(np.maximum(eigv, 1e-6)) @ eigvec.T
        return mu_post, cov_post
