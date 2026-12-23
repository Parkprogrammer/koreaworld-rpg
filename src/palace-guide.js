import {RingGeometry} from 'three';
import { landmarkModule } from './model-module.js';
import {prepareGrounds} from './landmarks/palace-grounds.js';
import {SEOUL_ORIGIN} from './districts.js';
async function loadFence(){
  const [{getGltfLoader},{loadHeritage}]=await Promise.all([
    landmarkModule(), import('./landmarks/palace-detail.js')
  ]);
  const model=await loadHeritage(getGltfLoader,'fence');
  await (await prepareGrounds()).warm(globalThis.__game?.renderer,model);
  return model;
}
export async function createPalaceGuide(options){
  const api=await import(/* @vite-ignore */ new URL('palaces/guide.js',document.baseURI).href);
  const {routes,tours,sideTours}=api.palaceSites(SEOUL_ORIGIN);
  return api.createPalaceGuide(options,routes,{...tours,...sideTours},RingGeometry,api.entrances,tours,sideTours,loadFence);
}
