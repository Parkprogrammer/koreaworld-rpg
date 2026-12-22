// Building name signs on the modelled Gangnam-daero blocks (models/heroes/gangnam-*.glb).
// Their names were painted about 20 pixels high in a shared 1024 px atlas and turned
// into a blur from the pavement. This redraws the same names at 80 pixels on a shallow box
// in front of each old plate, with letters that stand about 4 cm off the board.
// The letter depth is traced in the shader, so all signs together cost one draw call.
// Names and plate cells: LABELS in scripts/blender/station_gangnam_*.py, in atlas order.
// Letter depth, box depth and board colour are estimates.
export const LABELS = {
  'gangnam-avenue': ['YBM강남센터', '글라스타워', '오퍼스407', 'DS타워'],
  'gangnam-cambridge': ['영림빌딩', '강남제일빌딩', '캠브리지 강남빌딩', '대건빌딩'],
  'gangnam-central': ['강남역 센트럴 푸르지오 시티'],
  'gangnam-city': ['우신빌딩', '규정빌딩', '창림빌딩', '역삼빌딩', '씨티빌딩', '진우빌딩'],
  'gangnam-crossing': ['통영빌딩', '343', '몬테소리빌딩', '대각빌딩', '385', '미진프라자', '강남센터빌딩', '아라타워', '이즈타워', '시계탑빌딩', '인춘재단빌딩', '두산베어스텔', '강남A타워', '메디타워'],
  'gangnam-greits': ['강남빌딩', '그레이츠 강남'],
  'gangnam-gukgiwon': ['안전제일', '원빌딩', '공사 중', '출입 금지'],
  'gangnam-kb': ['목화밀라트', '서림빌딩', 'KB손해보험'],
  'gangnam-monaco': ['부띠크 모나코'],
  'gangnam-pagoda': ['대동빌딩', '파고다타워', '삼영빌딩', '한승빌딩', '효봉빌딩', '유창빌딩'],
  'gangnam-seocho': ['디에프타워', '대우도씨에빛', '363강남타워', '대우도씨에빛2'],
  'gangnam-south': ['서초현대타워아파트', '홍우빌딩', '강남8258빌딩', '준빌딩', '케이스퀘어 강남2'],
  'gangnam-starplex': ['만이빌딩', '에이비씨마트빌딩', '점프밀라노', '스타플렉스', '흥국화재빌딩'],
  'gangnam-teheran': ['역삼빌딩', '동경빌딩', '상경빌딩'],
  'gangnam-yeoksam': ['대륭강남타워', '동인빌딩', '강남대로 370', '화인타워', '미왕빌딩'],
  'gangnam-yuhwa': ['강남대로 433', '주류성빌딩', '대원빌딩', '유화빌딩', '서산빌딩'],
};
const CELL_W = 512, CELL_H = 96, COLS = 2, ROWS = 21, W = CELL_W * COLS, H = 2048;
export const RANGE = 260, BOX = .07;
const FONT = '"Noto Sans KR","Noto Sans CJK KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif';

// Index of the painted name under an atlas coordinate, or -1. Two columns of 22 px plates from (512, 768).
export function labelAt(u, v, count) {
  const x = u * 1024 - 512, y = v * 1024 - 768;
  if (x < 0 || x >= 256 || y < 0) return -1;
  const i = Math.floor(y / 22) * 2 + Math.floor(x / 128);
  return i < count ? i : -1;
}

// Every name plate of one block: centre, right and outward directions, width and height in metres.
export function plates(mesh, labels, THREE) {
  const g = mesh.geometry, p = g.attributes.position, t = g.attributes.uv, ix = g.index, map = mesh.material.map, out = [];
  if (!ix || !t || !map) return out;
  map.updateMatrix?.();
  const e = map.matrix.elements, uvOf = k => [e[0] * t.getX(k) + e[3] * t.getY(k) + e[6], e[1] * t.getX(k) + e[4] * t.getY(k) + e[7]];
  for (let i = 0; i + 5 < ix.count; i += 3) {
    const v = [...new Set([0, 1, 2, 3, 4, 5].map(k => ix.getX(i + k)))];
    if (v.length !== 4) continue;
    i += 3;
    const uv = v.map(uvOf), mean = a => uv.reduce((s, q) => s + q[a], 0) / 4;
    const id = labelAt(mean(0), mean(1), labels.length);
    if (id < 0) continue;
    const P = v.map(k => new THREE.Vector3().fromBufferAttribute(p, k).applyMatrix4(mesh.matrixWorld));
    const c = P.reduce((s, q) => s.add(q), new THREE.Vector3()).multiplyScalar(.25);
    // Reading direction from the texture: from the two smaller u to the two larger ones.
    const order = uv.map((q, j) => [q[0], j]).sort((a, b) => a[0] - b[0]).map(q => P[q[1]]);
    const right = order[2].clone().add(order[3]).sub(order[0]).sub(order[1]).multiplyScalar(.5);
    right.y = 0;
    const w = right.length(), ys = P.map(q => q.y), h = Math.max(...ys) - Math.min(...ys);
    if (w < .5 || h < .2) continue;
    right.divideScalar(w);
    out.push({ c, right, out: new THREE.Vector3(-right.z, 0, right.x), w, h, text: labels[id] });
  }
  return out;
}

const VERTEX = `#include <begin_vertex>
  vCell = aCell; vSpot = aSpot;
  vec3 ray = (modelMatrix * vec4(transformed, 1.)).xyz - cameraPosition, face = vec3(-aRight.z, 0., aRight.x);
  vLook = vec3(dot(ray, aRight), ray.y, dot(ray, face));`;
const LETTER = `#include <common>
uniform sampler2D uNames;
varying vec4 vCell;
varying vec4 vSpot;
varying vec3 vLook;
float letter(vec2 q, vec2 dx, vec2 dy) {
  vec2 uv = q / vSpot.zw;
  if (abs(uv.x) > .5 || abs(uv.y) > .5) return 0.;
  return textureGrad(uNames, vCell.xy + vec2(uv.x + .5, .5 - uv.y) * vCell.zw, dx, dy).r;
}`;
const BOARD = `#include <map_fragment>
  // vSpot: metres from the centre of the plate, then plate size. The sides of the box carry zero cell width.
  float lit = 0.;
  diffuseColor.rgb = vec3(.028, .036, .047);
  if (vCell.z > 0.) {
    vec2 cell = vCell.zw / vSpot.zw * vec2(1., -1.), dx = dFdx(vSpot.xy) * cell, dy = dFdy(vSpot.xy) * cell;
    vec2 pace = clamp(vLook.xy / max(.12, -vLook.z), -2.2, 2.2) * .0065, q = vSpot.xy;
    float front = smoothstep(.36, .64, letter(q, dx, dy)), side = 0., deep = 0.;
    for (int i = 0; i < 6; i++) {
      q += pace;
      float hit = smoothstep(.36, .64, letter(q, dx, dy)) * (1. - side);
      deep += hit * float(i) / 6.;
      side += hit;
    }
    // The letters keep daylight off the board just below them.
    float shade = letter(q + vec2(.012, .035), dx, dy);
    float rim = min(vSpot.z * .5 - abs(vSpot.x), vSpot.w * .5 - abs(vSpot.y));
    diffuseColor.rgb = mix(vec3(.034, .046, .06) * (1. + .5 * vSpot.y / vSpot.w), vec3(.3, .31, .32), 1. - smoothstep(.018, .024 + fwidth(rim), rim));
    diffuseColor.rgb *= 1. - .55 * shade;
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.33, .32, .3) * (1. - .5 * deep), side);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.8, .77, .7), front);
    lit = front + .16 * side * (1. - front);
  }`;

export function createHeroSigns(scene, THREE) {
  let mesh = null, canvas = null, texture = null, key = '', dead = false, lamp = null;
  const material = new THREE.MeshStandardMaterial({ roughness: .42, metalness: .1, emissive: 0xffffff });
  material.customProgramCacheKey = () => 'hero-signs-1';
  material.onBeforeCompile = shader => {
    shader.uniforms.uNames = { value: texture };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 aCell;\nattribute vec4 aSpot;\nattribute vec3 aRight;\nvarying vec4 vCell;\nvarying vec4 vSpot;\nvarying vec3 vLook;')
      .replace('#include <begin_vertex>', VERTEX);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', LETTER)
      .replace('#include <map_fragment>', BOARD)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance *= diffuseColor.rgb * lit;');
  };
  const blocks = () => {
    const out = [];
    for (const near of scene.getObjectByName('seoul-hero-landmarks')?.children || []) {
      const labels = LABELS[near.name.replace('lm-near-', '')];
      if (labels && near.visible) near.traverse(o => { if (o.isMesh && o.material?.name === 'Recessed lights') out.push([o, labels]); });
    }
    return out;
  };
  const clear = () => { if (mesh) { mesh.removeFromParent(); mesh.geometry.dispose(); mesh = null; } };

  function write(texts) {
    if (!canvas) {
      canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
      texture = new THREE.CanvasTexture(canvas);
      texture.anisotropy = 8; texture.flipY = false;
    }
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `700 74px ${FONT}`;
    texture.needsUpdate = true;
    return texts.map((text, i) => {
      const wide = ctx.measureText(text).width;
      ctx.save();
      ctx.translate((i % COLS + .5) * CELL_W, (Math.floor(i / COLS) + .5) * CELL_H + 3);
      ctx.scale(Math.min(1, (CELL_W - 36) / wide), 1);
      ctx.fillText(text, 0, 0);
      ctx.restore();
      return Math.min(CELL_W, wide + 36);
    });
  }

  function draw(list) {
    const texts = [...new Set(list.map(s => s.text))].slice(0, COLS * ROWS), widths = write(texts);
    const pos = [], nor = [], cell = [], spot = [], rt = [], index = [], origin = list[0].c;
    for (const s of list) {
      const i = texts.indexOf(s.text);
      if (i < 0) continue;
      // Show a part of the cell with the shape of the plate, so letters keep their proportions.
      const full = CELL_H * s.w / s.h, across = Math.min(CELL_W, Math.max(widths[i], full)), high = CELL_H * Math.min(1, across / full);
      const u = ((i % COLS + .5) * CELL_W - across / 2) / W, v = ((Math.floor(i / COLS) + .5) * CELL_H - high / 2) / H;
      const left = s.right.clone().negate(), up = new THREE.Vector3(0, 1, 0), down = new THREE.Vector3(0, -1, 0), B = BOX;
      for (const [n, corners] of [
        [s.out, [[-1, -1, B], [1, -1, B], [1, 1, B], [-1, 1, B]]],
        [s.right, [[1, -1, B], [1, -1, 0], [1, 1, 0], [1, 1, B]]],
        [left, [[-1, -1, 0], [-1, -1, B], [-1, 1, B], [-1, 1, 0]]],
        [up, [[-1, 1, B], [1, 1, B], [1, 1, 0], [-1, 1, 0]]],
        [down, [[-1, -1, 0], [1, -1, 0], [1, -1, B], [-1, -1, B]]],
      ]) {
        const o = pos.length / 3;
        for (const [a, b, d] of corners) {
          const q = s.c.clone().sub(origin).addScaledVector(s.right, a * s.w / 2).addScaledVector(up, b * s.h / 2).addScaledVector(s.out, d);
          pos.push(q.x, q.y, q.z); nor.push(n.x, n.y, n.z); rt.push(s.right.x, 0, s.right.z);
          cell.push(u, v, n === s.out ? across / W : 0, high / H); spot.push(a * s.w / 2, b * s.h / 2, s.w, s.h);
        }
        index.push(o, o + 1, o + 2, o, o + 2, o + 3);
      }
    }
    const g = new THREE.BufferGeometry(), F = (a, n) => new THREE.Float32BufferAttribute(a, n);
    g.setAttribute('position', F(pos, 3)); g.setAttribute('normal', F(nor, 3));
    g.setAttribute('aCell', F(cell, 4)); g.setAttribute('aSpot', F(spot, 4)); g.setAttribute('aRight', F(rt, 3)); g.setIndex(index);
    mesh = new THREE.Mesh(g, material);
    mesh.name = 'hero-signs'; mesh.position.copy(origin); mesh.receiveShadow = true;
    // Same night schedule as the plates underneath.
    mesh.onBeforeRender = () => { if (lamp) material.emissiveIntensity = lamp.emissiveIntensity; };
    scene.add(mesh);
  }

  const tick = () => {
    if (dead) return;
    const cam = globalThis.__game?.camera?.position;
    const near = blocks().filter(([o]) => {
      if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
      const c = o.geometry.boundingSphere.center.clone().applyMatrix4(o.matrixWorld);
      return !cam || Math.hypot(c.x - cam.x, c.z - cam.z) < RANGE;
    });
    lamp = near[0]?.[0].material || null;
    const next = near.map(([o]) => o.uuid).sort().join();
    if (next === key) return;
    key = next;
    clear();
    const list = near.flatMap(([o, labels]) => plates(o, labels, THREE));
    if (list.length) draw(list);
  };
  const timer = setInterval(tick, 1000);
  return { tick, dispose() { dead = true; clearInterval(timer); clear(); texture?.dispose(); material.dispose(); } };
}
