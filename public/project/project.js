(() => {
  'use strict';
  const root = document.documentElement;
  const lang = root.lang;
  const pick = (ko, en) => lang === 'ko' ? ko : en;
  const $ = selector => document.querySelector(selector);
  const all = selector => Array.from(document.querySelectorAll(selector));
  const two = n => String(n).padStart(2, '0');
  const number = n => n.toLocaleString('en-US');

  root.classList.add('ready');
  for (const el of all('[data-ko]')) {
    const attr = el.tagName === 'IMG' ? 'alt' : el.tagName === 'INPUT' ? 'placeholder' : 'aria-label';
    el.setAttribute(attr, el.dataset[lang]);
  }

  function navigation() {
    const menu = $('#menu'), list = $('#sections');
    const sections = all('#sections a').map(link => [link, $(link.hash)]);
    function toggle(open) {
      list.classList.toggle('open', open);
      menu.setAttribute('aria-expanded', open);
    }
    menu.onclick = () => {
      const open = !list.classList.contains('open');
      toggle(open);
      if (open) list.querySelector('a').focus({preventScroll:true});
    };
    document.addEventListener('click', event => {
      if (!menu.contains(event.target)) toggle(false);
    });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && list.classList.contains('open')) {
        toggle(false);
        menu.focus();
      }
    });
    document.addEventListener('focusin', event => {
      if (!event.target.closest('.mast')) toggle(false);
    });
    matchMedia('(max-width:920px)').addEventListener('change', () => toggle(false));

    function target() {
      const el = document.getElementById(location.hash.slice(1));
      if (el instanceof HTMLDetailsElement) {
        el.open = true;
        // A collapsed disclosure near the document end may have scrolled only partway.
        el.scrollIntoView();
      }
      for (const link of all('.switch')) link.hash = location.hash;
    }
    target();
    addEventListener('hashchange', target);
    // An already-active fragment does not fire hashchange when a disclosure is closed.
    for (const link of all('[href="#data"]')) link.onclick = () => { $('#data').open = true; };

    let queued = false, current = null;
    function highlight() {
      queued = false;
      const edge = Math.max(110, innerHeight * .24);
      const active = scrollY + innerHeight >= root.scrollHeight - 5
        ? sections.at(-1) : sections.filter(([, part]) => part.getBoundingClientRect().top <= edge).at(-1);
      if (current === active) return;
      current = active;
      for (const [link] of sections) link.removeAttribute('aria-current');
      if (active) active[0].setAttribute('aria-current', 'location');
    }
    function schedule() {
      if (!queued) requestAnimationFrame(highlight);
      queued = true;
    }
    addEventListener('scroll', schedule, {passive:true});
    addEventListener('resize', schedule);
    addEventListener('load', schedule);
    schedule();
  }

  function gallery() {
    const views = [
      ['namsan', pick('서울, 남산', 'Namsan, Seoul'), pick('해질녘 남산서울타워와 서울 도심', 'Namsan Seoul Tower at sunset')],
      ['gwanghwamun', pick('서울, 광화문', 'Gwanghwamun, Seoul'), pick('경복궁 정문 광화문의 기와지붕과 돌담', 'Tiled roofs and stone walls of Gwanghwamun Gate')],
      ['gangnam', pick('서울, 강남역', 'Gangnam Station, Seoul'), pick('강남역 주변 오피스 빌딩 사이로 이어진 밤거리', 'A street at night between office towers near Gangnam Station')],
      ['yeouido', pick('서울, 여의도', 'Yeouido, Seoul'), pick('한강에서 바라본 여의도 빌딩과 다리', 'Towers and bridges of Yeouido seen from the Han River')],
      ['jamsil', pick('서울, 잠실', 'Jamsil, Seoul'), pick('잠실의 고층 빌딩과 한강에 비친 노을', 'A high-rise in Jamsil and the sunset reflected in the Han River')]
    ];
    const panorama = $('#panorama'), cover = $('#cover-zoom'), viewer = $('#viewer');
    const full = $('#full'), caption = $('#caption');
    let slide = 0, group = [], index = 0;
    const turn = (i, step, length) => (i + step + length) % length;
    function show(step) {
      slide = turn(slide, step, views.length);
      const [file, place, alt] = views[slide];
      cover.href = 'img/seoul-' + file + '.webp';
      panorama.src = cover.href;
      panorama.alt = alt;
      $('#location').textContent = place;
      $('#position').textContent = two(slide + 1) + ' / ' + two(views.length);
    }
    function preview(step) {
      if (group[0] === cover) show(step);
      index = turn(index, step, group.length);
      const link = group[index], image = link.querySelector('img');
      full.src = link.href;
      full.alt = image.alt;
      caption.textContent = image.alt;
      viewer.querySelector('.turns').hidden = group.length === 1 && link !== cover;
    }
    function arrows(event, move) {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        move(event.key === 'ArrowLeft' ? -1 : 1);
      }
    }
    function swipe(el, move) {
      let x, y;
      el.addEventListener('touchstart', e => {
        x = e.touches.length === 1 ? e.touches[0].clientX : null;
        y = e.touches[0].clientY;
      }, {passive:true});
      el.addEventListener('touchend', e => {
        if (x === null || e.touches.length) return;
        const dx = e.changedTouches[0].clientX - x, dy = e.changedTouches[0].clientY - y;
        if (Math.abs(dx) > Math.max(45, Math.abs(dy) * 1.5)) move(dx > 0 ? -1 : 1);
      }, {passive:true});
    }
    show(0);
    for (const btn of all('[data-step]')) btn.onclick = () => show(+btn.dataset.step);
    $('#street').onkeydown = e => arrows(e, show);
    swipe(panorama, show);
    if (!viewer.showModal) return;
    for (const link of all('[data-view]')) {
      link.setAttribute('aria-haspopup', 'dialog');
      link.onclick = event => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        group = all('[data-view]').filter(el => el.dataset.view === link.dataset.view);
        index = group.indexOf(link);
        preview(0);
        viewer.showModal();
      };
    }
    for (const btn of all('[data-view-step]')) btn.onclick = () => preview(+btn.dataset.viewStep);
    $('#close').onclick = () => viewer.close();
    viewer.onclick = e => { if (e.target === viewer) viewer.close(); };
    viewer.onkeydown = e => arrows(e, preview);
    swipe(full, preview);
  }

  function finder() {
    const atlas = $('landmark-atlas'), query = $('#find');
    if (!atlas.sites) return;
    for (const span of all('h2 [data-atlas-count]')) span.textContent = number(atlas.sites.length);
    const normalize = s => s.normalize('NFC').toLowerCase().replace(/[\s'-]/g, '');
    const names = atlas.sites.map(normalize), buttons = all('[data-site]');
    let matches = [], active = -1;
    const hint = $('#site-hint'), tile = $('#tile');
    function describe(id, docked) {
      // Moving across the sheet must not displace a search result.
      if (!docked && id !== undefined && (query.value || !tile.hidden)) return;
      tile.hidden = !docked;
      active = matches.indexOf(id);
      $('#site-title').textContent = atlas.sites[id] || '';
      $('#matches').textContent = !matches.length ? pick('일치하는 장소가 없습니다.', 'No matching sites.')
        : active === -1 ? number(matches.length) + pick('곳', ' sites')
        : number(active + 1) + ' / ' + number(matches.length);
      for (const btn of buttons) btn.disabled = matches.length === 0;
      hint.hidden = id !== undefined || !matches.length;
    }
    function seek(delta) {
      if (!matches.length) return;
      const i = active < 0 ? (delta > 0 ? 0 : matches.length - 1)
        : (active + delta + matches.length) % matches.length;
      atlas.selectSite(matches[i], tile);
    }
    function search() {
      const q = normalize(query.value);
      matches = [];
      names.forEach((name, i) => { if (name.includes(q)) matches.push(i); });
      // An individual tower and its block often share the same name.
      const exact = q ? matches.findIndex(i => names[i] === q) : -1;
      if (exact > 0) matches.unshift(matches.splice(exact, 1)[0]);
      if (q && matches.length) atlas.selectSite(matches[0], tile);
      else {
        atlas.selectSite(null);
        describe();
      }
    }
    atlas.onSiteChange = describe;
    atlas.containLens = true;
    for (const btn of buttons) btn.onclick = () => seek(+btn.dataset.site);
    query.oninput = search;
    query.onkeydown = e => {
      if (e.isComposing) return;
      if (e.key === 'Enter') seek(e.shiftKey ? -1 : 1);
    };
    $('.finder').hidden = false;
    search();
  }

  // A small aggregate file keeps the simulation and individual records off the client.
  async function figure() {
    const plot = $('#plot'), svg = $('#curve'), district = $('#district'), hour = $('#hour');
    const days = all('[data-day]'), series = new Map();
    let day = 'wd';
    try {
      const response = await fetch('seoul-2025.csv');
      if (!response.ok) throw new Error(response.status);
      const rows = (await response.text()).trim().split(/\r?\n/).slice(1);
      for (const row of rows) {
        const [code, ko, en, kind, h, count, estimate] = row.split(',');
        if (!series.has(code)) series.set(code, { name:pick(ko, en), wd:[], we:[] });
        series.get(code)[kind][+h] = [+count, +estimate];
      }
      const complete = values => values.length === 24 && values.filter(pair => pair.every(Number.isFinite)).length === 24;
      if (series.size !== 25 || [...series.values()].some(d => !complete(d.wd) || !complete(d.we))) {
        throw new Error('Incomplete hourly data');
      }
    } catch {
      plot.textContent = pick('시간대별 자료를 불러오지 못했습니다. 아래 표에서 연구 결과를 확인하세요.', 'Hourly data could not load. The study results are in the table below.');
      plot.hidden = false;
      return;
    }
    for (const [code, {name}] of [...series].sort((a, b) => a[1].name.localeCompare(b[1].name, lang))) {
      district.add(new Option(name, code));
    }
    district.value = '11680';
    plot.hidden = false;

    function draw() {
      const values = series.get(district.value)[day];
      const w = svg.clientWidth, h = svg.clientHeight;
      if (!w || !h) return;
      const bottom = h - 30, top = 16;
      const min = Math.min(...values.flat()), max = Math.max(...values.flat());
      const rawStep = Math.max(1, (max - min) / 4);
      const power = 10 ** Math.floor(Math.log10(rawStep));
      const step = [1, 2, 2.5, 5, 10].find(n => n * power >= rawStep) * power;
      const lo = Math.floor(min / step) * step, hi = Math.ceil(max / step) * step;
      const small = w < 500, left = number(hi).length * (small ? 6.5 : 8) + 11, right = w - 13;
      const x = i => left + i * (right - left) / 23;
      const y = value => bottom - (value - lo) * (bottom - top) / (hi - lo);
      svg.replaceChildren();
      function add(tag, attrs, content) {
        const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
        for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, value);
        if (content) el.textContent = content;
        svg.append(el);
        return el;
      }
      for (let v = lo; v <= hi; v += step) {
        add('line', {x1:left, x2:right, y1:y(v), y2:y(v), class:'grid'});
        add('text', {x:left - 10, y:y(v) + 4, 'text-anchor':'end'}, number(v));
      }
      for (const tick of small ? [0, 6, 12, 18, 23] : [0, 3, 6, 9, 12, 15, 18, 21, 23]) {
        add('text', {x:x(tick), y:h - 7, 'text-anchor':'middle'}, two(tick));
      }
      const cursor = add('line', {id:'cursor', y1:top, y2:bottom});
      const dots = ['measured', 'model'].map((name, j) => {
        const points = values.map((pair, i) => x(i) + ',' + y(pair[j])).join(' ');
        add('polyline', {points, class:name});
        return add('circle', {class:name, r:j === 0 ? 6 : 5});
      });
      // The native slider covers the plotting area and stays keyboard accessible.
      hour.style.left = left - 9 + 'px';
      hour.style.width = right - left + 18 + 'px';
      hour.oninput = () => {
        const t = +hour.value, [observed, simulated] = values[t];
        const time = two(t) + ':00';
        $('#clock').textContent = time;
        hour.setAttribute('aria-valuetext', time);
        $('#observed').textContent = number(observed);
        $('#simulated').textContent = number(simulated);
        $('#split').textContent = day === 'wd' && t === 14 ? pick('보정 자료', 'Calibration') : pick('검증 자료', 'Validation');
        cursor.setAttribute('x1', x(t));
        cursor.setAttribute('x2', x(t));
        dots.forEach((dot, j) => {
          dot.setAttribute('cx', x(t));
          dot.setAttribute('cy', y(values[t][j]));
        });
      };
      hour.oninput();
    }
    district.onchange = draw;
    for (const btn of days) btn.onclick = () => {
      day = btn.dataset.day;
      for (const b of days) b.setAttribute('aria-pressed', b === btn);
      draw();
    };
    draw();
    if ('ResizeObserver' in window) new ResizeObserver(draw).observe(svg);
    else addEventListener('resize', draw);
  }

  async function credits() {
    const body = $('#lb-rows'), tabs = all('[data-lb]');
    let data;
    try {
      const response = await fetch('../data/credits.json');
      if (!response.ok) return;
      data = await response.json();
    } catch {
      return; // The contributor list in the repository remains available.
    }
    function append(parent, tag, value, css) {
      const el = document.createElement(tag);
      if (value != null) el.textContent = value;
      if (css) el.className = css;
      parent.append(el);
      return el;
    }
    function draw(view) {
      const week = view === 'week', rows = week ? data.week : data.rows;
      for (const tab of tabs) tab.setAttribute('aria-pressed', tab.dataset.lb === view);
      $('#lb-asof').textContent = week ? data.weekFrom + ' ~ ' + data.asOf
        : pick(data.asOf + ' 기준 ' + data.people + '명', data.people + ' contributors as of ' + data.asOf);
      body.replaceChildren();
      if (!rows.length) {
        append(append(body, 'tr'), 'td', pick('이번 주에는 아직 반영된 기여가 없습니다.', 'No contributions merged this week.')).colSpan = 4;
      }
      for (const r of rows) {
        const tr = append(body, 'tr');
        append(tr, 'td', r.rank);
        const who = append(tr, 'td'), name = append(who, r.github ? 'a' : 'strong', r.name);
        if (r.github) name.href = 'https://github.com/' + encodeURIComponent(r.github);
        const tier = data.tiers.find(t => t.id === r.tier);
        if (!week && tier) append(who, 'span', tier[lang], 'tier');
        if (r.areas?.length) append(who, 'small', r.areas.slice(0, 2).join(', '));
        const share = append(append(tr, 'td'), 'div', null, 'share');
        append(append(share, 'i'), 'u').style.width = Math.max(0, Math.min(100, r.share)) + '%';
        append(share, 'span', r.share.toFixed(1) + '%');
        append(tr, 'td', r.pts.toFixed(1));
      }
    }
    draw('all');
    for (const tab of tabs) tab.onclick = () => draw(tab.dataset.lb);
    $('#period').hidden = false;
  }

  function citation() {
    const source = $('#bibtex'), feedback = $('#copied');
    let timer;
    $('#copy').onclick = async () => {
      clearTimeout(timer);
      try {
        await navigator.clipboard.writeText(source.textContent);
        feedback.textContent = pick('인용 정보를 복사했습니다.', 'Citation copied.');
      } catch {
        const range = document.createRange();
        range.selectNodeContents(source);
        const selection = getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        feedback.textContent = pick('선택한 인용 정보를 직접 복사하세요.', 'Copy the selected citation manually.');
      }
      timer = setTimeout(() => { feedback.textContent = ''; }, 4000);
    };
  }

  navigation();
  gallery();
  finder();
  citation();
  figure();
  credits();
})();
