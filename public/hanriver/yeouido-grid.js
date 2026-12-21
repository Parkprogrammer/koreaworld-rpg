import cells from './yeouido-grid-data.js';

// Coordinates inside a 50 m tile are stored in centimetres. Heights are the
// same 6 x 6 samples, including the shared edge, used by the terrain streamer.
export function tileHeight(h,x,z){
  const i=Math.max(0,Math.min(4,Math.floor(x/10))),j=Math.max(0,Math.min(4,Math.floor(z/10)));
  const u=x/10-i,v=z/10-j,n=i+6*j;
  return (u+v<=1?h[n]*(1-u-v)+h[n+1]*u+h[n+6]*v:
    h[n+7]*(u+v-1)+h[n+1]*(1-v)+h[n+6]*(1-u))/100;
}
const colors=[0x79924f,0x92aa55,0x58783f,0x777a79,0x529371,0xc6beb1,0x9e5749,0xaaa499,0xffdf83,0xfff9e4,0xe2dace,0xc9c8be];
const lift=[.012,.025,.027,.037,.042,.067,.079,.084,.094,.151,.096,.113];
function cut(ring,dist){
  const out=[];
  let p=ring.at(-1);
  for(const q of ring){
    const a=dist(p),b=dist(q);
    if((a<0)!==(b<0))out.push(p.clone().lerp(q,a/(a-b)));
    if(b>=0)out.push(q);
    p=q;
  }
  return out;
}
function paving(T,g,[tx,tz,h,polys]){
  for(const [kind,,...loops] of polys){
    const rings=loops.map(coords=>{
      const pts=[];
      for(let i=0;i<coords.length;i+=2)pts.push(new T.Vector2(coords[i]/100,coords[i+1]/100));
      return pts;
    });
    const indices=T.ShapeUtils.triangulateShape(rings[0],rings.slice(1)),points=rings.flat();
    for(const tri of indices){
      const vertices=tri.map(i=>points[i]);
      const xs=vertices.map(p=>p.x),zs=vertices.map(p=>p.y);
      const right=Math.max(...xs),bottom=Math.max(...zs);
      // Split at both DEM axes and the diagonal. A long thin cycleway can
      // otherwise float across a ramp even when both endpoints are correct.
      for(let x=Math.floor(Math.min(...xs)/10)*10;x<right;x+=10){
        const strip=cut(cut(vertices,p=>p.x-x),p=>x+10-p.x);
        for(let z=Math.floor(Math.min(...zs)/10)*10;z<bottom;z+=10){
          const rect=cut(cut(strip,p=>p.y-z),p=>z+10-p.y);
          for(const sign of [-1,1]){
            const poly=cut(rect,p=>sign*(p.x+p.y-x-z-10));
            if(poly.length<3||Math.abs(T.ShapeUtils.area(poly))<.00001)continue;
            g.face(poly.map(p=>[tx*50+p.x,tileHeight(h,p.x,p.y)+lift[kind],tz*50+p.y]),colors[kind]);
          }
        }
      }
    }
  }
}

// Yeouinaru portals. Low metal roof, frosted balustrade and violet line marker.
// Entrance points come from OSM. Dimensions and finishes are visual estimates.
function portal(g,tools,x,y,z,a,number){
  const {block,tube}=tools,c=Math.cos(a),s=Math.sin(a),sign=[1,2].includes(number)?1:-1;
  const at=(u,h,v)=>[x+sign*(u*c+v*s),y+h,z+sign*(v*c-u*s)];
  const box=(u,h,v,w,b,d,col)=>block(g,u,h,v,w,b,d,col,at);
  const steel=0x526368,glass=0xb6ceca;
  box(0,.13,0,3.75,.18,9.4,0x8e9491);
  box(0,.232,0,3.13,.038,8.78,0x394248);
  for(let i=0;i<9;i++)box(0,.258,-4+i*.49,3.12,.034,.053,0xbebcb1);
  for(const u of [-1.68,1.68]){
    box(u,.68,0,.097,.88,9,glass);
    box(u,1.16,0,.14,.084,9.13,steel);
    for(const v of [-4.36,0,4.36])box(u,1.61,v,.169,3.05,.18,steel);
    for(let i=-3;i<=3;i++)box(u,.7,i,.114,.98,.052,steel);
    tube(g,at(u*.88,.93,-4.37),at(u*.88,.42,1.5),.034,.034,steel);
  }
  box(0,3.08,0,4.16,.19,9.88,steel);
  box(0,3.195,0,4.2,.068,9.9,0xa7bab9);
  box(0,2.925,-4.82,3.99,.125,.095,0x8c53a9);
  box(0,.73,4.46,3.36,1,.1,glass);
  box(2.22,2,-4.3,.41,4.1,.44,0x14515a);
  box(2.22,3.62,-4.3,.48,.23,.49,0x8c53a9);
  box(2.22,4,-4.3,.5,.5,.5,0xf3c347);
  const digits=['bc','abged','abgcd','fgbc'][number-1];
  for(const face of [-1,1])for(const k of digits){
    const horizontal='agd'.includes(k);
    box(2.22+(horizontal?0:'bc'.includes(k)?.09:-.09),4+({a:.16,b:.08,c:-.08,d:-.16,e:-.08,f:.08,g:0})[k],-4.3+face*.26,
      horizontal?.205:.035,horizontal?.035:.16,.021,0x263443);
  }
}
export function buildGrid(T,scene,tools,grove,existing){
  const meshes=[],groups=new Map(),plants=[];
  for(const cell of cells){
    const [x,z,h,,marks]=cell;
    const i=Math.floor(x/5),j=Math.floor(z/5),id=i+','+j;
    if(!groups.has(id))groups.set(id,{id,x:i*250+125,z:j*250+125,cells:[]});
    groups.get(id).cells.push(cell);
    for(const [k,u,v] of marks){
      if(k!==1)continue;
      const X=x*50+u/100,Z=z*50+v/100,Y=tileHeight(h,u/100,v/100);
      if(Y<4.4||existing.some(([a,,b])=>Math.hypot(a-X,b-Z)<4.8))continue;
      plants.push([X,Y,Z]);
    }
  }
  const {crown,trunk}=grove(plants.length),matrix=new T.Matrix4(),scale=new T.Vector3();
  crown.name='yeouido-grid-foliage';trunk.name='yeouido-grid-trunks';
  meshes.push(crown,trunk);
  for(const m of meshes)m.frustumCulled=false;
  function build(group){
    const m=tools.batch(T,scene,'grid-'+group.id,g=>{
      for(const cell of group.cells){
        paving(T,g,cell);
        const [x,z,h,,marks,rail]=cell;
        const point=(u,v)=>[x*50+u/100,tileHeight(h,u/100,v/100),z*50+v/100];
        for(const [k,u,v,a] of marks){
          if(k>=11)portal(g,tools,...point(u,v),a,k-10);
          if(k===3){
            const [X,Y,Z]=point(u,v);
            for(const [a,b,c] of [[.09,.49,0xe66125],[.49,.565,0xfff6dc],[.565,.64,0xe66125],[.64,.715,0xfff6dc],[.715,.795,0xe66125]])
              tools.tube(g,[X,Y+a,Z],[X,Y+b,Z],.049,.049,c);
          }
          if(k===2){
            const [X,Y,Z]=point(u,v);
            const at=(r,b)=>[X-Math.sin(a)*r,Y+b,Z+Math.cos(a)*r];
            tools.tube(g,at(0,0),at(0,7.35),.118,.067,0x556068);
            tools.tube(g,at(0,7.3),at(1.56,7.88),.065,.039,0x556068);
            tools.block(g,...at(1.61,7.84),.51,.13,.51,0x525961);
            tools.block(g,...at(1.61,7.76),.45,.044,.45,0xffefbd);
          }
        }
        for(const [u,v,r,w] of rail){
          const a=point(u,v),b=point(r,w);
          tools.block(g,a[0],a[1]+.55,a[2],.095,1.09,.095,0x394747);
          for(const y of [.31,.54,.77,1.04]){
            const radius=y===1.04?.038:.018;
            tools.tube(g,[a[0],a[1]+y,a[2]],[b[0],b[1]+y,b[2]],radius,radius,0xa7b0ac);
          }
        }
      }
    });
    m.receiveShadow=true;
    m.material.onBeforeCompile=shader=>{
      shader.vertexShader='varying vec2 gridXZ;\n'+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\ngridXZ=position.xz;');
      shader.fragmentShader='varying vec2 gridXZ;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        vec2 uv=mat2(.707,-.707,.707,.707)*gridXZ;
        if(diffuseColor.g>diffuseColor.r*1.16){
          diffuseColor.rgb*=.98+.045*sin(uv.x*1.3)+.025*sin(uv.y*2.6);
        }else if(diffuseColor.r>.48 && diffuseColor.r<.63 && diffuseColor.g>.44){
          vec2 f=abs(fract(uv*vec2(1.6,3.2))-.5);
          vec2 aa=fwidth(uv)*vec2(1.6,3.2);
          vec2 seam=smoothstep(.475-aa,.5+aa,f);
          diffuseColor.rgb*=1.-.22*max(seam.x,seam.y)*(1.-smoothstep(.01,.35,max(aa.x,aa.y)));
        }
      `);
    };
    meshes.push(m);group.mesh=m;
  }
  let lastX=Infinity,lastZ=Infinity;
  return {meshes,crown,update(p){
    if(Math.hypot(lastX-p.x,lastZ-p.z)<8)return;
    lastX=p.x;lastZ=p.z;
    for(const group of groups.values()){
      const near=Math.hypot(group.x-p.x,group.z-p.z)<615;
      if(near&&!group.mesh)build(group);
      if(group.mesh)group.mesh.visible=near;
    }
    let n=0;
    for(const [x,y,z] of plants){
      if(Math.hypot(x-p.x,z-p.z)>380)continue;
      const k=1.15+.23*Math.sin(x*12+z*7);
      matrix.makeRotationY(x+z).scale(scale.set(k,1.14+.19*Math.sin(z),k)).setPosition(x,y,z);
      crown.setMatrixAt(n,matrix);trunk.setMatrixAt(n++,matrix);
    }
    for(const m of [crown,trunk]){
      m.visible=!!n;m.count=n;m.instanceMatrix.needsUpdate=true;
    }
  }};
}
