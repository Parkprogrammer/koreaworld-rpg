"""Seoul Olympic Stadium (Jamsil) and Seoul World Cup Stadium (Sangam). One mesh, one material each.

python scripts/blender/gen_hero_stadiums.py jamsil-stadium|worldcup [out.glb]   (Blender 4.2+ as a module)
python scripts/blender/gen_hero_stadiums.py --walls   prints coll and plat for landmarks-meta.json

Plan: OpenStreetMap, ODbL. Jamsil: ways 1490290949, 1490290950 (outside), 1490290951 (roof opening),
988980366 (track), 408754531 (grass). World Cup: ways 168102974 (deck), 26314080 (roof),
168102971 (roof opening), 168102975 (pitch).
Published (Wikipedia): Jamsil has a concave concrete profile on 80 frames after a white porcelain
vase. The World Cup Stadium has 16 masts and a membrane roof after a shield kite and a soban table.
Every height, the rake of the stands, seat colours, mast length and night light are estimates.
Sangam dimensions: https://www.sisul.or.kr/open_content/worldcup/guidance/mainst.jsp
Roof, interior: https://www.sisul.or.kr/open_content/worldcup/introduce/history.jsp
Plan comparison: https://data.si.re.kr/photo/06m06002ac62100 (April 2019).
The ornaments, north steps, elevations, seating pattern and screen artwork are estimates.
No photographs, emblems or match-day advertisements in the asset.
Regenerate with Pillow >= 10.1, worldcup --site and node scripts/fit-worldcup.mjs.
"""
import math
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

sys.path.insert(0, str(Path(__file__).resolve().parent))
from hero_pbr import ROOT, Atlas, Model, export, noise, rgb

TAU = math.tau
rng = np.random.default_rng(1988)


def concrete(r, tone, grain=.02, stain=.14, run=7):
    r.fill(tone, .85)
    h, w = r.color.shape[:2]
    r.shade(1+stain*(noise(rng, h, w, 90)-.5)+stain*1.2*(noise(rng, h, w, 20, 3, (run, 1))-.5)
            + grain*rng.normal(0, 1, (h, w)).astype(np.float32))
    return r


def lines(r, axis, pitch, dark=.7, width=.03, depth=.01):
    q = (r.X if axis == 'x' else r.Y) % pitch
    px = r.px if axis == 'x' else r.py
    cut = np.minimum(q, pitch-q) < max(width/2, .55/px)
    r.color[cut] *= dark
    r.height[cut] -= depth


def cup_paint(a):
    """Two tiers of grey seats. Paint the tread, cast shadow, pan and rounded back separately."""
    r = a.region('seats', 0, 0, 512, 344, (20, 24)).fill('#787778', .88)
    x, y = r.X, r.Y
    dx, dy = abs(x % .50 - .25), y % .8
    seat = (x//.50).astype(int)
    row = (y//.8).astype(int)
    tone = rng.choice([.55, .74, .86, .97, 1.15, 1.32], (30, 40))[row, seat]
    aisle = abs(x-10) < .78
    r.shade(.38+.57*(dy/.8))
    shell = (dx < .224) & (dy > .12) & (dy < .77-1.6*dx**3) & ~aisle
    r.color[shell] = (rgb('#9298a0')*(tone*np.where(dy > .60, 1.25, .54+.49*dy))[..., None])[shell]
    r.height[shell] = np.where(dy > .61, .051, .018)[shell]
    step = np.where(y % .4 < .093, .6, 1.)
    r.color[aisle] = rgb('#c7beb1')*step[aisle, None]
    # Portal shadows in the aisle, pale cheeks, yellow stair nosings.
    r.paint(9.16, 0, 9.25, 24, '#d6b968')
    r.paint(10.75, 0, 10.84, 24, '#d6b968')
    r.paint(8.25, 6, 11.75, 10.4, '#d2cfc7', .14)
    r.paint(8.49, 6, 11.51, 10.13, '#161821', -.25)
    r.paint(9.46, 9.44, 10.54, 9.65, '#94c8bd')
    r.paint(8.13, 5.62, 11.87, 6.05, '#484d54')
    r.light(.32, '#f6faff')

    def sign(region, label, height, dx):
        # Pillow's built-in scalable font. Supersample including the letter spacing.
        font = ImageFont.load_default(size=height*3)
        mask = Image.new('L', (region.w*3, region.h*3))
        draw = ImageDraw.Draw(mask)
        width = sum(font.getlength(ch) for ch in label)+dx*3*(len(label)-1)
        x = (mask.width-width)/2
        for ch in label:
            draw.text((x, mask.height/2), ch, anchor='lm', font=font, fill=255, stroke_width=2)
            x += font.getlength(ch)+dx*3
        t = np.array(mask.resize((region.w, region.h), Image.Resampling.LANCZOS))/255
        region.color[:] = mix(region.color, rgb('#fafaf6'), t[..., None])
        region.height[:] = .08*t
        region.light(.26+.74*t)

    r = a.region('gate', 0, 344, 512, 48, (34, 2.7)).fill('#26333e', .36, .25)
    r.shade(.55+r.Y/3)
    sign(r, 'SEOUL WORLD CUP STADIUM', 28, 4)
    r = a.region('board', 0, 392, 184, 56, (24, 7)).fill('#05132a', .32)
    wave = r.Y-2.1*np.sin(r.X*.19)
    r.color += np.exp(-abs(wave)*.69)[..., None]*rgb('#1089af')
    r.color += np.exp(-abs(wave-1.2)*2)[..., None]*rgb('#226ab1')
    sign(r, 'SEOUL', 32, 6)
    r = a.region('lights', 184, 392, 328, 56, (10, 1.5)).fill('#343c43', .5)
    for i in range(12):
        for j in range(2):
            x, y = i*.82+.17, .14+j*.66
            r.paint(x, y, x+.65, y+.54, '#89959d', .04, .25, .18, '#a9bac3')
            r.paint(x+.04, y+.05, x+.61, y+.48, '#f7f8f5', .03, .16, 0., '#ffffff')
    # Continuous turf. The centre circle and other markings are added with the geometry.
    r = a.region('pitch', 512, 0, 512, 336, (117, 78)).fill('#538843', .96)
    stripes = np.sign(np.sin((r.X-58.5)*math.pi/5.25))
    cross = np.sign(np.sin((r.Y-39)*math.pi/5.67))
    grain = noise(rng, r.h, r.w, 64, 5)
    r.shade((1+.082*stripes+.027*cross)*(1+.26*(grain-.5)+.051*rng.normal(size=grain.shape)))
    # Darker runoff at the edges of the carpet.
    r.shade(.74+.26*np.clip(np.minimum(57-abs(r.X-58.5), 38-abs(r.Y-39))/4, 0, 1))
    r.shade(.90+.10*np.cos(r.X/117*math.pi*2-math.pi))
    a.region('apron', 960, 896, 64, 64, (1, 1)).fill('#355a38').light(.73, '#e4f6ff')


def jamsil_paint(a):
    # Seats: rows .8 m deep, seats .5 m wide, an aisle every 10 m, blocks in a few colours.
    r = a.region('seats', 0, 0, 512, 448, (30., 26.)).fill('#8d8a83', .8)
    colours = ['#3c5f8e', '#b4704a', '#4c7a62', '#b7a15e', '#8f4a46']
    row = (r.Y//.8).astype(int)
    seat = (r.X//.5).astype(int)
    block = (np.arange(12)[:, None]//4+np.arange(3)[None]) % 5
    shade = 1+rng.normal(0, .07, (40, 70))
    tone = np.array([rgb(c) for c in colours])
    pick = block[np.clip(row//3, 0, 11), np.clip((r.X//10).astype(int), 0, 2)]
    y, x = r.Y % .8, r.X % .5
    chair = (y > .28) & (y < .72) & (x > .05) & (x < .45)
    aisle = np.minimum(r.X % 10, 10-r.X % 10) < .6
    r.color[:] = np.where((chair & ~aisle)[..., None], tone[pick]*shade[np.clip(row, 0, 39), np.clip(seat, 0, 69)][..., None], r.color)
    r.color[(y < .12) & ~aisle] *= .55
    r.color[aisle & (y % .4 < .1)] *= .7
    r.height[:] = np.where(chair & ~aisle, .10*(y-.28)/.44, -.10*(y < .12))
    r.shade(1+.18*(noise(rng, *r.X.shape, 70)-.5))
    r.light(np.full(r.X.shape, .42), '#eef3ff')
    # Pitch with mown bands and white lines, long side along x.
    L, W = 116., 76.
    r = a.region('pitch', 512, 0, 512, 336, (L, W)).fill('#4d7a35', .95)
    r.shade((1+.10*np.sign(np.sin((r.X-L/2)*math.pi/5.25)))*(1+.16*(noise(rng, *r.X.shape, 60)-.5)+.03*rng.normal(0, 1, r.X.shape)))
    X, Y = np.abs(r.X-L/2), np.abs(r.Y-W/2)
    t = .16
    ink = np.zeros(X.shape, bool)
    for hx, hy, off in [(52.5, 34, 0), (16.5, 20.16, 1), (5.5, 9.16, 1)]:
        if off:
            u = 52.5-X
            ink |= ((np.abs(u-hx) < t) & (Y < hy)) | ((np.abs(Y-hy) < t) & (u > 0) & (u < hx))
        else:
            ink |= ((np.abs(X-hx) < t) & (Y < hy)) | ((np.abs(Y-hy) < t) & (X < hx))
    ink |= (X < t) & (Y < 34)
    ink |= np.abs(np.hypot(X, Y)-9.15) < t
    ink |= (np.abs(np.hypot(X-41.5, Y)-9.15) < t) & (X < 36)
    r.color[ink] = rgb('#e6eadf')
    r.light(np.full(X.shape, .62), '#f2f6ff')


def paint(cup):
    a = Atlas(1024, 1024, 4)
    (cup_paint if cup else jamsil_paint)(a)
    # The same strip holds lighting steelwork for Sangam and the track lanes for Jamsil.
    r = a.region('track', 512, 336, 512, 52, (60., 11.))
    if cup:
        r.fill('#202934', .48)
        # Paired chords and a repeated open-web frame along the lighting catwalk.
        for y in (.3, 1.8, 8.9, 10.3):
            r.paint(0, y, 60, y+.65, '#cad2d6', .09)
        for j in (1, -1):
            cut = abs((r.X/12+j*r.Y/15) % 1 - .5) < .035
            r.color[cut] = rgb('#b0bac2')
            r.height[cut] = .06
    else:
        r.fill('#a4513a', .9)
        r.shade(1+.12*(noise(rng, *r.X.shape, 30)-.5))
        for k in range(9):
            r.paint(0, .6+k*1.22, 60, .6+k*1.22+.14, '#e9e2da')
    r.light(np.full(r.X.shape, .55), '#f2f6ff')
    # Outside bay, two bays wide: open decks behind the frames, with rails, doors and strip lights.
    H = 30.
    r = concrete(a.region('bay', 0, 448, 384, 576, (20., H)), '#c9c4b8' if cup else '#cfcabd')
    decks = [(0, 5.2), (6.2, 11.2), (12.2, 17.2), (18.2, 23.2)] if not cup else [(0, 4.6), (5.6, 10.2), (11.2, 15.8)]
    for y0, y1 in decks:
        cut = r.rect(0, y0, 20, y1)
        t = (r.Y[cut]-y0)/(y1-y0)
        r.color[cut] = rgb('#6d6a63')*(.34+.42*(1-t))[..., None]
        r.height[cut] = -.25
        r.glow[cut] = rgb('#ffe3b4')*(.16+.42*t**2)[..., None]
        for x0 in np.arange(.6, 20, 5.):
            if rng.random() < .75:
                kind = rng.integers(0, 3)
                w = (1.8, 3.4, 2.6)[kind]
                r.paint(x0, y0, x0+w, y0+2.3, ('#3f5562', '#8b8478', '#2e3a40')[kind], -.3, .3 if kind != 1 else .8, 0,
                        ('#ffe9c4', '#4a4030', '#c9a873')[kind])
                r.paint(x0+w/2-.04, y0, x0+w/2+.04, y0+2.3, '#50575a', -.28, .5, .2, '#1b1712')
        if y0:
            r.paint(0, y0, 20, y0+1.05, '#b9b4a8' if not cup else '#8fa0a6', -.02, .75, 0, '#4c4538')
            r.color[r.rect(0, y0, 20, y0+.08)] *= .6
            r.color[r.rect(0, y0+.97, 20, y0+1.05)] *= 1.15
        r.color[r.rect(0, y1-.35, 20, y1)] *= .5
    r.shade(1-.3*np.exp(-r.Y/.5))
    solid = r.glow.sum(-1) == 0
    r.glow[solid] = (np.clip(r.color, 0, 1)*rgb('#ffeccf')*.34)[solid]
    # Precast frame, light from below.
    r = concrete(a.region('rib', 384, 448, 96, 576, (1.6, H)), '#e2ded3' if not cup else '#dcdad3', .012, .12, 9)
    lines(r, 'y', 3., .8, .03)
    r.light(.30+.62*np.exp(-r.Y/10), '#fff1d8' if not cup else '#e9f0ff')
    # Roof skin: folded sheet or coated fabric with radial seams.
    r = concrete(a.region('roof', 480, 448, 288, 288, (20., 24.)), '#e9e9e6' if cup else '#dad9d3', .008, .10, 3)
    r.rough[:] = .55
    lines(r, 'x', 2.5 if cup else 1.25, .86, .05, .03)
    lines(r, 'y', 6., .90, .05, .01)
    r.light(np.full(r.X.shape, .50) if cup else np.full(r.X.shape, .05), '#eaf2ff')
    # Underside with purlins and floodlit ribs.
    r = concrete(a.region('soffit', 768, 448, 252, 288, (20., 24.)), '#cfcfca' if cup else '#b9b6ac', .008, .08, 2)
    q = r.Y % 3.
    r.color[q < .28] = rgb('#8e9294')
    r.height[q < .28] = .2
    q = r.X % 5.
    r.color[q < .22] = rgb('#9b9fa0')
    r.shade(.86+.2*r.Y/24)
    r.light(np.full(r.X.shape, .62), '#f0f4ff')
    # Paving of the deck.
    r = concrete(a.region('paving', 480, 736, 288, 288, (12., 12.)), '#a8a298', .03, .16, 1)
    for i in range(12):
        for j in range(12):
            r.color[r.rect(i, j, i+1, j+1)] *= 1+rng.normal(0, .035)
    lines(r, 'x', 1., .75, .02, .006)
    lines(r, 'y', 1., .75, .02, .006)
    r.light(np.full(r.X.shape, .10), '#ffe9cf')
    # Retaining wall, plain concrete, steel, lamps, dark tunnel mouth.
    r = concrete(a.region('wall', 768, 736, 252, 160, (16., 8.)), '#b3ab9c')
    lines(r, 'x', 2., .72)
    lines(r, 'y', 1., .72)
    r.shade(1-.22*np.exp(-r.Y/.7))
    r.light(np.full(r.X.shape, .10), '#ffe9cf')
    r = concrete(a.region('steel', 768, 896, 64, 64, (2., 2.)), '#e4e7e8', .008, .10)
    r.rough[:] = .45
    r.light(np.full(r.X.shape, .55), '#e6f0ff')
    a.region('lamp', 832, 896, 64, 64, (1., 1.)).fill('#eef0ee', .4).glow[:] = 1.
    r = a.region('dark', 896, 896, 64, 64, (1., 1.)).fill('#2f2d2a', .9)
    r = a.region('glass', 768, 960, 252, 60, (12., 2.8)).fill('#36474f', .1)
    r.color[:] += (rgb('#7f96a0')-rgb('#36474f'))*(r.Y[..., None]/2.8)*.7
    r.glow[:] = rgb('#ffe6bf')*(.35+.25*r.Y/2.8)[..., None]
    for x in np.arange(0, 12.1, 1.5):
        r.paint(max(x-.05, 0), 0, x+.05, 2.8, '#7b8385', .03, .45, .3, '#141414')
    if cup:
        # The coated membrane has raised welds and a darker edge at each tension line.
        for key in ('roof', 'soffit'):
            r = a.regions[key]
            if key == 'soffit':
                for off in (0, 1):
                    chord = abs((r.X/5 + (-1)**off*r.Y/6) % 1 - .5)
                    r.color[chord < .022] *= .71
            else:
                r.shade(1.-.25*np.exp(-np.minimum(r.X, 20-r.X)/.4))
            r.glow[:] = 0
            r.light(.23 if key == 'roof' else .57, '#dbeaff')
    return a


# Plan loops: N points around, all sampled at the same directions from one centre.
class Plan:
    def __init__(self, angles, centre, turn):
        self.t, self.c = np.array(angles), np.array(centre, float)
        self.n = len(angles)
        self.dirs = np.stack([np.cos(self.t+turn), np.sin(self.t+turn)], 1)
        self.local = np.stack([np.cos(self.t), np.sin(self.t)], 1)

    def ellipse(self, a, b, k=2.):
        """a along the frame's x axis, b along its z axis. k above 2 squares the corners."""
        c, s = np.abs(self.local).T
        return self.c+self.dirs*((c/a)**k+(s/b)**k)[:, None]**(-1/k)

    def polygon(self, pts, scale=1.):
        p = np.array(pts, float)
        out = []
        for d in self.dirs:
            best = 0
            for a, b in zip(p, np.roll(p, -1, 0)):
                m = np.array([d, a-b]).T
                if abs(np.linalg.det(m)) < 1e-9:
                    continue
                r, s = np.linalg.solve(m, a-self.c)
                if -1e-6 <= s <= 1+1e-6:
                    best = max(best, r)
            out.append(self.c+d*best*scale)
        return np.array(out)


def mix(a, b, k):
    return a+(b-a)*k


def sweep(m, rings, region, facing, width, vs=(0, 1), shade=1., smooth=True, skip=()):
    """Closed band through rings of (loop, height). facing is 'out', 'in', 'up' or 'down'."""
    n = len(rings[0][0])
    y = [np.broadcast_to(np.asarray(h, float), n) for _, h in rings]
    pts = [np.stack([loop[:, 0], h, loop[:, 1]], 1) for (loop, _), h in zip(rings, y)]
    centre = pts[0].mean(0)
    shades = [shade]*len(rings) if np.isscalar(shade) else shade
    run = np.linalg.norm(np.roll(pts[-1], -1, 0)-pts[-1], axis=1)
    along = np.r_[0, np.cumsum(run)]
    repeat = max(1, round(along[-1]/width))
    along = along/along[-1]*repeat
    vs = np.linspace(vs[0], vs[1], len(rings)) if len(vs) != len(rings) else vs
    for j in range(len(rings)-1):
        p, q = pts[j], pts[j+1]
        tang = np.roll(p, -1, 0)-np.roll(p, 1, 0)
        norm = np.cross(tang, q-p)
        norm /= np.linalg.norm(norm, axis=1, keepdims=True)+1e-9
        want = {'up': [0, 1, 0], 'down': [0, -1, 0]}.get(facing)
        away = (p-centre)*[1, 0, 1]*(-1 if facing == 'in' else 1) if want is None else np.array(want, float)
        sign = np.sign((norm*away).sum(1))
        norm *= np.where(sign == 0, 1, sign)[:, None]
        for i in range(n):
            if i in skip:
                continue
            k = (i+1) % n
            u0, u1 = along[i], along[i+1]
            cuts = [u0]+[c for c in range(math.ceil(u0+1e-6), math.ceil(u1-1e-6))]+[u1]
            for a, b in zip(cuts, cuts[1:]):
                f, g = (a-u0)/(u1-u0), (b-u0)/(u1-u0)
                base = math.floor((a+b)/2)
                quad = [mix(p[i], p[k], f), mix(p[i], p[k], g), mix(q[i], q[k], g), mix(q[i], q[k], f)]
                uv = [(a-base, vs[j]), (b-base, vs[j]), (b-base, vs[j+1]), (a-base, vs[j+1])]
                nn = [mix(norm[i], norm[k], f), mix(norm[i], norm[k], g)]
                nn = [v/np.linalg.norm(v) for v in (nn[0], nn[1], nn[1], nn[0])]
                ss = [shades[j], shades[j], shades[j+1], shades[j+1]]
                if np.dot(np.cross(quad[1]-quad[0], quad[2]-quad[0])+np.cross(quad[2]-quad[0], quad[3]-quad[0]), nn[0]+nn[2]) < 0:
                    quad, uv, nn, ss = quad[::-1], uv[::-1], nn[::-1], ss[::-1]
                m.face(quad, region, uv, nn if smooth else None, ss)


def fan(m, loop, y, region, metres=12., shade=1.):
    """Flat ring centre in world tiles is not needed: cover a loop with a plain texel."""
    c = loop.mean(0)
    for i in range(len(loop)):
        a, b = loop[i], loop[(i+1) % len(loop)]
        m.flat([tuple(c), tuple(a), tuple(b)], y, region, [(.5, .5), (.3, .6), (.6, .6)], shade=shade)


def grass(m, centre, axis, half, y):
    """axis: direction of the long side in the x, z plane."""
    u = np.array([math.cos(axis), math.sin(axis)])
    v = np.array([-u[1], u[0]])
    c = np.array(centre)
    pts = [tuple(c+u*a*half[0]+v*b*half[1]) for a, b in [(-1, 1), (1, 1), (1, -1), (-1, -1)]]
    m.flat(pts, y, 'pitch', [(0, 0), (1, 0), (1, 1), (0, 1)])


def frame(m, foot, line, out_dir, width, region='rib', vs=(0, 1)):
    """A curved precast frame: section `width` across, following (loop offset, height) points."""
    side = np.array([-out_dir[1], out_dir[0]])*width/2
    for (o0, y0, d0), (o1, y1, d1) in zip(line, line[1:]):
        def q(o, y, s):
            x, z = foot+out_dir*o+side*s
            return x, y, z
        v0, v1 = max(0, y0+4)/46, (y1+4)/46
        for pts, u, sh in [([q(o0, y0, 1), q(o0, y0, -1), q(o1, y1, -1), q(o1, y1, 1)], (0, .5), 1.),
                           ([q(o0-d0, y0, 1), q(o0, y0, 1), q(o1, y1, 1), q(o1-d1, y1, 1)], (.5, .9), .92),
                           ([q(o0, y0, -1), q(o0-d0, y0, -1), q(o1-d1, y1, -1), q(o1, y1, -1)], (.5, .9), .92)]:
            p = np.array(pts)
            want = np.array([out_dir[0], 0, out_dir[1]]) if u[0] == 0 else np.array([side[0], 0, side[1]])*(1 if pts[1] == q(o0, y0, 1) else -1)
            uv = [(u[0], v0), (u[1], v0), (u[1], v1), (u[0], v1)]
            if np.dot(np.cross(p[1]-p[0], p[2]-p[0]), want) < 0:
                p, uv = p[::-1], uv[::-1]
            m.face(p, region, uv, shade=sh)


def jamsil(m):
    # Frame: z axis along the long side of the oval, 83.5 degrees from east towards south.
    turn = math.radians(83.5-90)
    P = Plan(np.arange(80)*TAU/80, (.5, 2.5), turn)
    track_in, track_out = P.ellipse(38, 85, 2.6), P.ellipse(50, 97, 2.6)
    toe = P.ellipse(60, 103, 2.3)
    # The rim dips towards the two ends, highest over the straights.
    lift = 3.2*np.abs(np.cos(P.t))**1.5
    fan(m, track_in, .28, 'dark', shade=1.)
    apron = P.ellipse(38, 85, 2.6)
    sweep(m, [(P.c+(apron-P.c)*.02, .30), (apron, .30)], 'track', 'up', 60, (.02, .02), shade=(.8, .8))
    grass(m, (-5.4, 7.1), math.radians(83.5), (55.4, 37.), .36)
    sweep(m, [(track_in, .33), (track_out, .33)], 'track', 'up', 60, (0, 1))
    sweep(m, [(track_out, .33), (toe, .33)], 'paving', 'up', 12, (0, .8))
    # Two tiers with a concourse wall between them.
    mid_in, mid_out = P.ellipse(82, 114), P.ellipse(83.5, 115.5)
    top = P.ellipse(110, 128)
    sweep(m, [(toe, .33), (toe, 2.4)], 'wall', 'in', 16, (0, .26))
    sweep(m, [(toe, 2.4), (mid_in, 12.5)], 'seats', 'up', 30, (0, .92), shade=(1, .8))
    sweep(m, [(mid_in, 12.5), (mid_in, 15.4)], 'glass', 'in', 12, shade=(.7, .6))
    sweep(m, [(mid_in, 15.4), (mid_in, 16.4)], 'wall', 'in', 16, (0, .125))
    sweep(m, [(mid_in, 16.4), (mid_out, 16.4)], 'paving', 'up', 12, (0, .12))
    sweep(m, [(mid_out, 16.4), (top, 31+lift)], 'seats', 'up', 30, (0, 1), shade=(.85, .5))
    sweep(m, [(top, 31+lift), (top, 35+lift)], 'wall', 'in', 16, (0, .5), shade=.45)
    # Cantilever roof, thicker at the back.
    inner, outer = P.ellipse(89.3, 113.5), P.ellipse(121.5, 135.8)
    crest = P.ellipse(117, 132.5)
    sweep(m, [(inner, 37.2+lift), (crest, 38.4+lift), (outer, 36.2+lift)], 'roof', 'up', 20, (0, .9, 1), shade=(1, 1, .96))
    sweep(m, [(inner, 36.4+lift), (inner, 37.2+lift)], 'steel', 'in', 8)
    sweep(m, [(inner, 36.4+lift), (top, 34.6+lift)], 'soffit', 'down', 20, (0, 1), shade=(.95, .6))
    sweep(m, [(outer, 34.8+lift), (outer, 36.2+lift)], 'roof', 'out', 20, (.1, .16))
    face = [(P.ellipse(103, 120), -4, 0), (P.ellipse(103.5, 120.4), 4, .1), (P.ellipse(105.5, 122.2), 12, .2),
            (P.ellipse(109.5, 125.4), 21, .3), (P.ellipse(114.5, 129.6), 30, .2)]
    sweep(m, [(p, y+lift*k*3*(y > 20)) for p, y, k in face]+[(P.ellipse(118, 132.6), 34.8+lift)], 'bay', 'out', 20,
          [max(0, y/H) for y, H in [(0, 30), (4, 30), (12, 30), (21, 30), (28, 30), (30, 30)]], shade=(.8, 1, 1, .95, .8, .6))
    sweep(m, [(P.ellipse(118, 132.6), 34.8+lift), (outer, 34.8+lift)], 'soffit', 'down', 20, (0, .12), shade=.7)
    # Lamps under the lip of the roof.
    lip = P.ellipse(91.5, 115.5)
    sweep(m, [(P.ellipse(91, 115), 36.25+lift), (lip, 36.2+lift)], 'lamp', 'down', 6)
    for i in range(80):
        out = P.dirs[i]
        g = P.ellipse(103, 120)[i]
        reach = lambda a, b: float(np.dot(P.ellipse(a, b)[i]-g, out))
        k = lift[i]
        line = [(reach(103, 120)+1.7, -4, 1.9), (reach(103.5, 120.4)+1.6, 4, 1.8), (reach(105.5, 122.2)+1.6, 12, 1.8),
                (reach(109.5, 125.4)+1.9, 21+k*.6, 2.1), (reach(114.5, 129.6)+2.3, 29.5+k*.8, 2.6), (reach(121.5, 135.8)-.3, 34.9+k, 3.6)]
        frame(m, g, line, out, 1.25)
    # Cauldron tower on the south side, plain, unlit. No games emblem.
    x, z = P.c+np.array([math.cos(math.radians(83.5)), math.sin(math.radians(83.5))])*150
    m.lathe(x, z, [(2.6, -3), (1.7, 6), (1.5, 24), (2.6, 30), (4.4, 32.5), (4.6, 33.4), (3.9, 33.4)], 20, 'steel', repeat=3)
    fan(m, np.array([[x+3.9*math.sin(t), z+3.9*math.cos(t)] for t in np.arange(20)*TAU/20]), 33.2, 'dark')


ROOF = [(-88, -110), (-133, 53), (-104, 109), (27, 143), (77, 114), (122, -54), (92, -104), (-42, -140)]
OPEN = [(59, -58), (51, -67), (44, -75), (36, -81), (25, -86), (14, -89), (3, -90), (-7, -89), (-17, -87), (-25, -83), (-31, -81),
        (-69, 63), (-61, 73), (-53, 81), (-42, 88), (-32, 93), (-23, 95), (-11, 96), (-1, 95), (10, 92), (21, 86)]
DECK = [(136, 7), (130, -44), (110, -88), (94, -109), (51, -138), (16, -148), (-16, -150), (-55, -140), (-77, -126), (-117, -83),
        (-140, -36), (-145, 16), (-134, 66), (-122, 91), (-106, 113), (-82, 134), (-56, 149), (-30, 155), (-1, 156), (27, 150),
        (50, 139), (75, 121), (110, 83), (131, 33)]


# Across pitch, along pitch. The long axis points 15 degrees west of south.
CUP_C = np.array([-5.6, 2.2])
CUP_U = np.array([math.cos(math.pi/12), math.sin(math.pi/12)])
CUP_V = np.array([-CUP_U[1], CUP_U[0]])
FIELD = 1.4
TERRACE = 5.1
STAIR_Z, RUN, STEPS = -187., .52, 40
STAIR_Y, RISE = -1.6, (TERRACE+1.6)/STEPS
LANDING = STAIR_Z+RUN*STEPS


def at(x, z):
    return CUP_C+CUP_U*x+CUP_V*z


def pt(q, h):
    return q[0], h, q[1]


def field_detail(m, P, toe):
    # Join right at the touchline apron. A second plane under the grass breaks
    # through at long camera distances even with several centimetres of clearance.
    corners = [at(x, z) for x, z in [(-39, -58.5), (-39, 58.5), (39, 58.5), (39, -58.5)]]
    inside = P.polygon(corners)
    for q in corners:
        inside[np.argmin(np.linalg.norm(inside-q, axis=1))] = q
    for i in range(P.n):
        k = (i+1) % P.n
        m.flat([inside[i], inside[k], toe[k], toe[i]], FIELD, 'apron', shade=(1., 1., .62, .62))
    grass(m, CUP_C, math.radians(105), (58.5, 39), FIELD)

    # Subpixel geometry disappears from the air. Bake the same paint into the turf
    # for filtered coverage, keeping the crisp strip at foot level.
    turf = m.atlas.regions['pitch']
    mask = Image.new('L', (turf.w*6, turf.h*6))
    ink = ImageDraw.Draw(mask)

    def mark(points):
        m.flat([at(x, z) for x, z in points], FIELD+.014, 'lamp')
        poly = [((.5+z/117)*mask.width, (.5-x/78)*mask.height) for x, z in points]
        ink.polygon(poly, fill=255)
        ink.line(poly+poly[:1], fill=255, width=4)

    def line(x, z, w, length):
        mark([(x+i*w/2, z+j*length/2) for i, j in [(-1, -1), (-1, 1), (1, 1), (1, -1)]])

    def arc(x, z, r, a, b, count):
        def p(t, dr):
            return x+(r+dr)*math.cos(t), z+(r+dr)*math.sin(t)
        angles = np.linspace(a, b, count+1)
        for t, u in zip(angles, angles[1:]):
            mark([p(t, -.065), p(t, .065), p(u, .065), p(u, -.065)])

    line(0, 0, 68, .13)
    line(0, 0, .32, .32)
    arc(0, 0, 9.15, 0, TAU, 56)
    for s in (-1, 1):
        line(s*34, 0, .13, 105)
        line(0, s*52.5, 68, .13)
        line(0, s*41.5, .28, .28)
        angle = math.acos(5.5/9.15)
        arc(0, s*41.5, 9.15, -s*math.pi/2-angle, -s*math.pi/2+angle, 17)
        for length, width in [(16.5, 40.32), (5.5, 18.32)]:
            line(0, s*(52.5-length), width, .13)
            for side in (-1, 1):
                line(side*width/2, s*(52.5-length/2), .13, length)
        for side in (-1, 1):
            a = math.atan2(-s, -side)
            arc(34*side, 52.5*s, 1., a-math.pi/4, a+math.pi/4, 6)
            flag = at(34*side, 52.5*s)
            m.rod(pt(flag, FIELD), pt(flag, FIELD+1.55), .03, 'steel')
            m.wall(flag, flag+.4*CUP_U, FIELD+1.28, FIELD+1.55, 'lamp', shade=[(1, .38, .02)]*4)
            m.wall(flag+.4*CUP_U, flag, FIELD+1.28, FIELD+1.55, 'lamp', shade=[(1, .38, .02)]*4)

        def goal(x, y, d=0):
            return pt(at(x, s*(52.5+d)), y+FIELD)
        for side in (-1, 1):
            x = side*3.72
            m.rod(goal(x, 0), goal(x, 2.56), .069, 'steel', sides=6)
            m.rod(goal(x, .04), goal(x, .04, 2.45), .045, 'steel')
            m.rod(goal(x, 2.46), goal(x, 2.46, 1.86), .035, 'steel')
            m.rod(goal(x, .04, 2.45), goal(x, 2.46, 1.86), .04, 'steel')
        m.rod(goal(-3.76, 2.5), goal(3.76, 2.5), .069, 'steel', sides=6)
        # A coarse open net, so the back of the goal still shows the stand.
        for x in np.linspace(-3.72, 3.72, 25):
            m.rod(goal(x, 0, 2.45), goal(x, 2.46, 1.86), .014, 'steel', sides=3)
        for y in np.linspace(.06, 2.46, 9):
            z = 2.45-y*.24
            m.rod(goal(-3.72, y, z), goal(3.72, y, z), .014, 'steel', sides=3)
            for side in (-1, 1):
                m.rod(goal(side*3.72, y), goal(side*3.72, y, z), .014, 'steel', sides=3)

    coverage = np.array(mask.resize((turf.w, turf.h), Image.Resampling.BOX))/255.
    turf.color[:] = mix(turf.color, rgb('#eef2ea'), coverage[..., None])
    turf.light(1.05, '#ecf7ff')

    # Two low shelters on the west touchline and the central tunnel mouth.
    for s in (-1, 1):
        z = s*14
        m.box(at, -40.85, z, 1.85, FIELD, 2.28, 12, 'dark')
        m.box(at, -41.72, z, .14, 2.28, 3.43, 12, 'glass')
        m.box(at, -40.8, z, 2.15, 3.42, 3.62, 12, 'steel', bottom=True)
        for j in range(-6, 7, 3):
            m.rod(pt(at(-39.83, z+j), FIELD), pt(at(-39.83, z+j), 3.43), .064, 'steel')
        m.box(at, -43.95, s*3.1, 4.7, FIELD, 4.5, .25, 'wall', shade=.46)
    m.box(at, -43.93, 0, 4.8, 4.5, 4.8, 6.48, 'dark', bottom=True)
    m.wall(at(-43.75, 2.99), at(-43.75, -2.99), FIELD, 4.51, 'dark', shade=.14)


def north_gate(m):
    # The existing 36 m wide stair footprint bridges the ring road at the top.
    def span(z0, z1, y, material, shade=1., up=True):
        m.flat([at(x, z) for x, z in [(-18, z0), (-18, z1), (18, z1), (18, z0)]],
               y, material, up=up, shade=shade)

    for i in range(STEPS):
        z, y = STAIR_Z+RUN*i, STAIR_Y+RISE*i
        m.wall(at(18, z), at(-18, z), y, y+RISE, 'wall', v=(.2, .24), shade=.55)
        span(z, z+RUN, y+RISE, 'paving', (.97, .56, .56, .97))
    span(LANDING, -146, TERRACE+.018, 'paving')
    span(LANDING, -149, TERRACE-.65, 'wall', .48, up=False)
    m.wall(at(-18, LANDING), at(18, LANDING), -4, TERRACE-.65, 'wall')
    for s in (-1, 1):
        x = s*18
        m.wall(at(x, -149 if s > 0 else LANDING), at(x, LANDING if s > 0 else -149),
               TERRACE-.65, TERRACE, 'wall')
        cheek = [pt(at(x, STAIR_Z), -3), pt(at(x, LANDING), -3),
                 pt(at(x, LANDING), TERRACE+.16), pt(at(x, STAIR_Z), STAIR_Y+.16)]
        m.face(cheek[::-1] if s > 0 else cheek, 'wall')
    for x in np.linspace(-17.94, 17.94, 8):
        def hand(i, h):
            return pt(at(x, STAIR_Z+RUN*i), STAIR_Y+RISE*i+h)
        for h in (.54, 1.):
            m.rod(hand(0, h), hand(STEPS, h), .055, 'steel')
        for i in range(0, STEPS+1, 5):
            m.rod(hand(i, 0), hand(i, 1), .052, 'steel')
        if abs(x) > 17:
            for h in (.54, 1.):
                m.rod(hand(STEPS, h), pt(at(x, -146), TERRACE+h), .055, 'steel')
            for z in range(-165, -146, 3):
                m.rod(pt(at(x, z), TERRACE), pt(at(x, z), TERRACE+1), .05, 'steel')

    # North entrance, deep shade below the projecting fascia.
    for x in (-12, 0, 12):
        m.wall(at(x+6, -115), at(x-6, -115), TERRACE, 9.65, 'glass', shade=.58)
    for x in np.arange(-17.25, 18, 1.5):
        m.box(at, x, -115.18, .083, TERRACE, 9.62, .14, 'steel', sides='new', top=False, shade=.55)
    for y in (6.4, 8.34):
        m.box(at, 0, -115.25, 36., y, y+.08, .13, 'steel', sides='n', shade=.55)
    for x in range(-18, 19, 6):
        m.box(at, x, -117.3, .65, TERRACE, 10.1, .72, 'rib')
    m.box(at, 0, -117, 37, 9.65, 10.26, 7, 'steel', bottom=True, shade=.7)
    m.box(at, 0, -118.8, 35, 10.22, 13.04, .55, 'dark', sides='esw')
    m.wall(at(17.5, -119.075), at(-17.5, -119.075), 10.22, 13.04, 'gate')
    for x in (-12, -6, 0, 6, 12):
        m.box(at, x, -116.6, 4.9, 9.56, 9.66, .35, 'lamp', sides='', top=False, bottom=True)


def bowl(m, P, body):
    toe = P.ellipse(68, 44, 7)
    field_detail(m, P, toe)
    mid = mix(toe, body, .49)
    upper = mix(toe, body, .47)
    back = mix(toe, body, .965)
    sweep(m, [(toe, FIELD-.05), (toe, 2.55)], 'dark', 'in', 32)
    sweep(m, [(toe, 2.55), (mix(toe, mid, .54), 7.26), (mid, 12.4)],
          'seats', 'up', 20, (0, .54, 1), shade=(.95, .86, .48))
    sweep(m, [(mid, 12.4), (mid, 15.4)], 'glass', 'in', 12, shade=.66)
    sweep(m, [(mid, 15.4), (upper, 15.4)], 'dark', 'down', 34)
    sweep(m, [(upper, 15.4), (upper, 16.47)], 'rib', 'in', 20, (.44, .49))
    sweep(m, [(upper, 16.47), (mix(upper, back, .5), 22.3), (back, 29.3)],
          'seats', 'up', 20, (0, .5, 1), shade=(.9, .7, .39))
    sweep(m, [(back, 29.3), (back, 31.65)], 'dark', 'in', 32)
    # Freestanding video boards in the end stands, never a fictional match result.
    for s in (-1, 1):
        m.box(at, 0, s*101.1, 25.8, 24.05, 31.84, 1.65, 'dark', bottom=True)
        m.wall(at(12.4*s, 100.25*s), at(-12.4*s, 100.25*s), 24.47, 31.44, 'board')
        for x in (-9.6, 9.6):
            m.box(at, x, 101*s, .76, 21, 24.06, .85, 'steel', shade=.4)


def canopy(m, P, rim, edge, deck):
    # Eight samples per catenary, four strips from the lighting gantry to the outer hem.
    # A shallow valley down each bay, then a sharper fold over the radial truss.
    n = len(edge)
    bay = np.arange(n) % 8 / 8
    tension = (2*bay-1)**2
    top = []
    for t, y, lift in [(0, 35.8, 1.6), (.18, 36.65, 2.75), (.55, 35.8, 4.7),
                       (.84, 32.6, 4.7), (1, 30.5, 2.8)]:
        loop = mix(rim, edge, t)
        top.append(np.column_stack([loop[:, 0], y+lift*tension, loop[:, 1]]))

    # Smooth the stretched fabric between the sharp ridges. Keep two distinct normals
    # at each girder rather than interpolating through the fold.
    normals = []
    for i in range(0, n, 8):
        indices = np.arange(i, i+9) % n
        along, across = np.gradient(np.array(top)[:, indices], axis=(0, 1))
        ns = np.cross(across, along)
        normals.append(ns/np.linalg.norm(ns, axis=-1, keepdims=True))

    for j, (a, b) in enumerate(zip(top, top[1:])):
        for i in range(n):
            k = (i+1) % n
            u = bay[i]
            v, w = (0, .18, .55, .84)[j], (.18, .55, .84, 1)[j]
            uv = [(u, v), (u+.125, v), (u+.125, w), (u, w)]
            pts = np.array([a[i], a[k], b[k], b[i]])
            shade = [1-.22*tension[q] for q in (i, k, k, i)]
            ns, l = normals[i//8], i % 8
            nn = np.array([ns[j,l], ns[j,l+1], ns[j+1,l+1], ns[j+1,l]])
            m.face(pts, 'roof', uv, nn, shade)
            m.face(pts[::-1]-[0, .24, 0], 'soffit', uv[::-1], -nn[::-1], (1., .94, .84, .68)[j])
    for i in range(n):
        k = (i+1) % n
        def trim(row, a, b, y0, y1, region, shade):
            p, q = row[a], row[b]
            m.face([p-[0, y0, 0], q-[0, y0, 0], q-[0, y1, 0], p-[0, y1, 0]],
                   region, shade=shade)
        trim(top[-1], k, i, .62, -.08, 'steel', .83)
        trim(top[0], i, k, 1.62, -.24, 'track', .87)
        # Banks tilted towards the turf under the inner fascia.
        a, b = top[0][i], top[0][k]
        m.face([a-[0, 2.86, 0], b-[0, 2.86, 0],
                pt(rim[k]-P.dirs[k]*.7, b[1]-1.5), pt(rim[i]-P.dirs[i]*.7, a[1]-1.5)],
               'lights')

    def tube(a, b, size, shade=.86):
        m.rod(a, b, size, 'steel', sides=3, shade=shade)
    for i in range(0, n, 8):
        out = P.dirs[i]
        tangent = np.array([-out[1], out[0]])
        root = edge[i]-out*3.8
        head = edge[i]+out*2.
        # The twin legs and their large cross braces read against the sky from the plaza.
        for s in (-1, 1):
            p = root+s*1.6*tangent
            h = head+s*.84*tangent
            m.rod(pt(p, TERRACE), pt(h, 49.4), .59, 'steel', sides=5, end=.42)
            anchor = mix(edge[i], deck[i], .78)+s*tangent*4.1
            m.rod(pt(anchor, TERRACE), pt(anchor, TERRACE+1.3), .8, 'wall', sides=3)
            tube(pt(h, 48.6), pt(anchor, TERRACE+1.3), .13, .58)
            for j in (1, 2):
                tube(pt(h, 48.6), top[j][i]+[0, 2.5, 0], .12, .54)
        for j in range(6):
            t = .5+j*.098
            c, w = mix(root, head, t), tangent*(1.6-.76*t)
            y = mix(TERRACE, 49.4, t)
            tube(pt(c-w, y), pt(c+w, y), .23)
            if j < 5:
                sign = (-1)**j
                tube(pt(c+sign*w, y), pt(mix(root, head, t+.098)-sign*w, y+4.34), .155)
        tube(pt(root, TERRACE+.12), pt(edge[i]-out*13.8, 21.1), .48)
        # A raised bowstring girder with a triangular web above the fabric.
        chords = [row[i]+[0, h, 0] for row, h in zip(top, [0, 2.5, 2.5, 1.7, 0])]
        for j in range(4):
            tube(chords[j], chords[j+1], .33)
            tube(top[j][i], top[j+1][i], .25, .57)
            if j in (1, 2):
                valley = mix(top[j][i], top[j+1][i], .5)
                tube(chords[j], valley, .17)
                tube(valley, chords[j+1], .17)
            # Lower chord and vertical hangers from the underside of the membrane.
            tube(top[j][i]-[0, 2.24, 0], top[j+1][i]-[0, 2.24, 0], .27)
            tube(top[j][i]-[0, 2.24, 0], top[j+1][i], .14)


def worldcup(m):
    # One mast on each chamfer, four on each long edge and two on each end.
    half = [(109, 22), (109, 66), (89, 108), (35, 129),
            (-35, 129), (-89, 108), (-109, 66), (-109, 22)]
    ang = np.unwrap([math.atan2(z, x) for x, z in half+[(-x, -z) for x, z in half]])
    full = np.interp(np.arange(128)/8, np.arange(17), np.r_[ang, ang[0]+TAU])
    P = Plan(full-math.pi/2, CUP_C, math.radians(105))
    roof, opening, deck = P.polygon(ROOF), P.polygon(OPEN), P.polygon(DECK)
    canopy(m, P, opening, roof, deck)
    # The stands and the facade share a coarser ring below the membrane.
    P = Plan(P.t[::2], CUP_C, math.radians(105))
    deck = deck[::2]
    body = mix(CUP_C, roof[::2], .885)
    bowl(m, P, body)
    low = mix(CUP_C, body, .965)
    ring = mix(low, deck, .42)
    sweep(m, [(low, TERRACE), (ring, TERRACE), (deck, TERRACE)], 'paving', 'up', 16,
          shade=(.36, .93, 1))
    sweep(m, [(deck, -6.), (deck, TERRACE)], 'wall', 'out', 16)
    # Keep the north stair head open between its railings.
    skip = [i for i, q in enumerate(deck) if (q-CUP_C)@CUP_V < -140 and
            abs(((q+deck[(i+1) % len(deck)])/2-CUP_C)@CUP_U) < 20]
    for face in ('in', 'out'):
        ledge = deck if face == 'out' else deck-.2*P.dirs
        sweep(m, [(ledge, TERRACE), (ledge, TERRACE+1.02)], 'glass', face, 14,
              (.08, .45), skip=skip)
    sweep(m, [(low, TERRACE), (mix(CUP_C, body, .985), 15.6), (body, 21.2)],
          'bay', 'out', 20, (0, .35, .54), shade=(.86, .68, .42))
    # Raked concrete underside of the upper stand. Recessed clerestory below the eaves.
    cap = mix(CUP_C, body, 1.062)
    sweep(m, [(body, 21.2), (cap, 28.6)], 'wall', 'out', 11, shade=(.56, .92))
    sweep(m, [(cap, 28.6), (cap, 29.42)], 'steel', 'out', 12)
    sweep(m, [(body, 28.55), (body, 31.9)], 'glass', 'out', 15, shade=.43)
    # Overhanging lower balcony with a lit soffit and slender parapet.
    balcony = body+1.82*P.dirs
    sweep(m, [(mix(CUP_C, body, .975), 15.18), (balcony, 15.18)], 'wall', 'down', 25, shade=.48)
    sweep(m, [(balcony, 15.18), (balcony, 15.93)], 'rib', 'out', 20, (.23, .26))
    for i, out in enumerate(P.dirs):
        frame(m, low[i]+out*.8, [(0, TERRACE, 1.2), (3, 20.7, 1.8), (10.8, 29.4, 1.4)],
              out, 1.28 if i % 4 == 0 else .77)
    north_gate(m)


def walls(key):
    """Collision and walkways for landmarks-meta.json, in the game's axes."""
    cup = key == 'worldcup'
    P = Plan(np.arange(24)*TAU/24, (-5.6, 2.2) if cup else (.5, 2.5), math.radians(105 if cup else -6.5))
    if cup:
        toe, foot, deck = P.ellipse(68, 44, 7), mix(P.c, P.polygon(ROOF), .885*.975), P.polygon(DECK)
    else:
        toe, foot = P.ellipse(60, 103, 2.3), P.ellipse(105, 122)
    def rounded(value):
        # The shared landmark patches round-trip the catalogue with JS number formatting.
        v = round(float(value), 2)
        return int(v) if v.is_integer() else v

    def r(*points):
        return [[rounded(v) for v in q] for q in points]
    n = [(i, (i+1) % 24) for i in range(24)]
    # Jamsil allows low steps. Sangam has a pitch-side barrier right at the first row.
    start = toe if cup else mix(toe, foot, .3)
    out = {'coll': [{'pts': r(start[i], foot[i], foot[j], start[j]), 'h': 30} for i, j in n]}
    if cup:
        out['coll'] += [{'pts': r(foot[i], deck[i], deck[j], foot[j]), 'h': 5} for i, j in n]
        out['plat'] = [{'pts': r(foot[i], deck[i], deck[j], foot[j]), 'h': TERRACE} for i, j in n]

        def rect(z0, z1):
            return r(at(-18, z0), at(18, z0), at(18, z1), at(-18, z1))
        base = at(0, STAIR_Z)
        dx, dz = CUP_V*RISE/RUN
        out['plat'] += [
            {'pts': r(*toe), 'h': FIELD},
            {'pts': rect(STAIR_Z, LANDING),
             'slope': [STAIR_Y+RISE, dz, -base[1], dx, -base[0], RISE]},
            {'pts': rect(LANDING, -145), 'h': TERRACE},
        ]
        # A hollow span above the road, solid steps on its north side and glass at the gate.
        out['coll'] += [
            {'pts': rect(LANDING, -149), 'low': round(TERRACE-.65, 2), 'h': TERRACE},
            {'pts': rect(-115, -111), 'h': 9.65},
        ]
        for i in range(5, STEPS, 5):
            out['coll'].append({'pts': rect(STAIR_Z+i*RUN, STAIR_Z+(i+5)*RUN),
                                'h': round(STAIR_Y+i*RISE, 3)})
    return out


if __name__ == '__main__':
    if '--walls' in sys.argv:
        import json
        print(json.dumps({k: walls(k) for k in ('jamsil-stadium', 'worldcup')}))
        sys.exit()
    key = next(a for a in sys.argv[1:] if a in ('jamsil-stadium', 'worldcup'))
    out = next((Path(a).resolve() for a in sys.argv[1:] if a.endswith('.glb')), ROOT/'public/models/heroes'/(key+'.glb'))
    model = Model(paint(key == 'worldcup'))
    (worldcup if key == 'worldcup' else jamsil)(model)
    export(model, out, key.replace('-', '_'))
    if '--site' in sys.argv and key == 'worldcup':
        import json
        path = ROOT/'public/data/landmarks-meta.json'
        data = path.read_text()
        pos = data.index('{"id":"worldcup",')
        site, end = json.JSONDecoder().raw_decode(data, pos)
        site.update(walls(key), r=192, emissiveNight=1.75)
        path.write_text(data[:pos]+json.dumps(site, separators=(',', ':'), ensure_ascii=False)+data[end:])
