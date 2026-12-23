"""Gangnam Finance Center, Yeoksam station. Blender 4, local Y up, -Z to Teheran-ro.

https://www.gfckorea.co.kr/intro/intro2018.asp gives KRJDA, 45 floors, 206 m.
https://www.gfckorea.co.kr/images/main2025/main_visual.jpg shows the blue grid,
two projecting cornices, sloping upper stories, paired masts and corner pavilion.
https://www.gfckorea.co.kr/fileUp/wBbs_10/110.jpg shows the stepped granite
jambs, revolving doors and suspended canopies. See 111.jpg for the lit crown.

Facade dimensions, rear, podium terraces adapted to game DEM, and lit office
pattern are estimates. Keep the existing colliders, far shape and 208.15 m
tip above the local datum. No reference imagery is embedded.
Satellite pictures (view only) give the grey green glass, the pale steps that
cut the sloping roof in three and the terrace roofs of the south annex.
Run blender -b -t 1 --python-exit-code 1 -P scripts/blender/gen_hero_gfc_tower.py
then node scripts/compress-heroes.mjs public/models/heroes/gfc-tower.glb
"""
import random
import sys
from math import cos, sin, tau
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from station_gangnam import Tower, Wall, walls

GRANITE = 0x777A7D
TRIM = 0xABABA7
DARK = 0x2B333A


def vestibule(t, wall, x, y):
    # Three layered portal reveals per entrance. A brass revolving drum sits
    # below the steel wings. Recessed transoms mirror the brighter street.
    wall.panel(t.glass, x-5.45, x+5.45, y, 20, 0x18303B, 0x678290, .03)
    for j in range(-3, 3):
        u = x+(j+.5)*1.42
        wall.panel(t.warm, u-.66, u+.66, y+3.76, y+4.24, 0x867E71, off=.08)
        wall.panel(t.cool, u-.66, u+.66, y+6.44, y+6.68, 0x6D8695, off=.07)
    for j in range(-3, 4):
        wall.block(t.metal, x+j*1.42, .10, y, 19.8, .06, .26, 0xA8B0B2)
    for z in [y+3.6, y+6.7, 17.4]:
        wall.block(t.metal, x, 9.6, z, z+.15, .04, .23, 0x929EA0)
    for sign in [-1, 1]:
        wall.panel(t.warm, x+sign*3.4-.93, x+sign*3.4+.93, y+2.38, y+2.61, 0x708083, off=.06)
    wall.cylinder(t.glass, x, .4, 2.06, y, y+2.72, 0x29404A, 16)
    for lo, hi in [(y, y+.16), (y+2.65, y+3.42)]:
        wall.cylinder(t.metal, x, .4, 2.12, lo, hi, 0xB2A68E, 16)
    for j in range(-3, 4):
        a = j*tau/16
        u = x+2.05*sin(a)
        z = .4+2.05*cos(a)
        wall.block(t.metal, u, .083, y+.12, y+2.66, z-.06, z+.06, 0xB5AE9F)
    for i in range(3):
        wall.block(t.stone, x, 9.6+i*.85, 19.6+i*.45, 20.12+i*.45,
                   .03+i*.44, .54+i*.44, (0x444B54, 0x5D636A, GRANITE)[i])
    h = y+4.53
    for j in range(7):
        wall.block(t.metal, x+1.72*(j-3), .27, h, h+.36, .15, 5.53, 0x757C7C)
    wall.block(t.metal, x, 11., h+.31, h+.47, .18, 5.44, 0x9CA6A3)
    for j in [-1, 1]:
        wall.block(t.warm, x+j*3., 3., h+.19, h+.32, 4.56, 4.78, 0xC2C3B9)
        for d in [3.2, 4.2, 5.26]:
            t.metal.rod(wall.at(x+j*6.16, h+5.3, 1.9),
                        wall.at(x+j*5.18, h+.3, d), .057, TRIM)
    # Three tilted panels carried by the rear edge of the canopy.
    for j in [-1, 0, 1]:
        a, b = x+3.55*j-1.74, x+3.55*j+1.74
        p = [wall.at(a, h+.4, .25), wall.at(b, h+.4, .25),
             wall.at(b, h+2.42, 2.55), wall.at(a, h+2.42, 2.55)]
        t.glass.face(p, 0x617E86, 0xA3B3B6)
        t.metal.face(p[::-1], 0x84979D)
        t.metal.rod(p[2], p[3], .073, TRIM)


def portal(t, wall, floor, bays):
    span = 13.4
    half = span*bays/2
    for i in range(bays+1):
        x = i*span-half
        for j in range(4):
            w = 3.88-.88*j
            d = .51+.47*j
            wall.block(t.stone, x, w, floor, 19.65+j*.43, 0, d, (0x4D535B, 0x62666B, GRANITE, 0x818288)[j])
            for k in range(4):
                h = floor+.55+.58*k
                wall.panel(t.stone, x-w/2, x+w/2, h, h+.08, 0x34373B, off=d+.03)
        if i < bays:
            vestibule(t, wall, x+span/2, floor)
    wall.block(t.stone, 0, 2*half+3.9, 20.91, 23.8, 0, 1.93, GRANITE)
    wall.block(t.metal, 0, 2*half+3.93, 23.79, 23.99, 0, 2.05, TRIM)
    wall.block(t.stone, 0, 2*half+3.95, -3.5, floor, -.1, 2.03, 0x52565B)


def pavilion(t, x, z, floor):
    # Faceted corner lifts with a hipped skylight. The lower portions
    # sink into their podium, avoiding separate floating foundations.
    def ring(r, y):
        return [(x+r*sin(tau*i/8), y, z+r*cos(tau*i/8)) for i in range(8)]
    bottom, top, roof = ring(5.1, floor-.1), ring(5.1, 18.8), ring(2.1, 23.5)
    for i in range(8):
        j = i-1
        t.glass.face([bottom[j], bottom[i], top[i], top[j]], 0x1B303B, 0x618390)
        t.glass.face([top[j], top[i], roof[i], roof[j]], 0x354C5E, 0x839FAA)
        t.metal.rod(top[i], roof[i], .10, TRIM)
        t.metal.rod(bottom[i], top[i], .15, TRIM)
        for y in [5.8, 9., 12.2, 15.4, 18.6]:
            if y < floor:
                continue
            a, b = ring(5.25, y), ring(5.25, y+.27)
            t.metal.face([a[j], a[i], b[i], b[j]], GRANITE, TRIM)
    t.metal.face(roof, TRIM)


def podium(t):
    t.stone.box(0, -7, 65.4, 40.7, -3.5, 24., 0x51585E)
    t.stone.box(0, -7, 68.2, 44.6, 23.97, 24.68, TRIM)
    # The ground rises by ~6 m across the Teheran-ro face in this DEM.
    # Set different thresholds on the east, north, and west terraces.
    front = Wall(0, -27.45, 'N', 66)
    portal(t, front, 5.04, 3)
    for i in range(11):
        front.block(t.stone, 0, 44.1, -3.47, 4.91-i*.28, 2.+.31*i, 2.34+.31*i,
                    GRANITE if i % 2 else 0x898C8C)
    for sign, side, floor in [(1, 'E', 7.54), (-1, 'W', 1.72)]:
        edge = Wall(sign*32.8, -7, side, 43.)
        portal(t, edge, floor, 2)
        edge.block(t.stone, 0, 31., -3.5, floor-.04, 1.97, 6.03, GRANITE)
        for z in [-26.6, 12.8]:
            pavilion(t, sign*33.25, z, floor)
            t.stone.box(sign*33.25, z, 10.4, 10.4, -3.5, floor, 0x42494C)
        front.block(t.stone, sign*25.4, 6.72, -3.4, 23.98, -.06, 1.1, GRANITE)
        for j in range(7):
            h = floor+j*2.11
            front.panel(t.metal, sign*25.4-3.28, sign*25.4+3.28, h, h+.1, 0x454950, off=1.14)
    annex(t)
    for w in walls(0, 24.5, 30.8, 20.25):
        if w.side == 'N':
            continue
        n = 6 if w.side == 'S' else 4
        for j in range(n):
            x = (j+.5-n*.5)*w.width/n
            w.panel(t.glass, x-2.12, x+2.12, 6.4, 20.74, 0x223540, 0x4D6D7A, .06)
        for h in [10., 13.6, 17.2, 20.8]:
            w.block(t.metal, 0, w.width, h, h+.24, -.04, .19, TRIM)


def annex(t):
    """South annex: walls to a parapet at 23.8 m with sunk roof terraces inside it."""
    x0, x1, z0, z1, roof, top = -15.4, 15.4, 14.375, 34.625, 22.6, 23.8
    for w in walls(0, 24.5, 30.8, 20.25):
        if w.side == 'N':
            continue
        h = w.width/2
        w.panel(t.stone, -h, h, -3.5, top, 0x6E7174, 0x8A8C8B)
        p = w.at
        t.stone.face([p(-h, top), p(h, top), p(h-.6, top, -.6), p(-h+.6, top, -.6)], TRIM)
        t.stone.face([p(h-.6, roof, -.6), p(-h+.6, roof, -.6), p(-h+.6, top, -.6), p(h-.6, top, -.6)], 0x74777A)
        for y in [-1.4, .2, 1.8, 3.4, 5.0]:
            w.panel(t.stone, -h, h, y, y+.09, 0x3C4044, off=.03)
        n = 6 if w.side == 'S' else 4
        for j in range(n+1):
            u = (j-n/2)*w.width/n
            w.panel(t.stone, max(-h, u-.42), min(h, u+.42), 5.6, 21.2, 0x95968F, off=.13)

    def floor(a, b, c, d, y, colour):
        t.stone.face([(b, y, c), (a, y, c), (a, y, d), (b, y, d)], colour)
    floor(x0, x1, z0, z1, roof, 0x8B8273)
    # planted strips, timber deck and the long skylight between them
    floor(-14, -8.6, 16, 23.6, roof+.06, 0x55694C)
    floor(8, 14.2, 25.5, 33.4, roof+.06, 0x55694C)
    floor(-14, -2, 27, 33.4, roof+.06, 0x9C8468)
    t.glass.box(0, 21., 12., 7., roof, roof+.75, 0x3E5658)
    for i in range(6):
        t.metal.box(-5+i*2, 21., .14, 7.1, roof+.7, roof+.84, TRIM)
    t.metal.box(11., 18.6, 5., 3.4, roof, 23.6, 0x7B8081)


def back(t):
    """Granite joints and windows on the podium wall beside the annex."""
    w = Wall(0, 13.35, 'S', 65.4)
    for a, b in [(-26.4, -16.4), (16.4, 26.4)]:
        for y in [8.4, 12.6, 16.8, 21.]:
            w.panel(t.stone, a, b, y, y+.12, 0x34393D, off=.03)
        for y in [9.2, 13.4, 17.6]:
            for i in range(3):
                u = a+.5+i*3.15
                w.panel(t.glass, u, u+2.7, y, y+2.6, 0x223238, 0x4F686C, .05)


def crown(t):
    def ring(y, w, d):
        return [(w, y, -7-d), (-w, y, -7-d), (-w, y, -7+d), (w, y, -7+d)]

    def strip(mat, a, b, low, high):
        for j in range(4):
            mat.face([a[j-1], a[j], b[j], b[j-1]], low, high)

    t.stone.box(0, -7., 58., 37., 164.7, 172.5, DARK)
    for y, w, d in [(165., 31.2, 20.1), (169.8, 29.9, 19.5)]:
        a, b = ring(y, w, d), ring(y+2.64, w+1.19, d+1.19)
        strip(t.warm, a, b, 0x65808F, 0xACBCC7)
        strip(t.metal, b, ring(y+2.99, w+1.19, d+1.19), 0x344550, TRIM)
        t.metal.face(ring(y+2.99, w+1.19, d+1.19), 0x737777)
        for j in range(4):
            for k in range(1, 16):
                blend = lambda pts: [v+(u-v)*k/16 for u, v in zip(pts[j], pts[j-1])]
                t.metal.rod(blend(a), blend(b), .058, 0x697477)

    def slope(y):
        u = (y-172.4)/25.6
        return ring(y, 31.-9.*u, 20.6-9.*u)

    for i in range(8):
        y = 172.4+i*3.2
        p, q = slope(y), slope(y+2.62)
        strip(t.glass, p, q, 0x1D303F, 0x395469 if i < 6 else 0x243947)
        strip(t.metal, q, slope(y+3.2), 0x51616D, 0x8997A3)
        for j in range(4):
            count = 7 if j % 2 == 0 else 11
            for k in range(count):
                # Discontinuous short luminaires observed on the sloping roof.
                if (i+k) % 2 or i == 0:
                    continue
                def point(y, a):
                    band = slope(y)
                    x, h, z = [v+(u-v)*(k+a)/count for u, v in zip(band[j], band[j-1])]
                    return (x*1.005, h, (z+7)*1.005-7)
                t.cool.face([point(y+2.63, .16), point(y+2.63, .84),
                             point(y+2.94, .84), point(y+2.94, .16)], 0xA0BBCE)
    # Pale steps cut the roof in three, seen clearly from above.
    for y in [182.0, 191.6]:
        d = 9.*(y-172.4)/25.6
        a, b = [ring(h, 31.7-d, 21.3-d) for h in (y, y+.75)]
        strip(t.metal, a, b, 0xC9C8C0, 0xD6D5CC)
        t.metal.face(b, 0xD6D5CC)
    for i in range(4):
        t.metal.rod(slope(172.4)[i], slope(198.)[i], .18, TRIM)
    t.metal.box(0, -7, 44., 23.2, 198., 201.1, 0x252B32)
    for y, w in [(198., 45.), (200.8, 46.)]:
        t.warm.box(0, -7, w, 24., y, y+.62, 0x989C9E)
    for x in [-20., 20.]:
        for u in [x-.72, x+.72]:
            t.metal.box(u, -7, .18, .18, 201.32, 206.1, TRIM)
        for i in range(4):
            y = 201.4+i*1.13
            dx = .72*(-1)**i
            t.metal.rod((x-dx, y, -7), (x+dx, y+1.13, -7), .13, 0xAF433C)
        t.metal.box(x, -7, .16, .16, 201.4, 207.75, TRIM)
        t.warm.box(x, -7, .4, .4, 207.75, 208.15, 0xB64338)


if __name__ == '__main__':
    model = Tower()
    podium(model)
    # The runtime excludes lit meshes from sun shadow maps. The inner
    # core prevents their openings from punching holes in the shadow.
    model.stone.box(0, -7, 66., 43., 24.6, 165., DARK)
    rng = random.Random(152)
    for wall in walls(0, -7, 66.8, 43.8):
        model.office(wall, rng, 24.68, 165., 35, grid=7 if wall.dz else 4)
    model.metal.box(0, -7, 67.45, 44.43, 164.84, 165.08, GRANITE)
    crown(model)
    back(model)
    # The shared palette is a saturated blue. The real glass is a grey green.
    for batch in (model.glass, model.cool, model.warm):
        batch.colours = [(c[0]*.8+c[1]*.22, c[1]*.84, c[2]*.6+c[0]*.05, 1.) if c[2] > c[0]*1.25 else c for c in batch.colours]
    model.export('gfc-tower')
