// 길거리 교통 생활 (2026-12-10): 수배 단계(★), 경적 소리.
// 차량 형상은 scripts/bake-fleet-models.mjs가 gwanak-rpg 절차 모델(MIT)에서 traffic-pack.fmb로 굽는다. 외부 에셋 없음.

import { getTrafficMeta } from '../props/streetlights.js';

// 차종 구성은 public/data/traffic-meta.json agentSpec: [종류, 굽힌 모델, 마감색(traffic-pack 키), 데스크톱 대수, 버스, 버스 노선 분류,
// 인스턴스 색 팔레트('body'면 carPalette, null이면 원래 색), 순항 속도 m/s]. 대수는 플레이어 주변 약 420m(버스 700m) 안에서만 유지한다.

// ---- 수배 단계 (★) ---- 문구는 traffic-meta.json toast
export const lifeText = (k, o = {}) => { const t = getTrafficMeta()?.toast?.[k]; return typeof t === 'string' ? t.replace(/\{(\w)\}/g, (_, x) => o[x] ?? '') : t || ''; };
const MAXW = 5;
let level = 0, cool = 0, heat = 0, hud = null, toastFn = null, lastReason = '';
// A reward belongs to one incident, independent of carjack UI frame timing.
let peak = 0, reward = 0, patrol = null, hold = 0;
const stars = n => '★'.repeat(n) + '☆'.repeat(MAXW - n);
function paint() {
  if (typeof document === 'undefined' || !document.body?.appendChild) return;
  if (!hud) {
    hud = document.createElement('div');
    if (!hud?.style) { hud = null; return; }
    hud.style.cssText = 'position:fixed;top:calc(env(safe-area-inset-top,0px) + 115px);left:50%;transform:translateX(-50%);background:#101b2bdd;border-radius:12px;padding:5px 9px;max-width:44vw;overflow-wrap:anywhere;z-index:40;pointer-events:none;font:700 22px/1.1 system-ui,sans-serif;color:#ffd23f;text-shadow:0 0 6px #000;text-align:center';
    document.body.appendChild(hud);
  }
  const message = hold ? lifeText('settled') : level ? lifeText('hud', { n: level }) + ' ' + lastReason : '';
  hud.textContent = hold ? message : level ? stars(level) : '';
  if (level) {
    const line = document.createElement('div');
    line.style.cssText = 'font-size:12px;color:#fff;line-height:1.5';
    line.textContent = !patrol ? message : lifeText(heat < 1 ? 'stopOrder' : 'processing') + ' ' + Math.ceil(3 - heat);
    hud.appendChild(line);
  }
  hud.style.display = level || hold ? 'block' : 'none';
  hud.style.fontSize = hold ? '14px' : '19px';
}
export const wanted = {
  get level() { return level; },
  get patrol() { return patrol; },
  get held() { return hold > 0; },
  takeEscape() { const value = reward; reward = 0; return value; },
  setToast(fn) { toastFn = fn; },
  add(n = 1, reason = '') {
    if (hold) return 0;
    const prev = level;
    level = Math.min(MAXW, level + n); cool = 0; peak = Math.max(peak, level);
    if (reason) lastReason = reason;
    if (level > prev) { toastFn?.(lifeText('wanted', { s: stars(level), r: reason })); dispatchEvent(new CustomEvent('koop:log', { detail: { k: 'aggro' } })); }
    paint(); return level;
  },
  clear(msg) {
    const visible = level || hold;
    level = cool = heat = peak = hold = reward = 0; patrol = null; lastReason = '';
    if (visible) { if (msg) toastFn?.(msg); paint(); }
  },
  interrupt() {
    if (patrol || hold) { patrol = null; hold = heat = 0; paint(); }
  },
  tick(dt, policeNear, stopped = null) {
    if (hold) {
      hold = Math.max(0, hold - dt);
      if (!hold) { patrol = null; paint(); }
      return;
    }
    if (!level) return;
    if (patrol !== stopped) { patrol = stopped; heat = 0; paint(); }
    if (patrol) {
      cool = 0;
      const prev = Math.floor(heat);
      heat += dt;
      if (heat >= 3 - 1e-6) {
        level = peak = heat = 0; hold = 1.6; lastReason = ''; paint();
        return true;
      }
      if (Math.floor(heat) !== prev) paint();
      return;
    }
    if (policeNear) { cool = 0; return; }
    if ((cool += dt) > 14 + level * 6) {
      level--; cool = 0;
      if (!level) { reward = peak; peak = 0; lastReason = ''; toastFn?.(lifeText('lost')); }
      paint();
    }
  },
};

// ---- 경적 (WebAudio 합성, 파일 없음) ----
let ctx = null;
export function honk(dist = 20) {
  const vol = 0.12 * (1 - dist / 110), AC = typeof window !== 'undefined' && window.AudioContext;
  if (vol < 0.01 || !AC) return;
  try {
    const c = ctx ||= globalThis.__koopAC ||= new AC(), t = c.currentTime, g = c.createGain(), o = c.createOscillator();
    if (c.state !== 'running') return void c.resume?.();
    o.type = 'square'; o.frequency.value = 420; g.gain.value = vol; g.gain.setTargetAtTime(0, t + 0.3, 0.03);
    o.connect(g).connect(c.destination); o.start(t); o.stop(t + 0.45);
  } catch { /* 오디오 불가 */ }
}
// 사이렌 소리는 없앴다(2026-12-11 기획 변경). 경광등과 비키기 동작은 그대로 두고, 호출은 아무것도 하지 않는다.
export function siren() {}
