"""What makes a face read as skin: shadow in its hollows, a little blood under the surface, brows and lashes in place."""
import numpy as np
from garment import cast


def occlusion(v, n, over, tris, rays=40, reach=.16, seed=2):
    """Share of the sky each point sees (1 open), with nearer blockers counting more."""
    k = np.arange(rays) + .5; z = np.sqrt(1 - k / rays); a = k * 2.399963; h = np.stack([np.cos(a) * np.sqrt(1 - z * z), np.sin(a) * np.sqrt(1 - z * z), z], 1)          # cosine weighted
    u = np.cross(n, np.where(abs(n[:, 1:2]) < .9, [[0, 1., 0]], [[1., 0, 0]])); u /= np.linalg.norm(u, axis=1, keepdims=True); w = np.cross(n, u); out = np.zeros(len(v))
    for x, y, c in h:
        d = u * x + w * y + n * c; t = cast(v + n * .0012, d, over, tris, reach)[0]; out += np.where(t < reach, np.sqrt(np.clip(t / reach, 0, 1)), 1)
    return out / rays


def even(a, t, rounds=2):
    from scipy.sparse import coo_matrix
    e = np.vstack([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]); m = coo_matrix((np.ones(len(e) * 2), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), (len(a), len(a))).tocsr(); m.data[:] = 1; c = np.maximum(np.asarray(m.sum(1)).ravel(), 1)
    for _ in range(rounds): a = (a + m @ a / c) / 2
    return a


def blood(p, eye, nose, sex='f'):
    """Redness: cheeks, nose tip, ears, chin. eye: left eye centre, nose: tip (metres)."""
    q = p * [1, 1, 1]; x = abs(q[:, 0]); g = lambda cx, y, z, rx, ry, a: a * np.exp(-((x - cx) / rx) ** 2 - ((q[:, 1] - y) / ry) ** 2 - ((q[:, 2] - z) / .03) ** 2)
    f = eye[2]; e = eye[1]; out = g(eye[0] + .012, e - .036, f + .008, .021, .015, .75 if sex == 'f' else .55) + g(0, nose[1], nose[2], .011, .010, .6) + g(0, e - .098, f + .018, .012, .008, .25)
    ear = np.clip((x - .066) / .008, 0, 1) * np.clip(1 - abs(q[:, 1] - e + .008) / .04, 0, 1); return np.clip(out + ear * .7, 0, 1)


def brows(q, v, t, eye, up=.0055, inner=.0025):
    """Move the brows up over the skin. inner: extra lift near the nose, for a soft straight brow."""
    x = abs(q[:, 0]); k = np.clip((eye[0] + .012 - x) / .03, 0, 1); s, d = np.tile([0, 0, .3], (len(q), 1)) * [1, 1, 0] + q * [1, 1, 0] + [0, 0, eye[2] + .08], np.tile([0, 0, -1.], (len(q), 1))
    old = eye[2] + .08 - cast(s, d, v, t, .2)[0]; new = eye[2] + .08 - cast(s + [0, 1, 0] * (up + inner * k)[:, None], d, v, t, .2)[0]; good = (abs(new) < 5) & (abs(old) < 5) & (abs(new - old) < .02)
    out = q.copy(); out[:, 1] += up + inner * k; out[:, 2] += np.where(good, new - old, 0); return out
