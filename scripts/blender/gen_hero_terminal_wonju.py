"""The Wonju terminal on Seowon-daero, built by node scripts/gen-terminal-wonju.mjs.

Reuse the regional footprint and rooftop equipment. The front photographs listed in
the contribution show a tall recessed opening, paired round piers, flush shopfronts,
a blue curtain wall and a taller corner facing the former express stop. The small
details, steps, ramps, partitions, number positions and light levels are estimates.
+Z faces south. Original upper floors use model heights. Ground details and
collision surfaces share a second frame with elevations above the game anchor.
"""
import json
import sys
from contextlib import contextmanager
from math import cos, hypot, pi, sin, tau
from pathlib import Path

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_gangneung_ktx_station import Kit, letters, mix, tint  # noqa: E402
import gen_hero_lit_wonju_parkkyongni  # noqa: E402,F401  (adds two compound vowels)


class Terminal(Kit):
    """Use Blender's tessellation, normals and per-point paint on both LODs."""
    def __init__(self, offset):
        super().__init__('Wonju bus terminal', seed=41)
        self.offset = offset
        self.trim = False
        self.groups = {self.lamp: [], self.matte: []}
        self.walk = []
        self.walls = []
        self.view = []

    @contextmanager
    def extra(self):
        old, self.trim = self.trim, True
        try:
            yield
        finally:
            self.trim = old

    def face(self, pts, color, out=None, glow=False, vary=0):
        super().face(pts, color, out, bool(glow), vary)
        surface = self.lamp if glow else self.matte
        label = glow if isinstance(glow, str) else ('bulb' if glow else 'matte')
        self.groups[surface].append((self.trim, label))

    def wall(self, a, b, z, w, h, low=None, view=True):
        if view:
            self.view.append(len(self.walls))
        self.walls.append([a, b, z, w, h] if low is None else [a, b, z, w, h, low])

    def surface(self, profile, shade='c4bdaf', layer='paving'):
        self.walk.append(profile)
        self.face([(u, h, v) for u, v, h in profile], shade, (0, 1, 0), layer)

    def pad(self, a, b, z, w, y, end=None, shade='c4bdaf', layer='paving'):
        if end is None:
            end = y
        self.surface([(a, z, y), (a, w, end), (b, w, end), (b, z, y)], shade, layer)

    def bake(self, target):
        rows = [[], []]
        for surface, groups in self.groups.items():
            surface.build()
            mesh = bpy.data.objects[surface.name].data
            mesh.calc_loop_triangles()
            xyz = [v.co[:] for v in mesh.vertices]
            faces = [f.vertices[0] for f in mesh.polygons]
            for t in mesh.loop_triangles:
                near, label = groups[t.polygon_index]
                first = faces[t.polygon_index]
                n = t.normal
                if n.length < .5:
                    continue
                tri = []
                for i in t.vertices:
                    x, y, z = xyz[i]
                    # Preserve a face's UV seam even when two panes meet.
                    uv = ((0, 0), (1, 0), (1, 1), (0, 1))[(i - first) % 4]
                    tri.append([x, z, -y, int.from_bytes(surface.colors[i], 'big'),
                                *uv] if label not in ('matte', 'bulb') else
                               [x, z, -y, int.from_bytes(surface.colors[i], 'big'), 0, 0])
                rows[near].append([n.x, n.z, -n.y, label, *tri])
        Path(target).write_text(json.dumps(dict(rows=rows, walk=self.walk, coll=self.walls,
                                                viewColl=self.view), separators=(',', ':')))


W, E, N, S = -54.0, 9.7, -76.2, 41.2
E2, N2 = 45.0, -5.4
PANEL, BAND, COPING, STONE = 'c6c4bc', '7f8587', 'dad8d1', '9c948a'
STEEL, FRAME = '68747b', '39434a'
FLOORS = [6.4, 11.2, 15.8, 20.4, 25.0, 29.6]
TOP = 54.2
GAP = -23.5  # south wall of the north block; the space up to N2 is only a low link
LINK = FLOORS[2]
SEG = {'0': 'abcdef', '1': 'bc', '2': 'abged', '3': 'abgcd', '4': 'fgbc', '5': 'afgcd', '6': 'afgedc', '7': 'abc', '8': 'abcdefg', '9': 'abfgcd'}
LINES = {'a': (0, 1, 1, 1), 'b': (1, 1, 1, .5), 'c': (1, .5, 1, 0), 'd': (0, 0, 1, 0), 'e': (0, 0, 0, .5), 'f': (0, .5, 0, 1), 'g': (0, .5, 1, .5)}
# Outline sides: origin of the wall plane, yaw, length, start edge open to the yard.
SIDES = {'south': ((W + E2) / 2, S, 0, E2 - W), 'west': (W, (N + S) / 2, -pi / 2, S - N), 'north': ((W + E) / 2, N, pi, E - W),
         'yard': (E, (N + N2) / 2, pi / 2, N2 - N), 'wing': ((E + E2) / 2, N2, pi, E2 - E), 'east': (E2, (N2 + S) / 2, pi / 2, S - N2)}


# Storeys above the ground floor: wall plane, yaw, length, number of ribbon storeys, blind cinema on top.
WALLS = [((W + E2) / 2, S, 0, E2 - W, 5, True), (W, (N2 + S) / 2, -pi / 2, S - N2, 5, True), ((W + E2) / 2, N2, pi, E2 - W, 5, True),
         (E2, (N2 + S) / 2, pi / 2, S - N2, 5, True), (W, (N + GAP) / 2, -pi / 2, GAP - N, 5, False), ((W + E) / 2, N, pi, E - W, 5, False),
         (E, (N + GAP) / 2, pi / 2, GAP - N, 5, False), ((W + E) / 2, GAP, 0, E - W, 5, False),
         (W, (GAP + N2) / 2, -pi / 2, N2 - GAP, 2, False), (E, (GAP + N2) / 2, pi / 2, N2 - GAP, 2, False)]


def digits(k, text, x, y, z, h, color):
    w, t = h * .5, h * .13
    x -= (len(text) * (w + t * 2) - t * 2) / 2
    for ch in text:
        for s in SEG[ch]:
            a, b, c, d = LINES[s]
            u0, u1, v0, v1 = x + min(a, c) * w - t / 2, x + max(a, c) * w + t / 2, y + min(b, d) * h - t / 2, y + max(b, d) * h + t / 2
            k.face([(u0, v0, z), (u1, v0, z), (u1, v1, z), (u0, v1, z)], color, (0, 0, 1), True)
        x += w + t * 2


def quad(k, a, b, y0, y1, z, color, glow=False, vary=0):
    k.face([(a, y0, z), (b, y0, z), (b, y1, z), (a, y1, z)], color, glow=glow, vary=vary)


def pane(k, a, b, y0, y1, z, lit):
    if lit:
        quad(k, a, b, y0, y1, z, ['a98f64', 'a98f64', 'e9d3a2', 'e9d3a2'], True)
    else:
        c = k.rng.choice(['43565f', '3b4d57', '4c6069'])
        quad(k, a, b, y0, y1, z, [tint(c, .8), tint(c, .8), tint(c, 1.5), tint(c, 1.5)])


def upper(k, x, z, yaw, length, storeys, cinema):
    """Shop storeys with ribbon windows, then the windowless cinema storeys on the south block."""
    floors = FLOORS[:storeys + 1]
    with k.at(x, z, yaw):
        n = round(length / 8.2)
        w = length / n
        half = length / 2
        for f, (y0, y1) in enumerate(zip(floors, floors[1:])):
            quad(k, -half, half, y0, y0 + 1.25, .0, [tint(PANEL, .82)] * 2 + [tint(PANEL, .95)] * 2)
            quad(k, -half, half, y0 + 1.25, y0 + 1.42, .1, COPING)
            k.face([(-half, y0 + 1.42, -.45), (half, y0 + 1.42, -.45), (half, y0 + 1.42, .1), (-half, y0 + 1.42, .1)], COPING, (0, 1, 0))
            k.face([(-half, y1, -.45), (half, y1, -.45), (half, y1, 0), (-half, y1, 0)], tint(BAND, .5), (0, -1, 0))
            for i in range(n):
                a = -half + i * w
                if z == N2 and f < 2 and a > -half + E2 - E:
                    continue  # behind the link
                # Upper shop floors are mostly empty, so few of them are lit.
                lit = k.rng.random() < (.6 if f == 0 else .1)
                pane(k, a + .34, a + (w / 2 if cinema else w - .34), y0 + 1.42, y1, -.42, lit)
                if cinema:
                    pane(k, a + w / 2, a + w - .34, y0 + 1.42, y1, -.42, lit and f == 0)
                with k.extra():
                    if cinema:
                        k.box(a + w / 2 - .05, a + w / 2 + .05, y0 + 1.42, y1, -.42, -.28, FRAME, 'nbt')
        for i in range(n + 1):
            a = -half + i * w
            k.box(max(-half, a - .34), min(half, a + .34), floors[0], floors[-1], -.45, .16, tint(PANEL, 1.02), 'nbt', foot=tint(PANEL, .84))
        if not cinema:
            k.box(-half - .2, half + .2, floors[-1], floors[-1] + 1.4, -.5, .3, COPING, 'b', foot=tint(COPING, .8))
            return
        # The cinema volume has dark joints and a few slits.
        y = FLOORS[-1]
        k.box(-half - .15, half + .15, y, y + .9, -.3, .3, BAND, 'n')
        quad(k, -half, half, y + .9, TOP, 0, 'b4baba')
        courses = [y + .9 + (TOP - y - .9) * i / 4 for i in range(5)]
        with k.extra():
            for j, (a0, a1) in enumerate(zip(courses, courses[1:])):
                for i in range(n):
                    a = -half + i * w
                    c = mix(PANEL, 'a9b0b1', (.15, .5, .28, .7, .4)[(i * 3 + j * 2) % 5])
                    quad(k, a + .07, a + w - .07, a0 + .07, a1 - .05, .07, [tint(c, .92)] * 2 + [tint(c, 1.04)] * 2, vary=.02)
                    if j in (1, 3) and (i + j) % 4 == 1:
                        pane(k, a + 1.2, a + 1.9, a0 + .7, a1 - .7, .1, False)
        k.box(-half - .3, half + .3, TOP, TOP + 1.8, -.5, .4, COPING, 'b', foot=tint(COPING, .8))


def street(k, name, glazed):
    """Ground floor of one side: stone piers with shop glazing, or a plain stone wall."""
    x, z, yaw, length = SIDES[name]
    with k.at(x, z, yaw):
        n = round(length / 8)
        w, half, top = length / n, length / 2, FLOORS[0]
        quad(k, -half, half, -7, .5, .12, [tint(STONE, .5)] * 2 + [tint(STONE, .85)] * 2)
        k.box(-half, half, .38, .5, -1.0, .22, tint(STONE, 1.1), 'n')
        quad(k, -half, half, top - 1.5, top, 0, [tint(BAND, .85)] * 2 + [BAND] * 2)
        k.face([(-half, 4.9, -.9), (half, 4.9, -.9), (half, 4.9, 0), (-half, 4.9, 0)], tint(BAND, .5), (0, -1, 0))
        k.box(-half - .1, half + .1, top - .2, top + .05, -.4, .5, COPING, 'n')
        for i in range(n + 1):
            a = -half + i * w
            k.box(max(-half, a - .5), min(half, a + .5), .5, 4.9, -.9, .1, tint(STONE, .92), 'nbt', vary=.05)
        for i in range(n):
            a = -half + i * w + .5
            if glazed(i, n):
                for j in range(3):
                    s = (w - 1) / 3
                    pane(k, a + j * s, a + (j + 1) * s, .5, 4.9, -.85, True)
                    if j:
                        k.box(a + j * s - .05, a + j * s + .05, .5, 4.9, -.85, -.72, FRAME, 'nbt')
                k.box(a, a + w - 1, 3.1, 3.22, -.85, -.7, FRAME, 'n')
                k.box(a, a + w - 1, 3.75, 4.6, -.3, .06, ('5d7486', '8b5f4c', '6c7a5a', '7a6b80')[i % 4], 'n', vary=.08)
                quad(k, a, a + w - 1, 4.6, 4.9, -.2, tint(BAND, .5))
            else:
                quad(k, a, a + w - 1, .5, 4.9, -.4, [tint(STONE, .72)] * 2 + [tint(STONE, .9)] * 2)
                with k.extra():
                    for j in range(4):
                        k.box(a + 1, a + w - 2, 2.9 + .36 * j, 3.06 + .36 * j, -.4, -.28, STEEL, 'n')


DARK = '243035'
METAL = 'aebcc1'
TRIM = '5c6a70'
LAMP = 'fff2d5'
THRESHOLD = 1.64
LEFT, RIGHT = -17.5, 8.5
DOORS = 37.55
YARD = 1.04
TARMAC = .87
REAR = 1.62


def ceiling(k, a, b, z, w, h, color, ink=None):
    k.face([(a, h, z), (b, h, z), (b, h, w), (a, h, w)], color, (0, -1, 0), ink)


def glazing(k, a, b, low, top, z, count, kind='office', rows=1, fine=True):
    """Long reflective bands split at different intervals on the lobby and upper walls."""
    cells = (b - a) / count
    unit = (top - low) / rows
    for j in range(rows):
        h = low + j * unit
        for i in range(count):
            x = a + i * cells
            ink = kind
            if kind == 'office' and (13 * i + 7 * j) % 19 < 2:
                ink = 'occupied'
            v = 'cedeeb' if kind == 'office' else 'd0dde2'
            quad(k, x, x + cells, h, h + unit, z, [tint(v, .81)] * 2 + [v, v], ink)
    if not fine:
        return
    with k.extra():
        for i in range(count + 1):
            x = a + i * cells
            quad(k, x - .045, x + .045, low, top, z + .045, METAL)
        for j in range(rows):
            h = low + j * unit
            for t in (0, .22, .77) if kind == 'office' else (0, .82):
                c = h + unit * t
                quad(k, a, b, c, c + .066, z + .062, METAL)
            if kind == 'office':
                for i in range((j + 3) % 5, count, 6):
                    x = a + (i + .05) * cells
                    k.face([(x, h + .26 * unit, z + .3), (x + .7, h + .26 * unit, z + .3),
                            (x + .7, h + .5 * unit, z + .065), (x, h + .5 * unit, z + .065)],
                           ['23343d', '23343d', '85a4ad', '85a4ad'])
                    quad(k, x, x + .7, h + .26 * unit, h + .26 * unit + .038, z + .32, METAL)


def cinema(k):
    """A large light box above narrow slot windows, and glazing up the east corner."""
    with k.at(0, S):
        # The tallest commercial floor is set back from the parapet.
        glazing(k, W, 25.5, 10.8, 22.75, .05, 27, rows=3)
        glazing(k, W, 25.5, 23.95, 27.8, -.14, 19)
        k.box(W, 25.5, 22.75, 23.95, -.37, .75, 'ccd0cd', 'n')
        k.box(W, 25.5, 27.8, TOP, -.42, .78, 'cdd1d1', 'nt', foot='abb4b6')
        with k.extra():
            for i in range(1, 16):
                x = W + (25.5 - W) * i / 16
                quad(k, x, x + .047, 27.8, TOP, .81, '8c969b')
            for j in range(1, 13):
                y = 27.8 + j * (TOP - 27.8) / 13
                quad(k, W, 25.5, y, y + .041, .825, 'a1abad')
        glazing(k, 25.5, 43.55, 10.8, TOP, .04, 8, rows=9)
        glazing(k, 40.1, 43.55, 5.1, 10.8, .065, 2)
        quad(k, 43.55, E2, 5.1, TOP, .075, COPING)
        k.box(W - .35, E2 + .4, TOP, TOP + 1.8, -1, 1, COPING, 'bn', foot='90999c')
        k.box(24.7, E2 + .7, TOP - .35, TOP + .25, -.45, 1.48, TRIM, 'n')
    with k.at(E2, 0, pi / 2):
        # The short return faces the former express terminal.
        slab = 'ccc3b5'
        quad(k, -S, -N2, 5.1, TOP, .06, [tint(slab, .83)] * 2 + [slab] * 2)
        glazing(k, -31, -24.5, 10, 48, .29, 3, rows=8)
        glazing(k, -40.85, -24.1, 49.2, TOP, .21, 7)
        glazing(k, -22, -11, 5.1, 51, .28, 4, 'office', 8)
        k.box(-10.76, -9.73, 5.1, 51, -.1, .24, DARK, 'n')
        k.box(-S - .2, -N2 + .3, TOP, TOP + 1.8, -.5, .54, COPING, 'bn')
        k.box(-S, -23.7, TOP - .35, TOP + .25, -.4, 1.26, TRIM, 'n')
        with k.extra():
            for j in range(1, 9):
                quad(k, -S, -N2, 5.2 + j * 5.3, 5.24 + j * 5.3, .086, '998e81')
            # Flat equipment screens above the darker shaft.
            for i in range(2):
                u = -20 + i * 12.4
                k.box(u, u + 10.8, 55.1, 57.35, -8.8, -.3, '566268')
                k.box(u - 1, u + 11.25, 57.35, 57.67, -9.8, .77, DARK, '')
                for j in range(8):
                    a = u + j * 1.35
                    quad(k, a, a + .18, 55.8, 57.34, -.23, COPING)


def entrance(k):
    """Black stone portal and pair of round brown piers in the old public front photograph."""
    z, h = S, THRESHOLD
    k.wall(W - .1, LEFT, N2 - .1, S + .1, 59.57)
    k.wall(RIGHT, E2 + .1, N2 - .1, S + .1, 59.57)
    k.wall(LEFT, RIGHT, N2 - .1, DOORS + .18, 59.57)
    k.wall(LEFT, RIGHT, DOORS + .18, S + .1, 59.57, 12.8)
    # Recess reveals and a soffit completely above the walkable apron.
    for a in (LEFT - .43, RIGHT):
        k.box(a, a + .43, .48, 12.84, DOORS - .1, z + .18, '252b2e', 'nbt')
    k.box(LEFT - .43, RIGHT + .43, 12.8, 13.23, DOORS, z + .19, '272a2b', 'nt')
    quad(k, LEFT, RIGHT, 7.12, 12.81, DOORS, DARK)
    glazing(k, LEFT, RIGHT, 7.2, 12.64, DOORS + .09, 11, 'hall')
    quad(k, LEFT, RIGHT, -.4, h, DOORS, '716156')
    k.box(LEFT, RIGHT, 5.52, 7.31, DOORS - .1, DOORS + .77, '61493c', 'nt')
    # Retain just the public name already present in the old model.
    quad(k, -9.25, .25, 5.66, 7.18, DOORS + .81, '44322e')
    with k.extra():
        letters(k, '원주종합버스터미널', -4.5, 6.07, DOORS + .88, .774, 'f4f2e8', 'letter', .09)
    for x in (-9.65, .65):
        k.post(x, 39.53, .77, h - .02, 12.81, 'af7355', 16, False)
        k.wall(x - .735, x + .735, 38.795, 40.265, 12.81)
        with k.extra():
            for a, b, c in ((h, h + .36, '61483e'), (h + .36, h + .405, METAL),
                            (7.24, 7.3, '895945'), (12.55, 12.82, '855440')):
                k.post(x, 39.53, .79, a, b, c, 12, False)
    for a, b in ((LEFT, -9.65), (-9.65, .65), (.65, RIGHT)):
        door(k, a, b, h, DOORS, a < -9 or b > 1)
    with k.extra():
        for i in range(13):
            x = LEFT + 1 + 2 * i
            ceiling(k, x - .4, x + .4, 39.21, 39.56, 12.77, LAMP, 'bulb')
        for i in range(6):
            x = LEFT + 2.7 + i * 4.05
            k.box(x - .88, x + .88, 5.465, 5.54, DOORS + .3, DOORS + .41, LAMP, 't', glow='bulb')


def door(k, a, b, y, z, side):
    count = 6 if side else 8
    glazing(k, a, b, y, y + 3.86, z, count, 'shop' if side else 'door', fine=False)
    for u, v in ((y, .11), (y + 2.68, .16), (y + 3.74, .13)):
        k.box(a, b, u, u + v, z, z + .14, '8e9d9e', 'nwe')
    with k.extra():
        for i in range(count + 1):
            x = a + (b - a) * i / count
            k.box(x - .053, x + .053, y + .09, y + 3.74, z, z + .119, '9aabae', 'nbt')
        quad(k, a, b, y + 1.07, y + 1.136, z + .085, 'dddecd', 'stripe')
        for i in (2, count - 2):
            x = a + i * (b - a) / count
            for s in (-1, 1):
                x1 = x + s * .155
                k.box(x1 - .021, x1 + .021, y + .74, y + 1.53, z + .054, z + .12, 'b8c6ca', '')
            quad(k, x - .23, x + .23, y + 2.7, y + 2.83, z + .16, '30404c')
            quad(k, x - .08, x + .08, y + 2.79, y + 2.82, z + .18, '78edc3', 'stripe')
        k.box(a, b, y + .006, y + .017, z + .22, z + .72, '56534d', 'bnwe')


def shops(k, a, b, y, z, count):
    cell = (b - a) / count
    quad(k, a, b, -4, y, z, '696863')
    quad(k, a, b, 5.98, 8.69, z, '252a2d')
    for i in range(count):
        x = a + i * cell
        glazing(k, x, x + cell, y, 6.22, z - .21, 3, 'shop' if i % 3 else 'hall')
        k.box(x, x + .28, y, 6.25, z - .25, z + .04, '797a76', 'nbt')
        with k.extra():
            k.box(x, x + cell, 6.27, 7.16, z, z + .12, DARK, 'nt')
            quad(k, x + .22, x + cell - .22, 6.24, 6.29, z + .08, LAMP, 'stripe')


def frontage(k):
    for a, b in ((W, LEFT - .43), (RIGHT + .43, 40.1)):
        k.box(a, b, 7.17, 13.28, S - .24, S + .13, 'd3c7b6', 'nbt', foot='bfb1a2')
        with k.extra():
            for i in range(1, round((b - a) / 4)):
                x = a + i * 4
                for c in (7.5, 12.75):
                    quad(k, x - .13, x + .13, c, c + .16, S + .16, DARK)
        quad(k, a, b, 7.12, 7.25, S + .18, TRIM)
    for a, b in ((W, -40), (-30, LEFT - .43), (RIGHT + .43, E2)):
        shops(k, a, b, 1.52, S, round((b - a) / 6.3))
    # A dark service opening in the west part. No unverified signs.
    quad(k, -40, -30, -.5, 7.18, S, '131a20')
    k.box(-40, -30, 6.05, 7.21, S, S + .15, DARK, 'n')
    quad(k, W, 40.1, 13.22, 14.37, S, 'dfd6c8')
    quad(k, 40.1, E2, 7.1, 8.68, S, 'cfc8bb')
    with k.at(E2, 0, pi / 2):
        shops(k, -S, -N2, 1.72, 0, 8)


def shoulder(k, a, b, z, w, top, low, shaded='c4bdaf'):
    """Two slopes meet at the corner without a vertical lip beside the path."""
    p, q = (a, z, top), (a, w, low)
    r, s = (b, w, low), (b, z, low)
    k.surface([p, q, r], shaded)
    k.surface([p, r, s], shaded)


def lean(k, a, b, z, w, ya, yb, shade='c4bdaf', layer='paving'):
    k.surface([(a, z, ya), (a, w, ya), (b, w, yb), (b, z, yb)], shade, layer)


def flank(k, x, outer, v, w, y, t, edge):
    k.surface([(x, v, y), (x, w, t), (outer, w, edge)])
    k.surface([(x, v, y), (outer, w, edge), (outer, v, edge)])


def paths(k):
    h, end, level = THRESHOLD, 54.25, .04
    k.pad(LEFT, RIGHT, DOORS - .08, 42.8, h, layer='welcome')
    k.pad(LEFT, RIGHT, 42.8, end, h, level)
    for side, edge in ((LEFT, -29.1), (RIGHT, 20.3)):
        lean(k, side, edge, S - .24, 42.8, h, level)
        shoulder(k, side, edge, 42.8, end, h, level)
    with k.extra():
        for x in (-12.4, -4.5, 3.4):
            k.box(x - .23, x + .23, h + .004, h + .018, 38.62, 42.8, 'c8a456', 'bnwe', glow='tactile')
            k.face([(x - .23, h + .017, 42.8), (x - .23, level + .017, end),
                    (x + .23, level + .017, end), (x + .23, h + .017, 42.8)], 'c8a456', glow='tactile')
        for x in (-16.78, 7.78):
            k.box(x - .06, x + .06, h + .009, h + .024, 38.03, 42.35, '666a6b', 'bnwe')
    # A short return at the glazed south-east corner, well before the coach stop.
    k.pad(31, 45.1, S - .05, 43, 1.81)
    for j in range(4):
        z, y = 43 + j * .42, 1.81 - j * .15
        k.pad(31, 45.1, z, z + .42, y)
        quad(k, 31, 45.1, y - .15, y, z + .42, '897c6c')
        with k.extra():
            k.box(31, 45.1, y, y + .014, z + .34, z + .419, 'e7dcbe', 'bnwe')
    k.pad(31, 45.1, 44.68, 51.84, 1.21, .13)
    for x, edge, lower in ((31, 21, .13), (45.1, 55.3, -.58)):
        lean(k, x, edge, S, 43, 1.81, lower)
        flank(k, x, edge, 43, 44.68, 1.81, 1.21, lower)
        flank(k, x, edge, 44.68, 51.84, 1.21, .13, lower)

    # The lower side of the yard and the ramp throat stay level under all three coaches.
    deck = 'b5b3ab'
    k.pad(E, E + 5.6, N, N2, YARD, shade=deck, layer='platform')
    k.pad(E + 5.6, E + 20.2, N, N2, TARMAC, shade='62656a', layer='asphalt')
    lean(k, E + 20.2, 43.2, N, N2, TARMAC, -.86, '62656a', 'asphalt')
    k.face([(E + 5.6, TARMAC, N), (E + 5.6, YARD, N),
            (E + 5.6, YARD, N2), (E + 5.6, TARMAC, N2)], '9a9895', (1, 0, 0))
    k.pad(E, E + 5.6, N, -84.3, YARD, -.86, deck)
    k.pad(E + 5.6, E + 20.2, N, -84.3, TARMAC, -.86, '62656a', 'asphalt')
    shoulder(k, E + 20.2, 43.2, N, -84.3, TARMAC, -.86, '616369')
    shoulder(k, E, -.9, N, -84.3, YARD, -.86)
    # Let the high landing taper back to grade before the inside corner.
    lean(k, E2, 55.3, 6.4, S, 1.81, -.58)
    shoulder(k, E2, 55.3, 6.4, N2, 1.81, -.58)

    # Stop at the sidewalk, 0.95 m before the north road. In the coarse
    # world all the steps are visible. Detailed ground covers the lower ones.
    a, b, toe = -30.15, -14.15, -84.3
    k.pad(a, b, N + .05, -79, REAR, layer='welcome')
    for j in range(12):
        z, y = -79 - j * .39, REAR - j * .17
        k.pad(a, b, z, z - .39, y)
        k.face([(a, y, z - .39), (b, y, z - .39), (b, y - .17, z - .39),
                (a, y - .17, z - .39)], '968b7e', (0, 0, -1))
    k.pad(a, b, -83.68, toe, -.42)
    # The two side returns also reach the level doors without crossing steps.
    for x, u in ((a, -45.4), (b, -1.2)):
        lean(k, x, u, N + .05, -79, REAR, -.58)
        flank(k, x, u, -79, -83.68, REAR, -.42, -.58)
        lean(k, x, u, -83.68, toe, -.42, -.58)


def north(k):
    k.wall(-54.1, 9.8, -76.3, -23.5, 34.6)
    k.wall(-54.1, 9.8, -23.5, -5.5, 19.7)
    with k.at((W + E) / 2, N, pi):
        quad(k, -31.85, 31.85, -4, 9.97, -.48, '7e8686')
        for a, b in ((-31.85, -7), (7, 31.85)):
            shops(k, a, b, REAR, 0, 4)
        k.box(-8, 8, 5.57, 6.11, 0, 3.29, 'e3e4df', '', top='8d9494')
        k.wall(-30.15, -14.15, -79.49, N, 6.11, 5.57)
        for x in (-6.8, 6.8):
            k.post(x, 2.54, .21, REAR, 5.57, 'c9cccb', 10, False)
            u = (W + E) / 2 - x
            k.wall(u - .21, u + .21, -78.95, -78.53, 5.57)
        door(k, -6.99, 6.99, REAR, .023, False)
        with k.extra():
            for i in range(-3, 4):
                ceiling(k, 2 * i - .44, 2 * i + .44, 1.07, 1.38, 5.54, LAMP, 'bulb')
        k.box(-9, 9, 6.16, 8.38, -.47, .45, '3c4a55', 'n')
        with k.extra():
            letters(k, '원주종합버스터미널', 0, 6.55, .5, 1.5, 'f4efe2', 'letter', .12)



def coach(k, x, z, color):
    """A plain parked coach, nose to the platform."""
    with k.at(x, z, -pi / 2, TARMAC):
        k.box(-1.22, 1.22, .42, 1.55, -11.5, 0, color, '', foot=tint(color, .7))
        k.box(-1.2, 1.2, 1.55, 2.85, -11.4, -.12, '27333b', 'bt')
        k.box(-1.24, 1.24, 2.85, 3.3, -11.5, -.05, 'e8e8e4', '')
        k.box(-1.23, 1.23, 1.05, 1.2, -11.4, .02, 'e9e6dc', 'bt')
        quad(k, -.95, .95, .54, .68, .043, DARK)
        with k.extra():
            quad(k, -.055, .055, 1.55, 2.85, -.05, METAL)
            for a in (-1.23, 1.23):
                k.box(a - .12, a + .12, 1.95, 2.35, -.28, -.16, FRAME, '')
            for i in range(0, 6, 2):
                for s in (-1, 1):
                    k.box(s * 1.2 - .03, s * 1.2 + .03, 1.55, 2.85, -10 + i * 1.9, -9.86 + i * 1.9, tint(color, .9), 'bt')
        for zz in (-2.4, -8.6):
            for s in (-1, 1):
                with k.at(s * 1.13, zz, s * pi / 2, .5):
                    k.face([(.5 * cos(tau * i / 10), .5 * sin(tau * i / 10), .13) for i in range(10)], '1d1f21', (0, 0, 1))
        for s in (-1, 1):
            quad(k, s * .9 - .22, s * .9 + .22, .68, .9, .03, 'fff4d8', True)


def parking(k):
    """Open parking decks and narrow louvres on the lower rear block."""
    for x, z, yaw, length, rows, _ in WALLS[4:]:
        with k.at(x, z, yaw):
            a, b = -length / 2, length / 2
            n = round(length / 7.7)
            for j, low in enumerate(FLOORS[:rows]):
                top = FLOORS[j + 1]
                quad(k, a, b, low, top, -.25, '373c40', 'parking')
                k.box(a, b, low, low + 1.86, -.44, .12, 'bdc0c0', 'n', foot='818986')
                with k.extra():
                    for t in (.5, .98, 1.4):
                        quad(k, a, b, low + t, low + t + .085, .16, '727f82')
                    for i in range(n):
                        c = a + (i + .5) * length / n
                        if (2 * i + j) % 5:
                            quad(k, c - 1.1, c + .98, top - .57, top - .49, -.21, 'c0d4d6', 'stripe')
            for i in range(n + 1):
                c = a + i * length / n
                quad(k, max(a, c - .3), min(b, c + .3), FLOORS[0], FLOORS[rows], -.15, '979995')
            k.box(a - .2, b + .2, FLOORS[rows], FLOORS[rows] + 1.4, -.5, .3, COPING, 'b', foot='8a918d')


def yard(k):
    """A clear longitudinal walk between the ticket hall and the seats, plus the retained 18 bays."""
    n, z0, z1 = 18, N + .7, N2 - .7
    p = (z1 - z0) / n
    k.wall(E, 19.7, N, N2, 6.22, 5.1)
    with k.at(E, 0, pi / 2):
        quad(k, -N2, -N, -4, YARD, .076, '545652')
        quad(k, -N2, -N, 4.77, 10.03, .07, '606d73')
        for i in range(n):
            a = -N2 + i * (N2 - N) / n
            b = a + (N2 - N) / n
            if i % 6 == 0:
                quad(k, a, b, YARD, 4.79, .07, '979088')
            else:
                glazing(k, a, b, YARD, 4.79, .064, 2, 'hall' if i % 3 else 'door', fine=False)
            k.box(a - .06, a + .06, YARD, 5.08, .04, .19, FRAME, 'nbt')
            with k.extra():
                u = (a + b) / 2
                quad(k, u - .04, u + .04, YARD, 4.79, .16, METAL)
                quad(k, a, b, 3.6, 3.69, .13, TRIM)
                quad(k, a, b, 2.1, 2.17, .14, 'e5d4aa', 'stripe')
                if i % 3 == 1:
                    quad(k, u - .81, u + .81, 3.92, 4.58, .19, '293f55')
                    digits(k, str(i + 1), u, 4.06, .218, .413, 'fff6e2')
    k.face([(E, 5.1, N), (E, 5.1, N2), (E + 10, 5.8, N2), (E + 10, 5.8, N)], 'cdd0c8', (0, -1, 0), 'soffit')
    k.face([(E, 5.8, N), (E, 5.8, N2), (E + 10, 6.2, N2), (E + 10, 6.2, N)], '8b9293', (0, 1, 0))
    quad_y = [(E + 10, 5.8, N2), (E + 10, 5.8, N), (E + 10, 6.2, N), (E + 10, 6.2, N2)]
    k.face(quad_y, COPING)
    for z, s in ((N, -1), (N2, 1)):
        k.face([(E, 5.1, z), (E + 10, 5.8, z), (E + 10, 6.2, z), (E, 5.8, z)], COPING, (0, 0, s))
    with k.extra():
        k.box(E + 4.95, E + 5.36, YARD + .007, YARD + .022, N + .25, N2 - .25, 'd8af52', 'bnwe', glow='tactile')
        k.box(E + 5.45, E + 5.58, YARD + .005, YARD + .02, N, N2, 'e4dec3', 'bnwe')
    for i in range(n + 1):
        z = z0 + i * p
        if i % 2 == 0:
            k.beam((E, 4.98, z), (E + 9.8, 5.67, z), .16, .26, STEEL, ends=False)
            k.post(E + 5, z, .17, YARD, 5.39, 'b4bdbf', 8, False)
            k.wall(14.53, 14.87, z - .17, z + .17, 5.39)
            with k.extra():
                k.post(E + 5, z, .19, YARD, 1.54, '505760', 8, False)
                k.beam((E + 5, 4.54, z), (E + 6.23, 5.37, z), .12, .15, STEEL, ends=False)
        k.box(E + 5.7, E + 18, TARMAC, TARMAC + .021, z - .07, z + .07, 'e6e2d3', 'bnwe')
        if i == n:
            continue
        c = z + p / 2
        with k.at(E + 9.6, c, pi / 2, 4.77):
            k.box(-.75, .75, -.1, .95, -.12, .02, '2d4a68', '')
            with k.extra():
                digits(k, str(n - i), 0, .12, .047, .6, 'fff3dc')
        with k.extra():
            k.box(E + 5.75, E + 5.95, TARMAC, TARMAC + .14, c - .9, c + .9, 'd5b34a')
            k.box(E + 1.2, E + 3.14, 5.046, 5.24, c - .16, c + .16, '718088', 't')
            ceiling(k, E + 1.28, E + 3.06, c - .12, c + .12, 5.024, 'fff2d5', 'bulb')
            for z2 in (c - 1.14, c + 1.14):
                k.beam((E, 5.046, z2), (E + 9.85, 5.739, z2), .052, .105, 'aab4b2', ends=False)
        if i % 2:
            k.box(13.03, 13.61, YARD + .39, YARD + .47, c - 1.3, c + 1.3, '77858a', '')
            k.wall(13.03, 13.61, c - 1.3, c + 1.3, YARD + .93, view=False)
            with k.extra():
                k.box(13.54, 13.61, YARD + .54, YARD + .93, c - 1.3, c + 1.3, '7c8d94', '')
                for d in (-1, 1):
                    k.box(13.19, 13.55, YARD, YARD + .42, c + d - .05, c + d + .05, STEEL, 'bt')
                    k.box(13.53, 13.6, YARD + .41, YARD + .6, c + d - .05, c + d + .05, STEEL, 'bt')
    for i, c in ((7, '6b4a86'), (10, '3f6b86'), (14, '9a4b42')):
        z = z0 + (i + .5) * p
        coach(k, E + 7.2, z, c)
        k.wall(16.87, 28.4, z - 1.24, z + 1.24, TARMAC + 3.3)


def roof(k):
    """Plant and garden on the south block, car deck on the north block, plain link between."""
    y = TOP + .9
    k.face([(W, y, S), (E2, y, S), (E2, y, N2), (W, y, N2)], '9aa0a0', (0, 1, 0))
    # Dense plant with pale ducts over the western two thirds.
    rng = k.rng
    for i in range(8):
        for j in range(5):
            x, z = W + 4 + i * 7.6, N2 + 4 + j * 8.2
            if (i * 5 + j * 3) % 5 == 0:
                continue
            w, d, h = rng.uniform(2.4, 5.6), rng.uniform(2.4, 5.4), rng.uniform(1.2, 3.4)
            k.box(x, x + w, y, y + min(h, 3.32), z, z + d, rng.choice(['a9b8ba', 'c3cdcd', '93a3a6', 'b5b2a8']), 'b', vary=.04, foot='7f898b')
            with k.extra():
                if (i + j) % 2:
                    k.box(x + w, x + 7.6, y + .5, y + 1.4, z + .6, z + 1.6, 'b9c7c9', 'bew', foot='8a979a')
                else:
                    k.box(x + .7, x + 1.7, y + .5, y + 1.4, z + d, z + 8.2, 'b9c7c9', 'bns', foot='8a979a')
    k.box(-43, -20, y, y + 2.2, S - 6.6, S - 3.6, 'dcded8', 'b')
    k.box(8, 13, y, y + .5, N2 + 13, S - 1, 'cdd0cd', 'b')
    # Roof garden in the south east corner with a glass screen along the edge.
    k.box(16, 37, y, y + .5, N2 + 3, 25, '8a6a50', 'b', foot='6d5a48')
    with k.extra():
        for i in range(6):
            x, z = (17.6, 17.2, 24, 34.5, 35, 28)[i], (2, 12, 0, 1.5, 12, 22)[i]
            k.lathe([(1.1, y + .4), (1.3, y + 1.6), (0, y + 2.8)], rng.choice(['4f6b3b', '5d7443']), 6, x, z, vary=.1)
    for a, b, c, d in ((16, 43, S - 3, S - 2.2), (42.2, 43, 14, S - 2.2)):
        k.box(a, b, y, y + 2.2, c, d, '7ba0ae', 'b', foot='5f8593')
    # North block: concrete car deck with bay lines and a ramp opening.
    y = FLOORS[-1] + .5
    k.face([(W, y, GAP), (E, y, GAP), (E, y, N), (W, y, N)], 'b7b4a8', (0, 1, 0))
    with k.extra():
        for z in (-57, -45.5, -34):
            for i in range(7):
                x = -46 + i * 5.2
                k.box(x, x + .14, y, y + .03, z, z + 5, 'dcd9cd', 'bnsew')
    k.box(-28, -2, y, y + 1.1, -65.4, -65, 'c9c6ba', 'b')
    k.box(-28, -2, y, y + 1.1, -60, -59.6, 'c9c6ba', 'b')
    k.box(-28, -27.6, y, y + 1.1, -65, -60, 'c9c6ba', 'b')
    k.face([(-27.6, y + .02, -60), (-2, y + .04, -60), (-2, y + .04, -65), (-27.6, y + .02, -65)], ['3a3c3c', '8d8b82', '8d8b82', '3a3c3c'], (0, 1, 0))
    k.face([(W, LINK + .3, N2), (E, LINK + .3, N2), (E, LINK + .3, GAP), (W, LINK + .3, GAP)], '6d7071', (0, 1, 0))


def car_ramp(k):
    """Round car ramp at the north east corner, joined to the roof deck by a bridge."""
    cx, cz, ro, ri, top = 32, -63, 9, 4.6, FLOORS[-1] + .5
    turns, n, low = 4, 10, TARMAC - k.offset
    a0 = pi * .75
    steps = turns * n

    def at(i, r, y=0):
        t = a0 + tau * (i - steps) / n
        return (cx + r * cos(t), low + (top - low) * i / steps + y, cz + r * sin(t))
    for i in range(steps):
        p = [at(i, ri), at(i + 1, ri), at(i + 1, ro), at(i, ro)]
        k.face(p, '8f8d86', (0, 1, 0), vary=.03)
        k.face([(q[0], q[1] - .5, q[2]) for q in p], '5f5e5a', (0, -1, 0))
        m = at(i + .5, 1)
        out = (m[0] - cx, 0, m[2] - cz)
        for r, s in ((ro, 1), (ri, -1)):
            for sgn, c in ((s, 'bdbab0'), (-s, 'a5a299')):
                k.face([at(i, r, -.6 if sgn == s else 0), at(i + 1, r, -.6 if sgn == s else 0), at(i + 1, r, 1), at(i, r, 1)], c, (out[0] * sgn, 0, out[2] * sgn))
    for i in range(4):
        t = tau * i / 4
        k.post(cx + (ri - .1) * cos(t), cz + (ri - .1) * sin(t), .35, -4, top - .4, 'a9a69c', 6, False)
    x, z = cx + (ro + ri) / 2 * cos(a0), cz + (ro + ri) / 2 * sin(a0)
    # Straight bridge back to the deck corner.
    a, b, w = (x, z), (E - .3, N + 6), 2.2
    d = hypot(b[0] - a[0], b[1] - a[1])
    nx, nz = -(b[1] - a[1]) / d * w, (b[0] - a[0]) / d * w
    q = [(a[0] + nx, top, a[1] + nz), (b[0] + nx, top, b[1] + nz), (b[0] - nx, top, b[1] - nz), (a[0] - nx, top, a[1] - nz)]
    k.face(q, '8f8d86', (0, 1, 0))
    k.face([(v[0], v[1] - .7, v[2]) for v in q], '5f5e5a', (0, -1, 0))
    for (u, v), s in (((q[0], q[1]), 1), ((q[3], q[2]), -1)):
        for g in (s, -s):
            k.face([(u[0], top - .7, u[2]), (v[0], top - .7, v[2]), (v[0], top + 1, v[2]), (u[0], top + 1, u[2])], 'bdbab0', (nx * g, 0, nz * g))
    px, pz = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2
    k.post(px, pz, .5, -3, top - .6, 'a9a69c', 8, False)
    k.wall(px - .5, px + .5, pz - .5, pz + .5, top + k.offset)


def main(output, offset):
    k = Terminal(offset)
    for wall in WALLS[1:3]:
        upper(k, *wall)
    parking(k)
    cinema(k)
    street(k, 'west', lambda i, n: i > n - 6)
    street(k, 'wing', lambda i, n: i % 2 == 0)
    with k.at(0, 0, 0, -offset):
        paths(k)
        frontage(k)
        entrance(k)
        north(k)
        yard(k)

    roof(k)
    car_ramp(k)
    k.bake(output)


if __name__ == '__main__':
    target, elevation = sys.argv[sys.argv.index('--') + 1:]
    main(target, float(elevation))
