// Playable approximation, not a surveyed floor plan. The 33 m² Deluxe
// at Grand Josun Busan has one bedroom and one bathroom.
// https://gjb.josunhotel.com/rooms/deluxe.do
import { createKit } from '../../interact/room-kit.js';

export function guestRoom({ THREE, fit, opt }) {
  const W = 5, D = 6.6, H = 2.7;
  const kit = createKit(THREE, { W, D, H, low: opt.low, hour: opt.hour,
    seed: fit.seed, floor: ['planks', '#b09476'], wall: ['paint', '#eee7dd'],
    ceil: ['paint', '#fffaf0'], level: 1.08, bounceTint: '#fff3e4' });
  const { box, glow } = kit, solid = [];
  const walnut = '#765340', brass = '#b39469', cotton = '#faf7ef';
  function block(x, z, w, h, d, color, surface = 'wood') {
    box(x, h / 2, z, w, h, d, color, surface);
    solid.push([x - w/2, z - d/2, x + w/2, z + d/2]);
  }
  // The door opens at the centre of the positive Z wall. Leave the
  // middle aisle clear between the wardrobe, bathroom and bed.
  block(-1.74, 2.39, 1.36, 2.36, .6, walnut);
  for (const x of [-1.46, -1.3]) box(x, 1.11, 2.07, .025, .3, .045, brass, 'metal');
  block(1.55, .58, 1.9, 2.55, .09, '#d5ccc0');
  block(.63, 2.54, .08, 2.55, 1.5, '#d5ccc0');
  box(1.56, .01, 1.97, 1.82, .02, 2.62, '#bcb6ad', 'tile', { cast:false });
  block(2.1, 1.16, .65, .82, .82, walnut);
  box(2.1, .86, 1.16, .69, .09, .84, cotton, 'stone');
  box(2.44, 1.48, 1.16, .035, .89, .8, '#a6c4c6', 'metal');
  block(1.88, 2.83, 1.04, .46, .74, cotton, 'stone');
  box(1.88, .47, 2.83, .86, .02, .58, '#b7d1d3', 'tile');
  block(-1.36, -1.48, 2.07, .32, 1.82, walnut);
  box(-1.36, .44, -1.48, 2.04, .25, 1.79, cotton, 'cloth');
  box(-2.41, .71, -1.48, .1, 1.36, 2.1, '#51686b', 'cloth');
  for (const z of [-1.92, -1.04]) box(-2.06, .64, z, .45, .15, .71, cotton, 'cloth');
  box(-.66, .58, -1.48, .52, .045, 1.8, '#7d9c98', 'cloth');
  block(-2.12, -.18, .58, .53, .51, walnut);
  box(-2.12, .72, -.18, .045, .38, .045, brass, 'metal');
  glow(-2.12, .95, -.18, .27, .26, .27, '#ffe1ac', 1.2);
  block(2.16, -1.35, .56, .73, 1.78, walnut);
  box(2.43, 1.43, -1.35, .06, .72, 1.27, '#242b35', 'metal');
  for (const x of [-2.12, 2.12]) box(x, 1.34, -3.19, .68, 2.57, .16, '#bda790', 'cloth');
  // Additional low-cost furnishings keep the playable approximation legible while
  // staying below the room's mobile geometry budget.
  box(-.25, .05, -.05, 1.5, .03, 2.2, '#d7c3a6', 'cloth');
  box(-.25, .18, -.05, .04, .26, 1.7, '#c8a77b', 'wood');
  box(-.95, .52, 1.85, .72, .06, .42, '#e6d8c9', 'stone');
  box(-.95, .74, 1.85, .04, .34, .46, '#9ab5b7', 'metal');
  box(-.25, .52, 1.85, .72, .06, .42, '#e6d8c9', 'stone');
  box(-.25, .74, 1.85, .04, .34, .46, '#9ab5b7', 'metal');
  box(-1.62, .38, .55, .32, .08, .32, '#b39469', 'metal');
  box(1.8, .58, -.25, .28, .08, .44, '#d8c4a9', 'wood');
  box(1.8, .9, -.25, .04, .34, .5, '#c6d9d8', 'cloth');
  box(1.2, .22, -.25, .55, .04, .3, '#8d6b52', 'wood');
  box(-1.7, .34, -.85, .28, .08, .34, '#c6a47f', 'wood');
  box(-1.7, .56, -.85, .04, .24, .38, '#f0e5d8', 'stone');
  box(-2.3, .25, .1, .2, .05, .28, '#a67c52', 'wood');
  box(-2.3, .42, .1, .03, .18, .3, '#e5d8c7', 'cloth');
  box(.5, .06, -2.75, 1.2, .03, .5, '#bca58d', 'cloth');
  box(.5, .2, -2.75, .04, .25, .35, '#d8c4a9', 'wood');
  box(-.9, .12, 2.7, .6, .04, .2, '#c7b39a', 'wood');
  box(-.9, .3, 2.7, .04, .3, .24, '#eadfd2', 'stone');
  box(2.25, .16, 2.1, .25, .06, .25, '#9c7658', 'wood');
  return { kit, W, D, H, c1:walnut, solid, seats:[], spots:[], counter:[], cast:[] };
}
