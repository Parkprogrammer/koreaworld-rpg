#!/usr/bin/env python3
"""The road or path that each thing of data/grounds/standing.json.gz stands on or beside, from Overture Maps (OpenStreetMap contributors, ODbL 1.0).

Gates, bollards and the arms of car parks are points of a way in the map. Many of these ways (drives, farm tracks, paths) are not among the roads of the
game, so the way each thing is turned has to come from here. For scripts/lib/grounds/standing/ways.mjs.

Writes data/grounds/standing-ways.json.gz, a row for each thing with a way within REACH metres, sorted by id:
  [id, dx, dz, direction, class]   dx, dz: decimetres from the thing to the nearest point of the way, direction: of the way there, 0 to 179 degrees from
  +x (east) towards +z (south), class: its number in `classes`

Run: python3 scripts/fetch-overture-standing-ways.py     needs pyarrow and shapely; reads about a gigabyte of the public bucket without a key
"""
import gzip
import json
import math
import pathlib

import numpy
import pyarrow.dataset as ds
import pyarrow.fs as pafs
import shapely

GROUNDS = pathlib.Path(__file__).resolve().parent.parent / 'data/grounds'
LAT, LON, KX, KZ = 37.5665, 126.978, 88237.38064104556, 110950
REACH = 40
SPAN = 1  # metres to both sides over which the direction of a way is read


def grid(points):
    return numpy.c_[(points[:, 0] - LON) * KX, (LAT - points[:, 1]) * KZ]


def nearest(line, point):
    """(metres, dx, dz, degrees) from a point to a way"""
    at = line.project(point)
    foot = line.interpolate(at)
    a, b = line.interpolate(max(0, at - SPAN)), line.interpolate(min(line.length, at + SPAN))
    return line.distance(point), foot.x - point.x, foot.y - point.y, math.degrees(math.atan2(b.y - a.y, b.x - a.x)) % 180


def main():
    known = json.loads(gzip.decompress((GROUNDS / 'standing.json.gz').read_bytes()))
    ids, points = [], []
    for row in known['rows']:
        x, z = row[3][:2]
        xs, zs = [x], [z]
        for dx, dz in zip(row[3][2::2], row[3][3::2]):
            xs.append(xs[-1] + dx)
            zs.append(zs[-1] + dz)
        ids.append(row[0])
        points.append(shapely.Point((min(xs) + max(xs)) / 20, (min(zs) + max(zs)) / 20))
    tree = shapely.STRtree(points)
    s3 = pafs.S3FileSystem(anonymous=True, region='us-west-2')
    data = ds.dataset(f"overturemaps-us-west-2/release/{known['release']}/theme=transportation/type=segment/", filesystem=s3, format='parquet')
    box = (ds.field('bbox', 'xmin') < 131) & (ds.field('bbox', 'xmax') > 124.5) & (ds.field('bbox', 'ymin') < 38.65) & (ds.field('bbox', 'ymax') > 33)
    best = {}
    for batch in data.scanner(filter=box & (ds.field('subtype') == 'road'), columns=['class', 'geometry'], batch_size=20000, batch_readahead=2, fragment_readahead=1).to_batches():
        if not batch.num_rows:
            continue
        lines = shapely.transform(shapely.from_wkb(batch['geometry'].to_numpy(zero_copy_only=False)), grid)
        kinds = batch['class'].to_pylist()
        for i, j in tree.query(lines, predicate='dwithin', distance=REACH).T:
            found = nearest(lines[i], points[j])
            row = (found[0], round(found[1] * 10), round(found[2] * 10), round(found[3]) % 180, kinds[i] or 'unknown')
            if j not in best or row < best[j]:
                best[j] = row
    classes = sorted({row[4] for row in best.values()})
    rows = sorted([ids[j], *row[1:4], classes.index(row[4])] for j, row in best.items())
    text = json.dumps({'source': known['source'], 'release': known['release'], 'classes': classes, 'rows': rows}, separators=(',', ':'))
    (GROUNDS / 'standing-ways.json.gz').write_bytes(gzip.compress(text.encode(), 9, mtime=0))
    print(len(rows), 'of', len(ids), 'things have a way within', REACH, 'm:', classes)


if __name__ == '__main__':
    main()
