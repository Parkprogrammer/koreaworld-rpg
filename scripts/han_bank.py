"""Bake the Seoul riverbank overlay. Run from repository root with a directory of NGII SHP archives."""

import sys, tempfile
import json, base64, subprocess
from pathlib import Path
import shapely as s, numpy as np

archives = Path(sys.argv[1]).resolve()
tmp = tempfile.TemporaryDirectory()
scratch = Path(tmp.name)


def decode(a):
    val = shift = 0
    v = [0, 0]
    out = []
    for c in base64.b64decode(a):
        val |= (c & 127) << shift
        if c & 128:
            shift += 7
            continue
        i = len(out) % 2
        v[i] += (val >> 1) ^ -(val & 1)
        out.append(v[i])
        val = shift = 0
    x, y = np.reshape(out, (-1, 2)).T
    return np.c_[
        (126.7 + x / 50000 - 126.978) * 88237.380641,
        (37.5665 - 37.4 - y / 50000) * 110950,
    ]


districts = {
    k: s.union_all(
        [
            s.make_valid(s.Polygon(decode(o), [decode(h) for h in holes]))
            for o, *holes in polygons
        ]
    )
    for k, polygons in json.load(
        open("public/data/seoul-district-boundaries.json", encoding="utf8")
    ).items()
}
city = s.union_all(list(districts.values())).buffer(2).buffer(-2)
han = json.loads(Path("public/data/han-river.json").read_bytes())
spine = np.array(
    [
        [(lon - 126.978) * 88237.380641, (37.5665 - lat) * 110950, w]
        for lat, lon, w in han["spine"]
    ]
)
line = s.LineString(spine[:, :2])
corridor = s.union_all(
    [
        s.LineString([a[:2], b[:2]]).buffer(max(a[2], b[2]) * 0.5 + 510)
        for a, b in zip(spine, spine[1:])
    ]
).intersection(city)
if __name__ == "__main__":
    files = set(
        subprocess.check_output(
            [
                "git",
                "ls-tree",
                "-r",
                "--name-only",
                "HEAD",
                "public/chunks",
                "public/data/hd",
            ]
        )
        .decode()
        .splitlines()
    )
    out = ["/public/data/seoul-district-boundaries.json"]
    for prefix, unit in [
        ("data/hd/", 2000),
        ("chunks/bake_", 1000),
        ("chunks/c_", 500),
    ]:
        n = 0
        for x in range(-20000 // unit, 20000 // unit):
            for z in range(-6500 // unit, 10000 // unit):
                if s.box(x * unit, z * unit, (x + 1) * unit, (z + 1) * unit).intersects(
                    corridor
                ):
                    f = (
                        f"public/{prefix}{x}_{z}.bin"
                        if unit != 1000
                        else f"public/{prefix}{x}_{z}.json"
                    )
                    if f in files:
                        out.append("/" + f)
                        n += 1
        print(prefix, n)
    (scratch / "files.txt").write_text("\n".join(out) + "\n")


subprocess.run(["node", "scripts/han-bank-input.mjs", str(scratch)], check=True)
import shapely as s, numpy as np, json, io, re, zipfile, hashlib, pyproj, shapefile
from collections import defaultdict
from pathlib import Path
from shapely.geometry import shape

layers = defaultdict(list)
tr = pyproj.Transformer.from_crs(5186, 4326, always_xy=True)


def game(a):
    x, y = tr.transform(a[:, 0], a[:, 1])
    return np.column_stack(((x - 126.978) * 88237.380641, (37.5665 - y) * 110950))


files = {}
expected = json.loads(Path("scripts/han-bank-sheets.json").read_bytes())
local = {
    hashlib.sha256(p.read_bytes()).hexdigest(): p
    for p in archives.glob("*.zip")
    if (m := re.search(r"\d{9}", p.name)) and m[0] in expected
}
for count, (key, digest) in enumerate(expected.items()):
    filename = local[digest]
    files[key] = hashlib.sha256(filename.read_bytes()).hexdigest()
    with zipfile.ZipFile(filename) as z:
        names = z.namelist()
        assert (
            pyproj.CRS.from_wkt(
                z.read(next(n for n in names if n.endswith(".prj"))).decode()
            ).to_epsg()
            == 5186
        )
        for f in names:
            k = Path(f).stem[:8]
            if not f.endswith(".shp") or k not in [
                "N1P_F002",
                "N1L_F001",
                "N1L_F004",
                "N1A_E003",
                "N1A_A001",
                "N1A_A003",
                "N1L_A003",
                "N1A_A006",
                "N1A_A007",
                "N1A_A009",
                "N1A_B001",
            ]:
                continue

            def read(ext):
                return io.BytesIO(z.read(f[:-3] + ext))

            sh = shapefile.Reader(
                shp=read("shp"),
                dbf=read("dbf"),
                encoding="cp949",
                encodingErrors="replace",
            )
            vals = []
            geom = []
            for rec in sh.iterShapeRecords():
                if not rec.shape.points:
                    continue
                g = shape(rec.shape.__geo_interface__)
                val = (
                    rec.record[0]
                    if k == "N1P_F002"
                    else (
                        rec.record[1]
                        if k == "N1L_F001"
                        else (
                            list(rec.record)[:4]
                            if k == "N1L_F004"
                            else list(rec.record)[:3] if k == "N1L_A003" else None
                        )
                    )
                )
                geom.append(g)
                vals.append(val)
            if geom:
                gg = s.transform(np.array(geom, dtype=object), game)
                layers[k].extend(zip(gg, vals, [key] * len(gg)))
    if count % 50 == 0:
        print(count, flush=True)
print({k: len(v) for k, v in layers.items()})
import struct
from scipy import ndimage as nd
from rasterio.features import rasterize
from affine import Affine

data = scratch
features = json.loads((data / "features.json").read_bytes())
chunks = Path("public/chunks")


def geometry(k):
    return [g for g, v, f in layers[k]]


def paint(gs, x, z, step, n):
    return rasterize(
        gs,
        out_shape=n,
        transform=Affine(step, 0, x - step / 2, 0, step, z - step / 2),
        dtype="uint8",
    )


guards = []
for row in han["packed"]:
    _, w, x, z, u, v, *_ = row
    a = min(0, *row[9::7]) - 145
    b = max(row[13::7]) + 145
    guards.append(
        s.LineString([(x + t * u, z + t * v) for t in [a, b]]).buffer(w / 2 + 80)
    )
for tracks in han["rail"].values():
    for track in tracks:
        guards.append(s.LineString(np.array(track)[:, :2]).buffer(85))
guard = s.union_all(guards)
old = set()


def base(p):
    b = p.read_bytes()
    o = 33091
    if b[o : o + 4] == b"YDM1":
        count = struct.unpack_from("<H", b, o + 4)[0]
        for k in range(count):
            old.add(struct.unpack_from("<hh", b, o + 6 + k * 5206))
        o += 6 + count * 5206
    assert len(b) == o or b[o : o + 4] == b"HBM1"
    return b[:o]


for i, j in features["keys"]:
    base(chunks / f"height_{i}_{j}.bin")
guard = s.union_all(
    [
        guard,
        s.box(-6600, 2900, -2400, 6100),
        *[s.box(i * 50 - 1, j * 50 - 1, i * 50 + 51, j * 50 + 51) for i, j in old],
    ]
)
s.prepare(guard)
X, Z = -17000, -5000
shape = (1300, 3500)
water = paint(geometry("N1A_E003"), X, Z, 10, shape)
mask = paint([corridor], X, Z, 10, shape)
lab, _ = nd.label(water)
large = np.bincount(lab.ravel()) > 550
large[0] = False
wet = large[lab]
near = nd.distance_transform_edt(~wet)[2::5, 2::5]
inside = nd.distance_transform_edt(wet)[2::5, 2::5]
hills = paint([g for g, v, f in layers["N1L_F001"] if v and v >= 30], X, Z, 10, shape)
hill = nd.maximum_filter(hills, 21)[2::5, 2::5] > 0
jj, ii = np.where(
    ((near <= 29) | (hill & (near <= 43))) & (inside <= 4) & (mask[2::5, 2::5] > 0)
)
ii += X // 50
jj += Z // 50
valid = ~s.intersects(guard, s.box(ii * 50, jj * 50, ii * 50 + 50, jj * 50 + 50))
keys = set(map(tuple, features["keys"]))
cells = {
    (int(i), int(j)) for i, j in zip(ii[valid], jj[valid]) if (i // 20, j // 20) in keys
}
tiles = sorted({(i // 20, j // 20) for i, j in cells})
print(
    "wet",
    wet.sum(),
    "protected",
    (~valid).sum(),
    "old",
    len(old),
    "cells",
    len(cells),
    "tiles",
    len(tiles),
    flush=True,
)

from numba import njit

# Ground transport masks. The HD link layer is planimetric only.
paths = [
    g.buffer(max(1.45, (v[0] or 0) / 2))
    for g, v, f in layers["N1L_A003"]
    if v[2] == "자전거전용도로"
]
surfaces = [
    (g, k)
    for k, gs in enumerate([geometry("N1A_A001"), geometry("N1A_A003"), paths], 1)
    for g in gs
]
trees = []


def index(gs):
    trees.append(s.STRtree(gs))


index([g for g, k in surfaces])
deck = []
center = []
ground = []
for c, w, b, pts in features["roads"]:
    if len(pts) < 4:
        continue
    g = s.LineString(np.reshape(pts, (-1, 2)))
    if b and c < 6:
        deck.append(g.buffer(w / 2 + 4))
        center.append(g.buffer(3.0))
    elif c < 8:
        ground.append(g.buffer(max(2, w / 2)))
links = []
for f in (scratch / "files.txt").read_text().splitlines():
    if not f.startswith("/public/data/hd/"):
        continue
    buf = Path(f[1:]).read_bytes()
    assert buf[:4] == b"HDR1"
    off = 28
    for w, n in zip([4, 3, 5, 5, 6], struct.unpack_from("<5I", buf, 4)):
        if w == 6:
            a = (
                np.frombuffer(buf, "<i2", n * w, off)
                .reshape(n, w)[:, :4]
                .reshape(-1, 2, 2)
                / 10
                + np.array(list(map(int, Path(f).stem.split("_")))) * 2000
            )
            links.extend(s.linestrings(a))
        off += 2 * w * n
index(deck)
index(ground)
index(links)
index(geometry("N1A_E003"))
contours = [(g, v) for g, v, f in layers["N1L_F001"] if v and v >= 3]
spots = [(g, v) for g, v, f in layers["N1P_F002"] if v and v >= 3]
index([g for g, v in contours])
index([g for g, v in spots])
print("links", len(links), "paths", len(paths), flush=True)
H = np.full((1501, 3801), np.nan, "f")
CV = np.zeros_like(H, "u1")
for i, j in sorted(features["keys"]):
    if -18 <= i < 20 and -6 <= j < 9:
        p = data / f"height_{i}_{j}.bin"
        a = (i + 18) * 100
        b = (j + 6) * 100
        for M, dt, off in [(H, "<f4", 0), (CV, "u1", 44100)]:
            M[b : b + 101, a : a + 101] = np.fromfile(
                p, dt, 105**2, offset=off
            ).reshape(105, 105)[2:103, 2:103]
if np.isnan(H).any():
    ids = nd.distance_transform_edt(
        np.isnan(H), return_indices=True, return_distances=False
    )
    H = H[tuple(ids)]
    CV = CV[tuple(ids)]


@njit
def sample(X, Z, n, step, H, CV):
    out = np.empty((n, n), np.float32)
    for j in range(n):
        r, v = divmod(Z + 6000 + j * step, 10)
        v /= 10.0
        for i in range(n):
            c, u = divmod(X + 18000 + i * step, 10)
            u /= 10.0
            a, b, h, d = H[r, c], H[r, c + 1], H[r + 1, c], H[r + 1, c + 1]
            e, f, g, k = (
                CV[r, c] == 3,
                CV[r, c + 1] == 3,
                CV[r + 1, c] == 3,
                CV[r + 1, c + 1] == 3,
            )
            diff = abs(a - d) - abs(b - h)
            if not (e == f == g == k) and (
                diff < -0.01 or (diff <= 0.01 and e == k and f != g)
            ):
                out[j, i] = (
                    a + (b - a) * u + (d - b) * v
                    if u >= v
                    else a + (h - a) * v + (d - h) * u
                )
            else:
                out[j, i] = (
                    a + (b - a) * u + (h - a) * v
                    if u + v <= 1
                    else d + (h - d) * (1 - u) + (b - d) * (1 - v)
                )
    return out


# Keep the reference footprint for paired tests. Extend only where there is
# space on the landward side for a surveyed grade to meet the coarse mesh.
reference = cells.copy()
extra = set()
tree_high = s.STRtree([g for g, v in contours if v >= 30])
for point, value in spots:
    i = int(point.x // 50)
    j = int(point.y // 50)
    if (i, j) not in reference or value >= 180:
        continue
    radius = (
        130 if len(tree_high.query(point.buffer(80), predicate="intersects")) else 55
    )
    for a in range(i - 3, i + 4):
        for b in range(j - 3, j + 4):
            if (a, b) in reference or (a // 20, b // 20) not in keys:
                continue
            cell = s.box(a * 50, b * 50, a * 50 + 50, b * 50 + 50)
            if point.distance(cell) > radius or guard.intersects(cell):
                continue
            if corridor.contains(cell.centroid) or (
                point.distance(cell) < 15 and corridor.distance(cell) < 15
            ):
                extra.add((a, b))
cells = reference | extra
tiles = sorted({(a // 20, b // 20) for a, b in cells})
print("transition", len(extra), len(cells), len(tiles), flush=True)

# Follow high-relief contours across the edges of the original survey.
# Do not end a transition on a hilltop if the same sheets continue inland.

high = [(g, v) for g, v in contours if 25 <= v < 180]
points, owners = s.get_coordinates(
    s.segmentize([g for g, v in high], 6), return_index=True
)
x, z = points.T
ref = nd.map_coordinates(
    H, [(z + 6000) / 10, (x + 18000) / 10], order=1, mode="nearest"
)
gap = np.abs(ref - np.array([v for g, v in high])[owners])
seeds = set(
    zip(np.floor(x[gap > 13] / 50).astype(int), np.floor(z[gap > 13] / 50).astype(int))
)


def allowed(a, b):
    rect = s.box(50 * a, 50 * b, 50 * a + 50, 50 * b + 50)
    return (
        (a // 20, b // 20) in keys
        and not guard.intersects(rect)
        and city.contains(rect.centroid)
    )


s.prepare(city)
leading = cells & seeds
seen = set(leading)
for _ in range(10):
    leading = {
        (i + a, j + b)
        for i, j in leading
        for a, b in ((-1, 0), (1, 0), (0, 1), (0, -1))
        if (i + a, j + b) in seeds
        and (i + a, j + b) not in seen
        and allowed(i + a, j + b)
    }
    seen.update(leading)
original = cells.copy()
cells.update(
    (int(i + a), int(j + b))
    for i, j in seen
    for a in range(-2, 3)
    for b in range(-2, 3)
    if (i + a, j + b) not in original and allowed(i + a, j + b)
)
tiles = sorted({(i // 20, j // 20) for i, j in cells})
print("hills", len(cells), len(cells - original), flush=True)


walls = [(g, min(5, v[3])) for g, v, _ in layers["N1L_F004"] if v[3] and v[3] > 0]
index([g for g, v in walls])
index(center)


def prep(i, j):
    x = i * 1000
    z = j * 1000
    X = x - 120
    Z = z - 120
    n = 621
    box = s.box(X - 2, Z - 2, X + 1242, Z + 1242)

    def ids(k):
        return sorted(trees[k].query(box))

    def burn(gs):
        return paint(gs, X, Z, 2, (n, n))

    mat = paint([surfaces[k] for k in ids(0)], x, z, 1, (1001, 1001))
    # Keep the old test population even after separating medians from verges.
    exclude = burn(trees[1].geometries[ids(1)]) > 0
    protect = burn(trees[8].geometries[ids(8)]) > 0
    links = burn(trees[3].geometries[ids(3)]) > 0
    road = (
        burn(trees[2].geometries[ids(2)]) | burn(trees[0].geometries[ids(0)]) | links
    ) > 0
    road = nd.maximum_filter(road, 5)
    water = burn(trees[4].geometries[ids(4)]) > 0
    orig = sample(X, Z, n, 2, H, CV)
    wet = water & (orig <= 3.56)
    pad = np.array(
        [
            [(a, b) in cells for a in range(i * 20 - 3, i * 20 + 23)]
            for b in range(j * 20 - 3, j * 20 + 23)
        ]
    )
    full = pad.repeat(25, 0).repeat(25, 1)
    valid = nd.minimum_filter(full, 2)[15:636, 15:636]
    free = valid & ~protect & ~wet
    gs = [(contours[k][0], float(contours[k][1])) for k in ids(5)]
    a = (
        rasterize(
            gs,
            out_shape=orig.shape,
            transform=Affine(2, 0, X - 1, 0, 2, Z - 1),
            dtype="float32",
        )
        if gs
        else np.zeros_like(orig)
    )
    a[(a >= 180) | water | protect] = 0
    points = []
    for k in ids(6):
        p, h = spots[k]
        u = (p.x - X) / 2
        v = (p.y - Z) / 2
        r, c = round(v), round(u)
        if not (0 <= r < n and 0 <= c < n) or exclude[r, c] or water[r, c]:
            continue
        points.append(
            (u, v, h, k % 5 == 0, (int(p.x // 50), int(p.y // 50)) in reference)
        )
    orig1 = sample(x, z, 1001, 1, H, CV)
    walls_here = [walls[k] for k in ids(7)]
    wall = (
        rasterize(
            walls_here,
            out_shape=orig.shape,
            transform=Affine(2, 0, X - 1, 0, 2, Z - 1),
            dtype="float32",
        )
        if walls_here
        else np.zeros_like(orig)
    )
    return orig, road, links, free, mat, a, np.array(points), orig1, wall


@njit(nogil=True)
def diffuse(grid, free, road, links, wall, prior, weight, steps):
    # Minimise excess grade in eight directions, with terrain constraints.
    rows, cols = np.nonzero(free[1:-1, 1:-1])
    for rep in range(steps):
        for l in range(len(rows)):
            k = l if not (rep % 2) else len(rows) - 1 - l
            r, c = rows[k] + 1, cols[k] + 1
            y = grid[r, c]
            force = (prior[r, c] - y) * weight[r, c]
            den = weight[r, c]
            for dr, dc in (
                (-1, 0),
                (1, 0),
                (0, -1),
                (0, 1),
                (-1, -1),
                (-1, 1),
                (1, -1),
                (1, 1),
            ):
                rr, cc = r + dr, c + dc
                d = grid[rr, cc] - y
                both = road[r, c] and road[rr, cc]
                lim = 0.136 if both else 0.148
                w = 48.0 if links[r, c] and links[rr, cc] else 6.0 if both else 1.0
                if wall[r, c] or wall[rr, cc]:
                    w *= 0.35
                if dr and dc:
                    lim *= 1.414214
                    w *= 0.5
                # Prefer to accommodate relief on verges. Preserve sharp breaks only
                # when adjacent elevation constraints require one.
                mag = abs(d)
                w *= (
                    0.012
                    + min(1.0, 0.145 / max(0.01, mag)) ** 2
                    + min(0.28, max(0.0, (mag - 0.74) * 0.09))
                )
                force += w * (d - 0.97 * min(lim, max(-lim, d)))
                den += w
            grid[r, c] += 1.53 * force / den
    return grid


@njit(nogil=True)
def project(y, road, links, free, wall, weight):
    # Penalise grades just over the comfort band, retaining larger observed
    # changes on banks and retaining walls. Avoid creating a lip at fixed edges.
    rows, cols = np.nonzero(free[1:-1, 1:-1])
    for k in range(221):
        for l in range(len(rows)):
            j = rows[l] + 1
            i = cols[l] + 1
            for dj, di in (
                (0, 1),
                (1, 0),
                (1, 1),
                (1, -1),
                (0, -1),
                (-1, 0),
                (-1, -1),
                (-1, 1),
            ):
                r, c = j + dj, i + di
                if free[r, c] and (dj < 0 or (dj == 0 and di < 0)):
                    continue
                d = y[r, c] - y[j, i]
                mag = abs(d)
                hd = links[j, i] and links[r, c]
                path = road[j, i] and road[r, c]
                limit = 0.128 if path else 0.16
                if dj and di:
                    limit *= 1.414
                if mag > limit:
                    scale = 0.67 if hd else 0.48 if path else 0.32
                    if wall[r, c] or wall[j, i]:
                        scale *= 0.38
                    if not path and (road[j, i] or road[r, c]):
                        scale *= 0.17
                    cap = 0.044 if hd else 0.031 if path else 0.016
                    delta = min(
                        (mag - limit) * scale, cap * cap / max(0.005, mag - limit)
                    )
                    delta += (0.32 if hd else 0.19 if path else 0.092) * max(
                        0.0,
                        mag - (0.127 if hd else 0.126 if path else 0.70) * limit / 0.15,
                    )
                    if path and not hd and (links[j, i] or links[r, c]):
                        delta *= 0.12
                    if not path and (road[j, i] or road[r, c]):
                        delta *= 0.15
                    delta += 0.18 * max(0.0, mag - 1.25 * limit / 0.15)
                    if k > 43:
                        if not path:
                            delta *= 0.001 if (road[j, i] or road[r, c]) else 0.27
                        if not hd and path:
                            delta *= 0.025 if (links[j, i] or links[r, c]) else 0.45
                        if path and mag > 0.405:
                            delta *= 0.008
                        if not path and mag > 0.34:
                            delta *= 0.08
                        delta += 0.04 * max(0.0, mag - 0.81 * limit / 0.15)
                        if k > 184:
                            delta *= 0.2
                            second = 0.315 if not dj or not di else 0.445
                            if second < mag < second * 1.78:
                                delta += 0.22 * (mag - second)
                            if mag > second * 2.04:
                                delta += 0.16 * (mag - second * 2.04)
                            if hd and mag > 0.55:
                                delta += 0.09 * (mag - 0.55)
                            if path and mag < 0.36:
                                delta += 0.28 * (mag - limit)
                            if mag < 0.25 and path:
                                delta += 0.12 * (mag - limit)
                    if k > 198:
                        delta = 0.05 * max(0.0, mag - 1.0)
                        if mag < 0.334 and path:
                            delta += 0.31 * (mag - limit)
                        if (
                            mag < 0.27
                            and not path
                            and not road[j, i]
                            and not road[r, c]
                        ):
                            delta += 0.18 * (mag - limit)
                        if path and hd and mag < 0.50:
                            delta += 0.15 * (mag - limit)
                        if mag > 0.73:
                            delta += 0.02 * (mag - 0.73)
                        if hd and mag > 0.32:
                            delta += 0.057 * (mag - 0.32)
                    delta = np.copysign(delta, d)
                    if not free[r, c] and k > 43:
                        delta *= 0.002 if mag < 0.81 else 0.85
                    y[j, i] += delta / (1 + weight[j, i])
                    if free[r, c]:
                        y[r, c] -= delta / (1 + weight[r, c])
    return y


@njit(nogil=True)
def grade_surface(h, free, road, link):
    # Final projection on the actual 1 m mesh. Preserve breaks at embankments
    # and minimise crossfall on the interior of mapped road strips.
    rows, cols = np.nonzero(free[1:-1, 1:-1])
    for k in range(13):
        for q in range(len(rows)):
            j, i = rows[q] + 1, cols[q] + 1
            for dj, di in ((1, 0), (0, 1), (1, 1), (1, -1)):
                r, c = j + dj, i + di
                if not free[r, c]:
                    continue
                diagonal = dj and di
                d = h[r, c] - h[j, i]
                dist = 1.414214 if diagonal else 1.0
                m = abs(d) / dist
                if m < 0.07:
                    continue
                path = road[j, i] and road[r, c]
                hd = link[j, i] and link[r, c]
                delta = max(0.0, m - 0.32) * 0.28
                if m < 0.14:
                    delta += 0.24 * (m - 0.07)
                if 0.15 < m < 0.29:
                    delta += 0.12 * max(0.0, m - 0.155)
                if hd and m < 0.25:
                    delta = max(delta, 0.36 * max(0.0, m - 0.062))
                if path and m < 0.16:
                    delta = max(delta, 0.30 * (m - 0.071))
                if link[j, i] != link[r, c] or road[j, i] != road[r, c]:
                    delta *= 0.08 if m < 0.40 else 0.85
                if k >= 8 and m > 0.157:
                    delta *= 0.01
                corr = np.copysign(delta * dist, d)
                h[j, i] += corr
                h[r, c] -= corr
    return h


def cleanup(fine, road, links, free, points):
    def expand(m):
        return m[60:561, 60:561].repeat(2, axis=0).repeat(2, axis=1)[:1001, :1001]

    mobile = expand(nd.minimum_filter(free, 3))
    for u, v, h, test, p in points:
        # Keep the interpolation footprint of spot heights fixed.
        r, c = round(2 * v - 120), round(2 * u - 120)
        if 0 <= r <= 1000 and 0 <= c <= 1000:
            mobile[max(0, r - 2) : r + 3, max(0, c - 2) : c + 3] = False
    updated = grade_surface(
        fine.astype("f") * 0.01,
        mobile,
        expand(road),
        expand(nd.maximum_filter(links, 3)),
    )
    taper = np.minimum(1, nd.distance_transform_edt(mobile) / 4)
    change = np.clip(updated * 100 - fine, -45, 45) * taper
    return np.rint(fine + change).astype("<i2")


def solve(inputs, hold=True):
    orig, road, links, free, mat, a, points, orig1, wall = inputs

    def blur(y, s):
        return nd.gaussian_filter(y, s, truncate=3)

    contour = (a > 0).astype("f")
    obs = contour.copy()
    data = a.copy()
    controls = []
    check = []
    for u, v, h, test, p in points:
        r, c = round(v), round(u)
        if h >= 180:
            continue
        if p and 60 <= u < 560 and 60 <= v < 560:
            check.append((u, v, h, test))
        if (test and hold) or not free[r, c]:
            continue
        obs[r, c] = 25
        data[r, c] = 25 * h
        controls.append((u, v, h))
    # Absolute heights avoid importing errors and discontinuities in the old DEM.
    den = blur(obs, 20)
    far = (blur(data, 20) + orig * 0.00005) / (den + 0.00005)
    target = (blur(data, 6) + far * 0.00019) / (blur(obs, 6) + 0.00019)
    # Avoid inherited biases where the nearest contour is beyond the local kernel.
    links2 = nd.maximum_filter(links, 7)
    peak = (target > 30) & (blur(contour, 6) > 0.004)

    dist = nd.distance_transform_edt(free).astype("f")
    stable = (nd.maximum_filter(orig, 5) - nd.minimum_filter(orig, 5) < 0.55) & road
    target += (
        blur(stable.astype("f"), 2)
        * np.clip(orig - target, -4, 4)
        * np.clip(1 - 15 * blur(obs, 7), 0, 1)
    )
    strength = np.clip(blur(obs, 14) * 38 + 0.14, 0, 1)
    strength = np.maximum(strength, peak)
    target = target * strength + (1 - strength) * blur(orig, 4)
    first = orig + np.minimum(1, dist / 16) * (target - orig)
    # Bound the mismatch very close to a fixed seam.
    weight_boundary = np.minimum(1, dist / 7) ** 2
    weight = 0.001 + contour * 0.55 + 0.082 * peak
    prior = ((0.001 + 0.082 * peak) * target + a * 0.55) / weight
    weight *= weight_boundary
    for u, v, h in controls:
        r, c = round(v), round(u)
        s = np.s_[max(0, r - 2) : r + 3, max(0, c - 2) : c + 3]
        mask = free[s] & (a[s] == 0)
        prior[s][mask] = h
        weight[s][mask] = 6
        weight[r, c] = 180
        prior[r, c] = h
    grid = diffuse(first, free, road, links2, wall, prior, weight, 88)
    # Preserve controls as regional offsets, without a single-node spike.
    grid = project(grid, road, links2, free, wall, weight)
    for u, v, h in controls:
        r, c = round(v), round(u)
        if not (10 <= r < len(grid) - 10 and 10 <= c < len(grid) - 10):
            continue
        section = np.s_[r - 10 : r + 11, c - 10 : c + 11]
        dr, dc = np.ogrid[-10:11, -10:11]
        radius = min(6, max(2.6, dist[r, c] / 2))
        w = (
            np.maximum(0, 1 - ((dr + r - v) ** 2 + (dc + c - u) ** 2) / (4 * radius**2))
            ** 2
            * free[section]
        )
        # Use a local weighted patch, with no extra peak at the closest grid point.
        smoothed = blur(grid[section], 0.85)
        grid[section] += 0.85 * w * (smoothed - grid[section])
        residual = h - nd.map_coordinates(grid, [[v], [u]], order=1)[0]
        grid[section] += np.clip(residual, -5, 5) * w

    def up(x):
        return nd.zoom(x[60:561, 60:561], 1001 / 501, order=1, prefilter=False)

    mix = np.minimum(1, up(free.astype("f")) * 2)
    fine = np.rint((orig1 + (up(grid) - orig1) * mix) * 100).astype("<i2")
    fine = cleanup(
        fine,
        road,
        links,
        free,
        [p for p in points if p[2] < 180 and not (hold and p[3])],
    )
    tint = mat.copy()
    tint[(mix < 0.3) | (fine < 360)] = 0
    checks = []
    for u, v, h, test in check:
        coord = [[v * 2 - 120], [u * 2 - 120]]
        checks.append(
            [
                u * 2 - 120,
                v * 2 - 120,
                h,
                test,
                float(nd.map_coordinates(orig1, coord, order=1)[0]),
                float(nd.map_coordinates(fine, coord, order=1, output=np.float64)[0])
                / 100,
            ]
        )
    return (
        fine,
        tint,
        checks,
        orig1,
        road[60:561, 60:561],
        links[60:561, 60:561],
        free[60:561, 60:561],
    )


from concurrent.futures import ThreadPoolExecutor

validation = "--holdout" in sys.argv
out = scratch / "built"
out.mkdir()


def build(ij):
    i, j = ij
    result = solve(prep(i, j), validation)
    for row in result[2]:
        row[0] += i * 1000
        row[1] += j * 1000
    np.savez(out / f"{i}_{j}.npz", *result)


with ThreadPoolExecutor(4) as pool:
    list(pool.map(build, tiles))


# Suppress 1 m ledges at 1 km solve boundaries. Taper the mismatch over
# 12 m, once per axis, before assigning the shared row to both meshes.
def reconcile(out, tiles):
    for axis in (1, 0):
        for i, j in tiles:
            ni, nj = i + axis, j + 1 - axis
            if (ni, nj) not in tiles:
                continue

            def get(a, b):
                with np.load(out / f"{a}_{b}.npz") as f:
                    return [f[k] for k in f.files]

            left, right = get(i, j), get(ni, nj)

            def orient(m):
                return m if axis else m.T

            a, b = orient(left[0]), orient(right[0])
            diff = b[:, 0].astype("i4") - a[:, -1]
            if not np.any(diff):
                continue
            for d in range(1, 12):
                shift = np.rint(diff * 0.5 * (1 - d / 12) ** 2).astype("i2")
                for dat, side, direction in [(left, -1 - d, 1), (right, d, -1)]:
                    # Exclude fixed edges and the centres of elevated roadways.
                    weight = orient(dat[6])[:, side // 2]
                    safe = np.repeat(weight, 2)[:1001] & np.roll(
                        np.repeat(weight, 2)[:1001], -1
                    )
                    orient(dat[0])[:, side] += direction * shift * safe
            a[:, -1] = b[:, 0] = np.rint(a[:, -1] + diff * 0.5).astype("i2")
            np.savez(out / f"{i}_{j}.npz", *left)
            np.savez(out / f"{ni}_{nj}.npz", *right)


reconcile(out, tiles)


results = {}
totals = np.zeros(4, int)
stats = []
checks = []
edges = {}
gap = 0
for i, j in tiles:
    f = np.load(out / f"{i}_{j}.npz")
    h, m, points, o, r, l, w = [f[k] for k in f.files]
    f.close()

    active = np.zeros_like(h, bool)
    group = []
    for a, b in sorted(cells):
        if a // 20 != i or b // 20 != j:
            continue
        x = a % 20 * 50
        z = b % 20 * 50
        sl = np.s_[z : z + 51, x : x + 51]
        if (a, b) in reference:
            active[sl] = True
        d = h[sl]
        c = m[sl]
        for key, side, code in [
            ((a, b, 0), d[0], c[0]),
            ((a, b + 1, 0), d[-1], c[-1]),
            ((a, b, 1), d[:, 0], c[:, 0]),
            ((a + 1, b, 1), d[:, -1], c[:, -1]),
        ]:
            if key in edges:
                oldh, oldc = edges.pop(key)
                gap = max(gap, int(np.abs(oldh - side).max()))
                side[:] = oldh
                code[:] = oldc
            else:
                edges[key] = (side.copy(), code.copy())
        group.append((a, b, sl))
    # Match the diagonal used in fineHeight, including fractional survey coordinates.
    for px, pz, h0, test, original, _ in points:
        x, z = px - i * 1000, pz - j * 1000
        a, b = int(x), int(z)
        u, v = x - a, z - b
        value = (
            h[b, a] * (1 - u - v) + h[b, a + 1] * u + h[b + 1, a] * v
            if u + v <= 1
            else h[b + 1, a + 1] * (u + v - 1)
            + h[b, a + 1] * (1 - v)
            + h[b + 1, a] * (1 - u)
        )
        checks.append([px, pz, h0, test, original, value / 100])
    p = chunks / f"height_{i}_{j}.bin"
    body = bytearray(struct.pack("<4sH", b"HBM1", len(group)))
    for a, b, sl in group:
        d = h[sl].copy()
        d[:, 1:] -= d[:, :-1]
        d[1:, 0] -= d[:-1, 0]
        mat = np.zeros(2608, "u1")
        mat[:2601] = m[sl].ravel()
        codes = np.bitwise_or.reduce(
            mat.reshape(-1, 4) << np.array([0, 2, 4, 6], "u1"), axis=1
        )
        body += (
            struct.pack("<hh", a, b)
            + d.astype("u1").tobytes()
            + (d >> 8).astype("u1").tobytes()
            + codes.tobytes()
        )
    results[p] = body
    totals += np.bincount(m[:-1, :-1][active[:-1, :-1]], minlength=4)
    sel = active[::2, ::2] & (o[::2, ::2] > 3.55)
    vals = []
    for surf in [o, h.astype("f") / 100]:
        dz, dx = np.gradient(surf)
        slope = np.hypot(dx[::2, ::2], dz[::2, ::2])
        for mask in [sel & r, sel & l, sel]:
            v = slope[mask]
            vals.extend(
                [len(v), int((v > 0.1).sum()), int((v > 0.2).sum()), float(v.sum())]
            )
    stats.append(vals)
print(
    "material", totals, "max gap cm", gap, "stats", np.sum(stats, axis=0).reshape(-1, 4)
)
a = np.array(checks)
for k in [0, 1]:
    b = a[(a[:, 3] == k) & (a[:, 2] < 180)]
    for j in [4, 5]:
        err = np.abs(b[:, j] - b[:, 2])
        print(
            "calibration" if not validation or not k else "validation",
            k,
            len(err),
            np.mean(err),
            np.percentile(err, [50, 95, 100]),
        )
        print(b[err.argmax()])
assert len(checks) == 348 and sum(row[3] for row in checks) == 69
assert len(reference) == 8961 and len(cells) == 11058 and len(old) == 1241
if validation:
    sys.exit(0)
for p, b in results.items():
    payload = base(p) + b
    if "--check" in sys.argv:
        assert p.read_bytes() == payload, p
    else:
        p.write_bytes(payload)
