"""Read and pack the single-buffer GLBs in public/avatar-assets."""
import json
import struct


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
