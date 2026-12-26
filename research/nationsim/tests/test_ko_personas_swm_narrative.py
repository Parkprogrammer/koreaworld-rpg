#!/usr/bin/env python3
"""Unit and integration tests for Round 14 Wave 3 KO-Personas 51M SWM + Narrative + HF pipeline.

Runs cleanly under stock python3 (all pure-Python tests pass with zero ImportError)
and runs ALL tests (0 skipped) under an environment with pyarrow + duckdb
(e.g. /tmp/ko-personas-venv/bin/python).
"""
from __future__ import annotations

import importlib.util
import json
import os
import re
import shutil
import sys
import tempfile
import unittest
from pathlib import Path

REPO = Path(__file__).resolve().parents[3]
SCRIPTS_DIR = REPO / "scripts"
if str(SCRIPTS_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPTS_DIR))

import render_ko_personas_prose as renderer
import publish_ko_personas_hf as publisher

HAS_PARQUET = (
    importlib.util.find_spec("pyarrow") is not None
    and importlib.util.find_spec("duckdb") is not None
    and importlib.util.find_spec("numpy") is not None
)

BANNED_PUNCT = ("\u2013", "\u2014", "\u00b7")
PII_PATTERNS = (
    re.compile(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}"),
    re.compile(r"\b\d{6}-\d{7}\b"),
    re.compile(r"\b01[016789]-\d{3,4}-\d{4}\b"),
    re.compile(r"https?://"),
    re.compile(r"\d+\s*번지"),
)


class TestPurePythonProseAndBlocklist(unittest.TestCase):
    def test_josa_hangul_and_digits(self) -> None:
        self.assertEqual(renderer.josa("김민수", "은/는"), "김민수는")
        self.assertEqual(renderer.josa("김정훈", "은/는"), "김정훈은")
        self.assertEqual(renderer.josa("독서", "을/를"), "독서를")
        self.assertEqual(renderer.josa("등산", "을/를"), "등산을")
        self.assertEqual(renderer.josa("서울", "으로/로"), "서울로")  # ㄹ batchim -> 로
        self.assertEqual(renderer.josa("부산", "으로/로"), "부산으로")
        self.assertEqual(renderer.josa("대구", "으로/로"), "대구로")
        self.assertEqual(renderer.josa("개발자", "으로서/로서"), "개발자로서")
        self.assertEqual(renderer.josa("교사", "으로서/로서"), "교사로서")
        self.assertEqual(renderer.josa("팀장", "으로서/로서"), "팀장으로서")
        self.assertEqual(renderer.josa("모델", "으로서/로서"), "모델로서")
        # DIGIT_BATCHIM: 1, 7, 8 -> ㄹ batchim (jong=8) -> 로/로서
        self.assertEqual(renderer.josa_only("1", "으로/로"), "로")
        self.assertEqual(renderer.josa_only("7", "으로/로"), "로")
        self.assertEqual(renderer.josa_only("8", "으로/로"), "로")
        self.assertEqual(renderer.josa_only("3", "으로/로"), "으로")
        self.assertEqual(renderer.josa_only("2", "은/는"), "는")
        self.assertEqual(renderer.josa_only("0", "은/는"), "은")
        # Trailing punctuation stripped
        self.assertEqual(renderer.josa_only("서울!", "으로/로"), "로")
        self.assertEqual(renderer.josa_only("부산)", "은/는"), "은")

    def test_blocklist_exact_295_parity_with_wave1_js(self) -> None:
        js_path = REPO / "research" / "seoulsim" / "society" / "persona-modules" / "pgm-korea.mjs"
        js_text = js_path.read_text(encoding="utf-8")
        m = re.search(r"export const BLOCKED_POLITICIAN_NAMES = new Set\(\[(.*?)\]\);", js_text, re.S)
        self.assertIsNotNone(m, "BLOCKED_POLITICIAN_NAMES block not found in pgm-korea.mjs")
        js_names = frozenset(re.findall(r"'([^']+)'", m.group(1)))
        self.assertEqual(len(js_names), 295)
        self.assertEqual(len(renderer.BLOCKED_POLITICIAN_NAMES), 295)
        self.assertEqual(renderer.BLOCKED_POLITICIAN_NAMES, js_names)

    def test_blocklist_unicode_adversarial_normalization(self) -> None:
        self.assertTrue(renderer.is_blocked_public_figure_name("윤석열"))
        self.assertTrue(renderer.is_blocked_public_figure_name("윤\u200b석\u200d열"))
        self.assertTrue(renderer.is_blocked_public_figure_name("이\u034f재\ufe0f명"))
        self.assertTrue(renderer.is_blocked_public_figure_name("\ufeff김 정 훈!"))
        self.assertTrue(renderer.is_blocked_public_figure_name("박\u0301정\u0308훈"))
        # Lone surrogate safe
        self.assertTrue(renderer.is_blocked_public_figure_name("이\ud800은주"))
        self.assertFalse(renderer.is_blocked_public_figure_name("탁서준"))
        self.assertFalse(renderer.is_blocked_public_figure_name(""))

    def test_resolve_korean_name_no_gita_and_rerolls_blocked(self) -> None:
        # surname_id == 40 ("기타") must never leak "기타"
        for aid in range(100):
            name = renderer.resolve_korean_name(aid, 40, aid % 150, 1985, aid % 2)
            self.assertNotIn("기타", name)
            self.assertFalse(renderer.is_blocked_public_figure_name(name))

        # Blocked raw pairs (김+정훈, 박+정훈, 윤+상현, 이+은주, 김+영진) must reroll within cohort
        blocked_inputs = [
            (0, 60, 1980, 0),  # 김정훈
            (2, 60, 1981, 0),  # 박정훈
            (7, 71, 1979, 0),  # 윤상현
            (1, 83, 1982, 1),  # 이은주
            (0, 73, 1983, 0),  # 김영진
        ]
        for idx, (sid, gid, by, sex) in enumerate(blocked_inputs):
            name = renderer.resolve_korean_name(idx + 500, sid, gid, by, sex)
            self.assertFalse(renderer.is_blocked_public_figure_name(name), f"blocked name leaked: {name}")
            self.assertNotIn("기타", name)
            # Given name stays in exact same 1970_89 bucket
            expected_bucket = renderer.GIVEN_NAMES_BUCKETS[renderer.bucket_index_for(by, sex)][1]
            self.assertTrue(any(name.endswith(g) for g in expected_bucket), f"cohort mismatch for {name}")

    def test_render_all_life_stages_and_minor_safety(self) -> None:
        cases = [
            {"agent_id": 1, "age": 4, "birth_year": 2021, "lfp_status": 0, "hh_size": 3, "dsr_ratio": 0.40},
            {"agent_id": 2, "age": 10, "birth_year": 2015, "lfp_status": 0, "hh_size": 4, "dsr_ratio": 0.35},
            {"agent_id": 3, "age": 14, "birth_year": 2011, "lfp_status": 0, "hh_size": 3, "dsr_ratio": 0.30},
            {"agent_id": 4, "age": 17, "birth_year": 2008, "lfp_status": 0, "hh_size": 3, "dsr_ratio": 0.25},
            {"agent_id": 5, "age": 21, "birth_year": 2004, "lfp_status": 0, "hh_size": 1, "edu_id": 5},
            {"agent_id": 6, "age": 33, "birth_year": 1992, "lfp_status": 1, "ksco7_id": 2, "ksic_id": 6, "annual_wage_krw_k": 62000, "wfh_eligible": 1, "dsr_ratio": 0.22},
            {"agent_id": 7, "age": 28, "birth_year": 1997, "lfp_status": 2, "hh_size": 1},
            {"agent_id": 8, "age": 44, "birth_year": 1981, "lfp_status": 3, "marital_id": 1, "hh_size": 4},
            {"agent_id": 9, "age": 72, "birth_year": 1953, "lfp_status": 3, "marital_id": 2, "hh_size": 1},
        ]
        minor_forbidden_words = ("DSR", "상환", "부채", "골프", "주식투자", "부동산관심", "육아커뮤니티")
        for c in cases:
            row = {
                "sido_id": c["agent_id"] % 17,
                "sex": c["agent_id"] % 2,
                "surname_id": 40 if c["agent_id"] % 3 == 0 else c["agent_id"] % 40,
                "given_name_id": 60,
                "housing_tenure": 1,
                "housing_type_id": 0,
                "hobby_mask_clean": (1 << 12) | (1 << 17),
                "skill_mask": (1 << 2) | (1 << 4),
                "career_goal_id": 0 if c["age"] < 19 else 20,
                "voice_style_id": c["agent_id"] % 4,
                **c,
            }
            out = renderer.render_persona_prose(row)
            self.assertLessEqual(len(out["persona"]), 125)
            self.assertLessEqual(len(out["professional_persona"]), 95)
            self.assertLessEqual(len(out["daily_civic_persona"]), 95)
            for key in ("persona", "professional_persona", "daily_civic_persona"):
                txt = out[key]
                self.assertTrue(txt.endswith("다.") or txt.endswith("요."), f"bad ending: {txt}")
                self.assertNotIn("...", txt)
                self.assertNotIn("기타", txt)
                for ch in BANNED_PUNCT:
                    self.assertNotIn(ch, txt)
                for pat in PII_PATTERNS:
                    self.assertIsNone(pat.search(txt), f"PII pattern in {txt}")
                if c["age"] < 19:
                    for bad in minor_forbidden_words:
                        self.assertNotIn(bad, txt, f"minor text leaked '{bad}': {txt}")

    def test_publisher_pure_python_validators(self) -> None:
        self.assertEqual(publisher.validate_repo_id("yj2218/ko-personas-51m"), "yj2218/ko-personas-51m")
        for bad in ("no-slash", "a/../b", "org/name with space", "/leading/slash", "org/bad..name", ""):
            with self.assertRaises(ValueError):
                publisher.validate_repo_id(bad)
        for bad_rel in ("../secret", "/etc/passwd", "a\\b", "a/./b", ""):
            with self.assertRaises(ValueError):
                publisher.validate_safe_relpath(bad_rel)

    def test_wave3_files_have_zero_banned_punctuation(self) -> None:
        targets = [
            REPO / "scripts" / "render_ko_personas_prose.py",
            REPO / "scripts" / "build_ko_personas_swm_narrative.py",
            REPO / "scripts" / "publish_ko_personas_hf.py",
            REPO / "research" / "hf" / "KO_PERSONAS_51M_CARD.md",
            REPO / "research" / "nationsim" / "tests" / "test_ko_personas_swm_narrative.py",
        ]
        for path in targets:
            if not path.exists():
                continue
            text = path.read_text(encoding="utf-8")
            for ch in BANNED_PUNCT:
                self.assertNotIn(ch, text, f"banned punctuation U+{ord(ch):04X} found in {path.name}")


@unittest.skipUnless(HAS_PARQUET, "pyarrow and duckdb not installed")
class TestParquetPipelineAndHFPublisher(unittest.TestCase):
    def test_smoke_build_invariants_prose_cli_and_hf_dry_run(self) -> None:
        import duckdb
        import numpy as np
        import pyarrow as pa
        import pyarrow.parquet as pq
        import build_ko_personas_swm_narrative as builder

        smoke_n = 2000
        showcase_n = 400
        card_path = REPO / "research" / "hf" / "KO_PERSONAS_51M_CARD.md"
        self.assertTrue(card_path.is_file(), "KO_PERSONAS_51M_CARD.md must exist")

        with tempfile.TemporaryDirectory(prefix="ko-personas-w3-test-") as td:
            data_dir = Path(td) / "dataset"

            # 1. Generate synthetic core modules and record pre-build SHA-256 hashes
            core_info = builder.generate_smoke_core_dataset(data_dir, smoke_n, seed=20261403)
            pre_hashes = dict(core_info["core_hashes"])
            self.assertEqual(len(pre_hashes), 5)

            # 2. Run zero-copy extension builder with --materialize-prose and --update-checksums
            manifest = builder.build_extensions_for_dir(
                data_dir,
                seed=20261403,
                showcase_n=showcase_n,
                materialize_prose=True,
                update_checksums=True,
            )

            # 3. Verify 5 core modules are 100% immutable (byte-for-byte identical SHA-256)
            for fname, before_sha in pre_hashes.items():
                after_sha = builder.sha256_file(data_dir / fname)
                self.assertEqual(before_sha, after_sha, f"core module modified: {fname}")

            # 4. Verify manifest structure and 51,217,221-row GB storage projections
            self.assertEqual(manifest["measured_run"]["total_agents"], smoke_n)
            self.assertEqual(manifest["measured_run"]["showcase_rows"], showcase_n)
            self.assertTrue(manifest["measured_run"]["measured"])
            proj = manifest["projections_51m"]
            self.assertTrue(proj["estimated"])
            self.assertTrue(proj["synthetic"])
            self.assertEqual(proj["target_rows"], 51_217_221)
            compact_gb = proj["compact_modular_mode"]["total_gb"]
            full_gb = proj["full_materialized_prose_mode"]["total_gb"]
            self.assertGreater(compact_gb, 1.0)
            self.assertGreater(full_gb, compact_gb)

            # 5. Verify 100% agent_id alignment across core + extensions + 17 prose shards
            expected_ids = np.arange(smoke_n, dtype=np.uint32)
            for mod in (
                "core_demographics.parquet",
                "spatial_kinship_od.parquet",
                "economy_finance.parquet",
                "psyche_behavior.parquet",
                "health_policy_civic.parquet",
                "ext_behavioral_swm.parquet",
                "ext_narrative_plan.parquet",
            ):
                ids = pq.read_table(data_dir / mod, columns=["agent_id"]).column(0).to_numpy()
                self.assertTrue(np.array_equal(ids, expected_ids), f"agent_id mismatch in {mod}")

            # 6. Verify PGM realism invariants across ALL 2,000 rows via DuckDB join
            con = duckdb.connect()
            cols = con.execute(
                f"""
                SELECT c.agent_id, c.age, c.marital_id, c.lfp_status,
                       s.hh_size, e.annual_wage_krw_k, e.income_decile, e.housing_tenure, e.debt_to_income,
                       p.hobby_mask,
                       b.loss_aversion_lambda, b.status_quo_bias, b.decoy_sensitivity,
                       b.present_bias_beta, b.social_desirability_bias,
                       b.housing_type_id, b.dsr_ratio, b.hobby_mask_clean, b.skill_mask,
                       b.civic_role_id, b.digital_ai_2024, b.digital_ai_2025,
                       b.shortform_2024, b.shortform_2025,
                       n.hobby_primary_id, n.hobby_secondary_id
                FROM read_parquet('{data_dir.as_posix()}/core_demographics.parquet') c
                JOIN read_parquet('{data_dir.as_posix()}/spatial_kinship_od.parquet') s USING(agent_id)
                JOIN read_parquet('{data_dir.as_posix()}/economy_finance.parquet') e USING(agent_id)
                JOIN read_parquet('{data_dir.as_posix()}/psyche_behavior.parquet') p USING(agent_id)
                JOIN read_parquet('{data_dir.as_posix()}/ext_behavioral_swm.parquet') b USING(agent_id)
                JOIN read_parquet('{data_dir.as_posix()}/ext_narrative_plan.parquet') n USING(agent_id)
                ORDER BY c.agent_id
                """
            ).fetchnumpy()
            con.close()

            age = cols["age"]
            lfp = cols["lfp_status"]
            hh_size = cols["hh_size"]
            wage = cols["annual_wage_krw_k"]
            decile = cols["income_decile"]
            tenure = cols["housing_tenure"]
            marital = cols["marital_id"]
            dsr = cols["dsr_ratio"]
            ht = cols["housing_type_id"]
            hm_clean = cols["hobby_mask_clean"]
            sk_mask = cols["skill_mask"]

            # Confirm raw core actually contained unguarded minor debt & minor forbidden hobbies
            self.assertTrue(np.any((age < 19) & (cols["debt_to_income"] > 0)))
            self.assertTrue(np.any((age < 19) & ((cols["hobby_mask"] & ((1 << 3) | (1 << 24) | (1 << 25) | (1 << 31))) != 0)))

            # Scrubbed DSR invariants
            self.assertTrue(np.all((dsr >= 0.0) & (dsr <= 0.65)))
            self.assertTrue(np.all(dsr[age < 19] == 0.0))
            self.assertTrue(np.all(dsr[(lfp != 1) | (wage == 0)] == 0.0))
            self.assertTrue(np.all(dsr[(age <= 22) | ((age <= 26) & (decile <= 2))] <= 0.12 + 1e-6))
            self.assertTrue(np.all(dsr[(age >= 70) & (tenure == 0)] <= 0.18 + 1e-6))

            # Scrubbed hobby invariants
            self.assertTrue(np.all((hm_clean[age < 19] & np.uint32((1 << 3) | (1 << 24) | (1 << 25) | (1 << 31))) == 0))
            self.assertTrue(np.all((hm_clean[(age < 28) | (decile <= 2) | ((lfp != 1) & (age < 50))] & np.uint32(1 << 3)) == 0))
            self.assertTrue(np.all((hm_clean[(age < 25) | (age > 52) | (marital == 0) | (hh_size < 3)] & np.uint32(1 << 31)) == 0))
            self.assertTrue(np.all((hm_clean[(age < 25) | ((decile <= 2) & (age < 30))] & np.uint32(1 << 25)) == 0))
            self.assertTrue(np.all((hm_clean[age >= 70] & np.uint32((1 << 15) | (1 << 16))) == 0))
            h_counts = builder._popcount32(hm_clean)
            self.assertTrue(np.all((h_counts >= 2) & (h_counts <= 3)))
            sk_counts = builder._popcount32(sk_mask)
            self.assertTrue(np.all(sk_counts == 2))

            # Narrative plan primary/secondary hobby bits match hobby_mask_clean and are distinct
            hp = cols["hobby_primary_id"]
            hs = cols["hobby_secondary_id"]
            self.assertTrue(np.all(hp != hs))
            self.assertTrue(np.all(((hm_clean >> hp.astype(np.uint32)) & np.uint32(1)) == 1))
            self.assertTrue(np.all(((hm_clean >> hs.astype(np.uint32)) & np.uint32(1)) == 1))

            # Housing type invariant: 4=원룸고시원 forbidden for hh_size>1 or owner/other
            self.assertFalse(np.any((ht == 4) & ((hh_size > 1) | (tenure == 0) | (tenure == 3))))

            # Bounded rationality bounds
            self.assertTrue(np.all((cols["loss_aversion_lambda"] >= 1.40 - 1e-5) & (cols["loss_aversion_lambda"] <= 3.20 + 1e-5)))
            self.assertTrue(np.all((cols["status_quo_bias"] >= 0.15 - 1e-5) & (cols["status_quo_bias"] <= 0.95 + 1e-5)))
            self.assertTrue(np.all((cols["decoy_sensitivity"] >= 0.10 - 1e-5) & (cols["decoy_sensitivity"] <= 0.85 + 1e-5)))
            self.assertTrue(np.all((cols["present_bias_beta"] >= 0.55 - 1e-5) & (cols["present_bias_beta"] <= 0.98 + 1e-5)))
            self.assertTrue(np.all((cols["social_desirability_bias"] >= 0.05 - 1e-5) & (cols["social_desirability_bias"] <= 0.75 + 1e-5)))

            # KMP 2024 <= 2025 monotonicity
            self.assertTrue(np.all(cols["digital_ai_2024"] <= cols["digital_ai_2025"] + 1e-6))
            self.assertTrue(np.all(cols["shortform_2024"] <= cols["shortform_2025"] + 1e-6))

            # 7. Verify all 17 materialized prose shards: union == 0..N-1, quality & >= 99.5% uniqueness
            all_ids: list[int] = []
            all_personas: list[str] = []
            for sido in range(17):
                sp = data_dir / "ext_prose_ko" / f"sido_{sido:02d}.parquet"
                self.assertTrue(sp.is_file(), f"missing prose shard {sp.name}")
                tbl = pq.read_table(sp)
                sids = tbl.column("sido_id").to_numpy()
                self.assertTrue(np.all(sids == sido))
                aids = tbl.column("agent_id").to_pylist()
                all_ids.extend(aids)
                for p_txt, pr_txt, dc_txt in zip(
                    tbl.column("persona").to_pylist(),
                    tbl.column("professional_persona").to_pylist(),
                    tbl.column("daily_civic_persona").to_pylist(),
                ):
                    all_personas.append(p_txt)
                    self.assertLessEqual(len(p_txt), 125)
                    self.assertLessEqual(len(pr_txt), 95)
                    self.assertLessEqual(len(dc_txt), 95)
                    for txt in (p_txt, pr_txt, dc_txt):
                        self.assertTrue(txt.endswith("다.") or txt.endswith("요."))
                        self.assertNotIn("...", txt)
                        self.assertNotIn("기타", txt)
                        for ch in BANNED_PUNCT:
                            self.assertNotIn(ch, txt)
                        for pat in PII_PATTERNS:
                            self.assertIsNone(pat.search(txt))
            self.assertEqual(sorted(all_ids), list(range(smoke_n)))
            uniq_ratio = len(set(all_personas)) / len(all_personas)
            self.assertGreaterEqual(uniq_ratio, 0.995, f"persona uniqueness {uniq_ratio:.4f} < 0.995")

            # Verify showcase names contain 0 "기타" and 0 blocked public figures
            sc_tbl = pq.read_table(data_dir / "showcase_prose_ko.parquet")
            self.assertEqual(sc_tbl.num_rows, showcase_n)
            for fn in sc_tbl.column("full_name").to_pylist():
                self.assertNotIn("기타", fn)
                self.assertFalse(renderer.is_blocked_public_figure_name(fn), f"blocked name in showcase: {fn}")

            # 8. Verify render_ko_personas_prose.py streaming CLI (jsonl + parquet)
            out_jsonl = Path(td) / "sido0.jsonl"
            rc = renderer.run_cli([
                "--dir", str(data_dir), "--sido", "0", "--limit", "50",
                "--format", "jsonl", "--out", str(out_jsonl),
            ])
            self.assertEqual(rc, 0)
            lines = out_jsonl.read_text(encoding="utf-8").strip().splitlines()
            self.assertEqual(len(lines), 50)
            first_obj = json.loads(lines[0])
            self.assertEqual(first_obj["sido_id"], 0)
            self.assertFalse(renderer.is_blocked_public_figure_name(first_obj["full_name"]))
            self.assertNotIn("기타", first_obj["full_name"])

            out_pq = Path(td) / "sido8.parquet"
            rc = renderer.run_cli([
                "--dir", str(data_dir), "--sido", "8", "--limit", "60",
                "--format", "parquet", "--out", str(out_pq),
            ])
            self.assertEqual(rc, 0)
            pq_tbl = pq.read_table(out_pq)
            self.assertEqual(pq_tbl.num_rows, 60)
            self.assertTrue(np.all(pq_tbl.column("sido_id").to_numpy() == 8))

            # 9. Verify SHA256SUMS + publish_ko_personas_hf.py --dry-run (compact + materialized)
            verified = publisher.verify_sha256sums_file(data_dir)
            self.assertGreaterEqual(len(verified), 25)  # 5 core + 3 ext + manifest + 17 prose shards

            stage_compact = Path(td) / "stage_compact"
            res_compact = publisher.validate_and_stage(
                data_dir=data_dir,
                repo_id="yj2218/ko-personas-51m",
                stage_dir=stage_compact,
                card_path=card_path,
                include_materialized_prose=False,
                copy_mode="symlink",
            )
            self.assertTrue(res_compact["ok"])
            self.assertEqual(res_compact["total_agents"], smoke_n)
            self.assertTrue((stage_compact / "README.md").is_file())
            self.assertTrue((stage_compact / "render_ko_personas_prose.py").is_file())
            self.assertTrue((stage_compact / "ko_personas_dataset.py").is_file())
            self.assertTrue((stage_compact / "SHA256SUMS").is_file())
            self.assertFalse((stage_compact / "ext_prose_ko").exists())

            stage_full = Path(td) / "stage_full"
            res_full = publisher.validate_and_stage(
                data_dir=data_dir,
                repo_id="yj2218/ko-personas-51m",
                stage_dir=stage_full,
                card_path=card_path,
                include_materialized_prose=True,
                copy_mode="copy",
            )
            self.assertTrue(res_full["ok"])
            self.assertEqual(res_full["materialized_prose_rows"], smoke_n)
            self.assertEqual(len(list((stage_full / "ext_prose_ko").glob("sido_*.parquet"))), 17)
            # Staged SHA256SUMS itself must verify cleanly
            staged_verified = publisher.verify_sha256sums_file(stage_full)
            self.assertGreaterEqual(len(staged_verified), 28)

            # CLI --dry-run entrypoint end-to-end check (offline, zero HF_TOKEN)
            cli_rc = publisher.run_cli([
                "--dir", str(data_dir),
                "--repo-id", "yj2218/ko-personas-51m",
                "--card", str(card_path),
                "--include-materialized-prose",
                "--dry-run",
            ])
            self.assertEqual(cli_rc, 0)

            # 10. Negative integrity & security tests on publish_ko_personas_hf.py
            # 10a. Invalid repo_id
            with self.assertRaises(ValueError):
                publisher.validate_and_stage(
                    data_dir=data_dir,
                    repo_id="../evil/repo",
                    stage_dir=Path(td) / "neg_repo",
                    card_path=card_path,
                )

            # 10b. SHA256SUMS hash mismatch
            bad_sum_dir = Path(td) / "bad_sums"
            shutil.copytree(data_dir, bad_sum_dir)
            sums_txt = (bad_sum_dir / "SHA256SUMS").read_text(encoding="utf-8")
            (bad_sum_dir / "SHA256SUMS").write_text("0" * 64 + sums_txt[64:], encoding="utf-8")
            with self.assertRaises(ValueError):
                publisher.validate_and_stage(
                    data_dir=bad_sum_dir,
                    repo_id="yj2218/ko-personas-51m",
                    stage_dir=Path(td) / "neg_sum",
                    card_path=card_path,
                )

            # 10c. Path traversal in SHA256SUMS
            trav_dir = Path(td) / "bad_trav"
            shutil.copytree(data_dir, trav_dir)
            with (trav_dir / "SHA256SUMS").open("a", encoding="utf-8") as fh:
                fh.write("a" * 64 + "  ../escape.txt\n")
            with self.assertRaises(ValueError):
                publisher.validate_and_stage(
                    data_dir=trav_dir,
                    repo_id="yj2218/ko-personas-51m",
                    stage_dir=Path(td) / "neg_trav",
                    card_path=card_path,
                )

            # 10d. Escaping symlink inside dataset dir
            sym_dir = Path(td) / "bad_sym"
            shutil.copytree(data_dir, sym_dir)
            outside_file = Path(td) / "outside.parquet"
            shutil.copy2(sym_dir / "ext_narrative_plan.parquet", outside_file)
            (sym_dir / "SHA256SUMS").unlink()
            (sym_dir / "ext_narrative_plan.parquet").unlink()
            os.symlink(outside_file, sym_dir / "ext_narrative_plan.parquet")
            with self.assertRaises(ValueError):
                publisher.validate_and_stage(
                    data_dir=sym_dir,
                    repo_id="yj2218/ko-personas-51m",
                    stage_dir=Path(td) / "neg_sym",
                    card_path=card_path,
                )

            # 10e. Corrupt row count in extension module
            rc_dir = Path(td) / "bad_rows"
            shutil.copytree(data_dir, rc_dir)
            (rc_dir / "SHA256SUMS").unlink()
            short_tbl = pq.read_table(rc_dir / "ext_narrative_plan.parquet").slice(0, smoke_n - 5)
            pq.write_table(short_tbl, rc_dir / "ext_narrative_plan.parquet", compression="zstd", compression_level=3)
            with self.assertRaises(ValueError):
                publisher.validate_and_stage(
                    data_dir=rc_dir,
                    repo_id="yj2218/ko-personas-51m",
                    stage_dir=Path(td) / "neg_rows",
                    card_path=card_path,
                )

            # 10f. Misaligned/swapped agent_id in extension module
            aid_dir = Path(td) / "bad_aid"
            shutil.copytree(data_dir, aid_dir)
            (aid_dir / "SHA256SUMS").unlink()
            t_plan = pq.read_table(aid_dir / "ext_narrative_plan.parquet")
            bad_ids = t_plan.column("agent_id").to_numpy().copy()
            bad_ids[0], bad_ids[1] = bad_ids[1], bad_ids[0]
            t_plan = t_plan.set_column(0, "agent_id", pa.array(bad_ids, type=pa.uint32()))
            pq.write_table(t_plan, aid_dir / "ext_narrative_plan.parquet", compression="zstd", compression_level=3)
            with self.assertRaises(ValueError):
                publisher.validate_and_stage(
                    data_dir=aid_dir,
                    repo_id="yj2218/ko-personas-51m",
                    stage_dir=Path(td) / "neg_aid",
                    card_path=card_path,
                )

            # 10g. Mismatched sido_id inside ext_prose_ko/sido_00.parquet
            sh_dir = Path(td) / "bad_shard"
            shutil.copytree(data_dir, sh_dir)
            (sh_dir / "SHA256SUMS").unlink()
            sh0 = pq.read_table(sh_dir / "ext_prose_ko" / "sido_00.parquet")
            bad_sido = sh0.column("sido_id").to_numpy().copy()
            bad_sido[0] = 5
            sh0 = sh0.set_column(1, "sido_id", pa.array(bad_sido, type=pa.uint8()))
            pq.write_table(sh0, sh_dir / "ext_prose_ko" / "sido_00.parquet", compression="zstd", compression_level=3)
            with self.assertRaises(ValueError):
                publisher.validate_and_stage(
                    data_dir=sh_dir,
                    repo_id="yj2218/ko-personas-51m",
                    stage_dir=Path(td) / "neg_shard",
                    card_path=card_path,
                    include_materialized_prose=True,
                )


if __name__ == "__main__":
    unittest.main(verbosity=2)
