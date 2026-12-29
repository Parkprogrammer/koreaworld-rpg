// National museums outside Seoul that one can walk into (data/museums/museums.json: halls, pieces, sizes, sources, what is estimated). This entry holds only where
// their doors are. A museum's own file and the modules are fetched when the player comes near its door; the halls (room.js) exist only during a visit.
import { createSites, readTable } from '../walkin/sites.js';
import { PLACES } from './places.js';

export const createMuseums = ({ THREE }, scene) => createSites(scene, {
  tag: 'museums', places: PLACES,
  async load(id) {
    const [m, museum] = await Promise.all([import('./site.js'), readTable(`data/museums/${id}.json`)]);
    return () => m.createSite({ THREE, scene }, museum);
  },
});
