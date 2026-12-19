// 효과음: 발소리(걷기, 달리기, 착지), 빗소리, 차 엔진(전기차는 저속 경고음), 타이어 미끄러짐, 충돌.
// 메뉴 설정 '효과음'(ui/menu.js fx, 기본 켜짐)을 켤 때만 불러온다. 계산은 sfx-core.js, 문맥은 경적,거리 소리와 같은 globalThis.__koopAC.
// 표본은 sfx/manifest.json 에 적힌 것만 처음 들릴 때 받는다(초기 전송량 0). 표본이 없거나 못 받으면 그 소리는 그 자리에서 합성한다.
// 화면마다 한 번 상태를 읽어 목표가 바뀔 때만 음량을 예약한다. 탭이 숨거나 끄면 소리를 줄이고 고리를 멈춘다.
import { stepsBetween, engineKind, engineMix, rainLevel, crashLevel } from './sfx-core.js';

const TAU = .12, MASTER = .55;

export function createSfx({ G = () => globalThis.__game, AC = globalThis.AudioContext || globalThis.webkitAudioContext, doc = globalThis.document, base = doc?.baseURI, fetchFn = globalThis.fetch?.bind(globalThis), raf = globalThis.requestAnimationFrame?.bind(globalThis) } = {}) {
  let ctx = null, master = null, on = false, frame = 0, manifest = null, noise = null;
  const bufs = new Map(), loading = new Map(), loops = {}, targets = new WeakMap();
  let lastPhase = NaN, lastT = 0, airT = 0, wasGround = true, lastCrash = -Infinity, lastSpeed = 0, stepI = 0;

  const ensure = () => {
    if (!AC) return null;
    try { ctx ||= globalThis.__koopAC ||= new AC(); } catch { return null; }
    if (!master) { master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination); }
    return ctx;
  };
  const wake = () => { if (on && ctx?.state === 'suspended') ctx.resume?.().catch?.(() => {}); };
  const ramp = (p, v, tau = TAU) => { if (targets.get(p) === v) return; p.setTargetAtTime(v, ctx.currentTime, tau); targets.set(p, v); };

  // 표본 목록: { name: ["file.mp3", ...] }. 없으면 빈 목록(모두 합성)
  const list = () => (manifest ||= fetchFn ? fetchFn(new URL('sfx/manifest.json', base).href).then(r => (r.ok ? r.json() : {})).catch(() => ({})) : Promise.resolve({}));
  // 이름의 표본 하나(여럿이면 차례로)를 고른다. 아직 없으면 받기 시작하고 null(이번에는 합성)
  function sample(name, pick = 0) {
    const got = bufs.get(name);
    if (got) return got.length ? got[pick % got.length] : null;
    if (!loading.has(name)) loading.set(name, list().then(m => Promise.all((m[name] || []).map(f => fetchFn(new URL('sfx/' + f, base).href).then(r => (r.ok ? r.arrayBuffer() : Promise.reject())).then(a => new Promise((ok, no) => ctx.decodeAudioData(a, ok, no))))))
      .then(b => bufs.set(name, b), () => bufs.set(name, [])));
    return null;
  }
  const white = () => {
    if (noise) return noise;
    const n = ctx.sampleRate * 2 | 0, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
    let s = 0x2f6e2b1; for (let i = 0; i < n; i++) { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; d[i] = (s >>> 0) / 2 ** 31 - 1; }
    return (noise = b);
  };

  // 한 번 나는 소리. 표본이 있으면 그것을, 없으면 synth(out, t) 로 합성
  function shot(name, gain, synth, rate = 1) {
    if (!ensure() || ctx.state !== 'running') return;
    const t = ctx.currentTime, g = ctx.createGain(); g.gain.value = gain; g.connect(master);
    const b = sample(name, stepI += 1 + (Math.random() * 3 | 0)); // 같은 발소리가 연달아 나지 않게 건너뛰며 고름
    if (b) { const s = ctx.createBufferSource(); s.buffer = b; s.playbackRate.value = rate * (.94 + Math.random() * .12); s.connect(g); s.onended = () => { s.disconnect(); g.disconnect(); }; s.start(t); return; }
    const end = synth(g, t); setTimeout(() => g.disconnect(), (end - t) * 1e3 + 200);
  }
  // MP3 는 앞뒤에 인코더 무음을 붙인다. 고리는 이음매가 맞춰져 있으니 그 무음만 빼고 돌린다(초)
  function edges(b) {
    const d = b.getChannelData(0), n = d.length; let i = 0, j = n - 1;
    while (i < n && Math.abs(d[i]) < 1e-3) i++;
    while (j > i && Math.abs(d[j]) < 1e-3) j--;
    return j - i > b.sampleRate * .5 ? [i / b.sampleRate, (j + 1) / b.sampleRate] : [0, b.duration];
  }
  // 걸린 고리 소리. 표본이 들어오면 합성 고리를 표본으로 바꾼다
  function loop(name, synth) {
    let L = loops[name];
    if (!L) { L = loops[name] = { g: ctx.createGain(), src: null, real: false, rate: 1 }; L.g.gain.value = 0; L.g.connect(master); }
    if (!L.src || !L.real) {
      const b = sample(name);
      if (b || !L.src) {
        try { L.src?.stop(); } catch {} L.src?.disconnect();
        if (b) { L.src = ctx.createBufferSource(); L.src.buffer = b; L.src.loop = true; [L.src.loopStart, L.src.loopEnd] = edges(b); L.src.connect(L.g); L.src.start(0, L.src.loopStart); L.real = true; }
        else { L.src = synth(L.g); L.real = false; }
      }
    }
    return L;
  }
  const setRate = (L, r) => (L.real ? ramp(L.src.playbackRate, Math.min(2, r), .08) : L.src.setRate?.(r));
  const quiet = name => { const L = loops[name]; if (L) ramp(L.g.gain, 0); };

  // ---- 합성 ----
  const noiseSrc = () => { const s = ctx.createBufferSource(); s.buffer = white(); s.loop = true; return s; };
  function synthStep(out, t, run) {
    const s = noiseSrc(), f = ctx.createBiquadFilter(), e = ctx.createGain(), d = run ? .07 : .09;
    f.type = 'bandpass'; f.frequency.value = (run ? 1300 : 900) * (.85 + Math.random() * .3); f.Q.value = 1.1;
    e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(1, t + .004); e.gain.exponentialRampToValueAtTime(.001, t + d);
    s.connect(f).connect(e).connect(out); s.start(t, Math.random()); s.stop(t + d + .02); s.onended = () => s.disconnect();
    return t + d;
  }
  function synthCrash(out, t, big) {
    const s = noiseSrc(), f = ctx.createBiquadFilter(), e = ctx.createGain(), o = ctx.createOscillator(), oe = ctx.createGain(), d = big ? .9 : .4;
    f.type = 'lowpass'; f.frequency.setValueAtTime(big ? 5000 : 3500, t); f.frequency.exponentialRampToValueAtTime(400, t + d);
    e.gain.setValueAtTime(1, t); e.gain.exponentialRampToValueAtTime(.001, t + d);
    o.frequency.setValueAtTime(big ? 70 : 110, t); o.frequency.exponentialRampToValueAtTime(40, t + .25);
    oe.gain.setValueAtTime(big ? 1.2 : .7, t); oe.gain.exponentialRampToValueAtTime(.001, t + .3);
    s.connect(f).connect(e).connect(out); o.connect(oe).connect(out);
    s.start(t, Math.random()); s.stop(t + d); o.start(t); o.stop(t + .32);
    return t + d;
  }
  function synthRain(out) {
    const s = noiseSrc(), hp = ctx.createBiquadFilter(), lp = ctx.createBiquadFilter();
    hp.type = 'highpass'; hp.frequency.value = 450; lp.type = 'lowpass'; lp.frequency.value = 5200;
    s.connect(hp).connect(lp).connect(out); s.start(); return s;
  }
  function synthSkid(out) {
    const s = noiseSrc(), f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1700; f.Q.value = 6;
    s.connect(f).connect(out); s.start(); return s;
  }
  // 엔진: 톱니파(점화 주파수)와 그 절반 높이 삼각파를 낮게 걸러 웅웅거림. rate 1 = 공회전 근처
  const synthEngine = hz => out => {
    const a = ctx.createOscillator(), b = ctx.createOscillator(), f = ctx.createBiquadFilter(), m = ctx.createGain();
    a.type = 'sawtooth'; b.type = 'triangle'; f.type = 'lowpass'; f.frequency.value = 700; f.Q.value = 2; m.gain.value = .5;
    a.frequency.value = hz; b.frequency.value = hz / 2;
    a.connect(f); b.connect(f); f.connect(m).connect(out); a.start(); b.start();
    return {
      stop() { try { a.stop(); b.stop(); } catch {} }, disconnect() { m.disconnect(); },
      setRate: r => { ramp(a.frequency, hz * r, .08); ramp(b.frequency, hz * r / 2, .08); ramp(f.frequency, 500 + 600 * r, .08); },
    };
  };
  function synthAvas(out) { // 전기차 저속 경고음: 맥놀이 나는 두 사인파
    const a = ctx.createOscillator(), b = ctx.createOscillator(), m = ctx.createGain(); a.frequency.value = 520; b.frequency.value = 523; m.gain.value = .25;
    a.connect(m); b.connect(m); m.connect(out); a.start(); b.start();
    return { stop() { try { a.stop(); b.stop(); } catch {} }, disconnect() { m.disconnect(); }, setRate: r => { ramp(a.frequency, 520 * r, .1); ramp(b.frequency, 523 * r, .1); } };
  }

  // ---- 한 화면 ----
  function tick() {
    frame = on ? raf?.(tick) || 0 : 0;
    if (!on || !ensure()) return;
    const g = G(); if (!g?.st) return;
    const now = performance.now(), dt = Math.min(.1, lastT ? (now - lastT) / 1e3 : 0); lastT = now;
    const hidden = !!doc?.hidden;
    ramp(master.gain, hidden || ctx.state !== 'running' ? 0 : MASTER, .3);
    if (hidden) return;
    const st = g.st, mode = st.mode, fleet = g.fleet, car = st.car, riding = !!g.traffic?.riding;
    const driving = mode === 'drive' && !fleet?.isAircraft && car;

    // 발소리: 걷거나 달릴 때 다리 그림이 땅에 닿는 박자마다. 자전거, 헤엄, 탈것 안에서는 없음
    const walk = mode === 'walk' && !riding && !st.bike && !st.swimP?.on;
    const sp = g.velVec ? Math.hypot(g.velVec.x, g.velVec.z) : 0, run = sp > 3;
    if (walk && st.onGround && sp > .5 && Number.isFinite(lastPhase)) {
      for (let n = stepsBetween(lastPhase, st.walkPhase); n > 0; n--) shot(run ? 'step_run' : 'step_walk', run ? .5 : .32, (o, t) => synthStep(o, t, run));
    }
    lastPhase = st.walkPhase;
    // 착지: 0.35초 넘게 떠 있다가 닿으면 한 번 크게
    if (walk && !st.onGround) airT += dt; else { if (walk && !wasGround && airT > .35) shot('step_land', .7, (o, t) => synthStep(o, t, true)); airT = 0; }
    wasGround = !!st.onGround;

    // 비: 밖에서는 그대로, 차 안에서는 지붕에 떨어지는 소리처럼 조금 작게
    const rain = rainLevel(g.weather?.mode, g.weather?.liveData?.precipMm) * (driving ? .7 : 1) * (mode === 'fly' ? .4 : 1);
    if (rain > 0) ramp(loop('rain', synthRain).g.gain, rain * .5, .8); else quiet('rain');

    // 차
    if (driving) {
      const spec = fleet.currentSpec, kind = engineKind(spec), v = car.speed || 0, acc = dt ? (Math.abs(v) - Math.abs(lastSpeed)) / dt : 0;
      const mix = engineMix(kind, v, spec?.maxSpeed, car.wrecked ? 0 : Math.max(0, Math.min(1, acc / 4 + (car.boosting ? .6 : 0))));
      if (mix.gain > 0 && !car.wrecked) {
        const name = kind === 'moto' ? 'engine_moto' : kind === 'diesel' ? 'engine_diesel' : 'engine_car', L = loop(name, synthEngine(kind === 'moto' ? 70 : kind === 'diesel' ? 32 : 45));
        for (const k of ['engine_car', 'engine_moto', 'engine_diesel']) if (k !== name) quiet(k);
        ramp(L.g.gain, mix.gain * .45, .1); setRate(L, mix.rate);
      } else for (const k of ['engine_car', 'engine_moto', 'engine_diesel']) quiet(k);
      if (mix.avas > 0) { const L = loop('ev_avas', synthAvas); ramp(L.g.gain, mix.avas * .16, .15); setRate(L, mix.rate); } else quiet('ev_avas');
      ramp(loop('road', synthRain).g.gain, mix.road * .18, .3);
      const slide = Math.abs(car.drift || 0), skid = Math.abs(v) > 6 && slide > .12 ? Math.min(1, (slide - .12) * 3) : 0;
      if (skid > 0) ramp(loop('skid', synthSkid).g.gain, skid * .3, .06); else quiet('skid');
      lastSpeed = v;
    } else { for (const k of ['engine_car', 'engine_moto', 'engine_diesel', 'ev_avas', 'road', 'skid']) quiet(k); lastSpeed = 0; }
  }

  // 충돌: fleet-damage 가 세기(m/s)를 넘긴다. 벽에 붙어 미는 동안 매 화면 부르므로 0.35초에 한 번만
  function hit(imp) {
    if (!on) return;
    const c = crashLevel(imp), now = performance.now();
    if (!c || now - lastCrash < 350) return;
    lastCrash = now;
    shot(c.big ? 'crash_big' : 'crash_small', c.gain, (o, t) => synthCrash(o, t, c.big));
  }

  function set(v) {
    on = !!v;
    if (on) {
      globalThis.__koopSfx = api;
      if (!ensure()) return;
      wake(); for (const ev of ['pointerdown', 'keydown', 'touchstart']) doc?.addEventListener?.(ev, wake, { passive: true });
      if (!frame && raf) frame = raf(tick);
    } else {
      if (master && ctx) ramp(master.gain, 0, .1);
      // 다 줄인 뒤 고리를 멈춘다
      setTimeout(() => { if (on) return; for (const L of Object.values(loops)) { try { L.src?.stop(); } catch {} L.src?.disconnect(); L.g.disconnect(); } for (const k in loops) delete loops[k]; }, 600);
    }
  }
  const api = { set, hit, tick, get on() { return on; }, get loops() { return loops; } };
  return api;
}
