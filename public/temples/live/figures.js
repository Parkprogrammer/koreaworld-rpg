// The monks as stiff parts of one mesh (public/visit/rig.js), one draw call for all of them. Shaved heads; in the yard at work a grey jacket and trousers, at the
// round, the instruments and the services the long grey robe with the outer robe over the left shoulder, brown in the Jogye Order, red in the Taego Order.
// Nobody in particular. ESTIMATED: bodies of 1.6 to 1.75 m, exact cut and colours.
import { hash } from '../../nature/kit.js';

export const BONES = 8; // body, two legs, two upper arms, two forearms, what is held
export const [LEG, ARM, FORE, TOOL] = [1, 3, 5, 7];
export const HIP = .84;
export const SHOULDER = 1.35;
export const SIDE = .148; // of the shoulders from the middle
export const [UPPER, LOWER] = [.27, .27]; // to the elbow, on to the palm

const SKIN = [0xd9aa86, 0xcb9a76, 0xc08d69];
const SHAVED = [0xbd9a80, 0xb18c70, 0xa78065]; // the scalp is a little greyer than the face
const LIPS = 0xb07a66;
const ROBE = 0x85888a;
const WORK = [0x74787b, 0x7c8081, 0x6b7073];
const OUTER = { jogye: 0x4e3020, taego: 0x82281f };
const [WOOD, BAMBOO, TWIG, RUBBER, WOOL, BROW] = [0x8a5a2f, 0xb9a067, 0x7a6142, 0xd2d3cf, 0x5d6063, 0x3a2e27];

function head(T, b, i, winter, sides) {
  const skin = SKIN[i % SKIN.length];
  const scalp = SHAVED[i % SHAVED.length];
  T.skin(b, [[0, 1.36, -.008, .053, .056, skin], [0, 1.455, .002, .05, .054, skin]], sides - 2);
  // chin, mouth, cheeks, temples, crown: the face is flatter than the back of the head
  T.skin(b, [[0, 1.44, .026, .016, .022, skin], [0, 1.455, .022, .044, .054, skin], [0, 1.49, .014, .061, .075, skin], [0, 1.535, .006, .071, .087, skin], [0, 1.58, .001, .075, .094, skin],
    [0, 1.62, -.004, .0745, .094, scalp], [0, 1.655, -.008, .065, .083, scalp], [0, 1.682, -.01, .042, .056, scalp], [0, 1.692, -.011, .008, .01, scalp]], sides);
  for (const e of [-1, 1]) {
    T.skin(b, [[e * .072, 1.512, -.004, .008, .013, skin], [e * .079, 1.545, -.006, .009, .02, skin], [e * .077, 1.572, -.008, .006, .013, skin]], 5);
    T.box(b, BROW, e * .029, 1.572, .0845, .026, .005, .008, { ry: e * .32 });
    T.box(b, 0x2a201b, e * .029, 1.556, .0835, .02, .006, .008, { ry: e * .32 });
  }
  T.skin(b, [[0, 1.518, .094, .013, .011, skin], [0, 1.53, .092, .011, .011, skin], [0, 1.565, .087, .006, .006, skin]], 5); // nose
  T.box(b, LIPS, 0, 1.492, .0855, .034, .007, .008);
  if (winter) T.skin(b, [[0, 1.592, -.002, .083, .102, WOOL], [0, 1.615, -.004, .085, .104, WOOL], [0, 1.655, -.008, .078, .096, WOOL], [0, 1.69, -.011, .053, .066, WOOL], [0, 1.706, -.012, .008, .01, WOOL]], sides);
}

function arm(T, b, e, i, cloth, robe, sides) {
  const skin = SKIN[i % SKIN.length];
  T.skin(b + ARM + e, [[0, .045, 0, .03, .035, cloth], [0, .025, 0, .058, .062, cloth], [0, -.12, 0, .053, .057, cloth], [0, -UPPER, 0, .05, .053, cloth], [0, -UPPER - .03, 0, .03, .03, cloth]], sides - 4);
  // the sleeve of the robe hangs down wide from the wrist
  const wrist = robe ? [[0, -.12, .01, .052, .085, cloth], [0, -.205, .022, .046, .125, cloth]] : [[0, -.12, 0, .045, .047, cloth], [0, -.205, 0, .04, .043, cloth]];
  T.skin(b + FORE + e, [[0, .035, 0, .028, .028, cloth], [0, .01, 0, .05, .053, cloth], ...wrist, [0, -.2, 0, .024, .026, cloth]], sides - 4);
  T.skin(b + FORE + e, [[0, -.19, 0, .022, .026, skin], [0, -.235, 0, .021, .034, skin], [0, -.285, .003, .017, .037, skin], [0, -.34, .008, .013, .026, skin], [0, -.352, .009, .004, .008, skin]], 6);
}

/** dress: 'robe' | 'work'. tool: '' | 'moktak' | 'broom' | 'shovel'. low: fewer sides for a weak phone */
export function monk(T, b, i, { dress, tool = '', winter = false, sect = 'jogye', low = false }) {
  const sides = low ? 8 : 11;
  const robe = dress === 'robe';
  const cloth = robe ? ROBE : WORK[i % WORK.length];
  const neck = [[0, 1.33, -.004, .15, .092, cloth], [0, 1.375, -.01, .1, .075, cloth], [0, 1.415, -.012, .058, .062, cloth], [0, 1.42, -.012, .045, .048, 0xc9cac7]];
  if (robe) {
    T.skin(b, [[0, .09, 0, .235, .19, cloth], [0, .45, 0, .205, .165, cloth], [0, .85, 0, .172, .135, cloth], [0, 1.05, 0, .172, .125, cloth], [0, 1.22, 0, .182, .118, cloth], ...neck], sides);
    const brown = OUTER[sect];
    // the outer robe goes under the right arm and over the left shoulder
    T.skin(b, [[.004, .27, .002, .226, .184, brown], [.004, .6, .002, .2, .16, brown], [.004, .9, .002, .181, .143, brown], [.008, 1.08, .002, .182, .135, brown], [.012, 1.15, .002, .18, .126, brown]], sides);
    T.skin(b, [[-.08, 1.1, .118, .085, .016, brown], [.03, 1.2, .122, .075, .016, brown], [.1, 1.3, .092, .062, .018, brown], [.125, 1.372, .03, .055, .02, brown], [.12, 1.375, -.045, .055, .02, brown], [.08, 1.27, -.112, .075, .016, brown], [-.03, 1.12, -.128, .09, .016, brown]], 6, false);
  } else {
    T.skin(b, [[0, .7, 0, .178, .135, cloth], [0, .78, 0, .18, .137, cloth], [0, .95, 0, .165, .125, cloth], [0, 1.2, 0, .178, .116, cloth], ...neck], sides);
    T.skin(b, [[-.075, .72, .137, .012, .004, 0x5f6365], [-.03, 1, .125, .012, .004, 0x5f6365], [.012, 1.36, .078, .012, .004, 0x5f6365]], 4, false); // the edge of the jacket
  }
  head(T, b, i, winter, sides);
  for (const e of [0, 1]) {
    T.skin(b + LEG + e, [[0, .03, 0, .085, .095, cloth], [0, -.38, 0, .075, .08, cloth], [0, -.66, .002, .07, .074, cloth], [0, -.715, .002, .047, .05, cloth], [0, -.76, .002, .042, .046, 0xc9cac7]], sides - 4);
    T.skin(b + LEG + e, [[0, -.795, -.075, .028, .03, RUBBER], [0, -.8, -.05, .042, .042, RUBBER], [0, -.808, .03, .045, .034, RUBBER], [0, -.812, .11, .047, .029, RUBBER], [0, -.816, .165, .032, .021, RUBBER], [0, -.818, .18, .006, .008, RUBBER]], 7, false);
    arm(T, b, e, i, cloth, robe, sides);
  }
  TOOLS[tool]?.(T, b + TOOL);
}

/** What is held, its bone in the palm */
const TOOLS = {
  // the wooden bell on its handle in the left hand, its slit away from the monk
  moktak(T, b) {
    T.skin(b, [[0, -.066, 0, .012, .012, WOOD], [0, -.05, 0, .046, .043, WOOD], [0, -.015, 0, .067, .062, WOOD], [0, .02, 0, .065, .06, WOOD], [0, .052, 0, .04, .038, WOOD], [0, .064, 0, .01, .01, WOOD]], 11);
    T.box(b, 0x2c1a0e, 0, -.012, .057, .08, .008, .014);
    T.skin(b, [[0, 0, -.05, .02, .012, WOOD], [0, -.004, -.1, .022, .012, WOOD], [0, 0, -.135, .012, .01, WOOD]], 6, false);
  },
  broom(T, b) {
    T.skin(b, [[0, .3, 0, .013, .013, BAMBOO], [0, -.75, 0, .015, .015, BAMBOO]], 6);
    T.skin(b, [[0, -.66, 0, .02, .02, TWIG], [0, -.72, 0, .034, .032, TWIG], [0, -.95, .015, .075, .045, TWIG], [0, -1.22, .05, .17, .05, TWIG], [0, -1.24, .05, .165, .04, TWIG]], 9);
  },
  shovel(T, b) {
    T.skin(b, [[0, .3, 0, .015, .015, BAMBOO], [0, -.85, 0, .015, .015, BAMBOO]], 6);
    T.box(b, 0x3b5a80, 0, -1.03, .03, .56, .38, .025);
  },
};
export const size = i => .94 + .09 * hash(i, 5, 61);
