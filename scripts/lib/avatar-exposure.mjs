// Run in the motion critic's WebGL page, with the original uncompressed
// bone table. Compare identical coats across the near and crowd paths.
export async function streetLightCheck() {
  const { THREE:T } = globalThis.__koopLib;
  const { mgr, renderer } = globalThis.previewState;
  const av = await import('/avatar/avatar.js');
  const look = await import('/avatar/look.js');
  const { loadGlbGeometries } = await import('/src/glb-lite.js');
  const { blendPoses } = await import('/npc/gait.js');
  const GX = (await import('/npc/npc-geo.js')).create(T);
  const read = async name => (await fetch(name+'.json')).json();
  const {todPresets} = await read('/data/world-static');
  const {ui:{gl}} = await read('/data/npc/templates');
  const {boneAnimation:ba,archetypes} = await read('/models/citizens/manifest');
  const raw = new Int16Array(await (await fetch(ba.file)).arrayBuffer());
  const bones = new T.DataTexture(Float32Array.from(raw,b=>b/ba.quantScale),
      ba.texWidth,ba.texHeight,T.RGBAFormat,T.FloatType);
  bones.needsUpdate = true;
  const mat = new T.MeshStandardMaterial({vertexColors:true,roughness:.76,metalness:.02});
  const hour = {value:0};
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms,{uN:hour,uB:{value:bones},uT:{value:1}});
    gl.forEach((p,i)=>{const k=i<4?'vertexShader':'fragmentShader'; sh[k]=sh[k].replace(...p);});
    blendPoses(sh);
    GX.blink(sh);
  };
  const close = new T.Group(), crowd = new T.Group(), people = [];
  const scene = new T.Scene(), key = new T.DirectionalLight(), fill = new T.HemisphereLight();
  scene.add(close,crowd,key,fill);
  const cam = new T.OrthographicCamera(-1.56,1.56,.98,-.98,.01,15);
  cam.position.set(0,.93,4);
  globalThis.__game = {renderer,env:{}};
  renderer.setSize(936,588);
  renderer.setViewport(0,0,936,588);
  renderer.autoClear = true;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  for (const [i,body] of ['f','m'].entries()) {
    const coat = i ? '#1c2537' : '#2e3035';
    const colors = {skin:i?'#e2b29a':'#f9cbb1',hair:'#17130f',top:coat,bottom:coat};
    const profile = {body,colors,heightM:1.68,bw:i-1,acc:{},face:i?8:1,mouth:i?1:9,brow:i?5:1};
    for (const slot of ['head','top','legs','feet']) profile[slot]=body+'-suit-'+slot;
    const index = archetypes.findIndex(a=>a.id==='kr-office-'+body), arch=archetypes[index];
    const g = GX.eyes(Object.values(await loadGlbGeometries(arch.file))[0]);
    const mesh = new T.InstancedMesh(g,mat,2);
    const attr=(name,a)=>g.setAttribute(name,new T.InstancedBufferAttribute(new Float32Array([...a,...a]),3));
    attr('aLk',[colors.skin,colors.hair,coat].map(c=>look.packLin(c)));
    attr('aAnim',[.1,0,index]);
    attr('aFade',[0,0,0]);
    const h=profile.heightM/arch.heightM;
    for (let side=0;side<=1;side++) {
      const d = await mgr.makeDouble(profile);
      d.obj.rotation.y = side*Math.PI;
      d.obj.position.x = (i+side*2-1.5)*.78;
      close.add(d.obj);
      d.step(.1,0);
      people.push(d);
      mesh.setMatrixAt(side,new T.Matrix4().compose(d.obj.position,d.obj.quaternion,
        new T.Vector3(h*look.WIDTH[profile.bw+2],h,h)));
      mesh.setColorAt(side,new T.Color(coat));
    }
    crowd.add(mesh);
  }
  const fabrics = new Set();
  close.traverse(o=>{
    if (o.isMesh && o.material.map?.image?.src?.endsWith('/suiting.webp')) {
      fabrics.add(o.material.map);
      if (o.material.emissiveMap!==o.material.map) throw Error('Lost coat details after dark');
    }
  });
  const [fabric] = fabrics;
  if (fabrics.size!==1 || fabric.flipY || fabric.image.naturalWidth!==256 || fabric.image.naturalHeight!==256)
    throw Error('Missing or duplicate tailoring atlas');
  const ctx=renderer.getContext(), sample=new Uint8Array(48*32*4);
  function median(x) {
    // Between the shoulder blades. Keep the hem, arms and sky outside.
    ctx.readPixels(x-24,588-185-16,48,32,ctx.RGBA,ctx.UNSIGNED_BYTE,sample);
    return [0,1,2].map(k=>sample.filter((_,j)=>j%4===k).sort()[48*16]);
  }
  const shots=[];
  for (const tod of ['noon','night']) {
    const p=todPresets.find(x=>x.id===tod), night=tod==='night';
    __game.env.tod=tod;
    av.avatarNight(hour.value=night?1:0);
    renderer.toneMappingExposure=p.exposure;
    renderer.setClearColor(night?0x404553:0xb4c9d0);
    key.color.setHex(night?p.sunColor:0xfff4e6);
    key.intensity=night?.55:2.46;
    fill.color.setHex(night?p.hemiSky:0xb8d9ff);
    fill.groundColor.setHex(p.hemiGround);
    fill.intensity=night?.76:.64;
    for (const side of [1,-1]) for (const near of [true,false]) {
      key.position.set(1.2,2,4*side);
      close.visible=near; crowd.visible=!near;
      renderer.render(scene,cam);
      shots.push({id:[tod,side>0?'lit':'shade',near?'near':'far'].join('-'),
        gray:median(585),navy:median(819),png:renderer.domElement.toDataURL()});
    }
  }
  people.forEach(d=>d.dispose());
  crowd.children.forEach(o=>{o.geometry.dispose();o.dispose()});
  bones.dispose();
  mat.dispose();
  return shots;
}
