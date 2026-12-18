"""Sentinel-2 roof colour evidence for six northern cities. Run after terrain.py."""
import sqlite3
from pathlib import Path
import numpy as np
import rasterio as rio
from sources import LAT, LON, KX, KZ, MACRO
from terrain import warp

# Select local scenes so a very long shadow or a cloudy distant city in the
# same swath cannot win. A high-resolution building outline remains mandatory.
SCENES = {
    '개성시': 'S2C_52SBH_20260916_0_L2A',
    '원산시': 'S2B_52SCJ_20260501_0_L2A',
    '함흥시': 'S2B_52TCK_20250814_0_L2A',
    '청진시': 'S2C_52TEM_20260602_0_L2A',
    '신의주시': 'S2B_51TXE_20260904_0_L2A',
    '라선시': 'S2A_52TFM_20260912_0_L2A',
}


def classes(rgb, scl):
    r, g, b = rgb.astype('i2')
    light = (r+g+b)/3
    # SCL 5 is non-vegetated land. Reject water, snow, cloud, shadows, dark
    # pixels and mixed foliage along garden walls.
    keep = (scl == 5) & (light >= 64) & (g <= np.maximum(r, b)*1.2)
    out = np.select([b > r*1.35, b > r*1.14, (g > r*1.10) & (g > b*1.09),
                     r > g*1.32, r > b*1.31, light > 187, light > 141, light > 100],
                    [11, 9, 2, 6, 7, 14, 4, 3], default=5)
    return np.where(keep, out, 0).astype('u1')


def main():
    db = sqlite3.connect('north.sqlite')
    radius = 11000
    for name, scene in SCENES.items():
        lat, lon = db.execute("""SELECT lat,lon FROM features WHERE kind='point' AND
            json_extract(tags,'$.place')='city' AND json_extract(tags,'$.name')=?""", (name,)).fetchone()
        cx, cz = (lon-LON)*KX, (LAT-lat)*KZ
        xy = np.arange(0, MACRO+1, 10)
        cells = 0
        with rio.open(f's2/{scene}-TCI.tif') as src, rio.open(f's2/{scene}-SCL.tif') as quality:
            for gx in range(int((cx-radius)//MACRO),int((cx+radius)//MACRO)+1):
                for gz in range(int((cz-radius)//MACRO),int((cz+radius)//MACRO)+1):
                    x, z = gx*MACRO, gz*MACRO
                    if not Path(f'tiles/t_{gx}_{gz}.bin').exists():
                        continue
                    rgb = warp([src],x,z,10,'u1',pad=0,count=3)
                    scl = warp([quality],x,z,10,'u1',pad=0)
                    out = classes(rgb, scl)
                    out[(x+xy-cx)**2+(z+xy[:,None]-cz)**2 > radius**2] = 0
                    np.save(f'roofs/regional_{gx}_{gz}.npy',out)
                    cells += np.count_nonzero(out)
        if cells < 1000:
            raise ValueError(f'No usable scene for {name}: {scene}')
        print(name, scene, cells, flush=True)
    db.close()


if __name__ == '__main__':
    main()
