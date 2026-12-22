"""The body everybody shares: one mesh for women and one for men, plus the changes that make each person different.

All changes are plain differences of points, so the game can add them up: build, height, age, face features and
expressions. Clothes and hair hang on the same points and follow by themselves.
"""
import numpy as np
import mh
import rig

BODY = 13380                       # MakeHuman body points; the rest of the base mesh is helpers
FACE = [('eyes', 'eyes/high-poly/high-poly'), ('lashes', 'eyelashes/eyelashes01/eyelashes01')]
BROW = {'f': 'eyebrows/eyebrow001/eyebrow001', 'm': 'eyebrows/eyebrow009/eyebrow009'}


def both(d):
    """'eyes/*eye-scale' means the left and the right one."""
    o = {}
    for k, v in d.items():
        for s in ('l-', 'r-') if '/*' in k else ('',): o[k.replace('*', s)] = v
    return o


def spec(base, **change):
    o = {**base, 'detail': dict(base['detail'])}
    for k, v in change.items():
        if k == 'detail': o['detail'].update(both(v))
        else: o[k] = v
    return o


class Figure:
    """Reference body of one sex, in metres, feet on the ground, in the pose the skeleton is bound in."""

    def __init__(self, base, home, ref, part):
        self.base, self.ref, self.sex = base, ref, ref['sex'][0]
        self.proxies = [(n, mh.Proxy(base, f'{home}/{p}')) for n, p in FACE + [('brows', BROW[self.sex])]]
        self.rig = rig.Rig(part)
        self.raw = base.shape(**ref); self.y0 = self.raw[:BODY, 1].min(); self.v = self.points(self.raw); self.plain = self.v.copy()       # plain: before the brows are moved
        self.rig.fit(base, self.raw, .1, self.y0)
        W = self.rig.weights(base, len(self.raw)); self.W = np.vstack([W[:BODY]] + [p.bind(W) for _, p in self.proxies])
        f, fu = base.body_faces(); t, tu = mh.tris(f, fu); k = t.max(1) < BODY
        self.tris = {'skin': (t[k], tu[k], base.uv)}; at = BODY
        for n, p in self.proxies:
            fa, fb = p.f, p.fuv
            if n == 'eyes': c = p.uv[fb].mean(1); k = ~((c[:, 0] > .86) & (c[:, 1] < .14)); fa, fb = fa[k], fb[k]       # the clear shell is drawn by the eye shader
            a, b = mh.tris(fa, fb)
            self.tris[n] = (a + at, b, p.uv); at += len(p.vi)
        self.n = mh.normals(self.v, np.vstack([t for t, _, _ in self.tris.values()]))
        eyes = np.array([self.place(base.joint(self.raw, f'eye.{s}____head')) for s in 'LR']); self.eyes = eyes[np.argsort(-eyes[:, 0])]

    def place(self, p): return (p - [0, self.y0, 0]) * .1

    def points(self, raw, y0=None):
        y0 = raw[:BODY, 1].min() if y0 is None else y0
        return (np.vstack([raw[:BODY]] + [p.fit(raw) for _, p in self.proxies]) - [0, y0, 0]) * .1

    def joints(self, raw, y0):
        """Every joint, then the ends of the last finger bones, which only give those bones a direction."""
        S = lambda p: (p - [0, y0, 0]) * .1
        P = [S(self.base.bone(raw, rig.HEADS[n])[0]) if n in rig.HEADS else np.zeros(3) for n in self.rig.names]
        return np.array(P + [S(self.base.bone(raw, k)[1]) for k in self.tips()])

    @staticmethod
    def tips(): return [f'finger{k}-3.{s}' for s in 'LR' for k in range(1, 6)]

    def change(self, other):
        """Differences (points, joints) between another body and the reference."""
        raw = self.base.shape(**other); y0 = raw[:BODY, 1].min()
        return self.points(raw, y0) - self.plain, self.joints(raw, y0) - self.joints(self.raw, self.y0)

    def feature(self, targets):
        """Difference made by targets that only touch the head: the same for both sexes, no joints."""
        raw = self.raw.copy()
        for name, k in both(targets).items():
            if '|' in name: n, lo, hi = name.split('|'); self.base.add(raw, f"{n}-{hi if k > 0 else lo}", abs(k))
            else: self.base.add(raw, name, k)
        return self.points(raw, self.y0) - self.plain
