"""Unit verification tests for sim2real2sim_robust.py (Paper 4 production module)."""
from __future__ import annotations

import sys
from pathlib import Path

import numpy as np

REPO = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(REPO / "research"))

from nationsim.sim2real2sim_robust import (  # noqa: E402
    AdaptiveHierarchicalMRP,
    CoVerifiedBTRMRP,
    MultivariateCovarianceMRP,
    PerformativeDebiasedLoop,
    RenyiDPAccountant,
)


def test_rdp_accountant():
    for eps_target in (1.0, 2.0, 4.0):
        for T in (1, 10, 25):
            sig = RenyiDPAccountant.calibrate_sigma(eps_target, n_epochs=T, delta=1e-5, sensitivity=1.0)
            eps_got, alpha = RenyiDPAccountant.eps_from_sigma(sig, n_epochs=T, delta=1e-5, sensitivity=1.0)
            assert eps_got <= eps_target + 1e-4, f"RDP violated: {eps_got} > {eps_target}"
            assert eps_got >= eps_target - 1e-2, f"RDP not tight: {eps_got} vs {eps_target}"
            assert alpha > 1.0
    # More epochs at fixed total budget must require strictly larger per-epoch sigma
    s5 = RenyiDPAccountant.calibrate_sigma(2.0, 5)
    s20 = RenyiDPAccountant.calibrate_sigma(2.0, 20)
    assert s20 > s5 * 1.8
    print(f"  RDP accountant OK: eps=2.0 T=5 -> sigma={s5:.3f}, T=20 -> sigma={s20:.3f}")


def test_performative_debiasing():
    rng = np.random.default_rng(7)
    eta_true = 0.35
    phi_true = 0.50
    theta_t = 0.72
    # Treatment players partially conform to theta_t
    phi_treat = (1.0 - eta_true) * phi_true + eta_true * theta_t
    # Randomized control arms at 0.35 and 0.75
    y_lo = (1.0 - eta_true) * phi_true + eta_true * 0.35 + rng.normal(0.0, 0.05, size=300)
    y_hi = (1.0 - eta_true) * phi_true + eta_true * 0.75 + rng.normal(0.0, 0.05, size=300)
    phi_deb, eta_hat = PerformativeDebiasedLoop.identify_conformity_and_debias(
        phi_treat, theta_t, y_lo, y_hi, 0.35, 0.75, shrink_n=20.0
    )
    assert abs(eta_hat - eta_true) < 0.04, f"Bad eta_hat: {eta_hat}"
    assert abs(phi_deb - phi_true) < 0.02, f"Bad phi_deb: {phi_deb}"
    print(f"  Performative debiasing OK: eta_hat={eta_hat:.3f} (true {eta_true}), phi_deb={phi_deb:.3f} (true {phi_true})")


def test_coverified_and_multivariate():
    rng = np.random.default_rng(42)
    # 10 strata with last 2 sparse high-weight strata
    w = np.array([0.08] * 8 + [0.18, 0.18])
    base_p = np.array([0.12] * 8 + [0.02, 0.02])
    y_leg = np.clip(0.55 + rng.normal(0.0, 0.08, size=1000), 0.0, 1.0)
    s_leg = rng.choice(10, size=1000, p=base_p)
    coh_leg = rng.uniform(0.75, 0.98, size=1000)

    # Inject 200 white-box stealth bots into strata 8 & 9 (majority takeover!) with low coherence
    s_bot = rng.choice([8, 9], size=200)
    y_bot = np.full(200, 0.28)
    coh_bot = rng.uniform(0.15, 0.35, size=200)

    out = CoVerifiedBTRMRP.estimate(
        np.concatenate([y_leg, y_bot]),
        np.concatenate([s_leg, s_bot]),
        w,
        prior=0.58,
        coherence=np.concatenate([coh_leg, coh_bot]),
        base_part_share=base_p,
    )
    assert out["n_surged_strata"] >= 2
    assert abs(out["estimate"] - 0.55) < 0.04, f"CV-BTR-MRP failed under surge: {out}"

    # Multivariate W2 test
    mu_true = np.array([0.50, 0.45, 0.60])
    cov_true = np.array([[0.02, -0.01, 0.005], [-0.01, 0.025, -0.004], [0.005, -0.004, 0.018]])
    Y = rng.multivariate_normal(mu_true, cov_true, size=4000)
    st = rng.integers(0, 4, size=4000)
    mu_hat, cov_hat = MultivariateCovarianceMRP.fit_multivariate_mrp(
        Y, st, np.full(4, 0.25), prior_mu=np.array([0.55, 0.50, 0.55]), prior_cov=np.eye(3) * 0.02
    )
    w2_mv = MultivariateCovarianceMRP.gaussian_w2(mu_true, cov_true, mu_hat, cov_hat)
    w2_diag = MultivariateCovarianceMRP.gaussian_w2(mu_true, cov_true, mu_hat, np.diag(np.diag(cov_hat)))
    assert w2_mv < w2_diag * 0.5, f"Multivariate W2 ({w2_mv}) should beat diagonal ({w2_diag})"
    print(f"  CV-BTR-MRP OK (est={out['estimate']:.3f}, surged={int(out['n_surged_strata'])}) | W2 mv={w2_mv:.4f} vs diag={w2_diag:.4f}")


if __name__ == "__main__":
    test_rdp_accountant()
    test_performative_debiasing()
    test_coverified_and_multivariate()
    print("[PASS] test_sim2real2sim_robust: RDP, Performative Debiasing, CV-BTR-MRP, Multivariate W2")
