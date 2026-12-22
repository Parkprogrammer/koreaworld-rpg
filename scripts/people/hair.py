"""Hair for KO-OP people, grown as strips over an invented head.

Roots are spread over the scalp and combed along a flow (away from a parting, a crown, or towards a tie).
The hair lies on the skull, falls where the skull curves away, rests on shoulders, and is cut at a level like
at a barber. Strips gather into locks and carry fine painted strands that end at different heights.
Strips are stored in random order, so the first part of the triangle list is a thinner version of the same hair.
All units are metres, y up, z forward. Heights of a cut are measured from the eyes.
"""
import numpy as np
from scipy.ndimage import distance_transform_edt, gaussian_filter, map_coordinates
from scipy.spatial import cKDTree

# elevation of the hairline (degrees) by azimuth from the face (0) to the nape (180)
LINE_F = ([0, 25, 40, 50, 58, 66, 80, 92, 104, 111, 118, 128, 180], [41, 40, 37, 29, 13, -3, -13, 1, 1, -10, -26, -34, -39])
LINE_M = ([0, 22, 40, 50, 58, 66, 80, 92, 104, 111, 118, 128, 180], [43, 45, 42, 35, 18, 0, -15, 1, 1, -10, -27, -36, -40])
DOWN = np.array([0, -1., 0])
CROWN = np.array([.008, .085, -.052])        # the whorl, from the middle of the head


def unit(a):
    return a / np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-9)


def smooth(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


class Head:
    cover = None                              # share of the scalp a thinning style still covers, set while it grows

    def __init__(self, v, t, n, eye_y, solid_v, solid_n):
        """v, t, n: head skin (metres). solid_*: everything hair must stay outside of."""
        self.v, self.t = v, t
        cr = v[v[:, 1] > eye_y + .02]
        self.c = np.array([0, eye_y + .018, (cr[:, 2].min() + cr[:, 2].max()) / 2])
        self.top, self.eye = v[:, 1].max(), eye_y
        self.solid = solid_v, solid_n
        self.fields = {}

    def cast(self, d):
        """Where rays from the middle of the head leave the skin."""
        a, b, c = (self.v[self.t[:, i]] - self.c for i in range(3))
        e1, e2 = b - a, c - a
        out, nr = np.full((len(d), 3), np.nan), np.zeros((len(d), 3))
        for i, r in enumerate(d):
            p = np.cross(r, e2); det = (e1 * p).sum(1)
            det = np.where(abs(det) < 1e-12, 1e-12, det)
            u = -(a * p).sum(1) / det
            q = np.cross(-a, e1); w = (q @ r) / det; k = (e2 * q).sum(1) / det
            ok = (u >= -1e-6) & (w >= -1e-6) & (u + w <= 1 + 1e-6) & (k > 0)
            if ok.any():
                j = np.where(ok)[0][np.argmax(k[ok])]
                out[i] = self.c + r * k[j]; nr[i] = unit(np.cross(e1[j], e2[j]))
        nr *= np.sign((nr * d).sum(1, keepdims=True)) + (nr == 0).all(1, keepdims=True)
        return out, nr

    def angles(self, p):
        q = p - self.c
        return np.degrees(np.arctan2(q[:, 0], q[:, 2])), np.degrees(np.arctan2(q[:, 1], np.hypot(q[:, 0], q[:, 2])))

    def scalp(self, p, line, soft=5):
        az, el = self.angles(p)
        s = smooth(el - np.interp(abs(az), *line), -soft, soft)
        return s if Head.cover is None else s * np.clip(Head.cover(az, el), 0, 1)

    def field(self, close, step=.005):
        """Smooth distance to head and clothes on a grid. Gaps narrower than 2 * close (eye sockets, behind the
        ears, inside a collar) are filled, so hair passes over them without a kink."""
        if close not in self.fields:
            v, n = self.solid
            lo, hi = np.array([-.30, self.eye - .50, self.c[2] - .27]), np.array([.30, self.top + .10, self.c[2] + .27])
            size = np.ceil((hi - lo) / step).astype(int)
            g = np.stack(np.meshgrid(*[np.arange(s) for s in size], indexing='ij'), -1).reshape(-1, 3) * step + lo
            d, i = cKDTree(v).query(g, k=4, workers=2)
            w = 1 / (d + 1e-4); w /= w.sum(1, keepdims=True)
            s = ((g[:, None] - v[i]) * n[i]).sum(2); s = (s * w).sum(1)
            s = np.where(d[:, 0] > .012, np.copysign(d[:, 0], s), s).reshape(size)
            if close:
                filled = close - distance_transform_edt(s <= close) * step
                s = np.where((s <= close) & (filled < s - step), filled, s)
            s = gaussian_filter(s, 1.2 if close else .7)
            self.fields[close] = lo, step, np.stack([s, *np.gradient(s, step)])
        return self.fields[close]

    def dist(self, p, close=.02):
        """Distance to the solid and the way out of it."""
        lo, step, f = self.field(close); x = ((p - lo) / step).reshape(-1, 3).T
        d, *g = (map_coordinates(a, x, order=1, mode='nearest') for a in f)
        return d.reshape(p.shape[:-1]), unit(np.stack(g, 1)).reshape(p.shape)

    def push(self, p, off, close=.02):
        d, n = self.dist(p, close)
        return p + n * np.maximum(off - d, 0)[..., None]


# ---- growing

def roots(head, lay, line, R):
    """About lay['n'] even points on the part of the scalp this layer grows from."""
    if 'tie' in lay and lay['grow'] == 'tail':
        a, r = R.random(lay['n']) * 6.283, np.sqrt(R.random(lay['n'])) * lay.get('ring', .008)
        out = unit(lay['tie']); u = unit(np.cross(out, [0, 1, .01])); w = np.cross(out, u)
        p, _ = head.cast(out[None]); p = p + out * (lay['off'] + .004) + (u * np.cos(a)[:, None] + w * np.sin(a)[:, None]) * r[:, None]
        n = unit(out * .7 + (u * np.cos(a)[:, None] + w * np.sin(a)[:, None]) * lay.get('spread', .5)); m = np.where(R.random((len(p), 1)) < .5, 1, -1) if lay.get('sides') else 1
        return (p - head.c) * np.c_[m * np.ones((len(p), 1)), np.ones((len(p), 2))] + head.c, n * np.c_[m * np.ones((len(p), 1)), np.ones((len(p), 2))], np.full(len(p), 180.), np.zeros(len(p))
    k = lay['n'] * 4; turn = R.random() * 6
    for _ in range(2):                        # the second round has the right count
        i = np.arange(int(k)) + .5; y = 1 - 2 * i / int(k); a = i * 2.399963 + turn; r = np.sqrt(1 - y * y)
        d = np.stack([np.sin(a) * r, y, np.cos(a) * r], 1) + R.normal(size=(int(k), 3)) * .012; d = unit(d)
        az, el = np.degrees(np.arctan2(d[:, 0], d[:, 2])), np.degrees(np.arcsin(d[:, 1]))
        ok = el > np.interp(abs(az), *line) + lay.get('inset', 1) + lay.get('bare', 0) * smooth(-abs(az), -55, -35)
        if 'where' in lay: ok &= lay['where'](az, el, d)
        k = max(k * lay['n'] / max(ok.sum(), 1), 1)
        if k > 4e5: break
    p, n = head.cast(d[ok]); good = ~np.isnan(p[:, 0]) & ~((abs(p[:, 0]) > .082) & (el[ok] < 0))      # never on the ears
    return p[good], n[good], az[ok][good], el[ok][good]


def comb(head, lay, p, n, az, el, R, steps=72):
    """Walk every strand along the flow, over the skull and down. Returns the paths and how much of each is kept."""
    N = len(p); close = lay.get('close', .02)
    L = lay['len'](az, el) if callable(lay['len']) else np.full(N, float(lay['len']))
    L = np.maximum(L * (1 + (R.random(N) - .5) * lay.get('uneven', .15)), .003); h = L / steps
    off = lay['off'] * (1 + (R.random(N) - .5) * .35); stiff = lay.get('stiff', .02); hug = lay.get('hug', .5); rise = lay.get('rise', .025)
    stray = R.normal(size=(N, 3)) * lay.get('stray', .08); split = lay.get('split', 76) + R.normal(size=N) * 6
    flow = lay['flow']; q = p + n * .0008
    aim = flow(q - head.c, az, el); aim = unit(aim - n * (aim * n).sum(1, keepdims=True))
    dr = unit(aim + n * lay.get('lift', .3) + stray); path = [q]; s = np.zeros(N)
    for _ in range(steps):
        d, nn = head.dist(q, close)
        lie = smooth(nn[:, 1], *lay.get('fall', (-.2, .3))) * smooth(-d, -.06, -.03) * smooth(q[:, 1] - head.eye, *lay.get('free', (-.03, .03)))      # 1 on the skull, 0 where it hangs
        want = unit(flow(q - head.c, az, el) + stray) * lie[:, None] + (DOWN + stray * .5) * (1 - lie * (1 - lay.get('grav', .25)))[:, None]
        low = head.eye - q[:, 1]; beside = smooth(low, -.02, .10) * smooth(-low, -.30, -.22) * lay.get('part_ways', 1)          # over a shoulder hair goes to the front or the back, not down the arm
        want = want + np.stack([-np.sign(q[:, 0]) * smooth(abs(q[:, 0]) - .022 * (abs(az) < split), .075, .11) * .8, 0 * low, np.where(abs(az) < split, .75, -.75) * smooth(-abs(q[:, 2] - head.c[2] + .02), -.10, -.04)], 1) * beside[:, None]
        into = np.minimum((want * nn).sum(1), 0) * (d < off * 1.5 + .002); want = unit(want - nn * into[:, None])
        dr = unit(dr + (want - dr) * np.minimum(1, h / stiff)[:, None])
        new = q + dr * h[:, None]; s = s + h
        d, nn = head.dist(new, close); o = (off * np.clip(.12 + s / rise, 0, 1) + lay.get('clear', .012) * smooth(head.eye - new[:, 1], .07, .12) * (1 + smooth(head.c[2] - new[:, 2], -.02, .04))) * (lay['body'](new - head.c) if 'body' in lay else 1)
        new = new + nn * (np.maximum(o - d, 0) - np.maximum(d - o, 0) * lie * np.minimum(1, hug * h / .006) * (d < .05))[:, None]
        dr = unit(unit(new - q) + dr * .5); q = new; path.append(q)
    path = np.array(path); keep = np.full(N, 1.)
    if 'level' in lay:                        # the cut: every strand ends where it first drops below its level
        cut = head.eye + lay['level'](az, el) + R.normal(size=N) * lay.get('ragged', .008)
        below = path[..., 1] < cut; keep = np.where(below.any(0), np.maximum(below.argmax(0), 3) / steps, 1.)
    return path, keep


def pull(head, lay, p, n, az, el, R, steps=40):
    """Hair drawn tight over the head to a tie: great circles that end together."""
    f = np.linspace(0, 1, steps + 1)[:, None, None]; tie = lay['tie']; a, b = unit(p - head.c), unit(tie)
    if lay.get('sides'): b = np.where(p[:, :1] > 0, b, b * [-1, 1, 1])
    b = unit(b + R.normal(size=p.shape) * .035); w = np.arccos(np.clip((a * b).sum(-1, keepdims=True), -1, 1)) + 1e-6
    d = unit((np.sin((1 - f) * w) * a + np.sin(f * w) * b) / np.sin(w)); r = np.full(d.shape[:2], .16)
    # hair combed back keeps a slight sag instead of the shortest way
    d = unit(d + DOWN * (lay.get('sag', .08) * np.sin(f * np.pi) * np.minimum(w, 1)))
    off = lay['off'] * (1 + (R.random(len(p)) - .5) * .6) * np.clip(.1 + f[..., 0] * w[:, 0] * .1 / .02, 0, 1) * (1 + .5 * smooth(f[..., 0], .7, 1))
    for _ in range(14): r = r + off - head.dist(head.c + d * r[..., None], lay.get('close', .012))[0]
    return head.c + d * r[..., None], np.ones(len(p))


def coil(head, lay, R, steps=26):
    """Strands wound around a knot of hair."""
    N = lay['n']; out = unit(lay['tie']); u = unit(np.cross(out, [0, 1, .01])); w = np.cross(out, u); r = lay['r']
    p, _ = head.cast(out[None]); f = np.linspace(0, 1, steps + 1)[:, None]
    a = R.random(N) * 6.283 + f * R.uniform(2.4, 4.2, N); lat = R.uniform(-.7, 1.45, N) + R.uniform(-.6, .6, N) * (f - .5); size = r * (1 + (R.random(N) - .5) * .16)
    ring = u * np.cos(a)[..., None] + w * np.sin(a)[..., None]
    return p + out * (r * .62) + (ring * np.cos(lat)[..., None] + out * (np.sin(lat) * .8)[..., None]) * size[..., None], np.ones(N)


def at(path, t):
    """Points of every path at fractions t (rows, strands)."""
    x = np.clip(t, 0, 1) * (len(path) - 1); i = np.minimum(x.astype(int), len(path) - 2); k = (x - i)[..., None]; j = np.arange(path.shape[1])
    return path[i, j] * (1 - k) + path[i + 1, j] * k


def locks(path, lay, R):
    """Neighbours run together towards their ends."""
    N = path.shape[1]; k = max(2, N // lay.get('lock', 7)); lead = R.choice(N, k, replace=False); key = path[0] * .6 + path[-1] * .4
    _, near = cKDTree(key[lead]).query(key, k=2); own = lead[near[:, 0]]
    f = np.linspace(0, 1, len(path))[:, None, None]; g = lay.get('gather', .5) * R.uniform(.5, 1.2, N)[None, :, None]
    return path + (path[:, own] - path) * np.clip(g, 0, .95) * f ** 1.6, own


def relax(path, rounds=2):
    for _ in range(rounds): path[1:-1] = path[1:-1] * .5 + (path[:-2] + path[2:]) * .25
    return path


def shape(head, lay, path, keep, R):
    """Cut, gather, curl, then place more points where a strand bends."""
    M, N = 41, path.shape[1]; close = lay.get('close', .02); grown = lay['grow'] != 'coil'
    path = at(path, np.linspace(0, 1, M)[:, None] * keep); f = np.linspace(0, 1, M)[:, None]
    own = np.arange(N)
    if lay.get('gather', .5) and N > 20: path, own = locks(path, lay, R)
    L = np.linalg.norm(np.diff(path, axis=0), axis=2).sum(0); arc = f * L
    _, nn = head.dist(path, close); tg = unit(np.gradient(path, axis=0)); side = unit(np.cross(tg, nn))
    if 'turn' in lay:                         # ends bend in (> 0) or out over the last `turnFrom` metres
        x = np.clip(1 - (L - arc) / lay.get('turnFrom', .07), 0, 1); path = path - nn * (lay['turn'] * x ** 2)[..., None]
    if 'hook' in lay:                         # ends of a fringe swing back towards the middle
        x = np.clip(1 - (L - arc) / lay.get('turnFrom', .07), 0, 1); path[..., 0] -= np.sign(path[-1, :, 0]) * lay['hook'] * x ** 2 * smooth(path[-1, :, 2], head.c[2] + .03, head.c[2] + .06)
    if 'wave' in lay:                         # amplitude, wavelength, how round: a lock swings as one
        amp, wl, rnd = lay['wave']; ph = (R.random(N) * 6.283)[own] + R.normal(size=N) * .5; size = (R.uniform(.7, 1.3, N))[own]
        a = ph + arc / (wl * R.uniform(.8, 1.25, N)[own]) * 6.283; grow_ = amp * size * smooth(arc, *lay.get('waveFrom', (.02, .10)))
        path = path + side * (np.sin(a) * grow_)[..., None] + nn * ((np.cos(a) + 1) * grow_ * rnd)[..., None]
    if grown:
        path = relax(path, lay.get('calm', 4)); base = lay['off'] * np.clip(.1 + arc / .02, 0, 1) * .55 + lay.get('clear', .012) * smooth(head.eye - path[..., 1], .07, .12) * (1 + smooth(head.c[2] - path[..., 2], -.02, .04))
        for _ in range(2): path = relax(head.push(path, base, close), 1)
        path[1:] = head.push(path[1:], base[1:] * .8, close)
    seg = lay.get('seg', 12); bend = np.zeros((M, N)); t = unit(np.diff(path, axis=0)); bend[1:-1] = np.linalg.norm(np.diff(t, axis=0), axis=2)
    c = np.cumsum(1 / M + bend * lay.get('bends', .35), 0); c = (c - c[0]) / (c[-1] - c[0]); x = np.linspace(0, 1, seg + 1)
    k = np.stack([np.interp(x, c[:, i], f[:, 0]) for i in range(N)], 1)
    return at(path, k), k, L


def grow(head, st, seed=1):
    """One style to strips: returns v, n, uv, t, tangent, plus per vertex (root 0 .. tip 1, depth)."""
    R = np.random.default_rng(seed); line = st.get('hairline') or (LINE_M if st.get('line') == 'm' else LINE_F); Head.cover = st.get('cover'); strips = []
    for lay in filter(lambda x: x['n'], st['layers']):
        lay = {'grow': 'comb', **lay}; close = lay.get('close', .02)
        if lay['grow'] == 'coil': path, keep = coil(head, lay, R)
        else:
            p, n, az, el = roots(head, lay, line, R)
            path, keep = (pull if lay['grow'] == 'pull' else comb)(head, lay, p, n, az, el, R)
        pts, f, L = shape(head, lay, path, keep, R); S, N = f.shape
        nn = head.dist(pts, close)[1]; axis = head.c + [0, -.02, 0]; round_ = pts - axis; hang = smooth(head.eye + .04 - pts[..., 1], 0, .08)[..., None]; round_[..., 1] *= 1 - hang[..., 0]
        if lay['grow'] == 'coil': nn = round_ = pts - (path.mean((0, 1)) - unit(lay['tie']) * lay['r'] * .3); hang = 0
        nrm = unit(nn * (.5 - .45 * hang) + unit(round_) * (.5 + .45 * hang)); tg = unit(np.gradient(pts, axis=0)); side = unit(np.cross(tg, nrm)); side[0] = side[1]
        tilt = R.normal(size=N) * lay.get('tilt', .14) + (R.random(N) - .5) * lay.get('twist', .3) * f
        side, up = side * np.cos(tilt)[..., None] + nrm * np.sin(tilt)[..., None], nrm
        wid = lay['w'] * R.uniform(.7, 1.3, N) * (.6 + .4 * np.minimum(1, f * L / .012)) * (1 - lay.get('taper', .25) * f ** 2)
        tip = np.minimum(lay.get('tip', .07) * R.uniform(.6, 1.4, N), L * .75)             # the painted ends keep their length on long hair
        v = np.where(f * L < L - tip, .5 * f * L / np.maximum(L - tip, 1e-6), 1 - .5 * (L - f * L) / np.maximum(tip, 1e-6))
        col = R.integers(*lay.get('cols', (0, 4)), N); flip = R.choice([-1, 1], N); deep = lay.get('depth', 1.) * (1 - R.random(N) ** 2 * .38)
        arm = ((abs(pts[..., 0]) > .125) & (pts[..., 1] < head.eye - .13)).any(0)                      # nor over the arms
        face = ((abs(pts[..., 0]) < .058) & (abs(pts[..., 1] - head.eye + .055) < .04) & (pts[..., 2] > head.c[2] + .03)).any(0)     # nor across the eyes
        throat = arm | face | ((pts[..., 1] < head.eye - .095) & (abs(pts[..., 0]) < .045) & (pts[..., 2] > .02)).any(0)     # nothing hangs down the middle of the throat
        ends = np.array([-1, 1.])[None, None, :]
        P = pts[:, :, None] + side[:, :, None] * (wid[..., None] * ends / 2)[..., None]
        B = unit(nrm[:, :, None] + side[:, :, None] * (ends * .5)[..., None])
        U = np.stack([np.broadcast_to((col + .5)[None, :, None] / 8 + ends * flip[None, :, None] * .47 / 8, P.shape[:3]), np.broadcast_to(v[..., None], P.shape[:3])], -1)
        A = np.stack([np.broadcast_to(.035 + .965 * f[..., None], P.shape[:3]), np.broadcast_to(deep[None, :, None], P.shape[:3])], -1)
        T = np.broadcast_to(tg[:, :, None], P.shape)
        i = np.arange(S - 1)[:, None] * 2; quad = (i + np.array([0, 2, 1, 1, 2, 3])).reshape(-1, 3)
        if lay['grow'] in ('comb', 'pull') and 'inset' in lay:                              # fine strands along the edge, so the forehead has no steps
            if lay.get('sides'): wid = wid * (.4 + .6 * smooth(abs(p[:, 0]), .002, .02))
            P = pts[:, :, None] + side[:, :, None] * ((wid * (.4 + .6 * smooth(el - np.interp(abs(az), *line), 1, 14)))[..., None] * ends / 2)[..., None]
        rank = R.random(N) + lay.get('late', 0)
        strips += [(rank[j], [x[:, j].reshape(-1, x.shape[-1]) for x in (P, B, U, T, A)], quad) for j in np.where(~throat)[0]]
    strips.sort(key=lambda s: s[0]); base = np.cumsum([0] + [len(s[1][0]) for s in strips])
    v, n, uv, tan, depth = (np.concatenate([s[1][i] for s in strips]) for i in range(5)); t = np.concatenate([s[2] + b for s, b in zip(strips, base)])
    print(f'  {len(strips)} strips, {len(t)} triangles')
    return v, n, uv, t, tan, depth


def strand_atlas(size=1024, seed=3):
    """8 columns of fine strands, root at the top: 4 dense, 2 medium, 2 loose. L = tone, A = coverage.
    The upper half is full; below it strands end one by one in small uneven tufts."""
    R = np.random.default_rng(seed); W = H = size; cw = W // 8; tone, al = np.zeros((H, W)), np.zeros((H, W)); y = np.arange(H) / H
    for c in range(8):
        n = [270, 250, 230, 210, 105, 80, 30, 16][c]; tufts = R.random(9 if c < 6 else 5) * .84 + .08; late = R.uniform(-.12, .06, len(tufts))
        x0 = (np.arange(n) + R.random(n)) / n * .94 + .03; mean = R.normal(0, .05)
        for k in R.permutation(n):
            j = abs(tufts - x0[k]).argmin(); end = np.clip(1 - R.random() ** (1.15 if c < 4 else .9) * .5 + late[j], .5, 1); a, b, ph = R.normal(0, .012), R.normal(0, .06), R.random() * 6.28
            low = np.clip(y - .35, 0, 1) / .65
            x = np.clip(x0[k] + a * np.sin(y * 7 + ph) + b * low ** 2 + (tufts[j] - x0[k]) * .45 * low ** 1.5, .012, .988) * cw + c * cw
            wd = R.uniform(.55, 1.2) * (1 - .55 * np.clip((y - end + .3) / .3, 0, 1)); t = np.clip(R.normal(.60 + mean, .19), .15, 1) * (1 + .12 * np.sin(y * R.uniform(3, 9) + ph))
            fade = np.clip((end - y) / .10, 0, 1) ** .7 * np.clip(y / (.006 if c < 4 else .02), 0, 1)
            for o in (-1, 0, 1, 2):
                xi = np.floor(x).astype(int) + o; cov = np.clip(wd - abs(xi - x) + .15, 0, 1) * fade; ok = (xi >= c * cw) & (xi < (c + 1) * cw) & (cov > .02)
                yy, xx, cc = np.arange(H)[ok], xi[ok], cov[ok]; tone[yy, xx] = tone[yy, xx] * (1 - cc) + t[ok] * cc; al[yy, xx] = np.maximum(al[yy, xx], cc)
    # bleed tone outwards so mipmaps never pick up a dark rim
    m = gaussian_filter(al, 3) + 1e-4; fill = gaussian_filter(tone * al, 3) / m
    return np.where(al > .15, tone, fill), al


# ---- flows: the way hair is combed at a point q, measured from the middle of the head

def parted(x=0., front=0., back=.25):
    """Away from a parting that runs from the forehead to the crown. front > 0 combs the front forward, < 0 back."""
    a = np.array([x, .072])

    def flow(q, az, el):
        b = CROWN[[0, 2]]; t = np.clip(((q[:, [0, 2]] - a) @ (b - a)) / ((b - a) @ (b - a)), 0, 1)[:, None]
        away = q[:, [0, 2]] - (a + (b - a) * t); d = np.zeros_like(q); d[:, [0, 2]] = unit(away)
        d[:, 2] += front * smooth(q[:, 2], 0, .06) - back * smooth(-q[:, 2], -.08, 0)
        if front < .3: d[:, 2] -= .45 * smooth(q[:, 2], .062, .082)          # the first hair behind the forehead goes back before it falls
        d[:, 1] = -.15
        return d
    return flow


def from_crown(sweep=0., forward=1.2):
    """Out of the whorl in all directions, with the top combed forward and a little to one side."""
    def flow(q, az, el):
        d = q - CROWN; d[:, 1] = -.03; d = unit(d); k = smooth(q[:, 1], .035, .075) * smooth(q[:, 2], -.05, .0)
        turn = np.stack([-d[:, 2], d[:, 1] * 0, d[:, 0]], 1) * .35 * smooth(-np.linalg.norm(q - CROWN, axis=1), -.05, -.01)[:, None]     # the hair turns around the whorl
        front = np.stack([sweep + q[:, 0] * 3, q[:, 0] * 0 - .2, q[:, 0] * 0 + forward], 1)
        return (d + turn) * (1 - k)[:, None] + unit(front) * k[:, None]
    return flow


def towards(x, y, z):
    return lambda q, az, el: np.tile(unit(np.array([x, y, z], float)), (len(q), 1))


def near_part(x, wide):
    """Roots within `wide` of the parting or the whorl: this hair ends up on the outside."""
    a = np.array([x, .072]); b = CROWN[[0, 2]]

    def where(az, el, d):
        q = d[:, [0, 2]] * .095; t = np.clip(((q - a) @ (b - a)) / ((b - a) @ (b - a)), 0, 1)[:, None]
        return (np.linalg.norm(q - (a + (b - a) * t), axis=1) < wide) & (d[:, 1] > 0)
    return where


# ---- parts that several styles share

def baby(n=800, line=LINE_F, length=.022, flow=None, **more):
    """Short fine hairs along the edge of the scalp, so the hair does not start at a line."""
    edge = lambda az, el, d: (el < np.interp(abs(az), *line) + 8) & ((abs(az) < 74) | (abs(az) > 125))
    flow = flow or (lambda q, az, el: np.stack([np.sin(np.radians(az)) * .9, np.where(abs(az) > 120, -1, .1), np.full(len(az), -.5)], 1))
    return {**dict(n=n, where=edge, inset=-2.5, len=length, uneven=1, flow=flow, off=.0012, lift=.12, stray=.3, w=.004, cols=(5, 8), tip=.02, seg=2, depth=.9, gather=0, close=0, calm=1), **more}


def stray(flow, length, n=36, level=None, off=.013, where=lambda az, el, d: abs(az) > 45):
    """A few single hairs that leave the shape."""
    lay = dict(n=n, len=length, uneven=.7, flow=flow, off=off, lift=.6, stray=.25, hug=.35, w=.003, cols=(7, 8), tip=.10, seg=16, taper=.6, gather=0, bends=.6, late=.5, inset=4, where=where)
    return {**lay, 'level': level, 'ragged': .03} if level else lay


def fringe(n, low=.020, wide=44, fan=2.2, back=66, sweep=0., **more):
    """Hair combed over the forehead, a little longer towards the temples."""
    where = lambda az, el, d: (abs(az) < wide) & (el < back) & (el > 36 + .15 * abs(az))
    flow = lambda q, az, el: np.stack([sweep + q[:, 0] * fan * 4, np.full(len(q), -.35), np.full(len(q), 1.)], 1)
    level = lambda az, el: low - .030 * smooth(abs(az), 24, 46)
    return {**dict(n=n, where=where, inset=0, len=.16, level=level, ragged=.009, flow=flow, off=.006, lift=.25, stiff=.014, stray=.10, grav=.3, w=.005, cols=(3, 8), tip=.045, seg=8, lock=5, gather=.3, taper=.1, close=.012, hug=.7), **more}


def temple(n=200, low=-.075):
    """Longer hair beside a fringe that joins it to the sides, so no bare strip is left."""
    where = lambda az, el, d: (abs(az) > 34) & (abs(az) < 72) & (el > 20) & (el < 58)
    flow = lambda q, az, el: np.stack([np.sign(az) * (.9 - .5 * smooth(abs(az), 40, 70)), np.full(len(q), -.8), np.full(len(q), .35)], 1)
    level = lambda az, el: low + .06 * smooth(-abs(az), -56, -34)
    return dict(n=n, where=where, inset=0, len=.24, level=level, ragged=.016, flow=flow, off=.009, lift=.25, w=.0075, cols=(2, 7), tip=.05, seg=9, gather=.35, turn=.004, depth=.9)


def long_hair(level, part=0., front=.08, n=900, off=.012, more=(), reach=.62, **ends):
    """Loose hair with a parting, cut at `level`: a dark base, the body, the outer hair from the parting, and the parting itself."""
    F = parted(part, front); lay = {**dict(len=reach, level=level, flow=F, inset=1, bare=5, tip=.09, seg=13, ragged=.02, gather=.38, rise=.045), **ends}
    return dict(layers=[
        {**lay, **dict(n=int(n * .34), level=lambda az, el: level(az, el) + .012, off=off * .35, lift=.1, w=.019, cols=(0, 3), depth=.55, lock=5)},
        {**lay, **dict(n=int(n * .40), off=off * .7, lift=.2, w=.0145, cols=(0, 5), depth=.8)},
        {**lay, **dict(n=int(n * .34), off=off, lift=.25, w=.0105, cols=(1, 6), where=near_part(part, .036))},
        {**lay, **dict(n=int(n * .14), off=off, lift=.15, w=.007, cols=(0, 6), where=near_part(part, .007))},
        {**lay, **dict(n=int(n * .12), off=off * 1.05, lift=.25, w=.007, cols=(4, 7), where=near_part(part, .05), ragged=.03, gather=.15)},
        baby(), stray(F, reach, 36, level), *more])


def tied(tie, tail, n=760, sides=False, wisps=16, **pulled):
    """Hair drawn over the scalp to one tie, or to one on each side, and what hangs or sits there."""
    tie = np.array(tie, float); lay = dict(grow='pull', tie=tie, sides=sides, flow=None, inset=.5, gather=.25, lock=6, calm=2, tip=.02, taper=.35, close=.012, seg=9, **pulled)
    back = lambda q, az, el: tie * (np.where(q[:, :1] > 0, [1, 1, 1], [-1, 1, 1]) if sides else 1) - q / .1
    face = lambda az, el, d: (abs(az) > 38) & (abs(az) < 66) & (el < np.interp(abs(az), *LINE_F) + 7)
    return dict(layers=[
        dict(n=int(n * .4), off=.004, w=.015, cols=(0, 4), depth=.7, **lay), dict(n=int(n * .6), off=.008, w=.009, cols=(1, 6), **lay),
        dict(n=int(n * .12), off=.0095, w=.005, cols=(5, 8), **lay), dict(n=240 if sides else 0, off=.007, w=.007, cols=(0, 6), where=lambda az, el, d: abs(d[:, 0]) < .06, **lay), baby(1500, length=lambda az, el: .075 - .055 * smooth(abs(az), 78, 100), flow=back, stray=.12, w=.0034, cols=(5, 8), seg=4, off=.004, tip=.04, inset=-3), *tail,
        dict(n=wisps, where=face, inset=0, len=.2, level=lambda az, el: -.035 + 0 * az, ragged=.03, flow=towards(0, -1, -.35), off=.006, lift=.4, w=.0018, cols=(7, 8), tip=.08, seg=12, calm=8, taper=.6, split=0)])


def tail(tie, length, n=240, ring=.011, **more):
    """The free end of a ponytail with the band around it."""
    lay = dict(grow='tail', tie=tie, ring=ring, len=length, uneven=.22, flow=towards(0, 0, -1), lift=3, fall=(2, 3), stiff=.045, stray=.06, part_ways=0, lock=9, gather=.45, tip=.10, seg=13, taper=.35, calm=3)
    lay.update(more); band = dict(grow='coil', tie=tie, n=26, r=ring * 1.35, off=.006, w=.006, cols=(0, 4), seg=9, gather=0, depth=.5)
    return [dict(n=n, off=.010, w=.012, cols=(0, 6), **lay), dict(n=n // 4, off=.014, w=.006, cols=(5, 8), **lay)] + ([] if lay.get('sides') else [band])


def bun(tie, r=.034, n=230):
    return [dict(grow='coil', tie=tie, n=n, r=r, off=.02, w=.010, cols=(0, 6), seg=12, gather=0, tip=.03), dict(grow='coil', tie=tie, n=24, r=r * 1.12, off=.02, w=.004, cols=(6, 8), seg=12, gather=0, tip=.05, late=.4)]


def short_cut(flow, top, level, side=.020, nape=.008, n=900, off=.012, edge=30, seg=8, sides=1500, top_more=None, more=(), **style):
    """A barber's cut: long top over clipped sides that get shorter towards the nape.
    level: how low the top may hang, by azimuth. edge: elevation where the long hair starts."""
    down = lambda q, az, el: np.stack([q[:, 0] * 2, np.full(len(q), -1.), np.full(len(q), -.35) * smooth(abs(az), 50, 80)], 1)
    clip = lambda az, el: nape + (side - nape) * smooth(el, -30, 22) * (1 - .35 * smooth(-abs(az), -80, -60))
    lay = {**dict(len=top, level=level, flow=flow, ragged=.007, tip=.04, seg=seg, lock=6, gather=.4, close=.008, stiff=.016, grav=.2, clear=0, part_ways=0), **(top_more or {})}
    return dict(line='m', **style, layers=[
        dict(n=sides, where=lambda az, el, d: el < edge + 8, inset=-1.5, len=clip, uneven=.5, flow=down, off=.0035, lift=.3, stray=.16, stiff=.012, w=.0075, cols=(2, 7), tip=.010, seg=3, gather=.1, close=0, clear=0, part_ways=0, taper=.3),
        {**lay, **dict(n=int(n * .38), where=lambda az, el, d: el > edge, inset=0, off=off * .4, lift=.25, w=.012, cols=(0, 4), depth=.6)},
        {**lay, **dict(n=int(n * .55), where=lambda az, el, d: el > edge, inset=0, off=off * .75, lift=.45, w=.0085, cols=(1, 6), depth=.85)},
        {**lay, **dict(n=int(n * .55), where=lambda az, el, d: el > edge + 10, inset=0, off=off, lift=.5, w=.0065, cols=(3, 8), gather=.25)},
        baby(600, LINE_M, .012), stray(flow, top, 26, level, off * 1.1), *more])


def perm(n=1050):
    """Short tight waves with volume, as many older women wear them."""
    F = from_crown(.1, .8); level = by_side(.036, -.012, -.052)
    lay = dict(flow=F, len=.085, uneven=.3, level=level, ragged=.012, wave=(.0052, .027, 1.), waveFrom=(0, .018), calm=1, seg=13, bends=.15, tip=.03, lock=4, gather=.45, stray=.2, part_ways=0, clear=0, grav=.15, inset=.5)
    return dict(layers=[dict(n=int(n * .4), off=.004, w=.011, cols=(0, 4), depth=.55, **lay), dict(n=int(n * .5), off=.011, w=.009, cols=(1, 6), depth=.8, lift=.6, **lay), dict(n=int(n * .55), off=.018, w=.0075, cols=(2, 7), lift=.9, **{**lay, 'inset': 4}), baby(700)])


def by_side(front, side, back):
    """A level by azimuth: over the forehead, over the ears, over the nape."""
    return lambda az, el: np.interp(abs(az), [30, 55, 85, 110, 150, 180], [front, (front + side) / 2, side, side, back, back])


def styles():
    chest = lambda az, el: -.33 - .03 * smooth(abs(az), 60, 130) + .05 * smooth(-abs(az), -50, -20)
    layered = lambda az, el: -.31 + .10 * smooth(el, 35, 80) + .05 * smooth(-abs(az), -60, -25)
    chin = lambda az, el: -.110 + .012 * smooth(abs(az), 90, 160)
    jaw = lambda az, el: -.100 + .010 * smooth(abs(az), 90, 160)
    shoulder = lambda az, el: -.165 + .02 * smooth(el, 40, 80)
    curl_in = dict(turn=.012, turnFrom=.06, tip=.05, seg=11, reach=.36, part_ways=0, clear=.006, ragged=.008, gather=.25)
    high, low, knot, pig = (0, .62, -.80), (0, -.22, -1.), (0, .30, -1.), (.80, -.12, -.62)
    return {
        'long': long_hair(chest, part=.004),
        'wave': long_hair(layered, part=-.018, front=.25, off=.015, n=960, wave=(.017, .15, .6), waveFrom=(.07, .22), ragged=.03, gather=.45, lock=20, seg=14, turn=.02, turnFrom=.10),
        'bangs': long_hair(chest, part=.0, n=800, more=[fringe(190, w=.0045, cols=(4, 8)), fringe(90, w=.004, cols=(6, 8), off=.0085), temple(170, -.10)]),
        'mid': long_hair(shoulder, part=-.012, off=.014, turn=.024, turnFrom=.08, tip=.06, seg=12, reach=.42, part_ways=.6, n=1000),
        'bob': long_hair(chin, part=.012, n=820, off=.013, more=[fringe(420), fringe(180, w=.004, cols=(5, 8), off=.0085), temple()], **curl_in),
        'bob-open': long_hair(jaw, part=-.022, front=.05, n=950, off=.014, **curl_in),
        'pony': tied(high, tail(high, .27)),
        'pony-low': tied(low, tail(low, .26, ring=.010)),
        'bun': tied(knot, bun(knot), wisps=14),
        'perm': perm(),
        'girl-bob': long_hair(jaw, part=.0, n=760, off=.012, more=[fringe(480, low=.024, ragged=.006), temple(180, -.07)], **curl_in),
        'pigtails': tied(pig, tail(pig, .18, n=300, ring=.009, sides=True, uneven=.5, tip=.13, taper=.7, gather=.3), sides=True, n=700, wisps=0),
        'dandy': short_cut(from_crown(1.15), .13, lambda az, el: by_side(.030, .030, -.005)(az, el) + .024 * smooth(-az, -25, 35) * smooth(-abs(az), -75, -55), n=1000, off=.014, top_more=dict(ragged=.012, gather=.5)),
        'part': short_cut(parted(-.042, .75, 0), .135, by_side(.018, .022, -.005), n=1000, off=.017),
        'comma': short_cut(parted(-.030, 1.1, 0), .14, by_side(.022, .024, -.005), n=1000, off=.017, top_more=dict(hook=.026, turn=.006, turnFrom=.05)),
        'down': short_cut(from_crown(.08), .13, by_side(.022, .016, -.022), n=1100, side=.026),
        'crop': short_cut(from_crown(.2), .034, by_side(-1, -1, -1), n=1700, side=.015, off=.010, seg=4, top_more=dict(uneven=.6, lift=.8, hug=.1, gather=.12, tip=.025)),
        'slick': short_cut(lambda q, az, el: np.stack([q[:, 0] * 3 + .25, np.full(len(q), .05), np.full(len(q), -1.)], 1), .12, by_side(-1, .02, -.01), n=1000, off=.013),
        'curls': short_cut(from_crown(.2), .12, by_side(.026, .026, -.012), n=860, off=.016, seg=12, top_more=dict(wave=(.0055, .036, .8), waveFrom=(.004, .03), calm=1, gather=.6)),
        'thin': short_cut(from_crown(.9, .5), .075, by_side(-1, .02, -.01), n=330, side=.014, off=.006, top_more=dict(cols=(5, 8), w=.007, gather=.5), cover=lambda az, el: 1 - .8 * smooth(el, 34, 52) * smooth(-abs(az), -120, -60) - .5 * smooth(el, 48, 70),
                          hairline=([0, 14, 28, 44, 56, 64, 80, 92, 104, 111, 118, 128, 180], [58, 60, 66, 60, 34, 4, -13, 1, 1, -10, -27, -36, -40])),
        'boy': short_cut(from_crown(.15), .11, by_side(.030, .024, -.010), n=1000, side=.018, off=.010),
    }
