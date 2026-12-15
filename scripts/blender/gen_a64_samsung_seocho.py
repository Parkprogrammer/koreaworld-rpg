"""Samsung Seocho complex at Gangnam station, local Y up, -Z to Seocho-daero.

https://www.kpf.com/project/samsung-seocho (architect, especially view P1L)
shows the contrasting vertical and horizontal mullions joining across deeply
recessed slots, flat projecting roof, low glazed showroom and planted terrace.
https://commons.wikimedia.org/wiki/File:Samsung_headquarters.jpg shows their
proportions from the intersection. No source imagery or logos are embedded.

Retains the three local footprints, clear street and existing roof elevations.
Reveal sizes, bays, hidden faces, lighting and garden are photo-based estimates.
Run blender -b -t 1 --python-exit-code 1 -P scripts/blender/gen_a64_samsung_seocho.py
then node scripts/compress-heroes.mjs public/models/heroes/samsung-seocho.glb
"""
import random
import sys
from math import cos, sin, tau
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from station_gangnam import Tower, Wall, walls

ALLOY = 0xADBDC3
CHARCOAL = 0x223039
SLATE = 0x525F69


def office(t, rng, x, z, w, d, lo, hi, floors, vertical=False, omit=''):
    # Solid shadow caster behind the day/night panes. Unseen faces joining
    # the interlocked pieces are culled at generation time.
    t.stone.box(x, z, w-.56, d-.56, lo, hi, CHARCOAL)
    for wall in walls(x, z, w, d):
        if wall.side not in omit:
            t.office(wall, rng, lo, hi, floors, vertical=vertical)
    t.metal.box(x, z, w+.19, d+.19, hi-.16, hi+.12, ALLOY)
    t.metal.box(x, z, w+.16, d+.16, lo-.06, lo+.18, SLATE)


def reveal(t, x, z, w, d, lo, hi):
    t.glass.box(x, z, w, d, lo-.1, hi+.1, 0x101D26)
    for i in range(1, 6):
        y = lo+(hi-lo)*i/6
        t.metal.box(x, z, w+.35, d+.35, y, y+.16, 0x35424A)


def hall(t, x, z, width, depth, y, top, entry, skirt):
    t.stone.box(x, z, width+.8, depth+.8, skirt, y, 0x535C62)
    t.stone.box(x, z, width+.9, depth+.9, y-.44, y+.09, 0x929798)
    t.glass.box(x, z, width-.12, depth-.12, y, top, 0x203341)
    t.metal.box(x, z, width+2.84, depth+2.84, top-.19, top+.02, 0x727F87)
    for wall in walls(x, z, width, depth):
        length = wall.width
        n = 2*round(length/4.)
        step = length/n
        for j in range(n):
            a = j*step-length/2
            wall.panel(t.glass, a, a+step, y+.09, top,
                       0x16323F if j % 5 else 0x244250, 0x7396A2)
            wall.fin(t.metal, a, .0425, y, top, .15, 0x8B9CA3)
        for dy in (3.5, 6.8, 9.9):
            if y+dy < top-.4:
                wall.block(t.metal, 0, length, y+dy, y+dy+.17, -.04, .22, ALLOY)
        for j in range(-n//2+2, n//2, 4):
            u = step*j
            wall.cylinder(t.metal, u, .79, .53, y+.51, top, ALLOY, 10, caps=False)
            wall.cylinder(t.stone, u, .79, .53, y, y+.51, SLATE, 10, caps=False)
        if wall.side != entry:
            for j in range(1, n, 4):
                u = j*step-length/2
                wall.panel(t.cool, u-step*.8, u+step*.8, y+2.95, y+3.35, 0x6F898B, off=.025)
            continue
        # Flush, glazed entry pairs, kickplates, pulls and transom lights.
        for j in range(-4, 4):
            u = (j+.5)*step
            wall.panel(t.glass, u-.49*step, u+.49*step, y+.13, y+2.97, 0x274049, 0x577680, .13)
            wall.block(t.metal, u, step, y+.1, y+.28, .09, .21, ALLOY)
            wall.block(t.metal, u+step*.37*(-1)**j, .062, y+.77, y+1.7, .15, .32, 0xCED7D1)
            wall.panel(t.warm, u-.475*step, u+.475*step, y+3., y+3.48, 0x8FA4A2, off=.08)
        wall.block(t.metal, 0, 9*step, y+4.12, y+4.39, .03, 3.84, 0x889DA3)
        wall.block(t.glass, 0, 9*step, y+4.39, y+4.55, .04, 3.78, 0x4E747D)
        for j in range(-4, 5):
            wall.block(t.metal, j*step, .118, y+4.02, y+4.16, .08, 3.86, 0xBED0CE)
            wall.block(t.warm, j*step, .51, y+4., y+4.11, 3.29, 3.51, ALLOY)
            if j % 2 == 0:
                t.metal.rod(wall.at(j*step, y+4.55, 3.66), wall.at(j*step, y+6.9, .12), .048, ALLOY)
        # The upper sill catches a restrained wash of light after dark.
        wall.panel(t.cool, -length/2, length/2, top-.59, top-.26, 0x8FA7B2, off=.04)


def planted_terrace(t):
    # Hedges and planters only on the podium, leaving public circulation
    # and ground vegetation to the street system.
    rng = random.Random(74)
    t.stone.box(46., -30.5, 50.9, 32.2, 21.55, 21.88, 0x899591)
    for wall in walls(46., -30.5, 50.55, 31.8):
        wall.block(t.metal, 0, wall.width, 21.85, 22.58, -.13, .13, 0x899AA3)
        wall.block(t.metal, 0, wall.width, 22.53, 22.66, -.2, .2, ALLOY)
    for x in [34., 56.]:
        t.stone.box(x, -30., 15., 18., 21.8, 22.38, 0x766250)
        t.stone.box(x, -30., 14.35, 17.36, 22.37, 22.71, 0x38583C)
        for k in range(6):
            u = x+(-3.9 if k % 2 else 3.9)+rng.uniform(-1, 1)
            z = -35.+k//2*5.2+rng.uniform(-.9, .9)
            y = rng.uniform(25.4, 27.8)
            radius = rng.uniform(2.3, 3.45)
            t.stone.box(u, z, .29, .29, 22.6, y, 0x574638)
            def leaves(h, size):
                return [(u+size*sin(tau*i/8), h+rng.uniform(-.47, .47),
                         z+size*cos(tau*i/8)) for i in range(8)]
            mid = leaves(y, radius)
            top = leaves(y+radius*.62, radius*.69)
            for i in range(8):
                t.stone.face([(u, y-radius*.68, z), mid[i], mid[i-1]], 0x2E5037)
                t.stone.face([mid[i-1], mid[i], top[i], top[i-1]], 0x36593A, 0x597440)
                t.stone.face([top[i-1], top[i], (u, y+radius*.89, z)], 0x68894A)


def showroom(t):
    hall(t, 46., -28.9, 49.6, 28.5, 3.59, 11.24, 'N', -4.2)
    for j in range(15):
        t.stone.box(46., -43.74-.313*j, 50.48, .33, -4.17, 3.46-j*.235,
                    0x8E9496 if j % 2 else 0x9FA4A2)
    t.glass.box(46., -30.48, 50.2, 31.45, 11.21, 21.63, 0x284350)
    for wall in walls(46., -30.48, 50.43, 31.68):
        if wall.side == 'S':
            continue
        # Slats break up the long, low exhibition volume at street level.
        for j in range(12):
            y = 11.35+j*.85
            wall.block(t.metal, 0, wall.width, y, y+.26, -.24, .52, ALLOY)
            if j in [2, 7]:
                for u in (-.29, 0, .29):
                    wall.panel(t.warm, (u-.082)*wall.width, (u+.082)*wall.width,
                               y+.44, y+.69, 0x546C76)
        for j in range(1, round(wall.width/2.62)):
            wall.block(t.metal, j*2.62-wall.width/2, .072, 11.35, 21.54, -.16, .05, 0x6D828C)
    planted_terrace(t)


def complex_model(t):
    rng = random.Random(2008)
    # C, east of the through street. Narrow continuous western blade
    # engages a wide projecting horizontal stack above a dark sky lobby.
    hall(t, 49.5, 23.5, 44., 73.2, 4.16, 15.3, 'W', -4.2)
    office(t, rng, 49.5, 23.5, 45.8, 75.7, 15.3, 66.3, 11, True)
    reveal(t, 58.2, 23., 22., 68.4, 66.32, 72.95)
    reveal(t, 44.5, 23.5, 6.4, 66., 66.3, 177.6)
    office(t, rng, 35., 23.3, 16.6, 71.2, 66.4, 178.4, 24, True, 'E')
    office(t, rng, 59.0, 23.6, 26.8, 76.9, 72.9, 205.45, 29)
    t.metal.box(59., 23.6, 24.6, 73.2, 205.4, 208.13, CHARCOAL)
    t.metal.box(59., 23.6, 30., 81.6, 208.12, 209.35, 0x8396A0)
    for x in [45., 73.]:
        t.warm.box(x, 23.6, .28, 80., 207.97, 208.14, ALLOY)
    showroom(t)

    # B has a reverse joint. Pale vertical glazing wraps the western
    # corner with a setback revealing a dark band halfway up the north end.
    hall(t, -47.2, -38.5, 36.6, 56., 1.21, 15.72, 'E', -7.8)
    office(t, rng, -47.2, -38.5, 38.2, 58., 15.72, 76.4, 14)
    reveal(t, -56.8, -38., 15.6, 51., 76.4, 82.5)
    reveal(t, -47.8, -38.5, 6., 49., 76.4, 143.)
    office(t, rng, -37.2, -38.5, 18.8, 55.4, 76.5, 144.7, 16, omit='W')
    office(t, rng, -57.9, -38.7, 17.8, 60.1, 82.4, 153.73, 16, True)
    t.metal.box(-37., -38., 14., 42., 144.8, 147.52, SLATE)

    # A is the shorter east-west volume on the south side of the court.
    hall(t, -39.2, 58.6, 48.7, 26., 2.33, 13.72, 'N', -4.5)
    office(t, rng, -39.2, 58.6, 50.6, 28.7, 13.72, 45.1, 7, True)
    reveal(t, -39.4, 58.7, 44.4, 23.2, 45.1, 51.3)
    office(t, rng, -39.3, 58.6, 50.9, 28.9, 51.2, 149.77, 23)
    t.metal.box(-39., 62., 44., 19.6, 149.87, 154.85, SLATE)


if __name__ == '__main__':
    model = Tower()
    complex_model(model)
    model.export('samsung-seocho')
