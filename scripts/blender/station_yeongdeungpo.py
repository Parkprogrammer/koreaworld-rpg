"""Yeongdeungpo Station, Gyeongin-ro elevation and concourse above the tracks.

From repository root (Blender 4.3, fonts-noto-cjk):
blender -b -t 1 --python-exit-code 1 -P scripts/blender/station_yeongdeungpo.py
node scripts/compress-heroes.mjs public/models/heroes/yeongdeungpo-station.glb

See data/transit/rail-station-houses.json, -13,11 #287 and public/rail/s_-2_1.json.
The railway renderer owns the piers and the existing 26.4 to 30.4 m deck.
OSM and Overture data, ODbL. Reference only:
https://commons.wikimedia.org/wiki/File:서울특별시_영등포역.jpg (2025-03-15)
Upper hangul, English and hanja, brushed window reveals, red glazed lintel,
stair bay, perforated truss surround and the four horizontal window strips.
https://commons.wikimedia.org/wiki/File:영등포역사.JPG (an earlier entrance view)
Two staggered rows of circular spots, rolled lining and raised steel trim.
The canopy and claret transom are an interpretation across the two dates.
https://commons.wikimedia.org/wiki/File:Ydpsta04.jpg (paired strip lights and
ribbed lining only, their location and dimensions here are estimates)
Blue station lettering is set in plain type. Upper heights, returns, east
wing, supports and light positions are estimates. The light panel is original static artwork.
"""
import json
import math
from pathlib import Path
import sys

import bpy

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "scripts/blender"))
from sky_hyperion import Plane, Surface, linear

OUT = ROOT / "public/models/heroes/yeongdeungpo-station.glb"
ORIGIN = -6238, 5562
ANGLE = math.atan2(15.9, 30.6)  # street edge 43 to 44
C, S = math.cos(ANGLE), math.sin(ANGLE)
# Inward v is measured from the plaza. Keep both station approaches clear
# between the three plinths. The closest platform starts beyond v=46 m.
PLINTHS = (
    [(-74,13), (-70,8), (-59,8), (-59,27), (-74,27)],
    [(-34,7), (-22,7), (-21,3), (-18,1), (-11,1), (-11,27), (-34,27)],
    [(10,1), (17,1), (20,4), (21,7), (39,7), (45,12), (45,27), (10,27)],
)
STONE, CAP, JOINT = 0xe6dacc, 0xf6eee1, 0xb9aea0
BRASS, RAIL, INK = 0xc09b69, 0x9aa8ac, 0x24323d
BLUE, GLOW = 0x224589, 0xffe7b0
stone = Surface("Station_tiles", .75, .025)
glass = Surface("Recessed_glass", .23, .32)
metal = Surface("Window_frames", .4, .51)
warm = Surface("Night_Glow_Arcade", .31, .05, (.86,.53,.23))
cool = Surface("Night_Glow_Concourse", .30, .06, (.38,.53,.74))
# The display, circular spots and station names share a cool lamp batch.
# Spend the sixth draw on lower-intensity light behind the glazing.
bounce = Surface("Night_Glow_Bounce", .42, .08, (.14,.094,.052))


def world(u, y, v):
    return C*u+S*v, y, -S*u+C*v


def front(u, v):
    # Viewed from the street, increasing u is to the left.
    return Plane(world, u, v, -1, 0)


def walls(outline):
    for (u0,v0),(u1,v1) in zip(outline, outline[1:]+outline[:1]):
        w = math.hypot(u1-u0, v1-v0)
        yield Plane(world, u1, v1, (u0-u1)/w, (v0-v1)/w), w


def building(outline, bottom, top, color):
    # Boundary ordered clockwise in the u,v floor plan. Fan triangulation is
    # not valid on the stepped railway footprint, use Blender's tessellator.
    from mathutils import Vector, geometry
    for p,w in walls(outline):
        p.panel(stone, 0,w,bottom,top,0,color)
    for tri in geometry.tessellate_polygon([[Vector((x,z)) for x,z in outline]]):
        for y,order,gain in ((top,tri[::-1],.87), (bottom,tri,.57)):
            stone.add([world(outline[i][0],y,outline[i][1]) for i in order], color,gain)


def fin(p, x, y, d, w, h, color):
    # Only three faces of a recessed mullion are exposed between the rails.
    a,b = x-w/2,x+w/2
    p.panel(metal,a,b,y,y+h,d+.117,color)
    for u,c,e in ((a,d-.022,d+.117),(b,d+.117,d-.022)):
        metal.add([p(u,y,c),p(u,y,e),p(u,y+h,e),p(u,y+h,c)],color,.67)


def reflected(p, a, b, y, top, d, low, high):
    p.panel(glass,a,b,y,top,d,low)
    glass.colors[-4:] = [linear(c,k) for c,k in ((low,.71),(low,1),(high,1),(high,.92))]


def curtain(p, x, y, w, h, d, nx, ny, *, lit=False, west=False):
    """Set glass back from the outer frame and split the coloured transoms."""
    pitch, rise = w/nx,h/ny
    p.box(metal,x,y,d-.075,w+.12,h,.12,INK)
    for i in range(nx):
        u = x-w*.5+i*pitch
        for j in range(ny):
            b = y+j*rise
            k = i*17+j*23+round(x+y)
            pane = (0x53717b,0x405e6a,0x67838a,0x506671)[k%4]
            surf = glass
            # Adjacent panes share an interior rather than lighting one by one.
            zone = (i//3+round(x*3)+j*j*11+round(y)*3)%9
            if lit and (zone in (0,1,5) or (ny == 1 and zone == 7)):
                surf = cool if zone == 5 else warm
                if i%3 == 2 and zone != 5:
                    surf = bounce
                pane = 0x72878c if zone == 5 else 0x807f73
            if surf is glass:
                reflected(p,u,u+pitch,b,b+rise,d,pane,0x9bb0be)
            else:
                p.panel(surf,u,u+pitch,b,b+rise,d,pane)
                # Glare at the ceiling, with shaded partitions beyond the glass.
                stop = b+rise*(.14+.086*(k%4))
                reflected(p,u,u+pitch,b,stop,d+.022,INK,0x496069)
                if zone%2:
                    p.panel(bounce,u,u+pitch*.23,stop,b+rise*.73,d+.03,0x4b5d61)
                if zone == 0:
                    p.panel(bounce,u,u+pitch,b+rise*.47,b+rise*.62,d+.04,0x728187)
                if k%3 == 0:
                    p.panel(metal,u+.16,u+pitch*.65,b+.25,stop+.37,d+.057,INK)
            reflected(p,u,u+pitch,b+rise*.72,b+rise,d+.028,0x334b5b,0x71848f)
            if west:
                # Dark inner gaskets behind the broad exterior alloy fins.
                p.panel(metal,u+.077,u+.114,b,b+rise,d+.061,INK)
                p.panel(metal,u,u+pitch,b+rise*.53,b+rise*.55,d+.067,INK)
                if i%3 == 1:
                    p.panel(metal,u+.51*pitch,u+.54*pitch,b,b+rise,d+.063,INK)
                if ny > 1 and (j+i//3)%3 == 0:
                    p.panel(bounce,u+.13,u+pitch-.06,b+.84,b+rise*.52,d+.049,0x6b7679)
                if k%5 in (1,3):
                    p.panel(cool,u+.16,u+pitch-.19,b+rise*.67,b+rise*.7,d+.082,0x9aa9ae)
        fin(p,u,y,d,.093 if i%3==0 else .048,h,RAIL if i%3==0 else INK)
    fin(p,x+w/2,y,d,.093,h,RAIL)
    for j in range(ny):
        b = y+j*rise
        p.box(metal,x,b,d+.057,w,.094,.17,RAIL)
        p.box(metal,x,b+.72*rise,d+.055,w,.047,.092,INK)
    p.box(metal,x,y+h-.12,d+.062,w,.14,.19,RAIL)


def tile(p, w, base, top):
    # Thin joints keep the pale ceramic courses legible at street level.
    count = max(1,round(w/1.1))
    for j in range(1,count):
        u = w*j/count
        p.panel(stone,u-.015,u+.015,base,top,.032,JOINT)
    for j in range(1,math.ceil((top-base)/1.05)):
        y = base+j*1.05
        p.panel(stone,0,w,y-.013,y+.013,.038,JOINT)


def frame(p, left, right, bottom, top, d):
    for u in (left,right):
        p.box(metal,u,bottom,d,.18,top-bottom,.28,RAIL)
    for y in (bottom,top):
        p.box(metal,(left+right)/2,y,d,right-left,.14,.36,RAIL)


def downlight(p, x, y, d, slope):
    """Flush circular spot, with a dark rim against the bright steel."""
    def rim(radius, lift):
        pts = []
        for k in range(10):
            a = 2*math.pi*k/10
            u,v = radius*math.cos(a),radius*math.sin(a)
            pts.append(p(x+u, y+lift+v*slope, d+v))
        return pts

    # Winding points down, towards the traveller.
    metal.add(rim(.225,-.041),INK)
    metal.add(rim(.177,-.056),RAIL)
    cool.add(rim(.135,-.066),CAP)


def marquee(p):
    # Rolled metal soffit and end cheeks below the media bay.
    # The low lip is still above the subway shelter roofs.
    for j in range(8):
        a,b = [.5*math.pi*i/8 for i in (j,j+1)]
        za,zb = 1.45+2.57*math.sin(a),1.45+2.57*math.sin(b)
        ya,yb = 7.08+1.28*(1-math.cos(a)),7.08+1.28*(1-math.cos(b))
        metal.add([p(-12.36,ya,za),p(12.36,ya,za),p(12.36,yb,zb),p(-12.36,yb,zb)],
                  0x9d9f9c, .67+j*.035)
        for x in (-12.36,12.36):
            pts = [p(x,ya,za),p(x,yb,zb),p(x,8.39,zb),p(x,8.39,za)]
            metal.add(pts if x<0 else pts[::-1],RAIL)
        p.box(metal,0,ya-.035,za,24.79,.056,.065,RAIL)
        # Narrow longitudinal seams follow the rolled centre of the lining.
        for i in range(-6,7):
            x = i*1.76
            metal.add([p(x-.034,ya-.024,za),p(x+.034,ya-.024,za),
                       p(x+.034,yb-.024,zb),p(x-.034,yb-.024,zb)],INK,.78)
    p.box(metal,0,7.08,.11,24.78,1.31,2.72,0x7e898e)
    p.box(metal,0,8.36,1.4,25.2,.18,5.55,CAP)
    for i in range(-6,7):
        x = i*1.76
        metal.add([p(x-.034,7.055,-.05),p(x+.034,7.055,-.05),
                   p(x+.034,7.055,1.47),p(x-.034,7.055,1.47)],INK)
        # Slender brackets set back from the cap below the media panel.
        p.box(metal,x,8.54,3.78,.096,.46,.13,RAIL)
        p.panel(metal,x-.04,x+.04,8.51,8.96,3.85,INK)
    for i in range(-3,4):
        downlight(p,i*3.52,7.129,2.19,.149)
    for i in range(-3,3):
        downlight(p,(i+.5)*3.52,7.08,.87,0)
    p.box(cool,0,8.28,4.04,24.83,.08,.075,0xc9ecee)
    p.box(metal,0,8.89,3.79,24.34,.113,.20,RAIL)
    p.box(metal,0,8.54,3.67,24.41,.36,.063,0x647783)

    # Red glazed strip above the marquee in the street elevation. Keep the
    # existing name, railway slab and all ground-level approaches untouched.
    p.box(metal,0,8.52,.65,16.41,1.77,1.12,INK)
    for i in range(14):
        a = (i-7)*1.16
        reflected(p,a,a+1.136,8.58,10.25,1.237,0x662b37,
                  (0x8e4446,0xae5247,0x9b4544)[i%3])
        fin(p,a,8.55,1.25,.058,1.74,RAIL)
        if i%4 in (0,1):
            p.panel(bounce,a+.09,a+.39,8.62,10.07,1.263,0x974038)
    p.box(metal,0,9.35,1.282,16.48,.05,.113,RAIL)
    for x in (-12.23,12.23):
        for u in (x-.067,x+.067):
            metal.add([p(u,5.86,.21),p(u,7.18,3.04),p(u,7.22,2.73),
                       p(u,6.09,.21)][::1 if u < x else -1],RAIL)
        metal.add([p(x-.067,5.86,.21),p(x+.067,5.86,.21),
                   p(x+.067,7.18,3.04),p(x-.067,7.18,3.04)],INK)


def strip_lights(p, x, d, width, piers):
    """One recess per uninterrupted run of four separately lit diffusers."""
    pitch = width/4
    start = None
    for i in range(5):
        left = x - width/2 + i*pitch
        if i == 4 or any(left-.7 < px < left+pitch+.7 and abs(d-pz)<.84 for px,pz in piers):
            if start is not None:
                p.box(metal,(start+left)/2,9.027,d,left-start,.13,.38,INK)
                start = None
            continue
        if start is None:
            start = left
        a,b = left+.06,left+pitch-.06
        cool.add([p(a,9.014,d-.126), p(b,9.014,d-.126),
                  p(b,9.014,d+.126), p(a,9.014,d+.126)],0xd0e2e3)


def undercroft(p, w, v, piers):
    """Carry the arcade ceiling back under the existing deck, clear of the tracks."""
    # The deck soffit is 26.40 m above datum (9.28 m local). Limit the
    # lining, frames and lights to its first 40 cm. The nearest platform
    # starts past v=46. Keep the route open under the beams.
    start, end = 15.36, 40 - v
    length = end - start
    middle = -(start + end) / 2
    bays = round(length / 4.6)
    step = length / bays
    span = w / 3
    p.box(metal,0,9.17,middle,w,.04,length,0x777978)
    # Crosswise aluminium slats stop against the three longitudinal bays.
    for i in range(bays):
        z = -start - (i+.5)*step
        for j in range(10):
            d = z + (j-4.5)*step/10
            for x in (-span,0,span):
                c = 0xc6c5be if j%2 else 0xd1d0cc
                a, b = x-span*.5, x+span*.5
                r = step/20-.016
                metal.add([p(a,9.145,d-r), p(b,9.145,d-r),
                           p(b,9.145,d+r), p(a,9.145,d+r)], c)
        # Two rows of recessed fittings per bay. Omit short sections
        # where the railway renderer places a pier, including its corners.
        for d in (z-.5,z+.5):
            for x in (-span,0,span):
                strip_lights(p,x,d,span-.58,piers)
    for i in range(bays+1):
        z = -start - i*step
        p.box(metal,0,8.979,z,w,.234,.242,0x797e83)
        p.box(metal,0,8.941,z,w,.06,.36,RAIL)
    for i in range(4):
        x = (i-1.5)*(w-.35)/3
        p.box(metal,x,8.922,middle,.331,.295,length+.35,0x697071)
        p.box(metal,x,8.895,middle,.367,.054,length+.35,0xa1a59f)


def concourse(u, v, w, text, columns):
    p = front(u,v)
    piers = [(u-x,v-z) for x,z in columns if abs(x-u) < w/2+1 and v-1 < z < 41]
    p.box(stone,0,5.0,-.8,w,4.29,2.04,STONE)
    p.box(metal,0,5.0,-8,w,.19,14.7,0x626766)
    p.box(metal,0,4.87,-.32,w,.13,1.2,BRASS)
    p.box(warm,0,4.86,.28,w-.3,.076,.062,GLOW)
    # Cream tile lintel, with deep cut lines behind the original blue name.
    for i in range(-9,10):
        a = i*(w/19)
        p.panel(stone,a-.021,a+.021,5.01,7.16,.246,JOINT)
    p.panel(stone,-w/2,w/2,5.96,5.999,.25,JOINT)
    p.letters(metal,text,7.51,5.91,.30,INK)
    p.letters(cool,text,7.51,5.98,.39,BLUE)
    for i in range(-5,6):
        a = i*w/11
        p.panel(bounce,a-.79,a+.79,6.957,7.039,.287,CAP)
    # Long lines of downlights and exposed rafters above the open walk.
    for t in range(7):
        z = -.9-t*2.28
        p.box(metal,0,4.81,z,w,.19,.18,0x4a5358)
        for j in range(4):
            x = w*(j-1.5)/4
            if any(abs(x-px)<1.65 and abs(z-pz)<.82 for px,pz in piers):
                continue
            p.box(warm,x,4.77,z,1.87,.07,.23,GLOW)
    undercroft(p,w,v,piers)


def vestibule(p, x, w, active):
    # Remain on the plinth itself, with no new geometry in the walking gaps.
    l,r = x-w*.416,x+w*.416
    p.panel(metal,l,r,3.14,3.29,.279,INK)
    p.panel(bounce,l,r,3.29,3.42,.257,0x707f82)
    p.panel(glass,l,r,1.23,1.36,.24,0x88979b)
    if active:
        for sign in (-1,1):
            u = x+sign*w*.12
            fin(p,u,.85,.224,.068,1.07,BRASS)
        p.panel(cool,l+.12,r-.12,3.02,3.10,.29,0xa9babd)
    for h in (5.09,7.04):
        p.panel(metal,l,r,h,h+.088,.128,RAIL)
    for m in range(-1,2):
        x0 = x+m*w*.24
        p.panel(metal,x0-.041,x0+.041,5.1,8.74,.157,INK)
    if active:
        p.panel(bounce,l+.14,x,5.19,6.99,.106,0x646e73)
        p.panel(warm,l+.16,x-.02,6.81,6.92,.143,0xa39179)


def arcade():
    for outline in PLINTHS:
        building(outline,-2.35,9.29,0xbdb1a3)
        for p,w in walls(outline):
            p.box(stone,w/2,-2.39,.04,w,2.81,.12,0x70685e)
            if w<5:
                continue
            # Set metal ribs between the window reveals. No invented shops.
            n = math.ceil(w/4.7)
            bay = w/n
            for i in range(n):
                x = bay*(i+.5)
                curtain(p,x,.45,bay-.38,3.76,.14,3,1,lit=True)
                p.box(metal,x,.39,.19,bay-.26,.13,.38,BRASS)
                p.box(warm,x,4.3,.22,bay-.33,.082,.1,GLOW)
                p.box(stone,x-bay/2,-2.36,.095,.32,11.65,.26,STONE)
                reflected(p,x-bay*.42,x+bay*.42,5,8.74,.09,0x344856,0x617488)
                if p.tx < -.68 or abs(p.tz) > .95:
                    vestibule(p,x,bay,(i+round(p.x))%3 != 0)
            p.box(stone,w*.5,4.42,.095,w,.32,.39,CAP)
    tile = json.loads((ROOT / "public/rail/s_-2_1.json").read_text())
    deck = next(row for row in tile["h"]["-7,5"] if row[0][:2] == [-61841,57097])
    assert deck[2] == 264
    cols = deck[4]
    columns = []
    for i in range(0,len(cols),2):
        x,z = cols[i]/10-ORIGIN[0], cols[i+1]/10-ORIGIN[1]
        columns.append((x*C-z*S,x*S+z*C))
    concourse(-46.5,6.68,25.02,"영등포역",columns)
    marquee(front(-46.5,6.68))
    concourse(-.5,.35,21.02,"영등포역",columns)


def poster(p):
    """Framed art with a night train passing the Han at sunset."""
    for y in (13.44,22.8,26.64):
        p.box(metal,0,y,.84,10.42,.25,1.84,INK)
    p.box(metal,0,13,1.86,11.24,14.4,.36,0x827567)
    frame(p,-5.66,5.66,13,27.4,2.03)
    # A fine triangulated screen wraps the luminous centre.
    for j in range(11):
        for i in range(8):
            if 0<i<7 and 0<j<10:
                continue
            x,y = -5.58+i*1.395,13+j*1.3
            p.panel(bounce,x+.05,x+1.33,y+.04,y+1.26,2.051,0xaca08c)
            for x0,x1 in ((x,x+.67),(x+1.34,x+.67)):
                metal.add([p(x0,y,2.07),p(x0+.05,y,2.07),
                           p(x1+.05,y+1.3,2.07),p(x1,y+1.3,2.07)],0xc7b395)
            p.panel(metal,x,x+1.38,y,y+.061,2.09,0xb9afae)
            p.panel(metal,x+.31,x+.352,y,y+1.30,2.072,0xc2b096)
            p.panel(metal,x+1.06,x+1.102,y,y+1.30,2.072,0xc2b096)
    # Connect the perforated frame back to its supports, visible from below.
    for j in range(-4,5):
        x = j*1.37
        p.box(metal,x,12.946,1.17,.084,.108,1.76,RAIL)
        p.box(metal,x,13.07,2.102,.055,14.19,.051,0xb1a48e)
    for side in (-1,1):
        x = side*5.46
        for i in range(7):
            y = 13.1+2.01*i
            metal.add([p(x,y,.24),p(x,y+.13,.24),p(x,y+1.48,1.7),
                       p(x,y+1.34,1.7)][::side],RAIL)
    frame(p,-4.3,4.3,14.42,26,2.24)
    p.panel(glass,-4.24,4.24,14.43,26,2.21,0x162842)
    for i,col in enumerate((0xdb7661,0xcf635b,0x9e4f56,0x783d60,0x5d3657,
                            0x493a67,0x363661,0x2b345c,0x23345a,0x1c355e)):
        y = 17.92+i*.8
        p.panel(glass,-4.24,4.24,y,y+.81,2.23,col)
    for i in range(36):
        a,b = i*math.pi/18,(i+1)*math.pi/18
        warm.add([p(1.34,21.6,2.26)]+[p(1.34+1.93*math.cos(t),21.6+1.93*math.sin(t),2.26)
                                       for t in (a,b)],0xffdc73)
    for i in range(18):
        x = -4.25+i*.472
        h = (7*i%11)*.177+18.44
        p.panel(glass,x,x+.473,17.88,h,2.31,0x202944)
        for j in range(2):
            y = h-.19-j*.33
            p.panel(warm if i%3 else cool,x+.07,x+.25,y,y+.08,2.36,GLOW)
    for i in range(3):
        y = 14.74+.41*i
        p.panel(glass,-4.24,4.24,y,y+.19,2.27,0x264361)
    for i in range(6):
        x,y = 1.19+.1*math.sin(i*3),16.31+i*.225
        w = .42+.17*i
        p.panel(warm,x-w,x+w,y,y+.06,2.35,0xfbaf66)
    p.panel(metal,-4.25,4.25,17.87,18.06,2.37,0x8c9ca6)
    p.panel(cool,-4.25,4.25,18.14,18.78,2.41,0xe6edf5)
    for i in range(16):
        x = -4.12+i*.52
        p.panel(glass,x,x+.35,18.36,18.62,2.46,0x1d3457)
    p.panel(bounce,-4.24,4.24,17.68,17.83,2.32,0xaf7354)
    for i in range(8):
        x = 1.29+.14*math.cos(i*2.3)
        y = 14.58+.29*i
        w = .33+.073*i
        p.panel(bounce,x-w,x+w,y,y+.109,2.315,0x836577)
    p.letters(cool,"서울",1.8,24.71,2.33,CAP)
    p.letters(cool,"SEOUL",1.6,23.98,2.33,CAP)


def envelope():
    houses = json.loads((ROOT / "data/transit/rail-station-houses.json").read_text())["houses"]
    poly = next(b["P"] for b in houses if b["ck"] == "-13,11" and b["bi"] == 287)
    # The retail frontage spans the two returns of the mapped north outline.
    pts = []
    for i in range(33,52):
        x,z = poly[i*2]-ORIGIN[0],poly[i*2+1]-ORIGIN[1]
        pts.append((x*C-z*S,x*S+z*C))
    assert abs(pts[10][1]-.26) < .05 and abs(pts[11][1]-.26) < .05
    pts.append((-75.38,46.53))
    # The rail geometry is in a different streaming group. The new outer
    # fascia extends below and beyond its edges, not through the track space.
    building(pts,13.33,38,STONE)
    for i,(p,w) in enumerate(walls(pts)):
        p.box(stone,w*.5,9.14,.028,w,4.36,.25,STONE)
        p.box(stone,w*.5,37.81,.04,w,.19,.38,CAP)
        p.panel(stone,0,w,36.94,37.05,.053,JOINT)
        tile(p,w,9.21,37.78)
        if i in (17,18,19):
            # The side returns and platform-facing elevations have fewer bays.
            count = max(1,round(w/8.4))
            pitch = w/count
            for j in range(count):
                x = pitch*(j+.5)
                for k in range(4):
                    b = 11.3+k*6.35
                    width = pitch*.62
                    p.panel(glass,x-width*.5,x+width*.5,b,b+1.76,.22,0x4d6874)
                    p.box(metal,x,b-.07,.21,width+.19,.13,.33,RAIL)
                    p.panel(warm if (j*7+k)%5==0 else glass,x-width*.5,x-.08,b,b+1.39,.25,0x709097)
                    p.box(metal,x,b,.25,.12,1.79,.14,INK)
                p.panel(stone,x-.1,x+.1,34.35,37,.16,JOINT)
        elif i in (0,1,2,3,4,6,7,8,9,11,12,13,15,16):
            for j in range(5):
                y = 10.3+j*5.34
                p.panel(stone,0,w,y,y+.088,.17,JOINT)
                if i in (1,3,7,12,15):
                    p.panel(glass,w*.36,w*.64,y+.46,y+3.91,.2,0x52727a)
    return pts


def west_wing(pts):
    # The line of the four cantilevered windows follows the mapped west wall,
    # which is not parallel to the entrance near exit 5.
    (u,v),(u2,v2) = pts[5:7]
    span = math.hypot(u2-u,v2-v)
    p = Plane(world,u2,v2,(u-u2)/span,(v-v2)/span)
    curtain(p,4.16,9.31,8.08,26.8,.64,6,8,west=True)
    frame(p,.07,8.23,9.22,36.11,.74)
    for i in range(4):
        b = 10.77+i*6.27
        for x in (9.43,31.7,40.08):
            p.box(metal,x,b,.22,.54,3.3,.21,INK)
            p.panel(glass,x-.19,x+.19,b+.095,b+3.235,.347,0x587181)
        p.box(metal,26.9,b-.1,.62,31.04,3.5,1.05,0x65777e)
        curtain(p,26.9,b,30.92,3.28,1.22,16,1,lit=i in (0,2),west=True)
        frame(p,11.45,42.35,b-.035,b+3.28,1.32)
        p.box(metal,26.9,b-.18,.71,31.23,.18,1.46,INK)
        p.box(warm,26.9,b-.17,1.46,30.65,.06,.09,GLOW)
    sign_plane = Plane(p,20.3,.0)
    sign_plane.letters(metal,"영 등 포 역",13.2,35.96,.17,INK)
    sign_plane.letters(cool,"영 등 포 역",13.2,36.05,.34,BLUE)
    # Lift both lines clear of the top projecting window seen from the road.
    Plane(sign_plane,-1.99).letters(cool,"Yeongdeungpo Station",9.32,34.19,.51,BLUE)
    Plane(sign_plane,4.87).letters(cool,"永登浦驛",3.39,34.24,.51,BLUE)
    poster(Plane(p,21.72,0))
    # The three small front luminaires are visible on the rounded west return.
    for i in range(3):
        x = 38.74+i*1.13
        p.box(metal,x,9.17,.48,.18,.39,.92,INK)
        p.box(metal,x,9.39,.77,.58,.53,.65,0x3f4851)
        cool.add([p(x+.217*math.cos(a*math.pi/5),9.654+.20*math.sin(a*math.pi/5),1.117)
                  for a in range(10)],CAP)


def east_wing(pts):
    u,v = pts[11]
    p = front(u,v)
    # Repeated recessed vertical slots and two double-height curtain bays.
    for x in (8.62,25.76):
        curtain(p,x,10.37,14.21,21.29,.29,8,7,lit=True)
        frame(p,x-7.21,x+7.21,10.31,31.69,.43)
        for j in (1,3,5,7):
            p.box(metal,x-7.2+j*1.8,10.3,.48,.13,21.49,.24,RAIL)
        for y in (16.4,22.5,28.65):
            p.box(stone,x,y,.49,14.44,.37,.92,CAP)
            p.box(cool,x,y-.087,.96,14.21,.077,.069,0xd1e9f4)
    for x in (1.3,17.21,33.02):
        p.box(stone,x,9.4,.34,.48,24.81,.58,CAP)
    p.box(stone,16.78,32.75,.3,32.72,.53,.82,CAP)
    p.panel(stone,1.33,32.68,33.43,35.56,.092,JOINT)
    for i in range(23):
        x = 1.71+i*1.38
        p.panel(stone,x,x+.22,33.43,35.56,.102,CAP)
    wing = front(*pts[15])
    for i in range(4):
        b = 10.77+i*6.27
        curtain(wing,9.5,b,16.9,3.26,.52,10,1,lit=i==0)
        wing.box(metal,9.5,b-.11,.36,17.05,.18,.94,RAIL)
        wing.box(warm,9.5,b-.13,.86,16.85,.077,.063,GLOW)


def roof():
    for i,x in enumerate((-46,-7,26)):
        p = front(x,32)
        h = (4.0,4.81,3.84)[i]
        p.box(stone,0,37.89,0,22,h,13,0xbaafa1)
        p.box(metal,0,37.89+h,0,22.45,.2,13.35,RAIL)
        for side in (1,-1):
            p.box(metal,0,38.29,6.5*side,19,2.45,.14,INK)
            for j in range(10):
                p.box(metal,0,38.41+j*.23,6.6*side,19,.103,.16,RAIL)
        for j in range(-3,4):
            p.box(stone,j*3.2,37.95,11.8,2.78,1.74,3.41,0xa7adb1)
            p.box(metal,j*3.2,39.68,11.8,2.54,.08,3.11,INK)
            for k in range(4):
                p.box(metal,j*3.2,39.7,10.6+.75*k,2.4,.11,.11,RAIL)


def build(output):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    pts = envelope()
    west_wing(pts)
    east_wing(pts)
    arcade()
    roof()
    budget = {batch.name: batch.emit() for batch in (stone,glass,metal,warm,cool,bounce)}
    print("Yeongdeungpo",budget,sum(budget.values()),"triangles")
    bpy.ops.export_scene.gltf(
        filepath=str(output), export_format="GLB", export_yup=True,
        export_normals=True, export_texcoords=False, export_tangents=False,
        export_materials="EXPORT", export_attributes=True, export_animations=False,
        export_lights=False, export_cameras=False)


if __name__ == "__main__":
    build(Path(sys.argv[sys.argv.index('--')+1]) if '--' in sys.argv else OUT)
