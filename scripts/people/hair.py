"""Hair for KO-OP people, grown as strips over an invented head.

Roots are spread over the scalp, combed away from a parting or crown, bent by gravity and
kept outside the head, neck and clothes. All units are metres, y up, z forward.
"""
import numpy as np
from scipy.spatial import cKDTree

# elevation of the hairline (degrees) by azimuth from the face (0) to the nape (180)
LINE_F = ([0, 25, 45, 62, 74, 84, 100, 118, 140, 180], [42, 41, 37, 27, 6, -4, 10, -10, -34, -42])
LINE_M = ([0, 22, 42, 58, 72, 84, 100, 118, 140, 180], [43, 45, 41, 32, 10, -6, 10, -14, -36, -44])


def unit(a):
    return a / np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-9)


def smooth(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


class Head:
    def __init__(self, v, t, n, eye_y, solid_v, solid_n):
        """v, t, n: head skin (metres). solid_*: everything hair must stay outside of."""
        self.v, self.t = v, t
        top = v[:, 1].max()
        cr = v[(v[:, 1] > eye_y + .02)]
        self.c = np.array([0, eye_y + .018, (cr[:, 2].min() + cr[:, 2].max()) / 2])
        self.top, self.eye = top, eye_y
        self.tree, self.sn, self.sv = cKDTree(solid_v), solid_n, solid_v

    def cast(self, d):
        a, b, c = (self.v[self.t[:, i]] - self.c for i in range(3))
        e1, e2 = b - a, c - a
        out = np.full((len(d), 3), np.nan)
        nr = np.zeros((len(d), 3))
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
        return smooth(el - np.interp(abs(az), *line), -soft, soft)

    def push(self, p, off):
        d, i = self.tree.query(p, k=4)
        w = 1 / (d + 1e-4); w /= w.sum(1, keepdims=True)
        n = unit((self.sn[i] * w[..., None]).sum(1)); q = (self.sv[i] * w[..., None]).sum(1)
        s = ((p - q) * n).sum(1)
        far = d[:, 0] > .06
        k = np.where(far, 0, np.maximum(off - s, 0))
        return p + n * k[:, None], n, np.where(far, 9, s)


def grow(head, st, seed=1):
    """One style to strips: returns v, n, uv, t, tangent, plus per vertex (root 0 .. tip 1, depth)."""
    R = np.random.default_rng(seed)
    line = LINE_M if st.get('line') == 'm' else LINE_F
    P = []
    for lay in st['layers']:
        N = lay['n']; k = np.arange(N * 3) + .5
        y = 1 - 2 * k / (N * 3); a = k * 2.399963 + R.random() * 6
        d = np.stack([np.sin(a) * np.sqrt(1 - y * y), y, np.cos(a) * np.sqrt(1 - y * y)], 1)
        az = np.degrees(np.arctan2(d[:, 0], d[:, 2])); el = np.degrees(np.arcsin(d[:, 1]))
        ok = el > np.interp(abs(az), *line) + lay.get('inset', 1)
        if 'where' in lay:
            ok &= lay['where'](az, el)
        p, n = head.cast(d[ok]); az, el = az[ok], el[ok]
        good = ~np.isnan(p[:, 0]); p, n, az, el = p[good], n[good], az[good], el[good]
        P.append((lay, p, n, az, el))
    V, NN, UV, T, TA, AO = [], [], [], [], [], []
    base = 0
    for lay, p, n, az, el in P:
        N = len(p); seg = lay.get('seg', 14); sub = 4
        L = lay['len'](az, el, p - head.c) * (1 + (R.random(N) - .5) * lay.get('jl', .12))
        L = np.maximum(L, .004)
        part = st.get('part', 0)
        side = np.sign(p[:, 0] - part + (R.normal(size=N)) * .004)
        want = unit(lay['dir'](az, el, side, p - head.c) + (R.random((N, 3)) - .5) * lay.get('jd', .12))
        tan = unit(want - n * (want * n).sum(1, keepdims=True))
        dr = unit(tan + n * lay.get('lift', .35))
        off = lay['off'] * (1 + (R.random(N) - .5) * .5)
        q = p + n * .001
        pts, nrm = [q.copy()], [n.copy()]
        w1 = lay.get('wave', 0); wl = lay.get('wl', .05); ph = R.random(N) * 6.28
        cut = np.linspace(0, 1, seg + 1) ** lay.get('dense', 1.55)   # short segments where the hair bends over the skull
        for s in range(seg):
            for u in range(sub):
                f = cut[s] + (cut[s + 1] - cut[s]) * (u + 1) / sub
                h = L * (cut[s + 1] - cut[s]) / sub
                g = lay.get('grav', .5) * (.25 + f)
                dr = unit(dr + np.array([0, -1, 0]) * (g * h / .012)[:, None] + want * (lay.get('hold', .25) * max(0, 1 - 2.2 * f) * h / .012)[:, None])
                cu = lay.get('curl', 0)
                if cu and f > lay.get('curlAt', .72):
                    ax = unit(np.cross(nn, dr)); dr = unit(dr + np.cross(ax, dr) * (cu * h)[:, None])  # > 0 turns the ends in
                q = q + dr * h[:, None]
                if w1:
                    lat = unit(np.cross(n if s == 0 else nn, dr))
                    q = q + lat * (w1 * np.cos(ph + f * L / wl * 6.28) * h / wl)[:, None] * min(1, f * 3)
                q, nn, sd = head.push(q, off * min(1, .25 + f * 3))
                hug = lay.get('hug', .5) * np.clip((sd - off * 1.15) / .012, 0, 1.5) * (sd < 5) * smooth(q[:, 1] - head.eye, lay.get('hugTo', -.06), lay.get('hugTo', -.06) + .05) * h / .012
                dr = unit(dr - nn * hug[:, None])
                into = (dr * nn).sum(1); hit = (sd < off) & (into < 0)
                dr = np.where(hit[:, None], unit(dr - nn * into[:, None]), dr)
            pts.append(q.copy())
            out = unit(q - (head.c + np.array([0, -.02, 0])))
            nrm.append(unit(nn * .45 + out * .55))
        pts, nrm = settle(head, np.array(pts), np.array(nrm), off, lay.get('calm', .75))            # seg+1, N, 3
        throat = ((pts[..., 1] < head.eye - .095) & (abs(pts[..., 0]) < .05) & (pts[..., 2] > .0)).any(0)   # nothing hangs down the middle of the throat
        tg = np.gradient(pts, axis=0); tg = unit(tg)
        sidev = unit(np.cross(tg, nrm))
        sidev[0] = sidev[1]
        tw = (R.random(N) - .5) * lay.get('twist', .5)
        wid = lay['w'] * (.75 + R.random(N) * .5)
        col = R.integers(*lay.get('cols', (0, 4)), N)
        for i in range(seg + 1):
            f = cut[i]
            ww = wid * (.55 + .45 * min(1, f * 4)) * (1 - lay.get('taper', .45) * f ** 2)
            c, s = np.cos(tw * f), np.sin(tw * f)
            sv = sidev[i] * c[:, None] + nrm[i] * s[:, None]
            for e in (-1, 1):
                V.append(pts[i] + sv * (ww * e / 2)[:, None])
                NN.append(unit(nrm[i] + sv * e * .55))
                UV.append(np.stack([(col + .5 + e * .47) / 8, np.full(N, f)], 1))
                TA.append(tg[i]); AO.append(np.stack([np.full(N, f), np.full(N, lay.get('depth', 1.))], 1))
        ids = base + np.arange((seg + 1) * 2 * N).reshape(seg + 1, 2, N)
        for i in range(seg):
            a, b, c, d = (x[~throat] for x in (ids[i, 0], ids[i, 1], ids[i + 1, 0], ids[i + 1, 1]))
            T += [np.stack([a, c, b], 1), np.stack([b, c, d], 1)]
        base += (seg + 1) * 2 * N
    return tuple(np.concatenate(x) for x in (V, NN, UV, T, TA, AO))


def settle(head, pts, nrm, off, calm):
    """Make neighbouring hair run together and take the corners out of every strand."""
    root, move = pts[0], pts - pts[0]
    aim = unit(move[-1]); near = cKDTree(root).query(root, min(26, len(root)))[1]
    w = np.clip((aim[near] * aim[:, None]).sum(2) - .1, 0, 1) + 1e-6; w /= w.sum(1, keepdims=True)
    blend = lambda a: np.einsum('snkc,nk->snc', a[:, near], w)
    move = move * (1 - calm) + blend(move) * calm              # once: repeating it would pull the hair into spikes
    # a parting or whorl keeps its strands: only the shape is shared, each strand keeps its own length
    own, new = (np.linalg.norm(np.diff(a, axis=0), axis=2).sum(0) for a in (pts, move))
    pts = root + move * np.clip(own / np.maximum(new, 1e-6), .8, 1.3)[None, :, None]
    for step in range(5):
        pts[1:-1] += .5 * ((pts[:-2] + pts[2:]) / 2 - pts[1:-1])
        if step in (2, 4):
            for i in range(1, len(pts)): pts[i] = head.push(pts[i], off * min(1, .25 + i / len(pts) * 3) * .8)[0]
    pts[1:-1] += .5 * ((pts[:-2] + pts[2:]) / 2 - pts[1:-1])
    for i in range(1, len(pts)): pts[i] = head.push(pts[i], off * min(1, .25 + i / len(pts) * 3) * .7)[0]
    for _ in range(3): nrm = blend(nrm)
    nrm[1:-1] = (nrm[:-2] + nrm[1:-1] * 2 + nrm[2:]) / 4
    return pts, unit(nrm)


def strand_atlas(size=1024, seed=3):
    """8 columns of fine strands, root at the top: 4 dense, 2 medium, 2 loose. L = tone, A = coverage."""
    R = np.random.default_rng(seed); W = size; H = size
    cw = W // 8
    tone, al = np.zeros((H, W)), np.zeros((H, W))
    ys = np.arange(H)
    for c in range(8):
        n = [300, 280, 260, 240, 110, 90, 34, 24][c]
        x0 = R.random(n) ** 1 * .92 + .04
        for k in np.argsort(R.random(n)):
            end = 1 - R.random() ** 1.2 * (.42 if c < 4 else .55)
            a, b, ph = R.normal(0, .02), R.normal(0, .035), R.random() * 6.28
            y = ys / H
            x = x0[k] + a * np.sin(y * 5 + ph) + b * y * y + (.5 - x0[k]) * (.25 if c < 4 else .4) * y ** 2.5
            x = np.clip(x, .015, .985) * cw + c * cw
            wd = R.uniform(.6, 1.35) * (1 if c < 6 else 1.25)
            t = np.clip(R.normal(.62, .17), .2, 1)
            fade = np.clip((end - y) / .16, 0, 1) ** .8 * np.clip(y / (.03 if c < 4 else .10), 0, 1)
            for o in (-1, 0, 1, 2):
                xi = np.floor(x).astype(int) + o
                cov = np.clip(1 - abs(xi - x) / wd, 0, 1) * fade
                ok = (xi >= c * cw) & (xi < (c + 1) * cw) & (cov > .02)
                yy, xx, cc = ys[ok], xi[ok], cov[ok]
                tone[yy, xx] = tone[yy, xx] * (1 - cc) + t * cc
                al[yy, xx] = np.maximum(al[yy, xx], cc)
    # bleed tone outwards so mipmaps never pick up a dark rim
    from scipy.ndimage import gaussian_filter
    m = gaussian_filter(al, 3) + 1e-4
    fill = gaussian_filter(tone * al, 3) / m
    tone = tone * (al > .15) + np.where(al > .15, 0, fill)
    return tone, al


# directions: helpers in head space
def away(az, el, side, q, back=.0, fwd=.0, out=.75):
    d = np.zeros((len(az), 3)); d[:, 0] = side * out; d[:, 1] = -.35; d[:, 2] = fwd - back
    lo = smooth(-el, -45, 10)                         # low roots simply hang
    return d * (1 - lo)[:, None] + np.array([0, -1, -.12]) * lo[:, None]


def crownward(az, el, q, fwd=1.):
    """Hair radiating from the crown (a cowlick a little behind the top)."""
    c = np.array([.006, .098, -.045]); d = q - c; d[:, 1] = -abs(d[:, 1]) * .7 - .01
    d[:, 2] += .03 * fwd
    return d


def fringe(az, el, k=34, lo=0):
    return (abs(az) < k) & (el > lo)


def _long(L, curl=0, bangs=None, wave=0, part=0, n=420, grav=.55, w=.0105):
    """Long hair parted at `part`. L is a function (az, el) -> length to the ends."""
    A = lambda az, el, s, q: away(az, el, s, q, back=.22 + .25 * smooth(abs(az), 60, 120), out=.95 - .4 * smooth(abs(az), 100, 170))
    lay = [dict(n=int(n * .8), len=lambda az, el, q: L(az, el) * .94, dir=A, off=.0045, hug=.8, lift=.12, grav=grav, w=w * 1.6, depth=.55, inset=0, curl=curl, wave=wave, cols=(0, 4), taper=.2),
           dict(n=n, len=lambda az, el, q: L(az, el), dir=A, off=.008, hug=.8, lift=.4, grav=grav, w=w * 1.35, depth=.8, inset=0, curl=curl, wave=wave, cols=(0, 5), taper=.3),
           dict(n=int(n * .55), len=lambda az, el, q: L(az, el) * .97, dir=A, off=.0115, hug=.9, lift=.45, grav=grav, w=w * 1.1, depth=1, inset=3, curl=curl, wave=wave, cols=(3, 7), taper=.5, where=lambda az, el: el > 5)]
    if bangs:
        lay += [bangs, temple(L)]
    return dict(layers=lay + [crown(), hairline(), loose(A, L)], part=part)


def see_through(n=130, length=.083, w=.0065, cols=(3, 8)):
    return dict(n=int(n * 20), len=lambda az, el, q: np.full(len(az), length) + .010 * np.minimum(abs(az) / 24, 1.6) ** 2 + .035 * smooth(abs(az), 34, 50), dir=lambda az, el, s, q: np.stack([az * .0045 + np.sign(az) * .35 * smooth(abs(az), 30, 48), np.full(len(az), -.45), np.full(len(az), 1.)], 1),
                off=.007, lift=.45, grav=.8, w=w, depth=.95, cols=cols, taper=.75, seg=10, jl=.34, jd=.16, where=lambda az, el: (abs(az) < 52) & (el > 42 - .35 * np.maximum(0, abs(az) - 28)) & (el < 56))


def temple(L, n=1500):
    """Locks in front of the ears that join the fringe to the side hair, so no bare strip of skin is left between them."""
    return dict(n=n, len=lambda az, el, q: np.minimum(L(az, el), .19 + .05 * smooth(abs(az), 44, 74)), dir=lambda az, el, s, q: np.stack([np.sign(az) * (.42 - .2 * smooth(abs(az), 50, 80)), np.full(len(az), -1.), .18 - .3 * smooth(abs(az), 48, 80)], 1),
                off=.0075, lift=.25, hug=.75, grav=.7, w=.0085, depth=.85, cols=(1, 7), taper=.6, seg=13, jl=.3, jd=.12, curl=7, where=lambda az, el: (abs(az) > 40) & (abs(az) < 84) & (el > 14) & (el < 50))


def hairline(n=1500, length=.017):
    """Short fine hairs along the edge of the scalp, so the hair does not start at a line."""
    def edge(az, el):
        return (el < np.interp(abs(az), *LINE_F) + 9) & ((abs(az) < 72) | (abs(az) > 125))
    return dict(n=n, len=lambda az, el, q: np.full(len(az), length), dir=lambda az, el, s, q: np.stack([np.sin(np.radians(az)) * .8 + s * .3, np.where(abs(az) > 120, -1, .25), np.full(len(az), -.5)], 1),
                off=.0016, lift=.12, hug=.6, grav=.1, w=.005, depth=.8, cols=(5, 8), taper=.8, seg=3, jl=.9, jd=.5, inset=-3, where=edge)


def crown(length=.07, n=700):
    """Covers the whorl, where all other hair points away."""
    return dict(n=n, len=lambda az, el, q: np.full(len(az), length), dir=lambda az, el, s, q: np.tile([.35, -.2, -.9], (len(az), 1)) - q * 2, off=.009, lift=.1, hug=1, grav=.3, w=.012, depth=.75, cols=(0, 4), taper=.7, seg=9, jl=.5, jd=.25, calm=.3, where=lambda az, el: el > 50)


def loose(direction, length, n=110):
    """A few single hairs that leave the shape."""
    return dict(n=n, len=lambda az, el, q: length(az, el) * .8, dir=direction, off=.016, lift=.75, hug=.35, grav=.45, w=.0035, depth=1, cols=(7, 8), taper=.8, jl=.6, jd=.6, inset=4, wave=.004)


def _short(top, side, fr, part=0, lift=.6, n=330, sweep=0, grav=.35, w=.012, wave=0):
    """Two-block cut: long top over short sides. sweep moves the fringe sideways."""
    up = lambda az, el: smooth(el, 24, 38)
    def D(az, el, s, q):
        d = crownward(az, el, q)
        f = smooth(-abs(az), -75, -30) * smooth(el, 24, 38)
        t = np.stack([np.full(len(az), sweep) + az * .004, np.full(len(az), -.25), np.full(len(az), 1.)], 1)
        return unit(d) * (1 - f)[:, None] + unit(t) * f[:, None]
    front = lambda az, el: smooth(-abs(az), -60, -25) * smooth(el, 32, 46)
    nape = lambda az, el: smooth(abs(az), 95, 130) * smooth(-el, -12, 30)                 # clipped short towards the nape
    LL = lambda az, el, q: (side + (top - side) * up(az, el) + (fr - top) * front(az, el)) * (1 - .72 * nape(az, el))
    return dict(line='m', part=part, layers=[
        dict(n=n, len=LL, dir=D, off=.003, lift=.12, grav=grav, w=w * 1.2, depth=.5, seg=8, cols=(0, 5), taper=.6, jl=.45, wave=wave),
        dict(n=n, len=LL, dir=D, off=.007, hug=.8, lift=lift, grav=grav, w=w * 1.05, depth=.75, jl=.4, seg=9, cols=(0, 6), taper=.3, inset=2, where=lambda az, el: el > 24, wave=wave),
        dict(n=int(n * .8), len=lambda az, el, q: LL(az, el, q) * 1.02, dir=D, off=.0115, hug=.6, lift=lift * 1.1, grav=grav, w=w * .8, depth=1, jl=.36, seg=9, cols=(2, 7), taper=.55, inset=3, where=lambda az, el: el > 32, wave=wave),
        dict(n=int(n * 1.6), len=lambda az, el, q: LL(az, el, q) * .98, dir=D, off=.0095, hug=.7, lift=lift, grav=grav, w=w * .8, depth=.95, jl=.45, seg=10, cols=(3, 8), taper=.4, jd=.3, calm=.6, inset=0, where=lambda az, el: (abs(az) < 62) & (el > 36) & (el < 58)),
        crown(.05), hairline(900, .012), loose(D, lambda az, el: LL(az, el, None), 70),
        dict(n=1300, len=lambda az, el, q: np.full(len(az), .013), dir=lambda az, el, s, q: np.stack([az * 0, az * 0 - 1, -.25 + az * 0], 1), off=.0025, lift=.15, hug=.8, grav=.5, w=.005, depth=.6, cols=(3, 7), taper=.8, seg=4, jl=.6, jd=.25, inset=-4, where=lambda az, el: (abs(az) > 78) & (el < 20))])


def styles():
    chest = lambda az, el: .40 + .10 * smooth(el, 0, 60) - .05 * smooth(-abs(az), -70, -30)
    mid = lambda az, el: .235 + .13 * smooth(el, -10, 65)
    bob = lambda az, el: .115 + .15 * smooth(el, -25, 65)
    return {
        'long': _long(chest, curl=9, part=.012),
        'bangs': _long(chest, curl=8, wave=.004, part=0, bangs=see_through()),
        'mid': _long(mid, curl=15, part=-.014),
        'bob': _long(bob, curl=16, part=0, bangs=see_through(170, .088, .007, (2, 8))),
        'dandy': _short(.085, .026, .082, sweep=.55, lift=1., w=.0075, n=700),
        'part': _short(.10, .018, .112, sweep=1.7, lift=1.5, part=-.03, grav=.22, w=.0075, n=700),
    }
