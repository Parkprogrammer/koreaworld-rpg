import {RingGeometry} from 'three';
import {routes,tours,sideTours} from './palace-sites.js';
import entries from './palace-entrances.json';
export async function createPalaceGuide(options){
  const api=await import(/* @vite-ignore */ new URL('palaces/guide.js',document.baseURI).href);
  return api.createPalaceGuide(options,routes,{...tours,...sideTours},RingGeometry,entries,tours,sideTours);
}
