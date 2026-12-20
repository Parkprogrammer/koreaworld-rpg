// Sample both outside A2 lane centres on an east-west section.
// Their midpoint is the pavement axis. On an asymmetric approach
// the B2 501 is off this axis. The lateral margins are estimates.
import assert from 'node:assert/strict';
const {abs,round}=Math;
const dm=v=>round(v*10)/10;

function across(path,z) {
  for(let i=1;i<path.length;i++) {
    const [x,a,y]=path[i-1],[X,b,Y]=path[i];
    if((z-a)*(z-b)>0 || a===b)continue;
    const f=(z-a)/(b-a);
    return [x+f*(X-x),y+f*(Y-y),Math.sign(b-a)];
  }
}

export function sideStreet(hd) {
  const paths=new Map();
  function lane(n,z,direction) {
    if(!paths.has(n)) {
      const {p,points}=hd.line('A2239I032'+String(n).padStart(3,'0'));
      assert.equal(p.layer,'A2');
      assert.equal(p.updatedate,'20240105');
      paths.set(n,points);
    }
    const hit=across(paths.get(n),z);
    assert.equal(hit?.[2],direction,'Lane '+n+' at '+z);
    return hit;
  }
  function centre(z,south,north) {
    const [a,h]=lane(south,z,1),[b,y]=lane(north,z,-1);
    assert.ok(b-a>=5 && b-a<11 && abs(h-y)<.9,'Outside lanes at '+z);
    return [dm((a+b)/2),z];
  }
  const sample=(S,N,zs)=>zs.flatMap(z=>centre(z,S,N));
  const stop=hd.line('B2248H006592');
  assert.equal(stop.p.kind,'530');
  const south=dm(stop.points[0][0]);
  const north=centre(-430.5,72,2)[0];
  const x=centre(-559.2,73,3)[0],X=centre(-566.5,73,3)[0];
  return {north,south,x,X,
    approach:[...sample(72,2,[-430.5,-437,-444,-452,-459,-464]),
      ...sample(75,2,[-468,-475,-492,-510,-528,-545]),x,-559.2],
    street:[X,-566.5,...sample(73,3,[-574,-580]),
      ...sample(98,4,[-586,-605,-622]),...sample(94,83,[-626,-642]),
      ...sample(14,96,[-648,-655,-663,-671,-679]),
      ...sample(99,96,[-682,-694,-710]),...sample(13,5,[-720,-730,-742]),
      ...sample(9,7,[-749,-757,-765,-780,-790,-805,-817]),-465.3,-836.7]};
}
