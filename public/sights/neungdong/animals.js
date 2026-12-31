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
  pink = [0.68, 0.48, 0.42],
  sides = [-1, 1];
const { sin, cos, PI, abs, max } = Math;

function buildAnimal(rig, pen, index) {
  const { kind } = pen,
    { joint, ball, rod } = rig;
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
    rod([0, 0.04, 0], [0, -y + r * 0.6, 0], r, r * 0.71, col);
    ball(0, -y + r * 0.44, 0.025, r * 0.82, r * 0.47, r, foot, 6);
    legs.push(pivot);
  }
  function ear(x, y, z, w, h, d, col) {
    ears.push(joint(head, x, y, z));
    ball(0, 0, 0, w, h, d, col, 6);
  }
  if (kind === 'elephant') {
    ball(0, 1.68, -0.15, 0.86, 1.04, 1.49, grey, 14);
    ball(0, 1.92, 0.83, 0.68, 0.72, 0.85, grey, 10);
    for (const s of sides) for (const f of sides) leg(0.46 * s, 1.4, f * 0.92 - 0.13, 0.285, grey, [0.38, 0.36, 0.35]);
    tail = joint(root, 0, 1.94, -1.53);
    rod([0, 0, 0], [0, -1.24, -0.13], 0.045, 0.02, grey);
    ball(0, -1.26, -0.13, 0.06, 0.17, 0.06, black, 5);
    head = joint(root, 0, 2.05, 1.27);
    ball(0, 0.03, 0.17, 0.61, 0.74, 0.65, grey, 12);
    for (const s of sides) {
      rig.use(head);
      ball(s * 0.21, 0.52, 0.27, 0.3, 0.33, 0.34, grey, 8);
      ear(0.63 * s, -0.02, -0.06, 0.43, 0.61, 0.155, [0.42, 0.395, 0.39]);
    }
    rig.use(head);
    eyes(0.435, 0.04, 0.61, 0.055);
    trunk = joint(head, 0, -0.1, 0.68);
    rod([0, 0, 0], [0, -0.89, 0.21], 0.245, 0.145, grey, 10);
    tip = joint(trunk, 0, -0.87, 0.21);
    rod([0, 0, 0], [0, -0.72, 0.1], 0.15, 0.092, grey, 9);
    rod([0, -0.72, 0.1], [0, -0.83, 0.34], 0.095, 0.076, pink, 8);
    for (let i = 1; i < 6; i++) ball(0, -i * 0.117, 0.016 * i, 0.154 - i * 0.009, 0.027, 0.15 - i * 0.009, [0.425, 0.41, 0.4], 7);
  } else if (kind === 'seal' || kind === 'otter') {
    const seal = kind === 'seal',
      fur = seal ? [0.57, 0.59, 0.58] : [0.36, 0.24, 0.17];
    ball(0, 0, -0.07, 0.34, 0.32, 0.84, fur, 11);
    ball(0, -0.11, 0.25, 0.3, 0.235, 0.54, seal ? [0.79, 0.79, 0.74] : tan, 9);
    for (const s of sides) {
      rod([s * 0.23, 0, 0.29], [s * 0.49, -0.11, -0.04], 0.1, 0.044, fur);
      if (seal)
        for (let j = 0; j < 16; j++) {
          const z = sin(13 * j) * 0.61,
            a = 0.3 + (j % 5) * 0.24,
            k = Math.sqrt(1 - (z / 0.84) ** 2);
          ball(s * 0.335 * k * sin(a), 0.32 * k * cos(a), z - 0.07, 0.035, 0.024, 0.053, [0.31, 0.33, 0.32], 4);
        }
    }
    tail = joint(root, 0, 0, -0.64);
    if (seal) for (const s of sides) ball(0.115 * s, 0, -0.29, 0.112, 0.057, 0.29, grey, 6);
    else rod([0, 0, 0], [0, 0, -0.83], 0.14, 0.02, fur);
    head = joint(root, 0, 0.08, 0.54);
    ball(0, 0.08, 0.12, 0.245, 0.246, 0.29, fur, 9);
    ball(0, 0.04, 0.34, 0.176, 0.109, 0.115, white, 7);
    ball(0, 0.095, 0.434, 0.057, 0.041, 0.04, black, 5);
    eyes(0.15, 0.146, 0.321, 0.042);
    for (const s of sides) for (let i = 0; i < 3; i++) rod([s * 0.09, 0.04, 0.41], [s * 0.3, 0.03 * i, 0.45], 0.007, 0.002, white, 3);
  } else if (kind === 'gibbon') {
    const silver = [0.65, 0.65, 0.625];
    ball(0, 0.06, 0, 0.19, 0.34, 0.16, silver, 9);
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
    eyes(0.061, 0.086, 0.19, 0.018);
  } else if (kind === 'meerkat' || kind === 'kangaroo') {
    const roo = kind === 'kangaroo',
      fur = roo ? chestnut : tan;
    ball(0, 0.81, 0, 0.27, 0.56, 0.28, fur, 9);
    ball(0, 0.87, 0.117, 0.21, 0.43, 0.185, white, 8);
    rod([0, 1.18, 0.02], [0, 1.47, 0.12], 0.17, 0.102, fur);
    for (const s of sides) {
      ball(s * 0.196, 0.43, -0.04, 0.142, 0.32, 0.21, fur, 7);
      rod([s * 0.2, 0.41, 0.056], [s * 0.2, 0.085, -0.18], 0.084, 0.054, fur);
      ball(s * 0.2, 0.055, 0.07, 0.079, 0.06, roo ? 0.31 : 0.18, dark, 6);
      rod([s * 0.157, 1.11, 0.14], [s * 0.18, 0.92, 0.36], 0.073, 0.05, fur);
      rod([s * 0.18, 0.92, 0.36], [s * 0.145, 0.82, 0.37], 0.05, 0.026, dark);
    }
    tail = joint(root, 0, 0.48, -0.14);
    rod([0, 0, 0], [0, -0.37, -0.51], roo ? 0.164 : 0.08, 0.073, fur);
    rod([0, -0.37, -0.51], [0, -0.44, roo ? -1.27 : -0.93], 0.075, 0.022, fur);
    head = joint(root, 0, 1.45, 0.12);
    ball(0, 0.04, 0.07, 0.155, 0.16, 0.18, fur, 8);
    ball(0, 0.008, 0.236, 0.1, 0.085, 0.14, tan, 6);
    ball(0, 0.03, 0.35, 0.061, 0.048, 0.05, black, 5);
    for (const s of sides) {
      rig.use(head);
      if (!roo) ball(0.094 * s, 0.073, 0.177, 0.063, 0.06, 0.046, dark, 6);
      ear(0.102 * s, 0.17, -0.009, 0.054, roo ? 0.166 : 0.062, 0.043, roo ? fur : dark);
    }
    rig.use(head);
    eyes(0.095, 0.085, 0.206, 0.027);
  } else {
    const pony = kind === 'pony',
      camel = kind === 'alpaca',
      fox = kind === 'fox',
      bear = kind === 'bear';
    const fur = fox ? [0.82, 0.36, 0.115] : bear ? [0.16, 0.135, 0.12] : pony ? chestnut : index ? tan : white;
    const h = fox ? 0.36 : bear ? 0.74 : pony ? 0.81 : 0.93,
      r = fox ? 0.145 : bear ? 0.426 : pony ? 0.326 : 0.31,
      length = fox ? 0.39 : bear ? 0.74 : pony ? 0.74 : 0.62;
    ball(0, h, 0, r, r, length, fur, 10);
    if (bear) {
      ball(0, h + 0.105, 0.32, 0.39, 0.42, 0.45, fur, 9);
      for (const s of sides) rod([s * 0.23, h + 0.076, 0.624], [0, h - 0.11, 0.723], 0.054, 0.056, white);
    }
    if (camel) for (let j = 0; j < 6; j++) ball(0, h + 0.135, -0.41 + j * 0.164, 0.275, 0.206, 0.194, fur, 7);
    for (const s of sides)
      for (const f of sides) leg(s * r * 0.56, h * 0.91, length * 0.61 * f, r * (bear ? 0.343 : 0.245), fur, black);
    tail = joint(root, 0, h + 0.062, -length * 0.84);
    if (fox) {
      rod([0, 0, 0], [0, -0.19, -0.41], 0.074, 0.122, fur);
      rod([0, -0.19, -0.41], [0, -0.15, -0.635], 0.122, 0.022, white);
    } else if (pony) rod([0, 0, 0], [0, -0.68, -0.143], 0.095, 0.044, dark);
    else ball(0, 0, -0.04, 0.066, 0.104, 0.091, fur, 6);
    head = joint(root, 0, h + 0.05, length * 0.56);
    const neck = camel ? 0.684 : pony ? 0.407 : fox ? 0.132 : 0.22,
      fwd = camel ? 0.24 : pony ? 0.3 : fox ? 0.183 : 0.38;
    rod([0, 0, 0], [0, neck, fwd], r * 0.82, r * 0.39, fur, 9);
    if (pony) rod([0, 0.126, -0.125], [0, neck + 0.117, fwd - 0.076], 0.095, 0.067, dark);
    const w = fox ? 0.118 : bear ? 0.248 : 0.17;
    ball(0, neck, fwd, w, w, w * 1.24, fur, 9);
    ball(0, neck - w * 0.38, fwd + w * 1.18, w * 0.68, w * 0.571, w * 0.97, fox || camel ? white : tan, 8);
    ball(0, neck - w * 0.22, fwd + w * 2, w * 0.422, w * 0.305, w * 0.27, black, 6);
    for (const s of sides) ear(w * 0.71 * s, neck + w * 0.88, fwd - w * 0.25, w * 0.32, w * (bear ? 0.36 : 0.73), w * 0.32, fur);
    // Eyes sit in the same local frame as the rotating head.
    rig.use(head);
    eyes(w * 0.73, neck + w * 0.16, fwd + w * 0.82, w * 0.15);
  }
  const size = (kind === 'meerkat' ? 0.24 : kind === 'otter' ? 0.5 : kind === 'kangaroo' ? 0.87 : 1) * (index === 1 ? 0.89 : 1);
  return {
    pen,
    root,
    pose(t) {
      const phase = t + index * 3.1,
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
        pen.level(x, z) + (swim ? -0.056 + 0.066 * sin(phase * 2) : kind === 'gibbon' ? 3.45 - 0.945 * size : hop),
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
          kind === 'gibbon' ? 0.32 * sin(phase * 2 + i * PI) : 0.28 * path.speed * sin(step + (i === 1 || i === 2 ? PI : 0));
      head.rotation.y = 0.31 * sin(phase * 1.24);
      head.rotation.x = kind === 'alpaca' || kind === 'pony' ? 0.98 * max(0, sin(phase * 0.48)) ** 3 : 0.077 * sin(phase * 1.44);
      if (tail) tail.rotation.y = (swim ? 0.41 : 0.23) * sin(phase * 2.7);
      if (trunk) {
        trunk.rotation.x = 0.19 * sin(phase);
        tip.rotation.x = -0.4 + 0.46 * sin(phase * 1.5);
      }
      for (let i = 0; i < ears.length; i++) ears[i].rotation.y = (i ? 1 : -1) * (0.22 + 0.2 * sin(phase * 2.2));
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
      S.rock(x, y, z, a, b, c, col, { sides, rows: sides >= 10 ? 5 : sides >= 7 ? 3 : 2, rough: 0, sunk: 0.5, smooth: true });
    },
    rod(p, q, a, b, col, n = 6) {
      S.bar(p, q, a, b, n, col, 1);
    },
  };
  const herd = pens.flatMap((p) => Array.from({ length: p.count }, (_, i) => buildAnimal(rig, p, i)));
  const { p, v, c, n } = S.done(),
    g = new T.BufferGeometry();
  for (const start of shadows) for (let i = start; i < start + 48; i += 3) for (let j = 0; j < 3; j++) c[i * 4 + j] *= 0.32;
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
