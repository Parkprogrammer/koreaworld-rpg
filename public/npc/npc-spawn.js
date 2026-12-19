// 랜덤 시민 빙의 시작 (번들 밖, 첫 시작 기본값일 때만 src/main.js가 시작 버튼을 누른 뒤 불러온다).
// index.html이 public/data/npc/spawn-pool.json에서 고른 시민(u)과 그 사람의 낮 일과 한 순간(h)으로
// 시민으로 살아보기(npc-ui liveAs)를 조용히 시작하고, 누구인지, 지금 무엇을 하러 어디로 가는지 소개 카드를 띄운다.
// 스폰 자리는 역 출구 앞 보도라서 건물 안, 차도, 물 위에 떨어지지 않는다. 카드의 한 번 누르기로 내 모습으로 돌아간다.
// 9차: 영어 화면에서는 직업, 구, 장소는 사전과 로마자로(data-pl), 한국어 소개 글(페르소나)은 숨긴다.
import { nearLeisure } from './npc-ui.js';
const D = document, esc = s => String(s ?? '').replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
// 페르소나 첫 문장 (데이터가 중간에 잘려 있으면 마지막 쉼표까지만, 끝에 …)
const pers = t => { t = String(t).split(/(?<=[.!?])\s/)[0]; if (!/…$/.test(t)) return t; let k = -1; for (const m of t.matchAll(/(?:며|고|서|으로|지만|는데),?\s/g)) if (m.index > 12) k = m.index + m[0].trimEnd().length; return (k > 0 ? t.slice(0, k).replace(/,$/, '') : t.slice(0, t.lastIndexOf(' '))) + '…'; };
const AK = {
  commute_transit: '출퇴근길', work_focus: '일하는 중', lunch_local: '점심 먹으러 가는 길', breakfast_local: '아침 먹으러 가는 길', dinner_local: '저녁 먹으러 가는 길', park_leisure: '동네 산책', social_chat: '이웃 만나러 가는 길',
  rain_shelter: '비 피하는 중', errand_shop: '장보기, 볼일', cafe_break: '카페에서 쉬기', dog_walk: '반려견 산책', exercise_run: '운동하러 가는 길', hike: '등산 가는 길', night_fountain: '밤 산책', home_rest: '집에서 쉬는 중', // 13차: 집에서 쉬는데 '외출 중'
};
const meal = (k, h) => k === 'lunch_local' && h < 10 ? 'breakfast_local' : k === 'lunch_local' && h >= 16 ? 'dinner_local' : k; // 식사 칸 이름은 시각으로 (아침 10시 전, 저녁 16시 뒤)
const CSS = `#koop-me{position:fixed;left:50%;top:max(84px,calc(env(safe-area-inset-top,0px) + 76px));transform:translate(-50%,-8px);z-index:45;width:min(400px,92vw);padding:16px 18px 14px;border-radius:18px;
background:linear-gradient(160deg,#1b2333f2,#0e131cf5);color:#e5e7eb;box-shadow:0 18px 50px #0008;border:1px solid #ffffff1f;font:500 13px/1.5 system-ui,-apple-system,'Apple SD Gothic Neo','Malgun Gothic',sans-serif;opacity:0;transition:opacity .25s,transform .25s}
/* Opening the modal immediately moves focus. Paint the card then, even
   when the first 3D frame stalls. Fade only on dismissal. */
#koop-me.on{opacity:1;transform:translate(-50%,0);transition-property:transform}
@media(prefers-reduced-motion:reduce){#koop-me,#koop-me.on{transition:none}}
#koop-me .g{margin:0 0 10px;padding:0 0 10px;border-bottom:1px solid #ffffff14;color:#e9d5ff;font-size:12.5px;line-height:1.55}#koop-me .k{font-size:11px;font-weight:800;letter-spacing:.08em;color:#fbbf24}
#koop-me h3{margin:2px 0 2px;font-size:19px;color:#fff}#koop-me .s{color:#9ca3af;font-size:12.5px}#koop-me .p{margin:8px 0 0;color:#cbd5e1;font-size:12.5px}
#koop-me .n{margin:10px 0 0;padding:9px 11px;border-radius:11px;background:#ffffff0f;display:grid;grid-template-columns:auto 1fr;gap:2px 9px;align-items:center}
#koop-me .n b{color:#fff}#koop-me .n i{font-style:normal;font-size:20px;grid-row:1/3}#koop-me .n small{color:#9ca3af}
#koop-me .b{display:flex;gap:8px;margin-top:12px}#koop-me button{all:unset;cursor:pointer;flex:1;text-align:center;padding:9px 10px;border-radius:10px;font-weight:800;font-size:13px;background:#ffffff14;color:#e5e7eb}
#koop-me button.y{background:#f8fafc;color:#0b0f16}#koop-me button:hover{filter:brightness(1.12)}body.photo-mode #koop-me{display:none}html[lang=en] #koop-me .p{display:none}
body.mb-touch #koop-me{top:auto;bottom:calc(env(safe-area-inset-bottom,0px) + 16px);transform:translate(-50%,8px)}body.mb-touch #koop-me.on{transform:translate(-50%,0)}
#koop-bd{position:fixed;inset:0;width:100%;height:100%;max-width:none;max-height:none;margin:0;padding:0;border:0;z-index:44;background:#0000;transition:background .3s}#koop-bd.on{background:#00000047}#koop-bd::backdrop{background:transparent}
#koop-me button:focus-visible{outline:3px solid #7dd3fc;outline-offset:2px}
/* 메뉴의 모달 감지보다 카드가 먼저 뜰 수 있다. 이 스타일은 배경과 함께 사라진다. */
body.mb-touch:not(.photo-mode) :is(#mb-root,#mb-top,#npc-life-btn,#life-pill,#hud,#toast,#npc-prompt,.ci-prompt,#seoul-metro-prompt){visibility:hidden!important}
#koop-me{max-height:calc(100vh - 16px);max-height:calc(100dvh - 16px);overflow:auto;box-sizing:border-box}
body.mb-touch #koop-me .b{position:sticky;bottom:0;background:#101621;border-radius:10px}
body.mb-touch #koop-me button{box-sizing:border-box;min-height:42px}
body.mb-touch.mb-land #koop-me{bottom:8px;width:min(514px,92vw);padding:10px 16px}
body.mb-touch.mb-land #koop-me .g{margin-bottom:6px;padding-bottom:6px}
body.mb-touch.mb-land #koop-me .b{margin-top:8px}`;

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
  // 20차: 이어서 살기(bs.cont)는 저장한 자리(부팅 자리)와 시각 그대로. 일과 자리로 옮기지 않고 소개 카드와 강림도 건너뛴다
  const arrival = { keep: !!bs.cont }, st = G.st;
  await npc.liveAs(n, 1, bs.h, arrival);
  const life = 'life' in arrival ? arrival.life : npc.life;
  const current = () => npc.life === life;
  if (life?.n !== n || !current()) return;
  // 첫 장면은 계속 선택한 코디를 기다린다. 느린 기기에서 도시가 먼저
  // 열리면 강림과 확인을 옷이 다 만들어질 때까지 늦추지 않는다.
  const ready = () => { if (current()) onReady?.(); };
  if (arrival.appearance?.then) arrival.appearance.then(ready, e => { console.warn('[avatar]', e); ready(); });
  else ready();
  if (bs.cont) { const tr = globalThis.__i18n?.tr?.('▶ {0} 씨의 하루를 이어서 살아요') ?? '▶ {0} 씨의 하루를 이어서 살아요'; toast?.(tr.replace('{0}', globalThis.__i18n?.person?.(n.displayName) ?? n.displayName)); return; }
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
  el.innerHTML = (pro ? `<p class="g">이 사람의 하루를 살며 소원 하나를 들어주세요. 곧 왼쪽 아래에 ⭐ 소원이 떠요. 걷거나 ‘일정 따라가기’로 움직여요.</p>` : '')
    + `<div class="k">오늘 당신이 깃든 사람</div><h3 id="koop-name" data-pn>${esc(n.displayName)}</h3>`
    + `<div class="s"><span>${n.age}세</span>, ${/^무직$|^$/.test(n.occupation || '') ? '<span>동네 주민</span>' : `<span>${esc(n.occupation)}</span>`}, <span data-pl>${esc(n.districtShort)}</span></div>`
    + (n.persona ? `<p class="p" translate="no">${esc(pers(n.persona))}</p>` : '')
    + `<div class="n"><i>🕒</i><b><span>${hh}</span> <span>${esc(AK[meal(b[2], bs.h)] || '외출 중')}</span></b><small><span data-pl>${esc(an.label)}</span> <span>${d < 120 ? '바로 이 근처' : d.toLocaleString() + 'm 앞'}</span></small></div>`
    + `<div class="b"><button type="button" class="y">이 사람으로 살기</button><button type="button">내 모습으로 시작</button></div>`;
  // 8차: 카드는 고를 때까지 기다리는 창이라 뒤를 살짝 어둡게 덮는다 (폰에서 카드가 조이스틱, 버튼과 겹쳐 보이던 것). 바깥을 누르면 이 사람으로 산다
  const bd = D.createElement('dialog'); bd.id = 'koop-bd'; bd.setAttribute('aria-labelledby', 'koop-name');
  bd.append(el); D.body.appendChild(bd);
  G.keys?.clear();
  G.mobile?.clearVirtualInputs?.();
  bd.showModal?.();
  let open = true;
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
      if (!globalThis.__tipOnce) globalThis.__tipOnce = 1, toast?.('💡 할 일은 왼쪽 위 장소 카드 아래 줄에 늘 보여요. 카드를 누르면(PC는 마우스를 올리면) 장소와 이 사람 정보가 펼쳐져요'); // 19차 비평: 깃들 때마다 같은 안내가 떴다. 한 세션에 한 번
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
    if (e.key === 'Tab') { e.preventDefault(); (D.activeElement === yes ? no : yes).focus(); }
  };
  addEventListener('keydown', kd, true);
  bd.oncancel = e => { e.preventDefault(); close(true, false); };
  yes.onclick = () => close(true); no.onclick = () => close(false);
  bd.onclick = e => { if (e.target === bd) close(true); };
}
