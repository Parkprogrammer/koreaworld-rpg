"""Seoul campus landmarks. Invoke from repo root with Blender and Noto Sans CJK.

blender -b -t 1 --python-exit-code 1 -P scripts/blender/campus_city.py -- /tmp/city-campuses.json
node scripts/compress-heroes.mjs public/models/heroes/campus-city-*.glb

An optional second argument after -- sets an alternate output directory.
Coordinates in metres, local +Y up and +Z towards the viewer. All variation
is baked offline. The game changes only the existing night material uniform.
See campus_city_sites.json for measured outlines and source IDs.
"""
import json
import math
import random
import sys
from pathlib import Path

import bpy

ROOT = Path(__file__).resolve().parents[2]
SITES = json.loads(Path(__file__).with_name("campus_city_sites.json").read_text())
ARGS = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
DEST = Path(ARGS[1]) if len(ARGS) > 1 else ROOT / "public/models/heroes"
FONT = "/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc"
ALLOY = "a2aeb0"
JOINT = "46525b"
SAND = "d9cdb6"
SLATE = "3c474c"
GLASS = "537880"


def tint(color, value):
    return tuple(min(1, value * int(color[i:i+2], 16) / 255) for i in (0, 2, 4)) + (1,)


class Batch:
    """Use one material and one mesh per physical surface type, including signs."""
    def __init__(self, name, rough, metal, lit=False):
        self.name, self.rough, self.metal, self.lit = name, rough, metal, lit
        self.v, self.f, self.c = [], [], []

    def face(self, pts, color, gain=1):
        if len(pts) < 3:
            return
        start = len(self.v)
        self.v.extend((x, -z, y) for x, y, z in pts)
        self.f.append(tuple(range(start, len(self.v))))
        if isinstance(gain, tuple):
            self.c.extend(tint(color, g) for g in gain)
        else:
            self.c.extend([tint(color, gain)] * len(pts))

    def emit(self):
        if not self.f:
            return
        mesh = bpy.data.meshes.new(self.name)
        mesh.from_pydata(self.v, [], self.f)
        mesh.update()
        attr = mesh.color_attributes.new(name="Tint", type="BYTE_COLOR", domain="POINT")
        for n, color in enumerate(self.c):
            attr.data[n].color_srgb = color
        mat = bpy.data.materials.new(self.name)
        mat.use_nodes = True
        mat.use_backface_culling = True
        tree = mat.node_tree
        bsdf = tree.nodes.get("Principled BSDF")
        vc = tree.nodes.new("ShaderNodeVertexColor")
        vc.layer_name = "Tint"
        tree.links.new(vc.outputs["Color"], bsdf.inputs["Base Color"])
        bsdf.inputs["Roughness"].default_value = self.rough
        bsdf.inputs["Metallic"].default_value = self.metal
        if self.lit:
            bsdf.inputs["Emission Color"].default_value = (0.65, 0.43, 0.225, 1)
            bsdf.inputs["Emission Strength"].default_value = 1
        mesh.materials.append(mat)
        bpy.context.collection.objects.link(bpy.data.objects.new(self.name, mesh))


class Wall:
    """Directed edge. Local X follows the wall, local Z is its outward normal."""
    def __init__(self, a=(0, 0), b=(1, 0)):
        self.x, self.z = a
        self.w = math.dist(a, b)
        self.u = (b[0] - self.x) / self.w
        self.v = (b[1] - self.z) / self.w

    def p(self, x, y, z):
        return (self.x + x*self.u - z*self.v, y, self.z + x*self.v + z*self.u)

    def face(self, pts, color, batch=None, gain=1):
        (batch or stone).face([self.p(*v) for v in pts], color, gain)

    def pane(self, x0, x1, y0, y1, z, color, batch=None, gain=1):
        self.face([(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)], color, batch, gain)

    def box(self, x0, x1, y0, y1, z0, z1, color, batch=None):
        a = [(x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1)]
        b = [(x, y1, z) for x, y, z in a]
        self.face(a, color, batch, .68)
        self.face(b[::-1], color, batch)
        for i in range(4):
            self.face([a[i], a[i-1], b[i-1], b[i]], color, batch, (.98, .91, .98, 1)[i])

    def sign(self, text, x, y, z, width, color, batch=None):
        # Outlines are baked to the façade. No browser font or texture load.
        curve = bpy.data.curves.new("Lettering", "FONT")
        curve.font = bpy.data.fonts.load(FONT, check_existing=True)
        curve.body, curve.resolution_u = text, 2
        curve.space_character, curve.fill_mode = 1.11, "FRONT"
        obj = bpy.data.objects.new("Lettering", curve)
        bpy.context.collection.objects.link(obj)
        ev = obj.evaluated_get(bpy.context.evaluated_depsgraph_get())
        mesh = ev.to_mesh()
        xs, ys = zip(*[(v.co.x, v.co.y) for v in mesh.vertices])
        cx, cy = (max(xs)+min(xs))/2, (max(ys)+min(ys))/2
        size = width / (max(xs)-min(xs))
        points = [(x+(u-cx)*size, y+(v-cy)*size, z) for u, v in zip(xs, ys)]
        for tri in mesh.loop_triangles:
            self.face([points[j] for j in tri.vertices], color, batch)
        ev.to_mesh_clear()
        bpy.data.objects.remove(obj, do_unlink=True)
        bpy.data.curves.remove(curve)

    def curtain(self, x0, x1, y0, y1, z, rows, bays, color=GLASS, pitch=1, fins=False):
        """Transoms and spandrel glass sit on separate planes, with deep sunshades."""
        dx, dy = (x1-x0)/bays, (y1-y0)/rows
        self.pane(x0, x1, y0, y1, z, JOINT)
        for i in range(rows):
            y = y0 + i*dy
            for j in range(bays):
                x = x0 + j*dx
                occupied = rand.random() < .105
                self.pane(x+.042, x+dx-.042, y+.25*dy, y+.94*dy, z+.055, color,
                          lamps if occupied else glass, rand.uniform(.84, 1.1))
            self.pane(x0, x1, y, y+.21*dy, z+.045, color, glass, .74)
            self.pane(x0, x1, y+.69*dy, y+.69*dy+.067, z+.09, ALLOY, metal)
            if fins:
                self.box(x0, x1, y+.11*dy, y+.11*dy+.12, z-.05, z+.59, ALLOY, metal)
        for j in range(0, bays+1, pitch):
            x = x0 + j*dx
            if fins:
                self.box(x-.063, x+.063, y0, y1, z+.03, z+.28, ALLOY, metal)
            else:
                self.pane(x-.064, x+.064, y0, y1, z+.115, ALLOY, metal)


def hongik():
    """Hongmun Hall. Actual through-route runs diagonally across c_-10_3 #89.

    Wikimedia Commons exterior references:
    Hongik University Gateway from Boulevard.jpg
    Hongik University Gateway from inside campus.jpg
    Hongik University Gate.jpg
    """
    f = Wall()
    back = Wall((0, 0), (-1, 0))
    # X -6 to +14 includes both sidewalks, the road and the traffic island.
    # Cut back the theatre's lower return to keep the western walk continuous.
    solids = [
        [-55, -15, -22.8, 21.2, 59.7], [-30.2, -12.3, -33.1, -22.8, 64.8],
        [-15, -11.8, -26.1, 1, 52.5], [39.8, 44.1, 3.4, 24, 63],
    ]
    for x0, x1, z0, z1, h in solids:
        f.box(x0, x1, -1.5, h, z0, z1, SAND)
    f.box(-58.25, -55, -1.3, 25.4, -3, 18.1, "baa28c")
    solids.append([-58.25, -55, -3, 18.1, 25.4])
    # A continuous structural lintel above two soffit ribs. Recessed glazing
    # on both elevations, so the skyline reads correctly from inside campus.
    f.box(-55, 39.8, 24.6, 59.7, 1.85, 23.93, SAND)
    for z in (3.4, 13.1, 22.5):
        f.box(-15, 39.8, 23.5, 24.7, z-.91, z+.91, "bbae9a")
        for x, direction in ((-15, 1), (39.8, -1)):
            f.face([(x, 22.1, z+.92), (x+1.5*direction, 23.5, z+.92), (x, 23.5, z+.92)]
                   [::direction], "bbae9a")
    for x in range(-12, 37, 4):
        f.box(x-.055, x+.055, 24.46, 24.62, 2, 23.8, SLATE, metal)
    for x in range(-10, 37, 8):
        for z in (7, 18):
            f.box(x-1, x+1, 24.37, 24.61, z-.22, z+.22, "d2be96", lamps)
    # The glass bridge has deep metal fins and two clearly different rhythms.
    f.curtain(-54.7, 37.7, 28, 58.5, 24.21, 8, 48, "608784", 1, True)
    f.curtain(-53, 35.8, 25, 28.1, 24, 1, 36, "597276", 2)
    back.curtain(-38, 15.1, 26, 58.45, -1.7, 8, 27, "557a79", 3, True)
    for x in (-54.9, 37.9):
        f.box(x-.14, x+.14, 27.9, 58.65, 23.9, 24.99, "889899", metal)
    for z in (1.87, 23.68):
        f.box(-55, 39.85, 59.7, 60.19, z-.18, z+.18, ALLOY, metal)
    f.box(6, 16, 24.9, 27.9, 23.95, 24.49, "273938", metal)
    f.sign("홍문관", 11, 26.4, 24.57, 6.7, "ebe3d0", lamps)
    # Red theatre wing below the bridge and a recessed bank of lobby doors.
    f.box(-55, -26, -1.2, 21.6, 21.15, 24.72, "d7c3aa")
    solids.append([-55, -26, 21.2, 24.72, 21.6])
    f.box(-26, -15, -1.2, 24.65, 21.15, 24, SAND)
    solids.append([-26, -15, 21.2, 24, 24.65])
    for j in range(5):
        y = 4.2 + 3.64*j
        f.box(-55, -26, y, y+.51, 24.61, 24.94, "a75f4b")
        for col in range(8):
            x = -54.45 + col*3.53
            f.pane(x, x+1.9, y+.84, y+3.12, 24.77, GLASS, glass)
            f.pane(x+.89, x+1, y+.84, y+3.12, 24.82, ALLOY, metal)
    f.curtain(-53.8, -26.7, -.7, 4.3, 24.78, 1, 14, "46545a")
    # Folding entrance canopy with a copper fascia folded along the line of doors.
    for i in range(6):
        x, y = -51.7+i*4, 4.75+(i%2)*.78
        y2 = 4.75+((i+1)%2)*.78
        a, b, c, d = (x, y, 28), (x+4, y2, 28), (x+4, y2, 24.5), (x, y, 24.5)
        f.face([a, b, c, d], "89503b", metal)
        f.face([d, c, b, a], "8b6d56", metal)
        f.face([(x, y-.3, 28), (x+4, y2-.3, 28), b, a], "b4563e", metal)
    # Tall joints in the pale stone cores, sill bands and stairs on the returns.
    for x0, x1, z, top in [(-26, -15, 24, 24.6), (39.8, 44.1, 24, 63)]:
        for y in range(2, int(top), 2):
            f.pane(x0, x1, y, y+.045, z+.04, "bba995")
        for i in range(1, 5):
            x = x0 + i*(x1-x0)/5
            f.pane(x, x+.045, .15, top, z+.05, "bba995")
    for j, c in enumerate("홍익대학교"):
        f.sign(c, -20.3, 19.7-j*2.67, 24.15, 1.55, "433e36", metal)
    # Side walls seen from uphill on the campus side.
    sides = [
        (Wall((-55, -22.8), (-55, 18.1)), 40.9, 58, 25.6),
        (Wall((-11.8, 1), (-11.8, -26.1)), 27.1, 51.5, 8.3),
        (Wall((-12.3, -33.1), (-30.2, -33.1)), 17.9, 62.3, 6.5),
        (Wall((-30.2, -22.8), (-55, -22.8)), 24.8, 58, 6.5),
    ]
    for wall, width, h, low in sides:
        for j in range(int((h-low)/3.86)):
            y = low+j*3.86
            for k in range(int((width-1.5)/3.1)):
                x = 1.2+k*3.1
                wall.pane(x, x+2.39, y, y+1.93, .06, "50716e", glass if rand.random() > .08 else lamps)
                wall.pane(x+1.14, x+1.22, y, y+1.93, .11, ALLOY, metal)
            if j % 4 == 3:
                wall.box(.1, width-.1, y+2.91, y+3.08, -.04, .31, "b5a594")
    # Stone address plinth set clear of the vehicle lane and both footpaths.
    f.box(19.5, 28.1, -1.3, 2.25, 25, 26, "303a3a")
    f.box(19.18, 28.42, -.5, .25, 24.8, 26.24, "555e5f")
    f.sign("홍익대학교", 23.8, 1.55, 26.07, 5.82, "eee6d6", lamps)
    f.sign("HONGIK UNIVERSITY", 23.8, .65, 26.07, 5.3, "eee6d6", lamps)
    solids.append([19.18, 28.42, 24.8, 26.24, 2.25])
    return solids


def round_column(w, x, z, y0, y1, radius, color):
    """Fluted light on a half-round pilaster, joined to its backing wall."""
    for i in range(8):
        a, b = math.pi*(1-i/8), math.pi*(1-(i+1)/8)
        p, q = x+radius*math.cos(a), z+radius*math.sin(a)
        r, s = x+radius*math.cos(b), z+radius*math.sin(b)
        w.face([(p,y0,q), (r,y0,s), (r,y1,s), (p,y1,q)], color,
               gain=.85+.15*math.sin((a+b)/2))


def portico(w, h, color, pairs, ground):
    # Raised entablature and a paired order on the central span.
    c = w.w/2
    half = min(c*.88, 11.3)
    floor = ground+min((h-ground)*.49, 6.3)
    w.curtain(c-half, c+half, ground-.61, floor, .67 if pairs else .49, 2, 12, "526b74")
    for i in range(4):
        x = c-half+.6+i*(2*half-1.2)/3
        for k in ((-.34, .34) if pairs else (0,)):
            round_column(w, x+k, .77, ground-.85, floor, .27, color)
            w.box(x+k-.31, x+k+.31, floor-.27, floor, .46, 1.12, color)
    w.box(c-half-.5, c+half+.5, floor, floor+.96, .19, 1.54, color)
    w.box(c-half-.8, c+half+.8, floor+.91, floor+1.13, .16, 1.76, color)


def heritage(w, h, style, color):
    # Distinct parapets. The original collision polygon stays at the base.
    c = w.w/2
    if style == "myeongjin":
        w.box(.1, w.w-.1, -.5, h+5, .19, .81, color)
        for x in (.4, w.w-.4):
            w.box(x-.4, x+.4, -.5, h+5.38, .13, 1.05, "ae997d")
        for x in (c-.9,c+.9):
            w.pane(x-.66, x+.66, 1.5, h+3.7, .87, "302b25", glass)
            w.pane(x-.045, x+.045, 1.5, h+3.7, .94, "a78c67", metal)
        return
    # Chung-Ang main building, triple lancets in the taller central gable.
    for pos, rise in ((5, 1.7), (c, 3.1), (w.w-5, 1.7)):
        base = h-.26
        y = base+rise
        w.box(pos-4, pos+4, base-.8, y, .2, .53, color)
        w.face([(pos-4, y, .53), (pos+4, y, .53), (pos, y+1.21, .53)], color)
        w.box(pos-4, pos+4, base-.74, base-.5, .16, .67, "ac9e87")
        for x in (pos-1.35, pos, pos+1.35):
            v = y-.4
            w.pane(x-.44, x+.44, base-.34, v, .59, "31373a", glass)
            w.face([(x-.44, v, .59), (x+.44, v, .59), (x, v+.65, .59)], "303439", glass)
            w.pane(x-.044, x+.044, base-.34, v+.42, .64, "ac9779")



def arched_glass(w, x, lo, hi, width, z):
    """Recessed stone jambs with a glazed round head."""
    r = width/2
    y = hi-r
    w.pane(x-r,x+r,lo,y,z,GLASS,glass)
    for j in range(12):
        a, b = j*math.pi/12, (j+1)*math.pi/12
        w.face([(x,y,z), (x+r*math.cos(a), y+r*math.sin(a), z),
                (x+r*math.cos(b), y+r*math.sin(b), z)], GLASS, glass)
    for dx in (-r*.55,0,r*.55):
        w.pane(x+dx-.063,x+dx+.063,lo,y+math.sqrt(r*r-dx*dx),z+.05,JOINT,metal)
    for v in range(round(lo),int(y),2):
        w.pane(x-r,x+r,v,v+.135,z+.05,JOINT,metal)


def signature(w, s, color, h, c, ground):
    """Distinctive public-facing crowns and entrance bays. See references."""
    style = s["style"]
    if style == "sookmyung":
        for k in (-1,0,1):
            x = c+k*.397*w.w
            w.box(x-3.35,x+3.35,ground+5.8,h+1,.2,.59,color)
            if k:
                w.face([(x-3.35,h+1,.59),(x+3.35,h+1,.59),(x,h+4.15,.59)],color)
            else:
                w.box(x-2.45,x+2.45,h+1,h+5.1,.27,.59,color)
            arched_glass(w, x, ground+6.4, h+1, 3.42, .64)
        portico(w, h, color, False, ground)
        return True
    if style == "hufs":
        # Stepped colonnaded crown and pediment overlooking the main square.
        w.curtain(.34,w.w-.34,ground,h-.83,.41,12,12,"527373")
        for i in range(7):
            x = 1+(w.w-2)*i/6
            round_column(w, x, .73, ground, ground+10, .61, color)
            round_column(w, x, .73, h-10.3, h-2.55, .54, color)
        for z in (ground+10, h-10.6, h-2.55):
            w.box(.03,w.w-.03,z,z+1.25,.2,1.74,color)
            w.box(-.18,w.w+.18,z+1.25,z+1.57,.15,1.96,"b3ab9c")
        for n in range(4):
            round_column(w, c+(n-1.5)*3.01, .63, ground+11.4,h-10,.35,color)
        w.face([(0,ground+11.45,1.94),(w.w,ground+11.45,1.94),(c,ground+15.43,1.94)],color)
        w.box(-.18,w.w+.18,h-2.17,h+.33,.16,1.86,color)
        w.sign("한국외국어대학교",c,h-1.02,1.96,13.1,"246065",metal)
        return True
    if style == "sungshin":
        w.curtain(.45,w.w-.45,h*.42,h-1,.43,6,34,"80a3ad",3)
        for i in range(-10,11):
            x = c+i*2.1
            w.box(x-.061,x+.061,h,h+4.9,-.18,-.07,"757d81",metal)
        for t in (h+.3,h+4.7):
            w.box(c-21,c+21,t,t+.108,-.18,-.07,"767f84",metal)
        w.sign("성신여자대학교",c,h+2.59,.05,37.1,"f1ecdf",lamps)
    if style == "hanyang":
        w.curtain(.33,w.w-.33,ground+6.3,h-.51,.33,s["levels"],9,"66878e",3,True)
        w.box(.17,w.w-.17,h-1.44,h+.38,.21,.96,color)
        w.sign("한양대학교",c,h-.42,1.04,7.43,"33445a",metal)
    if style == "mjc":
        w.box(.14,c,h-3.8,h+.64,.26,.62,"5d6568")
        w.sign("MYONGJI COLLEGE",c*.5,h-1.28,.68,17.6,"dfd8bc",metal)
    if style == "knou":
        w.curtain(.3,w.w-.3,ground,h*.36,.36,2,21,"658390")
        for j in range(8):
            round_column(w, 1+j*(w.w-2)/7,.51,ground-1,h*.36,.31,color)
        w.box(0,w.w,h*.36,h*.36+.58,.13,1.04,color)
        w.box(0,w.w,h-2.1,h,.18,.74,color)
        w.sign("한국방송통신대학교",10,h-1.08,.8,14.7,"eee2d2",lamps)
    if style == "gothic":
        for n in range(9):
            x = (n+.5)*w.w/9
            w.pane(x-3,x+3,h*.67,h+.2,.21,color)
            arched_glass(w, x, h*.69,h-.21,4.7,.28)
        w.face([(c-5.3,h,.38),(c+5.3,h,.38),(c,h+3.74,.38)],color)
    return False


def elevation(w, s):
    """Each entrance is tied to a particular directed edge in the survey."""
    style, h, color = s["style"], s["top"], s["color"]
    c, ground = w.w/2, s["grade"]
    if signature(w, s, color, h, c, ground):
        return
    if style == "hyungnam":
        # Six rounded piers and a saddle-shaped head at the west campus walk.
        w.curtain(.3, w.w-.3, 2.1, h-5.6, .34, 15, 12, "537977")
        for i in range(6):
            round_column(w, c+(i-2.5)*3, .66, 2.5, h-8.1, 1.14, "e6dfcb")
        for x in (1.8, w.w-1.8):
            round_column(w, x, .56, -2.1, h+.25, 1.92, color)
        w.box(2.1, w.w-2.1, h-5.8, h+.25, .24, .82, color)
        w.sign("숭 실 대 학 교", c, h-2.68, .87, 14.9, "2d4654", metal)
        w.curtain(4.1,w.w-4.1,ground-.51,.1,.34,1,11,"506970")
        w.box(4.05,w.w-4.05,.04,2.23,.26,1.27,color)
        w.sign("형남공학관",c,1.08,1.33,7.15,"393934",metal)
        return
    if style in ("myeongjin", "chungang"):
        heritage(w, h, style, color)
        return
    if style == "hwado":
        half = min(10, c-.6)
        w.curtain(c-half, c+half, 0, h*.72, .41, 5, 12, "567582")
        for i in range(5):
            x = c-half+i*half/2
            w.box(x-.3, x+.3, -.2, h*.72, .27, 1.24, color)
        for k in (-1, 1):
            x = c+k*(half+1.9)
            w.box(x-1.85, x+1.85, -.2, h+.08, .2, 1.37, color)
        w.box(c-half, c+half, h*.72, h+.08, .22, 1.4, color)
        w.face([(c-half-3.75,h,1.4), (c+half+3.75,h,1.4), (c,h+2.71,1.4)], color)
        w.pane(c-1.83, c+1.83, h-4.3, h-1.4, 1.46, GLASS, glass)
        for j in range(12):
            a, b = j*math.pi/12, (j+1)*math.pi/12
            w.face([(c, h-1.4, 1.46), (c+1.83*math.cos(a), h-1.4+1.83*math.sin(a), 1.46),
                    (c+1.83*math.cos(b), h-1.4+1.83*math.sin(b), 1.46)], GLASS, glass)
        w.pane(c-.08,c+.08,h-4.3,h+.38,1.53,ALLOY,metal)
        return
    if style in ("sahmyook", "sanghuh", "skku"):
        w.curtain(.6, w.w-.6, s["base"], h-1.5, .32, s["levels"], round(w.w/2.4), "5e8086")
        step = {"sahmyook":4.6, "sanghuh":2.4, "skku":7.1}[style]
        n = max(2, round((w.w-2)/step))
        for j in range(n+1):
            x = 1+j*(w.w-2)/n
            if style == "sanghuh":
                w.box(x-.44, x+.44, 2.85, h-1.12, .33, 1.36, color)
            else:
                round_column(w, x, .6, s["base"], h-1, .56, color)
        w.box(-.3,w.w+.3,h-1.5,h,.09,2.8,color)
        w.box(-.38,w.w+.38,h-.17,h+.15,-.05,3.08,"847b72",metal)
        if style == "sahmyook":
            portico(w,h,color,True,ground)
            w.box(c-12.1,c+12.1,h,h+1.33,-.07,2.67,color)
        if style == "skku":
            w.box(c*.4,c*.4+6.3,.1,h+1.8,.32,1.45,color)
            w.sign("600주년기념관",c*.4+3.15,h-.45,1.54,5.86,"42474e",metal)
            for y in (8,11,14,17,20,23):
                for x in (c*.4+1.7,c*.4+4.6):
                    w.pane(x-.32,x+.32,y,y+.78,1.51,"3b4444",glass)
        return
    if style == "bukak":
        for x in (.13, w.w-2.74):
            w.box(x,x+2.6, s["base"], h+1, .05,.57,"ad826f")
        w.box(-.15,9,h,h+2,-.2,1.03,"c2b3a2")
        w.box(-.52,9.45,h+2,h+2.36,-.4,1.46,"c2b3a2")
        w.sign("북악관",4.45,h+1.1,1.12,4.56,"383837",metal)
        return
    if style in ("pillar", "hanyang"):
        portico(w,h,color,False,ground)
        return
    if style in ("river","gwanggaeto","glass","tower","plaza"):
        middle = c if style != "tower" else .62*w.w
        half = min(10.4,.21*w.w)
        w.box(middle-half-.5,middle+half+.5, s["base"],h+.6,.18,.42,JOINT)
        w.curtain(middle-half,middle+half, s["base"],h-.2,.47,s["levels"],round(half), "456876" if style == "glass" else "547980",2,True)
        if style in ("gwanggaeto","river"):
            w.box(middle-half-.46,middle+half+.46,h-2.93,h+.55,.59,1.31,"e5e0d7")
            w.sign(s["name"].split()[0],middle,h-1.21,1.39,min(half*1.83,10.6),"394651",metal)
        c=middle
    # Entrance framing stays at wall depth at pedestrian height. The projecting
    # canopy is never a new obstacle on top of the stock collision polygon.
    hw = min(4.3,c-.71,w.w-c-.71)
    door = ground+min((h-ground)*.31, 4.1)
    # Flush doors on masonry elevations. Deep curtain screens have a second
    # edge in front of the mullions to avoid overlapping the window plane.
    inset = 1.07 if style in ("river","gwanggaeto","glass","tower","plaza") else .49
    w.curtain(c-hw,c+hw,ground-.86,door,inset,1,6,"476371")
    for x in (c-hw,c+hw):
        w.box(x-.16,x+.16,ground-1,door,.14,inset+.23,color)
    for x in (c-.52,c+.52):
        w.box(x-.048,x+.048,ground+.65,ground+1.77,inset+.11,inset+.21,"b5b6ac",metal)
    w.box(c-hw-.43,c+hw+.43,door,door+.82,.08,1.81,"474c4a",metal)
    w.box(c-hw-.51,c+hw+.51,door+.82,door+.91,.06,1.9,"b1ac9c",metal)
    for x in (c-hw*.74,c+hw*.74):
        w.box(x-.31,x+.31,door-.083,door+.011,1.37,1.65,"f1dcb4",lamps)
    w.sign(s["name"].split()[-1], c, door+.41,1.87,min(4.3, .49*len(s["name"].split()[-1])), "ddd1b5",lamps)


def reveal(w, x, y, r, high, style, main, row, bay):
    """Bake recess shadow and daylight gradients directly on the glass."""
    color = rand.choice(("5b7a89","61828e","54717b"))
    shade = rand.uniform(.85,1.08)
    lit = rand.random() < .094
    upper = y+high
    w.pane(x-r,x+r,y,upper,.185,color,lamps if lit else glass,
           (shade*.66,shade*.66,shade*1.14,shade*1.14))
    if w.w < 6:
        return
    heritage = style in ("myeongjin","chungang","gothic")
    frame = "7b705b" if heritage else "adb3b2"
    w.pane(x-.055,x+.055,y,upper,.226,frame,metal)
    if main or heritage:
        # A deep lintel and a narrow transom cast different bands in daylight.
        w.pane(x-r-.07,x+r+.07,y-.124,y,.243,"ded3bd" if heritage else "c1bfb2")
        w.pane(x-r,x+r,upper-.22,upper,.219,"354651",glass)
        w.pane(x-r,x+r,y+high*.72,y+high*.72+.075,.238,frame,metal)
    elif (bay+2*row)%3 == 0:
        w.pane(x-r,x+r,upper-.29,upper,.219,"374b51",glass)
    if main and heritage:
        w.box(x-r-.13,x-r-.014,y-.09,upper+.12,.07,.315,"b4a692")
        w.box(x+r+.014,x+r+.13,y-.09,upper+.12,.07,.315,"b4a692")


def cornice(w, s, main, bays, step):
    """Joint patterns and shade fins follow the measured edge pitch."""
    if w.w < 8:
        return
    h, color, style = s["top"], s["color"], s["style"]
    if main and style in ("school","mjc","lecture","brick","knou","hanyang","pillar","tower"):
        w.box(-.16,w.w+.16,h-.34,h+.1,-.17,.71,color)
        w.pane(.08,w.w-.08,h-.84,h-.36,.163,"6f7473")
        for i in range(1,bays):
            x = .405+step*i
            if style in ("brick","knou"):
                if i%3 == 0:
                    w.box(x-.24,x+.24,s["base"],h-.31,.16,.43,"894d3f")
            elif style == "school" and s["id"] in ("catholic","kaist","kyonggi","kopo","seoil"):
                w.box(x-.13,x+.13,.58,h-.34,.138,.39,color)
            elif i%2 == 0:
                w.box(x-.155,x+.155,s["base"],h-.2,.14,.51,color)
    if style in ("myeongjin","chungang"):
        for j in range(int((h-s["base"])*1.65)):
            y = s["base"]+j*.6
            w.pane(0,w.w,y,y+.036,.165,"998972")
            for i in range(1, bays+1):
                x = (i-.18-.4*(j%2))*w.w/bays
                w.pane(x-.02,x+.02,y,y+.6,.166,"998972")
        w.box(0,w.w,h-.36,h+.12,-.13,.63,"b9aa90")
    if style == "gwanggaeto" and w.w>14:
        for j in range(1,bays,3):
            x = .405+step*j
            w.box(x-.28,x+.28,s["base"],h+.63,.045,.53,"915e48")
        w.box(.02,w.w-.02,h-.34,h+.38,.08,.85,"c3b397")


def facade(s):
    """Dress the existing measured building in place. Keep its collision, roof,
    shape, ID and HLOD. Only Hongmun Hall is a new solid with a clear opening.
    """
    pts, base, h = s["pts"], s["base"], s["top"]
    style, color = s["style"], s["color"]
    edges = list(zip(pts, pts[1:]+pts[:1]))
    reverse = sum(x*v-z*u for (x,z),(u,v) in edges) > 0
    dy = (h-.7)/s["levels"]
    for i,(a,b) in enumerate(edges):
        if a == b:
            continue
        w = Wall(b,a) if reverse else Wall(a,b)
        length = w.w
        # Separate bevel faces close the corners, even on fragmented GIS curves.
        w.pane(-.055,length+.055,base,h,.125,color,gain=(.82,.82,1.07,1.07))
        w.box(-.086,length+.086,h-.42,h+.12,-.06,.29,color)
        w.pane(-.11,length+.11,base,.52,.148,"938c80",gain=(.71,.71,.97,.97))
        w.box(-.105,.105,base,h,.012,.166,color)
        main = i==s["front"]
        if length<3.3:
            continue
        if main and style in ("myeongjin","hyungnam","skku","sahmyook","sanghuh","hufs"):
            elevation(w,s)
            continue
        if style in ("lecture","bukak","plaza","river"):
            pitch, frac, height = 5.42,.914,.47
        elif style in ("myeongjin","chungang","gothic"):
            pitch, frac, height = 3.48,.58,.68
        elif style in ("brick","gwanggaeto","school"):
            pitch, frac, height = 3.78,.69,.56
        else:
            pitch, frac, height = 4.48,.75,.56
        bays = max(1, round((length-.81)/pitch))
        step = (length-.81)/bays
        cornice(w,s,main,bays,step)
        # Hillside foundations remain visible from the downhill street.
        for k in range(1, int(-base/1.45)):
            y0 = -k*1.45
            w.pane(0,length,y0,y0+.062,.164,"665e54")
        for row in range(s["levels"]):
            y = row*dy + dy*.23
            for bay in range(bays):
                x = .405+step*(bay+.5)
                r = step*frac/2
                reveal(w,x,y,r,height*dy,style,main,row,bay)
            if length>10 and (frac>.9 or row%3==2):
                w.box(.18,length-.18,y+height*dy+.06,y+height*dy+.21,.11,.31,color)
        if main:
            elevation(w,s)
    return []


def main():
    global stone, metal, glass, lamps, rand
    metadata = []
    for site in SITES:
        slug = site["id"]
        bpy.ops.wm.read_factory_settings(use_empty=True)
        rand = random.Random(slug)
        stone = Batch("Cladding", .79, .025)
        metal = Batch("Mullions", .42, .41)
        glass = Batch("LowE", .23, .36)
        lamps = Batch("EveningGlow", .46, .14, True)
        coll = hongik() if slug == "hongik" else facade(site)
        for batch in (stone, metal, glass, lamps):
            batch.emit()
        stem = "campus-city-" + slug
        bpy.ops.export_scene.gltf(
            filepath=str(DEST / (stem + ".glb")), export_format="GLB",
            export_yup=True, export_apply=True, export_normals=True,
            export_attributes=True, export_texcoords=False,
            export_lights=False, export_cameras=False, export_animations=False)
        kx = 111320 * math.cos(math.radians(37.5665))
        metadata.append(dict(
            id=stem, name=site["name"], en=site["en"], gu=site["gu"],
            lat=round(37.5665-site["z"]/110950, 9),
            lon=round(126.978+site["x"]/kx, 9), h=site["h"], r=site["r"],
            glb="models/heroes/"+stem+".glb", ry=site.get("ry", 0),
            coll=coll, demY=site["demY"], approxDims=True, approxFacade=True,
            source=f'{site["ck"]} #{site["bi"]}, OSM {site["source"]} (2026-12-14)'))
    if ARGS:
        Path(ARGS[0]).write_text(json.dumps(metadata, ensure_ascii=False, indent=2)+"\n")


if __name__ == "__main__":
    main()
