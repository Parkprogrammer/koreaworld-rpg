// 랜덤 시민 빙의 시작 (번들 밖, 첫 시작 기본값일 때만 src/main.js가 시작 버튼을 누른 뒤 불러온다).
// index.html이 public/data/npc/spawn-pool.json에서 고른 시민(u)과 그 사람의 낮 일과 한 순간(h)으로
// 시민으로 살아보기(npc-ui liveAs)를 조용히 시작하고, 누구인지, 지금 무엇을 하러 어디로 가는지 소개 카드를 띄운다.
// 스폰 자리는 역 출구 앞 보도라서 건물 안, 차도, 물 위에 떨어지지 않는다. 카드의 한 번 누르기로 내 모습으로 돌아간다.
import { hashString } from './core.js';
import { introductions } from './citizen-intros.js';
import { nearLeisure } from './npc-ui.js';
const D = document, esc = s => String(s ?? '').replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const AK = {
  commute_transit: '출퇴근길', work_focus: '일하는 중', lunch_local: '점심 먹으러 가는 길', breakfast_local: '아침 먹으러 가는 길', dinner_local: '저녁 먹으러 가는 길', park_leisure: '동네 산책', social_chat: '이웃 만나러 가는 길',
  rain_shelter: '비 피하는 중', errand_shop: '장보기, 볼일', cafe_break: '카페에서 쉬기', dog_walk: '반려견 산책', exercise_run: '운동하러 가는 길', hike: '등산 가는 길', night_fountain: '밤 산책', home_rest: '집에서 쉬는 중', // 13차: 집에서 쉬는데 '외출 중'
};
const meal = (k, h) => k === 'lunch_local' && h < 10 ? 'breakfast_local' : k === 'lunch_local' && h >= 16 ? 'dinner_local' : k; // 식사 칸 이름은 시각으로 (아침 10시 전, 저녁 16시 뒤)
const CSS = `
#koop-bd{position:fixed;inset:0;width:100%;height:100%;max-width:none;max-height:none;margin:0;padding:0;border:0;background:transparent;transition:background .16s}
#koop-bd.on{background:rgba(5,8,13,.62);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px)}
#koop-bd::backdrop{background:transparent}
#koop-bd[open]{display:grid;place-items:center}
#koop-me{
  width:min(428px,calc(100vw - 24px));
  max-height:calc(100dvh - 24px - env(safe-area-inset-top,0px) - env(safe-area-inset-bottom,0px));
  display:flex;flex-direction:column;overflow:hidden;box-sizing:border-box;
  background:rgba(10,13,20,.95);color:var(--ink,#f8fafc);border:1px solid #ffffff26;border-radius:14px;
  box-shadow:0 24px 60px #000a,inset 0 1px 0 #ffffff14;
  font:500 13px/1.5 "Pretendard Variable",system-ui,-apple-system,sans-serif;word-break:keep-all;overflow-wrap:anywhere;
  opacity:0;transition:opacity .16s ease-out
}
#koop-me.on{opacity:1}
#koop-me .sheet{min-height:0;overflow:auto;overscroll-behavior:contain}
#koop-me .wish{display:flex;align-items:center;gap:8px;padding:12px 14px;border-bottom:1px solid var(--line);font-size:16px;font-weight:800;letter-spacing:-.02em}
#koop-me .wish svg{width:19px;color:#ffdc8e;flex:none}
#koop-me .profile{display:grid;gap:12px;padding:14px}
#koop-me .document{container-type:inline-size;min-width:0}
/* One card coordinate system. 100cqi is the document's usable width. */
#koop-me .id-card{position:relative;isolation:isolate;width:100%;aspect-ratio:85.6/53.98;overflow:hidden;border-radius:3cqi;color:#162e40;background:linear-gradient(120deg,#f9f3df,#f4f4e9 46%,#d8e9e6);font-size:3.5cqi;line-height:1.3}
#koop-me .landscape{position:absolute;inset:auto 0 0;width:100%;z-index:-1}
#koop-me .issuer{position:absolute;inset:0 5% auto;height:22%;display:flex;align-items:center;gap:1.6cqi;border-bottom:1px solid #224d5d32;font-size:4cqi;letter-spacing:.18em;font-weight:800;color:#244859}
#koop-me .issuer svg{width:5.4cqi}
#koop-me .issuer small{margin-left:auto;font-size:2.8cqi;letter-spacing:.16em;font-weight:700}
#koop-me .identity{position:absolute;inset:28% 5% auto;display:grid;grid-template-columns:32% minmax(0,1fr);gap:5cqi;align-items:center}
#koop-me .photo{position:relative;aspect-ratio:4/5;overflow:hidden;border-radius:1cqi;background:#bfd3de;box-shadow:0 0 0 1px #21405920}
#koop-me .photo>*{position:absolute;inset:0;width:100%;height:100%}
#koop-me h3{font-size:6.3cqi;line-height:1.2;letter-spacing:.06em;margin:0 0 1cqi}
#koop-me .role{font-size:3.6cqi;color:#354f62;margin-bottom:3cqi}
#koop-me .fact{display:grid;grid-template-columns:13.5cqi 1fr;gap:1.4cqi;align-items:baseline;margin-top:1.25cqi;font-weight:650;font-variant-numeric:tabular-nums}
#koop-me .fact small{font-size:3.1cqi;font-weight:600;color:#435d69}
#koop-me .fact span{text-wrap:balance}
#koop-me .fact em{font-size:2.9cqi;font-style:normal;font-weight:500;color:#526778}
#koop-me:lang(en) .fact{grid-template-columns:10cqi 1fr}
#koop-me:lang(en) h3{font-size:4.8cqi;letter-spacing:0}
#koop-me:lang(en) .role{font-size:3.3cqi;margin-bottom:1.5cqi}
#koop-me .details{min-width:0;display:flex;flex-direction:column;justify-content:center;gap:12px}
#koop-me .p{margin:0 2px;line-height:1.65;font-size:14px;color:var(--ink-2);text-wrap:pretty}
#koop-me .n{display:grid;grid-template-columns:auto minmax(0,1fr);gap:10px;align-items:center;padding:10px 12px;border:1px solid var(--line);border-radius:12px;background:#ffffff05}
#koop-me time{display:flex;align-items:center;gap:6px;color:#a8deff;font-size:14px;font-weight:700;font-variant-numeric:tabular-nums}
#koop-me time svg{width:16px}
#koop-me .activity{display:grid;gap:2px;border-left:1px solid var(--line-hi);padding-left:12px}
#koop-me .n small{font-size:12px;color:#aabbd1}
#koop-me .b{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;padding:12px 14px 14px;border-top:1px solid var(--line)}
#koop-me .ui-b{justify-content:center;text-align:center;min-height:44px;font-size:13px;padding:8px}
#koop-me .ui-b:active{filter:brightness(.86)}
#koop-me .ui-b:focus-visible,#koop-me .sheet:focus-visible{outline:2px solid #8fdafa;outline-offset:-2px}
@media(max-height:480px) and (min-width:560px){
  #koop-me{width:min(720px,calc(100vw - 32px))}
  #koop-me .profile{grid-template-columns:1.1fr 1fr;align-items:center;padding:10px 14px}
  #koop-me .wish{padding:8px 14px;font-size:14px}
  #koop-me .b{padding:8px 14px}
  #koop-me .p{font-size:13px}
}
body.photo-mode #koop-me{display:none}
body.mb-touch:not(.photo-mode) :is(#mb-root,#mb-top,#npc-life-btn,#life-pill,#hud,#toast){visibility:hidden!important}
@media(prefers-reduced-motion:reduce){#koop-me,#koop-bd,#koop-me .ui-b{transition:none}}
`;

// 시민 자료에는 나이만 있다. 같은 시민의 가상 생일은 해가 바뀌어도 유지한다.
function birthday(n) {
  const day = hashString(n.uuid) % 365;
  const birth = new Date(Date.UTC(2025, 0, 1 + day)).toISOString().slice(5, 10);
  const today = new Date(Date.now() + 9 * 3600000).toISOString();
  const year = Number(today.slice(0, 4)) - n.age - Number(today.slice(5, 10) < birth);
  return year + '.' + birth.replace('-', '.');
}

export async function run(G, bs, toast, onReady) {
  // The Start button committed to a citizen. Fetch navigation alongside
  // the citizen models, then let liveAs bind it to the verified identity.
  const starting = bs.u && !G.npc?.life;
  if (starting) {
    void import('./npc-ui.js').then(m => m.prepareLifeControls()).catch(() => {});
    // Load the storage module with the controls. Only liveAs can switch
    // wallets, and only after the selected identity is actually resolved.
    void import(new URL('god/body.js', D.baseURI).href).catch(() => {});
  }
  const descent = starting && import(new URL('god/descend.js', D.baseURI).href).catch(() => null);
  const npc = await G.ensureNpc();
  await npc.readyPromise;
  // 시작이 늦어져 먼저 열린 도시에서 이미 다른 생활을 시작했다면 기존 요청을 취소한다.
  if (npc.life) return;
  // 일정 파일과 시작 명단의 버전이 달라도 다른 사람의 지갑과 기억을 열지 않는다.
  const national = bs.u?.startsWith('national:');
  const n = national ? await npc.resolveCitizen(bs.u) : npc.who(bs.u);
  if (npc.life) return;
  if (!bs.u || n?.uuid !== bs.u || !n.plan?.length) {
    toast?.('선택한 시민의 일과를 불러오지 못했어요.');
    return;
  }
  // 12차 비평: 몸은 역 출구가 아니라 그 시각 일과의 자리 둘레 보도에서 시작한다. liveAs가 옮긴다 (public/npc/life-spawn.js)
  //   (부팅은 그 자리에서 가까운 역 출구 앞에서 하므로 옮기는 거리는 1.2 km 안팎)
  if (npc.life) return;
  const arrival = {}, st = G.st;
  await npc.liveAs(n, 1, bs.h, arrival);
  const life = 'life' in arrival ? arrival.life : npc.life;
  const current = () => npc.life === life;
  if (life?.n !== n || !current()) return;
  // 첫 장면은 계속 선택한 코디를 기다린다. 느린 기기에서 도시가 먼저
  // 열리면 강림과 확인을 옷이 다 만들어질 때까지 늦추지 않는다.
  const ready = () => { if (current()) onReady?.(); };
  if (arrival.appearance?.then) arrival.appearance.then(ready, e => { console.warn('[avatar]', e); ready(); });
  else ready();
  const left = () => Math.hypot(st.pos.x - x, st.pos.z - z) > 30 ||
    D.body.classList.contains('hm-in') || D.body.classList.contains('ci-inside');
  const busy = () => st.mode && st.mode !== 'walk' || D.body.classList.contains('ui-modal') ||
    D.body.classList.contains('photo-mode') || G.map?.bigOpen || G.ui?.isOpen ||
    npc.open || G.avatar?.wardrobeOpen || D.getElementById?.('ph')?.classList.contains('on');
  const x = st.pos.x, z = st.pos.z; // 옮긴 뒤의 자리 (여기서 30 m 넘게 움직이면 카드를 닫는다)
  const b = n.plan.find(r => bs.h >= r[0] && bs.h < r[1]) || n.plan[0], an0 = n.anchors[b[3]] || n.anchors.home;
  // 카드의 거리는 HUD(npc-ui lifeStep)와 같은 목표(여가면 nearLeisure 대체 자리)에서, 옮긴 뒤의 자리로 잰다
  const O = G.manifest.origin, here = { lat: O.lat - z / O.kz, lon: O.lon + x / O.kx };
  const an = nearLeisure(n, b[2], an0, here, null) || an0;
  const ax = (an.lon - O.lon) * O.kx, az = (O.lat - an.lat) * O.kz, d = Math.round(Math.hypot(ax - st.pos.x, az - st.pos.z));
  const hh = `${Math.floor(bs.h)}:${String(Math.floor((bs.h % 1) * 60)).padStart(2, '0')}`;

  // 강림 연출 (public/god/descend.js): 하늘에서 빛이 내려와 이 사람에게 깃든 뒤에 소개 카드를 띄운다
  const active = () => current() && !left() && !busy();
  if (descent) await descent.then(m => {
    if (!m || !active()) return;
    st.camYaw = Math.atan2(ax - st.pos.x, az - st.pos.z) - Math.PI;
    return m.play(G, n.displayName, active);
  }).catch(() => {});
  // 연출 모듈이 오프라인이어도 로딩을 먼저 끝내거나 사용자가 연 창을 덮지 않는다.
  const loading = D.getElementById?.('loading');
  while (current() && !left() && (busy() || D.hidden || loading?.isConnected && loading.style.display !== 'none'))
    await new Promise(requestAnimationFrame);
  if (!current() || left()) return;
  const s = D.createElement('style'); s.textContent = CSS; D.head.appendChild(s);
  const el = D.createElement('div'); el.id = 'koop-me';
  // 처음 한 번만 프롤로그 (docs/STORY.md): 당신은 바깥에서 온 신이고, 시민에게 깃들어야 세상을 만질 수 있다
  const god = window.__god, pro = god && !god.s.i;
  if (pro) { god.s.i = 1; god.sv(); }
  const home = n.anchors.home?.label || n.districtShort || n.region;
  const address = [n.province && !home?.startsWith(n.province) ? n.province : '', home].filter(Boolean).join(' ');
  const role = !n.occupation || n.occupation === '무직' ? '동네 주민' : n.occupation;
  const intro = introductions[n.uuid] || (national ? n.hobbies_and_interests : n.persona);
  const hasIntro = intro && !/…|\.\.\./.test(intro);
  el.innerHTML = `<div class="sheet" tabindex="0">
    <div class="wish"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="m12 2 3 6.6 7 .9-5.2 5 1.4 7.1-6.2-3.5-6.2 3.5 1.4-7.1-5.2-5 7-.9Z"/></svg>
    <span>${pro ? '이 사람의 소원 하나를 이뤄 주세요' : '오늘 누구의 하루를 살아볼까요?'}</span></div>
    <div class="profile"><div class="document"><div class="id-card">
      <svg class="landscape" viewBox="0 0 400 65" aria-hidden="true">
        <path fill="#5b968c" opacity=".13" d="M0 29 20 20 52 39 93 21 125 45 151 40 180 52 210 43 231 50 265 38 282 45 311 34 325 38 362 14 372 18 400 0V65H0Z"/>
        <path fill="#387674" opacity=".18" d="M0 37 58 49 75 44 137 54 188 57 242 51 281 54 323 40 349 46 400 19V65H0Z"/>
        <path fill="#1d5970" opacity=".18" d="M0 46Q62 69 120 57T262 61Q338 59 400 37V65H0Z"/>
      </svg>
      <div class="issuer"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true">
        ${[0,60,120].map(a => `<ellipse cx="12" cy="12" rx="4.4" ry="10.8" transform="rotate(${a} 12 12)"/>`).join('')}
      </svg><span>시민증</span><small translate="no">KO-OP KOREA</small></div>
      <div class="identity">
        <div class="photo" aria-hidden="true"><svg viewBox="0 0 80 100" fill="#85a3b9"><circle cx="40" cy="36" r="19"/><path d="M0 100Q1 63 40 63T80 100Z"/></svg><canvas hidden width="240" height="300"></canvas></div>
        <div><h3 id="koop-name" data-pn>${esc(n.displayName)}</h3>
          <div class="role"><span>${esc(n.age)}세</span>, <span>${esc(role)}</span></div>
          <div class="fact"><small>생년월일</small><span>${birthday(n)} <em>(가상)</em></span></div>
          ${address ? `<div class="fact"><small>거주지</small><span data-pl>${esc(address)}</span></div>` : ''}
        </div>
      </div>
    </div>
    </div><div class="details">
    ${hasIntro ? `<p class="p">${national ? '<b>관심사</b> ' : ''}${esc(intro)}</p>` : ''}
    <div class="n"><time><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="9.5"/><path d="M12 6v6l4 2"/></svg>${hh}</time>
      <div class="activity"><b>${esc(AK[meal(b[2], bs.h)] || '외출 중')}</b><small><span data-pl>${esc(an.label)}</span> <span>${d < 120 ? '바로 이 근처' : d.toLocaleString() + 'm 앞'}</span></small></div>
    </div></div></div></div>
    <div class="b"><button type="button" class="ui-b pri y" autofocus>이 사람으로 살기</button><button type="button" class="ui-b">내 모습으로 시작</button></div>`;
  // 8차: 카드는 고를 때까지 기다리는 창이라 뒤를 살짝 어둡게 덮는다 (폰에서 카드가 조이스틱, 버튼과 겹쳐 보이던 것). 바깥을 누르면 이 사람으로 산다
  const bd = D.createElement('dialog'); bd.id = 'koop-bd'; bd.setAttribute('aria-labelledby', 'koop-name');
  bd.append(el); D.body.appendChild(bd);
  G.keys?.clear();
  G.mobile?.clearVirtualInputs?.();
  bd.showModal?.();
  let open = true;
  Promise.resolve(arrival.appearance).then(applied => {
    if (applied !== false && open && current() && G.avatar?.drawIdPhoto)
      G.avatar.drawIdPhoto(el.querySelector('canvas'), G.renderer);
  }).catch(e => console.warn('[avatar photo]', e));
  G.ensureUi?.().then(u => u?.addBusy?.(() => open)).catch(() => {});
  D.exitPointerLock?.();
  requestAnimationFrame(() => {
    if (!open) return;
    if (!current()) return close(true);
    el.classList.add('on'); bd.classList.add('on');
  });
  const close = (keep, lock = true) => {
    if (!open) return; open = false; el.classList.remove('on'); setTimeout(() => { bd.remove(); s.remove(); }, 300); // 카드가 사라지는 0.3초 동안도 뒤를 덮어 둔다 (반쯤 보이는 카드가 버튼과 겹쳐 보이지 않게)
    removeEventListener('keydown', kd, true);
    clearInterval(mv);
    if (!current()) return;
    if (!keep) void npc.liveAs(void 0);
    else {
      toast?.('💡 할 일은 왼쪽 위 장소 카드 아래 줄에 늘 보여요. 카드를 누르면(PC는 마우스를 올리면) 장소와 이 사람 정보가 펼쳐져요');
      // 선택 시간이 있는 첫 이야기는 안내와 메뉴가 끝난 뒤 시작한다.
      const story = () => {
        if (!current()) return;
        if (D.hidden || busy() || D.getElementById?.('god-wake') || D.getElementById?.('ui-coach')?.classList.contains('open')) {
          setTimeout(story, 1000);
          return;
        }
        import(new URL('god/vignette.js', D.baseURI).href).then(m => current() && m.start(n, bs.h)).catch(() => {});
      };
      setTimeout(story, 4000);
    }
    if (lock && G.ui?.settings?.guide && !matchMedia('(pointer: coarse)').matches)
      G.renderer?.domElement?.requestPointerLock?.()?.catch?.(() => {});
  };
  // 고르지 않고 움직이거나(30 m) 순간이동, 집,가게에 들어가면 이미 깃든 상태 그대로 받아들인 것으로 보고 닫는다. 예전엔 카드가 수영, 비행, 집 안까지 화면 아래를 계속 가렸다
  const mv = setInterval(() => { if (!current() || left()) close(true); }, 500);
  const [yes, no] = el.querySelectorAll('button');
  // 모달 아래의 검색, 이동, 메뉴 단축키를 막는다. 시민을 떠나는 선택은 두 번째 버튼뿐이다.
  const kd = e => {
    e.stopImmediatePropagation();
    if (e.key === 'Escape') { e.preventDefault(); close(true, false); }
    if (e.key === 'Tab') {
      const sheet = el.querySelector('.sheet');
      const order = sheet.scrollHeight > sheet.clientHeight ? [sheet, yes, no] : [yes, no];
      e.preventDefault();
      order[(order.indexOf(D.activeElement) + (e.shiftKey ? -1 : 1) + order.length) % order.length].focus();
    }
  };
  addEventListener('keydown', kd, true);
  bd.oncancel = e => { e.preventDefault(); close(true, false); };
  yes.onclick = () => close(true); no.onclick = () => close(false);
  bd.onclick = e => { if (e.target === bd) close(true); };
}
