"""Dress a body: sewing pose, layers from the skin outwards, then back to the pose the skeleton is bound in."""
import hashlib
import os
import pickle
import numpy as np
from scipy.spatial import cKDTree
import cut
import garment
import measure
import mh
import rig
import sew

HAND = ('Wris', 'Inde', 'Midd', 'Ring', 'Pink', 'Thum')


def stand(r, v, t, W, arm=24, leg=5):
    """Arms a little out, legs a little apart, so that sleeves and trouser legs hang free. v is in the bind pose."""
    R = {k: (r.R[r.par[k]].T @ r.R[k]) if r.par[k] else r.R[k] for k in r.names}; q = np.radians(arm)
    for s, g in (('L', 1), ('R', -1)):
        for k, c, to in ((f'UpperArm.{s}', f'LowerArm.{s}', [g * np.sin(q), -np.cos(q), .02]), (f'LowerArm.{s}', f'Wrist.{s}', [g * np.sin(q * .8), -np.cos(q * .8), .30]), (f'UpperLeg.{s}', f'LowerLeg.{s}', [g * np.sin(np.radians(leg)), -1, 0])):
            M = r.pose(R); d = M[c][:3, 3] - M[k][:3, 3]; turn = rig.swing(d / np.linalg.norm(d), np.array(to) / np.linalg.norm(to)); R[k] = M[r.par[k]][:3, :3].T @ turn @ M[k][:3, :3]
    M = r.pose(R); x = r.skin(v, W, M)
    return dict(v=x, t=t, n=mh.normals(x, t), W=W, J={k: M[k][:3, 3] for k in r.names}, rig=r, M=M)


def unpose(b, v, W):
    """Where points of the sewing pose are in the bind pose."""
    r = b['rig']; A = np.zeros((len(v), 4, 4))
    for i, n in enumerate(r.names):
        k = W[:, i] > 0
        if k.any(): B = np.eye(4); B[:3, :3] = r.R[n]; B[:3, 3] = r.P[n]; A[k] += W[k, i, None, None] * (b['M'][n] @ np.linalg.inv(B))
    return np.linalg.solve(A[:, :3, :3], (v - A[:, :3, 3])[..., None])[..., 0]


TRUNK, ARM = ('Hips', 'Abdomen', 'Torso', 'Chest', 'Neck', 'Shoulder.L', 'Shoulder.R'), ('UpperArm', 'LowerArm')


def follow(b, v, t, weld, near=8, rounds=12, sleeves=None):
    """Bone weights of the cloth: those of the skin below, evened out over the cloth so that folds move as one.
    sleeves: which points belong to a sleeve. The front and back of a wide coat never follow the arm that hangs beside them."""
    names = b['rig'].names; W = b['W'].copy(); hand = [i for i, n in enumerate(names) if n[:4] in HAND]
    for s in 'LR':
        k = [i for i in hand if names[i].endswith(s)]; W[:, names.index(f'LowerArm.{s}')] += W[:, k].sum(1); W[:, k] = 0
    d, i = cKDTree(b['v']).query(v, near); w = 1 / (d + .01) ** 2; w /= w.sum(1, keepdims=True); Q = np.einsum('nk,nkj->nj', w, W[i])
    if sleeves is not None and sleeves.any():
        J = b['J']; low = np.clip((v[:, 1] - J['UpperArm.L'][1] + .16) / .10, 0, 1); body = ~sleeves          # an armhole gives a little with the arm, the side below it does not
        for s in 'LR':
            u, l = names.index(f'UpperArm.{s}'), names.index(f'LowerArm.{s}'); Q[body, l] = 0; Q[body, u] *= low[body]
        k = [names.index(n) for n in ('Hips', 'Abdomen', 'Torso')]; legs = [i for i, n in enumerate(names) if n[:5] in ('Upper', 'Lower') and 'Leg' in n]; Q[np.ix_(sleeves, k + legs)] = 0
        none = Q.sum(1) < 1e-3; Q[none, names.index('Chest')] = 1; Q /= Q.sum(1, keepdims=True)
    from scipy.sparse import coo_matrix
    n = weld.max() + 1; c = np.bincount(weld); q = np.stack([np.bincount(weld, Q[:, j]) / c for j in range(Q.shape[1])], 1); e = weld[np.vstack([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]])]
    A = coo_matrix((np.ones(len(e) * 2), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), (n, n)).tocsr(); A.data[:] = 1; m = np.asarray(A.sum(1)).ravel()[:, None]
    for _ in range(rounds): q = (q + A @ q / np.maximum(m, 1)) / 2
    top = np.sort(q, 1)[:, -4][:, None]; q = np.where(q >= top, q, 0); q /= q.sum(1, keepdims=True)
    return q[weld]


def arms(q):
    """Points on sleeve and cuff panels."""
    k = np.zeros(len(q['v']), bool)
    for n, p in q['panels'].items():
        if n.startswith(('sleeve', 'cuff')): k[q['at'][n]:q['at'][n] + len(p.p)] = True
    return k


def kept(store, make, panels, *inputs):
    """Draping takes a while: keep results by what went into them."""
    for p in panels: p.start, p.place = p.place(p.p), None
    if not store: return make()
    key = hashlib.md5(pickle.dumps([[(p.name, p.p.round(6), p.start.round(6)) for p in panels], *[i.round(6) if isinstance(i, np.ndarray) else i for i in inputs]]) + open(sew.__file__, 'rb').read()).hexdigest(); path = os.path.join(store, key + '.pkl')
    if not os.path.exists(path): pickle.dump(make(), open(path, 'wb'))
    return pickle.load(open(path, 'rb'))


SKIRTED = ('coat', 'skirt')


def ankles(W, names, share=.3):
    """A trouser hem rests on the shoe: it follows the shin and only a little of the foot, so it keeps its shape while the ankle bends."""
    W = W.copy()
    for s in 'LR':
        f = [names.index(f'Foot.{s}'), names.index(f'Toe.{s}')]; W[:, names.index(f'LowerLeg.{s}')] += W[:, f].sum(1) * (1 - share); W[:, f[0]] = W[:, f].sum(1) * share; W[:, f[1]] = 0
    return W


def swing(W, names, v, crotch, share=.95):
    """Cloth that hangs around both legs follows them half way and evenly from left to right, so the hem stays level."""
    W = W.copy(); legs = [[names.index(f'{k}.{s}') for k in ('UpperLeg', 'LowerLeg', 'Foot', 'Toe')] for s in 'LR']; all_ = W[:, legs[0] + legs[1]].sum(1); d = np.clip((crotch + .10 - v[:, 1]) / .30, 0, 1); k = np.maximum(all_, d) * share
    side = np.clip(v[:, 0] / .18 + .5, 0, 1); side = side * side * (3 - 2 * side); rest = W.copy(); rest[:, legs[0] + legs[1]] = 0; rest[:, names.index('Hips')] += 1e-6; rest /= rest.sum(1, keepdims=True); W = rest * (1 - k)[:, None]
    W[:, legs[0][0]] += k * side; W[:, legs[1][0]] += k * (1 - side)
    return W


def dress(b, home, wear, step=.011, shoes=(), store=None):
    """shoes: [(points in the bind pose, triangles, weights)], so that trousers fall on them. wear: [(name, kind, options)] from the skin outwards. Returns the sewn clothes, in both poses."""
    names = b['rig'].names; part = lambda keys: b['W'][:, [i for i, n in enumerate(names) if n[:4] in keys]].sum(1) > .6
    m, at = measure.measure(b); fingers, hand = part(HAND[1:]), part(HAND); whole = b['t'][~fingers[b['t']].any(1)]; palm = hand[whole].any(1)
    v, t, n = b['v'], whole, b['n']; out = {}
    for p, f, w in shoes: p = b['rig'].skin(p, w, b['M']); t = np.vstack([t, f + len(v)]); m_ = garment.normals(p, f); n = np.vstack([n, m_]); v = np.vstack([v, p + m_ * .007])          # room for laces and tongue
    for name, kind, options in wear:
        P, S, X, H = cut.GARMENTS[kind](home, b, m, at, step=step, **options); ps, ss = cut.assemble(P, S, X, step)
        k = np.ones(len(t), bool); k[:len(palm)] = ~palm if kind == 'trousers' else True         # hands never catch in trousers, but they carry a cuff
        q = kept(store, lambda: sew.sew(ps, ss, sew.Field(v, t[k], n), hold=H), ps, ss, v, t[k], H); q['n'] = garment.normals(q['v'], q['t']); out[name] = q
        if kind in cut.COLLARS:
            both = lambda a, c: np.vstack([a, c]); q = cut.turned_collar(q, sew.Field(both(v, q['v']), both(t[k], q['t'] + len(v)), both(n, q['n'])), (0, at['zc'] - .02), **cut.COLLARS[kind]); q['n'] = garment.normals(q['v'], q['t'])
        t = np.vstack([t, q['t'] + len(v)]); v = np.vstack([v, q['v']]); n = np.vstack([n, q['n']])
        q['W'] = follow(b, q['v'], q['t'], q['weld'], sleeves=arms(q))
        if kind == 'trousers': q['W'] = ankles(q['W'], names)
        if kind in SKIRTED: q['W'] = swing(q['W'], names, q['v'], at['crotch'])
        q['hung'] = q['v']; q['v'] = unpose(b, q['v'], q['W']); q['n'] = garment.normals(q['v'], q['t'])
    return out
