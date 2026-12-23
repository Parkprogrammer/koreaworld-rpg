"""Daegeumgul: monorail station in the side ravine, forest track and the built tunnel portal.

python3 scripts/blender/gen_hero_cave_samcheok_daegeumgul.py
Local +X is east and +Z south. Track heights follow samples of the game's terrain.
"""
from math import cos, pi, sin
from pathlib import Path
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_cave_samcheok_hwanseongul import cave_mouth, crag, station, track, train
from gen_hero_donghae_mukho_lighthouse import STEEL, Kit, noise


def stream(k):
    """Boulder stream that leaves the ravine beside the track."""
    for i in range(44):
        z = 26 + i * 3.1
        x = -50 + 4 * noise(i * .3, 2) + (i % 3) * 1.7
        g = -7 + max(0, z - 45) * .055 + max(0, z - 110) * .09
        r = .7 + .5 * abs(noise(i * 1.3))
        k.push(x, g, z)
        k.rock('8f8c82', 0, 0, [(-1.5, r * 1.2), (0, r * 1.1), (r * .5, r * .9), (r * .85, r * .4)], 7, seed=i, rough=.3, dark=.6)
        k.pop()


def build():
    k = Kit('cave-samcheok-daegeumgul', 33)
    k.push(0, 0, -2, -.16)
    station(k, 28, 15, 1.4, wall='c9c2b4', accent='5f6e74', roof_color='3f5560', height=5.2, skirt=9)
    k.pop()
    k.steps('a09a8e', (6, .2, -14.5), (6, 1.4, -10.2), 5, 7, skirt=4)
    pts = [(4, 2.4, -2), (-6, 2.6, 7), (-22, 2.4, 22), (-36, 2.8, 42), (-42, 4.2, 70), (-42, 8, 110), (-39, 14, 148), (-31, 23, 176), (-25.5, 30.5, 192)]
    line = track(k, pts, side=-1)
    train(k, line, 6, '4b7fa0', 3, band='e4e9ea')
    stream(k)
    # Concrete tunnel ring set in the rock at the head of the ravine.
    k.push(-23.4, 28.9, 197, pi + .36)
    cave_mouth(k, 5.4, 4.8, 13, natural=False, seed=12, spread=1.7)
    ring = [(2.95 * cos(pi * i / 14), 5.05 * sin(pi * i / 14) ** .6 if 0 < i < 14 else -.6) for i in range(15)]
    for a, b in zip(ring, ring[1:]):
        k.beam('b9b5aa', (*a, .35), (*b, .35), 1.5, .6)
    for i in range(1, 14, 2):
        x, y = ring[i]
        k.box('ffe2ae', x * .88, y * .88 - .05, .9, .16, .1, .1, glow=True)
    k.box('8d877a', 0, -7, 2.2, 7.5, 6.9, 5)
    for s in (-1, 1):
        k.rail(STEEL, [(s * 3.4, -.1, 4.5), (s * 3.4, -.1, .8)], 1.1, 1.3)
    k.pop()
    crag(k, [(-33, 25, 200, 8, 4), (-13, 29, 199, 9, 4.5), (-24, 38, 206, 7, 5.5), (-38, 20, 192, 5, 3), (-7, 27, 192, 5, 3)], 70)
    for i, (x, z, y) in enumerate(((-16, 30, -4), (-56, 58, -3), (-28, 92, 6), (-52, 130, 5), (17, 14, 2))):
        k.pine(x, y, z, 8 + i % 3, i, .06)
    return k


if __name__ == '__main__':
    kit = build()
    print(kit.tris())
    kit.export()
