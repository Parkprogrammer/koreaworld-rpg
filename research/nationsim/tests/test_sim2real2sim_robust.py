"""Unit tests for Paper 4 production calibration module (research/nationsim/sim2real2sim_robust.py)."""
from __future__ import annotations

import math
import numpy as np

from nationsim.sim2real2sim_robust import (
    AdaptiveHierarchicalMRP,
    CVDefenseConfig,
    CoVerifiedBTRMRP,
    MultivariateCovarianceMRP,
    PerformativeDebiasedLoop,
    RenyiDPAccountant,
)


def test_rdp_accountant_and_exact_precision_split():
    # Exact monotonic sigma vs T and exact RDP precision split identity
    sig_5 = RenyiDPAccountant.calibrate_sigma(eps_total=2.0, n_epochs=5, delta=1e-5)
    sig_20 = RenyiDPAccountant.calibrate_sigma(eps_total=2.0, n_epochs=20, delta=1e-5)
    assert sig_20 > sig_5 > 0.0
    eps_check, _ = RenyiDPAccountant.eps_from_sigma(sig_20, n_epochs=20, delta=1e-5)
    assert abs(eps_check - 2.0) < 1e-3

    # Exact composition of precision-split sub-queries
    weights = (0.55, 0.30, 0.15)
    sens = (1.0, 2.0, 0.5)
    sigs = RenyiDPAccountant.split_sigmas(sig_5, weights, sens)
    alpha = 4.0
    rdp_sum = sum(RenyiDPAccountant.rdp_gaussian(alpha, s, d) for s, d in zip(sigs, sens))
    rdp_tot = RenyiDPAccountant.rdp_gaussian(alpha, sig_5, 1.0)
    assert abs(rdp_sum - rdp_tot) < 1e-12

    # Theorem 2 scaling: T* grows as sqrt(eps_total)
    t1 = RenyiDPAccountant.optimal_cadence_theory(0.10, 16000.0, 0.8, 25.0)
    t2 = RenyiDPAccountant.optimal_cadence_theory(0.10, 16000.0, 3.2, 25.0)
    assert abs((t2 / t1) - 2.0) < 1e-6
    print(f"  RDP & split OK: sig_5={sig_5:.3f}, sig_20={sig_20:.3f}, T*(3.2)/T*(0.8)={t2/t1:.3f}")


def test_strict_dp_performative_debiasing():
    rng = np.random.default_rng(7)
    phi_star = 0.52
    eta_true = 0.40
    delta_eco = -0.05
    theta_t = 0.36
    theta_lo, theta_hi = 0.18, 0.54
    n_arm = 400
    sig_dp = RenyiDPAccountant.calibrate_sigma(2.0, n_epochs=10, delta=1e-5)

    y_lo = np.clip((1 - eta_true) * phi_star + eta_true * theta_lo + delta_eco + rng.normal(0, 0.08, n_arm), 0, 1)
    y_hi = np.clip((1 - eta_true) * phi_star + eta_true * theta_hi + delta_eco + rng.normal(0, 0.08, n_arm), 0, 1)
    y_ae_virt = np.clip((1 - eta_true) * phi_star + eta_true * theta_t + delta_eco + rng.normal(0, 0.08, 400), 0, 1)
    y_ae_real = np.clip((1 - eta_true) * phi_star + eta_true * theta_t + rng.normal(0, 0.06, 400), 0, 1)

    # Disjoint Alter-Ego cohort uses full sig_dp via parallel composition (zero extra RDP)
    delta_hat = PerformativeDebiasedLoop.estimate_delta_eco_dp(y_ae_virt, y_ae_real, sigma_ae=sig_dp, rng=rng)
    assert abs(delta_hat - delta_eco) < 0.03

    phi_treat = (1 - eta_true) * phi_star + eta_true * theta_t + delta_eco - delta_hat
    phi_deb, eta_hat = PerformativeDebiasedLoop.identify_conformity_and_debias(
        phi_treat, theta_t, y_lo - delta_hat, y_hi - delta_hat, theta_lo, theta_hi,
        sigma_dp_ctrl=sig_dp, rng=rng,
    )
    assert abs(eta_hat - eta_true) < 0.12
    assert abs(phi_deb - phi_star) < 0.06
    print(f"  Strict-DP performative OK: delta_hat={delta_hat:.3f}, eta_hat={eta_hat:.3f}, phi_deb={phi_deb:.3f}")


def test_strict_dp_coverified_and_multivariate():
    rng = np.random.default_rng(11)
    w = np.full(10, 0.1)
    base_p = np.array([0.16, 0.16, 0.15, 0.15, 0.12, 0.10, 0.08, 0.04, 0.02, 0.02])
    n_leg = 2000
    s_leg = rng.choice(10, size=n_leg, p=base_p)
    y_leg = np.clip(0.55 + rng.normal(0, 0.08, size=n_leg), 0, 1)
    c_leg = np.clip(rng.normal(0.85, 0.07, size=n_leg), 0.4, 0.99)

    # Inject 300 stealth bots into sparse strata 8 & 9
    s_bot = rng.choice([8, 9], size=300)
    y_bot = np.full(300, 0.25)
    c_bot = np.clip(rng.normal(0.30, 0.08, size=300), 0.05, 0.55)

    sig_dp = RenyiDPAccountant.calibrate_sigma(2.0, n_epochs=1, delta=1e-5)
    res_dp = CoVerifiedBTRMRP.estimate(
        np.concatenate([y_leg, y_bot]),
        np.concatenate([s_leg, s_bot]),
        w,
        prior=0.58,
        coherence=np.concatenate([c_leg, c_bot]),
        base_part_share=base_p,
        sigma_dp=sig_dp,
        rng=rng,
    )
    assert res_dp["n_surged_strata"] >= 2.0
    assert abs(res_dp["estimate"] - 0.55) < 0.05

    # Strictly DP Multivariate SPD covariance MRP
    cov_true = np.array([[0.02, 0.012], [0.012, 0.02]])
    Y = np.clip(rng.multivariate_normal([0.5, 0.5], cov_true, size=4000), 0.0, 1.0)
    s_mv = rng.integers(0, 10, size=4000)
    mu_mv, cov_mv = MultivariateCovarianceMRP.fit_multivariate_mrp(
        Y, s_mv, w, np.array([0.55, 0.45]), np.diag([0.03, 0.03]), sigma_dp=sig_dp, rng=rng
    )
    eigvals = np.linalg.eigvalsh(cov_mv)
    assert np.all(eigvals > 0.0)
    w2_mv = MultivariateCovarianceMRP.gaussian_w2(np.array([0.5, 0.5]), cov_true, mu_mv, cov_mv)
    w2_diag = MultivariateCovarianceMRP.gaussian_w2(np.array([0.5, 0.5]), cov_true, mu_mv, np.diag(np.diag(cov_mv)))
    assert w2_mv < w2_diag
    print(f"  Strict-DP CV-BTR-MRP OK (est={res_dp['estimate']:.3f}, surged={int(res_dp['n_surged_strata'])}) | DP W2 mv={w2_mv:.4f} < diag={w2_diag:.4f}")


if __name__ == "__main__":
    test_rdp_accountant_and_exact_precision_split()
    test_strict_dp_performative_debiasing()
    test_strict_dp_coverified_and_multivariate()
    print("ALL TESTS PASSED")
