"""Deterministic tests for pack validation, local launch and review helpers."""
import hashlib
import json
import os
import struct
import sys
import tempfile
import unittest
import zlib
from pathlib import Path
from unittest.mock import patch

import prepare
import review


def chunk(kind, data):
    return struct.pack(">I", len(data)) + kind + data + struct.pack(">I", zlib.crc32(kind + data))


def image(seed, flat=False):
    header = struct.pack(">IIBBBBB", 640, 360, 8, 2, 0, 0, 0)
    rows = (b"\x00" + bytes(1920))*360 if flat else b"".join(
        b"\x00" + bytes([i % 255, seed, 32])*640 for i in range(360))
    return b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", header) + chunk(b"IDAT", zlib.compress(rows)) + chunk(b"IEND", b"")


class LocalTools(unittest.TestCase):
    def setUp(self):
        td = tempfile.TemporaryDirectory()
        self.addCleanup(td.cleanup)
        self.path = Path(td.name) / "KO-OP test"
        self.path.mkdir()

    def test_timing(self):
        path = self.path / "sample.csv"
        header = "frame,frame_ms,view\n"
        rows = [f"{i},{10 if i < 799 else 90},{i//100}\n" for i in range(800)]
        path.write_text(header + "".join(rows))
        report = prepare.check_stats(path)
        self.assertEqual(report["slowest1PercentFPS"], 50)
        self.assertEqual(report["poses"][7]["worstMs"], 90)
        self.assertEqual(report["poses"][4]["kst"], "18:30")
        self.assertEqual(report["over33ms"], 1)
        for bad in [rows[100:], rows[:-100], [*rows, "800,nan,7\n"], rows[::-1]]:
            path.write_text(header + "".join(bad))
            with self.assertRaises(ValueError):
                prepare.check_stats(path)

    def test_review(self):
        for i, name in enumerate(review.VIEWS):
            (self.path / (name + ".png")).write_bytes(image(i))
        self.assertEqual(len(review.check_capture(self.path)), 5)
        for candidate in [image(0), image(6)[:-12], image(7, True), bytes(256)]:
            (self.path / "night.png").write_bytes(candidate)
            with self.assertRaises(ValueError):
                review.check_capture(self.path)

    def test_texture_binding(self):
        folder = self.path / "Textures"
        folder.mkdir()
        payload = struct.pack("<4sIIIII4B", b"KWT1", 1, 1, 2, 0, 1, 255, 127, 128, 255)
        digest = hashlib.sha256(payload).hexdigest()
        key = hashlib.sha256(("||" + digest + "/0||").encode()).hexdigest()[:24]
        entry = {"hash": digest, "name": "T_1_" + digest[:24], "uv": 0}
        target = folder / (entry["name"] + ".kwt")
        target.write_bytes(payload)
        part = {"material": "prop", "maps": {"normal": entry}, "surfaceKey": key, "normalScale": 1, "occlusion": 1}
        self.assertEqual(prepare.check_surface(self.path, part, {}), "_P" + key)
        for bad in [{"surfaceKey": "f"*24}, {"maps": {"ao": entry}}, {"maps": {"normal": {**entry, "uv": 1}}},
                    {"occlusion": 1.1}, {"normalScale": float("nan")}]:
            with self.assertRaises(ValueError):
                prepare.check_surface(self.path, {**part, **bad}, {})
        target.write_bytes(payload[:-1] + b"\x7f")
        with self.assertRaisesRegex(ValueError, "Texture changed"):
            prepare.check_surface(self.path, part, {})

    def test_detection(self):
        with patch.dict(os.environ, {"UE_ROOT": ""}), patch.object(prepare, "TARGET", "Mac"), \
                patch.object(Path, "home", return_value=self.path), patch.object(prepare.shutil, "which", return_value=None):
            for minor in (9, 10, 11):
                root = self.path / ("UE_5." + str(minor))
                binary = root / "Engine/Binaries/Mac/UnrealEditor.app/Contents/MacOS/UnrealEditor"
                binary.parent.mkdir(parents=True)
                binary.touch()
                if minor == 11:
                    continue
                version = root / "Engine/Build/Build.version"
                version.parent.mkdir()
                version.write_text(json.dumps({"MajorVersion": 5, "MinorVersion": minor, "PatchVersion": 0}))
            self.assertEqual(prepare.find_engine(None), (self.path / "UE_5.10").resolve())
            self.assertEqual(prepare.find_engine(self.path / "UE_5.9"), (self.path / "UE_5.9").resolve())

    def test_stale_log(self):
        # A no-op editor cannot reuse success from a preceding run.
        pack = self.path / "Inputs/Unreal"
        pack.mkdir(parents=True)
        world = pack / "World.json"
        world.write_bytes(b"{}")
        log = self.path / "Saved/Koop-bake.log"
        log.parent.mkdir()
        log.write_bytes(b"KOOP_BAKE_OK")
        args = ["prepare.py", "bake", "--scene", str(pack)]
        with patch.object(prepare, "PROJECT", self.path), patch.object(prepare, "find_engine", return_value=self.path), \
                patch.object(prepare, "engine_version", return_value=[5, 6, 0]), patch.object(prepare, "check_pack"), \
                patch.object(sys, "argv", args), patch.object(prepare.subprocess, "run") as launch:
            with self.assertRaises(FileNotFoundError):
                prepare.main()
            self.assertEqual(launch.call_args.kwargs["env"]["KOOP_SCENE"], str(pack.resolve()))
            self.assertEqual(log.with_suffix(".previous.log").read_bytes(), b"KOOP_BAKE_OK")


if __name__ == "__main__":
    unittest.main()
