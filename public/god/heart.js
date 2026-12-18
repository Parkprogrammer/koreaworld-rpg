// 마음 보기 (권능, docs/STORY.md): 둘레 시민의 오늘 마음을 머리 위 빛으로 본다. Shift+M 또는 메뉴의 권능 단추로 켜고 끈다.
// 마음은 psyche.js 모형 추정(통계청 사회조사, 질병관리청 지역사회건강조사에 맞춘 성격과 삶의 만족, 외로움, 스트레스)이고
// 실제 사람의 마음이 아니다. 신의 권능(놀이)이지만 무엇을 보여 주는지는 시뮬레이션 값 그대로다.
//   푸른 빛: 오늘 힘든 사람 (외로움, 일, 돈, 가족, 건강, 공부 스트레스, 시간에 쫓김, 삶의 만족 낮음)
//   금빛: 오늘 마음이 풀린 사람, 당신이 소원을 들어준 사람, 그 마음이 번진 사람 (public/god/ripple.js)
//   나머지(괜찮은 사람)는 빛이 없다. 화면을 어지럽히지 않게.
// 가까이 가서 E로 말을 걸면 외로운 시민은 그날 외로움이 풀린다(npc-ui comfort, 원래 있던 규칙) → 금빛으로 바뀐다.
// 번들 밖 모듈. 켜져 있는 동안만: 점 두 묶음(그리기 2번), 매 프레임 최대 40명 자리 옮기기, 1초마다 사람 다시 고르기.
const D = globalThis.document, U = p => new URL(p, D.baseURI).href;
const G = () => globalThis.__game, god = () => globalThis.__god || { s: {}, sv() {} };
const L = s => globalThis.__i18n?.tr?.(s) ?? s;
const kday = () => new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10);
export const NEED = new Set(['lonely', 'st_work', 'st_money', 'st_family', 'st_health', 'st_study', 'busy', 'low']); // feed.js NEED와 같다
export const R = 150, MAX = 40;
const WHY = { lonely: '외로움', st_work: '일 스트레스', st_money: '돈 걱정', st_family: '가족 걱정', st_health: '건강 걱정', st_study: '공부 스트레스', busy: '시간에 쫓김', low: '삶이 버거움' };
const DIRS = ['북', '북동', '동', '남동', '남', '남서', '서', '북서'];

/** 한 사람의 빛: 0 없음, 1 힘듦(푸름), 2 금빛 */
export function tone(sit, relief, mine) { return mine || relief ? 2 : NEED.has(sit) ? 1 : 0; }

let S = null;
function tex(T) {
  const c = D.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, '#ffffff'); g.addColorStop(0.3, '#ffffffcc'); g.addColorStop(0.62, '#ffffff44'); g.addColorStop(1, '#ffffff00'); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
}

async function init() {
  const g = G(), T = g?.THREE; if (!T || !g.scene) return null;
  const PY = await import(U('npc/psyche.js')).then(m => m.load(D.baseURI)).catch(() => null);
  const tx = tex(T), pr = Math.min(2, g.renderer?.getPixelRatio?.() || 1);
  const mk = (col, size) => {
    const geo = new T.BufferGeometry(), buf = new Float32Array(MAX * 3); geo.setAttribute('position', new T.BufferAttribute(buf, 3)); geo.setDrawRange(0, 0);
    const m = new T.PointsMaterial({ size: size * pr, sizeAttenuation: false, map: tx, color: col, transparent: true, depthWrite: false, fog: false });
    const o = new T.Points(geo, m); o.frustumCulled = false; o.renderOrder = 6; return { o, buf, list: [] };
  };
  const blue = mk(0x7fa8ff, 26), gold = mk(0xffcf4a, 28), grp = new T.Group(); grp.name = 'heart-sight'; grp.add(blue.o, gold.o);
  // 매 프레임: 고른 사람들 머리 위로 점을 옮긴다 (사람이 움직이므로). 빛은 천천히 숨 쉬듯 밝아졌다 어두워진다
  blue.o.onBeforeRender = () => {
    const t = performance.now() / 1000;
    for (const P of [blue, gold]) { let o = 0; for (const a of P.list) { const y = Number.isFinite(a.y) ? a.y : g.heightAt?.(a.x, a.z) ?? 0; P.buf[o++] = a.x; P.buf[o++] = y + 2.25; P.buf[o++] = a.z; } P.o.geometry.attributes.position.needsUpdate = true; P.o.geometry.setDrawRange(0, P.list.length); }
    blue.o.material.opacity = 0.7 + 0.25 * Math.sin(t * 2.2); gold.o.material.opacity = 0.85 + 0.15 * Math.sin(t * 1.6);
  };
  return { g, PY, blue, gold, grp, on: false, tm: 0, cache: new Map(), told: new Set() };
}

// 사람 고르기 (1초마다): 둘레 R m 안 이름 있는 시민(아이 빼고) 가운데 빛이 있는 사람, 가까운 순 MAX명
function pick() {
  const { g, PY } = S, P = g.st?.pos, npc = g.npc; if (!P || !npc) return { need: [], warm: [] };
  const s = god().s, dy = kday(), mine = u => s.lx?.[u]?.[2] >= dy || s.rp?.[u]?.[0] === dy || s.w?.[u] === dy;
  const now = performance.now(), need = [], warm = [];
  const me = npc.life?.n?.uuid;
  for (const a of npc.active || []) {
    const n = a.npc; if (!n?.uuid || n.uuid === me || +n.age < 13 || a.isCrowd) continue;
    const d = Math.hypot(a.x - P.x, a.z - P.z); if (d > R) continue;
    let c = S.cache.get(n.uuid);
    if (!c || now - c.t > 10000) { let st = null; try { st = PY?.state(n); } catch {} c = { t: now, sit: st?.t?.sit || 'ok', relief: !!st?.r?.relief }; S.cache.set(n.uuid, c); }
    const k = tone(c.sit, c.relief, mine(n.uuid));
    if (k === 1) need.push([d, a, c.sit]); else if (k === 2) warm.push([d, a]);
  }
  need.sort((x, y) => x[0] - y[0]); warm.sort((x, y) => x[0] - y[0]);
  S.blue.list = need.slice(0, MAX).map(x => x[1]); S.gold.list = warm.slice(0, MAX).map(x => x[1]);
  if (S.cache.size > 600) S.cache.clear();
  // 힘든 사람 12 m 안에 처음 다가가면 한 번: 누구인지, 왜 힘든지, 말 걸기 안내 (같은 사람은 이 켜짐 동안 한 번만)
  const nb = need[0];
  if (nb && nb[0] < 12 && !S.told.has(nb[1].npc.uuid)) { S.told.add(nb[1].npc.uuid); g.toast?.(`💙 ${L(nb[1].npc.displayName)}: ${L(WHY[nb[2]] || '')}. ${L('E로 말을 걸어 보세요')} (${L('모형 추정')})`); }
  return { need, warm };
}

function say(r) {
  const g = G(), P = g.st.pos, n0 = r.need[0];
  let t = `💗 ${L('마음 보기')}: ${L(`둘레 ${R}m에 힘든 사람 ${r.need.length}명, 마음이 풀린 사람 ${r.warm.length}명`)}`;
  if (n0) {
    const a = n0[1], dir = L(DIRS[Math.round(((Math.atan2(a.x - P.x, P.z - a.z) * 57.3 + 360) % 360) / 45) & 7]);
    t += `. ${L('가장 가까운 사람')}: ${L(a.npc.displayName)} (${L(WHY[n0[2]] || '')}) ${Math.round(n0[0])}m ${dir}`;
  }
  t += ` (${L('모형 추정')})`;
  g.toast?.(t);
}

/** 켜고 끄기. 돌려주는 값: 켜졌으면 true */
export async function toggle(force) {
  if (!S) { S = await init(); if (!S) return false; }
  const on = force ?? !S.on; if (on === S.on) return on;
  S.on = on; const g = S.g;
  if (on) {
    g.scene.add(S.grp); const r = pick(); say(r);
    S.told.clear(); S.tm = setInterval(() => { if (D.hidden || !S.on) return; pick(); }, 1000);
  } else {
    clearInterval(S.tm); g.scene.remove(S.grp); S.blue.list = []; S.gold.list = [];
    g.toast?.(`💗 ${L('마음 보기 끔')}`);
  }
  return on;
}
export const state = () => ({ on: !!S?.on, need: S?.blue.list.length || 0, warm: S?.gold.list.length || 0 });
export const lists = () => S ? { need: S.blue.list, warm: S.gold.list } : null;
