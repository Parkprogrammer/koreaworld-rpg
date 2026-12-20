"""Bake illumination for the three shop layouts. +Y up, +Z toward the windows.

Run Blender after build_cafe_floor.py, build_cafe_bar.py, build_shop_kitchen.py,
build_shop_dining.py and build_shopfront.py. Requires numpy, scipy and Pillow.
blender -b -t 1 --factory-startup --python-exit-code 1 -P scripts/blender/bake_shop_light.py

R holds contact, paint and floor reflectance. G holds electric light. B holds
light through the glazing. The game controls the last two with its clock.
The sun here is illustrative. The fictional shop has no measured orientation.
"""

import argparse
import json
import struct
import sys
from math import cos, pi, sin, sqrt
from pathlib import Path

import numpy as np
from mathutils.bvhtree import BVHTree
from PIL import Image
from scipy.ndimage import gaussian_filter

PUBLIC = Path(__file__).resolve().parents[2] / 'public'
T7 = [(-2.75, -1.85), (0., -1.85), (2.75, -1.85), (-2.75, 1.), (0., 1.),
      (2.75, 1.), (-2.9, 3.45)]
T4 = [(-2.6, -.6), (2., -.6), (-2.6, 2.2), (2., 2.2)]


def read_mesh(pack, key, *, colors=False):
    """Use exactly the packed triangles. Only the uncompressed source GLBs."""
    data = (PUBLIC / 'zones' / ('interior-' + pack + '.glb')).read_bytes()
    end = 20 + struct.unpack_from('<I', data, 12)[0]
    gltf = json.loads(data[20:end])
    prim = next(m for m in gltf['meshes'] if m['name'] == key)['primitives'][0]

    def array(i, code, dtype):
        acc = gltf['accessors'][i]
        view = gltf['bufferViews'][acc['bufferView']]
        assert acc['componentType'] == code and 'byteStride' not in view
        start = end + 8 + view.get('byteOffset', 0) + acc.get('byteOffset', 0)
        size = {'VEC3':3,'VEC4':4,'SCALAR':1}[acc['type']]
        n = acc['count'] * size
        return np.frombuffer(data, dtype, count=n, offset=start).reshape(-1, max(3,size))
    geo = array(prim['attributes']['POSITION'], 5126, '<f4'), array(prim['indices'], 5123, '<u2')
    if colors:
        return *geo, array(prim['attributes']['COLOR_0'], 5121, 'u1')[:,:3] / 255.
    return geo


def build_tree(layout):
    verts, faces = [], []

    def insert(pack, key, places):
        v, f = read_mesh(pack, key)
        for x, z in places:
            faces.extend((f.astype(np.int32) + len(verts)).tolist())
            verts.extend((v + (x, 0, z)).tolist())
    if layout == 'cafe':
        for kit in ('bar', 'floor'):
            insert('cafe-' + kit, kit, [(0, 0)])
    else:
        insert('dining', layout, T7)
        insert('kitchen', 'kitchen', [(0, 0)])
    return BVHTree.FromPolygons(verts, faces, all_triangles=True)


def surface(which, width, cafe):
    # One contiguous floor, two long walls, back wall and ceiling.
    u = (np.arange(width) + .5) / width
    v = u if which == 0 else u[:width//4]*4
    a,b = np.meshgrid(u-.5, v)
    if which in (0, 4):
        return 9*a, 0*a + (.001 if not which else 3.199), (b-.5)*10, (1 if not which else -1)
    if which == 3:
        return 9*a, b*3.2, 0*a + (-4.949 if cafe else -3.239), 2
    sign = -1 if which == 1 else 1
    return 0*a+sign*(4.449 if cafe else 4.404), b*3.2, 10*a, -3*sign


def occlusion(tree, points, normal, count):
    # Cosine weighted rays, with a denser short range layer at the feet.
    rays = []
    for i in range(count):
        f = (i+.5)/count
        angle = pi*(3-sqrt(5))*i
        a,b,c = sqrt(f)*cos(angle), sqrt(f)*sin(angle), sqrt(1-f)
        ray = {1:(a,c,b), -1:(a,-c,b), 2:(a,b,c), 3:(c,b,a), -3:(-c,b,a)}
        rays.append(ray[normal])
    cast = tree.ray_cast
    def trace(p):
        blocked = 0.
        for r in rays:
            d = cast(p,r,1.25)[3]
            if d is not None:
                blocked += (1-d*.8)**2 / (1+1.9*d)
        return blocked/count
    return np.fromiter(map(trace,points), dtype='f', count=len(points))


def lit(x, y):
    x = abs(x)
    if 2.108 < y < 2.338:
        return .028 < x < 1.138 or 1.462 < x < 2.822 or 2.878 < x < 4.238
    return ((.053 < x < 1.095 and .151 < y < 2.052) or
            ((1.462 < x < 2.822 or 2.878 < x < 4.238) and .662 < y < 2.052))


def sunlight(tree, points):
    # A small area emitter, softening the shadows with distance. Apertures
    # use the clear dimensions of build_shopfront, including the transoms.
    cast = tree.ray_cast
    def cast_ray(p):
        x,y,z = p
        dist = 4.992-z
        if dist <= 0 or y + .52*dist > 2.34:
            return 0
        d = dist*1.28
        return sum(lit(x+a*dist,y+b*dist) and cast(p,(a,b,1.),d)[0] is None
                   for a,b in ((.394,.527),(.404,.531),(.396,.539),(.404,.536)))/4
    return np.fromiter(map(cast_ray,points), dtype='f', count=len(points))


def soft_shadow(tree, points, x, z, anchors, width):
    """Block nearby pendants, soften the footprint with blocker height."""
    cast = tree.ray_cast
    def down(p):
        d = cast(p,(0,1,0),1.18)[3]
        return 1.3 if d is None else d

    d = np.fromiter(map(down,points), dtype='f', count=len(points)).reshape(x.shape)
    shade = np.zeros_like(x)
    for lo,hi,blur,intensity in ((-.05,.12,.031,.71),(.12,.6,.061,.51),(.6,1.21,.098,.34)):
        mask = ((d > lo) & (d <= hi)).astype('f')
        shade += gaussian_filter(mask,width*blur/9.)*intensity
    # A pedestal lamp can cast a shadow under a table even though the lamp
    # itself hangs behind the camera. Test only the nearest lights to keep
    # the offline bake small. Fans above grills are indirect.
    px,pz = np.asarray(anchors).T
    indices = ((x.ravel()[:,None]-px)**2+(z.ravel()[:,None]-pz)**2).argmin(axis=1)
    def hidden(p,i):
        dx,dz = px[i]-p[0],pz[i]-p[2]
        if dx*dx+dz*dz > 3.1:
            return False
        length = sqrt(dx*dx+dz*dz+2.37**2)
        return cast(p,(dx,2.37,dz),length)[3] is not None
    mask = np.fromiter(map(hidden,points,indices), dtype='f', count=len(points)).reshape(x.shape)
    direct = gaussian_filter(mask,width*.076/9.)
    return np.maximum(.19,1.-shade), 1.-.85*direct

def lighting(layout, which, tree, w, rays):
    cafe = layout == 'cafe'
    x,y,z,normal = surface(which, w, cafe)
    points = np.stack([x,y,z],axis=-1).reshape(-1,3).tolist()
    ao = occlusion(tree, points, normal, rays).reshape(x.shape)
    ao = .66*ao + .34*gaussian_filter(ao,w/240)
    near_wall = np.minimum(4.5-np.abs(x),5-np.abs(z)) if not which or which == 4 else y
    bounce = 1.-.32*np.exp(-np.maximum(0,near_wall)/.155)
    ambient = np.maximum(.09, (1.-1.12*ao)*bounce)
    # Materials are part of the bake, so following wood grain does not add
    # a shader noise function. Share the plank pitch with the fallback.
    rng = np.random.default_rng(532 + which)
    if which == 0 and cafe:
        grain = gaussian_filter(rng.standard_normal(x.shape), (.44,6))
        grain += .7*gaussian_filter(rng.standard_normal(x.shape), (.28,1.5))
        row = np.floor(z/.18).astype(int)
        board = np.floor(x/1.2+(row%2)*.5).astype(int)
        ambient *= rng.uniform(.84,1.03,(60,12))[row,board] + .225*grain
    elif which != 4:
        ambient *= .966+.016*rng.standard_normal(x.shape)
    warm = np.zeros_like(x)
    daylight = np.zeros_like(x)
    def pool(dx, dz):
        return np.exp(-dx*dx-dz*dz)
    anchors = T4 if cafe else T7
    if which == 0:
        for a,b in anchors:
            warm += .58*pool((x-a)/1.29,(z-b)/1.04)
        for a in (-2.2,2.2):
            warm += .4*pool((x-a)/1.58,(z+2.26)/.92)
        if cafe:
            warm += .61*pool((x-3.9)/.86,(z-.76)/1.62)
        ao_floor, pool_floor = soft_shadow(tree,points,x,z,anchors,w)
        ambient *= ao_floor
        warm *= pool_floor
    if which in (1,2):
        if cafe:
            centers = (-1.6,.4,2.2) if which == 1 else (-.15,.8,1.75)
        else:
            centers = (-1.85,1.,3.45)
        for b in centers:
            warm += .52*pool((z-b)/(.49 + np.abs(y-2.17)*.39),(y-1.8)/.8)
            warm += .42*pool((z-b)/.61,(y-2.77)/.44)
        warm += .19*pool(0,(y-3.1)/.29)
    if which == 3:
        warm = .82*pool((x+1.04)/1.84,(y-1.86)/.98)
    if which == 4:
        for a,b in anchors:
            warm += .73*pool((x-a)/.82,(z-b)/.82)
        if cafe:
            for b in (-2.03,.78,3.58):
                for a in (-3.768,3.768):
                    warm += .69*pool((x-a)/.66,(z-b)/.72)
    if which in (0,1):
        sun = sunlight(tree, points).reshape(x.shape)
        daylight += gaussian_filter(sun,w/710) * (.77 if not which else .5)
    if which != 3:
        daylight += np.exp(-np.maximum(0,4.98-z)/1.45)*.25
    ambient *= .925
    return np.stack([ambient, warm, daylight], axis=-1)


def glazing(layout, w):
    """Shop glass uses the same RGBA allocation as the room lights.

    A local projection of the actual counter and lamp positions gives two
    reflection distances. It is an approximation and ignores moving people.
    Offset the encoding above zero to preserve RGB on premultiplying decoders.
    """
    cafe = layout == 'cafe'
    verts, faces, colors = read_mesh('cafe-bar','bar',colors=True) if cafe else \
        read_mesh('kitchen','kitchen',colors=True)
    tree = BVHTree.FromPolygons(verts.tolist(),faces.tolist(),all_triangles=True)
    lum = np.sqrt(colors[faces].mean(axis=1) @ [.33,.55,.12])
    u = (np.arange(w)+.5)/w
    x,t = np.meshgrid(9*(u-.5),u[:w//2]*2)
    back = np.zeros_like(x)
    for i,(a,b) in enumerate(zip(x.ravel(),t.ravel())):
        p,n,idx,_ = tree.ray_cast((a,b*3.2,1.),(0,0,-1))
        if p is not None:
            back.flat[i] = lum[idx] * (.69+.29*n.y+.09*n.z)
    back = gaussian_filter(back,(1.08, .8))
    # Plan of the lit undersides of the pendants or the charcoal grates.
    z = 10*t-5
    lamps = np.zeros_like(x)
    for a,b in T4 if cafe else T7:
        d = np.hypot(x-a,z-b)
        lamps += .17*np.exp(-(d/.42)**2) + .64*np.exp(-(d/.107)**2)
        lamps += .28*(d<(.15 if layout=='grill' else .225))
    lamps = gaussian_filter(lamps,(.43,.8))

    # Tileable pinned droplets and a few long trails. Bright lower rims and
    # dark shoulders are stored as one signed contrast field.
    rng = np.random.default_rng(6473)
    drops = np.zeros((w,w))
    for i in range(1150):
        x0,y0 = rng.uniform(0,w,2)
        r = w*(.00145+.0049*rng.random()**4)
        stretch = rng.uniform(1.08,1.75)
        trail = i < 28
        y1 = y0 + (w*rng.uniform(.035,.52) if trail else 0)
        xi = np.arange(int(x0-2.5*r), int(x0+2.5*r)+1)
        yi = np.arange(int(y0-3.4*r), int(y1+3.4*r)+1)
        dx,dy = np.meshgrid((xi-x0)/r,(yi-y0)/(r*stretch))
        v = np.hypot(dx,dy)
        bead = .85*np.exp(-1.5*dx**2-6*(dy+.54)**2)-.57*np.exp(-.8*dx**2-2*(dy-.31)**2)
        bead += .48*np.exp(-16*(v-.90)**2)*np.clip(.55*dx+.75*dy,0,1)
        if trail:
            q = dx+.36*np.sin(.14*dy)
            bead += np.where(dy>.4,(.21*np.exp(-4*(q-.31)**2)-.28*np.exp(-6*(q+.18)**2)) *
                             np.clip(1-(dy*stretch*r)/(y1-y0),0,1),0.)
        drops[np.ix_(yi%w,xi%w)] += bead
    field = np.vstack([.5+.5*drops,back,lamps])
    return np.uint8(96 + 5*np.rint(31*np.clip(field,0,1)))


def bake(layout, args):
    tree = build_tree(layout)
    result = []
    for i in range(5):
        print('Lighting',layout,i,flush=True)
        result.append(lighting(layout,i,tree,args.width,args.rays))
    # flipY=false. BC-style color subsampling bleeds between illumination
    # channels, so use lossless WebP with small quantization at bake time.
    raw = np.clip(np.concatenate(result,axis=0),0,1)
    raster = np.uint8(np.rint(raw*[50,42,42])*[5,6,6])
    raster = np.dstack((raster,glazing(layout,args.width)))
    out = args.out / ('interior-' + layout + '-light.webp')
    Image.fromarray(raster).save(out,lossless=True,method=6)
    assert out.stat().st_size <= 256*1024
    print(out.name, out.stat().st_size, raster.shape, flush=True)


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--out', type=Path, default=PUBLIC/'textures')
    parser.add_argument('--width', type=int, default=512, choices=[128,256,512])
    parser.add_argument('--rays', type=int, default=32)
    parser.add_argument('layouts', nargs='*', default=['cafe','bap','grill'])
    args = parser.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
    args.out.mkdir(parents=True,exist_ok=True)
    for tag in args.layouts:
        bake(tag,args)
