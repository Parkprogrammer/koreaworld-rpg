"""Shared readers and writer for the offline capacity, travel and road path tables."""
from __future__ import annotations

import io
import json
import struct
import tempfile
import zipfile
import zlib
from pathlib import Path

import numpy as np


def inflate(path: Path) -> bytes:
    data = zlib.decompressobj(-15)
    try:
        buf = data.decompress(path.read_bytes())
    except zlib.error as exc:
        raise ValueError(f"{path}: invalid deflate stream") from exc
    if not data.eof or data.unused_data:
        raise ValueError(f"{path}: incomplete or trailing deflate data")
    return buf


def read_macro(path: Path, magic: int):
    """SKRB and SKRR have the same directory of 32 by 32 chunk offsets."""
    raw = inflate(path)
    tag = magic.to_bytes(4, "little")
    if len(raw) < 4104 or raw[:4] != tag:
        raise ValueError(f"{path}: expected {tag.decode('ascii')} tile")
    offsets = struct.unpack_from("<1025I", raw, 4)
    if (offsets[0] != 4104 or offsets[-1] != len(raw) or
            any(a > b or b & 1 for a, b in zip(offsets, offsets[1:]))):
        raise ValueError(f"{path}: invalid {tag.decode('ascii')} offsets")
    return raw, offsets


def tile_jobs(repo, coords, prefix, *, atlas_order=False):
    """Validate every listed tile before starting workers. Road indices follow atlas order."""
    if not isinstance(coords, list) or not coords or len(coords) % 2 or any(type(v) is not int for v in coords):
        raise ValueError(f"invalid {prefix}Tiles coordinate list in korea-atlas.json")
    pairs = list(zip(coords[::2], coords[1::2]))
    if len(set(pairs)) != len(pairs):
        raise ValueError(f"duplicate {prefix}Tiles coordinates in korea-atlas.json")
    if not atlas_order:
        pairs.sort()
    jobs = []
    for gx, gz in pairs:
        path = repo / f"public/korea/{prefix}_{gx}_{gz}.bin"
        if not path.is_file():
            raise FileNotFoundError(f"{path}: tile listed in korea-atlas.json is missing")
        jobs.append((path, gx, gz))
    return jobs


def save_npz(path: Path, arrays: dict, meta: dict) -> None:
    """Write a reproducible archive and replace the last usable table only after close."""
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    arrays = dict(arrays)
    text = json.dumps(meta, ensure_ascii=False, sort_keys=True, allow_nan=False)
    arrays["meta"] = np.frombuffer(text.encode("utf8"), np.uint8)
    tmp = tempfile.NamedTemporaryFile(dir=path.parent, suffix=".npz", delete=False)
    staged = Path(tmp.name)
    try:
        with tmp, zipfile.ZipFile(tmp, "w") as archive:
            for name in sorted(arrays):
                buf = io.BytesIO()
                np.lib.format.write_array(buf, np.ascontiguousarray(arrays[name]), allow_pickle=False)
                info = zipfile.ZipInfo(name + ".npy", date_time=(1980, 1, 1, 0, 0, 0))
                info.create_system = 3  # Use the same UNIX attributes on all build hosts, including Windows.
                info.external_attr = 0o644 << 16
                archive.writestr(info, buf.getvalue(), compress_type=zipfile.ZIP_DEFLATED, compresslevel=9)
        staged.replace(path)
    finally:
        staged.unlink(missing_ok=True)
