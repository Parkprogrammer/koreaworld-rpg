import * as THREE from './three-ns.js';

// Paths use a 24px grid. The same silhouette identifies each category in both languages.
const types = {
  landmark: ['명소', '#ffda88', 'M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z'],
  station: ['지하철', '#71e7db', 'M5 16V6Q5 3 9 3H15Q19 3 19 6V16Q19 18 17 18H7Q5 18 5 16ZM5 11H19M8 15h1M15 15h1M8 18l-3 4M16 18l3 4'],
  civic: ['공공시설', '#94caff', 'M2 9L12 3 22 9ZM5 12v6M12 12v6M19 12v6M2 21H22'],
  apartment: ['아파트', '#d2b7ff', 'M3 21V4H13V21M13 9H21V21H3M7 8H9M7 12H9M7 16H9M17 13v1M17 17v1'],
  building: ['건물', '#b5ddff', 'M4 21H20M6 21V5L18 2V21M10 9H14M10 13H14M10 17H14'],
  peak: ['산', '#a0edaf', 'M2 20L10 4 15 13 18 9 23 20ZM7 10l3 2 3-2'],
  area: ['동네', '#dde7f5', 'M3 11L12 3 21 11M5 10V21H19V10M10 21V15H14V21'],
};
const civic = /시청|구청|군청|도청|청사|법원|국회|도서관|박물관|미술관|소방서|경찰서|주민센터|보건소|연구원|국립|대학교|우체국|병원|검찰청|공사$/;
const apartments = /아파트|래미안|푸르지오|힐스테이트|자이$|롯데캐슬|잠실엘스|리센츠|트리지움|타워팰리스|드림타운|아이파크|e편한세상|아크로리버|헬리오시티/;

export function buildingLabels(rows) {
  const groups = new Map(), result = [];
  for (const [x, z, h, raw] of rows) {
    const name = raw?.trim().replace(/\s+\d+동$/, '');
    if (!name || !/[가-힣a-z]{2}/i.test(name) || /^(아파트|주상복합|오피스텔|아파트동)$/.test(name)) continue;
    let group = groups.get(name);
    if (!group) groups.set(name, group = []);
    let p = group.find(a => (a.x - x) ** 2 + (a.z - z) ** 2 < 500 ** 2);
    if (!p) {
      p = { name, x, z, h, count: 0, kind: civic.test(name) ? 'civic' : apartments.test(name) ? 'apartment' : 'building' };
      group.push(p);
      result.push(p);
    }
    p.count++;
    p.x += (x - p.x) / p.count;
    p.z += (z - p.z) / p.count;
    p.h = Math.max(h, p.h);
  }
  return result.filter(p => p.kind === 'civic' || p.count >= 3 || p.h >= 100);
}

const font = '700 14px "Pretendard Variable", sans-serif';
function measure(point, english, context) {
  if (point.english === english) return;
  point.english = english;
  point.title = english ? window.__i18n.place(point.name) : point.name;
  context.font = font;
  point.width = Math.min(252, Math.max(112, Math.ceil(context.measureText(point.title).width) + 55));
}

function paint(sprite, point, english) {
  const [kind, color, path] = types[point.kind];
  const { title, width: w } = point;
  const g = sprite.material.map.image.getContext('2d');
  g.setTransform(2, 0, 0, 2, 0, 0);
  g.clearRect(0, 0, 256, 56);
  g.font = font;
  const x = 128 - w / 2;
  g.save();
  g.translate(x, 1);
  g.fillStyle = 'rgba(11,24,38,.91)';
  g.strokeStyle = '#ffffff55';
  g.beginPath();
  g.roundRect(0, 0, w, 42, 8);
  g.fill(); g.stroke();
  g.fillStyle = color;
  g.beginPath(); g.moveTo(w/2-5,42); g.lineTo(w/2,49); g.lineTo(w/2+5,42); g.fill();
  g.fillStyle = '#f7fbff';
  g.fillText(title, 41, 33, w - 52);
  g.fillStyle = g.strokeStyle = color;
  g.font = '600 11px "Pretendard Variable", sans-serif';
  g.fillText(english ? window.__i18n.en(kind) : kind, 41, 15, w - 52);
  g.translate(9, 9);
  g.lineJoin = g.lineCap = 'round';
  g.lineWidth = 1.8;
  g.stroke(new Path2D(path));
  g.restore();
  sprite.material.map.needsUpdate = true;
  sprite.userData = point;
  sprite.english = english;
}

// Keep GPU usage bounded independently of the number of buildings in the manifest.
export function createPlaceLabels(places, heightAt, buildings, heroes, toXZ, regional, scene, add) {
  const points = buildingLabels(buildings);
  for (const p of heroes) {
    const [x, z] = toXZ(p.lat, p.lon);
    points.push({ x, z, h: p.h, name: p.name, kind: civic.test(p.name) ? 'civic' : 'landmark' });
  }
  function addPlace({ name, kind, x, z, ele }) {
    if (kind === 'station') name = name.replace(/역$/, '') + '역';
    else if (kind === 'peak') { if (ele) name += ' ' + Math.round(ele) + 'm'; }
    else if (kind === 'gu' || kind === 'place') kind = 'area';
    else kind = civic.test(name) ? 'civic' : 'landmark';
    points.push({ name, kind, x, z });
  }
  places.forEach(addPlace);
  const labels = [], atlasTextures = [];
  for (let j = 0; j < Math.min(10, points.length); j++) {
    const cv = document.createElement('canvas');
    cv.width = 512; cv.height = 112;
    const map = new THREE.CanvasTexture(cv);
    map.colorSpace = THREE.SRGBColorSpace;
    map.minFilter = THREE.LinearFilter;
    map.generateMipmaps = false;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({
      map, sizeAttenuation: false, fog: false, depthTest: false, depthWrite: false, toneMapped: false,
    }));
    s.center.set(.5, .1);
    s.renderOrder = 500;
    s.visible = false;
    s.raycast = () => {};
    add(s);
    labels.push(s);
    atlasTextures.push(map);
  }
  const context = document.createElement('canvas').getContext('2d');
  let regionalCount = 0;
  const v = new THREE.Vector3(), candidates = [], events = [];
  function update(cam, cap, fly) {
    const rows = regional();
    while (regionalCount < (rows?.length || 0)) {
      const p = rows[regionalCount++];
      addPlace({ ...p, name: p.name.split(',')[0], kind: 'landmark' });
    }
    const W = innerWidth, H = innerHeight, small = W < 700 || H < 500;
    cap = Math.min(cap, labels.length, small ? 4 : fly ? 10 : 7);
    const scale = small ? .88 : 1;
    const unit = scale * 2 / (H * cam.projectionMatrix.elements[5]);
    const range = fly ? 5200 : 1500;
    const english = !!window.__i18n?.on;
    // The news overlay draws above these sprites. Reserve its projected bounds first.
    events.length = 0;
    for (const marker of scene.children) {
      if (!marker.visible || marker.name !== 'news-marker') continue;
      v.copy(marker.position).project(cam);
      if (v.z < -1 || v.z > 1) continue;
      events.push({ x: (1 + v.x) * W / 2, y: (1 - v.y) * H / 2,
        w: marker.scale.x * scale / unit, h: marker.scale.y * scale / unit });
    }
    candidates.length = 0;
    for (const p of points) {
      const d = (cam.position.x - p.x) ** 2 + (cam.position.z - p.z) ** 2;
      if (d > range * range) continue;
      const y = heightAt(p.x, p.z) + (p.h || 22) + 6;
      v.set(p.x, y, p.z).project(cam);
      if (v.z < -1 || v.z > 1 || Math.abs(v.x) > 1 || Math.abs(v.y) > 1) continue;
      p.left = (1 + v.x) * W / 2;
      p.top = (1 - v.y) * H / 2;
      p.y = y;
      const weight = p.kind === 'area' ? 5 : p.kind === 'building' ? 2 : p.kind === 'apartment' ? 1.4 : 1;
      p.score = (d + 10000) * weight * (p.active ? .73 : 1);
      candidates.push(p);
    }
    candidates.sort((a, b) => a.score - b.score);
    for (const s of labels) { s.userData.active = false; s.visible = false; }
    let n = 0;
    for (const p of candidates) {
      if (n >= cap) break;
      const x = p.left, y = p.top;
      if (y < (small ? 104 : 118) || y > H - (small ? 150 : 88)) continue;
      measure(p, english, context);
      const half = p.width * scale / 2;
      if (x < half + 6 || x > W - half - 6) continue;
      // Keep the minimap, speed, player and touch flight controls clear.
      if (x - half < (small ? 120 : 205) && y < (small ? 224 : 320)) continue;
      if (small && x + half > W - 90 && y > H - 315) continue;
      if (Math.abs(x - W / 2) < half + 33 && y > H * .44 && y < H * .68 + 44) continue;
      if (events.some(e => Math.abs(e.x - x) < half + e.w / 2 + 6 &&
        Math.abs(e.y - y + 25 * scale) < 27 * scale + e.h / 2)) continue;
      if (labels.some(s => s.visible && (s.userData.name === p.name ||
        (Math.abs(s.userData.top - y) < 54 * scale &&
         Math.abs(s.userData.left - x) < half + s.userData.width * scale / 2 + 8)))) continue;
      const s = labels.find(a => a.userData === p) || labels.find(a => !a.visible && !candidates.includes(a.userData))
        || labels.find(a => !a.visible);
      if (s.userData !== p || s.english !== english) paint(s, p, english);
      s.scale.set(256 * unit, 56 * unit, 1);
      s.position.set(p.x, p.y, p.z);
      p.active = s.visible = true;
      n++;
    }
    return n;
  }
  Object.defineProperties(labels, { update: { value: update }, addPlace: { value: addPlace } });
  return { labels, atlasTextures };
}
