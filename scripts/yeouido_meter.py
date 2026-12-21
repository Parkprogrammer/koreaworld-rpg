"""Surveyed road paint and YDM1 terrain. Invoked from yeouido_ngii.py."""

import csv
import io
import itertools
import json
import math
import struct
import zipfile
from collections import Counter, defaultdict
from math import cos, pi, sin

import numpy as np
import pyproj
import shapefile
import shapely as s
from affine import Affine
from rasterio.features import rasterize
from scipy.interpolate import LinearNDInterpolator
from scipy.ndimage import distance_transform_edt as edt
from scipy.ndimage import gaussian_filter as blur
from scipy.spatial import cKDTree
from shapely.geometry import LineString, Point, Polygon, box, shape


def contours(path):
    with zipfile.ZipFile(path) as archive:
        f = next(i for i in archive.namelist() if i.endswith("N3L_F001.shp"))[:-3]

        def read(ext):
            return io.BytesIO(archive.read(f + ext))

        t = pyproj.Transformer.from_crs(5174, 4326, always_xy=True)
        b = pyproj.Transformer.from_crs(4326, 5174, always_xy=True)
        bound = (*b.transform(126.907, 37.512), *b.transform(126.948, 37.539))
        data = []
        for obj in shapefile.Reader(
            shp=read("shp"), dbf=read("dbf"), shx=read("shx"), encoding="cp949", encodingErrors="ignore"
        ).iterShapeRecords(bbox=bound):
            y = obj.record[2]
            if y > 26:
                continue
            l = shape(obj.shape.__geo_interface__).intersection(box(*bound))
            for g in s.get_parts(l):
                if g.length < 1:
                    continue
                coords = s.get_coordinates(s.line_interpolate_point(g, np.arange(0, g.length, 3)))
                lon, lat = t.transform(*coords.T)
                data.extend(zip((lon - 126.978) * 88237.380641, (37.5665 - lat) * 110950, [y] * len(lon)))
        a = np.array(data)
        return a


def pieces(g, kind):
    if g.is_empty:
        return
    if g.geom_type == kind:
        yield g
    elif hasattr(g, "geoms"):
        for p in g.geoms:
            yield from pieces(p, kind)


def refine(
    cells, layer, fixed, zone, links, river, deck, hd, train, test, extra_path, contour_path, public, dest
):
    prior = {k: np.reshape(c[2], (6, 6)) / 100 for k, c in cells.items()}
    extra = np.array(
        [
            r
            for r in json.loads(extra_path.read_bytes())
            if (math.floor(r[0] / 50), math.floor(r[1] / 50)) in cells and not deck.intersects(Point(r[:2]))
        ]
    )
    extra = extra[cKDTree(test[:, :2]).query(extra[:, :2])[0] > 10]
    x0, z0, x1, z1 = map(int, zone.bounds)
    shape = (z1 - z0 + 1, x1 - x0 + 1)

    def mask(objs):
        return rasterize(
            objs,
            out_shape=shape,
            transform=Affine.translation(x0 - 0.5, z0 - 0.5),
            dtype="uint8",
            all_touched=True,
        ).astype(bool)

    def ramp(a):
        return np.clip(a, 0, 1)

    def distance(m):
        return edt(~m).astype("f")

    def field(data):
        return np.full(shape, data, np.float32)

    def sample(img, rows):
        x, z = rows[:, :2].T
        i, j = (x - x0).astype(int), (z - z0).astype(int)
        u, v = x - x0 - i, z - z0 - j
        return np.where(
            u + v <= 1,
            img[j, i] * (1 - u - v) + img[j + 1, i] * v + img[j, i + 1] * u,
            img[j + 1, i + 1] * (u + v - 1) + img[j + 1, i] * (1 - u) + img[j, i + 1] * (1 - v),
        )

    def report(tag, y):
        dif = y - test[:, 2]
        print(
            tag,
            np.round(
                [np.mean(abs(dif)), np.median(abs(dif)), np.percentile(abs(dif), 90), max(abs(dif))], 3
            ),
            flush=True,
        )

    old = field(0)
    inside = field(0)
    u, v = np.meshgrid(np.arange(51) / 10, np.arange(51) / 10)
    i, j = u.astype(int).clip(0, 4), v.astype(int).clip(0, 4)
    u -= i
    v -= j
    for (x, z), h in prior.items():
        a, b = x * 50 - x0, z * 50 - z0
        old[b : b + 51, a : a + 51] = np.where(
            u + v <= 1,
            h[j, i] * (1 - u - v) + h[j + 1, i] * v + h[j, i + 1] * u,
            h[j + 1, i + 1] * (u + v - 1) + h[j + 1, i] * (1 - u) + h[j, i + 1] * (1 - v),
        )
        inside[b + 1 : b + 50, a + 1 : a + 50] = 1
    inside = old != 0
    report("old", sample(old, test))
    water = mask([river])
    # 3.55 m is the model river level. Use the mapped water line as a soft z constraint.
    coast = []
    for g in s.get_parts(river.boundary):
        for p in s.line_interpolate_point(g, np.arange(0, g.length, 4)):
            if zone.boundary.distance(p) > 2:
                coast.append((p.x, p.y, 3.55))
    extraContours = contours(contour_path)
    x, z, h = extraContours.T
    far = cKDTree(train[:, :2]).query(extraContours[:, :2])[0] > 9
    accepted = extraContours[
        far & (h > 0) & s.contains_xy(zone, x, z) & ~s.contains_xy(deck, x, z) & ~s.contains_xy(river, x, z)
    ]
    points = np.vstack([train, extra, coast, accepted])
    tree = cKDTree(points[:, :2])
    tri = LinearNDInterpolator(points[:, :2], points[:, 2])
    initial = tri(test[:, :2])
    report("tri", np.where(np.isnan(initial), sample(old, test), initial))
    print("coast", len(coast))
    terrain = field(0)
    dist = field(0)
    for b in range(0, shape[0], 100):
        j, i = np.where(inside[b : b + 100])
        j += b
        q = np.column_stack((i + x0, j + z0))
        d, ix = tree.query(q)
        y = tri(q)
        terrain[j, i] = np.where(np.isnan(y), points[ix, 2], y)
        dist[j, i] = d
    # Zone boundary is locked to the adjoining 10m mesh.
    edge = distance(~inside) - 1
    fixedMask = mask(fixed)
    road = mask([links] + [g for g, r in layer["N1A_A001"]]) & ~mask([deck])
    hdMask = mask([s.LineString([r[:2], r[2:4]]) for r in hd["links"]]) & road
    cross = mask([s.Point(x, z).buffer(w) for x, z, a, w, h in hd["crossings"]])
    water &= ~road

    def smooth(arr, sigma):
        return blur(arr, sigma) / np.maximum(blur(inside.astype("f"), sigma), 0.001)

    def ease(x):
        t = ramp(x)
        return t * t * (3 - 2 * t)

    surface = smooth(terrain, 1.7)
    waterD = distance(water) - distance(~water)
    shore = ease((12 - abs(waterD)) / 10)
    surface += shore * (np.maximum(3.15, 3.55 + waterD * 0.132) - surface)
    surface = np.where(water, np.minimum(surface, 3.55), np.maximum(surface, 3.6))
    # Smooth through-lanes and crossings without flattening embankments.
    mix = ease((6 - distance(road)) / 6) * 0.55 + 0.45 * ease((5 - distance(hdMask | cross)) / 5)
    surface += mix * (smooth(surface * inside, 4) - surface)
    surface += ease((dist - 65) / 95) * 0.65 * (old - surface)
    diff = np.clip(surface - old, -10, 11)
    # Preserve existing foundations for non-terrain-relative objects.
    pin = distance(fixedMask)
    diff *= ease(edge / 24) * ease((pin - 1.5) / 21)
    result = old + diff
    # Limit steep transitions away from the hard boundaries.
    for _ in range(18):
        lo = result.copy()
        hi = result.copy()
        for axis in [0, 1]:
            for d in [-1, 1]:
                other = np.roll(result, d, axis)
                lo = np.where(other > 0, np.minimum(lo, other), lo)
                hi = np.maximum(hi, other)
        free = (edge > 0) & (pin > 2)
        result = np.where(
            free,
            (
                result
                + np.maximum(hi - 0.43, np.minimum(result, lo + 0.43))
                + np.minimum(lo + 0.43, np.maximum(result, hi - 0.43))
            )
            / 3,
            result,
        )
    # Keep submerged triangles below the 3.55 m water plane, including the cruise route.
    result = np.where(water & (edge > 0) & (result <= 3.555), np.minimum(result, 3.37), result)
    result = np.round(result * 100).astype("<i2")
    report("new", sample(result, test) / 100)
    print("bias", np.mean(sample(result, test) / 100 - test[:, 2]))
    for d in [0, 1]:
        dv = np.diff(result, axis=d)
        m = (np.diff(inside, axis=d) == 0) & (np.diff(result != 0, axis=d) == 0)
        print("slope", np.percentile(abs(dv[m]), [95, 99, 99.9, 100]))
    print("heights", np.percentile(result[inside], [0, 10, 50, 90, 100]))

    def write(out, public, prior, result, x0, z0, test, old_errors):
        tiles = defaultdict(list)
        for x, z in prior:
            tiles[x // 20, z // 20].append((x, z))
        for (tx, tz), keys in tiles.items():
            p = public / f"chunks/height_{tx}_{tz}.bin"
            buf = p.read_bytes()
            assert struct.unpack_from("<4sHhhHHH", buf) == (b"HDEM", 1, tx, tz, 10, 105, 2)
            assert len(buf) == 33091 or buf[33091:33095] == b"YDM1"
            payload = bytearray(struct.pack("<4sH", b"YDM1", len(keys)))
            for x, z in sorted(keys):
                a, b = x * 50 - x0, z * 50 - z0
                sub = result[b : b + 51, a : a + 51]
                assert sub.shape == (51, 51) and sub.min() > 0
                # Predict from left, or above for a row start. Store low bytes together.
                d = sub.copy()
                d[:, 1:] -= sub[:, :-1]
                d[1:, 0] -= sub[:-1, 0]
                payload += (
                    struct.pack("<hh", x, z) + d.astype("u1").tobytes() + (d >> 8).astype("u1").tobytes()
                )
            p.write_bytes(buf[:33091] + payload)
        print(len(tiles), len(prior))
        with (out / "Yeouido-1m.csv").open("w", encoding="utf-8-sig", newline="") as f:
            w = csv.writer(f)
            w.writerow(
                [
                    "X",
                    "Z",
                    "중심위도",
                    "중심경도",
                    "기존 높이(m)",
                    "개선 높이(m)",
                    "서울 표고(m)",
                    "기존 절대차(m)",
                    "개선 절대차(m)",
                ]
            )
            for (x, z, y), e in zip(test, old_errors):
                after = sample(result, np.array([[x, z]]))[0] / 100
                w.writerow(
                    [
                        math.floor(x / 50),
                        math.floor(z / 50),
                        round(37.5665 - z / 110950, 7),
                        round(126.978 + x / 88237.380641, 7),
                        round(y + e, 3),
                        round(after, 3),
                        round(y, 3),
                        round(abs(e), 3),
                        round(abs(after - y), 3),
                    ]
                )

    write(dest, public, prior, result, x0, z0, test, sample(old, test) - test[:, 2])

    def parts(g):
        x, z, u, v = g.bounds
        for i in range(math.floor(x / 50), math.floor(u / 50) + 1):
            for j in range(math.floor(z / 50), math.floor(v / 50) + 1):
                if (i, j) in cells:
                    yield i, j

    def stamp(g, k, axis=None):
        if g.is_empty:
            return
        for i, j in parts(g):
            clip = s.clip_by_rect(g, i * 50, j * 50, i * 50 + 50, j * 50 + 50)
            for p in pieces(clip, "Polygon"):
                if p.area < 0.02:
                    continue
                loops = []
                for r in [p.exterior, *p.interiors]:
                    coords = [
                        n
                        for x, z in list(r.coords)[:-1]
                        for n in (round((x - i * 50) * 100), round((z - j * 50) * 100))
                    ]
                    if len(coords) >= 6:
                        loops.append(coords)
                if loops:
                    cell = cells[i, j]
                    if axis is not None:
                        if len(cell) == 7:
                            cell.append({})
                        cell[7][len(cell[3])] = axis
                    cell[3].append([k, 0, *loops])

    streets = s.union_all([g for g, _ in layer["N1A_A001"]])
    walks = s.union_all([g for g, _ in layer["N1A_A003"]])
    carriage = s.union_all([streets.difference(walks), links]).difference(deck)
    crosswalks = [g for g, _ in layer["N1A_A004"] if not deck.intersects(g.centroid)]
    tree = s.STRtree(crosswalks)
    for x, z, a, l, w in hd["crossings"]:
        if deck.intersects(Point(x, z)) or len(tree.query(Point(x, z), predicate="dwithin", distance=1.5)):
            continue
        a += pi / 2
        crosswalks.append(
            Polygon(
                [
                    (x + i * cos(a) - j * sin(a), z + i * sin(a) + j * cos(a))
                    for i, j in [(-l, -w), (l, -w), (l, w), (-l, w)]
                ]
            )
        )
    cross = s.union_all(crosswalks)
    avoid = s.union_all([cross.buffer(0.45), carriage])
    s.prepare(avoid)
    removed = Counter()
    for (x, z), cell in cells.items():
        old = cell[3]
        cell[3] = []
        axes = cell[7] if len(cell) > 7 else {}
        if axes:
            cell[7] = {}
        for i, p in enumerate(old):
            if p[0] in [9, 14, 23, 24, 25, 34, 35, 38, 39, 40]:
                continue
            if str(i) in axes:
                cell[7][len(cell[3])] = axes[str(i)]
            cell[3].append(p)

        def keep(m, x=x, z=z):
            k, u, v, *q = m
            if 11 <= k <= 14 or k == 17:
                return True
            X = x * 50 + u / 100
            Z = z * 50 + v / 100
            obj = Point(X, Z)
            if k in [26, 30, 31, 32, 33]:
                a, d = q[:2]
                obj = LineString([(X, Z), (X + cos(a) * d, Z + sin(a) * d)])
            elif k in [20, 25, 7]:
                obj = obj.buffer({20: 1.5, 25: 3, 7: 2}[k])
            if s.intersects(avoid, obj.buffer(0.45 if k == 1 else 0.16)):
                removed[k] += 1
                return False
            return True

        cell[4] = [m for m in cell[4] if keep(m)]
        rails = cell[5]
        cell[5] = [
            r
            for r in rails
            if not s.intersects(
                avoid,
                LineString([(x * 50 + u / 100, z * 50 + v / 100) for u, v in [r[:2], r[2:]]]).buffer(0.12),
            )
        ]
        removed["rail"] += len(rails) - len(cell[5])
    # The park staircase continues under both carriageways. The deck mask
    # used for at-grade fixtures would leave just the daylit centre strip.
    axis = [-0.5740597, 0.8188134]
    anchor = Point(-4126, 4012)
    for g, v in layer["N1A_C039"]:
        if v[1] == "계단" and g.distance(anchor) < 1:
            stamp(g.intersection(deck).simplify(0.035), 31, axis)

    print("removed", removed)
    for poly in crosswalks:
        rect = poly.minimum_rotated_rectangle
        if rect.geom_type != "Polygon":
            continue
        pts = list(rect.exterior.coords)
        a, b = max(itertools.pairwise(pts), key=lambda p: math.dist(*p))
        length = math.dist(a, b)
        x, z = rect.centroid.coords[0]
        dx, dz = (b[0] - a[0]) / length, (b[1] - a[1]) / length

        def stripe(u, w, x=x, z=z, dx=dx, dz=dz):
            X, Z = x + dx * u, z + dz * u
            return LineString([(X - w * dz, Z + w * dx), (X + w * dz, Z - w * dx)])

        count = max(1, round(length / 0.9))
        for i in range(count):
            stamp(
                stripe((i + 0.5 - count / 2) * length / count, length)
                .buffer(0.222, cap_style=2)
                .intersection(poly),
                34,
            )
        for sign in [-1, 1]:
            for d in [0.29, 0.62]:
                stamp(
                    stripe(sign * (0.5 * length + d), 1.12)
                    .buffer(0.144, cap_style=2)
                    .intersection(walks)
                    .difference(cross),
                    35,
                )
    paint = carriage.difference(cross.buffer(0.08))
    s.prepare(paint)
    s.prepare(deck)
    for r in hd["lanes"] + hd["stops"]:
        line = LineString([r[:2], r[2:4]])
        if line.length < 0.15 or s.intersects(deck, line.centroid) or not s.intersects(paint, line):
            continue
        kind, style = map(int, r[4:]) if len(r) > 4 else (0, 0)
        k = 40 if not kind else 38 if style // 100 == 1 else 39
        for off in [-0.145, 0.145] if style // 10 % 10 == 2 else [0]:
            path = line.offset_curve(off) if off else line
            for u in np.arange(0, path.length, 7 if style % 10 == 2 else path.length + 1):
                seg = LineString(
                    [
                        path.interpolate(u),
                        path.interpolate(u + 3) if style % 10 == 2 else path.interpolate(path.length),
                    ]
                )
                band = seg.buffer(0.225 if not kind else 0.075, cap_style=2)
                stamp(
                    band
                    if s.contains(paint, band)
                    else band.intersection(
                        s.clip_by_rect(paint, *band.envelope.buffer(0.1).bounds).buffer(0)
                    ),
                    k,
                )
    print("paint", Counter(p[0] for c in cells.values() for p in c[3]))
    grid = public / "hanriver/yeouido-grid-data.js"
    grid.write_text(
        grid.read_text(encoding="utf8").split("export default")[0]
        + "export default [\n"
        + ",\n".join(json.dumps(c, separators=(",", ":")) for c in cells.values())
        + "\n];\n",
        encoding="utf8",
    )
