#!/usr/bin/env python3
"""Validate, stage, and publish KO-Personas-Full-51M modular Parquet release to Hugging Face.

Security & Integrity Guarantees (enforced fail-closed in BOTH --dry-run and live mode):
- Strict Hugging Face repo_id validation (no '..', no spaces, org/name format).
- Strict path-traversal and symlink-escape protection inside --dir and SHA256SUMS.
- Verifies all 5 core Parquet modules + ext_behavioral_swm.parquet +
  ext_narrative_plan.parquet (+ optional ext_energy_ev/ext_epidemiology if present)
  have identical row count N and exact positional agent_id == 0..N-1.
- Verifies showcase_prose_ko.parquet has strictly increasing unique agent_id in
  0..N-1, all 3 Korean prose columns, 0 banned punctuation (U+2013/U+2014/U+00B7),
  0 blocked public figures, and 0 "기타" surname leaks.
- When --include-materialized-prose is set, validates all 17 shards
  ext_prose_ko/sido_00.parquet .. sido_16.parquet for exact sido_id == XX,
  exact union of agent_id == 0..N-1 (zero duplicates/gaps, total == N), and
  zero banned punctuation.
- Verifies existing SHA256SUMS fail-closed if present, then stages a clean
  upload directory (README.md from card, render_ko_personas_prose.py,
  ko_personas_dataset.py, manifests, Parquet files, fresh SHA256SUMS).
- --dry-run runs 100% offline without requiring huggingface_hub or HF_TOKEN.
- Live mode lazily imports HfApi and prefers upload_large_folder() with fallback
  to upload_folder().
"""
from __future__ import annotations

import argparse
import hashlib
import json
import os
import re
import shutil
import sys
import tempfile
from pathlib import Path
from typing import Any

SCRIPTS_DIR = Path(__file__).resolve().parent
REPO = SCRIPTS_DIR.parent
if str(SCRIPTS_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPTS_DIR))

from render_ko_personas_prose import (
    BANNED_PUNCT_RE,
    is_blocked_public_figure_name,
)

REPO_ID_RE = re.compile(r"^[A-Za-z0-9][A-Za-z0-9._-]*/[A-Za-z0-9][A-Za-z0-9._-]*$")
HEX64_RE = re.compile(r"^[0-9a-fA-F]{64}$")

CORE_MODULES: tuple[str, ...] = (
    "core_demographics.parquet",
    "spatial_kinship_od.parquet",
    "economy_finance.parquet",
    "psyche_behavior.parquet",
    "health_policy_civic.parquet",
)

REQUIRED_EXTENSIONS: tuple[str, ...] = (
    "ext_behavioral_swm.parquet",
    "ext_narrative_plan.parquet",
)

OPTIONAL_EXTENSIONS: tuple[str, ...] = (
    "ext_energy_ev.parquet",
    "ext_epidemiology.parquet",
)

PROSE_COLUMNS: tuple[str, ...] = (
    "persona",
    "professional_persona",
    "daily_civic_persona",
)


def validate_repo_id(repo_id: str) -> str:
    if not isinstance(repo_id, str):
        raise ValueError("repo_id must be a string")
    if ".." in repo_id or "\x00" in repo_id or not REPO_ID_RE.match(repo_id):
        raise ValueError(f"invalid Hugging Face repo_id: {repo_id!r}")
    return repo_id


def validate_safe_relpath(relpath: str) -> Path:
    if not isinstance(relpath, str) or not relpath or "\x00" in relpath or "\\" in relpath:
        raise ValueError(f"unsafe relative path: {relpath!r}")
    if relpath.startswith("/") or relpath.startswith("~"):
        raise ValueError(f"absolute path not allowed: {relpath!r}")
    parts = relpath.split("/")
    if any(p in ("", ".", "..") for p in parts):
        raise ValueError(f"path traversal component rejected: {relpath!r}")
    return Path(*parts)


def ensure_within_dir(base_dir: Path, target: Path) -> Path:
    base_resolved = base_dir.resolve()
    resolved = target.resolve()
    try:
        resolved.relative_to(base_resolved)
    except ValueError as exc:
        raise ValueError(f"path escapes dataset directory: {target} -> {resolved}") from exc
    if not resolved.is_file():
        raise FileNotFoundError(f"expected regular file: {target}")
    return resolved


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def verify_sha256sums_file(data_dir: Path) -> dict[str, str]:
    sums_path = data_dir / "SHA256SUMS"
    if not sums_path.exists():
        return {}
    ensure_within_dir(data_dir, sums_path)
    verified: dict[str, str] = {}
    for lineno, raw_line in enumerate(sums_path.read_text(encoding="utf-8").splitlines(), start=1):
        line = raw_line.strip()
        if not line:
            continue
        parts = line.split(None, 1)
        if len(parts) != 2 or not HEX64_RE.match(parts[0]):
            raise ValueError(f"SHA256SUMS line {lineno}: malformed entry")
        expected_hex = parts[0].lower()
        rel = validate_safe_relpath(parts[1].strip())
        target = ensure_within_dir(data_dir, data_dir / rel)
        actual_hex = sha256_file(target)
        if actual_hex != expected_hex:
            raise ValueError(f"SHA256SUMS mismatch for {rel.as_posix()}: expected {expected_hex}, got {actual_hex}")
        verified[rel.as_posix()] = actual_hex
    return verified


def _validate_full_population_module(path: Path, expected_rows: int) -> int:
    import numpy as np  # type: ignore
    import pyarrow.parquet as pq  # type: ignore

    with pq.ParquetFile(path) as pf:
        nrows = pf.metadata.num_rows
        if nrows != expected_rows:
            raise ValueError(f"{path.name}: row count mismatch (got {nrows}, expected {expected_rows})")
        if "agent_id" not in pf.schema_arrow.names:
            raise ValueError(f"{path.name}: missing agent_id column")
        offset = 0
        for batch in pf.iter_batches(columns=["agent_id"], batch_size=250_000):
            ids = batch.column(0).to_numpy(zero_copy_only=False)
            exp = np.arange(offset, offset + len(ids), dtype=np.uint32)
            if not np.array_equal(ids, exp):
                raise ValueError(f"{path.name}: agent_id positional mismatch at row {offset}")
            offset += len(ids)
        if offset != expected_rows:
            raise ValueError(f"{path.name}: truncated batch read ({offset} != {expected_rows})")
    return nrows


def _validate_showcase(path: Path, total_rows: int) -> int:
    import pyarrow.parquet as pq  # type: ignore

    with pq.ParquetFile(path) as pf:
        nrows = pf.metadata.num_rows
        if nrows < 1 or nrows > total_rows:
            raise ValueError(f"{path.name}: invalid row count {nrows} for population {total_rows}")
        names = set(pf.schema_arrow.names)
        for req in ("agent_id",) + PROSE_COLUMNS:
            if req not in names:
                raise ValueError(f"{path.name}: missing required column {req}")
        read_cols = ["agent_id", *PROSE_COLUMNS]
        if "full_name" in names:
            read_cols.append("full_name")

        prev_id = -1
        for batch in pf.iter_batches(columns=read_cols, batch_size=50_000):
            cols = batch.to_pydict()
            aids = cols["agent_id"]
            for i, aid in enumerate(aids):
                ai = int(aid)
                if ai <= prev_id or ai < 0 or ai >= total_rows:
                    raise ValueError(f"{path.name}: agent_id {ai} out of sorted unique range [0, {total_rows - 1}]")
                prev_id = ai
                if "full_name" in cols:
                    fn = str(cols["full_name"][i] or "")
                    if "기타" in fn:
                        raise ValueError(f"{path.name}: '기타' surname leak at agent_id={ai}")
                    if is_blocked_public_figure_name(fn):
                        raise ValueError(f"{path.name}: blocked public figure name at agent_id={ai}")
                for col in PROSE_COLUMNS:
                    txt = str(cols[col][i] or "")
                    if not txt.strip():
                        raise ValueError(f"{path.name}: empty {col} at agent_id={ai}")
                    if BANNED_PUNCT_RE.search(txt):
                        raise ValueError(f"{path.name}: banned punctuation in {col} at agent_id={ai}")
    return nrows


def _validate_materialized_prose_shards(data_dir: Path, total_rows: int) -> tuple[list[Path], int]:
    import pyarrow.parquet as pq  # type: ignore

    prose_dir = data_dir / "ext_prose_ko"
    if not prose_dir.is_dir():
        raise FileNotFoundError(f"missing ext_prose_ko directory: {prose_dir}")
    # Ensure prose_dir itself does not escape data_dir
    prose_dir.resolve().relative_to(data_dir.resolve())

    expected_names = {f"sido_{i:02d}.parquet" for i in range(17)}
    actual_entries = list(prose_dir.iterdir())
    actual_names = {p.name for p in actual_entries}
    unexpected = sorted(actual_names - expected_names)
    if unexpected:
        raise ValueError(f"unexpected files in ext_prose_ko/: {unexpected}")
    missing = sorted(expected_names - actual_names)
    if missing:
        raise FileNotFoundError(f"missing prose shards in ext_prose_ko/: {missing}")

    seen = bytearray((total_rows + 7) // 8)
    seen_count = 0
    shard_paths: list[Path] = []

    for sido in range(17):
        shard_path = prose_dir / f"sido_{sido:02d}.parquet"
        ensure_within_dir(data_dir, shard_path)
        shard_paths.append(shard_path)
        with pq.ParquetFile(shard_path) as pf:
            names = set(pf.schema_arrow.names)
            for req in ("agent_id", "sido_id") + PROSE_COLUMNS:
                if req not in names:
                    raise ValueError(f"{shard_path.name}: missing required column {req}")
            for batch in pf.iter_batches(columns=["agent_id", "sido_id", *PROSE_COLUMNS], batch_size=50_000):
                cols = batch.to_pydict()
                aids = cols["agent_id"]
                sids = cols["sido_id"]
                for i in range(len(aids)):
                    ai = int(aids[i])
                    si = int(sids[i])
                    if si != sido:
                        raise ValueError(f"{shard_path.name}: mismatched sido_id={si} (expected {sido}) at agent_id={ai}")
                    if ai < 0 or ai >= total_rows:
                        raise ValueError(f"{shard_path.name}: agent_id={ai} out of bounds [0, {total_rows - 1}]")
                    byte_i = ai >> 3
                    bit_m = 1 << (ai & 7)
                    if seen[byte_i] & bit_m:
                        raise ValueError(f"{shard_path.name}: duplicate agent_id={ai} across prose shards")
                    seen[byte_i] |= bit_m
                    seen_count += 1
                    for col in PROSE_COLUMNS:
                        txt = str(cols[col][i] or "")
                        if not txt.strip():
                            raise ValueError(f"{shard_path.name}: empty {col} at agent_id={ai}")
                        if BANNED_PUNCT_RE.search(txt):
                            raise ValueError(f"{shard_path.name}: banned punctuation in {col} at agent_id={ai}")

    if seen_count != total_rows:
        raise ValueError(f"ext_prose_ko shard union coverage mismatch: {seen_count} != {total_rows}")
    return shard_paths, seen_count


def _place_file(src: Path, dst: Path, copy_mode: str) -> None:
    dst.parent.mkdir(parents=True, exist_ok=True)
    if dst.exists() or dst.is_symlink():
        dst.unlink()
    if copy_mode == "symlink":
        os.symlink(src.resolve(), dst)
    else:
        shutil.copy2(src.resolve(), dst)


def validate_and_stage(
    *,
    data_dir: Path,
    repo_id: str,
    stage_dir: Path,
    card_path: Path,
    include_materialized_prose: bool = False,
    copy_mode: str = "symlink",
) -> dict[str, Any]:
    import pyarrow.parquet as pq  # type: ignore

    validate_repo_id(repo_id)
    if copy_mode not in ("symlink", "copy"):
        raise ValueError(f"invalid copy_mode: {copy_mode}")

    data_dir = Path(data_dir).resolve()
    if not data_dir.is_dir():
        raise FileNotFoundError(f"dataset directory not found: {data_dir}")

    stage_dir = Path(stage_dir).resolve()
    if stage_dir == data_dir:
        raise ValueError("--stage-dir must not equal --dir")
    try:
        data_dir.relative_to(stage_dir)
        raise ValueError("--stage-dir must not be an ancestor of --dir")
    except ValueError as exc:
        if "ancestor" in str(exc):
            raise

    card_path = Path(card_path).resolve()
    if not card_path.is_file():
        raise FileNotFoundError(f"dataset card not found: {card_path}")
    card_text = card_path.read_text(encoding="utf-8")
    if BANNED_PUNCT_RE.search(card_text):
        raise ValueError(f"dataset card contains banned punctuation: {card_path}")

    # 1. Verify SHA256SUMS fail-closed if present
    verified_sums = verify_sha256sums_file(data_dir)

    # 2. Verify core 5 modules + required extensions (+ optional extensions if present)
    core_demo = ensure_within_dir(data_dir, data_dir / "core_demographics.parquet")
    with pq.ParquetFile(core_demo) as pf:
        total_rows = int(pf.metadata.num_rows)
    if total_rows <= 0:
        raise ValueError(f"core_demographics.parquet has {total_rows} rows")

    parquet_to_stage: list[tuple[Path, str]] = []
    for fname in CORE_MODULES + REQUIRED_EXTENSIONS:
        p = ensure_within_dir(data_dir, data_dir / fname)
        _validate_full_population_module(p, total_rows)
        parquet_to_stage.append((p, fname))

    for fname in OPTIONAL_EXTENSIONS:
        cand = data_dir / fname
        if cand.exists():
            p = ensure_within_dir(data_dir, cand)
            _validate_full_population_module(p, total_rows)
            parquet_to_stage.append((p, fname))

    # 3. Validate showcase_prose_ko.parquet
    showcase_path = ensure_within_dir(data_dir, data_dir / "showcase_prose_ko.parquet")
    showcase_rows = _validate_showcase(showcase_path, total_rows)
    parquet_to_stage.append((showcase_path, "showcase_prose_ko.parquet"))

    # 4. Optional materialized prose shards
    prose_rows = 0
    if include_materialized_prose:
        shard_paths, prose_rows = _validate_materialized_prose_shards(data_dir, total_rows)
        for sp in shard_paths:
            parquet_to_stage.append((sp, f"ext_prose_ko/{sp.name}"))

    # 5. Validate manifest
    manifest_path = ensure_within_dir(data_dir, data_dir / "ext_swm_narrative_manifest.json")
    json.loads(manifest_path.read_text(encoding="utf-8"))

    # 6. Stage clean upload tree
    if stage_dir.exists():
        shutil.rmtree(stage_dir)
    stage_dir.mkdir(parents=True, exist_ok=True)

    staged_files: list[str] = []
    for src, rel in parquet_to_stage:
        _place_file(src, stage_dir / rel, copy_mode)
        staged_files.append(rel)

    for meta_name in ("ext_swm_narrative_manifest.json", "dictionaries.json", "extension_manifest.json"):
        cand = data_dir / meta_name
        if cand.exists():
            p = ensure_within_dir(data_dir, cand)
            _place_file(p, stage_dir / meta_name, copy_mode)
            staged_files.append(meta_name)

    # Copy README.md (card) and standalone Python helper modules into staging dir
    shutil.copy2(card_path, stage_dir / "README.md")
    staged_files.append("README.md")

    for helper_name in ("render_ko_personas_prose.py", "ko_personas_dataset.py"):
        helper_src = SCRIPTS_DIR / helper_name
        if not helper_src.is_file():
            raise FileNotFoundError(f"missing helper script: {helper_src}")
        shutil.copy2(helper_src, stage_dir / helper_name)
        staged_files.append(helper_name)

    # Emit clean SHA256SUMS inside stage_dir covering all staged files
    sum_lines: list[str] = []
    total_staged_bytes = 0
    for rel in sorted(set(staged_files)):
        fp = stage_dir / rel
        digest = sha256_file(fp)
        total_staged_bytes += fp.stat().st_size
        sum_lines.append(f"{digest}  {rel}\n")
    sums_out = stage_dir / "SHA256SUMS"
    sums_out.write_text("".join(sum_lines), encoding="utf-8")
    total_staged_bytes += sums_out.stat().st_size

    return {
        "ok": True,
        "repo_id": repo_id,
        "data_dir": str(data_dir),
        "stage_dir": str(stage_dir),
        "total_agents": total_rows,
        "showcase_rows": showcase_rows,
        "include_materialized_prose": include_materialized_prose,
        "materialized_prose_rows": prose_rows,
        "verified_input_sha256sums": len(verified_sums),
        "staged_file_count": len(set(staged_files)) + 1,
        "staged_total_bytes": total_staged_bytes,
        "staged_files": sorted(set(staged_files)) + ["SHA256SUMS"],
    }


def upload_staged_dir(
    *,
    stage_dir: Path,
    repo_id: str,
    private: bool = False,
    num_workers: int = 4,
) -> dict[str, Any]:
    from huggingface_hub import HfApi  # type: ignore

    api = HfApi()
    api.create_repo(repo_id=repo_id, repo_type="dataset", private=private, exist_ok=True)
    if hasattr(api, "upload_large_folder"):
        api.upload_large_folder(
            repo_id=repo_id,
            repo_type="dataset",
            folder_path=str(stage_dir),
            num_workers=max(1, int(num_workers)),
        )
        method = "upload_large_folder"
    else:
        api.upload_folder(
            repo_id=repo_id,
            repo_type="dataset",
            folder_path=str(stage_dir),
            commit_message="Upload KO-Personas-Full-51M v1.2 modular release",
        )
        method = "upload_folder"
    return {
        "uploaded": True,
        "method": method,
        "url": f"https://huggingface.co/datasets/{repo_id}",
    }


def run_cli(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(
        description="Validate, stage, and publish KO-Personas-Full-51M modular release to Hugging Face."
    )
    ap.add_argument("--dir", required=True, help="Directory containing built KO-Personas Parquet modules")
    ap.add_argument("--repo-id", required=True, help="Target Hugging Face dataset repo_id (org/name)")
    ap.add_argument("--stage-dir", default=None, help="Staging directory path")
    ap.add_argument(
        "--card",
        default=str(REPO / "research" / "hf" / "KO_PERSONAS_51M_CARD.md"),
        help="Path to Hugging Face dataset card Markdown file",
    )
    ap.add_argument("--include-materialized-prose", action="store_true", help="Include ext_prose_ko/sido_00..16.parquet shards")
    ap.add_argument("--dry-run", action="store_true", help="Validate and stage offline without uploading to Hugging Face")
    ap.add_argument("--copy-mode", choices=["symlink", "copy"], default="symlink", help="How to place Parquet files in stage-dir")
    ap.add_argument("--num-workers", type=int, default=4, help="Parallel workers for upload_large_folder")
    ap.add_argument("--private", action="store_true", help="Create private Hugging Face dataset repository")
    args = ap.parse_args(argv)

    data_dir = Path(args.dir).resolve()
    cleanup_tmp: tempfile.TemporaryDirectory[str] | None = None
    if args.stage_dir:
        stage_dir = Path(args.stage_dir)
    elif args.dry_run:
        cleanup_tmp = tempfile.TemporaryDirectory(prefix="ko-personas-hf-dryrun-")
        stage_dir = Path(cleanup_tmp.name) / "stage"
    else:
        stage_dir = data_dir / "hf_stage"

    try:
        summary = validate_and_stage(
            data_dir=data_dir,
            repo_id=args.repo_id,
            stage_dir=stage_dir,
            card_path=Path(args.card),
            include_materialized_prose=args.include_materialized_prose,
            copy_mode=args.copy_mode,
        )
        summary["dry_run"] = bool(args.dry_run)
        if not args.dry_run:
            upload_res = upload_staged_dir(
                stage_dir=Path(summary["stage_dir"]),
                repo_id=args.repo_id,
                private=args.private,
                num_workers=args.num_workers,
            )
            summary.update(upload_res)
        print(json.dumps(summary, ensure_ascii=False, indent=2))
        return 0
    finally:
        if cleanup_tmp is not None:
            cleanup_tmp.cleanup()


if __name__ == "__main__":
    raise SystemExit(run_cli())
