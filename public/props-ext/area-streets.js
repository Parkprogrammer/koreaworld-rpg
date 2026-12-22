// Street details that belong to one well-known Seoul area, loaded by sign-extras.js in one place. Each one sleeps until the
//   player is near.
import { createRedRoad } from './red-road.js';
import { createMyeongdongStreet } from './myeongdong-street.js';

export function createAreaStreets(deps, scene) {
  const parts = [createRedRoad, createMyeongdongStreet].map(make => make(deps, scene));
  return { dispose() { for (const p of parts) p.dispose(); } };
}
