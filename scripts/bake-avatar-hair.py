"""Repack the CC0 Quaternius hair strands with a longitudinal UV chart.

Run python3 scripts/bake-avatar-hair.py [unpacked-parts-directory] from
the project root. With no argument, process fresh parts in place. Existing
charts are skipped. Only the hair primitive and its own indices are edited.
The fitted coordinates below are specific to the CC0 pack's quantized space.
"""
from collections import defaultdict
import json
import math
from pathlib import Path
import struct
import sys


# Guard against silently sculpting other packs or small eyebrow primitives.
SOURCES = {
    'f-adventurer-head': 574, 'f-casual-head': 4320, 'f-scifi-head': 4132,
    'f-soldier-head': 4974, 'f-suit-head': 4320, 'f-witch-head': 4684,
    'm-adventurer-head': 6380, 'm-beach-head': 3336, 'm-casual2-head': 2436,
    'm-casualhoodie-head': 2876, 'm-king-head': 4852, 'm-suit-head': 3920,
}


def read(path):
    data = path.read_bytes()
    magic, version, size, n, tag = struct.unpack_from('<5I', data)
    assert (magic, version, size, tag) == (0x46546C67, 2, len(data), 0x4E4F534A)
    j = json.loads(data[20:20+n])
    assert struct.unpack_from('<II', data, 20+n) == (len(data)-28-n, 0x004E4942)
    return j, data[28+n:]


def write(path, j, views):
    body = bytearray()
    for view, raw in zip(j['bufferViews'], views):
        view.update(byteOffset=len(body), byteLength=len(raw))
        body.extend(raw)
        body.extend(b'\0' * (-len(body) % 4))
    j['buffers'][0]['byteLength'] = len(body)
    header = json.dumps(j, separators=(',', ':')).encode()
    header += b' ' * (-len(header) % 4)
    head = struct.pack('<5I', 0x46546C67, 2, 28+len(header)+len(body), len(header), 0x4E4F534A)
    path.write_bytes(head + header + struct.pack('<II', len(body), 0x004E4942) + body)


def contour(p, root, row, name, seed):
    # The front rings of the two swept cuts pierced the forehead. Ease the
    # roots onto its arc and blend the next three rows into the crown.
    short = name in ('m-casualhoodie-head', 'm-casual2-head')
    x, y, z = p
    if short and row < 4 and root[1] > 7500 and root[2] > 10000:
        long = name == 'm-casual2-head'
        weight = min(1, max(0, (14300-abs(x))/3800))
        target = (15300 if long else 12700) - .000010 * x*x + 550 * math.sin((x+1300)*.00041) + 400 * math.sin(seed)
        front = (29450 if long else 21450) - .000024 * x*x
        if row == 0:
            y += round(.83 * weight * (target-y))
            z += round(.90 * weight * (front-z))
        else:
            rise = max(0, y-target)
            cap = front + 860 - .15*rise - .000020*rise*rise
            z += round(.86 * weight * min(1, max(0, (18700-rise)/9000)) * max(0, cap-z))
    if short:
        x += round(.18 * max(0, y-11000) * min(1, max(0, z/10000)))
    if name != 'm-beach-head':
        y -= round(.24 * max(0, y-23500)**2 / 9267)
    if short and y > 25000:
        dz = z - (8300 if name == 'm-casual2-head' else 1000)
        dome = 30600 - .000017 * (x - 500)**2 - .0000075 * dz**2
        y += round(.78 * min(1, (y-25000)/2100) * max(0, dome-y))
    return x, y, z


def charts(points, indices, name):
    # Match split quad corners before following connected locks. In the
    # source pack each longitudinal section is a loop of four corners.
    adj = defaultdict(set)
    for i in range(0, len(indices), 3):
        tri = [points[q] for q in indices[i:i+3]]
        for p in tri:
            adj[p].update(tri)

    # Ease the angular ear cutout on the small source cap. It left the
    # sky visible above the ears of heads with longer original hairstyles.
    temple = {(18830, -5036, 10073):(18100, -5270, 11690),
              (20242, 3660, 10433):(19600, 3300, 12200),
              (20542, -700, -7212):(19800, -5500, -4700),
              (21206, 9837, 828):(20900, -3100, 2450),
              (20638, 9013, 5436):(20800, -3100, 5400),
              (21018, 5216, 6356):(20600, -2800, 6600),
              (22010, 6940, -1120):(20700, -3800, -500)}
    original_order = {p: i for i, p in enumerate(dict.fromkeys(points))}
    assigned = set()
    tex = {}
    shape = {}
    for start in original_order:
        if start in assigned:
            continue
        lock = set()
        stack = [start]
        while stack:
            p = stack.pop()
            if p in lock:
                continue
            lock.add(p)
            stack.extend(adj[p] - lock)
        assigned.update(lock)
        verts = sorted(lock, key=original_order.__getitem__)
        order = {p: i for i, p in enumerate(verts)}
        count = len(verts)
        rings = count // 4
        regular = count > 16 and count % 4 <= 1 and all(abs(order[p]//4-order[q]//4) <= 1 for p in verts for q in adj[p])
        seed = sum(start) * .035
        root = tuple(sum(q)/4 for q in zip(*verts[:4]))
        for i, p in enumerate(verts):
            shape[p] = p
            row = i // 4
            t = row / max(1, rings)
            if regular:
                if 0 < row < rings - 1:
                    shape[p] = tuple(round(x + .21 * ((a+b)/2 - x)) for x, a, b in zip(p, verts[i-4], verts[i+4]))
                shape[p] = contour(shape[p], root, row, name, seed)
                u = None if row == rings else (i % 4) / 4
                phase = .24 + .14 * math.sin(seed) + .004 * math.sin(t * 7 + seed)
            else:
                # Skull caps curve from the forehead towards the nape.
                x, y, z = p
                if name == 'f-adventurer-head' and (abs(x), y, z) in temple:
                    w, y, z = temple[abs(x), y, z]
                    shape[p] = x, y, z = (w if x > 0 else -w), y, z
                u = math.atan2(x, y+4500) / (2 * math.pi) + .5
                t = (z + 32768) / 65536
                phase = .2
            tex[p] = u, t, phase, 1 if regular else 4
    return shape, tex


def repack(j, views, primitive, name):
    attributes = primitive['attributes']
    attrs = {k:j['accessors'][v] for k, v in attributes.items()}
    vid = attrs['POSITION']['bufferView']
    view = j['bufferViews'][vid]
    # Guard the interleaved KHR_mesh_quantization layout and shared index buffer.
    assert view['byteStride'] == 24
    assert {a['bufferView'] for a in attrs.values()} == {vid}
    assert {i for i, a in enumerate(j['accessors']) if a.get('bufferView') == vid} == set(attributes.values())
    assert [attrs[a].get('byteOffset', 0) for a in ('JOINTS_0', 'POSITION', 'NORMAL', 'WEIGHTS_0')] == [0, 4, 12, 20]
    assert [attrs[a]['componentType'] for a in ('JOINTS_0', 'POSITION', 'NORMAL', 'WEIGHTS_0')] == [5121, 5122, 5122, 5121]
    raw = views[vid]
    records = list(struct.iter_unpack('<4s3h2x3h2x4s', raw))
    pos = [r[1:4] for r in records]
    ix = j['accessors'][primitive['indices']]
    assert ix['componentType'] == 5123 and ix['type'] == 'SCALAR'
    src = views[ix['bufferView']]
    fmt = '<' + str(ix['count']) + 'H'
    offset = ix.get('byteOffset', 0)
    indices = struct.unpack_from(fmt, src, offset)
    shape, tex = charts(pos, indices, name)
    # A smooth normal across old hard faces, including the two UV seam copies.
    sums = defaultdict(lambda: [0, 0, 0])
    for p, r in zip(pos, records):
        for k in range(3):
            sums[p][k] += r[4+k]
    normals = {}
    for p, n in sums.items():
        length = math.hypot(*n) or 1
        normals[p] = tuple(round(v * 32767 / length) for v in n)
    verts = {}
    remap = []
    for i in range(0, len(indices), 3):
        tri = indices[i:i+3]
        us = [tex[pos[k]][0] for k in tri if tex[pos[k]][0] is not None]
        seam = max(us) - min(us) > .5
        def wrap(u):
            return u + 1 if seam and u < .5 else u
        for k in tri:
            p = pos[k]
            u, t, phase, repeats = tex[p]
            # A tapered point takes the mean U of its two neighbours.
            a = wrap(u) if u is not None else sum(map(wrap, us)) / len(us)
            # The shared strip wraps eight times over [0, 1].
            uv = round((phase + .125 * repeats * a) * 65535), round(t * 65535)
            key = records[k][0], shape[p], normals[p], records[k][-1], uv
            remap.append(verts.setdefault(key, len(verts)))
    struct.pack_into(fmt, src, offset, *remap)
    views[vid] = b''.join(struct.pack('<4s3h2x3h2x4s2H', joints, *p, *n, weights, *uv) for joints, p, n, weights, uv in verts)
    view['byteStride'] = 28
    for a in attrs.values():
        a['count'] = len(verts)
    for bound in ('min', 'max'):
        attrs['POSITION'][bound] = [(min if bound=='min' else max)(q) for q in zip(*shape.values())]
    attributes['TEXCOORD_0'] = len(j['accessors'])
    j['accessors'].append(dict(type='VEC2', componentType=5123, count=len(verts), normalized=True, bufferView=vid, byteOffset=24))
    material = j['materials'][primitive['material']]
    material.setdefault('extras', {})['hairFlow'] = 1
    return len(pos), len(verts)


def bake(source, dest):
    j, body = read(source)
    for mesh in j['meshes']:
        for primitive in mesh['primitives']:
            attrs = primitive['attributes']
            material = j['materials'][primitive['material']]
            if 'TEXCOORD_0' in attrs or 'hair' not in material['name'].lower():
                continue
            count = j['accessors'][attrs['POSITION']]['count']
            if count < 100:
                continue
            if count != SOURCES[source.stem]:
                raise ValueError(f'Unexpected hair topology in {source.name}')
            views = []
            for view in j['bufferViews']:
                offset = view.get('byteOffset', 0)
                views.append(bytearray(body[offset:offset+view['byteLength']]))
            sizes = repack(j, views, primitive, source.stem)
            before = source.stat().st_size
            write(dest, j, views)
            print(source.name, *sizes, before, dest.stat().st_size)
            return


if __name__ == '__main__':
    parts = Path('public/avatar-assets/parts')
    originals = Path(sys.argv[1]) if len(sys.argv) > 1 else parts
    for name in SOURCES:
        filename = name + '.glb'
        bake(originals / filename, parts / filename)
