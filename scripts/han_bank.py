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
                        else list(rec.record)[:3] if k == "N1L_A003" else None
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
ground = []
for c, w, b, pts in features["roads"]:
    if len(pts) < 4:
        continue
    g = s.LineString(np.reshape(pts, (-1, 2)))
    if b and c < 6:
        deck.append(g.buffer(w / 2 + 4))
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


@njit
def constrain(y, road, free):
    # Project excessive gradients on eight-neighbour pavement edges.
    rows, cols = np.nonzero(road[1:-1, 1:-1])
    for k in range(95):
        for l in range(len(rows)):
            j = rows[l] + 1
            i = cols[l] + 1
            for dj, di in ((0, 1), (1, 0), (1, 1), (1, -1)):
                r, c = j + dj, i + di
                if not road[r, c]:
                    continue
                d = y[r, c] - y[j, i]
                lim = 0.122 if not (dj and di) else 0.172
                if abs(d) > lim:
                    delta = (d - np.copysign(lim, d)) * 0.75
                    y[j, i] += delta * free[j, i]
                    y[r, c] -= delta * free[r, c]
    return y


def relax(y, road, free):
    active = road & (free > 0)
    offset = constrain(y.copy(), active, np.minimum(1, free * 3)) - y
    spread = nd.gaussian_filter(offset, 3) / (
        nd.gaussian_filter(active.astype("f"), 3) + 0.06
    )
    return y + np.where(active, offset, spread * np.minimum(1, free * 3))


def bake(i, j):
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
    protect = burn(trees[1].geometries[ids(1)]) > 0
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
    free = np.minimum(1, nd.distance_transform_edt(valid & ~protect) / 12).astype("f")
    free[wet] = 0
    y = nd.gaussian_filter(orig, 3)
    # Estimate only the local residual, with wider support for sparse contour runs.
    control = np.zeros_like(y)
    wt = np.zeros_like(y)
    gs = [(contours[k][0], float(contours[k][1])) for k in ids(5)]
    if gs:
        contours_grid = rasterize(
            gs,
            out_shape=y.shape,
            transform=Affine(2, 0, X - 1, 0, 2, Z - 1),
            dtype="float32",
        )
        a = contours_grid
        choose = (a > 0) & (a < 180) & ~water & ~protect
        control[choose] = a[choose] - y[choose]
        wt[choose] = 1
    check = []
    for k in ids(6):
        p, h = spots[k]
        u = (p.x - X) / 2
        v = (p.y - Z) / 2
        r, c = round(v), round(u)
        if not (0 <= r < n and 0 <= c < n) or protect[r, c] or water[r, c]:
            continue
        if (
            (int(p.x // 50), int(p.y // 50)) in cells
            and x <= p.x < x + 1000
            and z <= p.y < z + 1000
        ):
            check.append((p.x - x, p.y - z, h, k % 5 == 0))
        if (
            k % 5
            and h < 180
            and (
                abs(h - y[r, c]) < 12
                or (
                    gs
                    and np.any(
                        abs(a[max(0, r - 17) : r + 18, max(0, c - 17) : c + 18] - h) < 5
                    )
                )
            )
        ):
            control[r, c] = 12 * (h - y[r, c])
            wt[r, c] = 12

    def blur(a, sig):
        return nd.gaussian_filter(a, sig, truncate=3)

    wide = blur(control, 14) / (blur(wt, 14) + 0.005)
    delta = (blur(control, 4) + wide * 0.018) / (blur(wt, 4) + 0.018)
    limit = 5 + nd.distance_transform_edt(free > 0) * 1.2
    y += np.clip(delta, -limit, limit)
    y = np.where(water, y, np.maximum(y, np.minimum(orig, 3.8)))
    y = orig + (y - orig) * free
    # Avoid re-grading already level carriageways from nearby contour lines.
    flat = nd.maximum_filter(orig, 5) - nd.minimum_filter(orig, 5) < 0.65
    stable = nd.gaussian_filter((road & flat).astype("f"), 2)
    # A clustered set of contours takes precedence over artificial flat shelves.
    confidence = np.minimum(1, blur(wt, 6) * 15)
    y += stable * (orig - y) * (1 - confidence) * 0.72
    prior = y.copy()
    y = relax(y, road, free)
    # Blend steep terrain back to the survey instead of cutting through a hill.
    hill = np.clip((prior - 19) / 16, 0, 1) * confidence
    y += hill * (prior - y)
    smooth = nd.gaussian_filter(y, 2.6)
    y += np.where(road, 0.12, 0.84) * np.minimum(1, free * 3) * (smooth - y)
    y = prior + (y - prior) * np.minimum(1, free * 3)
    # Final pavement pass after blending, with measured slopes retained on hills.
    adjusted = constrain(y.copy(), road & (free > 0), np.minimum(1, free * 3))
    shift = (adjusted - y) * (1 - hill)
    y += np.where(road, shift, blur(shift, 2) * np.minimum(1, free * 3))
    y = np.where(wet, orig, np.maximum(y, np.minimum(orig, 3.65)))

    def up(a):
        return nd.zoom(a[60:561, 60:561], 1001 / 501, order=1, prefilter=False)

    orig1 = sample(x, z, 1001, 1, H, CV)
    mix = np.minimum(1, up(free) * 4)
    fine = np.rint((orig1 + (up(y) - orig1) * mix) * 100).astype("<i2")
    mat[(mix < 0.3) | (fine < 360)] = 0
    measurements = []
    for a0, b0, h, test in check:
        a, b = a0, b0

        def at(y):
            return float(nd.map_coordinates(y, [[b], [a]], order=1)[0])

        measurements.append(
            [x + a, z + b, h, test, at(orig1), at(fine.astype("f")) / 100]
        )
    return (
        fine,
        mat,
        measurements,
        orig1,
        road[60:561, 60:561],
        links[60:561, 60:561],
        free[60:561, 60:561],
    )


out = scratch / "built"
out.mkdir(exist_ok=True)
for t, (i, j) in enumerate(tiles):
    p = out / f"{i}_{j}.npz"
    if p.exists():
        continue
    result = bake(i, j)
    np.savez(p, *result)
    if t % 10 == 0:
        print(t, i, j, flush=True)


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
    checks.extend(points.tolist())
    active = np.zeros_like(h, bool)
    group = []
    for a, b in sorted(cells):
        if a // 20 != i or b // 20 != j:
            continue
        x = a % 20 * 50
        z = b % 20 * 50
        sl = np.s_[z : z + 51, x : x + 51]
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
        print("holdout", k, len(err), np.mean(err), np.percentile(err, [50, 95, 100]))
        print(b[err.argmax()])
assert len(cells) == 8961 and len(old) == 1241
for p, b in results.items():
    payload = base(p) + b
    if "--check" in sys.argv:
        assert p.read_bytes() == payload, p
    else:
        p.write_bytes(payload)
