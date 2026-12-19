// Shared outdoor HUD. Existing buttons keep their original handlers and keyboard bindings.
const draw = {
star:'M12 2.5l3 6.2 6.8 1-4.9 4.8 1.1 6.8-6-3.2-6 3.2 1.1-6.8-4.9-4.8 6.8-1Z',
camera:'M4 6.5h3l2-3h6l2 3h3a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8.5a2 2 0 0 1 2-2ZM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
more:'M4 12h.2M12 12h.2M20 12h.2',
fly:'M12 21V9m0 7L3 12 1 4l11 5 11-5-2 8-9 4',
auto:'M21 3 3 11l8 2 2 8Z',
menu:'M4 6h16M4 12h16M4 18h16',
pin:'M19 10q0 5-7 12-7-7-7-12a7 7 0 1 1 14 0ZM14.5 10a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0',
route:'M21 3 3 11l8 2 2 8Z',
search:'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0M16 16l5 5',
phone:'M7 2h10q2 0 2 2v16q0 2-2 2H7q-2 0-2-2V4q0-2 2-2ZM10 18.5h4',
life:'M2 10.5 12 2l10 8.5M5 9v11a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9M9 21v-7h6v7',
people:'M13.5 8a3.8 3.8 0 1 1-7.6 0 3.8 3.8 0 1 1 7.6 0M2.5 20v-1q0-4 7.2-4t7.2 4v1M16.7 5a3.6 3.6 0 0 1 0 6.6M19 15q3 1 3 4v1',
quests:'M9 5H6q-2 0-2 2v13q0 2 2 2h12q2 0 2-2V7q0-2-2-2h-3M9 3h6v4H9ZM8.5 14l2.5 2.5 5-5',
train:'M5 16V6q0-3 7-3t7 3v10q0 2-2 2H7q-2 0-2-2ZM5 11h14M8 14.5h1m6 0h1M8 18l-3 4m11-4 3 4M12 4v7',
jump:'M12 19V4M5 11l7-7 7 7M4 21h16',
run:'M17 4a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0M5 11l2-4 5 1 3 4h5M12 8l-3 6 5 2 1 6M9 14l-3 5H2',
car:'M4 10l2-5h12l2 5M3 17v-5q0-2 2-2h14q2 0 2 2v5ZM5 18v2m14-2v2M6 13.5h2m8 0h2',
view:'M2 12q10-15 20 0-10 15-20 0ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
}
const ic=(key,size=20)=>'<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+draw[key]+'"/></svg>'

const $ = id => document.getElementById(id);
const label = (el, text) => {
  el.title = text;
  el.setAttribute('aria-label', text);
};

export function mount(game, ensureLife) {
  const body = document.body;
  const actions = [
    ['life', '나의 생활', '⇧ J', () => ensureLife().then(l => l.toggle())],
    ['people', '동네 시민', '⇧ N', () => game.ensureNpc().then(n => n.openDrawer())],
    ['quests', '퀘스트, 도감', 'J', () => $('quest-btn').click()],
    ['search', '장소 검색', '/'],
    ['phone', '스마트폰', 'I'],
    ['menu', '메뉴', 'Esc'],
    ['more', '더보기', ''],
  ];
  const counters = [];
  for (const touch of [false, true]) {
    const bar = $(touch ? 'mb-top' : 'topbar');
    const buttons = document.createDocumentFragment();
    for (const [icon, name, key, activate] of actions) {
      if (touch && icon === 'more') continue;
      const b = activate ? document.createElement('button') : $(touch ? 'mb-' + icon : icon + '-btn');
      b.type = 'button';
      b.classList.add('explore-tool');
      b.setAttribute('aria-label', name);
      b.title ||= name;
      b.innerHTML = ic(icon, touch ? 22 : 24) + (key && !touch ? '<kbd>' + key + '</kbd>' : '');
      if (icon === 'people') {
        const badge = document.createElement('span');
        badge.className = 'citizen-count';
        b.append(badge);
        counters.push(badge);
      }
      if (activate) b.onclick = async () => {
        if (b.disabled) return;
        b.disabled = true;
        try { await activate(); }
        catch (err) { console.warn('[HUD]', err); game.toast('잠시 후 다시 시도해 주세요.'); }
        finally { b.disabled = false; }
      };
      buttons.append(b);
    }
    bar.prepend(buttons);
  }

  // CSS masks replace the walking icons only. Vehicle controls keep their mode-specific text.
  for (const key of ['jump', 'car', 'fly', 'run', 'view', 'train', 'auto', 'route', 'pin', 'star', 'camera']) {
    const svg = ic(key, 24).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ');
    body.style.setProperty('--icon-' + key, 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '")');
  }
  body.classList.add('explore');
  const hud = $('hud');
  new ResizeObserver(() => {
    if (hud.offsetHeight && !hud.classList.contains('xp')) {
      body.style.setProperty('--follow-y', 'calc(var(--hud-top) + ' + hud.getBoundingClientRect().height + 'px)');
    }
  }).observe(hud);

  let lastCount, lastFace, lastName, lastLevel;
  const canvas = document.createElement('canvas');
  canvas.width = 240;
  canvas.height = 300;
  canvas.hidden = true;
  const profile = document.createElement('span');
  profile.className = 'explore-name';
  profile.innerHTML = '<span data-pn></span><b translate="no"></b>';
  function refresh() {
    if (document.hidden) return;
    const count = $('npc-pill')?.dataset.count || '';
    if (count !== lastCount) {
      for (const badge of counters) {
        badge.textContent = count;
        label(badge.parentElement, (window.__i18n?.tr?.('동네 시민') || '동네 시민') + ' ' + count);
      }
      lastCount = count;
    }
    const pill = $('life-pill');
    if (!pill) return;
    if (!profile.isConnected) pill.append(profile, canvas);
    const name = game.npc?.life?.n?.displayName || '';
    if (name !== lastName) {
      profile.firstChild.textContent = name;
      lastName = name;
    }
    const xp = game.quests?.stats?.()?.xp || 0;
    const lv = Math.floor(Math.sqrt(xp / 150)) + 1;
    if (lv !== lastLevel) profile.lastChild.textContent = 'Lv.' + (lastLevel = lv);
    const avatar = game.avatar;
    if (avatar?.ready && !avatar.wardrobeOpen && (canvas.hidden || !avatar.portraitImage || avatar.portraitImage !== lastFace)) {
      canvas.hidden = true;
      avatar.drawIdPhoto(canvas, game.renderer);
      lastFace = avatar.portraitImage;
    }
  }
  setInterval(refresh, 1000);
  refresh();
}
