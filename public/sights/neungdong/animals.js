import { finish } from './finish.js';
import { profile } from './profile.js';
import { indexCorners } from './indexed.js';
// Local joint coordinates, +Z towards the nose. One skeleton for all the animals.
// The body proportions, walks and social spacing are estimates.
import { sculpt } from '../../nature/kit.js';
import { outside, track } from './plan.js';

const black = [0.105, 0.085, 0.082],
  white = [0.97, 0.92, 0.81],
  chestnut = [0.65, 0.31, 0.16],
  tan = [0.8, 0.64, 0.43],
  dark = [0.29, 0.2, 0.15];
const grey = [0.48, 0.47, 0.46],
  sides = [-1, 1];
const { sin, cos, PI, abs, max } = Math;

function buildAnimal(rig, pen, index) {
  const { kind } = pen,
    { joint, ball, rod, S, body, drop } = rig;
  const root = joint(null, 0, 0, 0),
    legs = [];
  let head,
    tail,
    trunk,
    tip,
    ears = [];
  // A soft contact patch stays on the slope even when shadows are disabled.
  const patch = {
    elephant: [1.1, 1.94],
    bear: [0.54, 0.94],
    fox: [0.26, 0.5],
    pony: [0.46, 0.98],
    alpaca: [0.43, 0.88],
    meerkat: [0.45, 0.52],
    kangaroo: [0.48, 0.78],
  }[kind];
  const shade = patch && joint(root, 0, 0, 0);
  if (shade) {
    rig.shadow(...patch, ['pony', 'alpaca', 'kangaroo'].includes(kind));
    rig.use(root);
  }
  const eyes = (w, h, z, r) => {
    for (const s of sides) {
      ball(s * w, h, z, r, r * 1.1, r, black, 4);
      ball(s * w, h + r * 0.35, z + r * 0.83, r * 0.32, r * 0.32, r * 0.32, white, 3);
    }
  };
  function leg(x, y, z, r, col, foot = col) {
    const pivot = joint(root, x, y, z);
    const bend = (z < 0 ? 1 : -1) * r * (kind === 'bear' ? 0.32 : 0.77);
    drop(
      [
        [r * 1.84, 0, 0],
        [r * 0.67, 0, r * 1.39, r * 1.74],
        [-y * 0.24, bend * 0.45, r * 1.23, r * 1.33],
        [-y * 0.46, bend * 0.68, r * 0.78, r * 0.92],
        [-y * 0.63, -bend * 0.49, r * 0.74, r * 0.85],
        [-y * 0.76, -bend * 0.44, r * 0.55, r * 0.68],
        [-y + r * 0.41, 0, r * 0.586, r * 0.65, kind === 'fox' ? black : col],
        [-y, 0, 0, 0, foot],
      ],
      col,
      8,
    );
    ball(0, -y + r * 0.44, 0.025, r * 0.82, r * 0.47, r, foot, 6);
    legs.push(pivot);
  }
  function ear(x, y, z, w, h, d, col) {
    ears.push(joint(head, x, y, z));
    ball(0, 0, 0, w, h, d, col, 6);
  }
  if (kind === 'elephant') {
    const folds = [0.39, 0.365, 0.36],
      nails = [0.64, 0.55, 0.47],
      ivory = [0.92, 0.845, 0.68];
    body(
      [
        [-1.65, 1.65, 0],
        [-1.57, 1.62, 0.36, 0.51],
        [-1.34, 1.62, 0.62, 0.77],
        [-0.95, 1.68, 0.77, 0.93],
        [-0.44, 1.7, 0.84, 1.03],
        [0.1, 1.69, 0.86, 1.04],
        [0.63, 1.68, 0.78, 0.96],
        [1.02, 1.74, 0.64, 0.78],
        [1.35, 1.85, 0.44, 0.54],
        [1.61, 1.94, 0],
      ],
      grey,
      20,
    );
    for (const s of sides)
      for (const f of sides) {
        const front = f > 0;
        legs.push(joint(root, s * 0.366, 1.65, front ? 0.788 : -0.989));
        const knee = front ? -0.058 : 0.086;
        drop(
          [
            [0.52, -0.04, 0],
            [0.32, -0.04, 0.22, 0.27],
            [0.05, 0, 0.322, 0.391],
            [-0.33, 0, 0.314, 0.36],
            [-0.64, knee, 0.256, 0.273],
            [-0.81, knee, 0.266, 0.28],
            [-0.87, knee, 0.25, 0.26],
            [-1.2, -0.04, 0.219, 0.233],
            [-1.35, -0.024, 0.227, 0.225],
            [-1.41, 0, 0.22, 0.234, folds],
            [-1.54, 0.016, 0.26, 0.272],
            [-1.65, 0.022, 0.26, 0.284, folds],
            [-1.65, 0.022, 0],
          ],
          grey,
          12,
        );
        for (const a of [-0.8, -0.25, 0.3, 0.85]) ball(0.222 * sin(a), -1.588, 0.02 + 0.247 * cos(a), 0.063, 0.074, 0.058, nails, 6);
      }
    tail = joint(root, 0, 1.99, -1.556);
    drop(
      [
        [0, 0, 0.05],
        [-0.34, -0.16, 0.04],
        [-1.17, -0.21, 0.026],
        [-1.27, -0.222, 0.059, 0.06, black],
        [-1.49, -0.26, 0, 0, black],
      ],
      grey,
      6,
    );
    head = joint(root, 0, 2.04, 1.315);
    body(
      [
        [-0.49, 0, 0],
        [-0.31, 0.03, 0.48, 0.565],
        [0.01, 0.095, 0.568, 0.694],
        [0.26, 0.12, 0.53, 0.676],
        [0.43, 0.103, 0.46, 0.598],
        [0.6, 0.055, 0.35, 0.44],
        [0.76, 0.028, 0.236, 0.322],
        [0.84, -0.07, 0],
      ],
      grey,
      18,
    );
    for (const s of sides) {
      rig.use(head);
      // Twin domes, temple, brow, inset eye, and the fleshy sheath over the tusk.
      ball(0.168 * s, 0.52, 0.221, 0.29, 0.278, 0.34, grey, 12);
      ball(0.398 * s, 0.035, 0.476, 0.123, 0.107, 0.128, folds, 9);
      ball(0.409 * s, 0.11, 0.47, 0.138, 0.073, 0.145, grey, 9);
      ball(0.452 * s, 0.035, 0.552, 0.041, 0.033, 0.042, black, 8);
      ball(0.476 * s, 0.046, 0.58, 0.009, 0.009, 0.009, white, 5);
      ball(s * 0.233, -0.302, 0.513, 0.158, 0.239, 0.197, grey, 10);
      body(
        [
          [0.565, -0.327, 0.092],
          [0.754, -0.491, 0.071],
          [0.978, -0.577, 0.051],
          [1.139, -0.588, 0.028],
          [1.295, -0.532, 0],
        ],
        ivory,
        9,
        s * 0.298,
      );
      ears.push(joint(head, 0.435 * s, 0.066, 0.069));
      // Fold the rim back at the top, cup the pinna and taper the lower lobe.
      const outline = [
        [0.005, 0.48, 0],
        [0.194, 0.56, -0.035],
        [0.435, 0.524, -0.12],
        [0.603, 0.405, -0.19],
        [0.657, 0.19, -0.23],
        [0.6, 0.016, -0.172],
        [0.53, -0.181, -0.12],
        [0.403, -0.408, -0.09],
        [0.31, -0.584, -0.024],
        [0.19, -0.627, 0.008],
        [0.064, -0.483, 0.02],
        [0, -0.218, 0],
      ];
      const rim = outline.map(([u, v, w]) => [s * u, v, w]);
      const inside = rim.map(([u, v, w]) => [u * 0.84 + s * 0.043, v * 0.84, w + 0.044]);
      for (let i = 0; i < rim.length; i++) {
        const k = (i + 1) % rim.length,
          a = s > 0 ? k : i,
          b = s > 0 ? i : k;
        S.quad(rim[a], rim[b], inside[b], inside[a], i < 3 ? grey : folds);
        S.tri(inside[a], inside[b], [s * 0.237, 0.076, 0.003], [0.46, 0.414, 0.405]);
        S.tri(rim[b], rim[a], [s * 0.28, 0.04, -0.168], folds);
      }
    }
    trunk = joint(head, 0, -0.129, 0.716);
    drop(
      [
        [0.47, -0.224, 0],
        [0.39, -0.154, 0.148, 0.17],
        [0.25, -0.026, 0.24, 0.22],
        [0.022, 0.006, 0.226, 0.226],
        [-0.249, 0.061, 0.193, 0.197],
        [-0.59, 0.115, 0.163, 0.17],
        [-0.81, 0.125, 0.14, 0.151],
        [-0.913, 0.113, 0.134, 0.143],
        [-0.97, 0.113, 0],
      ],
      grey,
      14,
    );
    tip = joint(trunk, 0, -0.87, 0.124);
    drop(
      [
        [0.116, 0, 0],
        [0.064, 0, 0.139, 0.145],
        [-0.136, -0.03, 0.129, 0.133],
        [-0.407, -0.048, 0.111, 0.115],
        [-0.628, -0.027, 0.092, 0.114],
        [-0.736, 0.032, 0.087, 0.118],
        [-0.809, 0.106, 0.079, 0.079],
        [-0.831, 0.122, 0],
      ],
      grey,
      12,
    );
    body(
      [
        [0.03, -0.731, 0],
        [0.072, -0.731, 0.083, 0.087],
        [0.171, -0.705, 0.079, 0.082],
        [0.236, -0.651, 0.078, 0.08],
        [0.274, -0.615, 0.057, 0.069, folds],
        [0.276, -0.61, 0, 0, folds],
      ],
      grey,
      10,
    );
    for (const s of sides) ball(s * 0.03, -0.607, 0.274, 0.019, 0.026, 0.013, black, 5);
  } else if (kind === 'seal' || kind === 'otter') {
    const seal = kind === 'seal',
      fur = seal ? [0.57, 0.59, 0.58] : [0.36, 0.24, 0.17];
    body(
      [
        [-0.92, 0, 0],
        [-0.77, 0, 0.136, 0.117],
        [-0.53, 0, 0.254, 0.238],
        [-0.12, 0, 0.342, 0.326],
        [0.19, 0, 0.326, 0.306],
        [0.43, 0.04, 0.234, 0.221],
        [0.63, 0.107, 0.201, 0.194],
        [0.75, 0.11, 0],
      ],
      fur,
      12,
    );
    ball(0, -0.11, 0.25, 0.3, 0.235, 0.54, seal ? [0.79, 0.79, 0.74] : tan, 9);
    for (const s of sides) {
      body(
        [
          [-0.152, -0.075, 0],
          [-0.098, -0.062, 0.113, 0.044],
          [0.106, -0.032, 0.125, 0.064],
          [0.29, 0, 0.088, 0.08],
          [0.32, 0, 0],
        ],
        fur,
        7,
        s * 0.337,
      );
      if (!seal) ball(s * 0.193, 0.201, 0.646, 0.061, 0.064, 0.052, fur, 7);
    }
    tail = joint(root, 0, 0, -0.64);
    if (seal) for (const s of sides) ball(0.115 * s, 0, -0.29, 0.112, 0.057, 0.29, grey, 6);
    else rod([0, 0, 0], [0, 0, -0.83], 0.14, 0.02, fur);
    head = joint(root, 0, 0.133, 0.54);
    ball(0, 0.08, 0.12, 0.245, 0.246, 0.29, fur, 9);
    ball(0, 0.04, 0.34, 0.176, 0.109, 0.115, white, 7);
    ball(0, 0.095, 0.434, 0.057, 0.041, 0.04, black, 5);
    eyes(0.15, 0.146, 0.321, 0.042);
    for (const s of sides) for (let i = 0; i < 3; i++) rod([s * 0.09, 0.04, 0.41], [s * 0.3, 0.03 * i, 0.45], 0.007, 0.002, white, 3);
  } else if (kind === 'gibbon') {
    const silver = [0.65, 0.65, 0.625];
    drop(
      [
        [0.4, 0, 0],
        [0.295, 0, 0.207, 0.139],
        [0.19, 0, 0.173, 0.162],
        [-0.044, -0.031, 0.139, 0.11],
        [-0.163, -0.04, 0.173, 0.14],
        [-0.25, -0.04, 0],
      ],
      silver,
      10,
    );
    for (const s of sides) {
      rig.use(root);
      rod([s * 0.12, 0.265, 0], [s * 0.24, 0.61, 0.01], 0.076, 0.059, silver);
      rod([s * 0.24, 0.61, 0.01], [s * 0.32, 0.945, 0], 0.057, 0.04, silver);
      ball(s * 0.32, 0.945, 0, 0.061, 0.077, 0.074, black, 5);
      const p = joint(root, s * 0.097, -0.15, 0);
      rod([0, 0, 0], [0, -0.215, 0.124], 0.088, 0.06, silver);
      rod([0, -0.215, 0.124], [0, -0.48, -0.025], 0.06, 0.035, silver);
      ball(0, -0.48, 0.013, 0.047, 0.043, 0.105, black, 5);
      legs.push(p);
    }
    head = joint(root, 0, 0.37, 0);
    ball(0, 0.07, 0, 0.17, 0.19, 0.16, silver, 9);
    ball(0, 0.067, 0.108, 0.128, 0.134, 0.075, black, 8);
    ball(0, 0.112, 0.16, 0.104, 0.029, 0.03, white, 6);
    ball(0, 0.019, 0.184, 0.076, 0.048, 0.036, [0.285, 0.249, 0.22], 7);
    ball(0, 0.05, 0.204, 0.036, 0.024, 0.021, black, 6);
    for (const s of sides) ball(s * 0.058, 0.08, 0.18, 0.032, 0.026, 0.014, [0.48, 0.365, 0.215], 6);
    eyes(0.058, 0.083, 0.192, 0.019);
  } else if (kind === 'meerkat' || kind === 'kangaroo') {
    const roo = kind === 'kangaroo',
      fur = roo ? chestnut : tan;
    drop(
      [
        [1.53, 0.123, 0],
        [1.39, 0.094, 0.124, 0.139],
        [1.19, 0.05, 0.178, 0.192],
        [1.014, 0.02, 0.217, 0.222],
        [0.76, -0.033, 0.26, 0.268],
        [0.54, -0.085, 0.298, 0.29],
        [0.37, -0.115, 0.219, 0.208],
        [0.28, -0.132, 0],
      ],
      fur,
      10,
    );
    ball(0, 0.81, 0.104, 0.186, 0.395, 0.156, white, 9);

    for (const s of sides) {
      if (roo) {
        drop(
          [
            [0.86, -0.12, 0],
            [0.657, -0.066, 0.153, 0.246],
            [0.484, 0.014, 0.162, 0.245],
            [0.322, 0.092, 0.098, 0.133],
            [0.23, 0.108, 0],
          ],
          fur,
          9,
          s * 0.201,
        );
        rod([s * 0.2, 0.41, 0.056], [s * 0.2, 0.085, -0.18], 0.084, 0.054, fur);
        ball(s * 0.2, 0.055, 0.07, 0.079, 0.06, roo ? 0.31 : 0.18, dark, 6);
      } else {
        drop(
          [
            [0.69, -0.105, 0],
            [0.52, -0.048, 0.109, 0.164],
            [0.34, -0.018, 0.107, 0.122],
            [0.16, -0.086, 0.062, 0.074],
            [0.046, -0.024, 0.046, 0.051],
            [0, 0.015, 0],
          ],
          fur,
          8,
          s * 0.145,
        );
        ball(s * 0.145, 0.046, 0.053, 0.071, 0.048, 0.145, dark, 7);
      }
      rod([s * 0.157, 1.11, 0.14], [s * 0.18, 0.92, 0.36], 0.073, 0.05, fur);
      rod([s * 0.18, 0.92, 0.36], [s * 0.145, 0.82, 0.37], 0.05, 0.026, dark);
    }
    tail = joint(root, 0, 0.48, -0.14);
    rod([0, 0, 0], [0, -0.37, -0.51], roo ? 0.164 : 0.08, 0.073, fur);
    rod([0, -0.37, -0.51], [0, -0.44, roo ? -1.27 : -0.93], 0.075, 0.022, fur);
    head = joint(root, 0, 1.45, 0.12);
    ball(0, 0.04, 0.07, roo ? 0.155 : 0.201, roo ? 0.16 : 0.181, 0.19, fur, 10);
    ball(0, 0.008, 0.236, 0.1, 0.085, 0.14, tan, 6);
    ball(0, 0.03, 0.35, 0.061, 0.048, 0.05, black, 5);
    for (const s of sides) {
      rig.use(head);
      if (!roo) ball(0.105 * s, 0.073, 0.196, 0.079, 0.067, 0.055, dark, 6);
      ear((roo ? 0.102 : 0.174) * s, roo ? 0.17 : 0.115, -0.009, 0.054, roo ? 0.166 : 0.062, 0.043, roo ? fur : dark);
    }
    rig.use(head);
    eyes(0.095, 0.085, roo ? 0.206 : 0.244, 0.027);
  } else {
    const pony = kind === 'pony',
      camel = kind === 'alpaca',
      fox = kind === 'fox',
      bear = kind === 'bear';
    const fur = fox ? [0.82, 0.36, 0.115] : bear ? [0.16, 0.135, 0.12] : pony ? chestnut : index ? tan : white;
    const h = fox ? 0.36 : bear ? 0.74 : pony ? 0.81 : 0.93,
      r = fox ? 0.145 : bear ? 0.426 : pony ? 0.326 : 0.31,
      length = fox ? 0.39 : bear ? 0.74 : pony ? 0.74 : 0.62;
    body(
      [
        [-1, 0, 0, 0],
        [-0.88, 0.025, 0.68, 0.78],
        [-0.62, 0.053, 0.94, 1.05],
        [-0.22, -0.054, 1, 1.04],
        [0.17, -0.07, 1, 1.03],
        [0.57, 0.035, 0.94, 1.075],
        [0.84, 0.12, 0.76, 0.91],
        [1, 0.13, 0, 0],
      ].map(([z, y, w, d]) => [z * length, h + y * r, w * r, d * r]),
      fur,
      12,
    );
    if (fox) ball(0, h - 0.058, 0.191, 0.12, 0.12, 0.182, white, 9);
    if (bear) {
      ball(0, h + 0.105, 0.32, 0.39, 0.42, 0.45, fur, 9);
      for (const s of sides) rod([s * 0.23, h + 0.076, 0.624], [0, h - 0.11, 0.723], 0.054, 0.056, white);
    }
    if (camel) for (let j = 0; j < 6; j++) ball(0, h + 0.135, -0.41 + j * 0.164, 0.275, 0.206, 0.194, fur, 7);
    for (const s of sides)
      for (const f of sides) leg(s * r * 0.56, h * 0.91, length * 0.61 * f, r * (bear ? 0.343 : 0.245), fur, black);
    tail = joint(root, 0, h + 0.062, -length * 0.84);
    if (fox) {
      body(
        [
          [-0.71, -0.161, 0],
          [-0.576, -0.199, 0.068, 0.077, white],
          [-0.482, -0.202, 0.102, 0.114, white],
          [-0.319, -0.136, 0.116, 0.123],
          [-0.118, -0.024, 0.082, 0.091],
          [0.054, 0, 0],
        ],
        fur,
        9,
      );
    } else if (pony)
      drop(
        [
          [0.114, 0, 0],
          [0.061, -0.065, 0.072, 0.115],
          [-0.125, -0.158, 0.089, 0.106],
          [-0.393, -0.199, 0.113, 0.092],
          [-0.66, -0.181, 0.076, 0.053],
          [-0.743, -0.166, 0],
        ],
        dark,
        9,
      );
    else ball(0, 0, -0.04, 0.066, 0.104, 0.091, fur, 6);
    head = joint(root, 0, h + 0.05, length * 0.56);
    const neck = camel ? 0.684 : pony ? 0.407 : fox ? 0.132 : 0.22,
      fwd = camel ? 0.24 : pony ? 0.3 : fox ? 0.183 : 0.38;
    const w = fox ? 0.118 : bear ? 0.248 : pony ? 0.154 : 0.147;
    drop(
      [
        [neck + w * 0.42, fwd, 0],
        [neck, fwd, w * 0.86, w],
        [neck * 0.78, fwd * 0.81, w * 0.95, w * 1.11],
        [neck * 0.39, fwd * 0.47, r * 0.647, r * 0.731],
        [0, 0, r * 0.83, r * 0.92],
        [-r * 0.75, 0, 0],
      ],
      fur,
      10,
    );
    if (pony)
      drop(
        [
          [neck + 0.156, fwd - 0.054, 0],
          [neck + 0.089, fwd - 0.128, 0.092, 0.093],
          [neck * 0.692, fwd * 0.5 - 0.09, 0.085, 0.139],
          [0.138, -0.172, 0.063, 0.143],
          [0.05, -0.24, 0],
        ],
        dark,
        9,
      );

    const muzzle = pony ? [0.343, 0.229, 0.174] : fox || camel ? white : [0.665, 0.464, 0.308];
    body(
      [
        [-1.05, 0.05, 0, 0],
        [-0.48, 0.015, 0.883, 0.941],
        [0.114, 0, 1, 1],
        [0.681, -0.078, 0.855, 0.835],
        [1.11, -0.24, 0.574, 0.546],
        [1.63, -0.36, 0.494, 0.441, muzzle],
        [2, -0.37, 0.392, 0.351, muzzle],
        [2.103, -0.39, 0, 0, muzzle],
      ].map(([z, y, a, b, c]) => [fwd + w * z, neck + w * (y - (pony ? 0.42 * Math.max(0, z - 0.52) : 0)), w * a, w * b, c]),
      fur,
      10,
    );
    if (!pony) ball(0, neck - w * 0.238, fwd + w * 2, w * 0.303, w * 0.206, w * 0.195, black, 7);
    if (camel) ball(0, neck + 0.112, fwd + 0.049, 0.136, 0.088, 0.122, fur, 9);
    for (const s of sides) {
      rig.use(head);
      if (pony) ball(s * w * 0.286, neck - w * 0.844, fwd + w * 1.951, 0.024, 0.023, 0.022, black, 6);
      if (bear) {
        ear(w * 0.708 * s, neck + w * 0.81, fwd - w * 0.245, w * 0.39, w * 0.414, w * 0.213, fur);
        ball(0, 0.011, 0.03, 0.063, 0.061, 0.028, dark, 7);
      } else {
        ears.push(joint(head, s * w * 0.665, neck + w * 0.61, fwd - w * 0.106));
        drop(
          [
            [w * 1.149, -0.038, 0],
            [w * 0.58, -0.02, w * 0.306, w * 0.188],
            [w * 0.113, 0, w * 0.389, w * 0.264],
            [-w * 0.2, 0, 0],
          ],
          fox ? black : fur,
          7,
        );
        S.tri([-w * 0.272, 0, w * 0.238], [w * 0.272, 0, w * 0.238], [0, w * 0.91, 0], [0.687, 0.437, 0.354]);
      }
    }
    // Eyes sit in the same local frame as the rotating head.
    rig.use(head);
    eyes(w * 0.736, neck + w * 0.086, fwd + w * 0.756, w * 0.134);
  }
  const size = (kind === 'meerkat' ? 0.24 : kind === 'otter' ? 0.5 : kind === 'kangaroo' ? 0.87 : 1) * (index === 1 ? 0.89 : 1);
  return {
    pen,
    root,
    pose(t) {
      const phase = t + index * 3.1 + (pen.x % 7),
        path = track(pen, index, t),
        swim = kind === 'seal' || kind === 'otter';
      const stand = kind === 'meerkat' || kind === 'gibbon';
      const [x, z] = pen.at(
        stand ? (index - (pen.count - 1) / 2) * 1.17 : path.u,
        kind === 'gibbon' ? (index - 0.5) * pen.b * 0.51 : stand ? 0 : path.v,
      );
      const step = path.travel * (kind === 'elephant' ? 2.8 : kind === 'fox' ? 6.6 : 4.3);
      const hop = kind === 'kangaroo' ? abs(sin(step)) * 0.29 * path.speed : 0;
      root.position.set(
        x,
        pen.level(x, z) +
          (swim ? (kind === 'otter' ? -0.018 : -0.053) + 0.033 * sin(phase * 2) : kind === 'gibbon' ? 3.45 - 0.945 * size : hop),
        z,
      );
      root.rotation.y = pen.yaw + (kind === 'gibbon' ? 0 : stand ? 0.3 * sin(phase) : path.angle);
      if (shade) shade.position.y = (0.016 - hop) / size;
      root.rotation.order = 'YXZ';
      const c = Math.cos(root.rotation.y),
        s = sin(root.rotation.y);
      root.rotation.x = swim ? 0.09 * sin(phase * 2) : -Math.atan(s * pen.dx + c * pen.dz);
      root.rotation.z = Math.atan(c * pen.dx - s * pen.dz);
      for (let i = 0; i < legs.length; i++)
        legs[i].rotation.x =
          kind === 'gibbon'
            ? 0.52 * sin(phase * 2 + i * PI)
            : (kind === 'elephant' ? 0.135 : 0.244) * path.speed * sin(step + (i === 1 || i === 2 ? PI : 0));
      head.rotation.y = (kind === 'elephant' ? 0.23 : 0.31) * sin(phase * 1.24);
      head.rotation.x = kind === 'alpaca' || kind === 'pony' ? 0.98 * max(0, sin(phase * 0.48)) ** 3 : 0.077 * sin(phase * 1.44);
      if (tail) tail.rotation.y = (swim ? 0.41 : 0.23) * sin(phase * 2.7);
      if (trunk) {
        trunk.rotation.x = 0.113 * sin(phase);
        tip.rotation.x = -0.16 + 0.23 * sin(phase * 1.5);
      }
      for (let i = 0; i < ears.length; i++) ears[i].rotation.y = (i ? 1 : -1) * (0.34 + 0.23 * sin(phase * 2.2));
      root.scale.setScalar(size);
    },
  };
}

// Each vertex is in the frame of one joint. Identity inverse binds preserve those local coordinates.
export function animals(T, pens) {
  const S = sculpt(),
    nodes = [],
    ranges = [],
    roots = [];
  function use(node) {
    ranges.push([S.tris * 3, nodes.indexOf(node)]);
  }
  const shadows = [];
  const rig = {
    S,
    body: (...args) => profile(S, false, ...args),
    drop: (...args) => profile(S, true, ...args),
    shadow(width, length, grass) {
      const point = (i) => [width * sin((i * PI) / 8), 0, length * cos((i * PI) / 8)];
      shadows.push(S.tris * 3);
      for (let i = 0; i < 16; i++) S.tri([0, 0, 0], point(i), point(i + 1), grass ? [0.57, 0.66, 0.33] : [0.79, 0.68, 0.5]);
    },
    use,
    joint(parent, x, y, z) {
      const node = new T.Object3D();
      node.position.set(x, y, z);
      if (parent) parent.add(node);
      else roots.push(node);
      nodes.push(node);
      use(node);
      return node;
    },
    ball(x, y, z, a, b, c, col, sides = 7) {
      S.rock(x, y, z, a, b, c, col, { sides, rows: sides >= 10 ? 7 : sides >= 7 ? 4 : 2, rough: 0, sunk: 0.5, smooth: true });
    },
    rod(p, q, a, b, col, n = 6) {
      S.bar(p, q, a, b, n, col, 1);
    },
  };
  const coats = [];
  const herd = pens.flatMap((p) =>
    Array.from({ length: p.count }, (_, i) => {
      const a = buildAnimal(rig, p, i);
      coats.push([S.tris * 3, p.kind === 'elephant' ? 3 : p.kind === 'seal' ? 2 : 1]);
      return a;
    }),
  );
  const { p, v, c, n } = S.done(),
    g = new T.BufferGeometry();
  let corner = 0;
  for (const [end, coat] of coats) for (; corner < end; corner++) c[corner * 4 + 3] = coat;
  for (const start of shadows) for (let i = start; i < start + 48; i++) c[4 * i + 3] = (i - start) % 3 === 0 ? 10 : 20;
  const indices = new Uint8Array(n * 4),
    weights = new Uint8Array(n * 4);
  for (let k = 0; k < ranges.length; k++)
    for (let i = ranges[k][0]; i < (ranges[k + 1]?.[0] ?? n); i++) {
      indices[i * 4] = ranges[k][1];
      weights[i * 4] = 255;
    }
  const attr = (name, data, size, norm = false) => g.setAttribute(name, new T.BufferAttribute(data, size, norm));
  attr('position', p, 3);
  attr('normal', v, 4, true);
  attr('color', c, 4, true);
  attr('skinIndex', indices, 4);
  attr('skinWeight', weights, 4, true);
  indexCorners(T, g);
  const m = new T.MeshLambertMaterial({ vertexColors: true });
  finish(m, true);
  const mesh = new T.SkinnedMesh(g, m);
  mesh.name = 'sight-neungdong-animals';
  mesh.bindMode = 'detached';
  mesh.bind(
    new T.Skeleton(
      nodes,
      nodes.map(() => new T.Matrix4()),
    ),
  );
  mesh.boundingSphere = g.boundingSphere = new T.Sphere(new T.Vector3(9200, 32, 2020), 165);
  mesh.receiveShadow = true;
  return {
    mesh,
    herd,
    update(t, hour, temp) {
      mesh.visible = false;
      for (const a of herd) {
        if (outside(a.pen, hour, temp)) {
          a.pose(t);
          mesh.visible = true;
        } else a.root.scale.setScalar(0);
      }
      for (const root of roots) root.updateMatrixWorld(true);
    },
    dispose() {
      mesh.skeleton.dispose();
      g.dispose();
      m.dispose();
    },
  };
}
