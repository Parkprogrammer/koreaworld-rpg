"""Give the CC0 Quaternius suits a shared, dyeable tailoring atlas.

Run python3 scripts/bake-avatar-suit.py [original-parts-directory] from the
project root. Without an argument, fresh exports are packed in place. Repeat
runs only redraw the atlas. Coordinates refer to the original bind poses.
"""
from collections import defaultdict
import math
from pathlib import Path
import struct
import sys

from PIL import Image, ImageDraw, ImageFilter

from avatar_parts import read, write


DEST = Path('public/avatar-assets')
SOURCES = {'m-suit-top': 1756, 'f-suit-top': 1514, 'm-suit-legs': 1489, 'f-suit-legs': 1378}


def atlas(path):
    # Linear reflectance. Black seams pick up the wearer's dye as well.
    s = 4
    canvas = Image.new('L', (256*s, 256*s), 200)
    pen = ImageDraw.Draw(canvas)

    def points(ps):
        return [(round(x*s), round(y*s)) for x, y in ps]

    def line(value, width, *ps):
        pen.line(points(ps), fill=value, width=round(width*s), joint='curve')

    def poly(value, *ps):
        pen.polygon(points(ps), fill=value)

    def disc(x, y, r, value):
        pen.ellipse(points([(x-r, y-r), (x+r, y+r)]), fill=value)

    def button(x, y, r):
        disc(x+.4, y+.9, r+.6, 89)
        disc(x, y, r+.25, 54)
        disc(x, y-.4, r, 252)
        disc(x+.2, y, .86*r, 101)
        disc(x-.6, y-.6, .5, 249)
        disc(x+.3, y+.2, .6, 24)

    # Broad tension from the collar to the armhole and the fastening.
    for side in [-1, 1]:
        def curve(*ps, center=68):
            return [(center+side*x, y) for x,y in ps]
        poly(154, *curve((63,18),(44,31),(35,77),(52,54),(62,62)))
        poly(235, *curve((8,49),(29,16),(35,43),(24,58),(12,82)))
        poly(134, *curve((2,84),(27,72),(47,56),(37,68)))
        poly(170, *curve((3,100),(44,85),(32,97)))
        poly(233, *curve((13,97),(31,89),(43,90)))
        poly(166, *curve((41,76),(36,104),(45,132),(50,105)))
        poly(166, *curve((4,113),(21,128),(10,144)))
        poly(237, *curve((4,118),(28,143),(35,129),(15,128)))
        poly(156, *curve((17,16),(26,46),(53,68),(40,42),center=196))
        poly(242, *curve((3,24),(46,21),(24,42),(19,71),center=196))
        poly(157, *curve((48,64),(13,87),(33,85),center=196))
        poly(155, *curve((4,106),(21,121),(36,118),(3,99),center=196))
        poly(222, *curve((6,108),(19,134),(42,117),(21,127),center=196))
    poly(124, (175,6),(219,6),(208,26),(179,25))
    poly(163, (161,171),(161,252),(146,249),(135,194))
    poly(152, (178,178),(206,180),(217,194),(188,184))
    canvas = canvas.filter(ImageFilter.GaussianBlur(s*3.15))
    pen = ImageDraw.Draw(canvas)

    # Fitted jacket, notched collar, breast welt, slanted side flaps.
    for side in [-1, 1]:
        for mid in [68,196]:
            dart = curve((30,55),(26,79),(25,95),(30,147),center=mid)
            line(232, 1.5, *((x+side,y) for x,y in dart))
            line(159, 1, *dart)
            line(135, 1.4, *curve((36,14),(41,29),(44,50),(52,57),center=mid))
            line(224, 1, *curve((35,14),(40,29),(43,51),(51,58),center=mid))
        line(149, 1, *curve((20,20),(48,29),center=196))
        line(252, 1, *curve((20,19),(48,28),center=196))
        poly(123, *curve((17,108),(43,102),(43,110),(18,116)))
        poly(183, *curve((16,107),(43,101),(42,108),(17,114)))
        line(116, 1.4, *curve((16,107),(43,101)))
        line(235, 1, *curve((17,108),(43,102)))
        line(217, .8, *curve((18,113),(41,108)))
        # Slightly overlapping folds above the first button.
        turn = curve((25,10),(35,27),(28,29),(36,30),(22,55),(0,82),(0,53),(19,25))
        poly(69, *((x+1.3*side,y+2) for x,y in turn))
        poly(146, *turn)
        poly(241, *curve((25,11),(34,27),(27,28),(16,22)))
        poly(226 if side == 1 else 211, *curve((18,23),(35,31),(22,55),(0,80),(0,55)))
        line(255, 1.3, *curve((35,31),(21,55),(0,80)))
        line(131, .9, *curve((27,28),(18,23)))
        line(80, 2.4, *curve((25,11),(0,54),(0,78)))
        line(249, 1, *curve((27,12),(2,55),(2,75)))
    poly(94,(93,54),(109,50),(109,54),(93,58))
    line(231, 2.3, (94,54),(109,50))
    line(97, 1.8, (71,76),(71,118),(81,158))
    line(239, 1, (70,78),(70,118),(80,157))
    line(135, 1.5, (68,121),(57,158))
    for y in [81,103]:
        line(100, 1.3, (66,y),(74,y))
        button(68,y,2.55)

    # Back collar roll, center seam, kick vent.
    poly(115,(171,3),(221,3),(215,23),(177,23))
    poly(230,(170,2),(222,2),(216,18),(176,18))
    line(245, 1, (177,18),(215,18))
    line(150, 1, (196,23),(196,117))
    line(221, 1, (197,23),(197,117))
    line(97, 1.7, (196,113),(196,157))
    line(243, 1.1, (195,113),(195,156))

    # Shared sleeves rolled around the arm axis. Shoulder to cuff, then
    # repeated buttonholes near the outside seam.
    for i in range(174,252):
        crease = 203 - 28*math.cos((i-170)*math.pi/42)
        line(round(crease), 1, (173,i),(254,i))
    for x,delta in [(196,8),(207,-9),(211,-5)]:
        poly(161,(x,183),(x+delta,211),(x,233),(x+delta*.6,211))
        line(229, 1.3, (x-1,186),(x+delta-1,211),(x,232))
    line(119, 1, (183,225),(250,225))
    line(242, 1, (183,224),(250,224))
    for x in [235,240,245]:
        button(x,221,1.55)
    line(118, 2, (249,170),(249,254))
    line(237, 1, (247,170),(247,254))

    # Compress the sleeve around its circumference. Use the remaining
    # space for poplin and a woven tie in the same mask.
    sleeve = canvas.crop((170*s,168*s,256*s,256*s))
    canvas.paste(sleeve.resize((86*s,44*s), Image.Resampling.LANCZOS), (170*s,212*s))
    pen.rectangle(points([(170,168),(256,212)]),fill=228)
    for side in [-1,1]:
        poly(181, *curve((22,171),(22,207),(1,208),(12,184),center=193))
        poly(114, *curve((1,178),(13,171),(9,187),center=193))
        poly(251, *curve((1,177),(12,171),(8,184),center=193))
    line(135, .85, (193,180),(193,207))
    line(252, 1, (195,180),(195,207))
    for y in [185,193,201]:
        disc(194,y,1.1,134)
        disc(194,y-.5,.75,255)
    pen.rectangle(points([(216,169),(241,211)]),fill=104)
    poly(166,(221,177),(235,178),(236,191),(222,208))
    for v in [186,195,204]:
        line(225,1.6,(217,v+4),(239,v-4))
        line(214,.75,(217,v+7),(239,v-1))
    poly(199,(217,169),(239,169),(233,178),(221,178))
    poly(85,(225,178),(231,178),(229,183))
    # The shirt beneath the vent is shaded by the jacket.
    pen.rectangle(points([(243,169),(256,210)]), fill=74)
    line(114,3,(250,190),(250,207))

    # Trousers, each panel in its own grain direction with a pressed fold.
    for c in [190,233]:
        for j in range(-17,18):
            y = c+j
            br = 151+58*math.cos(j*.097)+31*math.sin((j+1)*.18)
            line(round(br),1,(4,y),(160,y))
        for x,h in [(21,-5),(87,-9),(96,-4),(143,6)]:
            if c>200 and x<24:
                continue
            poly(181,(x,c-9),(x+h,c+3),(x+h*.55,c+1))
            line(215, 1,(x+1,c-8),(x+h+1,c+3))
        line(220, 1.7, (38,c-1),(80,c-1),(151,c-1))
        line(181, 1.2, (38,c+1),(80,c+1),(151,c+1))
        line(124, 1.2,(8,c-17),(8,c+17))
        line(111, 1.2,(157,c-16),(157,c+16))
        line(236, 1,(155,c-16),(155,c+16))
    line(105, 1.5, (10,194),(24,205))
    line(232, 1, (10,192),(24,203))
    line(135, 1.4, (15,226),(15,240))
    line(227, 1, (14,226),(14,240))

    canvas.resize((256,256), Image.Resampling.LANCZOS).convert('RGB').save(path, lossless=True, method=6)


def uv_chart(name, pos, tri, material):
    """Cylindrical sleeve, flat-cut jacket and tapered trouser panels."""
    male = name[0] == 'm'
    cx, cy, cz = (sum(v)/3 for v in zip(*(pos[j] for j in tri)))
    front = cz >= 0
    if material == 'Tie':
        for i in tri:
            x, y, _ = pos[i]
            yield 228+x*.011, 171+(9213-y)*.0054
    elif material == 'White':
        for i in tri:
            x, y, _ = pos[i]
            if abs(cx) > 10000 or cz < 0 and cy > 0:
                yield 174, 196
            elif cy < 0:
                yield 250, 174+max(0,-y-5716)*(.0068 if male else .022)
            else:
                yield 193+max(-18,min(18,x*(.006 if male else .0079))), max(171,min(206,
                    171+((10100-y)*.0058 if male else (7652-y)*.0072)))
    elif name.endswith('-legs'):
        panel = 190 if front else 233
        for i in tri:
            x, y, z = pos[i]
            center = (8520 if male else 6700) - 2500*max(0,y/32767)
            width = (4500 if male else 4150) + 2500*max(0,y/32767)
            yield 5+154*(32767-y)/65534, panel+16*max(-1,min(1,(abs(x)-center)/width))
    elif abs(cx) < (6450 if male else 5160):
        center = 68 if front else 196
        sx = (.009 if male else .01145) * (1 if front else .89)
        for i in tri:
            x, y, z = pos[i]
            # The V of the shirt is at the same atlas point on both fits.
            v = 54 - (y-2600) * ((.00668 if male else .0098) if y > 2600 else (.00796 if male else .00964))
            yield center+max(-55,min(55,x*sx)), max(6,min(159,v))
    else:
        phase = []
        for i in tri:
            x, y, z = pos[i]
            h = (5650 if male else 4270) + max(0,8700-abs(x))*.52
            d = (-590 if male else -900) + max(0,abs(x)-15800)*(.26 if male else .16)
            phase.append(math.atan2(z-d, y-h)/math.tau+.5)
        cross = max(phase)-min(phase) > .5
        for i, t in zip(tri,phase):
            # A small overlap on the underside of the arm.
            if cross and t < .5:
                t += 1
            u = (abs(pos[i][0])-5600)/15720
            yield max(174,178+73*u), 217+min(t,1.14)*32.5


def bake(source, dest):
    glb, b = read(source)
    prims = [p for m in glb['meshes'] for p in m['primitives']]
    cloth, = [p for p in prims if glb['materials'][p['material']]['name'] in ('Suit', 'Black')]
    mat = glb['materials'][cloth['material']]
    if mat.get('extras', {}).get('suiting'):
        return
    access = glb['accessors']
    if access[cloth['attributes']['POSITION']]['count'] != SOURCES[source.stem]:
        raise ValueError(f'Unexpected original tailoring in {source}')
    views = []
    for v in glb['bufferViews']:
        start = v.get('byteOffset',0)
        views.append(bytearray(b[start:start+v['byteLength']]))
    # Precompute the same smooth normals as smoothNormalsG, then share
    # records only where weights, joints, colour and the chart also agree.
    used = set()
    for p in prims:
        attrs = p['attributes']
        material = glb['materials'][p['material']]
        chart = p is cloth or material['name'] in ('White','Tie')
        a = access[attrs['POSITION']]
        view = a['bufferView']
        assert view not in used and all(access[i]['bufferView']==view for i in attrs.values())
        used.add(view)
        v = glb['bufferViews'][view]
        stride = v['byteStride']
        assert stride in (24,28) and a['byteOffset']==4 and access[attrs['NORMAL']]['byteOffset']==12
        assert len(views[view]) == a['count']*stride
        rows = [views[view][q:q+stride] for q in range(0,len(views[view]),stride)]
        pos = [struct.unpack_from('<3h', r, 4) for r in rows]
        ix = access[p['indices']]
        assert ix['componentType'] == 5123 and ix['type']=='SCALAR'
        off = ix.get('byteOffset',0)
        idx = views[ix['bufferView']]
        fmt = '<'+str(ix['count'])+'H'
        indices = struct.unpack_from(fmt, idx, off)
        sums = defaultdict(lambda:[0,0,0])
        for pt, r in zip(pos,rows):
            for k, n in enumerate(struct.unpack_from('<3h',r,12)):
                sums[pt][k] += n
        for pt, r in zip(pos, rows):
            n = sums[pt]
            length = math.hypot(*n) or 1
            struct.pack_into('<3h',r,12,*(round(q*32767/length) for q in n))
        verts, remap = {}, []
        for q in range(0,len(indices),3):
            tri = indices[q:q+3]
            coords = uv_chart(source.stem,pos,tri,material['name']) if chart else [None]*3
            for i, uv in zip(tri, coords):
                key = bytes(rows[i])
                if uv:
                    key += struct.pack('<2H',*(round(a*65535/256) for a in uv))
                remap.append(verts.setdefault(key,len(verts)))
        struct.pack_into(fmt, idx, off, *remap)
        views[view] = b''.join(verts)
        for i in attrs.values():
            access[i]['count'] = len(verts)
        if chart:
            v['byteStride'] += 4
            attrs['TEXCOORD_0'] = len(access)
            access.append(dict(type='VEC2',componentType=5123,count=len(verts),normalized=True,
                               bufferView=view,byteOffset=stride))
            material.setdefault('extras', {})['suiting'] = 1
    write(dest,glb,views)


if __name__ == '__main__':
    parts = DEST/'parts'
    src = Path(sys.argv[1]) if len(sys.argv)>1 else parts
    for stem in SOURCES:
        bake(src/(stem+'.glb'),parts/(stem+'.glb'))
    atlas(DEST/'suiting.webp')
