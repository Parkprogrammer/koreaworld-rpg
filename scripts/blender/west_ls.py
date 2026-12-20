"""LS용산타워, 서울 한강대로 92. Near overlay on c_-2_8, building 94.

From repository root with Blender 4.3, Pillow and Noto Sans CJK Bold (OFL).
blender -b -t 1 --factory-startup --python-exit-code 1 -P scripts/blender/west_ls.py -- raw.glb
node_modules/.bin/gltfpack -i raw.glb -o ls-yongsan-tower.glb -km -vpi -vp 16 -vt 13 -vn 8

Visual references, checked 2026-12-16, no source imagery or logos in this asset.
https://commons.wikimedia.org/wiki/File:용산_국제_빌딩_-_panoramio.jpg
  2010-01-03 oblique street view. White panels in threes, single ribbon of dark
  glass, deep horizontal louvres mid-height, notched wings, tall glazed lobby.
https://www.mt.co.kr/industry/2010/06/04/2010060412188143505
  2010-06-11 renovation article. Three opposite elevations and crown close-up,
  28 above-ground levels, stepped terraces and a folded, sloping central cap.
https://davidchipperfield.com/projects/amorepacific-headquarters
  Street perspective next to the completed 2017 building, photo date unspecified.
  Only part of the ribbon facade is visible between the two newer neighbours.
https://commons.wikimedia.org/wiki/File:Seoul-metro-429-Sinyongsan-station-entrance-2-20191022-153402.jpg
  2019-10-22 approach. The white vertical fins at the exit belong to the neighbour.
https://www.lsholdings.com/ko/  Address, read 2026-12-16.

The game supplies the complete 121.7 m extrusion, including collision, shops
on the two short roadside edges and rooftop lettering. Keep its OSM / V-World
footprint and the 0.55 m model lift intact. The real upper floors retreat
inside this extrusion. Approximate that depth with diminishing bright bands,
dark return walls and folded centre panels. Floor pitch, exact steps, portal
positions, canopy, materials, side and rear details, reflections and illuminated
rooms are estimates. All signage is neutral typesetting of the street address.
"""
import math
from pathlib import Path
import random
import sys
import tempfile

import bpy
from PIL import Image, ImageDraw, ImageFont

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path.cwd() / 'scripts' / 'blender'))
from station_coex import Layer, SIZE, UV

# Ring in metres east and south from the landmark. Game Z points south.
PLAN = [
    (-28.38164, -30.71452), (-32.88164, -24.51452),
    (-28.18164, 11.48548), (-39.78164, 27.48548),
    (-33.88164, 31.78548), (38.61836, 21.58548),
    (36.31836, 3.08548), (48.21836, -12.51452),
    (42.51836, -17.01452), (-2.58164, -10.71452),
]
BAYS = [3, 12, 7, 3, 24, 6, 7, 3, 15, 11]
PODIUM = 12.65
PITCH = 4.18
GLAZING = .174
PANEL = .338
TOP = 119.25
white = Layer('Yongsan_aluminium', .54, .14)
glass = Layer('Yongsan_offices', .29, .18, 1)


def atlas():
    """One indexed PNG, different UVs for the diffuse and emission maps."""
    im = Image.new('RGB', (SIZE, SIZE), '#121d28')
    d = ImageDraw.Draw(im)
    rng = random.Random(1984)

    def fill(x, y, w, h, color):
        d.rectangle((x, y, x + w - 1, y + h - 1), fill=color)

    def tile(key, x, y, w, h):
        UV[key] = x, y, w, h

    # 16 columns, 12 storeys. Upper-floor blinds and reflected transoms
    # break up the view in daylight. Room occupancy follows separate runs.
    for x, key in [(0, 'sky'), (512, 'rooms')]:
        tile(key, x, 0, 512, 480)
    panes = ['#27394b', '#283e54', '#22374c', '#334960', '#253c50', '#3b5368']
    darks = ['#152333', '#1b2d3f', '#132435']
    lit = ['#ffd79e', '#bfd3e0', '#e6c18d', '#a3bfce', '#ceb08c']
    for row in range(12):
        tint = None
        for bay in range(16):
            x, y = bay * 32, row * 40
            if not bay or rng.random() < .5:
                tint = rng.choice(lit) if rng.random() < .33 else None
            # Shadowed setback cladding is visible behind the stepped edges.
            fill(x, y, 32, 40, '#8193a0')
            fill(x, y + 14, 32, 24, '#738698')
            for k in (15, 23, 31):
                fill(x, y + k, 31, 1, '#657888')
            fill(x, y, 1, 40, '#60737e')
            fill(x, y, 32, 14, '#192432')
            fill(x + 1, y + 1, 30, 12, rng.choice(panes))
            fill(x + 1, y + 10, 30, 3, rng.choice(darks))
            fill(x, y, 1, 14, '#b2bdc2')
            fill(x + 1, y, 1, 14, '#435568')
            fill(x + 30, y + 2, 1, 11, '#536778')
            ref = (bay * 5 + 3 * (row // 5)) % 14
            if ref in (0, 1, 3, 4):
                fill(x + 3, y + 1, 6, 11, '#384f61')
                fill(x + 9, y + 1, 1, 11, '#465b6e')
            shade = rng.choice((0, 0, 0, 0, 2, 3, 5, 9))
            if shade:
                fill(x + 2, y + 1, 28, shade, '#516679')
                fill(x + 2, y + shade, 28, 1, '#687b8a')
            x += 512
            fill(x, y, 32, 40, '#010309')
            if tint:
                fill(x + 2, y + 1, 28, 12, tint)
                fill(x + 2, y + 9, 28, 4, '#624e3e' if tint in lit[::2] else '#425363')
                fill(x + 4, y + 2, 19, 1, '#fffcdf')
                fill(x + 26, y + 1, 1, 12, '#544e4c')
                if shade:
                    fill(x + 2, y + 1, 28, shade, '#827565')
                if rng.random() < .58:
                    fill(x + rng.randint(4, 17), y + 8, 7, 5, '#252a2e')

    # Aluminium spandrels in three courses per floor, a full-height louvre
    # belt and the taller flat panels flanking the ground-level glazing.
    for key, y, h, n in [('sheet', 486, 40, 3), ('vent', 532, 52, 1),
                         ('ashlar', 590, 120, 6)]:
        tile(key, 0, y, 768, h)
        for i in range(24):
            x = i * 32
            for j in range(n):
                t = y + round(j * h / n)
                b = y + round((j + 1) * h / n)
                fill(x, t, 32, b - t, ('#d9dadd', '#d6d8d9', '#e2e2df')[(i * 3 + j * 2 + i // 5) % 3])
                fill(x, t, 32, 1, '#c1c5c8')
                fill(x, t + 1, 32, 1, '#e7e8e6')
                fill(x, t, 1, b - t, '#b9bdc1')
            if key == 'vent':
                fill(x, y, 32, h, '#525f69')
                for j in range(1, h - 1, 3):
                    fill(x + 1, y + j, 31, 1, '#a1a9aa')
                    fill(x + 1, y + j + 1, 31, 1, '#87929a')
                fill(x, y, 1, h, '#d1d5d4')
            fill(x, y + h - 2, 32, 1, '#e6e8e6')
            fill(x, y + h - 1, 32, 1, '#a8b0b6')
    for i, (key, color) in enumerate({
            'ivory': '#e4e4e1', 'satin': '#c4cbd1', 'shade': '#798891',
            'slate': '#394653', 'iron': '#242e38', 'edge': '#687883',
            'deep': '#13222d', 'gold': '#ae895f', 'light': '#ffddac',
            'strut': '#9aabb3', 'reveal': '#384959', 'pane': '#89aab3',
        }.items()):
        x, y = 768 + i % 4 * 64, 486 + i // 4 * 72
        fill(x, y, 64, 72, color)
        tile(key, x + 32, y + 36, 0, 0)

    # Lobby lights, tree silhouettes, reflections of the opposite buildings,
    # floating transoms and paired doors. No photo textures.
    tile('atrium', 0, 720, 512, 176)
    tile('atrium-lit', 512, 720, 512, 176)
    for col in range(8):
        x, y = col * 64, 720
        fill(x, y, 64, 176, '#152537')
        fill(x + 512, y, 64, 176, '#0c1825')
        for dx, tone, lower, far in [(0, '#324e5f', '#203749', '#122333'),
                                     (512, '#d5b48a', '#9c8063', '#382e2a')]:
            k = x + dx
            fill(k + 2, y + 2, 60, 170, tone)
            fill(k + 2, y + 38, 60, 126, lower)
            fill(k + 2, y + 122, 60, 42, '#816b56' if dx else '#182f40')
            fill(k + 2, y + 147, 60, 25, far)
            fill(k + 2, y + 138, 60, 3, far)
            if col % 4 == 2:
                fill(k + 2, y + 20, 11, 130, '#76624d' if dx else far)
            if col % 3:
                for j in (8, 26):
                    fill(k + 9, y + j, 41, 2, '#fff3ce' if dx else '#59717b')
            else:
                for t in (10, 44):
                    fill(k + t, y + 15, 8, 3, '#fff3ce' if dx else '#59717b')
            if col in (0, 5):
                fill(k + 16, y + 121, 24, 21, far)
                fill(k + 26, y + 91, 3, 35, far)
                for j in range(16):
                    a, b = k + rng.randint(8, 50), y + rng.randint(76, 118)
                    d.line((k + 27, y + 118, a, b), fill=far, width=2)
                    d.ellipse((a - 5, b - 3, a + 5, b + 4), fill=far)
            if col in (2, 3):
                fill(k + 3, y + 119, 58, 21, '#564739' if dx else '#19303e')
                fill(k + 3, y + 119, 58, 2, '#92806b' if dx else '#35495c')
            if not dx:
                fill(k + 2, y + 3, 5, 162, '#3a5568')
                fill(k + 38, y + 3, 1, 162, '#5e7282')
                fill(k, y, 2, 176, '#a6b3bd')
                fill(k, y + 162, 64, 2, '#6b8493')
            for j in (54, 132):
                fill(k + 1, y + j, 62, 4, '#192531')
                if not dx:
                    fill(k, y + j, 64, 1, '#c1c6c7')

    # A verified address in ordinary type. The game supplies the tower name.
    face = ImageFont.truetype('/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc', 45, index=1)
    for x, key, bg, fg in [(0, 'address', '#263544', '#e8e9e6'),
                            (304, 'sign-lit', '#030508', '#fff2cd')]:
        tile(key, x + 4, 908, 296, 76)
        fill(x, 904, 304, 84, bg)
        d.text((x + 152, 941), '한강대로 92', font=face, anchor='mm', fill=fg)
    tile('soffit', 624, 910, 384, 84)
    fill(620, 906, 392, 92, '#939d9e')
    for j in range(0, 84, 14):
        fill(624, 910 + j, 384, 1, '#657680')
    for i in range(0, 384, 48):
        fill(624 + i, 910, 1, 84, '#64737f')
    # Eight storeys of bright wall, including the dark reveal below the sill.
    # Repeat four blind patterns behind the upper runs of glazing.
    for row in range(8, 12):
        im.paste(im.crop((0, (row-4)*40, 512, (row-3)*40)), (0, row*40))
    for i in range(16):
        x = 32*i
        for row in range(4, 12):
            y = row*40+14
            for j in range(3):
                t = y+round(j*26/3)
                b = y+round((j+1)*26/3)
                c = ['#d5d8da', '#d9dcdf', '#e2e1df'][(i//5+j*2) % 3]
                fill(x, t, 32, b-t, c)
                fill(x, t, 32, 1, '#b7c0c6')
                fill(x, t+1, 32, 1, '#e9eae8')
                fill(x, t, 1, b-t, '#b1bcc2')
            fill(x, y+24, 32, 1, '#a0a9b0')
            fill(x, y+25, 32, 1, '#687984')
    tile('spots', 6, 992, 560, 12)
    fill(0, 988, 572, 20, '#151d21')
    for i in range(7):
        fill(15+i*80, 990, 57, 16, '#ffdda3')
    return im.quantize(58, dither=Image.Dither.NONE)


def rect(a=0, b=1, lo=0, hi=1):
    return [(a, lo), (b, lo), (b, hi), (a, hi)]


def axes(i):
    x, z = PLAN[i]
    u, v = PLAN[(i + 1) % len(PLAN)]
    w = math.hypot(u - x, v - z)
    return (u - x) / w, (v - z) / w, w


class Wall:
    """Local coordinates with exact mitres on the three inward folds."""
    def __init__(self, i):
        self.i = i
        self.x, self.z = PLAN[i]
        self.u, self.v, self.w = axes(i)
        self.out = -self.v, 0, self.u
        self.right = self.u, 0, self.v
        self.n = BAYS[i]
        self.bay = self.w / self.n
        self.ends = []
        for j in (i - 1, (i + 1) % len(PLAN)):
            u, v, _ = axes(j)
            self.ends.append((u * self.v - v * self.u) / (1 + self.u * u + self.v * v))

    def p(self, t, y, depth):
        if t < 1.e-5 or t > self.w - 1.e-5:
            right = int(t > self.w / 2)
            # Fold in the two extreme corners under the procedural sign planes.
            if y >= 112.96 and (self.i + right) % 10 in (3, 7):
                depth *= .34
            t += self.ends[right] * depth
        return (self.x + self.u * t - self.v * depth, y,
                self.z + self.v * t + self.u * depth)

    def front(self, a, b, y, h, depth, key, uv=None, lamp=None, uv2=None):
        layer = glass if lamp else white
        layer.panel([self.p(t, j, depth) for t, j in [(a, y), (b, y), (b, h), (a, h)]],
                    self.out, key, uv, lamp, uv2)

    def shelf(self, a, b, y, d, e, key, up=False, lamp=None):
        layer = glass if lamp else white
        layer.panel([self.p(t, y, k) for t, k in [(a, d), (b, d), (b, e), (a, e)]],
                    (0, 1 if up else -1, 0), key, lit=lamp)

    def side(self, t, y, h, d, e, key, right):
        v = 1 if right else -1
        white.panel([self.p(t, j, k) for k, j in [(d, y), (e, y), (e, h), (d, h)]],
                    (v * self.u, 0, v * self.v), key)

    def trim(self, a, b, y, h, d, e, key, under='shade', cover=True):
        self.front(a, b, y, h, e, key)
        if y > .08:
            self.shelf(a, b, y, d, e, under)
        if cover:
            self.shelf(a, b, h, d, e, 'satin', True)
        if a > 0:
            self.side(a, y, h, d, e, 'edge', False)
        if b < self.w:
            self.side(b, y, h, d, e, 'edge', True)


# Upper cut lines progress from the lower outer corners to the central gable.
# Coordinates across each elevation are normalized to the existing footprint.
RIDGE = [
    [(0, 23), (1, 23)],
    [(0, 23), (.42, 24), (1, 22)],
    [(0, 22), (1, 19)],
    [(0, 19), (1, 19)],
    [(0, 19), (.38, 26), (.55, 27), (1, 19)],
    [(0, 19), (1, 20)],
    [(0, 20), (1, 19)],
    [(0, 19), (1, 19)],
    [(0, 19), (.82, 26), (1, 26)],
    [(0, 26), (.34, 26), (1, 23)],
]


def span(w, floor):
    q = RIDGE[w.i]
    take = [x for x, h in q if h >= floor]
    for (x, a), (z, b) in zip(q, q[1:]):
        if min(a, b) < floor < max(a, b):
            take.append(x + (floor - a) * (z - x) / (b - a))
    if len(take) < 2:
        return None
    left, right = min(take), max(take)
    return w.bay * round(left * w.n), w.bay * round(right * w.n)



def offices(w):
    # The glazing, joint shadows and reflected panels turn the mitred corners.
    # Keep horizontal depth at the entrance, plant belt and folded roof.
    i, n, bay = w.i, w.n, w.bay
    for start in (0, 12):
        if start >= n:
            continue
        count = min(12, n - start)
        a, b = start * bay, (start + count) * bay
        # Storeys 4 to 19 use the eight light rows of the wall atlas.
        # The darker four rows back the stepped returns from 20 to 27.
        areas = [(0, 8, 0), (8, 8, 0), (16, 4, 8), (20, 4, 8)]
        for block, (begin, rows, first) in enumerate(areas):
            y = PODIUM + begin*PITCH
            j = (i + block + start//12) % (17-count)
            k = (3*i + 4*block + start//6) % (17-count)
            phase = (i*4 + block*3 + start//4) % (13-rows)
            w.front(a, b, y, y+rows*PITCH, GLAZING, 'sky',
                    rect(j/16, (j+count)/16, first/12, (first+rows)/12),
                    'rooms', rect(k/16, (k+count)/16, phase/12, (phase+rows)/12))

    # Retain the mechanical louvres and the projecting stepped wings.
    for floor in (15, *range(20, 28)):
        y = PODIUM + (floor - 4) * PITCH
        h = y + PITCH * .649
        section = span(w, floor)
        if not section:
            continue
        a, b = section
        if b - a < .01:
            continue
        d = PANEL + max(0, min(5, 24 - floor)) * .012
        if floor == 15:
            d = .26
        key = 'vent' if floor == 15 else 'sheet'
        w.front(a, b, y, h, d, key, rect(a / (24 * bay), b / (24 * bay)))
        w.shelf(a, b, y, GLAZING, d, 'reveal' if floor == 15 else 'shade')
        if floor == 15 or floor >= 23 or w.i in (4, 8, 9):
            w.shelf(a, b, h, GLAZING, d, 'satin', True)
        if a > .01:
            w.side(a, y, h, GLAZING, d, 'edge', False)
        if b < w.w - .01:
            w.side(b, y, h, GLAZING, d, 'edge', True)


def cap(w):
    # Low-profile top finish within the existing tower-name clearance.
    y = PODIUM + 24 * PITCH
    w.front(0, w.w, y, y+1.03, .125, 'vent', rect(0, w.n/24))
    w.front(0, w.w, y+1.03, TOP, .125, 'slate')
    w.shelf(0, w.w, TOP, -.03, .125, 'slate', True)
    # Climb the two legs of the inside fold to one shared ridge. The
    # reverse elevation has the separate, broad side of the same cap.
    base = y - PITCH + 1.0
    high = TOP - .48
    if w.i == 4:
        a, b, c = w.bay * 8, w.bay * 12, w.bay * 17
        flanks = [(a, b, b - 1.45, b), (b, c, b, b + 1.45)]
    elif w.i == 8:
        flanks = [(w.bay * 9, w.w, w.w - 1.45, w.w)]
    elif w.i == 9:
        flanks = [(0, w.bay * 5, 0, 1.45)]
    else:
        return
    for a, b, x, z in flanks:
        p = [w.p(a, base, .248), w.p(b, base, .248),
             w.p(z, high, .165), w.p(x, high, .165)]
        white.panel(p, w.out, 'ashlar', rect(0, 5 / 24))
    w.trim(flanks[0][0], flanks[-1][1], base - .18, base,
           GLAZING, .29, 'ivory', cover=False)


def lobby(w, a, b, y, h, bays, depth=.18):
    """One tall translucent-looking recess with separate light coordinates."""
    for k in range(0, bays, 8):
        stop = min(bays, k + 8)
        w.front(a + k * (b - a) / bays, a + stop * (b - a) / bays, y, h,
                depth, 'atrium', rect(0, (stop - k) / 8), 'atrium-lit')


def base(w):
    i, width = w.i, w.w
    # The two short chamfers carry the game-generated shopfronts up to local
    # y=4.8. On low terrain to the east the supplied shell continues below
    # y=0. Let it reach the actual terrain instead of adding floating columns.
    lo = (5.04, 4.95, 5.99, 5.34, 5.75, 4.47, 3.22, 2.22, 2.36, 5.55)[i]
    # The 7 m annex (#91) almost touches this wall. Its roof is at
    # local 8.34 m. The baked north glass awning reaches local 1.66 m.
    sections = [(0, width, lo)]
    if i == 4:
        sections = [(0, 30.45, lo), (30.45, 51.15, 9.18), (51.15, width, lo)]
    for x, z, sill in sections:
        w.front(x, z, sill, PODIUM, .149, 'ashlar',
                rect(x / (24 * w.bay), z / (24 * w.bay)))
        w.shelf(x, z, sill, -.035, .149, 'slate')
    if i in (0, 3):
        for a, b in [(0, .45), (width - .45, width)]:
            w.trim(a, b, 0, lo, .015, .245, 'slate', cover=False)
    if i in (1, 9):
        # High window at the entrance and an offset vertical stack.
        a, b = ((.73, 20.08) if i == 1 else (11.3, width - 1.12))
        lobby(w, a, b, 5.6, PODIUM - .5, 10)
        for j in range(1, 5):
            x = a + j * (b - a) / 5
            w.front(x - .05, x + .05, 5.6, PODIUM - .5, .25, 'edge')
        for t in (a, b):
            w.side(t, 5.6, PODIUM - .5, .18, .35, 'slate', t == a)
        w.trim(a - .22, b + .22, PODIUM - .54, PODIUM - .315, .15, .38, 'satin')
        w.trim(a - .22, b + .22, 5.4, 5.6, .15, .36, 'satin')
        x = width - 8.6 if i == 1 else 2.4
        lobby(w, x, x + 5.8, lo + .22, PODIUM - .37, 3)
        if i == 9:
            lobby(w, a, b, .04, 5.47, 12)
            w.trim(a, b, 4.57, 4.76, .15, .6, 'iron')
        else:
            w.front(18.96, width, .0, lo, .124, 'slate')
            lobby(w, width - 8.6, width - 2.8, .0, lo, 3)
        for h in (lo + 2.48, lo + 4.81):
            w.front(x, x + 5.8, h, h + .112, .223, 'satin')
    elif i in (2, 5, 6, 8, 4):
        # Rectangular second-storey cuts on the flanks. The long south wall
        # keeps the low neighbouring annex clear.
        a = (.49 if i == 2 else .12) * width
        b = (.84 if i == 5 else .93) * width
        if i == 8:
            a, b = .34 * width, width
        if i == 4:
            a, b = .22 * width, .75 * width
        y, h = max(7.3, lo + 1.07), PODIUM - .43
        for x, z, sill in sections:
            left, right = max(x, a), min(z, b)
            bottom = max(y, sill + .4)
            if right <= left:
                continue
            lobby(w, left, right, bottom, h, max(2, round((right - left) / 2.2)))
            w.front(left, right, bottom-.21, bottom, .345, 'satin')
            w.shelf(left, right, bottom-.21, .16, .345, 'shade')
        w.shelf(a, b, h, .18, .34, 'shade')
        for t in (a, b):
            if .01 < t < width - .01:
                w.side(t, y, h, .18, .34, 'edge', t == a)
        if i == 8:
            lobby(w, .38 * width, width - 1.34, lo + .3, 5.12, 14)
    elif i == 7:
        w.front(.45, width - .45, 5.72, 8.18, .208, 'vent', rect(0, w.n / 24))
    w.trim(0, width, PODIUM-.28, PODIUM, .14, .345, 'ivory')



def entrance(w):
    # The western lobby faces Hangang-daero. The mapped pavement rises
    # sharply past t=18, so the doors sit on the flatter northern end.
    a, b = .79, 18.65
    c = (a + b) / 2
    # Local y=3.70..4.46 carries the map's own signs. The dark fascia
    # behind them is recessed. Keep both the canopy and its address
    # clear of that band, including when viewed from across the road.
    lobby(w, a, b, .13, 3.53, 12, .219)
    w.front(a - .51, b + .51, 3.48, 4.97, .061, 'slate')
    for k in range(7):
        x = a + k * (b - a) / 6
        w.trim(x - .09, x + .09, 0, 3.53, .209, .34, 'iron', cover=False)
    for x in (a - .24, b + .24):
        w.trim(x - .21, x + .21, 0, 3.53, -.035, .46, 'satin')
    for y, h in [(2.95, 3.13), (3.42, 3.58)]:
        w.trim(a, b, y, h, .205, .395, 'iron')
    for x in [c - 4.465, c - 1.49, c + 1.49, c + 4.465]:
        w.front(x - .035, x + .035, .45, 2.98, .252, 'slate')
        for s in (-1, 1):
            t = x + s * .156
            w.front(t-.035, t+.035, 1.28, 2.18, .307, 'gold')
            w.side(t+.035*s, 1.28, 2.18, .217, .307, 'iron', s > 0)
    # Thin framed canopy, projecting only above the pedestrian envelope.
    a -= .53
    b += .53
    w.trim(a, b, 4.55, 4.925, .1, 2.29, 'iron', 'soffit')
    w.shelf(a, b, 4.538, 2.07, 2.21, 'slate')
    w.front(a, b, 4.86, 4.952, 2.326, 'satin')
    w.front(c - .86, c + .86, 4.554, 4.921, 2.316, 'address', lamp='sign-lit')
    w.shelf(a, b, 4.527, 1.55, 1.661, 'spots', lamp='spots')
    for k in (0, 1, 5, 6):
        x = a + .5 + k * (b - a - 1) / 6
        # Suspended steel ties, with a second visible face at street height.
        def end(dx, dy, dz):
            return w.p(x + dx, dy, dz)
        for s in (-1, 1):
            t = s * .033
            white.panel([end(t, 4.925, 1.84), end(t, 6.55, .238),
                         end(t, 6.62, .238), end(t, 4.995, 1.84)],
                        tuple(s * q for q in w.right), 'edge')
        white.panel([end(-.033, 4.925, 1.84), end(.033, 4.925, 1.84),
                     end(.033, 6.55, .238), end(-.033, 6.55, .238)],
                    (0, -1, 0), 'slate')


def generate(out):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sheet = atlas()
    for i in range(len(PLAN)):
        w = Wall(i)
        offices(w)
        cap(w)
        base(w)
        if i == 1:
            entrance(w)
    out = out.resolve()
    with tempfile.TemporaryDirectory(dir=out.parent) as temp:
        name = Path(temp) / 'hangang92.png'
        sheet.save(name, optimize=True)
        image = bpy.data.images.load(str(name))
        for layer in (white, glass):
            layer.build(image)
        print('Yongsan', sum(len(f) - 2 for m in (white, glass) for f in m.faces),
              'triangles, PNG bytes', name.stat().st_size)
        bpy.ops.export_scene.gltf(filepath=str(out), export_format='GLB',
                                  export_image_format='AUTO', export_texcoords=True,
                                  export_materials='EXPORT', export_normals=True,
                                  export_yup=True, export_tangents=False,
                                  export_animations=False, export_cameras=False,
                                  export_lights=False)


if __name__ == '__main__':
    generate(Path(sys.argv[sys.argv.index('--') + 1]))
