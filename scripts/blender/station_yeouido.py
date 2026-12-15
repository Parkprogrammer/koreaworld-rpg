"""IFC Seoul and Parc1. See station_yeouido.md for input sources and rebuild."""
import math
import random
import sys
from pathlib import Path

import bpy
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from station_yeouido_plan import C, S, HEIGHTS, IFC, PARC, ROOF, rect

ROOT = Path(__file__).resolve().parents[2]
DEST = Path(sys.argv[sys.argv.index("--") + 1]) if "--" in sys.argv else ROOT / "public/models/heroes"
FONT = "/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc"
TRIM = "c1cdd0"
JOINT = "213a50"
CHARCOAL = "475462"
RED = "c72438"
DARK_RED = "801b30"
IVORY = "e6e6de"


# The same single-material batching approach as campus_city.py. Rotate about
# the landmark's original anchor, then convert game Y-up to Blender Z-up.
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
        self.v.extend((x*C+z*S, x*S-z*C, y) for x, y, z in pts)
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
            bsdf.inputs["Emission Color"].default_value = (*self.lit, 1)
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
        (batch or metal).face([self.p(*v) for v in pts], color, gain)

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

    def stroke(self, a, b, width, z, color, batch=None):
        """Flat brace fitted to the facade plane."""
        u, v = a
        x, y = b
        s = width / (2*math.dist(a, b))
        dx, dy = (y-v)*s, (u-x)*s
        self.face([(u+dx, v+dy, z), (x+dx, y+dy, z), (x-dx, y-dy, z), (u-dx, v-dy, z)], color, batch)


def beam(a, b, radius, color, batch=None):
    """Open-ended box section for canopies, crane arms and helipad legs."""
    p, q = Vector(a), Vector(b)
    d = (q-p).normalized()
    u = d.cross(Vector((0, 1, 0) if abs(d.y) < .97 else (0, 0, 1))).normalized()*radius
    v = d.cross(u)
    for start, end in [(u, v), (v, -u), (-u, -v), (-v, u)]:
        l, r = start-end, start+end
        (batch or metal).face([p+l, p+r, q+r, q+l], color)


def edges(pts):
    return [Wall(p, pts[(i+1) % len(pts)]) for i, p in enumerate(pts)]


def roof(pts, y, tone="828d99"):
    metal.face([(x, y, z) for x, z in pts], tone)


def lattice(w, y0, y1, step, color, depth=.17, width=.095):
    n = max(1, round(w.w/step))
    for i in range(1, n):
        x = w.w*i/n
        w.pane(x-width/2, x+width/2, y0, y1, depth, color)


def windows(w, y0, y1, rows, tone, kind="office"):
    """Reflective spandrels, vision glass, occupied clusters and mullions.

    Day/night cues share exactly the same geometry. The existing time-of-day
    hook modulates three emissive materials, there are no live window objects.
    """
    hotel = kind == "hotel"
    dy = (y1-y0)/rows
    n = max(1, round(w.w/(3.6 if hotel else 1.62)))
    dx = w.w/n
    gain = rand.uniform(.91, 1.02)
    for i in range(rows):
        y = y0+dy*i
        mech = not hotel and (i in (rows//3, 2*rows//3) or i == rows-1)
        grad = gain*(.73+.34*min(1, i/rows*1.65))*rand.uniform(.958, 1.05)
        w.pane(0, w.w, y, y+dy, 0, tone, glass, (.58 if mech else grad))
        w.pane(0, w.w, y, y+dy*.18, .047, tone, glass, grad*.76)
        w.pane(0, w.w, y, y+.115, .11, JOINT)
        if mech:
            w.pane(0, w.w, y+dy*.52, y+dy*.52+.09, .079, TRIM)
            continue
        # One quad per lit room or shared bank of desks instead of one per pane.
        probability = rand.uniform(.1, .44) if hotel else rand.choice((.04, .16, .26, .38))
        j = 0
        while j < n:
            k = min(n, j+(1 if hotel else rand.randint(1, 4)))
            occupied = rand.random() < probability
            if occupied or rand.random() < .24:
                batch = (amber if hotel or rand.random() < .34 else cool) if occupied else glass
                w.pane(j*dx+.065, k*dx-.065, y+dy*.24, y+dy*.92, .082, tone, batch,
                       rand.uniform(.79, 1.2)*grad)
            j = k
    for j in range(n+1):
        x = j*dx
        thick = hotel or j % 4 == 0
        f = .12 if hotel else (.076 if thick else .041)
        w.pane(max(0, x-f), min(w.w, x+f), y0, y1, .145, TRIM if thick else CHARCOAL)


def lobby(w, head, ground, tone="537487", deep=False):
    w.pane(0, w.w, ground-5.8, head, 0, tone, glass, (.63, .65, .92, 1.12))
    width = .11 if deep else .077
    lattice(w, ground-4.6, head, 1.73, TRIM, .115, width)
    for y in (ground+.7, ground+3.5, head-1.1):
        if y < head:
            w.pane(0, w.w, y, y+.094, .14, CHARCOAL)
    if deep:
        n = max(1, round(w.w/6.5))
        for i in range(n):
            x = (i+.5)*w.w/n
            w.box(x-.14, x+.14, ground-4.3, head, -.045, .34, TRIM)
    w.box(.02, w.w-.02, head-.4, head, -.08, .35, CHARCOAL)


def door(w, x, y, name, width=12, overhang=3.7):
    """Revolving door, sidelights, suspended canopy and its illuminated soffit."""
    s = width/2
    w.pane(x-s, x+s, y-3.6, y+4.35, .41, "213344", glass)
    for k in (-1, 1):
        m = x+k*(s+1.65)/2
        w.pane(m-(s-2)/2, m+(s-2)/2, y-2.4, y+3.45, .49, "658080", amber, .78)
        for edge in (1.65, s):
            p = x+k*edge
            w.box(p-.073, p+.073, y-3.5, y+4.33, .32, .72, TRIM)
        beam(w.p(x+k*(s-.32), y+6.7, .08), w.p(x+k*(s-.32), y+4.61, overhang-.15), .058, TRIM)
        w.pane(m-(s-2)/2, m+(s-2)/2, y-2.3, y+3.12, .55, "607981", glass)
        w.pane(m-(s-2)/2, m+(s-2)/2, y+1.31, y+1.39, .62, "c3d5d6")
        for j in (-1, 0, 1):
            v = m+j*(s-2)/3
            w.pane(v-.045, v+.045, y-2.2, y+3.25, .63, TRIM)
        for j in (-1, 1):
            v = m+j*.14
            w.box(v-.03, v+.03, y+.74, y+1.74, .63, .73, "dfc89b")
    for i in range(10):
        a, b = i*math.pi/10, (i+1)*math.pi/10
        l = x-1.62*math.cos(a), .52+1.62*math.sin(a)
        r = x-1.62*math.cos(b), .52+1.62*math.sin(b)
        for lo, hi, tone in ((y-2.45, y+3.02, "688793"), (y+3.02, y+3.5, TRIM)):
            w.face([(l[0], lo, l[1]), (r[0], lo, r[1]), (r[0], hi, r[1]), (l[0], hi, l[1])],
                   tone, glass if lo < y else metal, .72 if i in (4, 5) else 1)
        if i % 2 == 0:
            w.pane(l[0]-.038, l[0]+.038, y-2.5, y+3, l[1]+.08, TRIM)
    w.box(x-s-.85, x+s+.85, y+4.08, y+4.93, .12, overhang, CHARCOAL)
    w.box(x-s-.85, x+s+.85, y+4.93, y+5.06, .12, overhang+.04, TRIM)
    w.pane(x-s-.7, x+s+.7, y+4.1, y+4.18, overhang+.05, IVORY, amber)
    for k in (-1, 1):
        m = x+k*s*.73
        w.face([(m-.09, y+4.05, .71), (m+.09, y+4.05, .71),
                (m+.09, y+4.05, overhang-.3), (m-.09, y+4.05, overhang-.3)], IVORY, amber)
    w.sign(name, x, y+4.56, overhang+.072, min(.67*len(name), width*.75), IVORY, cool)


def helipad(x, z, h, a, b):
    n = 40
    def ring(t):
        return [(x+math.cos(-i*math.tau/n)*a*t, z+math.sin(-i*math.tau/n)*b*t) for i in range(n)]
    outer = ring(1)
    inner = ring(.78)
    roof(outer, h, "637e7e")
    for i, w in enumerate(edges(outer)):
        w.pane(0, w.w, h-1.25, h, 0, TRIM)
        w.pane(0, w.w, h-.77, h-.58, .04, CHARCOAL)
        u, v = inner[i]
        r, s = inner[i-1]
        beam((u, h-.94, v), ((r+u+2*x)/4, h-7, (s+v+2*z)/4), .18, TRIM)
        if i % 5 == 0:
            w.pane(0, .39, h-.5, h-.12, .08, RED, redlight)
    metal.face([(u, h-1.24, v) for u, v in outer[::-1]], "60717b")
    for w in edges(inner):
        w.face([(0, h+.04, 0), (w.w, h+.04, 0), (w.w, h+.04, -.35), (0, h+.04, -.35)], IVORY)
    for l, r, lo, hi in [(-3.8, -2.8, -5, 5), (2.8, 3.8, -5, 5), (-2.8, 2.8, -.6, .6)]:
        roof(rect(x+l, x+r, z+lo, z+hi), h+.05, IVORY)

class Fold(Wall):
    """Glass plane with moving corners. Keep the floor seams horizontal."""
    def __init__(self, bottom, top, start, end):
        super().__init__(*bottom)
        self.base, self.rim, self.top = start, end, top
        self.tw = math.dist(*top)

    def scale(self, y):
        return self.w/(self.w+(self.tw-self.w)*(y-self.base)/(self.rim-self.base))

    def pane(self, x0, x1, y0, y1, z, color, batch=None, gain=1):
        # On a widening bevel, do not let a 10 cm mullion become a metre wide.
        if x1-x0 < .35 and self.tw > self.w:
            x, f = (x1+x0)/2, (x1-x0)/2
            a, b = f*self.scale(y0), f*self.scale(y1)
            self.face([(x-a, y0, z), (x+a, y0, z), (x+b, y1, z), (x-b, y1, z)], color, batch, gain)
        else:
            super().pane(x0, x1, y0, y1, z, color, batch, gain)

    def stroke(self, a, b, width, z, color, batch=None):
        super().stroke(a, b, width*min(1, self.scale((a[1]+b[1])/2)), z, color, batch)

    def p(self, x, y, z):
        a, b = self.top
        t = max(0, min(1, (y-self.base)/(self.rim-self.base)))
        u, v = x/self.w, t*x/self.w
        lo = super().p(x, y, z)
        return (lo[0]*(1-t)+a[0]*(t-v)+b[0]*v-z*self.v*t,
                y, lo[2]*(1-t)+a[1]*(t-v)+b[1]*v+z*self.u*t)


def ifc_tower(key, rows, podium, top, rake, cut, door_wall, ground):
    base, h = HEIGHTS[key]
    ring = IFC[key]
    ceiling = ROOF[key] - (8 if key == "THREE" else 0)
    start, rim = base+podium, ceiling-max(rake)-.85
    walls = edges(ring)
    for i, w in enumerate(walls):
        lobby(w, start, base, "627984", True)
        if i == door_wall:
            door(w, w.w*.5, ground, key + " IFC")
        k = (i+1) % len(ring)
        w = Fold((ring[i], ring[k]), (top[i], top[k]), start, rim)
        shade = ("91b3ce", "9ab9cd", "86a8c3", "819cb3", "7294b3", "87afc9")[i]
        windows(w, start, rim, rows, shade)
        if i == cut:
            # A faceted reflector flares above the dark band halfway up.
            # Diagonal ribs and fine cross ties are baked into the skin.
            xx, yy = w.w, rim-.12
            low = start+(rim-start)*.46
            w.face([(0, yy, .25), (.43*xx, low, .25), (.57*xx, low, .25), (xx, yy, .25)],
                   "95afc4", glass, (1.02, .78, .84, 1.17))
            for j in range(6):
                w.stroke((xx*(.43+.14*j/5), low), (xx*j/5, yy), .24, .31, "c8d0d2")
            for j in range(1, 13):
                t = j/13
                l = .43*xx*(1-t)
                y = low+(yy-low)*t
                w.pane(l, xx-l, y, y+.14, .34, "485f72")
            for j in range(1, 8):
                a, b = j/8, (j+1)/8
                w.stroke((.43*xx*(1-a), low+(yy-low)*a), (xx*(1-.43*(1-b)), low+(yy-low)*b),
                         .15, .37, "d0d9dc")
        for x in (0, w.w):
            w.pane(x-.11, x+.11, start, rim, .23, TRIM)
        # The crown plane, with the actual saw-cut top edge of the facade.
        p = Wall(top[i], top[k])
        t0, t1 = ceiling-rake[i], ceiling-rake[k]
        p.face([(0, rim, 0), (p.w, rim, 0), (p.w, t1, 0), (0, t0, 0)], shade, glass, .84)
        for j in range(1, int(p.w/1.65)):
            x = j*1.65
            p.pane(x-.045, x+.045, rim, t0+(t1-t0)*x/p.w, .145, TRIM)
        p.stroke((0, t0-.3), (p.w, t1-.3), .62, .16, TRIM)
        p.stroke((0, t0-.22), (p.w, t1-.22), .135, .2, "cddbe5", cool)
    # Recess a flat plant deck inside the rim. Show its inner parapet above.
    roof(top, rim, "687685")
    for i, w in enumerate(edges(top)):
        w.face([(0, rim, -.08), (0, ceiling-rake[i], -.08),
                (w.w, ceiling-rake[(i+1) % len(top)], -.08), (w.w, rim, -.08)], "8997a3")
    x, z = {"ONE": (79, -11), "TWO": (-60, -16), "THREE": (0, 51)}[key]
    frame = Wall()
    frame.box(x-7.5, x+7.5, rim, rim+2.5, z-11, z+11, "53606a")
    for j in range(6):
        p = z-10+j*3.5
        frame.box(x-6, x+6, rim+2.5, rim+3, p, p+2.3, TRIM)
    if key == "THREE":
        frame.box(-12, 12, rim, ceiling+2.1, 43, 59, "475568")
        helipad(x, z, ROOF[key], 21, 13.5)


def conrad():
    # The dark hotel slab sits over a broad low podium. Its east edge wraps
    # the preserved c_-10_9 #49 hotel footprint, with a recessed service roof.
    head = 39
    for i, w in enumerate(edges(IFC["CONRAD"])):
        lobby(w, 11.5, 3, "536465", True)
        w.pane(0, w.w, 11.5, head, 0, "b2afb0", metal, (.87, .89, 1.1, 1.05))
        for y in (16.5, 25.8, 32.4):
            w.pane(0, w.w, y, y+2.9, .075, "334653", glass)
            lattice(w, y, y+2.9, 1.65, CHARCOAL)
        for y in (11.6, 16, 19.8, 25.5, 29.2, 36.1, 38):
            w.pane(0, w.w, y, y+.14, .11, CHARCOAL)
        if i == 0:
            door(w, w.w*.38, 3.8, "CONRAD", 15)
    roof(IFC["CONRAD"], head)
    slab = rect(80.1, 104.9, 34, 98.8)
    for i, w in enumerate(edges(slab)):
        windows(w, head, ROOF["CONRAD"]-5, 35, "536579", "hotel")
        w.pane(0, w.w, ROOF["CONRAD"]-5, ROOF["CONRAD"], 0, CHARCOAL)
        if i % 2 == 1:
            w.sign("CONRAD", w.w*.5, ROOF["CONRAD"]-2.6, .15, 13, IVORY, amber)
        for j in (1.3, w.w-1.3):
            w.box(j-.22, j+.22, head, ROOF["CONRAD"], -.12, .33, CHARCOAL)
    roof(slab, ROOF["CONRAD"], "677382")
    frame = Wall()
    for z in (42, 54, 66, 78):
        frame.box(54, 78, head, head+.85, z, z+10, "849ead", glass)
        for j in range(8):
            frame.box(54+j*3, 54.18+j*3, head+.85, head+1, z, z+10, TRIM)


def pavilion(key, slopes, main, level):
    """Slanted glass lantern over the underground mall entrance."""
    top, ring = ROOF[key], IFC[key]
    for i, w in enumerate(edges(ring)):
        y0 = HEIGHTS[key][0]-5
        a, b = top-slopes[i], top-slopes[(i+1) % len(ring)]
        w.face([(0, y0, 0), (w.w, y0, 0), (w.w, b, 0), (0, a, 0)],
               "567e86", glass, (.54, .58, 1.16, 1.06))
        n = round(w.w/1.82)
        for j in range(n):
            x = j*w.w/n
            y = a+(b-a)*j/n
            w.pane(x, x+.135, y0, y, .14, CHARCOAL)
            if j % 4 == 2:
                w.pane(x+.18, x+w.w/n-.06, y-4, y-3.2, .08, "89a8ad", amber)
        for off in (.27, 2.7, 5.2):
            w.stroke((0, a-off), (w.w, b-off), .18, .19, CHARCOAL)
        if i == main:
            door(w, .5*w.w, level, "IFC MALL", min(14, w.w*.75))
            w.sign("IFC MALL", .5*w.w, min(a,b)-2.1, .29, min(13, w.w*.69), IVORY, cool)
    # Fan skylights. South has a re-entrant corner: use a point inside both wings.
    x, z = (12, -16) if key == "NORTH" else (-62.4, 61)
    cap = (x, top-.22, z)
    for i, (u, v) in enumerate(ring):
        a, b = ring[i-1]
        p, q = (a, top-slopes[i-1], b), (u, top-slopes[i], v)
        glass.face([p, q, cap], "76a0b3", .96 if i % 2 else .83)
        beam(p, q, .19, TRIM)
        beam(p, cap, .145, TRIM)


def flared(key, i, fraction):
    """Shift a bevel parallel to its base so every adjoining face stays planar."""
    ring = IFC[key].copy()
    a, b, c, d = (Vector(ring[j % len(ring)]) for j in range(i-1, i+3))
    q = c.lerp(d, fraction)
    t = (q-b).cross(c-b) / (a-b).cross(c-b)
    ring[i], ring[i+1] = tuple(b.lerp(a, t)), tuple(q)
    return ring


def ifc():
    ifc_tower("ONE", 32, 11, flared("ONE", 4, .91), [0, 9, 11, 12, 5, 0], 4, 0, 2.4)
    ifc_tower("TWO", 29, 10, IFC["TWO"], [8, 0, 4, 10, 12, 11], 0, 4, 2.7)
    ifc_tower("THREE", 55, 12, flared("THREE", 1, .31), [6, 5, 3, 0, 2, 4], -1, 2, 3.4)
    conrad()
    pavilion("NORTH", [2, 0, 2, 5], 0, 1.2)
    pavilion("SOUTH", [6, 2, 1, 0, 4, 5, 6, 6], 1, 6.2)

def mega_corner(w, x, base, top, inward, rows):
    """Stove-enamelled steel wings flank a glazed vertical services slot."""
    # Deep reveals, external corner lights and exposed return bracing.
    x0, x1 = sorted((x+inward*.22, x+inward*4.2))
    w.pane(x0, x1, base-2.2, top, .23, "495f76", glass)
    # Orient the section on the left or right end of the same building edge.
    def span(l, r):
        return (l, r) if inward > 0 else (w.w-r, w.w-l)
    for l, r in ((.18, 1.13), (3.19, 4.36)):
        a, b = span(l, r)
        w.box(a, b, base-3, top, -.15, 1.02, DARK_RED)
        w.box(a-.18, b+.18, base-3, top+.27, .87, 1.19, RED)
        m = (a+b)/2
        w.pane(m-.50, m+.50, base+3, top+.16, 1.24, "ed4451", redlight)
    a, b = span(1.14, 3.19)
    for j in range(2, rows, 2):
        y = base+((top-base)/rows)*j
        w.pane(a, b, y, y+.3, .42, TRIM)
        if j % 4 == 0:
            w.stroke((a, y), (b, y+(top-base)/rows), .19, .51, TRIM)
    for t in (.32, .65, .87, .997):
        y = base+(top-base)*t
        w.box(a-.09, b+.09, y-1.74, y, .11, 1.2, RED)
        w.pane(a, b, y-1.65, y-1.27, 1.25, DARK_RED)
        w.pane(a, b, y-.28, y-.08, 1.26, "ed4451", redlight)


def parc_tower(key, floors):
    ring = PARC[key]
    base, _ = HEIGHTS[key]
    head, crown = base+10.6, ROOF[key]-10
    x, z = (-29.4 if key == "PARC1" else 40.9), -164.9
    # Wide plate faces the park, the stepped silver service zone faces the mall.
    # Adjacent towers follow the same structural logic and different storey counts.
    for i, w in enumerate(edges(ring)):
        service = i in (2, 3, 4)
        h = crown-(34 if service else 0)
        lobby(w, head, base, "557180", True)
        if i == 7:
            door(w, w.w*.5, -5.2 if key == "PARC1" else -4.8, "PARC1" if key == "PARC1" else "NH Tower")
        if (i, key) in ((0, "PARC1"), (6, "NH")):
            door(w, w.w*.52, base, "TOWER 1" if i == 0 else "TOWER 2")
        if i != 3:
            windows(w, head, h, floors-(7 if service else 0), "879eb8" if not service else "a1b9cc")
        if i in (1, 5):
            mega_corner(w, w.w if i == 5 else 0, base, crown+1.9, -1 if i == 5 else 1, floors)
        if i in (0, 6, 7):
            for j in (0, 1):
                mega_corner(w, j*w.w, base, crown+1.9, 1-2*j, floors)
            for t in (.32, .65, .87):
                y = base+(crown-base)*t
                w.pane(4.38, w.w-4.38, y-1.73, y-.18, .22, "425872", glass)
                w.pane(4.38, w.w-4.38, y-1.78, y-1.61, .27, TRIM)
            w.box(4.3, w.w-4.3, h-.52, h+.13, -.16, .43, TRIM)
        if i == 3:
            w.pane(0, w.w, head, crown-34, 0, "9eacb8")
            for dx, elevation, span in [(6.4, crown-34, 12.7), (16.8, crown-6, 8.1),
                                         (23.6, crown-17, 5.3), (30.3, crown-32, 8.1)]:
                l, r = dx-span/2, dx+span/2
                depth = 1.24 if dx < 14 or dx > 26 else 2.35
                w.box(l, r, head, elevation, -6.3, depth, "b4bfcb")
                for j in range(1, 6):
                    v = l+(r-l)*j/6
                    w.pane(v-.067, v+.067, head, elevation, depth+.056, IVORY)
                w.pane(dx-1.3, dx+1.3, head, elevation, depth+.09, "4d6883", glass)
                w.pane(dx-.05, dx+.05, head, elevation, depth+.14, TRIM)
                n = round((elevation-head)/4.45)
                for row in range(n):
                    y = head+row*(elevation-head)/n
                    w.pane(l, r, y, y+.21, depth+.2, "627589")
                    if row % 7 == 2:
                        w.pane(dx-.87, dx+.87, y+.64, y+3.4, depth+.24, "7295a9", cool)
    # Cap both the service volume and the elevated main plate. A glazed return
    # closes the notch behind the lower block, so the roof reads correctly above.
    roof(ring[2:6], crown-34, "98a5b3")
    plate = [ring[0], ring[1], ring[2], ring[5], ring[6], ring[7]]
    w = Wall(ring[2], ring[5])
    windows(w, crown-35, crown, 8, "8098ac")
    for i in (1, 2):
        w = Wall(ring[2], ring[5])
        w.box(1+(i-1)*28, 3+(i-1)*28, crown-35, crown+1.9, -1.5, 1, RED)
    roof(plate, crown)
    Wall().box(x-12, x+12, crown, crown+4.8, z-12, z+12, "788896")
    helipad(x, z, ROOF[key], 19.5, 19.5)


def outriggers(w, x, cap):
    """Cantilever truss, stay cable and paired curtain rods of the department store."""
    def p(z, y):
        return w.p(x, cap+y, z)
    beam(p(-9, -3), p(3.8, 4.9), .29, RED)
    beam(p(-1.9, -2), p(3.8, 4.9), .18, RED)
    for t in (.23, .46, .69):
        beam(p(3.8-5.7*t, 4.9-6.9*t), p(3.8-12.8*t, 4.9-7.9*t), .175, DARK_RED)
    beam(p(3.8, 4.9), p(2.98, .21), .046, CHARCOAL)
    for dx in (-.47, .47):
        beam(w.p(x+dx, cap, 2.68), w.p(x+dx, 5.6, 2.68), .059, RED)
        beam(w.p(x+dx, cap, 2.68), p(3.8, 4.9), .062, RED)
    w.box(x-1.4, x+1.4, 5.1, cap-1, -.18, 1.57, "aabfc4")
    w.pane(x-.96, x+.96, 6, cap-1.6, 1.64, "637e82", glass)
    for j in range(11):
        y = cap-2.5-j*3
        w.pane(x-1.35, x+1.35, y, y+.17, 1.72, IVORY)
    w.box(x-.69, x+.69, 5.34, 5.67, .28, 2.88, RED)


def hyundai():
    ring, h = PARC["HYUNDAI"], ROOF["HYUNDAI"]
    for i, w in enumerate(edges(ring)):
        lobby(w, 6.1, -1.5, "89a2a6", True)
        if i >= 3:
            w.pane(0, w.w, 6.1, h, 0, "aebbbd")
            for j in range(20):
                y = 7.2+j*1.94
                w.pane(0, w.w, y, y+.14, .12, TRIM)
            continue
        sections = 6 if i in (0, 2) else 4
        w.pane(0, w.w, 6.1, h, 0, "768d93", glass, (.92, .88, 1.08, 1.19))
        for j in range(sections):
            lo, hi = j*w.w/sections, (j+1)*w.w/sections
            # Tall pale fritted glass screens, white horizontal ceramic fins.
            w.pane(lo+.16, hi-.16, 6.2, 26.2, .1, "cad7d9", metal, (.91, .96, 1.16, 1.12))
            for k in range(12):
                y = 6.45+k*1.71
                w.box(lo+.22, hi-.22, y, y+.23, .1, .59, IVORY)
                w.pane(lo+.22, hi-.22, y-.22, y-.06, .17, "9dacae")
            for k in range(5):
                y = 27.2+k*1.44
                w.pane(lo, hi, y, y+.14, .22, TRIM)
            for k in range(1, 9):
                x = lo+(hi-lo)*k/9
                w.pane(x-.09, x+.09, 26.2, 36, .35, IVORY)
                if k % 3 == 1:
                    w.pane(x+.15, x+(hi-lo)/9-.14, 28.95, 29.46, .17, "94aeaf", amber)
            # Overhanging screened mechanical floor with a deep shadow underside.
            w.box(lo+.06, hi-.06, 35.8, 44.1, -.32, 1.45, IVORY)
            for k in range(11):
                y = 37.4+k*.48
                w.pane(lo+.4, hi-.4, y, y+.245, 1.5, "697982")
            for k in range(3):
                x = lo+(hi-lo)*(k+.48)/3
                w.box(x-.21, x+.21, 35.64, 44.2, 1.24, 1.81, IVORY)
            if i != 1 and j > 0:
                outriggers(w, lo, h-1.2)
        w.box(.13, w.w-.13, h-.49, h, -.12, .53, TRIM)
        w.box(.19, w.w-.19, 34.8, 35.18, .01, 1.28, TRIM)
        w.pane(.44, w.w-.44, 34.95, 35.08, 1.31, IVORY, amber)
        if i != 1:
            w.sign("THE HYUNDAI", w.w*3.5/6, 39.85, 1.94, 22.8, "2f383e", cool)
            for pos, level in ((.26, -2.33), (.75, -1.48)):
                door(w, w.w*pos, level, "THE HYUNDAI SEOUL", 16, 5.6)
        else:
            door(w, w.w*.78, -1.84, "THE HYUNDAI SEOUL", 15, 4.3)
    roof(ring, h, "c7cbcb")
    # Roof lanterns and a vaulted longitudinal atrium above the indoor garden.
    frame = Wall()
    for z in (-90, -53, -16, 21):
        for x in (-33, 30):
            frame.box(x, x+12, h, h+.76, z, z+14, "8796a1")
            for k in range(6):
                frame.box(x+.5, x+11.5, h+.76, h+1.12, z+.4+k*2.3, z+1.9+k*2.3, TRIM)
    for j in range(12):
        a, b = j/12*math.pi, (j+1)/12*math.pi
        x0, x1 = 5-19*math.cos(a), 5-19*math.cos(b)
        y0, y1 = h+5.2*math.sin(a), h+5.2*math.sin(b)
        glass.face([(x0, y0, -93), (x0, y0, 23), (x1, y1, 23), (x1, y1, -93)], "8aa9b5")
        beam((x0, y0, -93), (x0, y0, 23), .12, IVORY)
        for k in range(15):
            z = -93+k*116/14
            beam((x0, y0, z), (x1, y1, z), .11, IVORY)
        for z, reverse in ((-93, True), (23, False)):
            end = [(5, h, z), (x1, y1, z), (x0, y0, z)]
            glass.face(end[::-1] if reverse else end, "7d8f9c")


def fairmont():
    ring = PARC["FAIRMONT"]
    h = ROOF["FAIRMONT"]
    for i, w in enumerate(edges(ring)):
        lobby(w, 7.6, -1.8)
        if i == 3:
            door(w, w.w*.45, -1.25, "FAIRMONT", 14, 5.1)
        w.pane(0, w.w, 7.6, 19.2, 0, "8a9fa8", glass)
        lattice(w, 7.6, 19.2, 1.4, IVORY)
        for y in (8.1, 13.8, 18.65):
            w.pane(0, w.w, y, y+.35, .21, TRIM)
    roof(ring, 19.2)
    slab = [(-32, 66.8), (-32, 80.8), (-4.4, 80.8)] + ring[5:10] + [(24.4, 74.8), (24.4, 62.6),
            (12.7, 62.6), (9.3, 60.3), (4.3, 59.5), (-1.8, 60.9), (-6, 65.5)]
    for i, w in enumerate(edges(slab)):
        windows(w, 19.2, h-5, 19, "79909e", "hotel")
        w.pane(0, w.w, h-5, h, 0, "506275")
        if i == 1:
            w.sign("Fairmont", w.w*.5, h-2.5, .23, 14, IVORY, amber)
        if i in (0, 1, 7, 8, 13, 14):
            for side in (.12, .9):
                x = w.w*side
                w.box(x-.47, x+.47, 12, h+.2, -.02, .55, RED)
                w.pane(x-.071, x+.071, 19.3, h, .62, RED, redlight)
    roof(slab, h)


def main():
    global metal, glass, cool, amber, redlight, rand
    for ident in ("ifc-parc1", "parc1"):
        bpy.ops.wm.read_factory_settings(use_empty=True)
        rand = random.Random(ident)
        metal = Batch("AnodisedAluminium", .44, .28)
        glass = Batch("InsulatedGlass", .225, .37)
        cool = Batch("OfficeGlow", .255, .27, (.32, .356, .395))
        amber = Batch("LobbyGlow", .27, .24, (.445, .31, .185))
        redlight = Batch("BeaconGlow", .365, .17, (.49, .017, .028))
        if ident == "ifc-parc1":
            ifc()
        else:
            parc_tower("PARC1", 69)
            parc_tower("NH", 53)
            hyundai()
            fairmont()
        for batch in (metal, glass, cool, amber, redlight):
            batch.emit()
        bpy.ops.export_scene.gltf(
            filepath=str(DEST / (ident+".glb")), export_format="GLB",
            export_yup=True, export_apply=True, export_normals=True,
            export_attributes=True, export_texcoords=False,
            export_lights=False, export_cameras=False, export_animations=False)


if __name__ == "__main__":
    main()
