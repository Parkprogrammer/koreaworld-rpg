"""Geodonsa temple site, Wonju: three storey pagoda, main hall footings with the
granite Buddha seat, the boulder wall with its old zelkova, and the Wongong
stele 110 m to the east.

python3 scripts/blender/gen_hero_ruin_wonju_geodonsaji.py
Game frame: metres, +Y up, front facing +Z, origin at the pagoda, y = 0 on the
temple court. The Ruin class is shared by the Beopcheonsa and Jinjeonsa models.
"""
import json
import struct
from math import cos, hypot, pi, sin, tau
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_cheorwon_labor_party_hq import ROOT, Sculpt, mix, noise, rgb, tone  # noqa: E402

GRANITE = ['a8a293', 'b2ab9b', '9c9687', 'aaa28f', 'b7b0a1']
RUBBLE = ['8d8778', '9a9384', '7e796c', 'a39b8a', '878073', '94897a']


class Ruin(Sculpt):
    """Sculpt with a movable frame and the stone carver's parts."""

    def __init__(self, name, seed=7, rough=.94):
        super().__init__(name, seed, rough)
        self.frame = (0, 0, 0, 0, 1)
        self.gain = 1

    def at(self, x=0, y=0, z=0, yaw=0, k=1):
        self.frame = (x, y, z, yaw, k)
        return self

    def face(self, points, color, glow=False, smooth=False):
        x, y, z, a, k = self.frame
        c, s = cos(a), sin(a)
        if not glow and self.gain != 1:
            # Overall exposure of the stone in full sun.
            many = not isinstance(color, str) and isinstance(color[0], (tuple, list, str))
            color = [tone(v, self.gain) for v in color] if many else tone(color, self.gain)
        super().face([(x + k * (p[0] * c + p[2] * s), y + k * p[1], z + k * (p[2] * c - p[0] * s)) for p in points],
                     color, glow, smooth)

    def pick(self, colors, vary=.08):
        return tone(self.rng.choice(colors), 1 + self.rng.uniform(-vary, vary))

    def save(self, lift=0):
        super().save(lift)
        path = ROOT / 'public/models/heroes' / f'{self.name}.glb'
        raw = path.read_bytes()
        n = struct.unpack('<I', raw[12:16])[0]
        doc = json.loads(raw[20:20 + n])
        for mat in doc['materials']:
            mat['doubleSided'] = True
        text = json.dumps(doc, separators=(',', ':')).encode()
        text += b' ' * (-len(text) % 4)
        rest = raw[20 + n:]
        path.write_bytes(struct.pack('<4sII', b'glTF', 2, 20 + len(text) + len(rest)) + struct.pack('<I4s', len(text), b'JSON') + text + rest)

    # Masonry

    def block(self, x0, x1, y0, y1, z0, z1, color, faces='snewt', low=.8, chip=.0):
        """Dressed block; the sides darken towards the foot."""
        c = tone(color, 1)
        d = tone(c, low)
        r = lambda: self.rng.uniform(-chip, chip) if chip else 0
        a, b, e, f = [(x0 + r(), y1 + r(), z1 + r()), (x1 + r(), y1 + r(), z1 + r()), (x1 + r(), y1 + r(), z0 + r()), (x0 + r(), y1 + r(), z0 + r())]
        g = [(x0, y0, z1), (x1, y0, z1), (x1, y0, z0), (x0, y0, z0)]
        t = [a, b, e, f]
        for key, i, j in (('s', 0, 1), ('e', 1, 2), ('n', 2, 3), ('w', 3, 0)):
            if key in faces:
                self.face([g[i], g[j], t[j], t[i]], [d, d, c, c])
        if 't' in faces:
            self.face(t, tone(c, 1.07))

    def tier(self, w, y0, y1, color, out=0, low=.8, cap=True, d=None):
        """Square course, optionally wider at the top."""
        d = d or w
        c = tone(color, 1)
        lo = [(-w / 2, d / 2), (w / 2, d / 2), (w / 2, -d / 2), (-w / 2, -d / 2)]
        hi = [(x + out * (1 if x > 0 else -1), z + out * (1 if z > 0 else -1)) for x, z in lo]
        for i in range(4):
            j = (i + 1) % 4
            k = tone(c, 1 + self.rng.uniform(-.05, .05))
            self.face([(lo[i][0], y0, lo[i][1]), (lo[j][0], y0, lo[j][1]), (hi[j][0], y1, hi[j][1]), (hi[i][0], y1, hi[i][1])],
                      [tone(k, low)] * 2 + [k] * 2)
        if cap:
            self.face([(x, y1, z) for x, z in hi], tone(c, 1.07))

    def rubble(self, a, b, y0, y1, big=.7, colors=RUBBLE, depth=.22, top=True, foot=None):
        """Dry stone wall face from a to b, outer side to the right of a -> b seen from above.
        y1 and foot may be functions of the distance along the wall."""
        L = hypot(b[0] - a[0], b[1] - a[1])
        ux, uz = (b[0] - a[0]) / L, (b[1] - a[1]) / L
        nx, nz = -uz, ux
        hi = y1 if callable(y1) else (lambda u: y1)
        p = lambda u, y, o: (a[0] + ux * u + nx * o, y, a[1] + uz * u + nz * o)
        n = max(1, round(L / 4))
        for i in range(n):
            u, v = L * i / n, L * (i + 1) / n
            self.face([p(u, y0, 0), p(v, y0, 0), p(v, hi(v) - .06, 0), p(u, hi(u) - .06, 0)], ['3d3a33'] * 2 + ['4e4a41'] * 2)
        y, row = y0, 0
        peak = max(hi(L * i / 12) for i in range(13))
        while y < peak - .08:
            h = min(peak - y, big * self.rng.uniform(.62, .95))
            if peak - y - h < big * .35:
                h = peak - y
            u = -self.rng.uniform(0, big * .5)
            while u < L:
                w = big * self.rng.uniform(.8, 1.9)
                lo, up = max(0, u), min(L, u + w)
                u += w
                m = (lo + up) / 2
                if up - lo < .12 or y > hi(m) - .1:
                    continue
                if foot and y + h < foot(m):
                    continue
                t = min(y + h, hi(m))
                g = .025
                o = depth * self.rng.uniform(.3, 1.0)
                c = self.pick(colors, .16)
                q = lambda a, b: self.rng.uniform(a, b)
                ring = [(lo + g + q(0, .12) * (up - lo), y + g), (up - g - q(0, .12) * (up - lo), y + g), (up - g, y + h * q(.4, .75)),
                        (up - g - q(.04, .2) * (up - lo), t - g), (lo + g + q(.0, .1) * (up - lo), t - g)]
                self.face([p(e, f, o * (.55 if i < 2 else 1)) for i, (e, f) in enumerate(ring)], [tone(c, k) for k in (.6, .66, .98, 1.12, 1.04)])
                if top and y + h > peak - .1:
                    self.face([p(lo + g, t - g, o * .8), p(up - g, t - g, o * .8), p(up - g, t, -.5), p(lo + g, t, -.5)], tone(c, 1.12))
            y += h
            row += 1

    def lawn(self, xs, zs, height, base=('66703f', '7f8250'), bare=None, skirt=0):
        def paint(x, y, z):
            c = mix(base[0], base[1], noise(x * .22, z * .22, 3) * .7 + noise(x * 1.1, z * 1.1, 5) * .45)
            c = mix(c, 'a08c67', max(0, noise(x * .16, z * .19, 9) - .62) * 1.5)
            if bare:
                c = mix(c, '9d8c6c', bare(x, z))
            return c
        self.ground(xs, zs, height, paint)
        if skirt:
            loop = [(x, zs[-1]) for x in xs] + [(xs[-1], z) for z in reversed(zs[:-1])] + [(x, zs[0]) for x in reversed(xs[:-1])] + [(xs[0], z) for z in zs[1:-1]]
            for p, q in zip(loop, loop[1:] + loop[:1]):
                self.face([(p[0], skirt, p[1]), (q[0], skirt, q[1]), (q[0], height(*q), q[1]), (p[0], height(*p), p[1])],
                          ['5e5a40'] * 2 + ['6c6d44'] * 2)

    def footing(self, x, z, r=.5, y=0, round_top=True):
        """Column base: a rough buried slab with a dressed round seat."""
        n = 5
        a = self.rng.random() * tau
        c = self.pick(GRANITE)
        out = [(x + r * self.rng.uniform(.85, 1.2) * sin(a + i * tau / n), z + r * self.rng.uniform(.85, 1.2) * cos(a + i * tau / n)) for i in range(n)]
        t = y + self.rng.uniform(.1, .17)
        for (p, q), (s, u) in zip(out, out[1:] + out[:1]):
            self.face([(p, y - .12, q), (s, y - .12, u), (x + (s - x) * .9, t, z + (u - z) * .9), (x + (p - x) * .9, t, z + (q - z) * .9)],
                      [tone(c, .55)] * 2 + [tone(c, .9)] * 2)
        self.face([(x + (p - x) * .9, t, z + (q - z) * .9) for p, q in out], tone(c, 1.05))
        if round_top:
            self.lathe(x, z, [(r * .64, t, tone(c, .6)), (r * .6, t + .07, tone(c, 1.12))], c, 6, False)

    # Carving

    def blob(self, x, y, z, rx, ry, rz, color, n=7, m=4, yaw=0, half=False):
        """Rounded mass. half keeps the +Z side only, for relief on a wall."""
        c, s = cos(yaw), sin(yaw)
        color = tone(color, self.rng.uniform(.95, 1.05))

        def at(px, py, pz):
            return (x + px * c + pz * s, y + py, z - px * s + pz * c)
        if half:
            rows = [(1, 0), (.8, .62), (.42, .92)] if n > 5 else [(1, 0), (.62, .85)]
            R = [[at(rx * k * cos(i * tau / n), ry * k * sin(i * tau / n), rz * d) for i in range(n)] for k, d in rows]
            shade = [tone(color, .58), tone(color, .95), tone(color, 1.12)][-len(rows):] if n > 5 else [tone(color, .58), tone(color, 1.1)]
            for j in range(len(R) - 1):
                for i in range(n):
                    e = (i + 1) % n
                    self.face([R[j][i], R[j][e], R[j + 1][e], R[j + 1][i]], [shade[j]] * 2 + [shade[j + 1]] * 2, smooth=True)
            self.face(R[-1], shade[-1])
            return
        R = []
        for j in range(m + 1):
            t = -pi / 2 + pi * j / m
            R.append([at(rx * cos(t) * sin(i * tau / n), ry * sin(t), rz * cos(t) * cos(i * tau / n)) for i in range(n)])
        sh = [tone(color, .55 + .55 * (j / m) ** .7) for j in range(m + 1)]
        for j in range(m):
            for i in range(n):
                e = (i + 1) % n
                q = [R[j][i], R[j][e], R[j + 1][e], R[j + 1][i]]
                k = [sh[j]] * 2 + [sh[j + 1]] * 2
                if j == 0:
                    q, k = [q[0], q[2], q[3]], [k[0], k[2], k[3]]
                elif j == m - 1:
                    q, k = q[:3], k[:3]
                self.face(q, k, smooth=True)

    def tube(self, path, radii, color, n=6):
        """Tapered round limb."""
        P = []
        for i, p in enumerate(path):
            a, b = path[max(0, i - 1)], path[min(len(path) - 1, i + 1)]
            d = [q - w for q, w in zip(b, a)]
            l = hypot(*d) or 1
            d = [v / l for v in d]
            up = (0, 1, 0) if abs(d[1]) < .9 else (1, 0, 0)
            s = (d[1] * up[2] - d[2] * up[1], d[2] * up[0] - d[0] * up[2], d[0] * up[1] - d[1] * up[0])
            l = hypot(*s)
            s = [v / l for v in s]
            u = (s[1] * d[2] - s[2] * d[1], s[2] * d[0] - s[0] * d[2], s[0] * d[1] - s[1] * d[0])
            P.append([tuple(p[e] + radii[i] * (s[e] * cos(k * tau / n) + u[e] * sin(k * tau / n)) for e in range(3)) for k in range(n)])
        c = tone(color, self.rng.uniform(.95, 1.05))
        sh = [tone(c, .82 + .3 * sin(k * tau / n)) for k in range(n)]
        for A, B in zip(P, P[1:]):
            for k in range(n):
                e = (k + 1) % n
                self.face([A[k], A[e], B[e], B[k]], [sh[k], sh[e], sh[e], sh[k]], smooth=True)
        self.face(P[-1], c)

    def zelkova(self, x, y, z, h, seed=3, spread=1.0, pads=22, leaf=('4a6033', '6f8246')):
        """Old spreading tree: buttressed trunk, forked limbs, leaf masses."""
        k = self.rng
        bark = '6f665a'
        rows = []
        for t, r in ((-.06, .13), (.0, .115), (.05, .078), (.14, .062), (.27, .058)):
            rows.append([(x + h * r * (1 + (.34 * (1 - t * 3.4)) * (noise(i * 1.3 + seed, 2) - .35)) * sin(i * tau / 11) + .02 * h * t * 3,
                          y + h * t, z + h * r * (1 + (.34 * (1 - t * 3.4)) * (noise(i * 1.3 + seed, 7) - .35)) * cos(i * tau / 11)) for i in range(11)])
        for A, B in zip(rows, rows[1:]):
            for i in range(11):
                e = (i + 1) % 11
                c = tone(bark, .7 + .6 * noise(i * 1.9, seed))
                self.face([A[i], A[e], B[e], B[i]], c, smooth=True)
        crown = []
        for i in range(8):
            a = i * tau / 8 + k.uniform(-.25, .25)
            r = h * spread * k.uniform(.26, .4)
            q = (x + r * sin(a), y + h * k.uniform(.52, .78), z + r * cos(a))
            mid = (x + r * .4 * sin(a + .2), y + h * .43, z + r * .4 * cos(a + .2))
            self.tube([(x + .02 * h * sin(a), y + h * .2, z + .02 * h * cos(a)), mid, q], [h * .034, h * .021, h * .007], bark, 5)
            crown.append(q)
        crown += [(x + h * .12 * sin(i * 2.4), y + h * (.76 + .05 * i), z + h * .12 * cos(i * 2.4)) for i in range(3)]
        while len(crown) < pads:
            a, r = k.random() * tau, h * spread * (.12 + .32 * k.random() ** .6)
            crown.append((x + r * sin(a), y + h * (.93 - .85 * (r / h / spread) ** 1.3 - .16 * k.random()), z + r * cos(a)))
        for q in crown:
            r = h * spread * k.uniform(.105, .155)
            green = mix(leaf[0], leaf[1], k.random())
            n, m = 7, 4
            R = []
            for j in range(m + 1):
                t = -pi / 2 + pi * j / m
                R.append([(q[0] + r * cos(t) * (.75 + .5 * k.random()) * sin((i + .5 * j) * tau / n), q[1] + r * .72 * sin(t) * (.85 + .3 * k.random()),
                           q[2] + r * cos(t) * (.75 + .5 * k.random()) * cos((i + .5 * j) * tau / n)) for i in range(n)])
            for j in range(m):
                for i in range(n):
                    e = (i + 1) % n
                    lo, up = (tone(green, .42 + .82 * v / m + .16 * k.random()) for v in (j, j + 1))
                    if j:
                        self.face([R[j][i], R[j][e], R[j + 1][i]], [lo, lo, up])
                    if j < m - 1:
                        self.face([R[j][e], R[j + 1][e], R[j + 1][i]], [lo, up, up])

    def eaves(self, w, y, h, neck, lift, thick, color, steps=5, tread=.07, inner=None):
        """Pagoda roof stone: stepped support, straight eave rising at the corners, curved top."""
        c = tone(color, 1)
        body = inner or neck
        for i in range(steps):
            s = body + (w - .30 * thick / .12 - body) * (.42 + .58 * i / max(1, steps - 1)) if steps > 1 else body
            s = min(s, w - .22)
            self.tier(s, y + i * tread, y + (i + 1) * tread, tone(c, .62 + .05 * i), low=.72, cap=False)
            if i:
                self.under(prev, s, y + i * tread, tone(c, .5))
            prev = s
        y0 = y + steps * tread
        n = 5
        curve = lambda t: abs(2 * t - 1) ** 2.6
        prof = [(1, 0), (1, thick), (.76, thick + (h - thick) * .30), (.5, thick + (h - thick) * .66), (neck / w, h)]
        for side in range(4):
            a = side * pi / 2
            ca, sa = cos(a), sin(a)

            def p(t, k):
                r, v = prof[k]
                u = (2 * t - 1) * w / 2 * r
                d = w / 2 * r
                q = y0 + v + lift * curve(t) * (1 if k < 2 else max(0, (r - .45) / .55) ** 1.4)
                return (u * ca + d * sa, q, d * ca - u * sa)
            for k in range(4):
                for i in range(n):
                    t0, t1 = i / n, (i + 1) / n
                    v = 1 + self.rng.uniform(-.05, .05) - .12 * (noise(i * .8 + side * 5, k + y) > .62)
                    lo = tone(c, (.82, 1.0, 1.02, 1.05)[k] * v)
                    hi = tone(c, (.98, 1.04, 1.06, .98)[k] * v)
                    self.face([p(t0, k), p(t1, k), p(t1, k + 1), p(t0, k + 1)], [lo, lo, hi, hi])
            # Soffit between the last step and the lifted eave.
            s = prev / 2
            for i in range(n):
                q = []
                for t in (i / n, (i + 1) / n):
                    u = (2 * t - 1) * s
                    q.append((u * ca + s * sa, y0, s * ca - u * sa))
                self.face([q[0], q[1], p((i + 1) / n, 0), p(i / n, 0)], [tone(c, .5)] * 2 + [tone(c, .62)] * 2)
        self.face([(-neck / 2, y0 + h, neck / 2), (neck / 2, y0 + h, neck / 2), (neck / 2, y0 + h, -neck / 2), (-neck / 2, y0 + h, -neck / 2)], c)
        return y0 + h

    def under(self, a, b, y, color):
        """Square ring facing down between two courses."""
        a, b = a / 2, b / 2
        for s in range(4):
            ca, sa = cos(s * pi / 2), sin(s * pi / 2)
            q = [(-a, a), (a, a), (b, b), (-b, b)]
            self.face([(u * ca + d * sa, y, d * ca - u * sa) for u, d in q], color)

    def bay(self, side, dist, fn):
        """Run fn with +Z out of one side of a square body."""
        x, y, z, a, k = self.frame
        b = side * pi / 2
        s, c = sin(b) * dist, cos(b) * dist
        self.frame = (x + k * (s * cos(a) + c * sin(a)), y, z + k * (c * cos(a) - s * sin(a)), a + b, k)
        fn(side)
        self.frame = (x, y, z, a, k)

    def pillars(self, w, y0, y1, color, us, pw=.14, relief=.028):
        """Engraved posts on the four faces of a square base stone."""
        def one(_):
            for u in us:
                x0, x1 = max(-w / 2, u - pw / 2), min(w / 2, u + pw / 2)
                self.block(x0, x1, y0, y1, 0, relief, self.pick([color], .04), 'swe', .85)
        self.bay_all(w / 2, one)

    def bay_all(self, dist, fn):
        for s in range(4):
            self.bay(s, dist, fn)

    # Turtle steles

    def turtle(self, w, l, h, grid='hex', color='a29b8b', neck=.9, reach=.75, up=.55, mouth_open=False):
        """Tortoise base with a dragon head towards +Z. w, l, h of the shell, base slab at y = 0."""
        c = color
        a, b = w / 2, l / 2
        top = lambda x, z: h * (.30 + .70 * max(0, 1 - (abs(x) / a) ** 2.3 - (abs(z) / b) ** 2.3) ** .55)
        n, rings = 18, [1, .97, .84, .62, .32, 0]
        P = []
        for r in rings:
            row = []
            for i in range(n):
                t = i * tau / n
                k = (abs(cos(t)) ** 2.6 + abs(sin(t)) ** 2.6) ** (-1 / 2.6)
                x, z = a * r * k * sin(t), b * r * k * cos(t)
                y = h * .12 if r == 1 else h * .2 if r == .97 else top(x * .985, z * .985)
                row.append((x, y, z))
            P.append(row)
        foot = [(x * .86, 0, z * .86) for x, _, z in P[0]]
        for i in range(n):
            e = (i + 1) % n
            self.face([foot[i], foot[e], P[0][e], P[0][i]], [tone(c, .42)] * 2 + [tone(c, .6)] * 2)
            for j in range(len(P) - 1):
                sh = [tone(c, v) for v in ((.95, .8, .6, .62, .65)[j], (.8, .6, .62, .65, .68)[j])]
                q = [P[j][i], P[j][e], P[j + 1][e], P[j + 1][i]]
                if j == len(P) - 2:
                    self.face(q[:3], [sh[0], sh[0], sh[1]], smooth=True)
                else:
                    self.face(q, [sh[0]] * 2 + [sh[1]] * 2, smooth=True)
        # Raised plates over a darker shell.
        s = w / (6.6 if grid == 'hex' else 8.2)
        for i in range(-6, 7):
            for j in range(-7, 8):
                if grid == 'hex':
                    x, z = i * s * .87, (j + (i % 2) * .5) * s
                    loop = [(x + s * .50 * cos(k * tau / 6), z + s * .50 * sin(k * tau / 6)) for k in range(6)]
                else:
                    x, z = i * s, j * s
                    loop = [(x - s * .44, z + s * .44), (x + s * .44, z + s * .44), (x + s * .44, z - s * .44), (x - s * .44, z - s * .44)]
                if (abs(x) / a) ** 2.3 + (abs(z) / b) ** 2.3 > .8:
                    continue
                f = lambda q, o: (q[0], top(*q) + o, q[1])
                v = self.pick([c], .07)
                m = [(x + (q[0] - x) * .74, z + (q[1] - z) * .74) for q in loop]
                for (p, q), (r, t) in zip(zip(loop, loop[1:] + loop[:1]), zip(m, m[1:] + m[:1])):
                    self.face([f(p, -.004), f(q, -.004), f(t, .04), f(r, .04)], [tone(v, .8)] * 2 + [tone(v, 1.14)] * 2)
                self.face([f(q, .022) for q in m], tone(v, .95))
                if grid == 'king' and abs(x) + abs(z) > .1:
                    # The character for king cut in every square plate.
                    for zz, u in ((-.2, .24), (0, .2), (.22, .28)):
                        self.face([f((x - u * s, z + (zz + .045) * s), .036), f((x + u * s, z + (zz + .045) * s), .036), f((x + u * s, z + (zz - .045) * s), .036), f((x - u * s, z + (zz - .045) * s), .036)], tone(v, 1.22))
                    self.face([f((x - .045 * s, z + .22 * s), .035), f((x + .045 * s, z + .22 * s), .035), f((x + .045 * s, z - .2 * s), .035), f((x - .045 * s, z - .2 * s), .035)], tone(v, 1.22))
                elif grid == 'hex':
                    self.blob(x, top(x, z) + .02, z, s * .17, .035, s * .17, tone(v, 1.12), 4, 2)
        # Four feet with claws and a curled tail.
        for sx in (-1, 1):
            for sz in (-1, 1):
                x, z = sx * a * .86, sz * b * .8
                self.blob(x, h * .15, z, w * .13, h * .2, w * .16, c, 7, 4)
                for k in (-1, 0, 1):
                    self.blob(x + k * w * .055 + sx * .02, h * .06, z + (w * .15 if sz > 0 else w * .1) + .02, w * .03, h * .07, w * .065, tone(c, 1.08), 4, 3)
        self.tube([(0, h * .22, -b * .95), (w * .08, h * .3, -b * 1.05), (w * .13, h * .16, -b * 1.08)], [w * .05, w * .04, w * .02], c)
        # Neck, scaled collar and dragon head.
        z0 = b * .86
        q = [(0, h * .3, z0 - .1), (0, h * .42 + up * .25, z0 + reach * .4), (0, h * .5 + up * .62, z0 + reach * .72), (0, h * .52 + up, z0 + reach * .86)]
        R = [w * .17, w * .135, w * .115, w * .11]
        self.tube(q, R, c, 10)
        for i in range(4):
            t = .14 + i * .2
            z, y = z0 + reach * .82 * t, h * .3 + (h * .22 + up * .8) * t
            r = w * (.165 - .05 * t)
            for s in (-1, 1):
                self.blob(s * r * .82, y + r * .1, z, r * .2, r * .34, r * .34, tone(c, 1.06), 4, 3)
        hx, hy, hz = q[-1]
        k = w * .115
        self.blob(0, hy + k * .35, hz + k * .25, k * 1.12, k * 1.0, k * 1.3, tone(c, 1.05), 9, 5)
        self.blob(0, hy + k * .28, hz + k * 1.65, k * .82, k * .5, k * .95, tone(c, 1.08), 8, 4)
        gap = k * (.62 if mouth_open else .42)
        self.blob(0, hy + k * .1 - gap, hz + k * 1.3, k * .66, k * .3, k * .95, tone(c, .95), 8, 4)
        for s in (-1, 1):
            self.blob(s * k * .62, hy + k * .82, hz + k * 1.0, k * .28, k * .26, k * .28, tone(c, 1.16), 6, 3)
            self.blob(s * k * .66, hy + k * .8, hz + k * 1.22, k * .12, k * .12, k * .12, '4f4a40', 5, 3)
            self.blob(s * k * .3, hy + k * .62, hz + k * 2.35, k * .17, k * .16, k * .16, tone(c, 1.14), 5, 3)
            self.tube([(s * k * .4, hy + k * 1.15, hz + k * .3), (s * k * .62, hy + k * 1.65, hz - k * .3), (s * k * .55, hy + k * 1.8, hz - k * .9)], [k * .2, k * .14, k * .05], tone(c, 1.1), 4)
            for t in range(3):
                self.tube([(s * k * .95, hy + k * (.55 - .4 * t), hz + k * .3), (s * k * 1.35, hy + k * (.75 - .5 * t), hz - k * .25), (s * k * 1.3, hy + k * (.95 - .55 * t), hz - k * .8)], [k * .2, k * .15, k * .03], tone(c, 1.04), 4)
            for t in range(4):
                self.blob(s * k * (.5 - .03 * t), hy + k * .02 - gap * .35, hz + k * (.9 + .35 * t), k * .07, k * .13, k * .08, 'c6bfae', 4, 2)
        return h, hy, hz

    def inscription(self, w, y0, y1, z, color, cols=20, rows=9):
        """Weathered columns of cut characters, as broken pale strokes."""
        for i in range(cols):
            x = -w / 2 + w * (i + .5) / cols
            y = y1
            while y > y0 + .05:
                l = self.rng.uniform(.6, 1.5) * (y1 - y0) / rows
                e = max(y0, y - l)
                if self.rng.random() < .86:
                    self.face([(x - w / cols * .2, e + .02, z), (x + w / cols * .2, e + .02, z), (x + w / cols * .2, y, z), (x - w / cols * .2, y, z)],
                              tone(color, self.rng.uniform(.9, 1.15)))
                y = e


def roof_cap(m, y, w, color):
    """Dew basin and bowl, the only finial parts that survive."""
    m.tier(w * .8, y, y + .07, color)
    m.tier(w, y + .07, y + .2, color)
    m.tier(w * 1.12, y + .2, y + .26, color)
    m.lathe(0, 0, [(.13, y + .26, tone(color, .6)), (.25, y + .33), (.28, y + .42), (.24, y + .52), (.08, y + .56)], color, 10)
    return y + .56


m = Ruin('ruin-wonju-geodonsaji', 25)
m.gain = .7
STELE = (116, 3.7, 8)


def pagoda():
    """5.4 m tower on a square three course platform."""
    m.at()
    # Earth filled platform with long dressed blocks and a short stair.
    half = 3.25
    for row, (y0, y1, o) in enumerate(((-.3, .3, .1), (.3, .62, .05), (.62, .95, 0))):
        def side(_):
            u = -half - o
            while u < half + o - .02:
                l = min(half + o - u, m.rng.uniform(1.2, 2.3))
                if half + o - u - l < .6:
                    l = half + o - u
                m.block(u + .012, u + l - .012, y0, y1 - .012, -.5, o, m.pick(GRANITE, .1), 'st', .72, .012)
                u += l
        m.bay_all(half, side)
    m.lawn([-2.8, -1.4, 0, 1.4, 2.8], [-2.8, -1.4, 0, 1.4, 2.8], lambda x, z: .94 + .12 * (1 - max(abs(x), abs(z)) / 2.8), ('8b8157', '9c8e68'))
    for i in range(3):
        m.block(-.75, .75, -.3, .3 + .22 * i, half + .1 + .3 * (2 - i), half + .4 + .3 * (2 - i), m.pick(GRANITE), 'sewt')
    m.at(0, 1.02, 0)
    g = 'aba491'
    # Two tier base.
    m.tier(3.0, -.2, .1, g)
    m.tier(2.78, .1, .22, g, -.03)
    m.tier(2.56, .22, .66, tone(g, .9), low=.86, cap=False)
    m.pillars(2.56, .22, .66, 'b3ac9b', [-1.21, -.42, .42, 1.21], .16)
    m.under(2.62, 2.86, .66, tone(g, .5))
    m.tier(2.86, .66, .78, g, cap=False)
    m.tier(2.86, .78, .84, g, -.22)
    m.tier(2.0, .84, .9, g)
    m.tier(1.94, .9, 1.74, tone(g, .92), low=.86, cap=False)
    m.pillars(1.94, .9, 1.74, 'b3ac9b', [-.9, 0, .9], .15)
    m.under(1.98, 2.2, 1.74, tone(g, .5))
    m.tier(2.2, 1.74, 1.86, g, cap=False)
    m.tier(2.2, 1.86, 1.91, g, -.2)
    m.tier(1.18, 1.91, 1.96, g)
    y = 1.96
    for w, h, roof, t in ((1.02, .82, 1.72, .115), (.88, .3, 1.5, .1), (.78, .28, 1.3, .09)):
        m.tier(w, y, y + h, tone(g, .97), low=.88, cap=False)
        m.pillars(w, y, y + h, 'b5ae9e', [-w / 2 + .06, w / 2 - .06], .12, .018)
        y = m.eaves(roof, y + h, .33, w * .86, .055, t, g, 5, .045, w)
    roof_cap(m, y, .5, g)
    # Carved offering stone in front, lotus in relief on its top.
    m.at(0, 0, 5.6)
    m.block(-.68, .68, -.2, .34, -.42, .42, 'b0a999')
    for s in (-1, 1):
        for i in range(3):
            m.blob((i - 1) * .42, .13, s * .42, .15, .08, .03, 'b9b2a2', 6, 3, 0 if s > 0 else pi, True)
    for i in range(8):
        a = i * tau / 8
        m.blob(.2 * sin(a), .345, .2 * cos(a), .075, .035, .11, 'bcb5a5', 6, 2, a)
    m.blob(0, .35, 0, .1, .05, .1, 'b9b2a2', 8, 2)


def hall():
    """Main hall floor: six by five column seats around the broken Buddha seat."""
    m.at(0, 0, -17.2)
    hw, hd, h = 11.4, 8.6, .85
    for s, w, d in ((0, hw, hd), (1, hd, hw), (2, hw, hd), (3, hd, hw)):
        def side(_, w=w):
            for y0, y1 in ((-.3, .42), (.42, h)):
                u = -w
                while u < w - .02:
                    l = min(w - u, m.rng.uniform(1.4, 2.9))
                    if w - u - l < .5:
                        l = w - u
                    if not (s == 0 and abs(u + l / 2) < .8 and y0 < 0):
                        m.block(u + .012, u + l - .012, y0, y1 - .01, -.45, m.rng.uniform(-.03, .03), m.pick(GRANITE, .13), 'st', .7, .015)
                    u += l
        m.bay(s, d, side)
    m.lawn([-11, -8.8, -6.6, -4.4, -2.2, 0, 2.2, 4.4, 6.6, 8.8, 11], [-8.2, -5.5, -2.8, 0, 2.8, 5.5, 8.2], lambda x, z: h - .02 + .06 * noise(x, z),
           bare=lambda x, z: .85 if hypot(x, z) < 3 else .35)
    for i in range(6):
        for j in range(5):
            if i in (2, 3) and j == 2:
                continue
            m.footing(-9 + 3.6 * i, -6.6 + 3.3 * j, .52 if i in (0, 5) or j in (0, 4) else .6, h)
    for x in (-3.6, 0, 3.6):
        for i in range(4):
            m.block(x - .95, x + .95, -.3, .2 + .2 * i, hd + .32 * (3 - i), hd + .32 * (4 - i), m.pick(GRANITE), 'sewt')
    # Two metre pedestal of stacked granite, worn and out of true.
    m.at(0, h, -17.2)
    g = 'a59c88'
    m.tier(2.9, -.1, .32, g)
    m.tier(2.5, .32, .5, tone(g, 1.05), -.12)
    m.tier(1.9, .5, 1.28, tone(g, .9), low=.75, cap=False)
    m.pillars(1.9, .5, 1.28, 'b1a996', [-.86, 0, .86], .2, .05)
    m.under(1.9, 2.5, 1.36, tone(g, .5))
    m.tier(1.95, 1.28, 1.5, tone(g, .95), .32)
    m.tier(2.6, 1.5, 1.76, g, .02)
    for s in range(4):
        def lotus(_):
            for i in range(5):
                m.blob(-.98 + .49 * i, 1.5, -.02, .24, .2, .1, 'b3ab98', 5, 3, 0, True)
        m.bay(s, 1.28, lotus)
    for x, z, k in ((-.5, .2, 1), (.55, -.3, .8), (.1, .5, .55)):
        m.rock((x, 1.74, z), (1.1 * k, .3 * k, .9 * k), g, 7, 2)


def lecture():
    """Lecture hall behind, with corridor and quarters seats in the grass."""
    m.at(0, 2.3, 0)
    m.lawn([-30, -24, -18, -12, -6, 0, 6, 12, 18], [-44, -40, -36, -32, -29.4], lambda x, z: .06 * noise(x, z))
    for i in range(7):
        for j in range(4):
            m.footing(-9.6 + 3.2 * i, -40.5 + 2.9 * j, .46, .03, j in (0, 3))
    for i in range(5):
        m.footing(-28 + 3 * i, -33, .4, .03, False)
        if i % 2:
            m.footing(-28 + 3 * i, -37, .4, .03, False)
    for x0, x1, y in ((-11, 11, .22),):
        for z in (-42, -30.4):
            u = x0
            while u < x1:
                l = m.rng.uniform(1.8, 3.2)
                m.block(u, min(x1, u + l) - .02, -.2, y, z - .16, z + .16, m.pick(GRANITE, .12), 'snt', .75, .015)
                u += l
    m.at()
    for a, b in ((-30, -1.6), (1.6, 18)):
        m.rubble((a, -29.2), (b, -29.2), -.05, 2.32, .95)
    for i in range(6):
        m.block(-1.6, 1.6, -.3, 2.3 / 6 * (i + 1), -29.2 + .34 * (5 - i), -29.2 + .34 * (6 - i), m.pick(GRANITE), 'sewt')
    m.rubble((-30, -44), (-30, -29.2), -2.4, 2.32, 1.3)


def court():
    """Temple court on the great boulder wall, 60 m long, with its central stair."""
    m.at()
    hall_box = lambda x, z: abs(x) < 11 and -25.6 < z < -8.8
    xs = [-30, -26, -21, -16, -11, -6, -3, 0, 3, 6, 11, 18]
    zs = [-29.3, -25, -20, -14, -8.8, -4, 0, 4, 8, 12, 16, 20, 24]
    path = lambda x, z: .9 if abs(x) < 2 and z > 3 else .12
    m.lawn(xs, zs, lambda x, z: -.02 + .07 * noise(x * .5, z * .5) if z < 23 else 0, bare=path)
    top = lambda u: -.0 + .16 * noise(u * .4, 3)
    for a, b in ((-30, -2.3), (2.3, 19)):
        m.rubble((a, 24.2), (b, 24.2), -5.9, .08, 1.42, depth=.34)
    m.rubble((-30.2, -29.2), (-30.2, 24.2), -4.9, .08, 2.1, depth=.3)
    m.rubble((19, 24.2), (19, 4), -5.9, .08, 1.9, depth=.3)
    # Stair of long stones between low cheek walls.
    n = 20
    for i in range(n):
        y = -5.0 + 5.0 * (i + 1) / n
        z = 24.0 + .36 * (n - 1 - i)
        m.block(-2.1, 0.04 + m.rng.uniform(-.3, .3), y - .3, y, z, z + .38, m.pick(GRANITE, .12), 'st', .7)
        m.block(0.0, 2.1, y - .3, y - .004, z, z + .38, m.pick(GRANITE, .12), 'st', .7)
    for s in (-1, 1):
        x = s * 2.32
        for i in range(10):
            z0, z1 = 23.8 + .78 * i, 23.8 + .78 * (i + 1)
            y0, y1 = .16 - .54 * i, .16 - .54 * (i + 1)
            c = m.pick(GRANITE, .1)
            for q in (-1, 1):
                e = x + q * .24
                m.face([(e, y0 - 2.2, z0), (e, y1 - 2.2, z1), (e, y1, z1), (e, y0, z0)], [tone(c, .6)] * 2 + [c] * 2)
            m.face([(x - .24, y0, z0), (x + .24, y0, z0), (x + .24, y1, z1), (x - .24, y1, z1)], tone(c, 1.08))
        m.block(x - .24, x + .24, -7, -5.24, 31.5, 31.7, m.pick(GRANITE), 's')
    # Middle gate and corridor seats along the wall.
    for i in range(4):
        for j in range(3):
            m.footing(-4.8 + 3.2 * i, 15.2 + 2.6 * j, .48, .02)
    for i in range(5):
        for x in (-24.5, -21.2):
            m.footing(x, -20 + 6.2 * i, .42, .02, False)
        if i < 5:
            for x in (13.4, 16.6):
                m.footing(x, -14 + 6.2 * i, .42, .02, False)
    # Carved stones gathered from the site.
    for i in range(10):
        x, z = -27.5 + 1.3 * (i % 5), 8.5 + 1.5 * (i // 5)
        if i % 3 == 0:
            m.lathe(x, z, [(.44, -.05), (.44, .2), (.3, .34)], m.pick(GRANITE), 7, False)
        else:
            w, h, d = m.rng.uniform(.7, 1.05), m.rng.uniform(.25, .55), m.rng.uniform(.4, .7)
            m.block(x - w / 2, x + w / 2, -.05, h, z - d / 2, z + d / 2, m.pick(GRANITE, .14), chip=.05)
    # Information board without lettering.
    for x in (6.4, 8.0):
        m.block(x - .05, x + .05, -.1, 1.0, 19.6, 19.7, '5b4a3a')
    m.face([(6.2, .85, 20.0), (8.2, .85, 20.0), (8.2, 1.3, 19.3), (6.2, 1.3, 19.3)], 'c9c5b6')
    m.face([(6.35, .895, 19.96), (8.05, .895, 19.96), (8.05, 1.27, 19.37), (6.35, 1.27, 19.37)], '6f7568')
    m.zelkova(-26, -.35, 20.2, 17.5, 5, 1.15, 13)
    # Boulders gripped by the roots at the wall corner.
    for x, z, k in ((-28.6, 23.2, 1.5), (-25.8, 24.0, 1.8), (-23.4, 23.0, 1.3), (-29.2, 19.6, 1.4)):
        m.rock((x, -1.2, z), (k * 1.5, k, k * 1.2), m.pick(RUBBLE), 7, 2)


def stele():
    """Wongong national preceptor stele: half round shell, closed mouth, cloud crown with dragons."""
    x, y, z = STELE
    yaw = .0
    m.at(x, y, z, yaw)
    w = 4.4
    m.lawn([-w, -2.2, 0, 2.2, w], [-w, -2.2, 0, 2.2, w], lambda a, b: .0 if max(abs(a), abs(b)) > 4 else .1)
    corners = [(-w, w), (w, w), (w, -w), (-w, -w)]
    for a, b in zip(corners, corners[1:] + corners[:1]):
        m.rubble(a, b, -4.4 if b[1] > 0 else -2.2, .06, 1.15)
    for i in range(5):
        m.block(-1.1, 1.1, -3.2, -.32 * i, 4.4 + .36 * i, 4.4 + .36 * (i + 1), m.pick(GRANITE), 'sewt')
    # Low steel fence, open at the stair.
    e = 3.5
    ps = [(-1.2, e), (-e, e), (-e, 0), (-e, -e), (0, -e), (e, -e), (e, 0), (e, e), (1.2, e)]
    for a, b in ps:
        m.block(a - .06, a + .06, .05, .95, b - .06, b + .06, '4b4f48')
    for p, q in zip(ps, ps[1:]):
        for h in (.5, .88):
            m.tube([(p[0], h, p[1]), (q[0], h, q[1])], [.022, .022], '565b52', 3)
    m.at(x, y + .1, z, yaw)
    g = 'a79f8d'
    m.block(-1.32, 1.32, -.1, .24, -1.75, 1.85, tone(g, .95), chip=.02)
    m.block(-1.2, 1.2, .24, .34, -1.6, 1.7, g)
    m.at(x, y + .42, z - .05, yaw)
    m.turtle(2.15, 2.75, 1.0, 'hex', g, reach=.6, up=.42)
    # Block that carries the slab, with panelled sides and a bud in each niche.
    m.at(x, y + .42, z - .05, yaw)
    m.block(-.82, .82, .82, 1.26, -.38, .38, 'aca493')
    for s in (0, 2):
        def niches(_):
            for i in range(3):
                u = -.52 + .52 * i
                m.face([(u - .21, .92, .004), (u + .21, .92, .004), (u + .21, 1.08, .004), (u + .1, 1.19, .004), (u - .1, 1.19, .004), (u - .21, 1.08, .004)], '777163')
                m.blob(u, 1.03, 0, .055, .09, .04, 'b9b1a0', 6, 3, 0, True)
        m.bay(s, .381, niches)
    y0, y1, t = 1.26, 3.73, .135
    m.block(-.63, .63, y0, y1, -t, t, '55565a', low=.9)
    for s in (0, 2):
        def text(_):
            m.inscription(1.1, y0 + .1, y1 - .42, .004, '66686c', 15, 4)
            m.inscription(.42, y1 - .36, y1 - .1, .004, '8a8c8f', 4, 1)
        m.bay(s, t, text)
    # Crown stone: cloud block, vertical lines below, nine small dragons.
    b = 'a69e8c'
    m.tier(1.36, y1, y1 + .12, tone(b, .9), .06, d=.56, cap=False)
    for i in range(13):
        u = -.66 + 1.32 * (i + .5) / 13
        for s in (-1, 1):
            m.block(u - .02, u + .02, y1 + .02, y1 + .11, min(s * .3, s * .345), max(s * .3, s * .345), 'bab2a1', 's' if s > 0 else 'n')
    m.tier(1.5, y1 + .12, y1 + .72, tone(b, .82), -.12, d=.66)
    for i in range(13):
        u, v, s = m.rng.uniform(-.68, .68), m.rng.uniform(.16, .7), m.rng.choice((-1, 1))
        m.blob(u * (1.06 - .16 * v), y1 + v, s * (.36 - .13 * v), .12, .075, .09, m.pick(['b0a896', 'a39b8a', 'bab29f']), 5, 3, 0 if s > 0 else pi, True)
    for s in (-1, 1):
        for i in range(4):
            m.blob(s * (.75 - .03 * i), y1 + .2 + .13 * i, m.rng.uniform(-.2, .2), .09, .085, .12, 'aea695', 5, 3)

    def dragon(u, v, s, side):
        p = [(u + side * (.40 - .8 * i / 9), y1 + v + .12 * sin(i * 1.15), s * (.42 - .12 * v + .02 * sin(i * 2))) for i in range(10)]
        m.tube(p, [.02] + [.05] * 7 + [.045, .04], 'b9b19f', 4)
        a, c, d = p[-1]
        m.blob(a - side * .06, c + .02, d + s * .03, .11, .075, .08, 'c0b8a6', 6, 3)
    dragon(-.3, .36, 1, 1)
    dragon(.3, .5, 1, -1)
    for u, v, q in ((-.35, .3, 1), (.35, .36, -1), (0, .54, 1)):
        dragon(u, v, -1, q)
    for s in (-1, 1):
        m.tube([(s * .1, y1 + .72, -.1), (s * .3, y1 + .84, 0), (s * .45, y1 + .74, .08), (s * .62, y1 + .72, 0)], [.06, .07, .05, .02], 'b9b19f', 6)
        m.blob(s * .13, y1 + .84, .06, .09, .08, .12, 'c0b8a6', 7, 4)
    m.blob(0, y1 + .92, 0, .13, .15, .13, 'beb6a4', 9, 5)
    m.blob(0, y1 + 1.08, 0, .04, .07, .04, 'beb6a4', 6, 3)


if __name__ == '__main__':
    pagoda()
    hall()
    lecture()
    court()
    stele()
    m.save()
