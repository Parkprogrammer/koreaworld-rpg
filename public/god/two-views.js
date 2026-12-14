// 동네 두 컷. 사진을 찍을 때만 이미 그려진 게임 화면의 가운데 정사각형을 읽는다.
// 사진은 시민별 최근 한 쌍, 이 브라우저의 최근 여덟 명까지만. 좌표나 개인 대화, HUD는 남기지 않는다.
const SIZE = 384, LIMIT = 8;
const CSS = `
#god-wish .film,#god-wish.framing>:is(.wm,.ws,.duo){display:none}
#god-wish.framing{padding-right:10px;pointer-events:auto;width:min(246px,48vw);border-color:#76e6ce88;background:#11282def}
#god-wish.framing .film{display:block;color:#f5fffc;line-height:1.45}
#god-wish .film h4{font:inherit;color:#9bf4da;font-weight:800;padding:0 24px 0 0;margin:0;min-height:28px}
#god-wish .film p{margin:4px 0 6px}
#god-wish .film .row{display:flex;align-items:center;gap:5px}
#god-wish .film button{cursor:pointer;flex:auto;min-height:32px;padding:4px;border:none;border-radius:8px;font:inherit;color:inherit;background:#ffffff18;line-height:1.3}
#god-wish .film button.shutter{color:#103c38;background:#96f0d9;font-weight:800}
#god-wish .film button:active{opacity:.7}
#god-wish .film button:disabled{cursor:wait;opacity:.65}
#god-wish .film .meter{font-variant-numeric:tabular-nums;color:#9bf4da;font-weight:700}
#god-wish .film canvas{display:block;width:100%;border-radius:2px;aspect-ratio:1}
#god-wish .film .pair>*{position:relative;background:#fff9ea;color:#173c39;flex:1;min-width:0;padding:3px;border-radius:4px}
#god-wish .film .pair .fav:after{content:"♥";position:absolute;right:4px;bottom:4px;font-size:14px;color:#ff786c;text-shadow:0 1px 4px #450909}
#god-wish .film .thumb{flex:none;width:44px;border:2px solid #fff9ea}
#god-wish .film .note{color:#b8d6d0;font-size:10px}
@media(max-height:660px){#god-wish .film .pair{max-width:124px;margin:auto}}
@media(min-width:740px) and (max-height:460px){
  body.mb-land #god-wish .film .pair{float:left;width:41%;margin:0 8px 0 0}
  body.mb-land #god-wish .film p{margin-top:0}
}
`;

// 카메라를 돌리는 것만으로도 끝낼 수 있다. 큰 이동은 다른 동네로 보고 다시 찍도록 한다.
export function compare(first, view) {
  const m = Math.hypot(first.x - view.x, first.z - view.z);
  const angle = Math.abs(Math.atan2(Math.sin(view.yaw - first.yaw), Math.cos(view.yaw - first.yaw))) * 180 / Math.PI;
  return { m: Math.floor(m), angle: Math.floor(angle), kind: m > 80 ? 'far' : m >= 12 ? 'walk' : angle >= 90 ? 'turn' : '' };
}

// 선택에 대한 시민의 대사. 게임용 글이며 심리 모형이나 생활 기록은 바꾸지 않는다.
export function reply(kind, pick, sit) {
  const quiet = ['busy', 'low', 'st_work', 'st_health', 'st_study'].includes(sit);
  if (kind === 'past') {
    if (quiet) return pick ? '전 지난번이요. 그날은 좀 느리게 흘렀죠.' : '저도 지난번이요. 이걸 또 같이 보네요.';
    return pick ? '저도 오늘이요. 다음엔 어디서 찍을까요?' : '전 오늘이요. 다시 만난 날이잖아요.';
  }
  if (kind === 'turn') {
    if (quiet) return pick ? '저도 뒤쪽이요. 늘 앞만 보고 다녔거든요.' : '전 뒤쪽이요. 가끔은 돌아봐도 되겠어요.';
    return pick ? '전 첫 장이요. 저쪽으로 쭉 가 보고 싶어요.' : '저도 첫 장이요. 이 길 끝이 궁금해졌어요.';
  }
  if (quiet) return pick ? '전 처음 그 자리요. 거기서 조금 더 쉴걸.' : '저도 첫 장이요. 잠깐 멈춘 게 좋았어요.';
  return pick ? '저도 두 번째요. 우리 조금만 더 걸을까요?' : '전 두 번째요. 몇 걸음에 이렇게 달라지네요.';
}

// 쓰기와 오래된 사진 정리를 한 트랜잭션에서 한다. 저장 불가 시에도 지금 찍은 사진은 내려받을 수 있다.
function album(id, record) {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open('koop-two-views', 1);
    req.onupgradeneeded = () => req.result.createObjectStore('pairs').createIndex('date', 'at');
    req.onerror = reject;
    req.onsuccess = () => {
      const db = req.result;
      const tx = db.transaction('pairs', record ? 'readwrite' : 'readonly'), store = tx.objectStore('pairs');
      const op = record ? store.put(record, id) : store.get(id);
      if (record) {
        const keys = store.index('date').getAllKeys();
        keys.onsuccess = () => { for (const key of keys.result.slice(0, -LIMIT)) store.delete(key); };
      }
      tx.oncomplete = () => resolve(op.result);
      tx.onabort = reject;
      db.close();
    };
  });
}

function canvas(source) {
  const c = document.createElement('canvas'), side = Math.min(source.width, source.height);
  if (!side) throw Error('no frame');
  c.width = c.height = SIZE;
  c.getContext('2d').drawImage(source, (source.width - side) / 2, (source.height - side) / 2, side, side, 0, 0, SIZE, SIZE);
  return c;
}
const encode = c => new Promise((resolve, reject) => c.toBlob(blob => blob ? resolve(blob) : reject(), 'image/jpeg', .83));

// 게임 루프가 먼저 예약한 다음 프레임에서 읽는다. 프레임 제한으로 건너뛴 화면은 기다린다.
function nextShot(g, active, take) {
  return new Promise((resolve, reject) => {
    const start = g.worldFrames;
    let tries = 0;
    function read() {
      try {
        if (!active() || document.hidden || ++tries > 60) return reject();
        if (g.worldFrames === start) return requestAnimationFrame(read);
        resolve(take());
      } catch (error) { reject(error); }
    }
    requestAnimationFrame(read);
  });
}

function printPair(images, pick, title, line) {
  const c = document.createElement('canvas');
  c.width = SIZE * 2 + 60; c.height = SIZE + 154;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fff9ea'; ctx.fillRect(0, 0, c.width, c.height);
  ctx.fillStyle = '#17544d'; ctx.font = 'bold 24px sans-serif'; ctx.fillText(title, 24, 42, c.width - 48);
  images.forEach((image, i) => ctx.drawImage(image, 24 + i * (SIZE + 12), 64));
  ctx.fillStyle = '#fa604f'; ctx.font = '36px sans-serif'; ctx.fillText('♥', SIZE - 20 + pick * (SIZE + 12), SIZE + 52);
  ctx.fillStyle = '#19312f'; ctx.font = '24px sans-serif'; ctx.fillText(line, 24, SIZE + 116, c.width - 48);
  c.toBlob(blob => {
    if (!blob) return;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'ko-op-pair.jpg'; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  }, 'image/jpeg', .92);
}

export function mount({ el, n, npc, sit, L, esc }) {
  const g = window.__game, D = document;
  if (!D.getElementById('two-views-css')) {
    const style = D.createElement('style'); style.id = 'two-views-css'; style.textContent = CSS; D.head.appendChild(style);
  }
  const panel = D.createElement('div'); panel.className = 'film'; panel.translate = false; el.appendChild(panel);
  const active = () => el.isConnected && el.classList.contains('framing') && npc.life?.n === n;
  const name = L(n.displayName || '동네 주민');
  let images = [], first, kind, result, busy = false, loaded = false, notice = '', session = 0;
  const view = () => {
    const { mode, pos, camYaw } = g.st;
    return mode === 'walk' && Number.isFinite(camYaw) && !window.__loopHook ? { x: pos.x, z: pos.z, yaw: camYaw } : null;
  };
  const text = k => esc(L(k));
  const btn = (a, label, style = '') => `<button type="button" data-do="${a}" class="${style}">${text(label)}</button>`;
  const again = () => btn('again', '다시 찍기');
  function tick() {
    if (!active() || busy || images.length !== 1) return;
    if (first.past) return;
    const now = view(), p = now && compare(first, now), meter = panel.querySelector('.meter');
    const msg = !p ? L('걸을 때 찍을 수 있어요.') : p.kind === 'far' ? L('너무 멀어요. 첫 장부터 다시 찍어 볼까요?')
      : p.kind ? L('좋아요! 이제 찍어 봐요.') : `${p.angle}° / 90°　${p.m} / 12 m`;
    if (meter.textContent !== msg) meter.textContent = msg;
  }
  function draw() {
    const focus = el.contains(D.activeElement);
    let content = '', title = name + ' / ' + L('동네 두 컷');
    if (result) {
      title = name + ' / ' + new Date(result.at + 9 * 36e5).toISOString().slice(0, 10);
      content = `<div class="row pair"><div></div><div></div></div><p>“${text(result.line)}”</p>
        <div class="row">${btn('print', '사진 받기', 'shutter')}${again()}</div>`
        + (result.photos ? `<div class="row" style="margin-top:4px">${btn('past', '♥ 지난 사진에 이어 찍기')}</div>` : '');
    } else if (images.length === 2) {
      content = `<p>${text('어느 쪽이 더 좋아요? 사진을 골라 주세요.')}</p>
        <div class="row pair">${btn('0', '첫 장')}${btn('1', '두 번째 장')}</div>`;
    } else if (first) {
      content = `<div class="row hint"><p>${text(first.past ? '지난번에 고른 사진 옆에 오늘을 담아 봐요.' : '시점을 90° 돌리거나 12m 더 가 볼까요?')}</p></div>
        <p class="meter"></p><div class="row">${btn('snap', '두 번째 컷', 'shutter')}${again()}</div>`;
    } else {
      content = `<p>${text('오늘 본 길을 두 장만 남겨요. 마음에 드는 쪽을 보고 찍어 봐요.')}</p>
        <div class="row">${btn('snap', '첫 컷 찍기', 'shutter')}</div>`;
    }
    panel.innerHTML = `<h4>${esc(title)}</h4>${content}<div class="note"></div>`;
    if (images.length === 1) {
      images[0].className = 'thumb'; panel.querySelector('.hint').prepend(images[0]);
    } else if (images.length === 2) {
      panel.querySelectorAll('.pair>*').forEach((slot, i) => {
        images[i].className = ''; slot.prepend(images[i]);
        if (result?.pick === i) slot.className = 'fav';
      });
    }
    panel.querySelector('.note').textContent = notice;
    tick();
    if (focus) panel.querySelector('button')?.focus({ preventScroll: true });
  }
  async function snap(button) {
    const run = session;
    busy = true; button.setAttribute('aria-busy', 'true'); button.textContent = L('찍는 중');
    try {
      const shot = await nextShot(g, () => active() && run === session, () => {
        const now = view(), change = first?.past ? { kind: 'past' } : now && first && compare(first, now);
        if (!now || (first && (!change.kind || change.kind === 'far'))) return null;
        return { now, kind: change?.kind, image: canvas(g.renderer.domElement) };
      });
      if (!shot) notice = L(first && view() ? '다른 각도나 자리에서 찍어 주세요.' : '걸을 때 찍을 수 있어요.');
      else {
        notice = ''; images.push(shot.image);
        first ||= shot.now; kind = shot.kind;
        const pending = !el.classList.contains('ok');
        dispatchEvent(new CustomEvent('koop:act', { detail: { fx: 'flash', icon: '📸' } }));
        if (pending && el.classList.contains('ok')) notice = el.querySelector('.wm small')?.textContent || '';
      }
    } catch { if (run === session) notice = L('화면을 담지 못했어요. 다시 찍어 주세요.'); }
    finally { busy = false; if (active()) draw(); }
  }
  async function pick(index) {
    const chosen = result = { pick: index, line: reply(kind, index, sit), at: Date.now() };
    notice = L('저장 중'); draw();
    try {
      const photos = await Promise.all(images.map(encode));
      await album(n.uuid, { ...chosen, photos });
      if (result === chosen) notice = L('이 기기에 최근 8명까지 한 쌍씩 보관해요.');
    } catch { if (result === chosen) notice = L('저장 공간이 없어요. 사진 받기로 간직하세요.'); }
    if (active() && result === chosen) panel.querySelector('.note').textContent = notice;
  }
  panel.onclick = e => {
    const b = e.target.closest('[data-do]'); if (!b || !active() || busy) return;
    const action = b.dataset.do;
    if (action === 'snap') snap(b);
    else if (action === 'past' && result?.photos) {
      images = [images[result.pick]]; first = { past: true }; result = null; notice = ''; draw();
    }
    else if (action === 'again') { result = first = null; images = []; notice = ''; draw(); }
    else if (action === 'print') printPair(images, result.pick, panel.querySelector('h4').textContent, L(result.line));
    else if (!result && images.length === 2) pick(+action);
  };
  return {
    tick,
    close() { session++; el.classList.remove('framing'); },
    async open() {
      el.classList.add('framing');
      if (loaded) return draw();
      const run = ++session;
      panel.textContent = L('사진을 꺼내는 중');
      try {
        const entry = await album(n.uuid);
        if (entry) {
          const pair = await Promise.all(entry.photos.map(async blob => {
            const bitmap = await createImageBitmap(blob);
            try { return canvas(bitmap); } finally { bitmap.close(); }
          }));
          if (active() && run === session) {
            images = pair; result = entry;
          }
        }
      } catch { /* 저장소가 없어도 촬영한다. */ }
      if (active() && run === session) { loaded = true; draw(); }
    },
  };
}
