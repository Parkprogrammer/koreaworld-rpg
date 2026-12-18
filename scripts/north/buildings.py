"""Build independent SKRB macros, with OSM first and East Asia for gaps only."""
from collections import Counter, defaultdict
import argparse
from concurrent.futures import ProcessPoolExecutor
import json
import math
from pathlib import Path
import re
import sqlite3
import struct
import numpy as np
import shapely as geom
from sources import KX, KZ, LAT, LON, MACRO, OUT, HERE, HERITAGE
from heights import Heights
from streets import num, write_macro
from terrain import central

EXCLUDE = {r[1] for r in json.loads((HERE / 'landmarks.json').read_text())}
for site in HERITAGE:
    EXCLUDE.add(site['id'])
    EXCLUDE.update(site.get('exclude', []))
# Square perimeter, reviewing terrace, two museums and Kwaksan's signal tower.
EXCLUDE.update(('w119268977','w594258033','w594289526','r2637289','r6150373','w1571869391',
                'w594260893','w594260895','w594323369','w594323370'))
INDUSTRY = re.compile('industrial|warehouse|factory|manufactur|barn|greenhouse|shed|창고|공장')
CIVIC = re.compile('school|university|college|hospital|civic|government|public|religious|church|temple|cultural|학교|병원|대학|학원|도서관|극장|문화회관')
BUSINESS = re.compile('commercial|retail|office|hotel|supermarket|kiosk|service|train_station|호텔|백화점|상점|시장')
ROOFS = {'red': 6, 'brown': 15, 'blue': 11, 'green': 1, 'grey': 3, 'gray': 3, 'black': 8, 'white': 14}


def init():
    global db, model, local
    db = sqlite3.connect('north.sqlite')
    model = Heights()
    local = json.loads(Path('calibrated.json').read_text())


def kind_of(t, area, h):
    b = t.get('building', '')
    text = ' '.join([b, t.get('amenity', ''), t.get('name', '')])
    if INDUSTRY.search(text):
        return 6
    if CIVIC.search(text):
        return 4
    if BUSINESS.search(text):
        return 3
    if b in ('apartments', 'dormitory') or h >= 15:
        return 1
    return 2 if area < 280 else 0


def height_of(t, area, estimated, prior):
    raw = num(t.get('height'))
    floors = num(t.get('building:levels'))
    if 2.5 <= raw <= 450:
        return raw, 'height'
    if 0 < floors < 105:
        return floors * 3.1, 'floors'
    if t.get('building') in ('greenhouse', 'barn', 'shed', 'garage', 'garages'):
        return 3.5, 'outbuilding'
    if estimated:
        return estimated, 'calibrated'
    if prior and area > 15:
        return prior, 'gloBFP'
    # Unknown heights outside the calibration domain. Do not infer high rises from area alone.
    return (4 if area < 75 else 6.5 if area < 350 else 10), 'size'


def parts_of(p):
    if p.is_empty or p.area < 9:
        return
    if p.geom_type == 'Polygon':
        yield p
    elif hasattr(p, 'geoms'):
        for poly in p.geoms:
            yield from parts_of(poly)


def simple(p, depth=0):
    # Ears lost at the 15-vertex limit would close large courtyards. Split around them first.
    x0, z0, x1, z1 = p.bounds
    holes = [geom.Polygon(r) for r in p.interiors if geom.Polygon(r).area > 36]
    huge = x1-x0 > 440 or z1-z0 > 440
    if (holes or huge) and depth < 7:
        if holes and not huge:
            hole = max(holes, key=lambda g: g.area)
            cx = hole.representative_point().x
            clip = geom.box(x0-1, z0-1, cx, z1+1)
        elif x1-x0 > z1-z0:
            clip = geom.box(x0-1, z0-1, (x0+x1)/2, z1+1)
        else:
            clip = geom.box(x0-1, z0-1, x1+1, (z0+z1)/2)
        for half in (p.intersection(clip), p.difference(clip)):
            for g in parts_of(half):
                yield from simple(g, depth+1)
        return
    g = p
    tolerance = .32
    while len(g.exterior.coords) > 16:
        g = p.simplify(tolerance)
        tolerance *= 1.45
    if g.area >= 9:
        yield g


def components(p, parts, records, h, source):
    if parts is None:
        yield p, h, source
        return
    children = []
    for i in parts.query(p):
        tags, child = records[i]
        height = num(tags.get('height'))
        child_h = height or num(tags.get('building:levels')) * 3.1
        if not 3 <= child_h <= 440 or child.area < 24 or not p.contains(child.representative_point()):
            continue
        if child_h - num(tags.get('min_height')) < 2:
            continue
        children.append((child_h, child, 'height' if height else 'floors'))
    if not children:
        yield p, h, source
        return
    # Disjoint upright volumes, highest first. Neither a double shell nor a roof in an open court.
    rest = p
    for top, child, method in sorted(children, key=lambda r: -r[0]):
        overlap = rest.intersection(child)
        if overlap.area < 15:
            continue
        for piece in parts_of(overlap):
            yield piece, top, method
        rest = rest.difference(child)
        if rest.area < 15:
            return
    for piece in parts_of(rest):
        yield piece, h, source


def build(tile):
    gx, gz = tile
    rows = db.execute("""SELECT id,kind,tags,shape FROM features WHERE gx=? AND gz=?
                         AND kind IN ('building','extra','part') ORDER BY kind,id""", tile).fetchall()
    polygons = geom.transform(geom.from_wkb([r[3] for r in rows]), lambda a: (a - [LON, LAT]) * [KX, -KZ])
    invalid = ~geom.is_valid(polygons)
    polygons[invalid] = geom.make_valid(polygons[invalid])
    tags = [json.loads(r[2]) for r in rows]
    boxes = geom.bounds(polygons)
    matched = model.match(boxes)
    size = geom.area(polygons)
    primary = [i for i, r in enumerate(rows) if r[1] == 'building']
    extra = [i for i, r in enumerate(rows) if r[1] == 'extra']
    parts = [(tags[i], polygons[i]) for i, r in enumerate(rows) if r[1] == 'part']
    part_tree = geom.STRtree([p for t, p in parts]) if parts else None
    # De-duplicate the two vintages. Retain an external building only if no OSM footprint occupies it.
    duplicates = set()
    if primary and extra:
        left, right = geom.STRtree(polygons[primary]).query(polygons[extra], predicate='intersects')
        ii, jj = np.asarray(extra)[left], np.asarray(primary)[right]
        intr = geom.area(geom.intersection(polygons[ii], polygons[jj]))
        duplicates.update(ii[intr > np.minimum(size[ii], size[jj]) * .12].tolist())
    stats = Counter()
    slots = defaultdict(list)
    core = central(gx, gz)
    roof_path = Path(f'roofs/{gx}_{gz}.npy' if core else f'roofs/regional_{gx}_{gz}.npy')
    roofs = np.load(roof_path) if core or roof_path.is_file() else None
    far = []
    for i in primary + extra:
        fid = rows[i][0]
        t = tags[i]
        if fid in EXCLUDE:
            stats['specialSites'] += 1
            continue
        if i in duplicates:
            stats['duplicateExtras'] += 1
            continue
        if size[i] < 9 or t.get('building') in ('roof', 'collapsed', 'demolished', 'ruins', 'ship') or t.get('location') == 'underground':
            stats['smallOrOpen'] += 1
            continue
        height, method = height_of(t, size[i], local.get(fid), matched[i])
        color = ROOFS.get(t.get('roof:colour'))
        seen = False
        for footprint in parts_of(polygons[i]):
            for part, elev, source in components(footprint, part_tree, parts, height, method):
                for poly in simple(part):
                    a, b, c, d = poly.bounds
                    cx, cz = (a+c)/2, (b+d)/2
                    tx, tz = math.floor(cx/500), math.floor(cz/500)
                    # Keep multi-parts owned by their source macro unless a large geometry spans another one.
                    if (tx >> 5, tz >> 5) != tile:
                        tx, tz = min(max(tx, gx*32), gx*32+31), min(max(tz, gz*32), gz*32+31)
                    x0, z0 = tx*500 - 250, tz*500 - 250
                    pts = [(round((x-x0)*64), round((z-z0)*64)) for x, z in list(poly.exterior.coords)[:-1]]
                    if any(min(p) < 0 or max(p) > 65535 for p in pts):
                        stats['outOfSlot'] += 1
                        continue
                    if len(set(pts)) < 3:
                        continue
                    roof = color
                    if not roof and roofs is not None and poly.area >= 65:
                        col, row = round((cx-gx*MACRO)/10), round((cz-gz*MACRO)/10)
                        if 0 <= row <= 1600 and 0 <= col <= 1600 and geom.contains_xy(poly, gx*MACRO+col*10, gz*MACRO+row*10):
                            roof = int(roofs[row, col])
                            if roof:
                                stats['spectralRoof' if core else 'regionalRoof'] += 1
                    kind = kind_of(t, size[i], elev)
                    # Small courtyard houses in the photographed Kaesong old town.
                    # A dark roof class is a visual estimate, never an individual
                    # historic designation. Keep known colour, height and storey tags.
                    if (tile == (-3,-3) and kind == 2 and not color and roof in (None,0,3,5)
                            and size[i] <= 210 and elev <= 11.5
                            and (126.5498-LON)*KX < cx < (126.5658-LON)*KX
                            and (LAT-37.9810)*KZ < cz < (LAT-37.9722)*KZ):
                        roof = 8
                        if source in ('gloBFP', 'size') and elev > 6:
                            elev = 5.5
                            source = 'oldTownEstimate'
                        stats['darkTile'] += 1
                    if not roof:
                        roof = 10 if elev > 35 else 4 if kind == 6 else 3 if size[i] > 130 else 5
                    glass = t.get('building:material') == 'glass'
                    elev = min(max(elev, 3.5), 465)
                    code = round(2*elev) if elev <= 90 else 180 + round((elev-90)/5)
                    hd = len(pts) | (kind << 4) | (glass << 7) | (roof << 8) | ((source != 'height') << 12)
                    buf = struct.pack(f'<HBB{len(pts)*2}H', hd, code, 0, *(v for p in pts for v in p))
                    slots[(tz & 31)*32+(tx & 31)].append(buf)
                    seen = True
                    stats['volumes'] += 1
                    stats[source] += 1
                    if core and (elev >= 17 or poly.area >= 380):
                        rect = geom.oriented_envelope(poly)
                        coords = list(rect.exterior.coords)
                        width = math.dist(coords[0], coords[1])
                        depth = math.dist(coords[1], coords[2])
                        if min(width, depth) >= 4:
                            angle = math.atan2(coords[1][1]-coords[0][1], coords[1][0]-coords[0][0])
                            far.append([round(rect.centroid.x), round(rect.centroid.y), round(width), round(depth),
                                        round(elev), round(angle*180/math.pi) % 180, roof, kind])
        if seen:
            stats[rows[i][1]] += 1
    if slots:
        write_macro('m', b'SKRB', tile, slots)
    if core:
        Path(f'roofs/far_{gx}_{gz}.json').write_text(json.dumps(far, separators=(',', ':')))
    return stats, max(map(len, slots.values()), default=0)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--central', action='store_true')
    parser.add_argument('--jobs', type=int, default=3)
    args = parser.parse_args()
    db = sqlite3.connect('north.sqlite')
    keys = db.execute("SELECT DISTINCT gx,gz FROM features WHERE kind IN ('building','extra')").fetchall()
    db.close()
    keys = sorted(t for t in keys if not args.central or central(*t))
    keys.sort(key=lambda t: not central(*t))
    totals = Counter()
    maximum = 0
    with ProcessPoolExecutor(args.jobs, initializer=init) as pool:
        for i, (n, count) in enumerate(pool.map(build, keys)):
            totals.update(n)
            maximum = max(maximum, count)
            if i < 4 or i % 50 == 0:
                print(i, keys[i], n, count, flush=True)
    print('Total', totals, 'max', maximum)
    Path('buildings.json').write_text(json.dumps(dict(totals, maxPerSlot=maximum)))


if __name__ == '__main__':
    main()
