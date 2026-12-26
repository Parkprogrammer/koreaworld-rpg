"""Bare granite on the mountains, for public/nature/crags.js. Run: python scripts/nature/crags.py [name]   (pip: numpy, rasterio, scipy)

Rock is told from wood by NDVI in the median of cloud free Copernicus Sentinel-2 L2A scenes (10 m, free and open), May to October. Only the class is
stored, 0 to 7, on the 10 m grid of the terrain tiles, two cells in a character. Mapped paths (raw/osm/crag-paths.json, OpenStreetMap, ODbL) stay passable:
the rock is lower within 12 m of them, and there is none round mapped buildings. Another mountain is one more line in PLACES, plus its paths and
buildings: {name: [[[lon, lat], ...], ...], name-buildings: [[lon, lat], ...]}."""
import json, math, os, re, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np
os.environ.setdefault('GDAL_DISABLE_READDIR_ON_OPEN', 'EMPTY_DIR')
import rasterio
from rasterio.features import rasterize
from rasterio.warp import transform, transform_bounds
from rasterio.windows import from_bounds
from scipy.ndimage import distance_transform_edt, map_coordinates

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
COGS = 'https://sentinel-cogs.s3.us-west-2.amazonaws.com/'
# name: Sentinel-2 square, box (west, south, east, north), lowest height with rock in the game (fields and villages below it stay)
PLACES = {'wolchulsan': ('52/S/BD', (126.672, 34.742, 126.730, 34.790), 130)}


def scenes(square):
    out = []
    for year in (2023, 2024, 2025):
        for month in (5, 6, 8, 9, 10):
            text = subprocess.run(['curl', '-sSf', f'{COGS}?list-type=2&prefix=sentinel-s2-l2a-cogs/{square}/{year}/{month}/&delimiter=/'], capture_output=True, text=True, check=True).stdout
            out += re.findall(r'<Prefix>(sentinel[^<]*_L2A/)</Prefix>', text)
    return out


def band(scene, name, box):
    with rasterio.open(COGS + scene + name + '.tif') as s:
        w = from_bounds(*transform_bounds('EPSG:4326', s.crs, *box), s.transform).round_offsets().round_lengths()
        return s.read(1, window=w).astype('f4'), s.window_transform(w), s.crs


def bake(name):
    square, box, low = PLACES[name]
    wide = (box[0] - .01, box[1] - .01, box[2] + .01, box[3] + .01)

    def cloud(scene):
        try:
            a = band(scene, 'SCL', wide)[0]
            return float(np.isin(a, [0, 1, 3, 8, 9, 10, 11]).mean()) if a.size else 1
        except rasterio.errors.RasterioError:
            return 1
    found = scenes(square)
    with ThreadPoolExecutor(8) as pool:
        clear = sorted(zip(pool.map(cloud, found), found))[:8]
    assert clear[-1][0] < .02, 'eight scenes without clouds'
    stack = []
    for _, scene in clear:
        red, at, crs = band(scene, 'B04', wide)
        nir = band(scene, 'B08', wide)[0]
        stack.append((nir - red) / np.maximum(nir + red, 1))
    ndvi = np.median(stack, 0)

    o = json.load(open(os.path.join(ROOT, 'public/chunks/manifest.json')))['origin']
    x0, x1 = (math.floor((v - o['lon']) * o['kx'] / 10) * 10 for v in (box[0], box[2]))
    z0, z1 = (math.floor((o['lat'] - v) * o['kz'] / 10) * 10 for v in (box[3], box[1]))
    nx, nz = (x1 - x0) // 10 // 2 * 2, (z1 - z0) // 10
    X, Z = np.meshgrid(x0 + 10 * np.arange(nx), z0 + 10 * np.arange(nz))
    e, n = transform('EPSG:4326', crs, (o['lon'] + X / o['kx']).ravel(), (o['lat'] - Z / o['kz']).ravel())
    col, row = ~at * (np.array(e), np.array(n))
    v = map_coordinates(ndvi, [row - .5, col - .5], order=1, mode='nearest').reshape(nz, nx)
    s = np.clip((.70 - v) / .32, 0, 1)
    osm = json.load(open(os.path.join(ROOT, 'raw/osm/crag-paths.json')))

    def world(p):
        return (p[0] - o['lon']) * o['kx'], (o['lat'] - p[1]) * o['kz']
    lines = [{'type': 'LineString', 'coordinates': [world(p) for p in way]} for way in osm[name]]
    fine = rasterize(lines, (nz * 5, nx * 5), fill=0, default_value=1, transform=rasterio.Affine(2, 0, x0 - 5, 0, 2, z0 - 5))
    d = distance_transform_edt(fine == 0)[2::5, 2::5] * 2
    s *= np.clip(.25 + d / 16, 0, 1)
    for a, b in map(world, osm[name + '-buildings']):  # roofs are no rock
        s *= np.clip((np.hypot(X - a, Z - b) - 20) / 20, 0, 1)
    q = np.round(s * 7).astype(int)
    abc = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
    out = {'_note': 'Bare rock 0 to 7 on a 10 m grid, two cells a character, from Copernicus Sentinel-2 (modified, class only) and OpenStreetMap paths (ODbL). scripts/nature/crags.py',
           'x': x0, 'z': z0, 'nx': int(nx), 'nz': int(nz), 'low': low, 'rock': ''.join(abc[a * 8 + b] for a, b in zip(q[:, ::2].ravel(), q[:, 1::2].ravel()))}
    path = os.path.join(ROOT, f'public/data/nature/crags-{name}.json')
    with open(path, 'w') as f:
        json.dump(out, f, separators=(',', ':'))
        f.write('\n')
    print(name, x0, z0, nx, nz, f'rock {(q > 1).mean():.3f}', os.path.getsize(path), 'bytes')


for place in sys.argv[1:] or PLACES:
    bake(place)
