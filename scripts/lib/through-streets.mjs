// A minor street can share a node with one carriageway of a divided
// avenue. Confirm that the two opposing A2 bus lanes and their B2
// centre lines pass the mouth without a junction or median opening.
const {abs,hypot,min,max,round}=Math;
function throughAxis(paths,x,z,u,v,hw) {
  const pieces=[];
  for(const p of paths)for(let i=4;i<p.length;i+=2) {
    const A=p[i-2]-x,B=p[i-1]-z,C=p[i]-x,D=p[i+1]-z;
    const t=u*A+v*B,s=u*C+v*D,lo=min(t,s),hi=max(t,s);
    if(lo>13 || hi< -13 || hi-lo<.001)continue;
    const l=A*v-B*u,r=C*v-D*u;
    if(abs(l-r)>.28*(hi-lo) || min(l,r)<4 || max(l,r)>hw+10)continue;
    pieces.push({lo,hi,l:t<s?l:r,r:t<s?r:l});
  }
  pieces.sort((a,b)=>a.lo-b.lo);
  let end=-12,offset,dist;
  for(const {lo,hi,l,r} of pieces) {
    if(lo>end+.35 || hi<=end)continue;
    if(offset!=null && abs(offset-l)>.5)return;
    if(lo<=.35 && hi>=-.35)dist=l-lo*(r-l)/(hi-lo);
    end=hi;
    offset=r;
    if(end>=12)return dist;
  }
}

export function throughStreets(roads,hd,city) {
  const segments=[],arms=[],result=[];
  roads.forEach(({c,w,pts:p,flags:f},id)=>{
    if(c<1 || c>4 || f&1 || !p)return;
    const main=c<=3 && w>=9 && (f===6 || f===2 || f===10);
    if(!main && !(c>=3 && w<=8.5 && (f===0 || f===2)))return;
    for(let j=0;j<p.length-2;j+=2) {
      const [x,z,X,Z]=p.slice(j,j+4),d=hypot(X-x,Z-z);
      if(d<1)continue;
      const u=(X-x)/d,v=(Z-z)/d;
      if(main)segments.push({id,x,z,X,Z,u,v,w,c});
      else {
        if(j===0)arms.push({id,x,z,u,v});
        if(j===p.length-4)arms.push({id,x:X,z:Z,u:-u,v:-v});
      }
    }
  });
  const stops=hd.stops.concat(hd.border?.filter(p=>p.length===4)||[]);
  for(const {id,x,z,u:U,v:V} of arms) {
    const first=segments.filter(s=>x===s.X && z===s.Z);
    const next=segments.filter(s=>x===s.x && z===s.z);
    if(first.length!==1 || next.length!==1)continue;
    const [a]=first,[b]=next;
    if(a.c!==b.c || a.u*b.u+a.v*b.v<.962)continue;
    const dx=a.u+b.u,dz=a.v+b.v,len=hypot(dx,dz),u=dx/len,v=dz/len;
    // Only outward branches. A link across the median is a junction.
    if(u*V-v*U<.85)continue;
    const hw=max(a.w,b.w)/2,dist=throughAxis(hd.survey.medians,x,z,u,v,hw);
    if(!dist)continue;
    const near=(a,b)=>{
      const t=(a-x)*u+(b-z)*v,s=(b-z)*u-(a-x)*v;
      return abs(t)<=17 && s<hw+2 && s> -dist-2.5;
    };
    // Preserve worker crossings if a source could describe the same
    // arm, even when the measured mark fails to reach the pavement.
    const keep=hd.crossings.some(([A,B,Q,R])=>abs(Q*u+R*v)>.8 && near(A,B)) ||
      stops.some(([A,B,C,D])=>abs((C-A)*u+(D-B)*v)<hypot(C-A,D-B)*.5 && near((A+C)*.5,(B+D)*.5)) ||
      city.some(([A,B])=>near(A,B));
    result.push([id,a.id,b.id,round(x*10)/10,round(z*10)/10,
      round(u*1e4)/1e4,round(v*1e4)/1e4,round(dist*100)/100,+keep]);
  }
  return result;
}
