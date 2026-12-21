"""Validate and select developer inspection scenes from a native atlas."""
from __future__ import annotations

import hashlib
import json
import math
import re
import shutil
import struct


def require(valid, message):
    if not valid:
        raise ValueError(message)


def checked(path, digest):
    raw = path.read_bytes()
    require(hashlib.sha256(raw).hexdigest() == digest, "Changed inspection input " + path.name)
    return raw


def validate(pack):
    raw = (pack / "World.json").read_bytes()
    world = json.loads(raw)
    if world.get("profile") != "atlas":
        return {}
    folder = pack / "Visits"
    registry = json.loads((folder / "Index.json").read_bytes())
    require(registry["world"] == world["world"] and registry["schema"] == 1 and registry["estimated"] is True
            and registry["source"] == hashlib.sha256(raw).hexdigest(), "Regenerate inspection inputs for this pack")
    models = {g["id"] for g in world["groups"]}
    landmarks = {item["id"]: item for item in world["landmarks"]}
    require(len(landmarks) == len(world["landmarks"]) and all(row["asset"] in models for row in landmarks.values()),
            "Missing model or duplicate landmark")
    places = {}
    for row in registry["places"]:
        name, tile = row["key"], row["tile"]
        require(re.fullmatch(r"[a-z0-9_-]+", name) and name not in places and len(tile) == 2 and
                all(type(n) is int and abs(n) < 1000 for n in tile), "Invalid location")
        stem = f"{tile[0]}_{tile[1]}"
        geometry = folder / "Regions" / (stem + ".kwr")
        layout = geometry.with_suffix(".json")
        meta = json.loads(checked(layout, row["layout"]))
        rows = meta["layout"]["instances"]
        require(meta["tile"] == tile and meta["world"] == world["world"] and meta.get("neighbours") == 1 and
                meta["layout"]["axes"] == world["coordinates"] and meta["layout"]["units"] == "cm" and
                len(rows) == row["instances"], "Mismatched layout")
        found = set()
        for item in rows:
            require(item["asset"] in models and len(item["location"]) == 3 and len(item["scale"]) == 3 and
                    all(math.isfinite(x) for x in [*item["location"], *item["scale"], item["yaw"]]) and
                    min(item["scale"]) > 0, "Missing or invalid placement")
            if "id" in item:
                site = landmarks.get(item["id"])
                require(site and site["asset"] == item["asset"] and site["id"] not in found and
                        all(abs(a-b) <= 1 for a,b in zip(site["tile"],tile)) and
                        (site["id"] != row["site"] or site["tile"] == tile),
                        "Mismatched landmark identity or tile")
                found.add(site["id"])
        require(row["site"] in found, "Missing inspection target")
        data = checked(geometry, row["geometry"])
        magic, east, south, count = struct.unpack_from("<4siiI", data)
        require(magic == b"KWR1" and [east,south] == tile and count, "Invalid region header")
        at, terrain = 16, 0
        for _ in range(count):
            kind, length, magic, nv, ni, stride = struct.unpack_from("<II4sIII", data, at)
            require(kind < 8 and magic == b"KWM1" and stride == 14 and nv and ni and not ni % 3 and
                    length == 16+nv*56+ni*4, "Invalid native section")
            terrain += kind == 0
            at += length + 8
        require(at == len(data) and terrain == 9, "Missing context or incorrect region size")
        require(set(row["frames"]) == {"day", "evening", "night"}, "Missing lighting reference")
        frames = {}
        for period, frame in row["frames"].items():
            path = folder / (name + "-" + period + ".kwf")
            values = checked(path, frame["hash"])
            require(len(values) == 192 and values[:4] == b"KWF2" and
                    struct.unpack_from("<iiII",values,12) == (*tile,3,0), "Invalid inspection frame")
            frames[period] = path
        places[name] = {"geometry": geometry, "layout": layout, "frames": frames}
    require(len({t["province"] for t in registry["places"]}) == 17, "Incomplete provincial coverage")
    return places


def install(places, key, period, target):
    """Only ever write in a new private folder. Never touch the original pack."""
    require(key in places, "Unknown inspection scene. Options are " + ", ".join(places))
    selected = places[key]
    regions = target / "Regions"
    regions.mkdir()
    for kind in ("geometry","layout"):
        shutil.copyfile(selected[kind], regions / selected[kind].name)
    shutil.copyfile(selected["frames"][period], target / "Latest.kwf")
