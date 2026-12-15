"""Samseong, Seoul. A compact near model for the existing coex landmark.

blender -b -t 1 --python-exit-code 1 -P scripts/blender/station_coex.py
Needs gltfpack, Pillow and Noto Sans CJK Bold (SIL OFL 1.1).
Set COEX_FONT to another location of the same TTC. Optional -- output.glb.

References, not redistributed:
- data/gwanghwamun/overture-coex.json, Overture 2026-11-18.0, OSM, ODbL.
  Trade Tower 8fc67162-d754-41d5-9189-af8c60773de3, 228 m, stepped east bay.
- https://en.wikipedia.org/wiki/Trade_Tower (55 floors).
- Wikimedia Commons: World_Trade_Center_Seoul.jpg, Vue_sur_coex_depuis_temple.jpg,
  Teheran-ro_Yeongdong-daero_crossing_7.jpg, COEX_Center.jpg (form and lights).

This is a visual approximation. Preserve the existing 2 collision rectangles
and the far tower axis. The larger real convention site is compressed into
the existing hall, including a curved media corner inspired by the Artium.
The river graphics, sign layouts and room lighting are authored here.
"""
import math
import os
from pathlib import Path
import random
import subprocess
import sys
import tempfile

import bpy
from mathutils import Vector
from PIL import Image, ImageDraw, ImageFont

FONT = os.getenv('COEX_FONT', '/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc')
SIZE = 1024
UV = {}
rng = random.Random(1988)


def media():
    """Original LED panorama, moon, skyline and ripples in a river at dusk."""
    w,h,scale = 768,220,3
    im = Image.new('RGB',(w*scale,h*scale))
    d = ImageDraw.Draw(im)

    def box(x,y,u,v):
        return (x*scale,y*scale,u*scale,v*scale)

    def path(points,colour,width=0):
        xy = [(x*scale,y*scale) for x,y in points]
        if width:
            d.line(xy,fill=colour,width=round(width*scale))
        else:
            d.polygon(xy,fill=colour)

    for j in range(h):
        k = j/h
        d.rectangle(box(0,j,w,j+1),fill=(9+round(49*k),25+round(119*k),84+round(113*k)))
    for _ in range(190):
        x,y = rng.randrange(w),rng.randrange(92)
        r = rng.choice([.42,.78,1,1.4])
        d.ellipse(box(x-r,y-r,x+r,y+r),fill=rng.choice(('#3497ca','#9ad1f2','#ffd899')))
    for r,col in [(59,'#d18773'),(56,'#f29d65'),(54,'#ffbf55'),(44,'#ffdb91'),(40,'#fffac3')]:
        d.ellipse(box(471-r,94-r,471+r,94+r),fill=col)
    for k,color in enumerate(('#436ab1','#285098','#12295c')):
        points = [(x,102+15*k+21*math.sin(x*.019+k)+7*math.cos(x*.042+k)) for x in range(0,w+1,4)]
        path(points+[(w,h),(0,h)],color)
    # A hilltop beacon above the river, and one slim bridge arch.
    path([(76,131),(121,88),(149,86),(183,104),(208,147)],'#14265a')
    path([(136,93),(136,34)],'#162750',2.7)
    path([(136,45),(136,21)],'#f5b288',1.2)
    d.rectangle(box(129,50,143,60),fill='#142748')
    d.rectangle(box(129,53,143,55),fill='#ffcf72')
    d.ellipse(box(134,19,138,23),fill='#ffd7a0')
    x = 0
    while x<w:
        a = rng.randint(6,17)
        y = rng.randint(112,148)-max(0,32-abs(x-320)//3)
        d.rectangle(box(x,y,x+a,189),fill=rng.choice(('#171939','#16224b','#173261')))
        for j in range(y+3,162,5):
            for u in range(x+2,x+a-2,4):
                if rng.random()<.41:
                    d.line(box(u,j,u+1,j),fill=rng.choice(('#86c9f2','#f8cd87','#ff8249')),width=scale)
        x += a
    path([(573,140),(767,140)],'#ffe2a3',1.6)
    path([(k,103+37*((k-677)/76)**2) for k in range(601,754)],'#ffbc73',2.0)
    for x in range(605,754,8):
        path([(x,104+37*((x-677)/76)**2),(x,140)],'#efa472',.6)
    for k,col in enumerate(('#092865','#1bb0de','#113467','#2258a3','#5cd8e4','#122a76')):
        pts = [(x,137+k*9+22*math.sin(x/70+k*.5)+7*math.sin(x/29+k*.3)) for x in range(w+1)]
        path(pts+[(w,h),(0,h)],col)
        path(pts,'#ffe3a6' if k in (0,3) else '#64ece5',1.7)
    for j in range(36):
        x = 471+rng.randint(-57,37)
        v = 158+int(j*1.56)
        path([(x,v),(x+rng.randrange(5,49),v)],rng.choice(('#fedb96','#ff9666')),1.8)
    return im.resize((w,h),Image.Resampling.LANCZOS)


def atlas():
    """One source for base colour and emissive UVs, including window occupancy."""
    im = Image.new('RGB',(SIZE,SIZE),'#293847')
    d = ImageDraw.Draw(im)

    def tile(key,x,y,w,h,margin=3):
        UV[key] = (x+margin,y+margin,w-2*margin,h-2*margin)

    # Eight window bays by eight storeys. Lit offices group neighbouring
    # windows. A separate UV set varies the tenants even along repeated bays.
    tile('glass',0,0,512,512,1)
    tile('offices',512,0,512,512,1)
    for j in range(8):
        lit = False
        for i in range(8):
            if i==0 or rng.random()<.48:
                lit = rng.random()<.47
                tone = rng.choice([(214,193,152),(198,211,231),(246,216,167),(160,182,208)])
            x,y = i*64,j*64
            b = 8*math.sin(i*.52+j*.3)+rng.randrange(-5,5)+7*(7-j)
            d.rectangle((x,y,x+63,y+63),fill='#203046')
            for k in range(41):
                v = int(b+12-18*k/41)
                d.line((x+3,y+3+k,x+61,y+3+k),fill=(69+v,107+v,127+v))
            d.rectangle((x+3,y+46,x+61,y+61),fill=(58+3*j,86+4*j,102+4*j))
            # Faint reflected panes and roller blinds behind the outer glass.
            if (i+3*j)%5==0:
                d.rectangle((x+4,y+5,x+60,y+19),fill=(82+7*(7-j),118+7*(7-j),139+7*(7-j)))
            d.line((x+58,y+4,x+58,y+43),fill=(91+6*j,128+6*j,142+6*j))
            d.line((x+2,y+1,x+2,y+62),fill='#8aa7b7')
            d.line((x+4,y+47,x+61,y+47),fill='#637d93')
            x += 512
            d.rectangle((x,y,x+63,y+63),fill='#070e1b')
            if lit:
                val = rng.uniform(.42,.99)
                for k in range(37):
                    v = val*(1-.64*k/37)
                    d.line((x+5,y+5+k,x+59,y+5+k),fill=tuple(round(c*v) for c in tone))
                d.line((x+10,y+10,x+49,y+10),fill=tone,width=2)
                for _ in range(2):
                    u = x+rng.randint(7,39)
                    d.rectangle((u,y+rng.randint(25,36),u+11,y+42),fill='#1a2532')
    im.paste(media(),(0,512))
    tile('river',0,512,768,220)
    for index,key in enumerate(('lobby','lantern')):
        y = 512+220*index
        tile(key,768,y,256,220)
        d.rectangle((768,y,1023,y+219),fill='#1b303f' if not index else '#181826')
        for j in range(204):
            t = (1-j/204)**2
            rgb = (int(38+113*t),int(29+72*t),int(26+28*t)) if index else (39+int(24*t),65+int(35*t),79+int(45*t))
            d.line((773,y+7+j,1017,y+7+j),fill=rgb)
        # Recessed lobby: foreshortened ceiling runs, rear doors, warm
        # pillars, information screens and a floor reflected in the glass.
        for x in (778,850,925,1010):
            d.polygon([(x,y+13),(x+9,y+13),(927+.68*(x-922),y+84),
                       (920+.68*(x-922),y+84)],fill='#ffdda3' if index else '#abbab6')
        for i in range(5):
            x = 777+i*48
            d.rectangle((x+3,y+80,x+44,y+159),fill='#844c26' if index else '#466070')
            d.rectangle((x+6,y+87,x+41,y+151),fill='#321f1c' if index else '#162b39')
            d.line((x+22,y+88,x+22,y+154),fill='#926340' if index else '#597481',width=3)
            d.line((x+4,y+97,x+44,y+97),fill='#e6ab69' if index else '#869c9d',width=3)
            d.polygon([(x,y+162),(x+3,y+162),(x+(x-900)*.28,y+211)],
                      fill='#906137' if index else '#3e5262')
        for x in (799,962):
            d.rectangle((x,y+68,x+14,y+164),fill='#bb8955' if index else '#65818a')
            d.rectangle((x+15,y+68,x+21,y+164),fill='#473733' if index else '#334e5e')
        d.rectangle((826,y+107,866,y+140),fill='#102339')
        d.rectangle((829,y+110,863,y+136),fill='#5088b6' if index else '#38658a')
        d.line((828,y+123,846,y+129,864,y+119),fill='#ccdddf',width=3)
        d.rectangle((887,y+136,981,y+166),fill='#392f28' if index else '#304454')
        d.rectangle((891,y+136,976,y+139),fill='#ffc985' if index else '#8fa8aa')
        for x in (782,839,898,959,1012):
            d.line((x,y+6,x,y+213),fill='#101e2d',width=5)
            d.line((x+2,y+6,x+2,y+212),fill='#475563',width=2)
        d.rectangle((771,y+60,1021,y+65),fill='#1c2a35')
    # Wayfinding is typeset in plain text, without commercial logos or ads.
    for key,word,x,y,w,h in [
        ('expo','COEX',0,732,256,96),('trade','TRADE TOWER',256,732,512,96),
        ('hall','코엑스   전시장',0,828,384,88),('trade-ko','무역센터',384,828,384,88),
        ('entrance','전시장    /    Exhibition Halls',0,916,506,68),
        ('east','동문   /   East Gate',506,916,262,68)]:
        tile(key,x,y,w,h)
        d.rectangle((x,y,x+w-1,y+h-1),fill='#122639')
        face = ImageFont.truetype(FONT,round(h*.70),index=1)
        if face.getlength(word)>w-26:
            face = ImageFont.truetype(FONT,int(face.size*(w-26)/face.getlength(word)),index=1)
        d.text((x+w*.5,y+h*.45),word,font=face,anchor='mm',fill='#f2f9ff')
    for i,(key,color) in enumerate({
        'silver':'#a5b0b8','bright':'#d6dde0','concrete':'#b9babe','seam':'#566875',
        'bronze':'#aa9270','shadow':'#172634','navy':'#233544','ink':'#0e1825',
        'white':'#ecf7ff','amber':'#fed491','red':'#ff7251','ice':'#73d8ff'
    }.items()):
        x = 64*i
        d.rectangle((x,984,x+63,1023),fill=color)
        UV[key] = (x+32,1004,0,0)
    for key,y,base,light in [('entry',955,'#203746','#96b0b8'),('entryLit',989,'#46332b','#ffcc91')]:
        tile(key,768,y,256,34,1)
        d.rectangle((768,y,1023,y+33),fill=base)
        for x in range(777,1015,24):
            d.rectangle((x,y+5,x+17,y+28),fill='#121e28')
            d.line((x,y+4,x+17,y+4),fill=light,width=2)
    return im


UP = (0,1,0)


class Layer:
    """Build one indexed draw per material, in east/up/south metres."""
    def __init__(self,name,rough,metal,light=0):
        self.name,self.rough,self.metal,self.light = name,rough,metal,light
        self.verts,self.faces,self.base,self.night = [],[],[],[]

    def panel(self,points,outward,key,uv=None,lit=None,uv2=None):
        p = [Vector(q) for q in points]
        uv = uv or [(0,0),(1,0),(1,1),(0,1)][:len(p)]
        uv2 = uv2 or uv
        if (p[1]-p[0]).cross(p[2]-p[0]).dot(Vector(outward))<0:
            p.reverse()
            uv,uv2 = uv[::-1],uv2[::-1]
        i = len(self.verts)
        self.faces.append(tuple(range(i,i+len(p))))
        self.verts.extend((x,-z,y) for x,y,z in p)
        for buf,k,coords in [(self.base,key,uv),(self.night,lit or key,uv2)]:
            ox,oy,w,h = UV[k]
            buf.extend(((ox+u*w)/SIZE,1-(oy+(1-v)*h)/SIZE) for u,v in coords)

    def box(self,x,y,z,w,h,d,key,frame=None):
        # Optionally oriented local box. y is the bottom.
        p = frame or (lambda a,b,c:(a,b,c))
        a,b,c,e = x-w/2,x+w/2,z-d/2,z+d/2
        origin = Vector(p(0,0,0))
        for s in (-1,1):
            X,Y,Z = (a,y,c) if s<0 else (b,y+h,e)
            self.panel([p(a,y,Z),p(b,y,Z),p(b,y+h,Z),p(a,y+h,Z)],Vector(p(0,0,s))-origin,key)
            self.panel([p(X,y,c),p(X,y,e),p(X,y+h,e),p(X,y+h,c)],Vector(p(s,0,0))-origin,key)
            self.panel([p(a,Y,c),p(b,Y,c),p(b,Y,e),p(a,Y,e)],(0,s,0),key)

    def build(self,tex):
        m = bpy.data.meshes.new(self.name)
        m.from_pydata(self.verts,[],self.faces)
        m.update()
        m.uv_layers.new().data.foreach_set('uv',[q for uv in self.base for q in uv])
        if self.night!=self.base:
            m.uv_layers.new(name='Night').data.foreach_set('uv',[q for uv in self.night for q in uv])
        mat = bpy.data.materials.new(self.name)
        mat.use_nodes = mat.use_backface_culling = True
        bsdf = mat.node_tree.nodes['Principled BSDF']
        bsdf.inputs['Roughness'].default_value = self.rough
        bsdf.inputs['Metallic'].default_value = self.metal
        node = mat.node_tree.nodes.new('ShaderNodeTexImage')
        node.image = tex
        mat.node_tree.links.new(node.outputs['Color'],bsdf.inputs['Base Color'])
        if self.light:
            if self.night!=self.base:
                node = mat.node_tree.nodes.new('ShaderNodeTexImage')
                node.image = tex
                coord = mat.node_tree.nodes.new('ShaderNodeUVMap')
                coord.uv_map = 'Night'
                mat.node_tree.links.new(coord.outputs['UV'],node.inputs['Vector'])
            mat.node_tree.links.new(node.outputs['Color'],bsdf.inputs['Emission Color'])
            bsdf.inputs['Emission Strength'].default_value = self.light
        m.materials.append(mat)
        bpy.context.scene.collection.objects.link(bpy.data.objects.new(self.name,m))


mass = Layer('Cladding',.64,.08)
trim = Layer('Brushed metal',.34,.46)
glass = Layer('Curtain wall',.21,.25,1.1)
lamp = Layer('Media and signs',.46,.06,1.6)


def frame(x,z,angle=0):
    c,s = math.cos(angle),math.sin(angle)
    return lambda u,y,v=0: (x+c*u+s*v,y,z-s*u+c*v)


def direction(p):
    return Vector(p(0,0,1))-Vector(p(0,0,0))


def sign(p,x,y,z,w,h,k):
    lamp.panel([p(x-w/2,y,z),p(x+w/2,y,z),p(x+w/2,y+h,z),p(x-w/2,y+h,z)],direction(p),k)


def curtain(p,left,right,lo,hi,floors,upper=None,z=0,bay=2.0):
    """Map the mullion grid across straight walls and inclined setback faces."""
    bays = max(1,round((right-left)/bay))
    upper = upper if upper is not None else right

    def point(i,j):
        f = j/floors
        return p(left+(right+(upper-right)*f-left)*i/bays,lo+(hi-lo)*f,z)

    for i in range(0,bays,4):
        for j in range(0,floors,4):
            w,h = min(4,bays-i),min(4,floors-j)
            u,v = rng.randrange(9-w),rng.randrange(9-h)
            grid = [(0,0),(w/8,0),(w/8,h/8),(0,h/8)]
            shift = min(8-h,round((lo+(hi-lo)*j/floors)/50))
            uv = [(x+(i%8)/8,y+shift/8) for x,y in grid]
            offset = [(u/8+x,v/8+y) for x,y in grid]
            if rng.randrange(2):
                offset = [(1-x,y) for x,y in offset]
            glass.panel([point(i,j),point(i+w,j),point(i+w,j+h),point(i,j+h)],direction(p),
                        'glass',uv,'offices',offset)


def podium(cx,cz,w,d,top):
    # Vertical faces stay against the existing AABB at street level. A 6 m
    # skirt also covers the difference between the initial and live DEM.
    mass.box(cx,-6,cz,w-.36,top+6,d-.36,'navy')
    for s in (-1,1):
        for p,length in [(frame(cx,cz+s*d/2,0 if s==1 else math.pi),w),
                         (frame(cx+s*w/2,cz,s*math.pi/2),d)]:
            n = round(length/6)
            for i in range(n):
                a,b = length*(i/n-.5),length*((i+1)/n-.5)
                uv = [(1,0),(0,0),(0,1),(1,1)] if (i%3==0) else None
                glass.panel([p(a,-1.6),p(b,-1.6),p(b,top),p(a,top)],direction(p),'lobby',uv,'lantern')
                trim.box(a+.11,-2,.01,.22,top+2,.24,'seam',p)
                trim.box((a+b)/2,top-.36,0,b-a,.35,.27,'silver',p)
            trim.box(0,top-.64,.09,length,.13,.22,'ink',p)
            lamp.box(0,top-.53,.23,length-.18,.08,.09,'amber',p)


def entrance(p,width,base,label,gate):
    """Sliding door bays, projecting soffit, recessed downlights and a wayfinding band."""
    n = round(width/3.8)
    for side in (-1,1):
        x = side*(width/2+.21)
        trim.box(x,base-.85,.28,.50,5.15,.64,'silver',p)
        trim.box(x,base-.85,.62,.41,4.54,.16,'bronze',p)
        lamp.box(x,base+.27,.72,.13,3.24,.07,'amber',p)
    for i in range(n):
        x = width*((i+.5)/n-.5)
        w = width/n
        glass.panel([p(x-w/2,base-.44,.12),p(x+w/2,base-.44,.12),
                     p(x+w/2,base+3.15,.12),p(x-w/2,base+3.15,.12)],
                    direction(p),'entry',lit='entryLit')
        trim.box(x-w/2+.07,base-.68,.21,.19,4.75,.39,'silver',p)
        trim.box(x,base-.68,.16,.09,4.39,.22,'silver',p)
        trim.box(x,base+3.14,.18,w,.13,.28,'bright',p)
        for s in (-1,1):
            trim.box(x+s*.16,base+.84,.32,.065,.82,.12,'bright',p)
            trim.box(x+s*w*.331,base-.6,.20,.10,3.74,.13,'silver',p)
            trim.box(x+s*w*.235,base+1.27,.23,w*.46,.115,.045,'bronze',p)
            lamp.box(x+s*w*.24,base+1.5,.23,.32,.07,.04,'white',p)
            lamp.box(x+s*w*.23,base+3.68,1.68,.46,.08,.21,'amber',p)
    trim.box(0,base+3.77,1.37,width+1.55,.45,3.38,'silver',p)
    for i in range(n+1):
        trim.box((i/n-.5)*width,base+4.18,1.5,.12,.18,2.87,'bright',p)
    trim.box(0,base+3.73,1.41,width+1.12,.08,3.08,'bronze',p)
    lamp.box(0,base+3.9,3.09,width+1.47,.13,.085,'white',p)
    w = 9.8 if label=='trade' else 5.7
    trim.box(0,base+4.21,1.62,w+.16,1.72,.29,'navy',p)
    sign(p,0,base+4.23,1.81,w,1.70,label)
    sign(p,0,base+3.22,.47,min(5.7,width-.25),.54,gate)


def tower():
    cx,cz,angle = 72,84,.32
    p = frame(cx,cz,angle)
    podium(cx,cz,44,44,8)
    entrance(frame(94,84,math.pi/2),16,-.53,'trade','trade-ko')
    entrance(frame(72,106),15,1.69,'trade','trade-ko')
    trim.box(0,7.77,0,46,.35,39,'seam',p)
    # A continuous west spine and a paired east return. Four single-floor
    # bevels join five progressively shorter plates. 54 floors over the lobby.
    west,half = -21.4,18.8
    levels = [(10,23),(1,17.5),(11,17.5),(1,12),(11,12),
              (1,6.5),(11,6.5),(1,1),(7,1)]
    floor,edge = 0,23
    for floors,end in levels:
        y0,y1 = 8+floor*4,8+(floor+floors)*4
        floor += floors
        for s in [-1,1]:
            front = lambda u,y,v: p(u,y,s*(half+v))
            curtain(front,west,edge,y0,y1,floors,end,bay=1.85)
            # Continuous aluminium outline follows the glass through each bevel.
            out = direction(front)
            trim.panel([front(edge-.42,y0,.07),front(edge,y0,.07),
                        front(end,y1,.07),front(end-.42,y1,.07)],out,'bright')
            # The two east legs have a dark central slit between their bright
            # edge strips, as seen from Yeongdong-daero.
            def side(x,h,z):
                return p(x,h,s*z)

            normal = Vector(p(1,0,0))-Vector(p(0,0,0))
            for a,b,style in [(7.2,8.1,'bright'),(8.1,17.9,'silver'),(17.9,18.8,'bright')]:
                trim.panel([side(edge,y0,a),side(edge,y0,b),side(end,y1,b),side(end,y1,a)],normal,style)
            trim.panel([side(edge,y0,7.2),side(edge-2.0,y0,7.2),
                        side(end-2.0,y1,7.2),side(end,y1,7.2)],-out,'shadow')
            if floors==1:
                # Narrow light reveals pick out the offset edge, not whole
                # storeys of glowing cladding.
                lamp.panel([side(edge+.06,y0,7.45),side(edge+.06,y0,18.7),
                            side(edge+.06,y0+.12,18.7),side(edge+.06,y0+.12,7.45)],normal,'silver')
            # Horizontal metal joints are also legible when seen from below.
            for i in range(floors):
                u = edge+(end-edge)*i/floors
                trim.box(u+.034,y0+i*4,s*13,.10,.11,11.15,'seam',p)
        side = lambda u,y,v: p(edge-1.93+(end-edge)*(y-y0)/(y1-y0)+v,y,-u)
        curtain(side,-7.2,7.2,y0,y1,floors,bay=1.85)
        if floors>1:
            mass.box((west+edge-2.1)/2,y0,0,edge-west-2.1,y1-y0,2*half-.28,'navy',p)
            for s in (-1,1):
                for j in range(1,round((edge-west)/3.75)):
                    x = west+j*3.75
                    trim.box(x,y0,s*(half+.03),.105,y1-y0,.17,'seam',p)
                if y0>9:
                    trim.box((west+edge)/2,y0,s*(half+.09),edge-west,.28,.19,'ink',p)
        edge = end
    assert floor==54
    back = lambda u,y,v: p(west-v,y,u)
    curtain(back,-7.3,7.3,8,224,54)
    for s in (-1,1):
        trim.box(west,8,s*13.05,.55,216,11.55,'silver',p)
        trim.box(west+.08,8,s*18.83,.65,216,.28,'bright',p)
    # Lettered east crown, roof grilles and the aviation light.
    east = lambda u,y,v: p(edge+v,y,-u)
    trim.box(edge+.08,211,0,.46,13,37.68,'navy',p)
    sign(east,0,214.3,.36,29.5,5.75,'trade')
    trim.box(-10.2,223.8,0,23,.42,38,'bright',p)
    for z in (-11,11):
        mass.box(-10.2,224,z,14,1.25,8,'seam',p)
    trim.box(-10.2,224.2,0,.46,3.4,.46,'silver',p)
    lamp.box(-10.2,227.6,0,.5,.4,.5,'red',p)


def rounded_screen():
    # Walk a single UV interval from south to east. The corner has no split
    # in the artwork. A dark recess and two metal returns give the edge depth.
    r = 11.6
    points = [(-13,14.6)] + [(14.9+r*math.sin(i*math.pi/32),3+r*math.cos(i*math.pi/32))
                               for i in range(17)] + [(26.5,-14)]
    lengths = [math.dist(a,b) for a,b in zip(points,points[1:])]
    total,dist = sum(lengths),0
    for (x,z),(X,Z),length in zip(points,points[1:],lengths):
        normal = Vector((z-Z,0,X-x)).normalized()
        u,v = dist/total,(dist+length)/total
        def panel(mat,lo,hi,key):
            mat.panel([(x,lo,z),(X,lo,Z),(X,hi,Z),(x,hi,z)],normal,key,
                      [(u,0),(v,0),(v,1),(u,1)])
        panel(trim,6.52,7.05,'ink')
        panel(lamp,7.05,20.53,'river')
        panel(trim,20.53,21.23,'ink')
        for h in (6.52,21.23):
            a,b = Vector((x,h,z)),Vector((X,h,Z))
            trim.panel([a,b,b-.62*normal,a-.62*normal],UP if h>9 else (0,-1,0),'ink')
        dist += length
    trim.box(-13.25,6.53,14.33,.5,14.70,.66,'ink')
    trim.box(26.2,6.53,-14.22,.72,14.70,.46,'ink')


def barrel_roof():
    # A long low silver arch, parallel skylights and an exposed dark soffit.
    # The double curve is sampled once in the asset, never at runtime.
    def point(i,z,h=0):
        t = 2*i/32-1
        return (-18+49*t,22.55+5.15*(1-t*t)+h,z)

    for i in range(32):
        def strip(z0,z1,h=0):
            return [point(i,z0,h),point(i+1,z0,h),point(i+1,z1,h),point(i,z1,h)]
        trim.panel(strip(-59,17),UP,'bright' if i not in (2,29) else 'seam')
        mass.panel(strip(-59,17,-.59),(0,-1,0),'seam')
        for z in (-59,17):
            inward = 1 if z<0 else -1
            # Close the vault with recessed spandrels and follow the curve
            # with thin edge lighting visible to pedestrians below.
            x0,y0,_ = point(i,z)
            x1,y1,_ = point(i+1,z)
            wall = z+inward*5.2
            if i>=2 and i<30:
                mass.panel([(x0,21.72,wall),(x1,21.72,wall),
                            (x1,y1-.54,wall),(x0,y0-.54,wall)],(0,0,z),'navy')
            strip_z = z+inward*.72
            lamp.panel(strip(strip_z,strip_z+inward*.125,-.66),(0,-1,0),'white')
            if i%2:
                trim.box(x0,y0-.84,z+inward*2.57,.16,.25,3.57,'silver')
            trim.panel([point(i,z,-.59),point(i+1,z,-.59),point(i+1,z),point(i,z)],
                       (0,0,z),'silver')
        for z in (-48,-35,-22,-9,4):
            trim.panel(strip(z,z+.14,.06),UP,'seam')
    for s in (-1,1):
        i = 0 if s==-1 else 32
        trim.panel([point(i,-59,-.59),point(i,17,-.59),point(i,17),point(i,-59)],(s,0,0),'silver')
        for j in range(15):
            z = -56+4.8*j
            for edge in (41.4,43.2):
                x = -18+edge*s
                y = 22.55+5.15*(1-(edge/49)**2)
                trim.box(x,y+.06,z,1.61,.21,4.48,'navy')


def convention():
    podium(-18,-20,88,68,6.55)
    # Upper mass leaves room for the media wall wrapping the southeast corner.
    mass.box(-24.16,6.55,-20,75.33,15.29,67.46,'navy')
    mass.box(19.58,6.55,-26.4,12.22,15.29,55.12,'navy')
    south = frame(-18,14)
    north = frame(-18,-54,math.pi)
    east = frame(26,-20,math.pi/2)
    west = frame(-62,-20,-math.pi/2)
    curtain(south,-43.9,4.9,6.53,21.95,4)
    curtain(north,-44,44,6.53,21.95,4)
    curtain(east,-5.95,34,6.53,21.95,4)
    curtain(west,-34,34,6.53,21.95,4)
    for side,x,w in [(south,-19.53,48.8),(east,14.18,39.64),(west,0,68.12)]:
        for h in (9.1,13.3,17.5,21.75):
            trim.box(x,h,.09,w,.29,.52,'silver',side)
        for j in range(1,round(w/3.4)):
            trim.box(x-w/2+j*3.4,6.51,.02,.13,15.13,.39,'seam',side)
    # North entrance as seen from Bongeunsa, beneath the vault.
    for s in (-1,1):
        mass.box(s*33.5,-4,.19,8,26.48,1.04,'concrete',north)
        for i in range(13):
            trim.box(s*33.5,1.4+i*1.67,.74,8.04,.084,.14,'seam',north)
    for i in range(17):
        trim.box((i-8)*3.4,6.51,.11,.17,15.19,.45,'silver',north)
    for j in range(18):
        x = (j-8.5)*3.24
        z = .74+3.4*(1-(x/29.4)**2)
        trim.box(x,7.0,z/2,3.24,.57,z,'silver',north)
        lamp.box(x,7.12,z,3.24,.065,.09,'white',north)
    entrance(north,21,.8,'expo','entrance')
    entrance(frame(3,14),17,.16,'expo','entrance')
    entrance(frame(26,-31,math.pi/2),15,-.23,'expo','east')
    entrance(frame(-37,14),16,.05,'expo','entrance')
    sign(south,-20,14.19,.5,15.8,2.73,'hall')
    rounded_screen()
    barrel_roof()


def export(out):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    with tempfile.TemporaryDirectory() as tmp:
        tex = Path(tmp)/'facades.png'
        atlas().save(tex)
        image = bpy.data.images.load(str(tex))
        convention()
        tower()
        for group in (mass,trim,glass,lamp):
            group.build(image)
        raw = Path(tmp)/'coex.glb'
        bpy.ops.export_scene.gltf(filepath=str(raw),export_format='GLB',export_yup=True,
                                  export_animations=False,export_cameras=False,export_lights=False)
        subprocess.run(['node_modules/.bin/gltfpack','-i',raw,'-o',out,
                        '-km','-vp','16','-vt','14','-vn','8'],check=True)


if __name__=='__main__':
    export(sys.argv[sys.argv.index('--')+1] if '--' in sys.argv else 'public/models/heroes/coex.glb')
