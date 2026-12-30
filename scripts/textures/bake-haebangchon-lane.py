"""Pictures of the lane of Sinheung Market (Haebangchon): shop fronts with a room behind them, sign boards, walls, plants and fittings.

pip install bpy pillow numpy          (Blender as a module, 5.3)
python3 scripts/textures/bake-haebangchon-lane.py FONT_DIR /tmp/lane [name ...]      one cell or all, `all` packs only what is there
FONT_DIR: Google Fonts, SIL OFL 1.1 (https://github.com/google/fonts/tree/main/ofl), the files in FONT below.
Writes public/textures/haebangchon_lane.webp (day) and haebangchon_lane_glow.webp (what shines at night, half the size).
CELLS is copied by hand to public/markets/haebangchon-cells.js; tests/market-haebangchon.mjs compares the two.

Everything is modelled here. Photographs and road view of the market were looked at for kinds of boards, doors and walls; none is in the picture.
Trades, words and layouts are invented, no board copies a real shop. 1953 stands on the market's own board.
The rooms come from bake-shop-rooms.py. Metres, a front looks down -Y and stands on z = 0.
"""
import importlib.util, math, os, random, sys
import bpy
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('rooms', os.path.join(HERE, 'bake-shop-rooms.py')); R = importlib.util.module_from_spec(spec); spec.loader.exec_module(R)
block, rod, cyl, oval, area, bottle, plant = R.block, R.rod, R.cyl, R.oval, R.area, R.bottle, R.plant
pi, sin, cos = math.pi, math.sin, math.cos
lamp = R.area
def area(p, target, power, size, tint='ffe5c6', height=None):
    if NIGHT and p[1] < -1: return                     # the daylight of the rooms
    lamp(p, target, power, size, tint, height); bpy.context.collection.objects[-1].visible_glossy = False # no pale squares in the panes
R.area = area
W, H = 2048, 1536
FONT = dict(heavy='BlackHanSans-Regular', brush='NanumBrushScript-Regular', dokdo='EastSeaDokdo-Regular', serif='SongMyung-Regular', square='DoHyeon-Regular', round='Jua-Regular', gothic='GothicA1-Bold', pen='NanumPenScript-Regular', old='YeonSung-Regular', latin='PlayfairDisplay', tube='Jua-Regular', kirang='KirangHaerang-Regular')
FW, FH = 3.3, 2.45                                     # a front in metres
# name: [x, y, w, h] in pixels from the top left, metres wide, metres high
CELLS, SIZE = {}, {}
def cell(n, x, y, w, h, mw, mh): CELLS[n] = [x, y, w, h]; SIZE[n] = (mw, mh)
for i, n in enumerate(['toast', 'grill', 'hof', 'noodle', 'wine', 'shop', 'arcade', 'den']): cell(n, 4 + i % 4 * 512, 4 + i // 4 * 384, 504, 376, FW, FH)
for i in range(9): cell('board%d' % i, 4 + i % 4 * 512, 772 + i // 4 * 98, 504, 90, 2.9, .518)
cell('gate', 516, 968, 640, 104, 3.7, .6); cell('hang', 1164, 968, 344, 200, 1.72, 1.0); cell('neon', 1516, 968, 330, 96, 1.5, .436); cell('flag', 1854, 968, 180, 130, .7, .505)
cell('shut', 4, 1072, 330, 246, FW, FH); cell('up', 342, 1080, 300, 220, 3.0, 2.2); cell('pave', 650, 1080, 256, 256, 2.4, 2.4); cell('brick', 914, 1080, 240, 256, 1.5, 1.6)
cell('plaque', 1162, 1176, 72, 330, .36, 1.65); cell('chalk', 1242, 1176, 130, 200, .52, .8); cell('menu', 1380, 1176, 130, 200, .52, .8); cell('poster', 1516, 1072, 110, 150, .44, .6); cell('poster2', 1634, 1072, 110, 150, .44, .6)
cell('ac', 1752, 1106, 160, 116, .82, .595); cell('meter', 1920, 1106, 56, 76, .22, .3); cell('box', 1984, 1106, 52, 76, .2, .29)
cell('palm', 1516, 1230, 150, 298, .6, 1.19); cell('bush', 1674, 1230, 180, 180, .8, .8); cell('vine', 1862, 1230, 176, 180, .7, .716)
cell('stripe', 4, 1326, 160, 96, 1.6, .96); cell('red', 172, 1326, 160, 96, 1.6, .96); cell('green', 4, 1430, 160, 96, 1.6, .96); cell('cream', 172, 1430, 160, 96, 1.6, .96)
cell('duct', 342, 1308, 120, 220, .4, .733); cell('wood', 470, 1344, 170, 184, 1, 1.08); cell('plaster', 650, 1344, 256, 184, 2.4, 1.725); cell('crate', 914, 1344, 120, 90, .44, .33); cell('tin', 1042, 1344, 112, 90, 1, .8)
cell('slat', 914, 1442, 240, 86, 1.5, .5375); cell('white', 1244, 1386, 52, 60, .1, .1); cell('warm', 1244, 1456, 52, 60, .1, .1); cell('fan', 1306, 1384, 120, 120, .5, .5); cell('fire', 1434, 1384, 76, 144, .22, .417)
GLOW = {'toast', 'grill', 'hof', 'noodle', 'wine', 'shop', 'arcade', 'den', 'gate', 'hang', 'neon', 'flag', 'up', 'warm', *('board%d' % i for i in range(9))}
CLEAR = {'palm', 'bush', 'vine'}                       # leaves on nothing
rng = random.Random()

# ---------------------------------------------------------------- materials
def nodes(name):
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; return m, t, t.nodes['Principled BSDF']
def rgba(h): return (*R.linear(h), 1)
def noise(t, scale, detail=6, stretch=(1, 1, 1), rough=.6):
    c = t.nodes.new('ShaderNodeTexCoord'); k = t.nodes.new('ShaderNodeMapping'); k.inputs['Scale'].default_value = stretch; n = t.nodes.new('ShaderNodeTexNoise')
    n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = detail; n.inputs['Roughness'].default_value = rough
    t.links.new(c.outputs['Object'], k.inputs[0]); t.links.new(k.outputs[0], n.inputs['Vector']); return n.outputs[0]
def ramp(t, v, stops):
    r = t.nodes.new('ShaderNodeValToRGB'); e = r.color_ramp.elements
    while len(e) < len(stops): e.new(.5)
    for q, (p, c) in zip(e, stops): q.position = p; q.color = rgba(c)
    t.links.new(v, r.inputs[0]); return r.outputs[0]
def mul(t, a, b, k=1.):
    m = t.nodes.new('ShaderNodeMix'); m.data_type = 'RGBA'; m.blend_type = 'MULTIPLY'; m.inputs[0].default_value = k; t.links.new(a, m.inputs[6]); t.links.new(b, m.inputs[7]); return m.outputs[2]
def bump(t, s, v, k, d=.004):
    b = t.nodes.new('ShaderNodeBump'); b.inputs['Strength'].default_value = k; b.inputs['Distance'].default_value = d; t.links.new(v, b.inputs['Height']); t.links.new(b.outputs[0], s.inputs['Normal'])
def flat(t, h): n = t.nodes.new('ShaderNodeRGB'); n.outputs[0].default_value = rgba(h); return n.outputs[0]
def dirt(t, k=.55): # rain runs from above, blotches, dust at the foot
    a = ramp(t, noise(t, 2.2, 9, (3, 3, .3), .7), [(.3, 'a59c8d'), (.52, 'ffffff')]); b = ramp(t, noise(t, 1.9, 10, rough=.65), [(.3, 'b3aa9b'), (.58, 'ffffff')]); return mul(t, a, b, k)

def material(name):
    """hex: paint. !hex: lamp. kind:hex for the rest"""
    m, t, s = nodes(name); kind, _, tint = name.partition(':'); L = t.links.new
    if name[0] == '!':
        k, _, power = name[1:].partition('*'); s.inputs['Emission Color'].default_value = rgba(k); s.inputs['Emission Strength'].default_value = float(power or 4.3) * (1 if NIGHT else .75); s.inputs['Base Color'].default_value = rgba(k); return m
    if kind == 'wood':
        g = ramp(t, noise(t, 9, 10, (15, 15, .8)), [(.3, '6b625a'), (.5, 'd6cec6'), (.68, 'ffffff')]); L(mul(t, mul(t, flat(t, tint), g, .75), dirt(t), .35), s.inputs[0]); s.inputs['Roughness'].default_value = .42; bump(t, s, noise(t, 9, 10, (15, 15, .8)), .25)
    elif kind == 'plank':
        g = ramp(t, noise(t, 9, 10, (.8, 15, 15)), [(.3, '6b625a'), (.5, 'd6cec6'), (.68, 'ffffff')]); L(mul(t, mul(t, flat(t, tint), g, .8), dirt(t), .3), s.inputs[0]); s.inputs['Roughness'].default_value = .5; bump(t, s, noise(t, 9, 10, (.8, 15, 15)), .3)
    elif kind in ('brick', 'tile'):
        c = t.nodes.new('ShaderNodeTexCoord'); q = t.nodes.new('ShaderNodeMapping'); q.inputs['Rotation'].default_value = (-pi/2, 0, 0); b = t.nodes.new('ShaderNodeTexBrick'); L(c.outputs['Object'], q.inputs[0]); L(q.outputs[0], b.inputs[0])
        a, d, joint = tint.split('/'); b.inputs[1].default_value = rgba(a); b.inputs[2].default_value = rgba(d); b.inputs[3].default_value = rgba(joint); b.inputs['Scale'].default_value = 1
        b.inputs['Brick Width'].default_value, b.inputs['Row Height'].default_value, b.inputs['Mortar Size'].default_value = (.2, .067, .0055) if kind == 'brick' else (.2, .1, .003); b.inputs['Mortar Smooth'].default_value = .25
        v = ramp(t, noise(t, 14, 8), [(.3, '9a9088'), (.65, 'ffffff')]); L(mul(t, mul(t, b.outputs[0], v, .8), dirt(t), .6 if kind == 'brick' else .3), s.inputs[0]); s.inputs['Roughness'].default_value = .85 if kind == 'brick' else .25
        inv = t.nodes.new('ShaderNodeInvert'); L(b.outputs[1], inv.inputs[1]); bump(t, s, inv.outputs[0], .7, .008)
    elif kind in ('plaster', 'concrete'):
        L(mul(t, mul(t, flat(t, tint), dirt(t), .95), ramp(t, noise(t, 26, 8), [(.3, 'cfc8bc'), (.6, 'ffffff')]), .8), s.inputs[0]); s.inputs['Roughness'].default_value = .9; bump(t, s, noise(t, 38, 10), .35)
    elif kind == 'metal': # painted steel, a little chipped and run with rust
        v = noise(t, 7, 12, rough=.75); L(mul(t, mul(t, flat(t, tint), dirt(t), .2), ramp(t, v, [(.0, '3a1c10'), (.31, '6e3c22'), (.355, 'ffffff')]), .8), s.inputs[0]); s.inputs['Roughness'].default_value = .5; s.inputs['Specular IOR Level'].default_value = .2; bump(t, s, noise(t, 60, 3), .06)
    elif kind == 'steel':
        L(mul(t, flat(t, tint or 'c9cdd0'), ramp(t, noise(t, 6, 8, (1, 1, 5)), [(.3, 'a5a5a5'), (.7, 'ffffff')]), .8), s.inputs[0]); s.inputs['Metallic'].default_value = .9; s.inputs['Roughness'].default_value = .3
    elif kind == 'brass': s.inputs[0].default_value = rgba('d8a95c'); s.inputs['Metallic'].default_value = .85; s.inputs['Roughness'].default_value = .28
    elif kind == 'lacquer': L(mul(t, flat(t, tint), dirt(t), .35), s.inputs[0]); s.inputs['Roughness'].default_value = .16; s.inputs['Specular IOR Level'].default_value = .25; s.inputs['Coat Weight'].default_value = .12
    elif kind == 'cloth':
        L(mul(t, mul(t, flat(t, tint), dirt(t), .5), ramp(t, noise(t, 260, 2), [(.35, 'd5d5d5'), (.6, 'ffffff')]), .6), s.inputs[0]); s.inputs['Roughness'].default_value = .95
    elif kind == 'glass':
        for l in list(t.links): t.links.remove(l)
        o = t.nodes['Material Output']; a, g, x, f = (t.nodes.new('ShaderNode' + n) for n in ('BsdfTransparent', 'BsdfGlossy', 'MixShader', 'Fresnel')); a.inputs[0].default_value = rgba(tint or 'e6eeec'); g.inputs['Roughness'].default_value = .02; f.inputs[0].default_value = 1.5
        L(f.outputs[0], x.inputs[0]); L(a.outputs[0], x.inputs[1]); L(g.outputs[0], x.inputs[2]); L(x.outputs[0], o.inputs[0])
    elif kind == 'frost': s.inputs[0].default_value = rgba(tint); s.inputs['Alpha'].default_value = .82; s.inputs['Roughness'].default_value = .5
    elif kind == 'leaf': L(mul(t, flat(t, tint), ramp(t, noise(t, 20, 4), [(.3, 'a8a890'), (.7, 'ffffff')]), .9), s.inputs[0]); s.inputs['Roughness'].default_value = .45; s.inputs['Transmission Weight'].default_value = 0
    elif kind == 'granite':
        L(mul(t, mul(t, flat(t, tint), ramp(t, noise(t, 210, 3), [(.32, 'a9a7a2'), (.55, 'ffffff')]), .8), ramp(t, noise(t, 1.7, 9), [(.32, 'a29c90'), (.6, 'ffffff')]), .8), s.inputs[0]); s.inputs['Roughness'].default_value = .8; bump(t, s, noise(t, 170, 3), .2, .002)
    else:
        col = name if len(name) == 6 else 'ff00ff'; s.inputs[0].default_value = rgba(col); metal = name in (R.bronze, R.iron); s.inputs['Roughness'].default_value = .32 if metal else .55; s.inputs['Metallic'].default_value = .78 if metal else 0
    return m

LETTERS = []
def word(text, x, z, size, mat, font='gothic', y=-.02, deep=.012, wide=None, stand=False, tilt=0, gap=1., bevel=.002):
    """raised letters, their middle at (x, z), size = height of a letter. y: how far before the plane; deep: thickness"""
    LETTERS.append((text, x, z, size, mat, font, y, deep, wide, stand, tilt, gap, bevel))

def letters(fonts):
    for text, x, z, size, mat, font, y, deep, wide, stand, tilt, gap, bevel in LETTERS:
        c = bpy.data.curves.new(text, 'FONT'); c.font = bpy.data.fonts.load(os.path.join(fonts, FONT[font] + '.ttf'), check_existing=True); c.body = '\n'.join(text) if stand else text
        if font == 'tube': c.fill_mode = 'NONE'
        c.size = 1; c.align_x = 'CENTER'; c.space_character = gap; c.space_line = .95; c.extrude = deep / 2 / size; c.bevel_depth = 0 if font in ('serif', 'brush', 'dokdo', 'kirang', 'old') else bevel / size; c.resolution_u = 8
        o = bpy.data.objects.new(text, c); bpy.context.collection.objects.link(o); bpy.context.view_layer.update()
        b = [Vector(v) for v in o.bound_box]; lo, hi = [min(v[k] for v in b) for k in (0, 1)], [max(v[k] for v in b) for k in (0, 1)]; k = size / ((hi[1] - lo[1]) / (len(text) if stand else 1)); kx = min(k, wide / (hi[0] - lo[0])) if wide else k
        o.rotation_euler = (pi/2, tilt, 0); o.scale = (kx, k, k); q = Vector(((lo[0] + hi[0]) / 2 * kx, 0, (lo[1] + hi[1]) / 2 * k)); q.rotate(__import__('mathutils').Euler((0, tilt, 0))); o.location = Vector((x, y, z)) - q; c.materials.append(MAT(mat))
        if font == 'tube': # one short tube for each step of the outline: a bevel over a sharp corner grows a spike
            c.bevel_depth = 0; bpy.context.view_layer.update(); M = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); t = bpy.data.curves.new('tube', 'CURVE'); t.dimensions = '3D'; t.bevel_depth = bevel; t.use_fill_caps = True; t.materials.append(MAT(mat))
            for e in M.edges:
                l = t.splines.new('POLY'); l.points.add(1)
                for i in (0, 1): l.points[i].co = (*(o.matrix_world @ M.vertices[e.vertices[i]].co), 1)
            bpy.context.collection.objects.link(bpy.data.objects.new('tube', t)); bpy.data.objects.remove(o)

MATS = {}
def MAT(n):
    if n not in MATS: MATS[n] = material(n)
    return MATS[n]

# ---------------------------------------------------------------- parts of a front. The wall plane is y = 0, the room behind starts at .25
def frame(x0, x1, z0, z1, mat, bars=(), rails=(), t=.05, y=.04, pane='glass:e9f0ee', d=.07):
    for x in (x0 + t/2, x1 - t/2, *bars): block(mat, x, y, (z0 + z1)/2, t if x in (x0 + t/2, x1 - t/2) else t*.7, d, z1 - z0)
    for z in (z0 + t/2, z1 - t/2, *rails): block(mat, (x0 + x1)/2, y, z, x1 - x0, d*.96, t if z in (z0 + t/2, z1 - t/2) else t*.6)
    if pane: block(pane, (x0 + x1)/2, y + .012, (z0 + z1)/2, x1 - x0 - t, .004, z1 - z0 - t)
def wall(mat, holes, x0=-1.8, x1=1.8, z1=2.75, d=.2):
    """a wall with rectangular holes [x0, x1, z0, z1], left to right"""
    at = x0
    for a, b, lo, hi in holes:
        block(mat, (at + a)/2, d/2, z1/2, a - at, d, z1)
        if lo > .001: block(mat, (a + b)/2, d/2, lo/2, b - a, d, lo)
        block(mat, (a + b)/2, d/2, (hi + z1)/2, b - a, d, z1 - hi); at = b
    block(mat, (at + x1)/2, d/2, z1/2, x1 - at, d, z1)
def handle(x, z, mat='brass', h=.36): rod(mat, (x, -.05, z - h/2), (x, -.05, z + h/2), .011); [rod(mat, (x, -.05, z + s*h*.4), (x, .02, z + s*h*.4), .008) for s in (-1, 1)]
def paper(x, z, w, h, tint='f1ead9', y=-.012, turn=0, rows=5, ink='3a332b'):
    block(tint, x, y, z, w, .002, h)
    for i in range(rows): k = rng.uniform(.4, .8); block(ink, x - w*(.4 - k*.4), y - .002, z + h*(.36 - i*.72/max(1, rows - 1)), w*k, .001, h*.035)
def sconce(x, z, power=9):
    block('metal:2c2a28', x, -.02, z, .07, .04, .12); cyl('metal:2c2a28', x, -.1, z + .06, .075, .03, .02); cyl('!ffc877*7', x, -.1, z - .05, .05, .1); area((x, -.18, z), (x, .1, z - .6), power, .1, 'ffb45e')
def lantern(x, y, z, r=.13, c='!e0402a*1.6'):
    oval(c, (x, y, z), (r, r, r*1.1), n=20); cyl('2a2420', x, y, z + r*1.02, r*.45, .03); cyl('2a2420', x, y, z - r*1.12, r*.4, .03); rod('2a2420', (x, y, z + r), (x, y, 2.9), .004)
def glassware(x, y, z, n, r=.035):
    for i in range(n): cyl('frost:e8f0ee', x + i*.085, y, z, r*.8, .11, r); cyl('frost:e8f0ee', x + i*.085, y + .08, z, r*.8, .11, r)
def plates(x, y, z, n=12): [cyl('f3efe6', x, y, z + i*.013, .07, .009, .105) for i in range(n)]
def fern(x, y, z, s=.35, n=16):
    for i in range(n):
        a, k = rng.random()*2*pi, rng.uniform(.5, 1)*s; q = [(x + cos(a)*k*t, y + sin(a)*k*t*.6, z + s*.75*math.sin(t*2.1)*rng.uniform(.95, 1.05)) for t in (0, .35, .7, 1)]
        for a0, b0 in zip(q, q[1:]): rod('leaf:4c6b35', a0, b0, .003, n=5)
        for t in range(1, 10): u = t/10*3; j = min(2, int(u)); p = Vector(q[j]).lerp(Vector(q[j + 1]), u - j); oval(rng.choice(['leaf:587a3a', 'leaf:46672f', 'leaf:6c8c48']), tuple(p), (.05*s/.35, .015*s/.35, .003), (rng.uniform(-.7, .7), rng.uniform(-.5, .5), a + (1.1 if t % 2 else -1.1)), n=6)
def hangplant(x, y, z, s=.3): cyl('9a6a4a', x, y, z, .07, .1, .09); [rod('leaf:5d7a3e', (x, y, z + .1), (x + cos(i)*.16*s/.3, y + sin(i)*.12, z - rng.uniform(.05, .5)*s/.3), .006, .002, 5) for i in range(26)]
def string(z=2.2, n=9, y=.7):
    for i in range(n): x = -1.6 + i*3.2/(n - 1); oval('!ffc56a*14', (x, y, z - .05*(i % 2)), (.028, .028, .036)); rod('26231f', (x, y, z), (x, y, z + .4), .004)

def toast():
    R.cafe(); wall('plaster:d8d0c0', [(-1.5, 1.52, 0, 2.3)]); wood = 'wood:a85c2a'
    for i in range(4): x = -1.5 + i*.755; frame(x, x + .755, .03, 2.3, wood, rails=(.62,), t=.085); block(wood, x + .3775, .05, .33, .6, .03, .5)
    for x in (-.8, .71): handle(x, 1.1)
    paper(-1.12, 1.35, .22, .3); paper(1.15, 1.5, .18, .24, 'e8d9a8', rows=4); block('f7f3ea', .3, .028, 1.55, .2, .002, .2); string(2.15); block('wood:9c5a2c', 0, -.05, .02, 3.1, .16, .04)
def grill():
    R.dining(); wall('concrete:8f8a82', [(-1.56, .55, .78, 2.32), (.68, 1.54, 0, 2.32)]); k = 'metal:2b2d2c'
    frame(-1.56, .55, .78, 2.32, k, bars=(-1.03, -.5, .02), rails=(1.9,), t=.045); frame(.68, 1.54, .02, 2.32, k, rails=(.5, 1.9), t=.06); block(k, 1.11, .05, .26, .76, .02, .44); handle(.78, 1.12, 'steel:', .5)
    block('plank:7b4a2c', -.5, -.06, .76, 2.2, .26, .05); [lantern(x, .55, 1.95) for x in (-1.2, -.5, .2)]; block('brick:69342a/803f30/7a7268', -.505, -.012, .36, 2.12, .03, .72)
    for i in range(3): bottle(-1.4 + i*.09, -.06, .79, .24, '3f5b35', .032)
    glassware(-.2, -.1, .79, 4); paper(.3, 1.4, .2, .28, 'f4e3b0', y=.02); word('닭 한 마리', 1.11, 1.55, .085, 'f0e6d0', 'dokdo', .03, .002, .62, bevel=0); word('구이', 1.11, 1.38, .13, 'f0e6d0', 'dokdo', .03, .002, .6, bevel=0)
def hof():
    R.dining(); area((0, 1.2, 2.8), (0, 2, .5), 120, 2, 'ff5a38'); wall('metal:5d1c17', [(-1.55, .72, .9, 2.3), (.84, 1.56, 0, 2.3)]); k = 'metal:1d4a35'
    frame(-1.55, .72, .9, 2.3, k, bars=(-.98, -.42, .16), t=.06, pane=None); frame(.84, 1.56, .02, 2.3, k, rails=(.9,), t=.07); block(k, 1.2, .05, .46, .62, .03, .82); handle(.95, 1.15)
    block('plank:8a5a34', -.42, -.1, .9, 2.4, .36, .05); [lantern(-1.3 + i*.45, .4, 2.08, .1, '!ffb347*2.4' if i % 2 else '!e23b22*2') for i in range(5)]
    for i in range(5): x = -1.3 + i*.42; cyl('glass:f6e7b8', x, -.12, .925, .038, .13, .045); cyl('d99a2e', x, -.12, .93, .034, .1, .04); cyl('fbf5e4', x, -.12, 1.03, .042, .028)
    for i, s in enumerate(['노가리', '먹태', '골뱅이', '쥐포']): block('f2e9d2', -1.22 + i*.36, .3, 1.74, .15, .003, .4); word(s, -1.22 + i*.36, 1.74, .1, 'a82a1c', 'dokdo', .29, .002, stand=True, bevel=0)
    for z in range(9): block('metal:43140f', -.42, -.012, .06 + z*.095, 2.3, .012, .012)
def noodle():
    R.canteen(); k = 'steel:b9bcba'; wall('tile:d9dcd2/cfd6cb/a9a69a', [(-1.52, 1.52, .06, 2.32)])
    for i in range(4): x = -1.52 + i*.76; frame(x, x + .76, .06, 1.95, k, rails=(.85,), t=.055, y=.04 + .05*(i in (1, 2))); block('frost:dfe6e2', x + .38, .045 + .05*(i in (1, 2)), .47, .66, .006, .74)
    frame(-1.52, 1.52, 1.95, 2.32, k, bars=(-.76, 0, .76), t=.05)
    for i, s in enumerate(['손칼국수', '수제비', '왕만두', '콩국수']): x = -1.14 + i*.76; word(s, x, 1.4, .165, 'c02a20' if i % 2 == 0 else '23508a', 'round', .02 + .05*(i in (1, 2)), .001, stand=True, bevel=0)
    handle(-.1, 1.0, 'steel:', .2); handle(.1, 1.0, 'steel:', .2); paper(1.2, .55, .2, .26, 'f6f1e2')
def wine():
    R.bar(); wall('brick:6f3a2c/8c4a37/857c70', [(-1.5, .5, .95, 2.3), (.72, 1.5, 0, 2.3)]); k = 'wood:33251d'
    frame(-1.5, .5, .95, 2.3, k, bars=(-.83, -.16), t=.08, pane=None); frame(.72, 1.5, .02, 2.3, k, rails=(.8,), t=.09); block(k, 1.11, .05, .43, .62, .03, .7); handle(.83, 1.12)
    block('plank:8d5a36', -.5, .12, .94, 2.05, .5, .05); block('plank:6e452b', -.5, .3, 2.0, 2.0, .2, .03)
    for i in range(15): bottle(-1.38 + i*.125, .3, 2.015, rng.uniform(.17, .24), rng.choice(['6a1f22', 'c9a24a', '2f4a35', 'b0482a', 'd9d2bc', '233a55']), .03)
    glassware(-1.36, .02, .965, 3); plates(-.92, .08, .965); fern(-.4, .16, .98, .22, 14); fern(.05, .16, .98, .24, 14); hangplant(.38, .2, 2.05); hangplant(-1.44, .2, 2.05, .2); [rod('26231f', (x, .5, 2.2), (x, .5, 3), .004) or oval('!ffbe66*9', (x, .5, 2.16), (.045, .045, .06)) for x in (-1.0, -.1)]
    sconce(.61, 1.75); paper(-1.42, 1.3, .1, .2, y=-.01)
def shop():
    R.boutique(); wall('brick:7a4030/98573f/8d8478', [(-1.5, .1, .5, 2.2), (.55, 1.4, 0, 2.2)]); k = 'wood:5b2f22'
    frame(-1.5, .1, .5, 2.2, k, bars=(-.7,), rails=(1.75,), t=.08); block(k, -.7, -.04, .47, 1.75, .18, .07); block(k, .975, .1, 2.13, .9, .1, .14); [block(k, x, .06, 1.1, .1, .16, 2.2) for x in (.55, 1.4)]
    block(k, .42, -.12, 1.08, .05, .5, 2.1); sconce(.33, 1.7); sconce(1.56, 1.7, 7); hangplant(-1.35, -.1, 1.85, .3)
    # a standing mirror and a rack before the window
    word('옛날 옷', -.7, 1.97, .13, 'e9cf95', 'serif', .03, .001, .7, bevel=0)
def arcade():
    R.room('2a2340', '1c1830', '3a3444', '1b1a26', 'c48aff', 60)
    for i in range(5):
        x = -1.9 + i*.95; c = ['d2407a', '3a78c8', 'd8a030', '3fae8a', '8a4ac0'][i]; block('25222c', x, 2.6, .9, .7, .7, 1.8); block(c, x, 2.24, .45, .62, .02, .7); block('!' + ['7fe0ff', 'ffd25a', 'ff7ab0', '9dff9a', 'ffb060'][i] + '*3', x, 2.23, 1.28, .5, .02, .38); block('!' + c + '*4', x, 2.2, 1.7, .64, .05, .16); block('17151b', x, 2.12, .93, .66, .28, .05)
        for j in range(4): cyl(['e04a3a', 'e8c23a', '4a9ae0', '4ac06a'][j], x - .1 + j*.1, 2.08, .955, .026, .02)
        cyl('8a2a35', x, 1.55, .5, .17, .06); cyl(R.iron, x, 1.55, 0, .03, .5)
    area((-1, 1, 2.6), (-1, 2.5, 1), 60, 1.5, 'ff4aa8'); area((1.2, 1, 2.6), (1, 2.5, 1), 60, 1.5, '3ac8ff'); k = 'metal:23232b'; wall('tile:2c2f45/353a55/1a1a22', [(-1.5, .56, .5, 2.28), (.68, 1.52, 0, 2.28)])
    frame(-1.5, .56, .5, 2.28, k, bars=(-.47,), t=.06); frame(.68, 1.52, .02, 2.28, k, rails=(.3,), t=.07); handle(.8, 1.1, 'steel:', .5)
    for z, c in ((.44, 'ff5ab8'), (2.36, '4ad8ff')): rod('!' + c + '*9', (-1.55, -.03, z), (.6, -.03, z), .012)
    word('한 판 100원', -.95, .75, .13, 'ffe27a', 'round', .02, .001, .8, bevel=0); word('오락실', 1.1, 1.62, .15, 'ff8ac8', 'round', .02, .001, .6, bevel=0)
def den():
    R.bookseller(); k = 'metal:2f5a48'; wall('metal:35634f', [(-1.5, .52, .62, 2.26), (.68, 1.5, 0, 2.26)]); frame(-1.5, .52, .62, 2.26, k, bars=(-.83, -.16), rails=(1.85,), t=.07); frame(.68, 1.5, .02, 2.26, 'wood:b0743c', rails=(.75,), t=.1); block('wood:b0743c', 1.09, .05, .4, .62, .03, .62); handle(.8, 1.1)
    for x in (-1.0, -.0): block(k, x, -.012, .32, .82, .02, .4); block('metal:3d7059', x, -.024, .32, .7, .01, .28)
    paper(1.09, 1.5, .26, .34, 'f3e8cc'); [oval('!ffd08a*8', (x, .6, 2.05), (.06, .06, .06)) for x in (-1.1, -.5, .1)]; block('plank:8d5a36', -.49, -.05, .6, 2.1, .2, .04)
    for i in range(6): block(['b0493a', '3d6d86', 'd0a03e', '597d55', '7a5788', 'c27a4a'][i], -1.3 + i*.31, .2, .75, .24, .1, .22)

# ---------------------------------------------------------------- boards: middle at z = h / 2
BW, BH = 2.9, .518
def spots(n=3, w=BW, power=5):
    for i in range(n): x = (i + .5)*w/n - w/2; area((x, -.42, BH + .2), (x, 0, BH*.4), power, .12, 'ffd49a')
def board0(): block('tile:a8742e/9c6a2a/8c6230', 0, .05, BH/2, BW, .1, BH); block('wood:8a5a30', 0, -.02, .03, BW, .1, .06); block('metal:6f6a62', 0, -.02, BH - .02, BW, .1, .04); word('버터 토스트와 커피', 0, BH*.54, .27, 'f7efdc', 'round', -.012, .012, 2.4); spots()
def board1(): block('wood:7a4a2a', 0, .04, BH/2, BW, .12, BH); block('!f7ecd2*1.5' if NIGHT else 'f4ead4', 0, -.025, BH/2, BW - .14, .02, BH - .14); word('닭구이와 맥주', .1, BH*.5, .32, '2a1c14', 'brush', -.04, .003, 2.2, bevel=0); cyl_seal(-1.18, BH/2, '구')
def cyl_seal(x, z, s): block('b02c20', x, -.04, z, .26, .004, .26); word(s, x, z, .19, 'f7ecd2', 'serif', -.045, .002, bevel=0)
def board2(): block('metal:e6e4da', 0, .04, BH/2, BW, .08, BH); block('metal:b5342a', -1.2, -.003, BH/2, .5, .01, BH); word('원조', -1.2, BH/2, .2, 'f4efe2', 'gothic', -.01, .002, .38, bevel=0); word('손칼국수', .02, BH*.52, .34, '1f4a86', 'heavy', -.004, .002, 1.7, bevel=0); word('만두', 1.14, BH*.3, .12, 'b5342a', 'gothic', -.004, .002, bevel=0); word('수제비', 1.14, BH*.7, .12, 'b5342a', 'gothic', -.004, .002, bevel=0); spots(2, power=2)
def board3(): block('metal:211f1f', 0, .04, BH/2, BW, .08, BH); word('와인 한 잔', 0, BH*.53, .29, '!ffd9a0*1.6' if NIGHT else 'ecd9ac', 'serif', -.02, .02, 2, gap=1.1); rod('brass', (-1.3, -.01, .07), (1.3, -.01, .07), .004); rod('brass', (-1.3, -.01, BH - .07), (1.3, -.01, BH - .07), .004); spots(2, power=2.5)
def board4(): folds('cloth:b3261c'); word('노가리와 생맥주', 0, BH*.53, .3, 'f6efe0', 'square', -.05, .002, 2.3, bevel=0); spots()
def folds(m, w=BW, h=BH, z0=0):
    n = 90; v = []
    for i in range(n + 1): x = -w/2 + w*i/n; y = .01*sin(x*23) + .006*sin(x*51 + 1); v += [(x, y - .01, z0), (x, y*.4, z0 + h)]
    R.solid(m, v, [(2*i, 2*i + 2, 2*i + 3, 2*i + 1) for i in range(n)])
def board5(): block('2a1a10', 0, .06, BH/2, BW, .06, BH); [block('plank:9a6a42', 0, .04 + .004*(i % 2), .065 + i*.13, BW, .06, .124) for i in range(4)]; word('빈티지 옷', -.1, BH*.53, .32, 'f1e8d3', 'kirang', -.012, .012, 2.0); [oval('steel:', (x, .005, z), (.012, .01, .012)) for x in (-1.38, 1.38) for z in (.07, .45)]; spots()
def board6(): block('metal:17171f', 0, .04, BH/2, BW, .08, BH); word('별세계 오락실', .12, BH*.5, .36, '!ff3fa4*5', 'tube', -.06, .0, 2.1, bevel=.0065); star(-1.2, BH/2); [rod('!4ad8ff*4', (-1.4, -.02, z), (1.4, -.02, z), .007) for z in (.05, BH - .05)]
def star(x, z): p = [(x + cos(pi/2 + i*pi/5)*(.15 if i % 2 == 0 else .065), -.05, z + sin(pi/2 + i*pi/5)*(.15 if i % 2 == 0 else .065)) for i in range(10)]; [rod('!ffd84a*5', p[i], p[(i + 1) % 10], .009) for i in range(10)]
def board7(): block('metal:28513f', 0, .04, BH/2, BW, .08, BH); [block('metal:d9c48a', 0, -.004, z, BW - .1, .008, .012) for z in (.05, BH - .05)]; word('보드게임 다락방', 0, BH*.52, .26, 'f0e2bd', 'old', -.03, .02, 2.2); spots()
def board8(): block('metal:7fa79a', 0, .04, BH/2, BW, .08, BH); word('해방 요코 편직', 0, BH*.55, .29, 'f7f3e6', 'gothic', -.035, .03, 2.3, bevel=.006); word('1978', 1.25, .08, .07, 'f7f3e6', 'gothic', -.004, .002, bevel=0); spots(2, power=2)

def gate():
    block('metal:eceae4', 0, .05, .3, 3.7, .1, .6); block('metal:cfccc4', 0, -.01, .585, 3.7, .06, .03); block('metal:cfccc4', 0, -.01, .015, 3.7, .06, .03)
    for x in (-1.23, 0, 1.23): block('9f9c94', x, -.002, .3, .006, .004, .56)
    word('신흥시장', 0, .34, .33, 'metal:3d4043', 'serif', -.018, .018, 1.75, gap=1.05, bevel=.004); word('SINHEUNG MARKET', 0, .095, .055, '6f7376', 'gothic', -.012, .012, gap=1.25); area((-1, -.8, 1.1), (-1, 0, .3), 6, .3, 'fff0d8'); area((1, -.8, 1.1), (1, 0, .3), 6, .3, 'fff0d8')
def arch(m, w, h0, h1, y, d, z=0, n=40): # flat foot, a round top
    p = [(-w/2, z), *[(-w/2*cos(i*pi/n), z + h0 + (h1 - h0)*sin(i*pi/n)**.75) for i in range(n + 1)], (w/2, z)]; k = len(p)
    R.solid(m, [(x, y, q) for x, q in p] + [(x, y + d, q) for x, q in p], [tuple(range(k)), *[(i, i + k, (i + 1) % k + k, (i + 1) % k) for i in range(k)]])
def hang():
    arch('brass', 1.72, .44, .99, .0, .06); arch('lacquer:8c1712', 1.65, .43, .955, -.012, .02, .0); arch('brass', 1.56, .425, .905, -.017, .01); arch('lacquer:9c1a14', 1.535, .42, .892, -.022, .01)
    block('brass', 0, -.02, .115, 1.72, .05, .23); block('lacquer:7a120e', 0, -.05, .115, 1.68, .02, .19)
    g = '!ffd98a*1.7' if NIGHT else 'brass'; word('1953', 0, .79, .115, g, 'latin', -.045, .012); word('신흥시장', 0, .545, .27, g, 'serif', -.05, .02, 1.25, bevel=.003); word('HAEBANGCHON', 0, .315, .085, g, 'latin', -.045, .01, 1.0); word('어서 오세요', 0, .115, .1, g, 'serif', -.075, .01, .8)
    area((-.5, -.7, 1.3), (-.4, 0, .5), 7, .2, 'ffd9a0'); area((.5, -.7, 1.3), (.4, 0, .5), 7, .2, 'ffd9a0')
def neon():
    block('metal:18201c', 0, .05, .218, 1.5, .06, .436)
    for i, s in enumerate('한잔하자요'):
        x = -.58 + i*.29
        for r, k in ((.132, 5), (.112, 3)): [rod('!3dff8a*%d' % k, (x + cos(a*pi/16)*r, -.03, .218 + sin(a*pi/16)*r), (x + cos((a + 1)*pi/16)*r, -.03, .218 + sin((a + 1)*pi/16)*r), .006) for a in range(32)]
        word(s, x, .218, .13, '!7dffb0*5', 'gothic', -.03, .006, bevel=.001)
def flag(): block('metal:2f7a52', 0, .04, .2525, .7, .06, .505); block('metal:e9e6da', 0, .005, .42, .62, .01, .012); word('신흥시장', 0, .27, .15, 'f5f1e4', 'serif', -.01, .01, .56); word('SINHEUNG MARKET', 0, .13, .036, 'f5f1e4', 'gothic', -.004, .004)
def shut():
    block('4a4f4d', 0, .05, 1.2, 3.4, .02, 2.6)
    for i in range(35): z = .035 + i*.07; rod('metal:7f8f8a', (-1.7, .02, z), (1.7, .02, z), .036, n=14)
    block('metal:59615e', 0, -.02, .03, 3.3, .07, .06); [block('metal:59615e', s*1.62, -.02, 1.22, .07, .08, 2.45) for s in (-1, 1)]; block('steel:', 0, -.05, .16, .16, .02, .05)
    for i, c in enumerate(['b8402f', 'd9a93a', '35608c']): [block('metal:' + c, 0, -.017, .77 + i*.14 + j*.07, 3.17, .004, .038) for j in range(2)]
    paper(.75, 1.5, .21, .3, 'f5f0e2', y=-.022, rows=7); paper(.5, 1.44, .16, .22, 'f0d77a', y=-.022, rows=4); [block(rng.choice(['c8402f', 'e8e2d0', '3a6ea0', 'e0b23a', '2b2b2b']), rng.uniform(-1.4, 1.4), -.021, rng.uniform(1.2, 2.1), rng.uniform(.05, .11), .002, rng.uniform(.04, .1)) for _ in range(9)]
def up():
    block('brick:743c2e/924f3b/867d71', 0, .12, 1.1, 3.1, .2, 2.3)
    for x, on in ((-.72, 1), (.78, 0)):
        block('1f2428', x, .03, 1.2, 1.0, .02, 1.12); block('!f3cf8c*1.3' if on and NIGHT else 'd8cdb6' if on else '6f7d84', x, .02, 1.2, .96, .01, 1.08); [block('c9b899' if on else '87949a', x - .4 + i*.1, .012, 1.2, .05, .012, 1.06) for i in range(9 if on else 0)]
        frame(x - .52, x + .52, .62, 1.78, 'metal:e4e2db', bars=(x,), t=.055, y=-.01, pane='glass:dfe8ea'); block('concrete:b5aea1', x, -.03, .58, 1.2, .12, .07)
    block('concrete:aaa396', 0, .0, 2.13, 3.1, .12, .14); rod('steel:9aa0a3', (.05, -.05, 0), (.05, -.05, 2.2), .035); [rod('26231f', (-1.5, -.02, .2 + k*.03), (1.5, -.02, .28 + k*.02), .007) for k in range(3)]
def flatplane(m, w, h): block(m, 0, .03, h/2, w + .1, .06, h + .1)
def pave(): # looked at from above: x east, z north
    block('4d4a44', 0, .06, 1.2, 2.6, .06, 2.6)
    for j in range(8):
        for i in range(-3, 3): block('granite:' + ['b1aea7', 'a7a49d', 'b9b5ac', '9f9c96', 'aba79e'][(i*3 + j*7) % 5], (i + .5)*.6 + (j % 2)*.3 - (0 if j % 2 == 0 else .0), .03 + rng.uniform(-.0015, .0015), (j + .5)*.3, .594, .05, .294)
def brick(): flatplane('brick:743c2e/924f3b/867d71', 1.5, 1.6)
def plaster(): flatplane('concrete:d5cdbd', 2.4, 1.725)
def wood(): flatplane('3a2415', 1, 1.2); [block('wood:a8703f', (i - 2.5)*.18, .01, .54, .177, .05, 1.2) for i in range(6)]
def tin(): flatplane('metal:e2e0d8', 1, .8)
def slat(): block('2a2622', 0, .06, .27, 1.6, .02, .7); [block('plank:9a6538', 0, .02, .045 + i*.0896, 1.6, .04, .076) for i in range(6)]
def plaque(): block('wood:9a5426', 0, .03, .825, .36, .06, 1.65); word('해방촌', 0, 1.13, .26, '1d1512', 'brush', -.004, .004, stand=True, bevel=0); word('골목', 0, .42, .24, '1d1512', 'brush', -.004, .004, stand=True, bevel=0); [oval('steel:', (0, -.003, z), (.014, .01, .014)) for z in (.05, 1.6)]
def chalk():
    block('wood:7c4e2c', 0, .02, .4, .52, .04, .8); block('2a302c', 0, -.003, .42, .44, .008, .68); c = 'e9e6d8'; word('오늘의 메뉴', 0, .69, .07, 'f0c56a', 'pen', -.01, .001, bevel=0)
    for i, (a, b) in enumerate([('버터 토스트', '6.5'), ('유자차', '4.5'), ('커피', '4.5'), ('생맥주', '5.0'), ('닭구이', '14.0')]): word(a, -.07, .58 - i*.085, .05, c, 'pen', -.01, .001, .24, bevel=0); word(b, .15, .58 - i*.085, .042, c, 'pen', -.01, .001, bevel=0)
    word('어서 와요', 0, .145, .06, 'e88a7a', 'pen', -.01, .001, bevel=0)
def menu():
    block('metal:2b2b2b', 0, .02, .4, .52, .04, .8); block('f4efe2', 0, -.003, .4, .46, .008, .74); block('b5342a', 0, -.009, .7, .46, .004, .14); word('술과 안주', 0, .7, .08, 'f6f0e0', 'heavy', -.015, .001, bevel=0)
    for i, (a, b) in enumerate([('노가리', '9'), ('먹태', '16'), ('골뱅이', '19'), ('생맥주', '5'), ('하이볼', '8')]): oval(['b9854a', 'd8b070', 'c87048', 'd99a2e', 'e8d9a0'][i], (-.15, -.012, .57 - i*.1), (.035, .006, .03)); word(a, .0, .57 - i*.1, .045, '2a2420', 'gothic', -.01, .001, .16, bevel=0); word(b, .17, .57 - i*.1, .045, 'b5342a', 'gothic', -.01, .001, bevel=0)
def poster(): block('d9c9a2', 0, .0, .3, .44, .004, .6); cyl_y('b8452f', 0, .4, .13, -.006, 0); [block('2f4a56', -.15 + i*.075, -.009, .27 + (i % 2)*.02, .06, .003, .1 + (i*7 % 3)*.04) for i in range(5)]; word('골목 음악회', 0, .13, .06, '2b2723', 'serif', -.006, .001, bevel=0); word('토요일 저녁', 0, .06, .03, '2b2723', 'gothic', -.006, .001, bevel=0)
def poster2(): block('23424f', 0, .0, .3, .44, .004, .6); [cyl_y(['e0b050', 'd86a4a', 'e8dcc0'][i % 3], -.12 + i*.06, .37 + (i % 2)*.05, .06, -.004 - i*.0006, 0) for i in range(5)]; word('동네 벼룩장', 0, .17, .065, 'f0e4c8', 'round', -.006, .001, .36, bevel=0); word('마지막 일요일', 0, .09, .032, 'f0e4c8', 'gothic', -.006, .001, bevel=0)
def ac():
    block('metal:dcd9ce', 0, .1, .2975, .82, .2, .595); c = (-.14, .2975); cyl_y('26282a', *c, .225, -.002, .01)
    for r in (.06, .1, .14, .18, .215): [rod('c9c6bb', (c[0] + cos(i*pi/18)*r, -.012, c[1] + sin(i*pi/18)*r), (c[0] + cos((i + 1)*pi/18)*r, -.012, c[1] + sin((i + 1)*pi/18)*r), .0035, n=6) for i in range(36)]
    [rod('c9c6bb', (c[0], -.014, c[1]), (c[0] + cos(i*pi/6)*.225, -.014, c[1] + sin(i*pi/6)*.225), .004, n=6) for i in range(12)]; [rod('4a4d4f', (c[0], -.006, c[1]), (c[0] + cos(i*2*pi/3 + .4)*.19, -.006, c[1] + sin(i*2*pi/3 + .4)*.19), .035, .05, 6) for i in range(3)]
    [block('b9b6ab', .26, -.002, .12 + i*.05, .2, .006, .008) for i in range(8)]
def cyl_y(m, x, z, r, y0, y1): rod(m, (x, y1, z), (x, y0, z), r, n=40)
def meter(): block('metal:c9c8c0', 0, .05, .15, .24, .1, .32); block('e9e7dc', 0, -.004, .2, .13, .008, .07); block('26282a', 0, -.01, .205, .1, .004, .025); [block('f3f0e4', -.036 + i*.018, -.013, .205, .012, .002, .018) for i in range(5)]; cyl_y('bdbcb2', 0, .09, .055, -.02, .01); cyl_y('a3a298', 0, .09, .02, -.03, .01)
def box(): block('metal:bcbdb7', 0, .05, .145, .22, .1, .31); block('metal:cfd0ca', 0, -.004, .15, .16, .01, .21); block('e6c23a', .03, -.012, .2, .05, .002, .04); block('c23a2c', -.03, -.012, .11, .06, .002, .03); cyl_y('33353a', .065, .15, .009, -.02, 0)
def cloth(m): folds(m, 1.7, 1.06, -.05)
def stripe(): [R.solid('cloth:' + ('ece6d8' if i % 2 else '33373a'), [(x, 0, -.05), (x + .1, 0, -.05), (x + .1, 0, 1.01), (x, 0, 1.01)], [(0, 1, 2, 3)]) for i in range(17) for x in [-.85 + i*.1]]
def red(): cloth('cloth:b02a20')
def green(): cloth('cloth:27754a')
def cream(): cloth('cloth:dccba6')
def duct(): # spiral folded silver pipe laid flat: ribs across
    n = 60; v = []
    for i in range(n + 1): z = -.02 + .78*i/n; b = .012*(1 if i % 6 == 0 else 0); v += [(-.25, -b, z - .03), (.25, -b, z + .03)]
    R.solid('steel:d2d6d8', v, [(2*i, 2*i + 1, 2*i + 3, 2*i + 2) for i in range(n)])
def crate():
    y = 'd8b021'; block('6b5510', 0, .1, .165, .42, .02, .31); [block(y, 0, 0, z, .44, .04, .03) for z in (.015, .11, .315)]; [block(y, x, -.003, .165, .032, .044, .34) for x in (-.206, .206)]; [block(y, -.16 + i*.064, .012, .06, .018, .03, .1) for i in range(6)]; block(y, 0, .0, .21, .44, .03, .02); [block(y, -.12 + i*.12, .01, .26, .02, .03, .1) for i in range(3)]; [bottle(-.16 + i*.08, .06, .12, .2, '4a2c14', .03) for i in range(5)]
def fan(): cyl_y('metal:e6e5de', 0, .25, .235, -.01, .04); cyl_y('7b7d7c', 0, .25, .205, -.014, 0); [rod('f0efe8', (cos(i*pi/14)*.05, -.02, .25 + sin(i*pi/14)*.05), (cos(i*pi/14)*.21, -.02, .25 + sin(i*pi/14)*.21), .0035, n=6) for i in range(28)]; cyl_y('e6e5de', 0, .25, .055, -.03, 0)
def fire(): block('plaster:d5cdbd', 0, .2, .2, .4, .02, .6); cyl('lacquer:b51d16', 0, 0, .02, .075, .27); oval('lacquer:b51d16', (0, 0, .29), (.075, .075, .05), n=24); cyl('2a2a2a', 0, 0, .33, .022, .04); block('2a2a2a', .02, 0, .385, .1, .03, .016); rod('222222', (.03, -.02, .36), (.085, -.02, .22), .009); rod('222222', (.085, -.02, .22), (.08, -.03, .07), .009, .014); block('f3efe2', 0, -.078, .17, .075, .003, .1)
def white(): flatplane('ffffff', .1, .1) # painted white by pack(): plain parts read their colour here
def warm(): flatplane('!ffc070*1' if NIGHT else 'f0cf94', .1, .1)
def leafblade(m, a, b, wide, drop=0): # a folded leaf from a to b
    a, b = Vector(a), Vector(b); d = b - a; s = Vector((-d.z, 0, d.x)).normalized()*wide; v = [a, a + d*.35 + s + Vector((0, -.01, 0)), b, a + d*.35 - s + Vector((0, .012, 0)), a + d*.4 + Vector((0, .008, 0))]; R.solid(m, [tuple(q) for q in v], [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)])
def palm():
    for i in range(9):
        a = -.62 + i*.155 + rng.uniform(-.05, .05); k = rng.uniform(.86, 1.12)*(1.05 - abs(a)*.28); pts = [(sin(a)*k*t*(1 + .35*t) * .5, -.02*i*t, k*(t - .28*abs(a)*t*t)) for t in [j/14 for j in range(15)]]
        for p, q in zip(pts, pts[1:]): rod('leaf:6d8246', p, q, .004, n=5)
        for j in range(3, 14):
            t = j/14; L = .2*sin(pi*min(1, t*.86 + .12)); p = pts[j]
            for s in (-1, 1): leafblade(rng.choice(['leaf:4f7a37', 'leaf:3f6a2e', 'leaf:67904a', 'leaf:35592a']), p, (p[0] + s*L*cos(a) + L*.5*sin(a), p[1] - .03, p[2] + L*.35 - .05*L), .011)
def bush():
    for i in range(210): a, k = rng.uniform(-1.45, 1.45), rng.uniform(.15, .72)**.8; p = (sin(a)*k*.52, rng.uniform(-.2, .2), .02 + cos(a)*k*.98); b = a + rng.uniform(-.9, .9); L = rng.uniform(.05, .095); leafblade(rng.choice(['leaf:4b6f34', 'leaf:5f8541', 'leaf:3a5a2b', 'leaf:7b9a50', 'leaf:2f4d26']), p, (p[0] + sin(b)*L, p[1] - .02, min(.79, p[2] + cos(b)*L)), L*.28)
    for i in range(9): a = -1 + i*.25; rod('5b4a34', (0, .05, 0), (sin(a)*.3, .1, cos(a)*.55), .008, .004, 6)
def vine():
    for i in range(16):
        x, z = rng.uniform(-.3, .3), .71; L = rng.uniform(.25, .69)
        for j in range(int(L/.035)): x += rng.uniform(-.012, .012); z -= .035; s = 1 if j % 2 else -1; x = max(-.31, min(.31, x)); rod('5e6b3a', (x, 0, z + .035), (x, 0, z), .003, n=5); leafblade(rng.choice(['leaf:5c8240', 'leaf:496b32', 'leaf:7fa055', 'leaf:3b5b2b']), (x, -rng.uniform(0, .1), z), (x + s*.035, -.05, z - .035), .014)

# ---------------------------------------------------------------- one picture
def shoot(name, night, out, fonts, samples):
    global NIGHT
    NIGHT = night; x, y, w, h = CELLS[name]; mw, mh = SIZE[name]; bpy.ops.wm.read_factory_settings(use_empty=True); MATS.clear(); LETTERS.clear(); R.boards.clear(); R.rng.seed(41); rng.seed(sum(map(ord, name)))
    S = bpy.context.scene; S.render.engine = 'CYCLES'; S.cycles.samples = samples; S.cycles.use_denoising = True; S.cycles.max_bounces = 5; S.cycles.transparent_max_bounces = 16; S.cycles.sample_clamp_indirect = 3; S.cycles.caustics_reflective = S.cycles.caustics_refractive = False
    front = name in ('toast', 'grill', 'hof', 'noodle', 'wine', 'shop', 'arcade', 'den')
    if front or night: S.view_settings.view_transform = 'AgX'; S.view_settings.look = 'AgX - Medium High Contrast'
    else: S.view_settings.view_transform = 'Standard'
    S.render.resolution_x, S.render.resolution_y = w*2, h*2; S.render.image_settings.file_format = 'PNG'; S.render.image_settings.color_mode = 'RGBA' if name in CLEAR else 'RGB'; S.render.film_transparent = name in CLEAR
    V = bpy.data.worlds.new('sky'); S.world = V; V.use_nodes = True; bg = V.node_tree.nodes['Background']; k = 0. if night else .62; bg.inputs[0].default_value = (.93, .97, 1, 1); bg.inputs[1].default_value = k
    c = bpy.data.cameras.new('c'); cam = bpy.data.objects.new('c', c); bpy.context.collection.objects.link(cam); S.camera = cam; cam.rotation_euler.x = pi/2
    if front: cam.location = (0, -6.2, 1.5); c.lens = 6.2*36/mw; c.shift_y = (mh/2 - 1.5)/mw
    else: c.type = 'ORTHO'; c.ortho_scale = max(mw, mh); cam.location = (0, -4, mh/2)
    if w < h and not front: c.sensor_fit = 'VERTICAL'
    globals()[name]()
    if not night and front: area((-1.6, -4.2, 4.6), (0, 0, mh*.45), 330, 1.6, 'fff6ea')
    elif not night: d = bpy.data.lights.new('sun', 'SUN'); d.energy = 2.3; d.angle = .25; d.color = (1, .97, .93); o = bpy.data.objects.new('sun', d); bpy.context.collection.objects.link(o); o.rotation_euler = (.85, 0, -.45)
    for m, (v, f) in R.boards.items():
        g = bpy.data.meshes.new(m); g.from_pydata(v, [], f); o = bpy.data.objects.new(m, g); bpy.context.collection.objects.link(o); g.materials.append(MAT(m))
        if len(v) < 6000 and not m.startswith(('glass', 'leaf', 'cloth')): b = o.modifiers.new('b', 'BEVEL'); b.width = .004; b.segments = 2; b.limit_method = 'ANGLE'
        if m.startswith(('steel:b', 'steel:9', 'cloth', 'steel:d')): [setattr(p, 'use_smooth', True) for p in g.polygons]
    letters(fonts); S.view_settings.exposure = (.2 if front else -.1) if not night else .1
    S.render.filepath = os.path.join(out, name + ('-night' if night else '') + '.png'); bpy.ops.render.render(write_still=True)

FRONTS = ('toast', 'grill', 'hof', 'noodle', 'wine', 'shop', 'arcade', 'den')
def pack(out):
    from PIL import Image, ImageEnhance
    import numpy as np
    day, glow = Image.new('RGBA', (W, H), (128, 122, 114, 255)), Image.new('RGB', (W//2, H//2))
    for n, (x, y, w, h) in CELLS.items():
        p = os.path.join(out, n + '.png')
        if not os.path.exists(p): print('missing', n); continue
        i = Image.open(p).convert('RGBA').resize((w, h), Image.LANCZOS)
        if n in FRONTS: # brick and wood come out too orange under the warm lamps
            i = Image.merge('RGBA', (*ImageEnhance.Brightness(ImageEnhance.Color(i.convert('RGB')).enhance(.76)).enhance(.9).split(), i.split()[3]))
        if n in CLEAR: # colour runs on under the clear part, or the edges of the leaves turn grey in the distance
            a = np.asarray(i).astype(float); q = a[..., 3] > 90; a[~q, :3] = a[q][:, :3].mean(0); i = Image.fromarray(a.astype('uint8'))
        else: day.paste(i.resize((w + 6, h + 6)), (x - 3, y - 3)) # a rim against bleeding
        if n in ('white', 'warm'): i = Image.new('RGBA', (w, h), (255, 255, 255, 255) if n == 'white' else (240, 206, 148, 255)); day.paste(i.resize((w + 4, h + 6)), (x - 2, y - 3))
        day.paste(i, (x, y)); p = p[:-4] + '-night.png'
        if n in GLOW and os.path.exists(p): glow.paste(Image.open(p).convert('RGB').resize((w//2, h//2), Image.LANCZOS), (x//2, y//2))
    root = os.path.join(HERE, '../../public/textures'); day.save(os.path.join(root, 'haebangchon_lane.webp'), quality=86, method=6, alpha_quality=80); glow.save(os.path.join(root, 'haebangchon_lane_glow.webp'), quality=82, method=6); day.convert('RGB').save(os.path.join(out, 'sheet.jpg')); glow.save(os.path.join(out, 'sheet-glow.jpg'))

NIGHT = False
if __name__ == '__main__':
    fonts, out, *names = sys.argv[1:]; os.makedirs(out, exist_ok=True)
    if names == ['cells']: import json; print(json.dumps(CELLS)); sys.exit()
    if names != ['pack']:
        for n in names or CELLS:
            big = n in FRONTS
            for night in (False, True):
                if night and n not in GLOW: continue
                shoot(n, night, out, fonts, int(os.environ.get('SAMPLES', 48 if big else 40)))
    else: pack(out)
