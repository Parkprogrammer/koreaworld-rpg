"""Boards of the three places, each modelled with raised letters and painted figures, then seen from the front (4 to 1).
Words are kinds of goods, never a real name, and no telephone number stands on them. Run: python signs.py OUT [which ...]"""
import sys, random, math
from kit import *
W, H = 3.6, .9
DARK, WHITE = '#2a2a30', '#fbfaf4'

# --- figures, about 1 unit high round 0,0, scaled by the caller
def fig(kind, x, y, k, z=.05):
    P = lambda a, b, c=0: (x + a * k, y + b * k, z + c * k)
    B = lambda a, b, r, h, c=0, f=1.0, ro=.35: ball(P(a, b, c), ((r if not hasattr(r, '__len__') else r[0]) * k, (r if not hasattr(r, '__len__') else r[1]) * k, (r if not hasattr(r, '__len__') else r[0]) * k * .45), mat(h, ro))
    if kind in ('bear', 'pinkbear'):
        c, i = ('#b9824f', '#f0d3a6') if kind == 'bear' else ('#f29bb8', '#fbe0e8')
        for s in (-1, 1): B(s * .3, .36, .15, c); B(s * .3, .36, .08, i, .06)
        B(0, .06, (.42, .38), c, .02); B(0, -.06, (.17, .13), i, .19); B(0, 0, (.055, .04), DARK, .27)
        for s in (-1, 1): B(s * .16, .1, .045, DARK, .19); B(s * .27, -.05, .06, '#ef7f7f', .13)
        B(0, -.55, (.3, .24), c, -.04); B(0, -.55, (.18, .16), i, .06)
        for s in (-1, 1): B(s * .33, -.45, (.11, .17), c, 0)
    elif kind == 'rabbit':
        for s in (-1, 1): B(s * .14, .5, (.1, .32), WHITE); B(s * .14, .5, (.05, .24), '#f6b7c6', .06)
        B(0, 0, (.38, .34), WHITE, .02); B(0, -.05, (.045, .035), '#e8788f', .2)
        for s in (-1, 1): B(s * .15, .06, .045, DARK, .17); B(s * .24, -.09, .06, '#f8b9c6', .13)
    elif kind == 'dino':
        c = '#6fbf4e'; B(0, .2, (.3, .24), c, .05); B(.22, .14, (.2, .15), c, .06); B(-.05, -.3, (.34, .36), c); B(.02, -.34, (.2, .26), '#e6efb0', .1); B(-.42, -.5, (.24, .12), c, -.04)
        B(.1, .29, .06, WHITE, .16); B(.12, .29, .035, DARK, .2)
        for a, b in ((-.22, .38), (-.34, .18), (-.4, -.06)): poly([(x + a * k - .1 * k, y + b * k), (x + a * k + .06 * k, y + b * k + .08 * k), (x + a * k - .04 * k, y + b * k + .2 * k)], mat('#f28a2a'), z - .02)
    elif kind == 'ball':
        b = ball(P(0, 0), .42 * k, mat(WHITE, .3))
        for i, (a, e) in enumerate([(0, 0), (72, 52), (144, 52), (216, 52), (288, 52), (0, 52)]):
            a, e = math.radians(a + 90), math.radians(e); n = (math.sin(e) * math.cos(a), math.sin(e) * math.sin(a), math.cos(e)); r = .13 * k
            u = (-math.sin(a), math.cos(a), 0); v = (math.cos(e) * math.cos(a), math.cos(e) * math.sin(a), -math.sin(e))
            me = bpy.data.meshes.new('q'); me.from_pydata([[x + n[0] * .422 * k + r * (math.cos(t * 1.2566) * v[0] + math.sin(t * 1.2566) * u[0]), y + n[1] * .422 * k + r * (math.cos(t * 1.2566) * v[1] + math.sin(t * 1.2566) * u[1]), z + n[2] * .424 * k + r * (math.cos(t * 1.2566) * v[2] + math.sin(t * 1.2566) * u[2])] for t in range(5)], [], [[0, 1, 2, 3, 4]]); put(bpy.data.objects.new('q', me), mat(DARK))
    elif kind == 'pencil':
        import mathutils
        r = (0, math.radians(90), math.radians(38)); d = mathutils.Euler(r).to_matrix() @ mathutils.Vector((0, 0, 1)); q = lambda t: P(d.x * t, d.y * t)
        tube(q(0), .1 * k, .75 * k, mat('#f2b51f'), r); tube(q(.46), .1 * k, .18 * k, mat('#f1d9b0'), r, .02 * k); tube(q(.53), .035 * k, .06 * k, mat(DARK), r, .004 * k); tube(q(-.42), .1 * k, .09 * k, mat('#c9ccd0', .3, .8), r); tube(q(-.5), .1 * k, .1 * k, mat('#ef7f9a'), r)
    elif kind == 'balloon':
        for a, b, h in ((-.24, .16, '#e8453c'), (.22, .2, '#2f86d0'), (0, .38, '#f2b51f'), (.02, 0, '#35a861')): B(a, b, (.2, .24), h, .05, ro=.15); tube(P(a * .5, b * .5 - .42), .006 * k, .62 * k, mat('#ddd'), (math.radians(90), 0, math.atan2(-a, 1)))
    elif kind == 'car':
        cube(P(0, -.02), (.95 * k, .24 * k, .1 * k), mat('#e8453c', .25), bevel=.03 * k); cube(P(-.04, .17), (.52 * k, .24 * k, .09 * k), mat('#e8453c', .25), bevel=.04 * k); cube(P(-.16, .17, .05), (.2 * k, .14 * k, .02 * k), mat('#cfe7f3', .1), bevel=.01 * k); cube(P(.09, .17, .05), (.2 * k, .14 * k, .02 * k), mat('#cfe7f3', .1), bevel=.01 * k)
        for s in (-1, 1): tube(P(s * .28, -.15, .06), .13 * k, .06 * k, mat(DARK)); tube(P(s * .28, -.15, .1), .06 * k, .03 * k, mat('#d8dade', .3, .6))
    elif kind == 'robot':
        cube(P(0, .22), (.5 * k, .4 * k, .16 * k), mat('#58a9d6', .3), bevel=.05 * k); cube(P(0, .22, .09), (.38 * k, .2 * k, .03 * k), mat('#1d2c44', .1), bevel=.02 * k); cube(P(0, -.27), (.42 * k, .42 * k, .14 * k), mat('#f2b51f', .3), bevel=.04 * k)
        for s in (-1, 1): B(s * .09, .23, .04, '#9df2ff', .25); cube(P(s * .3, -.25), (.12 * k, .36 * k, .1 * k), mat('#58a9d6', .3), bevel=.03 * k); cube(P(s * .12, -.6), (.15 * k, .22 * k, .12 * k), mat('#58a9d6', .3), bevel=.03 * k)
        tube(P(0, .5), .015 * k, .16 * k, mat('#888'), (math.radians(90), 0, 0)); B(0, .6, .05, '#e8453c')
    elif kind == 'bag':
        cube(P(0, -.05), (.56 * k, .66 * k, .14 * k), mat('#7fc3cf', .6), bevel=.09 * k); cube(P(0, -.2, .08), (.4 * k, .26 * k, .06 * k), mat('#f3f6ee', .6), bevel=.05 * k); cube(P(0, .08, .08), (.4 * k, .03 * k, .03 * k), mat('#e7a13d')); 
        bpy.ops.mesh.primitive_torus_add(location=P(0, .32), major_radius=.1 * k, minor_radius=.025 * k); bpy.context.object.data.materials.append(mat('#4f97a5'))
    elif kind == 'thread':
        for i, h in enumerate(('#d8344a', '#2f6fb0', '#e8b92c')): X = (i - 1) * .3; tube(P(X, 0), .11 * k, .42 * k, mat(h, .7), (math.radians(90), 0, 0)); [tube(P(X, s * .25), .14 * k, .07 * k, mat('#ead9b8'), (math.radians(90), 0, 0)) for s in (-1, 1)]
    elif kind == 'button':
        for a, b, r, h in ((-.18, .12, .24, '#8c5a3c'), (.22, -.02, .2, '#2f6fb0'), (-.08, -.26, .15, '#e8b92c')):
            tube(P(a, b, .03), r * k, .06 * k, mat(h, .25)); tube(P(a, b, .06), r * .72 * k, .05 * k, mat(shade(h, .8), .3)); [tube(P(a + c * r * .2, b + d * r * .2, .075), .03 * k, .04 * k, mat(DARK)) for c in (-1, 1) for d in (-1, 1)]
    elif kind == 'shoe':
        poly([(x + a * k, y + b * k) for a, b in ((-.45, -.18), (.46, -.18), (.48, -.05), (.3, .04), (.08, .1), (-.06, .28), (-.2, .24), (-.4, .3), (-.46, .1))], mat('#2f6fb0', .4), z, .08 * k, .012); cube(P(0, -.2, .05), (.96 * k, .07 * k, .12 * k), mat(WHITE), bevel=.02 * k)
        for i in range(3): cube(P(.02 + i * .08, .13 - i * .04, .12), (.03 * k, .1 * k, .02 * k), mat(WHITE), (0, 0, .7))


def shade(h, k): return '#' + ''.join('%02x' % max(0, min(255, round(int(h[i:i + 2], 16) * k))) for i in (1, 3, 5))
def cloud(x, y, k, z=.012):
    for i, (a, b, r) in enumerate(((-.5, 0, .3), (-.1, .16, .42), (.36, .02, .34), (.7, -.06, .2))): tube((x + a * k, y + b * k, z + i * .001), r * k, .012, mat(WHITE))
    cube((x + .05 * k, y - .17 * k, z + .005), (1.4 * k, .24 * k, .012), mat(WHITE))

def board(q):
    """q: bg ground, pan (x, w, h, colour, corner) panel on it, t word, f face, c fill, o outline, st 'puff' | 'metal' | 'print' | 'box', fig, sub lines, deco"""
    bg = q['bg']; cube((0, 0, -.05), (W + .4, H + .4, .1), mat(bg, .55)); r = random.Random(q['t']); z = 0
    d = q.get('deco')
    if d == 'cloud': cloud(-1.2, .28, .22); cloud(1.35, .3, .17); cloud(.3, -.32, .14)
    if d == 'dots': [tube((r.uniform(-1.8, 1.8), r.uniform(-.45, .45), .002 + i * .0004), r.uniform(.03, .09), .004, mat(r.choice(['#ffffff', '#f7d34a', '#f08fb0', '#7fd0e8']))) for i in range(34)]
    if d == 'wave': poly([(-1.9, -.5)] + [(-1.9 + i * .1, -.18 + .1 * math.sin(i * .33)) for i in range(39)] + [(1.9, -.5)], mat(q.get('d2', '#ffffff')), .001, .003)
    if d == 'slope': poly([(.7, -.5), (1.05, .5), (1.95, .5), (1.95, -.5)], mat(q.get('d2', '#ffffff')), .001, .003)
    if d == 'stripe': [cube((0, s * .4, .002), (3.8, .05, .006), mat(q.get('d2', '#ffffff'))) for s in (-1, 1)]
    if d == 'head': cube((0, .4, .003), (3.8, .14, .006), mat('#1c98a6')); text('문구, 완구, 교재, 체육, 화방, 파티용품', 0, .39, .1, mat(WHITE), 'gothic', .006, .002, 2.6)
    if d == 'check': [cube((-1.8 + i * .1, .4 - (i % 2) * .1, .002), (.1, .1, .006), mat(DARK)) for i in range(37)]
    if q.get('pan'):
        x, w, h, c, cor = q['pan']; poly(rounded(x, 0, w, h, cor), mat(c, .45), 0, .055, .006); z = .062
        if q.get('edge'): poly(rounded(x, 0, w + .05, h + .05, cor + .025), mat(q['edge'], .4), 0, .045, .004)
    elif q.get('frame'): [cube(p, s, mat(q['frame'], .35, .5)) for p, s in (((0, .43, .02), (3.6, .04, .06)), ((0, -.43, .02), (3.6, .04, .06)), ((-1.78, 0, .02), (.04, .9, .06)), ((1.78, 0, .02), (.04, .9, .06)))]
    x = q.get('x', 0); y = q.get('y', .02); h = q.get('h', .46); w = q.get('w', 2.3); st = q.get('st', 'puff'); f = q.get('f', 'heavy'); T = q['t']; tl = q.get('tilt', 0)
    parts = [(T, x, w, q['c'])]
    if q.get('t2'): a = len(T) / (len(T) + len(q['t2'])); parts = [(T, x - w * (1 - a) / 2 - .02, w * a - .03, q['c']), (q['t2'], x + w * a / 2 + .02, w * (1 - a) - .03, q['c2'])]
    for t, X, wd, c in parts:
        if st == 'puff':
            if q.get('o'): text(t, X, y, h, mat(q['o'], .4), f, z - .012, .03, wd, bevel=.024, slant=q.get('sl', 0), tilt=tl)
            text(t, X, y, h, mat(c, .28, coat=.4), f, z + .036, .035, wd, bevel=.006, slant=q.get('sl', 0), tilt=tl)
        elif st == 'metal': text(t, X, y, h, mat(c, .3, .3), f, z + .012, .06, wd, bevel=.003, slant=q.get('sl', 0))
        elif st == 'box': text(t, X, y, h, mat(shade(c, .72), .5), f, z, .07, wd); text(t, X, y, h, mat(c, .3), f, z + .07, .004, wd)
        else:
            if q.get('o'): text(t, X, y, h, mat(q['o'], .5), f, z - .014, .002, wd, bevel=.015)
            text(t, X, y, h, mat(c, .5), f, z + .002, .002, wd)
    if q.get('fig'): k, fx, fy, fs = q['fig']; fig(k, fx, fy, fs, z + .05)
    if q.get('fig2'): k, fx, fy, fs = q['fig2']; fig(k, fx, fy, fs, z + .05)
    for i, s in enumerate(q.get('sub', [])): text(s, q.get('sx', 1.32), q.get('sy', .13) - i * q.get('sd', .15), q.get('sh', .095), mat(q.get('sc', q['c']), .5), q.get('sf', 'gothic'), z, .002, q.get('sw', .8))
    # age: a little rust and rain dirt that runs from the upper edge and from screws
    a = q.get('age', .4) * .8; m = bpy.data.materials.new('dirt'); m.use_nodes = True; n = m.node_tree.nodes; l = m.node_tree.links; b = n['Principled BSDF']; b.inputs['Base Color'].default_value = (.055, .045, .035, 1); b.inputs['Roughness'].default_value = 1
    co = n.new('ShaderNodeTexCoord'); mp = n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (5, .7, 1); mp.inputs['Location'].default_value = (r.random() * 50, r.random() * 50, 0); nz = n.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 1.6; nz.inputs['Detail'].default_value = 8; nz.inputs['Roughness'].default_value = .7
    rp = n.new('ShaderNodeMapRange'); rp.inputs['From Min'].default_value = .5; rp.inputs['From Max'].default_value = .85; rp.inputs['To Max'].default_value = a; l.new(co.outputs['Object'], mp.inputs[0]); l.new(mp.outputs[0], nz.inputs[0]); l.new(nz.outputs[0], rp.inputs[0]); l.new(rp.outputs[0], b.inputs['Alpha'])
    me = bpy.data.meshes.new('d'); me.from_pydata([(-2, -.5, 0), (2, -.5, 0), (2, .5, 0), (-2, .5, 0)], [], [(0, 1, 2, 3)]); put(bpy.data.objects.new('d', me), m, (0, 0, .4)).visible_shadow = False

RED, BLUE, YEL, GRN, PINK, SKY, NAVY, LIME, ORG, MINT, LILAC = '#d9322e', '#1f62b5', '#f7d117', '#1f8a55', '#e5407c', '#8fd0ea', '#1f2f66', '#b9d836', '#f2832a', '#a9dcc6', '#cdbbe6'
TOYS = [
 dict(t='장난감', t2='도매', c=WHITE, c2='#7fd4ff', o=BLUE, bg='#ece9e4', pan=(0, 3.3, .62, PINK, .3), f='round', w=2.1, x=.1, h=.4, fig=('pinkbear', -1.3, .04, .52)),
 dict(t='완구나라', c=RED, o=WHITE, bg=YEL, f='fat', w=1.9, x=-.1, h=.5, fig=('bear', -1.45, .06, .62), fig2=('rabbit', 1.55, -.08, .42), sub=['캐릭터, 완구', '문구, 선물'], sx=1.06, sc=DARK, sw=.5, sh=.08),
 dict(t='문구 도매', c=WHITE, o='#173a7a', bg='#2b4f93', f='heavy', w=1.55, x=0, h=.42, sl=.12, sub=['신학기 용품', '사무용품 일체'], sx=1.3, sc=YEL, sw=.72, sh=.1, frame='#d3d6da'),
 dict(t='완구 백화점', c=YEL, o=DARK, bg=RED, f='heavy', w=2.2, x=.28, h=.46, fig=('robot', -1.4, .06, .56), sl=.1),
 dict(t='파티용품', c=PINK, o=WHITE, bg=SKY, deco='cloud', f='fat', w=1.7, x=.0, h=.46, fig=('balloon', -1.32, -.02, .72), sub=['풍선, 생일', '이벤트 소품'], sc=NAVY, sx=1.36, sw=.62),
 dict(t='체육사', c='#1c6b3e', o=WHITE, bg=LIME, deco='wave', d2='#e9f0a4', f='heavy', w=1.3, x=.05, h=.5, fig=('ball', -1.28, .03, .72), sub=['공, 줄넘기', '배드민턴'], sc=DARK, sx=1.3, sw=.7),
 dict(t='가방 도매', c=WHITE, o='#2c7f88', bg='#6ec3c6', f='round', w=1.5, x=.05, h=.42, fig=('bag', -1.28, .02, .66), sub=['책가방, 신주머니', '보조가방, 지갑'], sx=1.32, sw=.78, sc=WHITE),
 dict(t='어린이 선물', c='#7a4fb0', o=WHITE, bg=LILAC, deco='slope', d2='#e9def6', f='fat', w=1.9, x=.1, h=.42, fig=('car', -1.32, .02, .66)),
 dict(t='학용품', t2='팬시', c=ORG, c2=GRN, o=WHITE, bg='#fbf3d8', deco='dots', f='round', w=2.0, x=.2, h=.46, fig=('pencil', -1.35, 0, .85)),
 dict(t='캠핑 등산', c=WHITE, o='#1d3d2a', bg='#2f6b45', f='black', w=1.8, x=-.45, h=.4, sub=['배낭, 침낭, 버너', '수통, 우의, 모자'], sx=1.18, sw=.95, sc=YEL, frame='#b9bdb9'),
 dict(t='인형 도매', c='#e5407c', o='#fff3f6', bg='#f7c3d2', f='fat', w=1.7, x=.18, h=.46, fig=('rabbit', -1.28, -.08, .6), fig2=('pinkbear', 1.45, .03, .5)),
 dict(t='열쇠고리', c=WHITE, bg='#245fa8', f='square', st='metal', w=1.45, x=-.75, h=.4, sub=['열쇠고리, 핀버튼, 판촉물', '행사 기념품 주문 제작'], sx=.85, sw=1.4, sh=.12, sy=.11, sd=.2, sc=WHITE),
 dict(t='교재 교구', c=PINK, o=WHITE, bg='#2f9a63', deco='slope', d2='#63b98a', f='heavy', w=1.7, x=.1, h=.44, fig=('pencil', -1.3, 0, .8)),
 dict(t='풍선 만물', c=YEL, o='#8a2a1a', bg='#e4572e', f='fat', w=1.8, x=.1, h=.46, fig=('dino', -1.3, .05, .68), age=.6),
 dict(t='수입 과자', t2='완구', c='#b3231f', c2=BLUE, bg=WHITE, f='heavy', st='box', w=2.7, h=.42, deco='stripe', d2=RED),
 dict(t='사무용품', c=NAVY, bg='#e6e8ea', f='black', st='metal', w=1.6, x=-.6, h=.36, sub=['복사지, 화일, 필기구'], sx=1.0, sw=1.2, sh=.13, sy=0, sc='#555b66', frame='#9aa0a6', age=.7),
 dict(t='물총 비눗방울', c=WHITE, o='#0f6f95', bg='#27a9d2', deco='cloud', f='round', w=2.4, x=0, h=.42),
 dict(t='우산 우의', c='#ffe98a', bg='#28324a', f='song', st='print', w=1.6, x=-.5, h=.42, sub=['장화, 양산'], sx=1.15, sh=.16, sy=0, sw=.8, sc=WHITE, age=.6),
 dict(t='모형', t2='프라모델', c=WHITE, c2=YEL, bg='#25262c', f='tech', st='metal', w=2.6, h=.36, pan=(0, 3.4, .7, '#1a1b20', .03), edge='#c43a33'),
 dict(t='토이', t2='마트', c=RED, c2=BLUE, o=WHITE, bg='#ffe04d', deco='check', f='fat', w=1.8, x=.2, y=-.06, h=.46, fig=('car', -1.2, -.08, .74)),
 dict(t='부직포 색종이', c=DARK, bg='#f0ece2', f='pen', st='print', w=2.5, h=.5, age=.8),
 dict(t='뽑기 장난감', c=WHITE, o=PINK, bg='#8a62c9', deco='dots', f='round', w=2.1, x=0, h=.42),
 dict(t='보드게임', c=WHITE, bg='#c9372c', f='square', st='metal', w=1.7, x=0, h=.42, frame='#e9e4da'),
 dict(t='가죽 공예', c=DARK, bg='#eceae4', pan=(0, 3.0, .7, '#f7f5ee', .02), edge='#3a3a3e', f='brush', st='metal', w=1.7, h=.56, sub=['가죽, 부자재'], sy=-.2, sx=.95, sw=.5, sh=.08),
]
CLOTH = [
 dict(t='원단 직물', c='#1f2f66', bg='#f3f2ec', f='black', st='print', w=1.7, x=-.4, h=.4, sub=['면, 린넨, 모직', '안감, 심지'], sx=1.2, sw=.8, sh=.12, sy=.1, sd=.19, sc='#b3231f', age=.7),
 dict(t='면 린넨', c='#3b332a', bg='#e8e1d2', f='song', st='metal', w=1.6, h=.42, sub=['천연 원단'], sx=0, sy=-.31, sh=.09, sw=.7),
 dict(t='안감 심지', c=WHITE, bg='#2a6aa6', f='gothic', st='print', w=1.7, h=.4, age=.6, frame='#cfd3d6'),
 dict(t='커튼 이불', c='#7a2433', bg='#f4efe6', f='black', st='box', w=1.9, h=.4, age=.5),
 dict(t='털실 뜨개', c='#fff6e6', o='#8a3b52', bg='#c2607a', f='round', w=1.8, x=.1, h=.42, fig=('thread', -1.3, 0, .72)),
 dict(t='단추 부자재', c='#fbfaf4', bg='#a23a72', f='square', st='metal', w=2.0, x=.25, h=.38, fig=('button', -1.3, .02, .8)),
 dict(t='레이스', c='#c79a3e', bg='#efece4', pan=(0, 2.4, .7, '#fbfaf6', .1), edge='#33302c', f='song', st='metal', w=1.2, y=.06, h=.4, sub=['의류 부자재'], sx=0, sy=-.24, sh=.1, sw=.9),
 dict(t='리본', t2='끈', c='#d7265e', c2='#1f8a55', bg=WHITE, f='heavy', st='print', w=1.5, x=-.3, h=.46, sub=['포장, 테이프'], sx=1.15, sy=0, sh=.14, sw=.8, sc=DARK),
 dict(t='지퍼 재봉사', c='#1b1b1f', bg='#f6d43a', f='black', st='print', w=2.2, h=.4, age=.7),
 dict(t='미싱 수리', c=WHITE, bg='#33373d', f='gothic', st='box', w=1.7, h=.38, age=.6),
 dict(t='비즈 액세서리', c='#4a3a6a', bg='#e9e2f1', f='round', st='metal', w=2.3, h=.4),
 dict(t='동대문종합시장', c=WHITE, bg='#3f78a8', f='gothic', st='metal', w=2.6, h=.36, age=.5),
]
SHOES = [
 dict(t='신발 도매', c='#1c2c66', bg='#f5de3c', f='black', st='print', w=1.7, x=-.3, h=.4, sub=['남화, 여화, 아동화'], sx=1.15, sy=0, sh=.13, sw=.95, sc='#b3231f', age=.7),
 dict(t='운동화', c=WHITE, bg='#4353a3', f='gothic', st='box', w=1.4, h=.42, fig=('shoe', -1.25, 0, .8), age=.6),
 dict(t='구두 단화', c=DARK, bg='#eef0f1', f='black', st='print', w=1.8, h=.4, age=.8),
 dict(t='아동화', c=RED, o=WHITE, bg='#bfe0ee', f='round', w=1.4, h=.44, age=.5),
 dict(t='등산화 안전화', c=WHITE, bg='#7a2f2a', f='gothic', st='print', w=2.5, h=.38, age=.8),
 dict(t='부츠 털신', c='#c22f2b', bg='#f4f1e8', f='heavy', st='print', w=1.8, h=.42, age=.7),
]
BANNER = [dict(t='문구 완구', t2='도매 종합시장', c='#1d4f97', c2='#d8306a', bg='#dbe24c', f='black', st='print', w=3.1, h=.42, y=.0, sub=['동대문 문구 완구 시장 상인회'], sx=0, sy=-.36, sh=.13, sw=2.4, sc='#1d4f97', deco='head', age=.35)]
ALL = {'toys': TOYS, 'cloth': CLOTH, 'shoes': SHOES, 'banner': BANNER}
if __name__ == '__main__':
    out = sys.argv[1]; pick = sys.argv[2:]
    for part, L in ALL.items():
        for i, q in enumerate(L):
            n = f'{part}-{i}'
            if pick and n not in pick and part not in pick: continue
            reset(); board(q); light(.48, 1.9); shoot(f'{out}/sign-{n}.png', W, H, 1024, 256, samples=24)
