"""Refit the CC0 Quaternius formal skirt on the existing two skin meshes.

Run python3 scripts/bake-formal-skirt.py [path/to/unmodified/f-formal-legs.glb].
An already fitted asset is left alone. The constants are in this pack's signed
16-bit bind space. The waist remains at the same height as the formal blouse.
"""
from collections import defaultdict
import hashlib
import json
import math
from pathlib import Path
import struct
import sys

SOURCE = '847290d75854dc4e2bdda813e32beedee7cd3311da7e2bbbc753080afa007aa9'
PACK = struct.Struct('<4B3h2x3h2x4B')
BODY, LEFT, RIGHT = 1, 54, 56


def ramp(u):
    return max(0, min(1, u))


def fit(p, weights, normal, skin):
    x, y, z = p
    if skin:
        # Only the concealed open ring above the knee. Extend it into the
        # skirt to keep its cut edge above the swinging hem.
        if y > 6500:
            x = .68*x + math.copysign(.32*7300, x)
            y += 3500 - .32*z
            z = .68*z - .32*530
            weights = {LEFT if x > 0 else RIGHT: 237, BODY: 18}
    else:
        # Ease the left/right leg weights across the middle. The waist
        # retains its original joints. The front stays clear of seated hands.
        flare = ramp((24300-y)/12600)
        first = .8 * ramp((28000-y)/9000)
        share = .5 + .425 * max(-1, min(1, x/12000))
        sweep = .5 + (.37 if z > 0 else .36) * max(-1, min(1, x/6900))
        total = weights.get(LEFT, 0) + weights.get(RIGHT, 0)
        left = weights.get(LEFT, 0) * (1-first) + total * first * share
        left = left * (1-flare) + total * flare * sweep
        body = flare * (.085 if z > 0 else .045)
        weights[LEFT], weights[RIGHT] = left * (1-body), (total-left) * (1-body)
        weights[BODY] = weights.get(BODY, 0) + total * body

        # Subtle folds use the existing cross sections and their normals.
        theta = math.atan2(x, z)
        fold = .017 * ramp((28100-y)/19000)
        width = 1 - fold * math.cos(5*theta)
        # A shallow front lip keeps the striped tee tucked in. Leave room
        # for the crossbody pouch and hands beside the upper hip.
        waist = ramp((y-25300)/6500) * ramp((z-3000)/3000)
        z += 540 * waist * ramp(1 - (x/7500)**2)
        side = ramp((abs(x)-9500)/2700) * ramp((y-10800)/6800) * ramp((29100-y)/6000)
        x *= (1 + .03*flare - .045*side) * width
        z *= (1 + (.24 if z > 0 else .26)*flare) * width
        y += 2660*ramp((10200-y)/4100) + .55*(2300-y)*ramp((10200-y)/4000)
        # Keep the back under the seated hip from sinking through the bench.
        # Preserve the outer hem for the leading thigh during the run cycle.
        rear = ramp((-z-1500)/6400) * ramp((24500-y)/6200) * ramp((y-9900)/8300)
        z += 1150 * rear
        y -= 900 * ramp((z+2400)/6400) * ramp((9500-y)/4700)
        tilt = 20 * fold * math.sin(5*theta)
        normal[0] -= tilt * math.cos(theta)
        normal[2] += tilt * math.sin(theta)
    bones = sorted(weights, key=lambda i: (-weights[i], i))[:4]
    mix = [round(weights[i]) for i in bones]
    mix[0] += 255 - sum(mix)
    bones = [i if w else 0 for i, w in zip(bones, mix)] + [0] * (4-len(bones))
    mix += [0] * (4-len(mix))
    size = math.hypot(*normal)
    return PACK.pack(*bones, round(x), round(y), round(z),
                     *(round(32767*n/size) for n in normal), *mix)


def repack(j, views, primitive):
    attrs = [j['accessors'][i] for i in primitive['attributes'].values()]
    vi = attrs[0]['bufferView']
    skin = j['materials'][primitive['material']]['name'] == 'Skin'
    raw = list(PACK.iter_unpack(views[vi]))
    sums = defaultdict(lambda: [0, 0, 0])
    influences = {}
    points = []
    for r in raw:
        p = r[4:7]
        w = {i: v for i, v in zip(r[:4], r[-4:]) if v}
        # Two almost coincident points in the top cap had different joints.
        if not skin and p == (0, 32667, 1076):
            p = (0, 32659, 1076)
            w = {BODY: 187, 2: 34, LEFT: 17, RIGHT: 17}
        if influences.setdefault(p, w) != w:
            raise ValueError('Unmatched skin weights')
        points.append(p)
        for k in range(3):
            sums[p][k] += r[7+k]

    # Bake the same normal smoothing as the avatar loader and share corners.
    remap = {p: i for i, p in enumerate(sums)}
    result = bytearray()
    for p, n in sums.items():
        result.extend(fit(p, influences[p], [v/math.hypot(*n) for v in n], skin))
    views[vi] = result
    for a in attrs:
        a['count'] = len(remap)
    pos = j['accessors'][primitive['attributes']['POSITION']]
    pos['min'], pos['max'] = [[fn(v) for v in zip(*(r[4:7] for r in PACK.iter_unpack(result)))] for fn in (min, max)]
    ix = j['accessors'][primitive['indices']]
    target = views[ix['bufferView']]
    offset = ix.get('byteOffset', 0)
    fmt = '<' + str(ix['count']) + 'H'
    updated = [remap[points[i]] for i in struct.unpack_from(fmt, target, offset)]
    struct.pack_into(fmt, target, offset, *updated)


def bake(source, path):
    data = source.read_bytes()
    n, = struct.unpack_from('<I', data, 12)
    j = json.loads(data[20:20+n])
    if hashlib.sha256(data).hexdigest() != SOURCE:
        if j['accessors'][7]['count'] == 75 and source == path:
            return
        raise ValueError('Use the original Quaternius formal skirt pack')
    blob = data[28+n:]
    views = [bytearray(blob[v['byteOffset']:v['byteOffset']+v['byteLength']]) for v in j['bufferViews']]
    for mesh in j['meshes']:
        for p in mesh['primitives']:
            repack(j, views, p)
    out = bytearray()
    for v, chunk in zip(j['bufferViews'], views):
        v.update(byteOffset=len(out), byteLength=len(chunk))
        out.extend(chunk)
        out.extend(b'\0' * (-len(out) % 4))
    j['buffers'][0]['byteLength'] = len(out)
    header = json.dumps(j, separators=(',', ':')).encode()
    header += b' ' * (-len(header) % 4)
    path.write_bytes(struct.pack('<5I', 0x46546C67, 2, len(out)+len(header)+28, len(header), 0x4E4F534A)
                     + header + struct.pack('<II', len(out), 0x004E4942) + out)


if __name__ == '__main__':
    dest = Path('public/avatar-assets/parts/f-formal-legs.glb')
    bake(Path(sys.argv[1]) if len(sys.argv) > 1 else dest, dest)
