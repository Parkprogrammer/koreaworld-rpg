import * as THREE from 'three';
import { setSeoulHeroLandmarks, setSeoulDistricts, setLandmarkDemY } from '/src/districts.js';
const world=await fetch('/data/world-static.json').then(r=>r.json());
setSeoulDistricts(world.districts);
setLandmarkDemY(world.landmarkDemY);
setSeoulHeroLandmarks(world.heroLandmarks);
const {LandmarkAssembler,SEOUL_TOP15_META}=await import('/src/landmarks/index.js');
export const meta=SEOUL_TOP15_META;
const regions=['city-hall','jongno','namsan','central-han','southeast','west','northeast','station'];
const builders=Object.assign({},...await Promise.all(regions.map(r=>import('/src/landmarks/hero-regions/hero-'+r+'.js'))));
export async function make(id) {
  if(!builders[id])throw Error('No procedural builder: '+id);
  const asm = new LandmarkAssembler();
  builders[id](asm);
  const mats=Object.fromEntries(Object.keys(asm.b).map(key=>[key,new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.76,metalness:.02})]));
  return asm.buildGroup(mats,id,false);
}
