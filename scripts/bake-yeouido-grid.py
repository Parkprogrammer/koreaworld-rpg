# Python 3.10+, Shapely 2.1+. Run with the export from yeouido-grid-input.mjs.
# OSM contributors, ODbL 1.0. Save these api.openstreetmap.org/api/0.6/
# map.json?bbox= extracts and relation/7550666/full.json in the input directory.
from pathlib import Path
import sys,json,math,collections,random
import shapely as s
from shapely.geometry import Point,LineString,Polygon,box
root=Path(sys.argv[1])
out=Path(sys.argv[2])
def load(name):return json.loads((root/(name+'.json')).read_bytes())
def xy(n):return ((n['lon']-126.978)*88237.380641,(37.5665-n['lat'])*110950)
nodes={};ways={}
bounds={'northwest':[126.907,37.526,126.932,37.538],'southwest':[126.907,37.513,126.929,37.5265],
        'southeast':[126.928,37.513,126.948,37.529],'northeast':[126.931,37.5288,126.944,37.534]}
for name in ['boundary',*bounds]:
    for a in load(name)['elements']:
        if 'lon' in a:nodes[a['id']]=a
        if 'nodes' in a:ways[a['id']]=a
def line(w):return LineString([xy(nodes[i]) for i in w['nodes']])
park=Polygon(s.line_merge(s.MultiLineString([line(ways[i]) for i in [1339883015,522082053,1339883003]])).coords,[line(ways[522082054]).coords])
zone=park.buffer(70)
s.prepare(zone)
raw=load('gridraw')
def chunks(geom):
    a,b,c,d=geom.bounds
    for x in range(math.floor(a/50),math.floor(c/50)+1):
        for z in range(math.floor(b/50),math.floor(d/50)+1):
            yield x,z
cells={}
for x,z in chunks(zone):
    q=box(x*50,z*50,x*50+50,z*50+50)
    if zone.intersects(q):
        heights=[raw['terrain'][str(x*5+i)][z*5+j-320] for j in range(6) for i in range(6)]
        cells[x,z]=[x,z,heights,[],[],[],round(q.intersection(park).area,2)]
def parts(g,kind):
    if g.is_empty:return
    if g.geom_type==kind:yield g
    elif hasattr(g,'geoms'):
        for h in g.geoms:yield from parts(h,kind)
def local(x,z,p):return [round((p[0]-50*x)*100),round((p[1]-50*z)*100)]
# Avoid painting turf or pavement over the dedicated water plaza mesh.
source=Path(__file__).resolve().parents[1]/'public/hanriver/yeouido-data.js'
plaza=json.loads(source.read_text(encoding='utf8').split('export default ')[1].strip().rstrip(';'))
pool=s.union_all([Polygon([(pt[0],pt[2]) for pt in ring]).buffer(0) for ring in plaza['floors']]).buffer(.05)
def add(g,kind,key):
    if kind and pool.intersects(g):g=g.difference(pool)
    if g.is_empty:return
    for x,z in chunks(g):
        if (x,z) not in cells:continue
        q=s.clip_by_rect(g,50*x,50*z,50*x+50,50*z+50)
        for p in parts(q,'Polygon'):
            if p.area<.015:continue
            rings=[[k for a in list(r.coords)[:-1] for k in local(x,z,a)] for r in [p.exterior,*p.interiors]]
            cells[x,z][3].append([kind,key,*rings])
def marker(p,kind,angle=0):
    x,z=math.floor(p.x/50),math.floor(p.y/50)
    if (x,z) in cells:cells[x,z][4].append([kind,*local(x,z,p.coords[0]),round(angle,3)])
def pos(p):return list(zip(p[::2],p[1::2]))
obstacles=[];rows=[];forest=[];cross=[];walk=[];drive=[];roadways=[]
for c,width,p in raw['roads']:
    l=LineString(pos(p))
    if not zone.intersects(l):continue
    obstacles.append(l.buffer(width/2+.85,quad_segs=2))
    if c<6:drive.append(l.buffer(width/2,quad_segs=2))
for p in raw['buildings']:
    if len(p)>=6:obstacles.append(Polygon(pos(p)).buffer(1.2))
for k,w in sorted(ways.items()):
    t=w.get('tags',{})
    if not t:continue
    l=line(w)
    if not zone.intersects(l):continue
    h=t.get('highway');n=t.get('natural')
    if n=='tree_row':rows.append(l.intersection(zone));continue
    if t.get('name')=='여의동로' and h=='secondary' and k in [219690909,474507377]:roadways.append(l)
    if l.is_closed:
        kind=None
        if t.get('landuse')=='grass' or n=='grassland':kind=1
        if t.get('landuse')=='forest' or n in ('wood','scrub'):kind=2
        if t.get('amenity')=='parking' and k!=487940847:kind=3
        if t.get('leisure')=='pitch':kind=4
        if t.get('area')=='yes' and h in ('footway','pedestrian','path'):kind=5
        if kind:
            poly=Polygon(l).buffer(0).intersection(zone)
            if kind==2:forest.append(poly)
            if kind>=3:obstacles.append(poly)
            add(poly,kind,k)
            continue
    if h not in ['footway','pedestrian','cycleway','steps','path'] or t.get('bridge') or t.get('tunnel') or t.get('indoor') or t.get('layer','0')!='0':continue
    if k in (402253987,402253988):continue
    if t.get('footway')=='crossing':
        cross.append((l,k));continue
    width={'footway':2.6,'pedestrian':4.5,'cycleway':3.3,'steps':3.2,'path':1.8}[h]
    try:width=min(12,max(1,float(t.get('width',width))))
    except ValueError:pass
    l=l.intersection(zone)
    poly=l.buffer(width/2,quad_segs=3)
    obstacles.append(poly.buffer(.8));walk.append(poly)
    add(poly,6 if h=='cycleway' else 7 if h=='steps' else 5,k)
    if h=='steps':
        for stair in parts(l,'LineString'):
            for i in range(int(stair.length/.42)):
                a=stair.interpolate(i*.42);b=stair.interpolate(i*.42+.07)
                add(LineString([a,b]).buffer(width*.48,cap_style=2),10,k)
    if h=='cycleway':add(l.buffer(.048,quad_segs=1),8,k)
# Crossing stripes follow the walking direction. Exclude areas outside paved routes.
paved=s.union_all(drive+walk)
for l,k in cross:
    # Continue the walking surface through median refuges between carriageways.
    add(l.buffer(1.9 if l.length<10 else 3.4,cap_style=2).difference(paved),5,k)
    for j in range(math.floor(l.length)):
        a=l.interpolate(j+.25);b=l.interpolate(j+.77)
        add(LineString([a,b]).buffer(2 if l.length<10 else 3.5,cap_style=2).intersection(paved),9,k)
# The roadside promenade continues between the two park-side subway exits.
doors=[]
for i in range(4):
    p=Point(xy(nodes[3403232528+i]))
    marker(p,[13,12,11,14][i],.799)
    doors.append(p.buffer(5.8))
    add(p.buffer(5.5,quad_segs=4),5,3403232528+i)
for i in [0,1]:
    p=doors[i].centroid
    path=min(walk,key=lambda l:p.distance(l))
    from shapely.ops import nearest_points
    add(LineString(nearest_points(p,path)).buffer(2.5),5,3403232528+i)
blocked=s.STRtree(obstacles+doors)
placed=set()
def plant(p):
    if not zone.contains(p) or len(blocked.query(p,predicate='intersects')):return
    x,z=math.floor(p.x/4),math.floor(p.y/4)
    if any((x+i,z+j) in placed for i in [-1,0,1] for j in [-1,0,1]):return
    placed.add((x,z));marker(p,1)
for r in rows:
    for l in parts(r,'LineString'):
        for j in range(2,int(l.length),8):plant(l.interpolate(j))
rng=random.Random(7550666)
for g in forest:
    for poly in parts(g,'Polygon'):
        a,b,c,d=poly.bounds
        for i in range(int((c-a)*(d-b)/58)):
            p=Point(rng.uniform(a,c),rng.uniform(b,d))
            if poly.contains(p):plant(p)
openings=s.STRtree(walk+doors+[l.buffer(3) for l,k in cross])
for l in roadways:
    if l.coords[-1][0]<l.coords[0][0]:l=LineString(list(l.coords)[::-1])
    # Finish the verges alongside the game's 14 m roadway, leaving the junction open.
    for j in range(30,int(l.length)-30,3):
        p=l.interpolate(j)
        if not len(openings.query(p,predicate='intersects')) and p.x<-3940:marker(p,3)
    for side in [-1,1]:
        add(l.offset_curve(side*7.24).buffer(.125,cap_style=2),11,0)

        strip=l.offset_curve(side*10.6)
        add(strip.buffer(3.3,cap_style=2),5,0)
        for j in range(7,int(strip.length)-8,9):plant(strip.interpolate(j))
    edge=l.offset_curve(-7.5)
    for j in range(28,int(edge.length)-21,33):
        p=edge.interpolate(j);b=edge.interpolate(j+1)
        if not len(openings.query(p,predicate='intersects')):
            marker(p,2,math.atan2(b.y-p.y,b.x-p.x))
    for j in range(23,int(edge.length)-24,3):
        a=edge.interpolate(j);b=edge.interpolate(j+3)
        if len(openings.query(LineString([a,b]),predicate='intersects')):continue
        x,z=math.floor(a.x/50),math.floor(a.y/50)
        if (x,z) in cells:cells[x,z][5].append([*local(x,z,a.coords[0]),*local(x,z,b.coords[0])])
# Offset crossing next to Yeouinaru station. Endpoints inferred from the
# sidewalk and junction, not a surveyed crossing line.
for distance in (-19,19):
    for j in range(-7,7):
        def point_at(u,v):return (-4014.1+.71*u-.704*v,4400.2+.704*u+.71*v)
        add(Polygon([point_at(u,v) for u,v in [(distance-2,j),(distance+2,j),(distance+2,j+.52),(distance-2,j+.52)]]),9,0)
for x,z in chunks(park):
    if (x,z) in cells and cells[x,z][6]>0:
        q=box(50*x,50*z,50*x+50,50*z+50)
        add(q.intersection(park),0,7550666)
values=list(cells.values())
print(len(values),sum(c[6]>0 for c in values),sum(len(c[4]) for c in values),sum(len(c[5])for c in values),collections.Counter(r[0]for c in values for r in c[3]))
out.write_text('// OpenStreetMap contributors, ODbL 1.0, relation 7550666. Generated by bake-yeouido-grid.py.\nexport default [\n'+',\n'.join(json.dumps(c,separators=(',',':'))for c in values)+'\n];\n',encoding='utf8')
