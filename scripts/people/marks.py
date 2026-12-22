"""Marks that only some skins show: beard shadow, freckles and sun spots on the face; tendons, knuckle folds, veins and spots on the hands.

One small texture for everybody, painted from the shape of the body, so nothing here comes from a photograph. The game mixes
it in by age and by choice. Upper part: the face, as large as the crop for old skin. Lower part: both hands.
Face: red beard shadow, green freckles, blue sun spots. Hands: red height, green veins, blue spots.
"""
import numba
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter as blur

HANDS = (730, 1636, 862, 404)              # x, y, width, height of both hands in the skin texture (2048 a side)
SIZE, FACE = (1024, 1536), 1056            # of the sheet, and how many of its rows belong to the face
NAIL = [8546, 8547, 8548, 8549, 8550, 8551]          # faces of the middle finger's nail in the base mesh; the next finger is 186 further on
THUMB = [9034, 9035, 9036, 9037, 9038, 9039]


def nail_points(f):
    """Left hand: the points of each nail, thumb first."""
    return [np.unique(f[THUMB])] + [np.unique(f[[n + 186 * k for n in NAIL] + [n + 38 * k for n in (9122, 9123)]]) for k in (-1, 0, 1, 2)]


def nails(base, v):
    """Per body point: 0 skin, .5 root of a nail to 1 at its free edge. The skin around it runs up from 0, which draws the fold."""
    f, _ = base.body_faces(); raw, v = v, v[:f.max() + 1]; out = np.zeros(len(v)); k = v[:, 0] < 0; mirror = np.where(k)[0]
    from scipy.spatial import cKDTree
    d, i = cKDTree(v[mirror] * [-1, 1, 1]).query(v[~k]); other = np.full(len(v), -1); other[np.where(~k)[0]] = mirror[i]
    for n, p in enumerate(nail_points(f)):
        a, e = base.bone(raw, f'finger{n + 1}-3.L'); s = (v[p] - a) @ (e - a); w = .5 + .5 * (s - s.min()) / np.ptp(s); out[p] = w; out[other[p]] = w
    return out


@numba.njit(cache=True)
def raster(uv, t, h, w):
    """Which triangle covers each pixel, and where in it. uv in pixels."""
    who = np.full((h, w), -1, np.int32); bary = np.zeros((h, w, 3), np.float32)
    for i in range(len(t)):
        a, b, c = uv[t[i, 0]], uv[t[i, 1]], uv[t[i, 2]]; det = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])
        if abs(det) < 1e-9: continue
        for y in range(max(0, int(min(a[1], b[1], c[1])) - 1), min(h, int(max(a[1], b[1], c[1])) + 2)):
            for x in range(max(0, int(min(a[0], b[0], c[0])) - 1), min(w, int(max(a[0], b[0], c[0])) + 2)):
                px, py = x + .5 - a[0], y + .5 - a[1]; q = (px * (c[1] - a[1]) - (c[0] - a[0]) * py) / det; r = ((b[0] - a[0]) * py - px * (b[1] - a[1])) / det
                if q >= -.02 and r >= -.02 and q + r <= 1.02: who[y, x] = i; bary[y, x, 0] = 1 - q - r; bary[y, x, 1] = q; bary[y, x, 2] = r
    return who, bary


def spread(a, known):
    """Carry the edge of an island outwards so that smaller versions of the texture do not bleed."""
    from scipy.ndimage import distance_transform_edt
    i = distance_transform_edt(~known, return_distances=False, return_indices=True); return a[i[0], i[1]]


def onto(F, box, size):
    """Position and normal of the body at every pixel of a crop of the skin texture."""
    t, tu, uv = F.tris['skin']; x, y, w, h = box; W, H = size; p = np.stack([(uv[:, 0] * 2048 - x) / w * W, ((1 - uv[:, 1]) * 2048 - y) / h * H], 1); q = p[tu]
    k = (q[:, :, 0].max(1) > 0) & (q[:, :, 0].min(1) < W) & (q[:, :, 1].max(1) > 0) & (q[:, :, 1].min(1) < H); who, b = raster(p, tu[k], H, W); tk = t[k]
    on = who >= 0; at = lambda a: (a[tk[who]] * b[..., None]).sum(2); n = at(F.n); return at(F.v), n / np.maximum(np.linalg.norm(n, axis=2, keepdims=True), 1e-9), on


S = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))


def face_marks(F, R):
    W, H = SIZE[0], FACE; from face import HEAD
    P, N, on = onto(F, HEAD, (W, H)); e = F.eyes[0]; x, y = abs(P[..., 0]), P[..., 1] - e[1]; front = S(-.2, .35, N[..., 2])
    mid = F.bv[(abs(F.bv[:, 0]) < .003) & (F.bv[:, 2] > e[2])]; chin = mid[(mid[:, 1] < e[1] - .08)]; chin = chin[:, 1].min() - e[1]; tip = mid[mid[:, 2].argmax()][1] - e[1]; lips = tip - .031          # height of the nose tip, the lips and the chin below the eyes
    # beard: moustache, chin and jaw, thin on the cheek, fading out on the neck
    line = np.interp(x, [0, .020, .030, .050, .066, .074], [tip - .012, tip - .015, lips + .004, lips + .012, -.050, -.010])          # upper edge of the beard
    beard = S(.007, -.007, y - line) * S(chin - .055, chin - .005, y) * S(.074, .066, x) * S(-.35, -.1, N[..., 2]); beard *= .55 + .45 * np.maximum(np.exp(-(x / .026) ** 2), S(-.02, -.035, y - lips) * S(.06, .03, x)); beard *= 1 - .55 * np.exp(-((x - .022) / .006) ** 2 - ((y - lips + .014) / .010) ** 2)
    dots = np.zeros((H, W)); im = Image.new('L', (W, H)); d = ImageDraw.Draw(im)
    for px, py in zip(R.uniform(0, W, 52000), R.uniform(0, H, 52000)):
        if R.random() < beard[int(py), int(px)] ** 1.3:
            a = R.normal(0, .5); L = R.uniform(1.5, 3.4); d.line([px, py, px + np.cos(a) * L, py + np.sin(a) * L], fill=int(R.uniform(110, 255)), width=1)
    dots = np.asarray(im) / 255.; red = np.clip(dots * .75 + blur(beard, 5) * .30, 0, 1) * on
    # freckles: across the nose and the cheekbones
    where = (np.exp(-((y + .034) / .015) ** 2) * S(.066, .030, x) + .25 * np.exp(-((y + .02) / .05) ** 2) * S(.07, .04, x)) * front * S(.012, .02, np.hypot(x - e[0], y)); green = np.zeros((H, W)); yy, xx = np.mgrid[0:H, 0:W]
    def blots(field, count, lo, hi, soft=.6):
        out = np.zeros((H, W))
        for px, py in zip(R.uniform(0, W, count), R.uniform(0, H, count)):
            i, j = int(py), int(px)
            if R.random() > field[i, j]: continue
            r = R.uniform(lo, hi) * (1 if R.random() < .8 else 1.6); m = int(r * 3) + 2; s = np.s_[max(0, i - m):i + m, max(0, j - m):j + m]; a = R.uniform(0, 3.14); u, w = (xx[s] - px) * np.cos(a) + (yy[s] - py) * np.sin(a), (yy[s] - py) * np.cos(a) - (xx[s] - px) * np.sin(a)
            out[s] = np.maximum(out[s], R.uniform(.35, 1) * np.exp(-((u / r) ** 2 + (w / r / R.uniform(.7, 1)) ** 2) ** (1 / soft) * .8))
        return out
    green = blots(where, 5200, 1.4, 3.2) * on
    # sun spots and the soft brown patches of later years: temples, cheekbones, forehead
    sun = (np.exp(-((y + .024) / .020) ** 2 - ((x - .052) / .016) ** 2) + .35 * S(.02, .05, y) * S(.075, .05, x) + .3 * np.exp(-((y + .05) / .03) ** 2) * S(.05, .065, x)) * S(-.5, .1, N[..., 2]); cloud = blur(R.normal(size=(H, W)), 16); cloud = S(.2, 1.6, cloud / cloud.std())
    blue = np.clip(blots(sun, 460, 3.5, 11, .8) * .8 + cloud * sun * .45, 0, 1) * on
    return np.dstack([red, green, blue]), on


def hand_marks(F, base, R):
    W, H = SIZE[0], SIZE[1] - FACE; P, N, on = onto(F, HANDS, (W, H)); left = P[..., 0:1] > 0; m = np.where(left, 1, -1) * [1, 0, 0] + [0, 1, 1]; P, N = P * m, N * m          # both hands are painted alike
    J = lambda n, i=0: F.place(base.bone(F.raw, n + '.L')[i]); wrist = J('wrist'); base_ = [J(f'finger{k}-1') for k in range(2, 6)]; along = base_[1] - wrist; reach = np.linalg.norm(along); along /= reach; over = base_[0] - base_[3]; over -= along * (along @ over); over /= np.linalg.norm(over); back = np.cross(along, over)
    if (J('finger1-2') - wrist) @ back > 0: back = -back
    u, t, up = (P - wrist) @ over, (P - wrist) @ along, N @ back; dorsal = S(.05, .55, up); high = np.zeros((H, W)); mm = 1e-3
    noise = lambda s: (lambda a: a / a.std())(blur(R.normal(size=(H, W)), s))
    # folds over the joints, deeper and closer on the back of the finger, one or two on the inside
    fold = np.zeros((H, W)); own = np.full((H, W), 9.)
    for k in range(1, 6):
        q = [J(f'finger{k}-{i}') for i in (1, 2, 3)] + [J(f'finger{k}-3', 1)]
        for i, (a, b) in enumerate(zip(q, q[1:])):
            d = b - a; L = np.linalg.norm(d); d = d / L; s = (P - a) @ d; r = np.linalg.norm(P - a - s[..., None] * d, axis=2); near = (r < 14 * mm)
            if i == 0 and k > 1: continue          # the knuckle itself is stretched smooth
            side = S(.0, .5, up) if k > 1 else S(-.2, .3, up + (N @ over) * .6); wob = noise(9) * .35 * mm
            for off, deep in ((-3.6, .35), (-2.2, .6), (-.9, .9), (.4, 1.), (1.7, .8), (3.0, .45)) if i == 1 or k == 1 else ((-1.6, .5), (-.4, .8), (.9, .6)):
                fold += near * side * deep * np.exp(-((s - off * mm + wob + (r - 7 * mm) * off * .03) / (.34 * mm)) ** 2)
            fold += near * (1 - side) * (.9 * np.exp(-((s + .6 * mm + wob) / (.42 * mm)) ** 2) + (.6 * np.exp(-((s - 1.5 * mm + wob) / (.36 * mm)) ** 2) if i == 1 else 0))
    # tendons and veins drawn on the flat back of the hand (.2 mm a pixel)
    A, B, px = 130, 190, .2; to = lambda a, b: ((a / mm + A / 2) / px, (b / mm + 60) / px); draw = lambda: Image.new('L', (int(A / px), int(B / px))); ten, vein, palm = draw(), draw(), draw()
    flat = [((b - wrist) @ over, (b - wrist) @ along) for b in base_]; lines = []
    for a, b in flat: ImageDraw.Draw(ten).line([to(a * .35, .22 * reach), to(a * .72, .62 * reach), to(a, b - 2 * mm)], fill=200, width=int(2.6 / px), joint='curve')
    gaps = [((flat[i][0] + flat[i + 1][0]) / 2, (flat[i][1] + flat[i + 1][1]) / 2 - 3 * mm) for i in range(3)]; join = [(.10, .52), (-.04, .40), (-.15, .56)]; ends = [(.13, -.55), (.03, -.6), (-.12, -.6)]
    def wavy(a, b, w):
        p = np.linspace(0, 1, 14)[:, None]; c = np.array(a) + (np.array(b) - a) * p; c[1:-1] += np.cumsum(R.normal(0, .55, (12, 2)), 0) * mm * np.sin(np.pi * p[1:-1]); ImageDraw.Draw(vein).line([to(*x) for x in c], fill=int(R.uniform(150, 235)), width=int(w / px), joint='curve'); return c
    j = [(a * reach, b * reach) for a, b in join]
    for g, a, b in zip(gaps, j, ends): wavy(g, a, 1.5); wavy(a, (b[0] * reach, b[1] * reach), 2.1)
    wavy(j[0], j[1], 1.4); wavy(j[1], j[2], 1.2); wavy((flat[0][0] + 6 * mm, flat[0][1] - 12 * mm), j[0], 1.3); wavy((flat[3][0] - 3 * mm, flat[3][1] - 10 * mm), j[2], 1.3)
    for p in ([(.40, .74), (.20, .70), (.02, .56), (-.2, .46), (-.34, .44)], [(-.46, .80), (-.22, .74), (.02, .80), (.16, .96)], [(.40, .72), (.22, .56), (.13, .32), (.12, .06)]): ImageDraw.Draw(palm).line([to(a * reach, b * reach) for a, b in p], fill=255, width=int(.8 / px), joint='curve')          # the three lines of the palm
    def read(im, s): a = blur(np.asarray(im) / 255., s); i, k = to(u, t); return a[k.astype(int).clip(0, a.shape[0] - 1), i.astype(int).clip(0, a.shape[1] - 1)] * (t > -30 * mm)
    hand = S(reach + 4 * mm, reach - 10 * mm, t); v = read(vein, 6.5) * dorsal * hand * 1.5 * S(.0, .30, t / reach); tendon = read(ten, 7) * dorsal * S(reach, reach - 14 * mm, t); inner = read(palm, 1.6) * S(.0, .5, -up) * S(reach + 2 * mm, reach - 3 * mm, t)
    grain = noise(1.1) * .5 + noise(2.2) * .4; knuckle = sum(np.exp(-(((u - a) / (7 * mm)) ** 2 + ((t - b) / (6 * mm)) ** 2)) for a, b in flat) * dorsal
    red = .5 + .20 * tendon - .30 * np.clip(fold, 0, 1.2) - .30 * inner + (.022 + .02 * knuckle) * grain + .05 * knuckle
    spots = np.zeros((H, W)); near = lambda c: np.linalg.norm(P - c, axis=2)
    for _ in range(70):
        c = wrist + over * R.uniform(-.5, .5) * reach + along * R.uniform(-.1, 1.5) * reach + back * .012; r = R.uniform(.7, 2.2) * mm * (1 if R.random() < .85 else 1.7); q = np.hypot((u - (c - wrist) @ over) * R.uniform(.8, 1.2), t - (c - wrist) @ along); spots = np.maximum(spots, R.uniform(.35, 1) * np.exp(-(q / r) ** 4) * dorsal)
    return np.dstack([red, v, spots]).clip(0, 1), on


def sheet(F, base, out):
    """F: the reference woman or man; the texture layout is the same for both."""
    R = np.random.default_rng(8); a, ka = face_marks(F, R); b, kb = hand_marks(F, base, R); a = spread(a, ka); b = spread(b, kb); s = np.vstack([a, b])
    Image.fromarray((s * 255).round().clip(0, 255).astype('u1')).save(f'{out}/marks.webp', quality=88, method=5)
