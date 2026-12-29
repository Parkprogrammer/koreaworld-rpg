// The monks as stiff parts of one mesh (public/visit/rig.js), one draw call for all of them. Shaved heads; in the yard at work a grey jacket and trousers, at the
// round, the instruments and the services the long grey robe with the outer robe over the left shoulder, brown in the Jogye Order, red in the Taego Order.
// Nobody in particular. ESTIMATED: bodies of 1.6 to 1.75 m, exact cut and colours.
import { hash } from '../../nature/kit.js';

export const BONES = 6; // body, two legs, two arms, what the right hand holds
export const HIP = .84;
export const SHOULDER = 1.36;
export const [LEG, ARM, TOOL] = [1, 3, 5];
export const REACH = .56; // from the shoulder to the palm

const SKIN = [0xe2b48f, 0xd3a27c, 0xc89670];
const ROBE = 0x8c8f91;
const WORK = [0x7d8184, 0x86898a, 0x74797d];
const OUTER = { jogye: 0x6b3f22, taego: 0x9c2f26 };
const [WOOD, BAMBOO, TWIG, RUBBER, WOOL] = [0x8a5a2f, 0xb9a067, 0x7a6142, 0xdedfdc, 0x6d7073];

function head(T, b, i, winter) {
  const skin = SKIN[i % SKIN.length];
  T.skin(b, [[0, 1.4, 0, .052, .055, skin], [0, 1.47, .01, .056, .06, skin], [0, 1.52, .018, .07, .082, skin], [0, 1.6, .012, .08, .096, skin], [0, 1.67, .004, .074, .09, skin], [0, 1.715, 0, .042, .055, skin], [0, 1.725, 0, .01, .012, skin]], 8);
  for (const e of [-1, 1]) {
    T.box(b, skin, e * .081, 1.57, 0, .016, .055, .034);
    T.box(b, 0x2a211c, e * .03, 1.592, .1, .02, .008, .01);
  }
  T.box(b, skin, 0, 1.563, .103, .02, .036, .022);
  if (winter) T.skin(b, [[0, 1.61, .004, .092, .108, WOOL], [0, 1.66, 0, .09, .105, WOOL], [0, 1.74, -.005, .05, .06, WOOL], [0, 1.75, -.005, .01, .01, WOOL]], 8);
}

/** dress: 'robe' | 'work'. tool: '' | 'moktak' | 'broom' | 'shovel' */
export function monk(T, b, i, { dress, tool = '', winter = false, sect = 'jogye' }) {
  const robe = dress === 'robe';
  const cloth = robe ? ROBE : WORK[i % WORK.length];
  if (robe) {
    T.skin(b, [[0, .1, 0, .25, .2, cloth], [0, .5, 0, .21, .165, cloth], [0, .92, 0, .175, .13, cloth], [0, 1.2, 0, .19, .125, cloth], [0, 1.34, 0, .165, .1, cloth], [0, 1.41, 0, .06, .058, cloth]], 10);
    // the outer robe goes under the right arm and over the left shoulder
    T.skin(b, [[.004, .3, .002, .242, .195, OUTER[sect]], [.004, .92, .002, .19, .145, OUTER[sect]], [.012, 1.16, .002, .2, .138, OUTER[sect]]], 10);
    T.box(b, OUTER[sect], .1, 1.27, .055, .13, .3, .13, { rz: -.22 });
    T.box(b, OUTER[sect], .1, 1.27, -.055, .13, .3, .13, { rz: -.22 });
  } else {
    T.skin(b, [[0, .72, 0, .185, .135, cloth], [0, .95, 0, .17, .125, cloth], [0, 1.2, 0, .185, .12, cloth], [0, 1.34, 0, .16, .095, cloth], [0, 1.41, 0, .058, .056, cloth]], 9);
    T.box(b, 0x6b6e70, .015, 1.08, .121, .03, .46, .012, { rz: .16 }); // the seam of the jacket
  }
  head(T, b, i, winter);
  for (const e of [0, 1]) {
    T.skin(b + LEG + e, [[0, .02, 0, .09, .095, cloth], [0, -.42, 0, .078, .082, cloth], [0, -.72, 0, .062, .066, cloth], [0, -.76, 0, .045, .05, 0xc9cac7]], 6);
    T.box(b + LEG + e, RUBBER, 0, -.8, .045, .088, .075, .26);
    const wide = robe ? .115 : .062;
    T.skin(b + ARM + e, [[0, .04, 0, .065, .068, cloth], [0, -.26, 0, .062, .066, cloth], [0, -.47, 0, .05, wide, cloth]], 6);
    T.skin(b + ARM + e, [[0, -.45, 0, .026, .03, SKIN[i % SKIN.length]], [0, -.53, .005, .032, .022, SKIN[i % SKIN.length]], [0, -.62, .01, .018, .014, SKIN[i % SKIN.length]]], 5);
  }
  TOOLS[tool]?.(T, b + TOOL);
}

/** What is held, its bone in the right palm, hanging down along -y */
const TOOLS = {
  // the wooden bell is carried in the left hand: it hangs on the bone of the tool in front of the chest, the stick is moved with the right arm
  moktak(T, b) {
    T.skin(b, [[0, -.07, 0, .02, .02, WOOD], [0, -.055, 0, .06, .055, WOOD], [0, 0, 0, .078, .07, WOOD], [0, .055, 0, .06, .055, WOOD], [0, .07, 0, .02, .02, WOOD]], 8);
    T.box(b, 0x2c1a0e, 0, -.01, .066, .1, .012, .02);
    T.box(b, WOOD, .1, 0, 0, .1, .03, .035);
  },
  broom(T, b) {
    T.skin(b, [[0, .55, 0, .013, .013, BAMBOO], [0, -.62, 0, .015, .015, BAMBOO]], 5);
    T.skin(b, [[0, -.55, 0, .03, .03, TWIG], [0, -.8, .02, .07, .05, TWIG], [0, -1.12, .06, .19, .055, TWIG]], 7);
  },
  shovel(T, b) {
    T.skin(b, [[0, .5, 0, .015, .015, BAMBOO], [0, -.7, 0, .015, .015, BAMBOO]], 5);
    T.box(b, 0x3b5a80, 0, -.88, .03, .56, .38, .025);
  },
};
export const size = i => .94 + .09 * hash(i, 5, 61);
