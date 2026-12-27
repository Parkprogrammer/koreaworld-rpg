export * from './chunk-base.js';
export {fineHeight,decodeMeter} from './survey-surface.js';
import {decodeBaseTile} from './chunk-base.js';
import {applySurvey} from './survey-surface.js';

export function decodeTerrainTile(buf, fixWater, prepareSurface, transitions = !!prepareSurface) {
  const tile=decodeBaseTile(buf,fixWater);
  // Classify water on the unmodified DEM before the survey replaces bank vertices.
  if(prepareSurface)prepareSurface(tile);
  if(buf.byteLength>16+tile.n*tile.n*3)applySurvey(buf,tile,transitions);
  return tile;
}
