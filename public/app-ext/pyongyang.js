// Original parametric landmarks. Only nearby districts request this renderer and the baked model streams.
// The UV cells match scripts/north/model-kit.mjs. Every window, surface pattern and sign is drawn locally.
const { sin, cos, PI } = Math;
const size = 256;
function paint(THREE, lamps, regional, station, art, ink) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size*4;
  const g = canvas.getContext('2d');
  const fill = (x,y,w,h,c) => { g.fillStyle=c; g.fillRect(x,y,w,h); };
  const circle = (x,y,r,c) => {
    g.beginPath(); g.arc(x,y,r,0,2*PI); g.fillStyle=c; g.fill();
  };
  const line = (x,y,u,v,color,w=1) => {
    g.beginPath(); g.moveTo(x,y); g.lineTo(u,v);
    g.strokeStyle=color; g.lineWidth=w; g.stroke();
  };
  const label = (text,x,y,s,c) => {
    g.fillStyle=c; g.textAlign='center'; g.textBaseline='middle';
    g.font='bold '+s+'px sans-serif'; g.fillText(text,x,y);
  };
  let seed=42;
  const rnd = () => (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
  for(let cell=0;cell<16;cell++){
    g.save();
    g.translate(cell%4*size,Math.floor(cell/4)*size);
    g.beginPath(); g.rect(0,0,size,size); g.clip();
    fill(0,0,size,size,lamps?'#000':'#fff');
    if(ink?.(g,cell,lamps,art)) { g.restore(); continue; }
    if([1,2,3,4,5,6,12,13,14,15].includes(cell)) {
      for(let i=0;i<8;i++)for(let j=0;j<8;j++) {
        const x=i*32,y=j*32,r=rnd(),lit=r>.79;
        if (lamps) {
          if (cell===1 && r>.945) fill(x+1,y+1,29,29,'#7497ad');
          if ((cell===2||cell===12||cell===14) && lit) fill(x+6,y+6,20,17,r>.9?'#f2b863':'#cbd7c8');
          if (cell===13 && r>.63) fill(x+4,y+5,24,21,'#f39247');
          continue;
        }
        if(cell===1) {
          // Cool reflective curtain wall, spandrel band and thin aluminium joints.
          fill(x,y,32,32,r>.7?'#9dbed4':r>.42?'#9cb9d4':'#97b4cd');
          fill(x+1,y+2,29,24,'#fff1');
          fill(x,y+26,32,5,'#24344540');
          fill(x,y+31,32,1,'#293d4b88'); fill(x,y,1,32,'#2f415a7a');
          fill(x+1,y,1,32,'#f4f9ff6b');
        } else if(cell===2||cell===12||cell===13){
          const office=cell===2, frame=cell===13, margin=office?3:5, w=32-margin*2;
          fill(x,y,32,32,r>.56?'#faf8f2':'#fffcf6');
          fill(x,y+31,32,1,'#d5d1c8');
          fill(x+margin-1,y+4,w+2,office?24:21,'#6e7370');
          fill(x+margin,y+5,w,office?22:19,r<.2?'#4f5b64':r<.6?'#455764':'#5c6f79');
          fill(x+margin,y+5,w,4,'#0c141c44');
          fill(x+margin,y+8,w,2,'#c4d6e224');
          fill(x+15,y+5,1.6,office?22:19,'#aca497');
          fill(x+margin-2,y+(office?27:24),w+4,1.7,'#efe9dc');
          if(frame) for(let k=0;k<4;k++)fill(x+margin+k*6,y+5,.8,19,'#945d47');
        } else if(cell===3||cell===5) {
          const a=cell===3 && j%2?-16:0;
          for(const xx of [x+a,x+a+256]) {
            const paving=cell===5;
            const b=lightStone(paving ? .38+r*.23 : r);
            fill(xx,y,32,32,b);
            fill(xx,y,32,1.1,paving?'#85817c4c':'#85827b85');
            fill(xx,y,1.1,32,paving?'#8c8b873b':'#8c8b8770');
            fill(xx,y+1.1,32,1.2,paving?'#fff4':'#ffffffba');
          }
        } else if(cell===4) {
          fill(x,y,32,32,'#e9eceb'); fill(x,y+28,32,4,'#b3bcbc');
          fill(x,y,4,32,'#929d9d'); fill(x+4,y,4,32,'#fff'); fill(x+8,y,5,32,'#c8ccce');
        } else if(cell===6) {
          fill(x,y,32,32,r>.27?'#e6ebed':'#dce4e7'); fill(x,y,1.3,32,'#5b666a'); fill(x,y,32,1.4,'#7a8186');
          fill(x+1,y,1,32,'#f9faff');
        } else if(cell===14) {
          fill(x,y,32,32,'#c9deda');
          fill(x,y+6,32,20,r>.68?'#599188':r>.29?'#45857e':'#3a676a');
          fill(x,y+6,32,5,'#112c3558');
          for(let u=1;u<32;u+=10)fill(x+u,y+6,1.7,20,'#b3d9d1');
          fill(x,y,32,6,'#f8f9f2'); fill(x,y+25,32,4,'#fff');
          fill(x,y+29,32,3,'#c4d2cd'); fill(x,y+2,32,1,'#738e8c');
        } else if(cell===15) {
          fill(x,y,32,32,'#eeefed'); fill(x,y,1.7,32,'#888b84');
        }
      }
    } else if(cell===7) {
      if(!lamps) fill(0,0,size,size,'#c9beb0');
      for (let j=0;j<2;j++) {
        g.save(); g.translate(128,77+j*115); g.scale(1.77,1);
        label(j?'체':'주',0,0,91,lamps?'#d27922':'#daa244'); g.restore();
      }
    } else if(cell===8) {
      if(!lamps)fill(0,0,size,size,regional?'#f3f0eb':'#65241c');
      if(art) {
        g.save();
        if(lamps)g.globalAlpha=.45;
        g.drawImage(art,4,4,248,164);
        g.restore();
      }
      if(station) {
        g.save(); g.translate(128,213); g.scale(1.16,.78);
        label(station.split('').join(' '),0,0,78,regional?'#8d2825':'#ffdf99');
        g.restore();
      }
    } else if(cell===9 && regional) {
      // The two small stations had the same legible right-hand fascia in 2015.
      if(!lamps) {
        fill(0,0,256,256,'#f4f2ec');
        const letters='영광스러운조선로동당만세!';
        for(let i=0;i<letters.length;i++)label(letters[i],13+i*19,16,18,'#963d31');
        if(station)label(station.split('').join(' '),128,86,66,'#8e302c');
        line(32,136,224,136,'#375477',4);
        for(const s of [-1,1])for(const v of [-1,1])
          line(128+s*101,136,128+s*84,136+v*9,'#375477',3);
      }
    } else if(cell===9) {
      if(!lamps)fill(0,0,size,size,'#9b8e77');
      circle(128,128,125,'#323736'); circle(128,128,113,lamps?'#ad8851':'#ece6ce');
      for(let i=0;i<12;i++) {
        const t=PI*i/6;
        line(128+89*sin(t),128-89*cos(t),128+106*sin(t),128-106*cos(t),'#202a30',6);
      }
      for(let i=0;i<60;i++) {
        const t=PI*i/30;
        line(128+101*sin(t),128-101*cos(t),128+107*sin(t),128-107*cos(t),'#202a30',2);
      }
      circle(128,128,6,'#262321');
    } else if(cell===10 && regional) {
      // This city atlas has no tower flame. Use the cell for weathered
      // stonework and trailing ivy on the Kaesong gate, in local UV space.
      if (!lamps) {
        fill(0,0,256,256,'#777363');
        for(let j=0;j<13;j++)for(let i=-1;i<11;i++){
          const x=i*24+(j%2)*12,y=j*20;
          fill(x,y,23,19,['#aba89b','#aca799','#989787','#b4b09e'][rnd()*4|0]);
          fill(x,y,23,1,'#d6d2c5');
        }
        for(let i=0;i<120;i++) {
          let x=rnd()*259;
          const h=(.16+.84*rnd())*(66+Math.min(135,x*1.27)+37*sin(x*.15));
          for (let y=0;y<h;y+=2.9) {
            x+=rnd()*3.8-2;
            const r=1.12+2.3*rnd(),u=x+rnd()*8-4;
            circle(u,y+1.34,r*1.29,'#202d1e8f');
            circle(u,y,r,['#667143','#546239','#485232','#85854f','#72794d'][rnd()*5|0]);
          }
        }
      }
    } else if(cell===10){
      fill(0,0,size,size,lamps?'#ffea92':'#fff6df');
      for(let j=0;j<8;j++)fill(j*32,0,4,256,'#ffe7bf91');
      // Separate letter panels seen on the two roofs in 2018 and 2019,
      // followed by the two lower gallery fascia boards in the 2014 views.
      const panels=['조선민주주의','인민공화국만세!','영광스러운','조선로동당만세!','백두의혁명정신','선군혁명총진군'];
      for(let j=0;j<panels.length;j++){
        const y=j*36,w=250/panels[j].length;
        fill(0,y,256,36,lamps?'#121112':'#e9e6dd');
        for(let k=0;k<panels[j].length;k++){
          const x=3+k*w;
          if(j<4)fill(x,y+1,2,34,lamps?'#080404':'#968e86');
          label(panels[j][k],x+w*.5,y+20,30,lamps?'#ff2a18':j<4?'#a91e29':'#872421');
        }
      }
    } else if(cell===11){
      if(!lamps)fill(0,0,size,size,'#cbbeac');
      label('1945',128,63,94,'#b77b38'); label('1925',128,190,94,'#b77b38');
    }
    g.restore();
  }
  const texture=new THREE.CanvasTexture(canvas);
  texture.colorSpace=THREE.SRGBColorSpace;
  texture.anisotropy=4;
  return texture;
}

function lightStone(r) { const v=224+Math.round(r*29); return 'rgb('+v+','+v+','+(v-2)+')'; }

export function decoder(T,buf) {
  const dv=new DataView(buf), length=dv.getUint32(0,true), base=4+length;
  const directory=new Map(JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,length))).map(p=>[p.key,p]));
  const linear=Array.from({length:256},(_,i)=>new T.Color(i*0x010101).r);
  function geo([offset,count],shine,detail) {
    const data=detail||dv;
    const g=new T.BufferGeometry(), pos=new Float32Array(count*3), col=new Float32Array(count*3), uv=new Float32Array(count*2);
    for(let i=0,k=(detail?0:base)+offset;i<count;i++,k+=13){
      for(let j=0;j<3;j++){
        pos[3*i+j]=data.getInt16(k+j*2,true)*.02;
        col[3*i+j]=linear[data.getUint8(k+6+j)];
      }
      uv[2*i]=data.getUint16(k+9,true)/65535;
      uv[2*i+1]=data.getUint16(k+11,true)/65535;
    }
    g.setAttribute('position',new T.BufferAttribute(pos,3));
    g.setAttribute('color',new T.BufferAttribute(col,3));
    g.setAttribute('uv',new T.BufferAttribute(uv,2));
    g.computeVertexNormals();
    if(shine!=null){
      // The last faces have a burnished finish, with the two texture words
      // holding a normal in octahedral coordinates instead of an atlas cell.
      const n=g.getAttribute('normal'), v=new T.Vector3();
      for(let i=shine;i<count;i++){
        const x=2*uv[2*i]-1,y=2*uv[2*i+1]-1,z=1-Math.abs(x)-Math.abs(y);
        const t=Math.max(0,-z);
        v.set(x+(x<0?t:-t),y+(y<0?t:-t),z).normalize();
        n.setXYZ(i,v.x,v.y,v.z);
      }
      if(shine)g.addGroup(0,shine,0);
      g.addGroup(shine,count-shine,1);
    }
    g.computeBoundingSphere();
    return g;
  }
  return { directory, geo };
}

function collisions(p,rects) {
  const c=cos(p.r),s=sin(p.r);
  return rects.map(([top,low,...ring])=>{
    // The far north is over 500 km from the origin. Rounding each corner to
    // a float there can displace opposite sides of a stair by a few cm.
    const pts=new Float64Array(ring.length);
    let x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity;
    for(let i=0;i<ring.length;i+=2){
      const x=pts[i]=p.x+c*ring[i]-s*ring[i+1],z=pts[i+1]=p.z+c*ring[i+1]+s*ring[i];
      x0=Math.min(x0,x);x1=Math.max(x1,x);z0=Math.min(z0,z);z1=Math.max(z1,z);
    }
    return { pts,x0,z0,x1,z1,top:top+p.y,low:low==null?undefined:low+p.y,name:p.name,_landmark:true };
  });
}

// Distant buildings are drawn from the same measured footprints as the streamer's near meshes.
// A 500 m block disappears from this draw as soon as its full chunk is committed.
function distant(T,group,material,blocks) {
  const geometry=new T.BoxGeometry(1,1,1);
  const uv=geometry.attributes.uv, norm=geometry.attributes.normal;
  const colors=new Float32Array(norm.count*3).fill(1);
  for(let i=0;i<uv.count;i++){
    if(Math.abs(norm.getY(i))>.5){
      uv.setXY(i,.1,.9);
      colors.fill(.57,i*3,i*3+3);
    } else uv.setXY(i,.502+uv.getX(i)*.246,.752+uv.getY(i)*.246);
  }
  geometry.setAttribute('color',new T.BufferAttribute(colors,3));
  const districts=Object.entries(blocks).map(([key,rows])=>{
    const [x,z]=key.split(',').map(v=>Number(v)*500+250);
    return { key, rows, x,z };
  });
  const mesh=new T.InstancedMesh(geometry,material,districts.reduce((s,p)=>s+p.rows.length,0));
  const obj=new T.Object3D(), tint=new T.Color();
  const shades=[0xe3d6bb,0xd9e6d9,0xe7cebc,0xc5d3d7,0xe6ddbf,0xd5d2c7,0xcad0c9];
  mesh.name='Pyongyang distant blocks';
  mesh.frustumCulled=false; mesh.count=0;
  group.add(mesh);
  let lastX=-Infinity,lastZ=-Infinity,lastKeys='';
  return ({x,z},loaded)=>{
    const keys=Array.from(loaded.keys()).join('|');
    if(Math.hypot(x-lastX,z-lastZ)<170&&keys===lastKeys)return;
    lastX=x;lastZ=z;lastKeys=keys;
    let i=0;
    for(const p of districts){
      const ds=(x-p.x)**2+(z-p.z)**2;
      if(ds>4600**2||loaded.has(p.key)) continue;
      for(const [bx,bz,y,w,d,h,r] of p.rows){
        if (ds>3000**2&&h<32) continue;
        obj.position.set(bx,y+h/2-3,bz);
        obj.rotation.y=-r*PI/180;
        obj.scale.set(w,h+6,d);
        obj.updateMatrix();
        mesh.setMatrixAt(i,obj.matrix);
        mesh.setColorAt(i++,tint.setHex(shades[Math.abs(bx*13+bz*19)%shades.length]));
      }
    }
    mesh.count=i; mesh.instanceMatrix.needsUpdate=true;
    if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
  };
}

// Four faces on Pyongyang Station and two above the Kaeson entrance.
// Only the hands move. Every dial follows the minute shown on the HUD.
function stationClock(T,group,site) {
  const metro=site.key==='kaesonMetro', coastal=site.key==='chongjinStation';
  const faces=metro?2:coastal?1:4, height=metro?13.61:coastal?10.81:33;
  const radii=metro?[.65,.91]:coastal?[.85,1.23]:[1.56,2.26];
  const scale=metro ? .47 : coastal ? .55 : 1;
  const metal=new T.MeshBasicMaterial({color:coastal?0x23292b:0x282823});
  const hands=new T.InstancedMesh(new T.BoxGeometry(1,1,1),metal,faces*2);
  const o=new T.Object3D(), up=new T.Vector3(0,1,0);
  hands.position.set(site.x,site.y,site.z); hands.rotation.y=-site.r;
  hands.name=metro?'Kaeson clock':coastal?'Chongjin clock':'Station clock';
  group.add(hands);
  let last=-1;
  return (pos,hour)=>{
    hands.visible=Math.hypot(pos.x-site.x,pos.z-site.z)<860;
    const minute=Math.floor(hour*60);
    if(!hands.visible || minute===last)return;
    last=minute;
    for(let f=0;f<faces;f++)for(let k=0;k<2;k++) {
      const angle=minute*2*PI/(k?60:720);
      const radius=radii[k];
      const rot=metro?-(f+.5)*PI:coastal?-PI/2:-f*PI/2;
      const x=metro ? (f?12.7:13.34)+.185+k*.055 : coastal ? 10.52+k*.055 : 8.03+k*.065;
      o.position.set(x,height+cos(angle)*radius/2,-sin(angle)*radius/2).applyAxisAngle(up,rot);
      o.rotation.set(-angle,rot,0,'YXZ');
      o.scale.set(metro||coastal ? .05 : .085,radius,(k ? .116 : .19)*scale);
      o.updateMatrix(); hands.setMatrixAt(f*2+k,o.matrix);
    }
    hands.instanceMatrix.needsUpdate=true;
    hands.computeBoundingSphere();
  };
}

// Neighbouring heritage packs share one pair of atlases. Evicting the last
// one releases both textures and any reflective finish.
function finishes(T,regional,station,art,ink) {
  const stone=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,map:paint(T,false,regional,station,art,ink),
    emissive:0xfff7e7,emissiveMap:paint(T,true,regional,station,art,ink),emissiveIntensity:0});
  let metal,patina;
  return { stone, users:0,
    cast(weathered) {
      if(weathered){
        patina ||= new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,metalness:.36,roughness:.5,emissive:0x466663});
        return [stone,patina];
      }
      metal ||= new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,metalness:.29,roughness:.42,emissive:0x80452a,emissiveIntensity:.32});
      return [stone,metal];
    },
    reflect(hour){
      if(!metal&&!patina)return;
      const light=.035+.31*Math.max(0,cos((hour-12)*PI/13));
      if(metal)metal.emissiveIntensity=light;
      if(patina)patina.emissiveIntensity=.71*light;
    },
    close(){
      stone.map.dispose();
      stone.emissiveMap.dispose();
      stone.dispose();
      metal?.dispose();
      patina?.dispose();
    },
  };
}

// Water takes its own section of the existing stone atlas. Only the near
// model has a moving stream. Its fog, daylight and shadows still come from
// the same Lambert shader, with no extra mesh, pass or texture.
function waterfall(stone,[left,bottom,width,height,crest]) {
  const water=stone.clone(),time={value:0};
  const area={value:new Float32Array([left,bottom,width,height])};
  water.customProgramCacheKey=()=>'north-falls';
  water.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{kpTime:time,kpPatch:area,kpCrest:{value:crest}});
    // Mark whole triangles in the vertex shader. Each rock face uses UVs
    // outside the jet's patch, including neighbouring cells of the atlas.
    shader.vertexShader=`
      uniform vec4 kpPatch;
      uniform float kpCrest;
      varying vec3 kpDrop;
    `+shader.vertexShader.replace('#include <uv_vertex>',`
      #include <uv_vertex>
      vec2 edge = abs(uv-kpPatch.xy-.5*kpPatch.zw)-.5*kpPatch.zw;
      float falling = step(max(edge.x,edge.y), .00002);
      // Approximate time since the lip under gravity, with some initial
      // speed. Ribbons stretch over the long, steep parts of the channel.
      float flight = sqrt(.09 + .204*max(0.,kpCrest-position.y));
      kpDrop = vec3(flight, position.x*.59 + position.z*.21, falling);
    `);
    shader.fragmentShader=`
      uniform float kpTime;
      uniform vec4 kpPatch;
      varying vec3 kpDrop;
    `+shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      if(kpDrop.z>.9999) {
        vec2 st = (vMapUv-kpPatch.xy)/kpPatch.zw;
        float t = (kpTime-kpDrop.x)*6.2831853;
        float bend = sin(t*.71+kpDrop.y*2.15);
        float mainFlow = t*1.19+kpDrop.y*.41+.42*bend;
        // Fold the sample inside the painted strip to avoid sampling
        // an adjacent sign. Blend back some stationary spray.
        vec2 stream = vec2(clamp(st.x+.043*bend,.02,.98),.5+.469*sin(mainFlow));
        vec4 jet = texture2D(map,kpPatch.xy+kpPatch.zw*stream);
        float froth = .078*sin(mainFlow*2.)+.05*sin(t*2.61-kpDrop.y*.86);
        diffuseColor.rgb = mix(diffuseColor.rgb,diffuse*jet.rgb,.58)*(1.+froth);
      }
    `);
  };
  water.onBeforeRender=()=>{
    time.value=performance.now()*.001%100;
    water.emissiveIntensity=stone.emissiveIntensity;
  };
  return water;
}

export function createPyongyang({ scene, sites, collider, blocks, models, detail, name = '평양', art, station, registerTread, shared, ink, animate }) {
  const T=globalThis.__game.THREE, group=new T.Group();
  group.name=name;
  const { directory, geo }=decoder(T,models);
  const palette=shared?.palette || finishes(T,!blocks,station,art,ink);
  if(shared)shared.palette=palette;
  palette.users++;
  const material=palette.stone;
  const shapes=[];
  const objects=sites.map(p=>{
    const spec=directory.get(p.key);
    const r=p.angle*PI/180;
    const boxes=collisions({...p,r},spec.colliders);
    for(const index of spec.treads || [])registerTread?.(boxes[index]);
    for(const index of spec.lofts || [])boxes[index].walkableRoof=true;
    shapes.push(...boxes);
    return { ...p, spec, r };
  });
  const reduced=objects.some(p=>p.spec.flow||p.spec.motion) && globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  collider.addExtra(shapes);
  const terminal=objects.find(p=>p.key==='station'||p.key==='kaesonMetro'||p.key==='chongjinStation');
  const clock=terminal && stationClock(T,group,terminal);
  const skyline=blocks ? distant(T,group,material,blocks) : null;
  group.visible=false;
  scene.add(group);
  return {
    dispose() {
      scene.remove(group);
      collider.removeExtra?.(shapes);
      group.traverse(item=>{
        item.geometry?.dispose();
        if(item.material && item.material!==material && !Array.isArray(item.material))item.material.dispose();
        if(item.isInstancedMesh)item.dispose();
      });
      if(!--palette.users) {
        palette.close();
        if(shared)shared.palette=null;
      }
    },
    update(pos, loaded, treeSeason, seasonTint) {
      group.visible=sites.some(p=>(pos.x-p.x)**2+(pos.z-p.z)**2<(shared?4300:15500)**2);
      if(!group.visible)return;
      const hour=globalThis.__game.clockH?.() ?? 12;
      clock?.(pos,hour);
      palette.reflect(hour);
      material.emissiveIntensity=Math.max(.09,Math.min(1,Math.abs(hour-12)-5.65))*.95;
      for (const p of objects) {
        const d=Math.hypot(pos.x-p.x,pos.z-p.z);
        const fine=p.spec.detail;
        const data=fine && detail?.get(fine.hash)?.data;
        const ready=!fine || data?.byteLength===fine.count*13;
        const level=ready && d<(p.near||870)?'near':d<(p.h>=130?7500:4200)?'far':null;
        const flowing=p.spec.flow && level==='near' && !reduced?.matches;
        const leaves=level && p.spec.leaves?.[level==='near'?1:0];
        const day=leaves && treeSeason?Math.floor((Date.now()+32400000)/86400000):0;
        const moving=p.spec.motion && animate && level==='near' && !reduced?.matches;
        if(level===p.level && flowing===p.flowing && day===p.day && moving===p.moving){
          p.tick?.();
          continue;
        }
        p.moving=moving;p.tick=null;
        p.level=level;p.flowing=flowing;p.day=day;
        if(p.mesh) {
          group.remove(p.mesh);
          p.mesh.geometry.dispose();
          for(const part of p.mesh.children)part.geometry?.dispose();
          if(p.spec.flow && p.mesh.material!==material)p.mesh.material.dispose();
          p.mesh=null;
        }
        if(!level)continue;
        const high=level==='near' && fine;
        const shine=high?fine.shine:p.spec[level+'Shine'];
        let finish=shine==null?material:palette.cast(p.key==='chollima'||p.key==='samjiShore');
        if(flowing)finish=waterfall(material,p.spec.flow);
        const range=high?[0,fine.count]:p.spec[level];
        const mesh=p.mesh=new T.Mesh(geo(range,shine,high?data:null),finish);
        if(moving){
          p.tick=animate(T,mesh,p.spec.motion);
          p.tick();
        }
        if(leaves && treeSeason){
          const s=treeSeason(Date.now(),p.lat,p.y);
          const g=mesh.geometry;
          if(s.k==='bare')g.setDrawRange(0,leaves);
          else if(s.k!=='summer' && seasonTint){
            const [r,v,b]=seasonTint(s),c=g.attributes.color.array;
            for(let i=leaves*3;i<c.length;i+=3){c[i]*=r;c[i+1]*=v;c[i+2]*=b;}
          }
        }
        mesh.position.set(p.x,p.y,p.z);mesh.rotation.y=-p.r;
        mesh.name=p.name;mesh.receiveShadow=true;mesh.castShadow=level==='near';
        group.add(mesh);
      }
      skyline?.(pos,loaded);
    },
  };
}
