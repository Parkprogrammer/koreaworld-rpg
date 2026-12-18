// English UI mode (out of bundle, loaded only when the player picks English).
// It does not touch game code: it watches the page and swaps Korean UI text for English from en.json.
// Shop signs, place names, citizen dialogue and other in-world content stay Korean on purpose.
// en.json keys are the Korean source strings; {name} or {0} marks a part that is filled in at runtime.
// A text node or title/placeholder/aria-label is matched whole (spaces squeezed), first exactly, then by pattern.
// Elements inside [translate="no"] are left alone. Switching back to Korean restores the original text.
(() => {
  if (window.__i18n) return;
  const HAN = /[가-힣]/, ATTRS = ['title', 'placeholder', 'aria-label'];
  const SKIP = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, NOSCRIPT: 1, CANVAS: 1 };
  // dist en.json (scripts/pack-chunks-v2.mjs): 자리 없는 키는 '~h' 아래 53비트 해시(36진수)로 들어 있다. 같은 해시를 셈해 찾는다
  const hk = s => { let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909); return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36); };
  const ex = new Map(), exH = new Map(), exact = { set: (k, v) => ex.set(k, v), get: k => ex.get(k) ?? (exH.size ? exH.get(hk(k)) : undefined), has: k => ex.has(k) || exH.size > 0 && exH.has(hk(k)) }, pats = [];
  const cache = new Map();
  const orig = new Map(); // Text node -> Korean source
  const outs = new WeakMap(); // Text node -> what we wrote
  const attrOrig = new Map(); // Element -> { attr: Korean source }
  let obs = null, on = false, dictP = null, adds = 0;
  const sq = s => String(s ?? '').replace(/\s+/g, ' ').trim();
  const NUM = /^\s*[\d,.%+\-\u2212]*\s*$/;
  const NUMU = '시분초세년월일명개회위곳층번주배원건대쌍km'; // a slot right before one of these is a number
  const BIG = { 천: 1e3, 만: 1e4, 억: 1e8, 조: 1e12 };
  // 12.3만 -> 123,000, 3.5억 -> 350 million, 727.9조 -> 727.9 trillion
  const big = (c, k) => {
    const t = String(c).trim(), v = parseFloat(t.replace(/,/g, '')) * k;
    if (!t) return '';
    if (!isFinite(v) || !/^[\d,.]+$/.test(t)) return part(c);
    const f = (x, w) => (Math.round(x * 10) / 10).toLocaleString('en-US') + ' ' + w;
    return v >= 1e12 ? f(v / 1e12, 'trillion') : v >= 1e9 ? f(v / 1e9, 'billion') : v >= 1e6 ? f(v / 1e6, 'million') : Math.round(v).toLocaleString('en-US');
  };
  const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  function compile(d) {
    if (d['~h']) { for (const k in d['~h']) exH.set(k, d['~h'][k]); delete d['~h']; }
    for (const k of Object.keys(d)) {
      const key = sq(k), v = d[k];
      if (!/\{\w+\}/.test(key)) { exact.set(key, v); continue; }
      const names = [], lits = [], mult = {};
      const bits = key.split(/(\{\w+\})/);
      // 세 자리 이상에 한글 한 글자만 붙은 키(택시 번호판 '{r} {a}사 {b}'): 한글 앞 자리는 숫자만. 아니면 '점심 식사 외출 동료'가 'Lunch Siksa Out Coworker'로 (10차 비평)
      const weak = (key.match(/\{\w+\}/g) || []).length >= 3 && (key.replace(/\{\w+\}/g, '').match(/[가-힣]/g) || []).length < 2;
      const re = bits.map((p, i) => {
        const m = /^\{(\w+)\}$/.exec(p);
        if (m) { names.push(m[1]); const nx = (bits[i + 1] || '')[0]; const u = BIG[nx] || ((NUMU.includes(nx) || weak && HAN.test(nx || '')) && -1); if (u) { mult[m[1]] = u; return '(\\s*[+\\-\\u2212]?\\d[\\d,.%]*\\s*)'; } return '([\\s\\S]*?)'; }
        if (p) lits.push(p);
        return esc(p);
      }).join('');
      const lit = lits.reduce((a, b) => (b.length > a.length ? b : a), '');
      if (!HAN.test(lits.join(''))) continue; // a pattern with no Korean anchor would match anything
      // Short one-slot keys such as "{0}명" only take a number or one word, so they can't swallow a sentence.
      const strict = names.length === 1 && lits.join('').replace(/\s/g, '').length <= 2;
      pats.push({ re: new RegExp('^' + re + '$'), names, mult, strict, v, lit, n: lits.join('').length, h: (lits.join('').match(/[가-힣]/g) || []).length });
    }
    pats.sort((a, b) => b.n - a.n);
  }
  // A slot's runtime value: translate it if known, else it is a name (person, place, shop) and gets romanized.
  // A route name "A ~ B" (regional bus: first and last stop) is two names: each side translated or romanized on its own (gpu-a shots-1213-l)
  const route = (t, f) => / ~ /.test(t) && t.split(' ~ ').length === 2 ? t.split(' ~ ').map(p => exact.get(p) ?? find(p) ?? f(p)).join(' ~ ') : null;
  const part = x => { const t = sq(x), pm = /^([^\p{L}\p{N}]+)([가-힣][\s\S]*)$/u.exec(t); let e = exact.get(t) ?? (pm && exact.get(pm[2]) != null ? pm[1] + exact.get(pm[2]) : units(t)); if (HAN.test(e) && !window.__i18nStrict) { e = route(e, p => romanize(p, 1)) ?? romanize(e, 1); if (HAN.test(e) && keepKo(e)) e = placeEn(e); } e = flr(e); return e !== t ? x.replace(t, e) : x; };
  // '망원동 floor 12 Apartment' -> '망원동 Apartment, floor 12' (집 이름 '망원동 12층 아파트': 층은 끝에 한 번, 10차 비평)
  const flr = s => s.replace(/\bfloor (\d+) ([^,?!.]+?)(?=$|[,?!.])/, '$2, floor $1');
  // hmin: only patterns whose own Korean is at least this many syllables (a key written for the whole text, not a short "🏆 {0}!")
  let lastP = null;
  function look(s, hmin = 0) {
    const e = exact.get(s);
    lastP = null;
    if (e != null) return e;
    for (const p of pats) {
      if (p.h < hmin || !s.includes(p.lit)) continue;
      const m = p.re.exec(s);
      if (!m) continue;
      if (p.lit === '역' && NOSTN.test(m[1] + '역') && !exact.has(sq(m[1]))) continue; // '상업지역'은 역 이름이 아니다
      if (m.slice(1).some((c, i) => (p.mult[p.names[i]] && !NUM.test(c)) || (p.strict && /\S\s+\S/.test(c.trim()) && !NUM.test(c)))) continue;
      let v = p.v;
      // 직업({o})이 문장 가운데 오면 소문자로 ('Can I finish the small shop owner work today?', 11차 비평). 고유명사처럼 보이는 것(대문자 둘 이상)은 그대로
      p.names.forEach((n, i) => { const c = m[i + 1]; let x = p.mult[n] > 0 ? big(c, p.mult[n]) : part(c); if (n === 'o' && v.indexOf('{o}') > 0 && exact.has(sq(c)) && /^[A-Z][a-z]+(?: [a-z&]+)*$/.test(x)) x = x[0].toLowerCase() + x.slice(1); v = v.split('{' + n + '}').join(x); });
      lastP = p; // 자리 채우기(part)가 안에서 look을 다시 불러 lastP를 바꾸므로 끝에 둔다 ('🌇 해넘이 도장: {0}..'가 그림 글자 떼기로 빠지던 것)
      return v.replace(/ {2,}/g, ' ').replace(/ ([,.)])/g, '$1').trim();
    }
    return null;
  }
  // Numbers with Korean units that UI code glues together ("3,000원", "5분", "12초").
  const MON = ',Jan,Feb,Mar,Apr,May,Jun,Jul,Aug,Sep,Oct,Nov,Dec'.split(',');
  const units = s => s
    .replace(/(\d{4})년\s?(\d{1,2})월\s?(\d{1,2})일(?![가-힣])/g, (m, y, a, b) => MON[+a] ? MON[+a] + ' ' + b + ', ' + y : m)
    .replace(/(\d{1,2})월\s?(\d{1,2})일(?![가-힣])/g, (m, a, b) => MON[+a] ? MON[+a] + ' ' + b : m)
    .replace(/(\d[\d,.]*)\s?개월(?![가-힣])/g, (_, n) => n + (n === '1' ? ' month' : ' months'))
    .replace(/(^|[^\d])(\d{1,2})월(?![가-힣])/g, (m, p, a) => MON[+a] ? p + MON[+a] : m)
    .replace(/(\d[\d,.]*)\s?일(?![가-힣])/g, (_, n) => n + (n === '1' ? ' day' : ' days'))
    .replace(/(오전|오후|새벽|밤|저녁|아침)?\s?(\d{1,2})시\s?(?:(\d{1,2})분)?(?=[^가-힣]|$|부터|까지|에|쯤|경|반)/g, (m, ap, h, mi) => { let x = +h; if ((ap === '오후' || ap === '밤' || ap === '저녁') && x < 12) x += 12; return (m.startsWith(' ') ? ' ' : '') + x + ':' + String(mi || 0).padStart(2, '0'); })
    .replace(/(\d[\d,.]*)\s?(조|억|만|천)(\s?원)?(?=\s?(?:명|개|가구|곳|건|쌍)|$|[\s),.])/g, (_, n, u, w) => big(n, BIG[u]) + (w ? ' won' : ''))
    .replace(/(\d[\d,.]*)\s?원/g, '$1 won')
    .replace(/(\d[\d,.]*)\s?명(?![가-힣])/g, '$1 people')
    .replace(/(\d[\d,.]*)\s?가구(?![가-힣])/g, '$1 households')
    .replace(/(\d[\d,.]*)\s?곳(?![가-힣])/g, '$1 places')
    .replace(/(\d[\d,.]*)\s?(개|건)(?![가-힣])/g, '$1')
    .replace(/(\d[\d,.]*)\s?쌍(?![가-힣])/g, '$1 couples')
    .replace(/(\d[\d,.]*)\s?위(?![가-힣])/g, '#$1')
    .replace(/\b(\d{4})년(?![가-힣])/g, '$1')
    .replace(/(\d[\d,.]*)\s?분(?![가-힣])/g, '$1 min')
    .replace(/(\d[\d,.]*)\s?초(?![가-힣])/g, '$1s')
    .replace(/(\d[\d,.]*)\s?층(?![가-힣])/g, 'floor $1')
    .replace(/(\d+)\s?호선/g, 'Line $1')
    .replace(/(\d+)\s?번\s?출구/g, 'Exit $1')
    .replace(/오전\s?(\d+):00/g, '$1 am').replace(/오후\s?(\d+):00/g, '$1 pm').replace(/오전\s?(\d+)/g, '$1 am').replace(/오후\s?(\d+)/g, '$1 pm')
    .replace(/(^|[\s(])약\s(?=[\d+\-])/g, '$1about ').replace(/(^|[\s(])총\s(?=\d)/g, '$1total ').replace(/(^|[\s(])최대\s(?=\d)/g, '$1up to ').replace(/(^|[\s(])평균\s(?=\d)/g, '$1avg ')
    // Administrative unit counts: "2구 4읍 10면 15동" -> "2 gu, 4 eup, 10 myeon, 15 dong"
    .replace(/^(?:\d+(?:구|읍|면|동)\s?)+$/, m => (true ? m.trim().split(/\s+/).map(x => x.replace(/(\d+)(구|읍|면|동)/, (_, n, u) => n + ' ' + { 구: 'gu', 읍: 'eup', 면: 'myeon', 동: 'dong' }[u])).join(', ') : m));
  // Try the whole text, then with number units, then without a leading emoji or symbol prefix.
  // Look up a piece, also after dropping a leading number ("15° ") or emoji/symbol prefix ("🚦 ").
  const PRE = [/^([\d.,°%-]+\s+)([\s\S]+)$/u, /^([\d.,°%-]*\s*[^\p{L}\p{N}"'(\[{<]+)([\s\S]+)$/u];
  function piece(k) {
    let r = look(k);
    if (r != null) return r;
    for (const re of PRE) { const m = re.exec(k); if (m && (r = look(m[2])) != null) return m[1] + r; }
    return null;
  }
  // Try the whole text, then with number units, then each comma separated part on its own
  // (place names in between stay Korean).
  const SENT = /(?<=[.!?。…~]|[요다죠네까])\s+(?=\S)/;
  const fmemo = new Map();
  function find(t) {
    if (fmemo.has(t)) return fmemo.get(t);
    if (fmemo.size > 8000) fmemo.clear();
    const r = find0(t);
    fmemo.set(t, r);
    return r;
  }
  function find0(t) {
    // 그림 글자 하나로 시작하는 줄('💭 광진구 이 길은..'): 그림 글자를 떼고 먼저 찾는다. 안 그러면 그림 글자가 이름 자리에 들어가 가운데로 옮겨진다 (10차)
    const em = !exact.has(t) && /^(\p{Extended_Pictographic}\uFE0F?\s+)([\s\S]*[가-힣][\s\S]*)$/u.exec(t);
    const emx = () => { const x = em && find(em[2]); return x != null && x !== false && !HAN.test(x) ? em[1] + x : null; };
    // A key written for the whole text ("🏆 {0} 도시철도 역 수집 완성! +{1} XP, {2}원") comes first: its own Korean covers most of the text,
    // so splitting at "!" or ", " (where a short pattern such as "🏆 {0}!" would romanize the rest as a name) is not tried
    if (!exact.has(t)) { const hc = (t.match(/[가-힣]/g) || []).length, w = hc && look(t, Math.ceil(hc * 0.6)); if (w && !HAN.test(w)) return (em && lastP && !lastP.re.source.startsWith('^' + esc(em[1].trim())) && emx()) || w; }
    // 같은 그림 글자로 시작하는 키는 이름 자리가 길어도(한글 비율 기준에 못 미쳐도) 그림 글자 떼기보다 먼저 ('🌇 해넘이 도장: 강화 마니산 ..')
    if (em) { const w2 = look(t, 3); if (w2 && !HAN.test(w2) && lastP?.re.source.startsWith('^' + esc(em[1].trim()))) return w2; const x = emx(); if (x) return x; }
    // 키 자체가 쉼표를 품고 줄 전체에 맞으면(한글 6자 이상) 문장, 쉼표로 나누기보다 먼저 ('{0} {1} 시간, {2}(으)로 가 볼까요?'가 '동네' 뒤에서 잘려 'It's Jung Walk', 10차 비평)
    if (!exact.has(t) && t.includes(', ')) { const w0 = look(t); if (w0 && !HAN.test(w0) && lastP && lastP.h >= 6 && /, /.test(lastP.re.source)) return w0; }
    // Several sentences in one text node (citizen talk, news): when every sentence has its own entry, use those.
    if (!exact.has(t)) {
      const ss = t.split(SENT);
      if (ss.length > 1 && ss.length < 12) {
        // Greedy: the longest run of sentences that translates fully, from the left.
        const out = [];
        for (let i = 0; i < ss.length;) {
          let j = ss.length, r = null;
          for (; j > i; j--) { if (j - i === ss.length) continue; const x = find(ss.slice(i, j).join(' ')); if (x != null && !HAN.test(x)) { r = x; break; } }
          if (r == null) { out.length = 0; break; }
          out.push(r); i = j;
        }
        if (out.length) return out.join(' ');
      }
      // "Name, description" titles: when every comma part has its own entry, use those.
      // 다만 키 자체가 그 쉼표를 품고 줄 전체에 맞으면 그 키가 먼저 ('{0} {1} 시간, {2}(으)로 가 볼까요?', 10차 비평 'It's Jung Walk')
      if (t.includes(', ')) {
        const ps = t.split(', '), out = [];
        for (let i = 0; i < ps.length && ps.length < 12;) {
          let j = ps.length, r = null;
          for (; j > i; j--) { if (j - i === ps.length) continue; const x = ps.slice(i, j).join(', '); r = piece(x) ?? piece(units(x)); if (r != null && !HAN.test(r)) break; r = null; }
          if (r == null) { out.length = 0; break; }
          out.push(r); i = j;
        }
        if (out.length) return out.join(', ');
      }
    }
    let r = piece(t);
    if (r != null) return r;
    const u = units(t);
    if (u !== t && (r = piece(u)) != null) return r;
    if (u.includes(', ')) {
      const ps = u.split(', ').map(sq), out = ps.map(x => piece(x) ?? x);
      if (out.some((x, i) => x !== ps[i])) return out.join(', ');
    }
    // Otherwise translate the sentences that have entries and keep the rest.
    const ss = u.split(SENT);
    if (ss.length > 1) {
      const out = ss.map(x => find(x) ?? x);
      if (out.some((x, i) => x !== ss[i])) return out.join(' ');
    }
    // 사전 낱말 묶음이 띄어쓰기로 이어진 짧은 줄('점심 식사 외출 동료'): 왼쪽부터 가장 긴 사전 묶음으로 나눠 쉼표로 (모두 사전에 있을 때만)
    const ws = u.split(' ');
    if (ws.length > 1 && ws.length < 7) {
      const out = [];
      for (let i = 0; i < ws.length;) { let j = ws.length, e = null; for (; j > i; j--) { e = exact.get(ws.slice(i, j).join(' ')); if (e != null && !HAN.test(e) && !/\{/.test(e)) break; e = null; } if (e == null) { out.length = 0; break; } out.push(e); i = j; }
      if (out.length > 1) return out.join(', ');
    }
    return u !== t ? u : null;
  }
  // Revised Romanization for proper names left over (people, places, shops) so English players can read them.
  const I0 = ['g', 'kk', 'n', 'd', 'tt', 'r', 'm', 'b', 'pp', 's', 'ss', '', 'j', 'jj', 'ch', 'k', 't', 'p', 'h'];
  const V0 = ['a', 'ae', 'ya', 'yae', 'eo', 'e', 'yeo', 'ye', 'o', 'wa', 'wae', 'oe', 'yo', 'u', 'wo', 'we', 'wi', 'yu', 'eu', 'ui', 'i'];
  const F0 = ['', 'k', 'k', 'k', 'n', 'n', 'n', 't', 'l', 'k', 'm', 'l', 'l', 'l', 'p', 'l', 'm', 'p', 'p', 't', 't', 'ng', 't', 't', 'k', 't', 'p', 't'];
  const FL = { 1: 'g', 2: 'kk', 4: 'n', 7: 'd', 8: 'r', 16: 'm', 17: 'b', 19: 's', 20: 'ss', 22: 'j', 23: 'ch', 25: 't', 26: 'p', 27: '' };
  function roman(w) {
    const cs = [...w].map(c => { const q = c.charCodeAt(0) - 0xAC00; return q >= 0 && q < 11172 ? [Math.floor(q / 588), Math.floor(q % 588 / 28), q % 28] : null; });
    let o = '';
    cs.forEach((c, i) => {
      if (!c) { o += w[i]; return; }
      const n = cs[i + 1];
      let f = F0[c[2]];
      if (n && c[2]) {
        if (n[0] === 11 && FL[c[2]] != null) f = '';
        else if (n[0] === 2 || n[0] === 6) f = f === 'k' ? 'ng' : f === 't' ? 'n' : f === 'p' ? 'm' : f;
        else if (n[0] === 5 && (f === 'l' || f === 'n')) f = 'l';
        else if (n[0] === 5) f = f === 'k' ? 'ng' : f === 't' ? 'n' : f === 'p' ? 'm' : f;
      }
      let ini = I0[c[0]];
      const p = cs[i - 1];
      if (p && p[2]) {
        if (c[0] === 11 && FL[p[2]] != null) ini = FL[p[2]];
        else if (c[0] === 5) ini = (F0[p[2]] === 'l' || F0[p[2]] === 'n') ? 'l' : 'n';
      } else if (!p && c[0] === 5) ini = 'r';
      o += ini + V0[c[1]] + f;
    });
    return o;
  }
  const SUF = [[/특별자치도$/, ' Special Self-Governing Province'], [/특별자치시$/, ' Special Self-Governing City'], [/광역시$/, ' Metropolitan City'], [/특별시$/, ' Special City'], [/(?<=^(?:경기|강원|제주|경상|전라|충청|평안|황해|함경|[가-힣]{2}[북남]))도$/, '-do'], [/사거리$/, ' Intersection'], [/(?<=[가-힣]{2})관광호텔$/, ' Tourist Hotel'], [/(?<=[가-힣]{2})호텔$/, ' Hotel'], [/오거리$/, ' Five-way Junction'], [/삼거리$/, ' Junction'], [/역$/, ' Station'], [/입구$/, ' Entrance'], [/빌딩$/, ' Building'], [/타워$/, ' Tower'], [/대교$/, ' Bridge'], [/시장$/, ' Market'], [/광장$/, ' Plaza'], [/공원$/, ' Park'], [/대학교$/, ' University'], [/터널$/, ' Tunnel'], [/궁$/, 'gung Palace'], [/병원$/, ' Hospital'], [/마트$/, ' Mart'], [/약국$/, ' Pharmacy'], [/식당$/, ' Restaurant'], [/편의점$/, ' Convenience Store'], [/정육점$/, ' Butcher'], [/꽃집$/, ' Flower Shop'], [/서점$/, ' Bookstore'], [/(?<=[가-힣]{2})문고$/, ' Books'], [/베이커리$/, ' Bakery'], [/(?<=[가-힣]{2})슈퍼$/, ' Supermarket'], [/반찬$/, ' Side Dishes'], [/학교$/, ' School'], [/구$/, '-gu'], [/동$/, '-dong'], [/시$/, '-si'], [/군$/, '-gun'], [/읍$/, '-eup'], [/면$/, '-myeon'], [/(?<=[가-힣]{2})로$/, '-ro'], [/(?<=[가-힣]{2})길$/, '-gil']];
  const SUR = { 김: 'Kim', 이: 'Lee', 박: 'Park', 최: 'Choi', 정: 'Jung', 강: 'Kang', 조: 'Cho', 윤: 'Yoon', 장: 'Jang', 임: 'Lim', 한: 'Han', 오: 'Oh', 서: 'Seo', 신: 'Shin', 권: 'Kwon', 황: 'Hwang', 안: 'Ahn', 송: 'Song', 류: 'Ryu', 유: 'Yoo', 전: 'Jeon', 홍: 'Hong', 고: 'Ko', 문: 'Moon', 양: 'Yang', 손: 'Son', 배: 'Bae', 백: 'Baek', 허: 'Heo', 노: 'Noh', 심: 'Shim', 하: 'Ha', 곽: 'Kwak', 성: 'Sung', 차: 'Cha', 주: 'Joo', 우: 'Woo', 구: 'Koo', 민: 'Min', 진: 'Jin', 나: 'Na', 지: 'Ji', 엄: 'Eom', 변: 'Byun', 채: 'Chae', 원: 'Won', 천: 'Cheon', 방: 'Bang', 공: 'Kong', 현: 'Hyun', 함: 'Ham', 염: 'Yeom', 여: 'Yeo', 석: 'Seok', 추: 'Choo', 도: 'Do', 소: 'So', 설: 'Seol', 선: 'Sun', 마: 'Ma', 길: 'Gil', 표: 'Pyo', 명: 'Myung', 기: 'Ki', 반: 'Ban', 왕: 'Wang', 금: 'Geum', 옥: 'Ok', 육: 'Yuk', 인: 'In', 맹: 'Maeng', 제: 'Je', 모: 'Mo', 남: 'Nam', 탁: 'Tak', 국: 'Kook', 어: 'Eo', 은: 'Eun', 편: 'Pyeon', 용: 'Yong', 예: 'Ye', 경: 'Kyung', 봉: 'Bong', 사: 'Sa', 부: 'Boo', 가: 'Ka', 복: 'Bok', 태: 'Tae', 목: 'Mok', 형: 'Hyung', 피: 'Pi', 두: 'Doo', 감: 'Kam', 음: 'Eum', 빈: 'Bin', 동: 'Dong', 온: 'On', 호: 'Ho', 범: 'Beom', 좌: 'Jwa', 팽: 'Paeng', 승: 'Seung', 간: 'Kan', 상: 'Sang', 시: 'Si', 갈: 'Gal', 위: 'Wi', 연: 'Yeon', 단: 'Dan', 견: 'Gyeon', 당: 'Dang' };
  const cap = x => x.charAt(0).toUpperCase() + x.slice(1);
  let placing = 0; // 지명, 역 이름을 읽는 중 (성씨 규칙을 쓰지 않음)
  const FIX = { 경남공고: 'Gyeongnam Technical High School', 서울대입구: "Seoul Nat'l Univ.", 홍대입구: 'Hongik Univ.', 건대입구: 'Konkuk Univ.', 숙대입구: "Sookmyung Women's Univ.", 성신여대입구: "Sungshin Women's Univ.", 총신대입구: 'Chongshin Univ.', 서울: 'Seoul', 부산: 'Busan', 대구: 'Daegu', 인천: 'Incheon', 광주: 'Gwangju', 대전: 'Daejeon', 울산: 'Ulsan', 세종: 'Sejong', 경기: 'Gyeonggi', 강원: 'Gangwon', 충북: 'Chungbuk', 충남: 'Chungnam', 전북: 'Jeonbuk', 전남: 'Jeonnam', 경북: 'Gyeongbuk', 경남: 'Gyeongnam', 제주: 'Jeju', 종로: 'Jongno', 한강: 'Han River' };
  // Place type words inside a name ('혜화동 근무지', '성수동 크리에이티브 지구'): read as English words, never romanized (9th critic: Geunmuji, Saenghwalgwon)
  const PW = { 및: 'and', 관광: 'tourist', 지구: 'district', 지역: 'area', 구역: 'zone', 상업: 'commercial', 주거: 'residential', 공업: 'industrial', 녹지: 'green', 금융업무지구: 'financial business district', 금융지구: 'financial district', 관광지구: 'tourist district', 산업지구: 'industrial district', 업무지구: 'business district', 사거리: 'Intersection', 오거리: 'Five-way Junction', 삼거리: 'Junction', 상업지구: 'commercial district', 근무지: 'workplace', 생활권: 'area', 일터: 'workplace', 집: 'home', 동네: 'neighborhood', 학교: 'school', 주택가: 'residential area', 단지: 'complex', 골목: 'alley', 거리: 'street', 시내: 'downtown', 상가: 'shops', 사무실: 'office', 오피스: 'office', 본관: 'main building', 캠퍼스: 'campus', 근처: 'nearby', 사옥: 'office building' };
  // 역 이름: #near, 지하철 안내와 같은 표(en.json의 역 이름 줄기)로 읽고 ' Station'을 붙인다. '서울역역'처럼 겹친 역은 하나로
  //   (11차 비평: 'Jongno3가역', 'Seoul Station Station', 'Gosokteomineol Station'). 지역, 구역, 무역 같은 낱말은 역 이름이 아니다
  const STN = /^[가-힣\d.]*[가-힣\d]역+$/, NOSTN = /(?:상업|주거|공업|녹지|관할|개발|보호|금지|통제|위험|제한|관광|특별|흡연|금연|주차|해당|인근|이웃|해안|산간|농촌|도시|일부|피해|재난|격리|전)(?:지역|구역)$|^(?:지역|구역|영역|무역|권역|광역|해역|유역|전역|수역)$/;
  function stnEn(w) {
    const w1 = w.replace(/역+$/, '역'), st = w1.slice(0, -1);
    const e0 = exact.get(st);
    if (e0 != null && !HAN.test(e0) && e0.length < 40) return /Station$/.test(e0) ? e0 : e0 + ' Station';
    if (NOSTN.test(w) && !/역역$/.test(w)) return null;
    const ex = exact.get(w1); if (ex != null && !HAN.test(ex) && ex.length < 40) return ex.replace(/ Stn\.$/, ' Station').replace(/(?: Station)+$/, ' Station');
    const g = /^([가-힣]+)(\d+)가$/.exec(st);
    placing++; let r; try { r = g ? (FIX[g[1]] || cap(roman(g[1]))) + ' ' + g[2] + '-ga' : romanWord(st, 0, [st]); } finally { placing--; } // 역 이름에는 성씨 규칙을 쓰지 않는다 (Noh Ryangjin)
    return (r + ' Station').replace(/(?: Station)+$/, ' Station');
  }
  function romanWord(w, i, all) {
    const m = /^([가-힣]+)(.*)$/.exec(w);
    if (!m) return w;
    if (FIX[m[1]]) return FIX[m[1]] + m[2];
    if (PW[m[1]]) return PW[m[1]] + m[2];
    if (STN.test(m[1]) && !m[2]) { const r = stnEn(m[1]); if (r) return r; }
    if (/^호텔[가-힣]{2,}$/.test(m[1])) return 'Hotel ' + romanWord(m[1].slice(2), 0, [m[1]]) + m[2]; // 호텔국도 -> Hotel Gukdo
    // '금융업무지구', 'OO지구': 지구는 구(-gu)가 아니라 종류 말 (11차 비평: Geumyungeommuji-gu)
    const known = x => { const e = x.length >= 2 && exact.get(x); return e && !HAN.test(e) && e.length < 40 ? e : null; };
    const za = NOSTN.test(m[1] + '') && /^([가-힣]+?)(지역|구역)$/.exec(m[1]); // '상업지역', '관할구역': 역 이름이 아니라 종류 말
    if (za) { const a = PW[za[1]] || known(za[1]); return (a ? a.toLowerCase() : cap(roman(za[1]))) + (za[2] === '지역' ? ' area' : ' zone') + m[2]; }
    const dz = /^([가-힣]+?)((?:업무|상업|관광|산업|금융)?지구)$/.exec(m[1]);
    if (dz && dz[1].length >= 1 && !/^(?:지구)$/.test(m[1])) { const k2 = dz[1] + dz[2]; if (PW[k2]) return PW[k2] + m[2]; const a = known(dz[1]); return (a ? a : cap(roman(dz[1]))) + ' ' + PW[dz[2]] + m[2]; }
    // 사전에 있는 말이 사람 이름 규칙보다 먼저 ('서울숲'이 'Seo Ulsup'으로, 10차 비평)
    if (known(m[1])) return known(m[1]) + m[2];
    // 사전에 있는 두 말이 붙은 것 ('점심식사' -> 'Lunch meal', '서울숲코오롱..'은 아래 placeEn이 나눈다)
    if (!SUF.some(([re]) => re.test(m[1]))) for (let i = 2; i <= m[1].length - 2; i++) { const a = known(m[1].slice(0, i)), b = known(m[1].slice(i)); if (a && b && !/ /.test(a + b)) return a + ' ' + b.toLowerCase() + m[2]; }
    let k = m[1], tail = '';
    // A lone 2 to 4 syllable word that starts with a common surname reads as a person: Surname Given-name.
    if (!placing && !STEMS.has(k) && all.length <= 2 && k.length === 3 && SUR[k[0]] && !SUF.some(([re]) => re.test(k)) && !/[리로길문산천강섬봉도]$/.test(k)) return SUR[k[0]] + ' ' + cap(roman(k.slice(1))) + m[2];
    // Up to two suffixes, outer first: 서울대입구역 -> Seoul Nat'l Univ. + Station, 을지로입구역 -> Euljiro + Entrance + Station
    // After each suffix strip look the stem up in en.json too: 디지털미디어시티역 -> Digital Media City + Station
    for (let j = 0; j < 2 && !FIX[k] && !known(k); j++) { const f = SUF.find(([re]) => k.length >= 2 && re.test(k)); if (!f || (j && /^-(?:gu|si|gun)$/.test(tail) && f[1] === '-dong')) break; tail = f[1] + tail; k = k.replace(f[0], ''); } // 성동구, 강동구: 구 앞의 동은 이름 (12차 비평: Seong-dong-gu)
    return (FIX[k] || known(k) || cap(roman(k))) + tail + m[2];
  }
  // Only short leftovers (names) are romanized; a long untranslated sentence stays Korean so it is easy to spot.
  // Key hints and decorations around a phrase ("F  빼앗기", "빼앗기 (F)", "[E] 노래 부르기"): translate the Korean core.
  function core(t) {
    const m = /^([^가-힣]*?)([가-힣][\s\S]*[가-힣][.!?]?)([^가-힣]*)$/.exec(t);
    if (!m || (!m[1] && !m[3])) return null;
    const r = find(m[2]);
    return r == null ? null : m[1] + r + m[3];
  }
  // Words that end like verbs, actions or sentences are UI text, not names: never romanize those.
  const NOTNAME = /(?:하기|기|다|요|죠|까|니다|세요|함|됨|중|게)$/;
  const NAMEOK = /^(?:경기|부산|대구|인천|광주|대전|울산|세종|강원|충북|충남|전북|전남|경북|경남|제주|서울|이태원|종로|명동|홍대|신촌|여의도|잠실|강남|강북|한강|남산|청계천)$/;
  const PLACEW = /(?:빌딩|타워|구|동|시|군|읍|면|리|로|길|역|도|가|교|산|천|강|섬|봉|문|궁|사|원|관|장|센터|병원|공원|광장|시장|은행|우체국|대교|터널|마을|거리|골목|공항|항|해변|호수|숲|대학교|학교)$/;
  const nameLike = t => { const ws = t.match(/[가-힣]+/g) || []; if (!ws.length || ws.length > 3) return false; if (ws.length === 1 && ws[0].length === 3 && SUR[ws[0][0]]) return true; return ws.every(w => FIX[w] || NAMEOK.test(w) || (w.length >= 2 && PLACEW.test(w))); };
  // Apartment and brand names (Latin letters mixed in, or loanwords such as 아이클래스) romanize into gibberish: keep them Korean (5th critic, taxi list)
  const BRAND = /아파트|빌라|맨션|오피스텔|캐슬|팰리스|하이츠|타운$|아이파크|푸르지오|래미안|힐스테이트|더샵|편한세상/;
  // 외래어 음절(국어 고유어와 한자어 지명에 거의 없는 소리): 한 낱말에 둘 이상이면 외래어 이름으로 본다 ('갤러리아포레', '코오롱디지털타워', 10차 비평)
  const LOANSY = /[갤밸렉텔펠쉐웰롱디티레테페베케데메헤뷰퓨튜듀큐크트프브스즈츠클플블래그렌센펜벨젤켈델엘앤팰캐섹]/g;
  const SUFW = /(?:역|입구|빌딩|타워|광장|공원|시장|구|동|로|길)$/;
  const dictW = w => { for (let x = w, j = 0; j < 3 && x.length >= 2; j++) { const e = exact.get(x); if (e != null && !HAN.test(e) && e.length < 40) return j ? romanWord(w, 0, [w]) : e; const y = x.replace(SUFW, ''); if (y === x) break; x = y; } return null; };
  const loanW = w => w.length >= 3 && (w.match(LOANSY) || []).length >= 2 && !dictW(w);
  const keepKo = t => HAN.test(t) && (/[가-힣][A-Za-z]|[A-Za-z][가-힣]/.test(t) || BRAND.test(t) || (t.match(/[스트크프브블즈츠클래플]/g) || []).length > 1 || (t.match(/[가-힣]+/g) || []).some(loanW)); // 플: 한신휴플러스 (6차, 위치판 건물 줄도 같은 규칙)
  function romanize(t, force) {
    if (keepKo(t)) return placeEn(t); // 외래어, 단지 이름: 사전 조각과 종류로 (한글로 남기지 않는다)
    t = t.replace(/(\d+)\s?번\s?출구/g, 'Exit $1').replace(/(\d+)\s?번\s?출입구/g, 'Entrance $1'); // 역 출구 번호: '1번출구'가 'Beonchul-gu'(구)로 읽히던 것
    const words = t.match(/[가-힣]+/g) || [];
    if (!words.length || words.length > 4 || words.join('').length > 14) return t;
    if (!force && words.some(w => NOTNAME.test(w) && !NAMEOK.test(w) && !/(?:구|동|시|군|읍|면|리|로|길|역|도|가|교|산|천|강|섬|봉|문|궁|사|원|관|장|센터|병원|공원|광장|시장|은행|우체국)$/.test(w))) return t;
    t = t.replace(/[가-힣\d.]*[가-힣\d]역+(?![가-힣])/g, w => (STN.test(w) && stnEn(w)) || w);
    return t.replace(/([가-힣]+)(\d+)가(?![가-힣])/g, (_, w, n) => cap(roman(w)) + ' ' + n + '-ga').replace(/[가-힣][가-힣\d]*/g, (w, i) => romanWord(w, i, words));
  }
  // A place or person name the game marked (data-pl, data-pn): in English it is never left in Hangul.
  // Each word: dictionary, type word, else romanized; a loanword or brand word (romanizes into gibberish) is dropped and leaves its type ('Apartment complex').
  const PTYPE = [[/아파트(?:\d*단지)?$/, 'Apartment complex'], [/오피스텔$/, 'Officetel'], [/(?:빌라|맨션|하이츠|캐슬|팰리스|빌)$/, 'Residences'], [/센터$/, 'Center'], [/타워$/, 'Tower'], [/(?:빌딩|사옥)$/, 'Building'], [/플라자$/, 'Plaza'], [/호텔$/, 'Hotel'], [/(?:몰|마트)$/, 'Mall'], [/밸리$/, 'Office park'], [/(?:타운|아이파크|푸르지오|래미안|힐스테이트|더샵|편한세상|자이)$/, 'Apartment complex']];
  // 흔한 외래어 조각: 이름이 이 조각과 영문으로만 되어 있으면 영어 낱말로 ('서울숲IT밸리' -> 'Seoul Forest IT Valley')
  const LW = { 갤러리아: 'Galleria', 포레: 'Foret', 디지털: 'Digital', 테크노: 'Techno', 테크: 'Tech', 밸리: 'Valley', 타워: 'Tower', 센터: 'Center', 플라자: 'Plaza', 시티: 'City', 파크: 'Park', 스퀘어: 'Square', 트윈: 'Twin', 마트: 'Mart', 빌딩: 'Building', 오피스: 'Office', 비즈: 'Biz', 벤처: 'Venture', 그린: 'Green', 리버: 'River', 스카이: 'Sky', 센트럴: 'Central', 프라임: 'Prime', 그랜드: 'Grand', 아이티: 'IT', 포레스트: 'Forest', 힐: 'Hill', 뷰: 'View', 메디컬: 'Medical', 스포츠: 'Sports', 아트: 'Art', 하우스: 'House', 스테이션: 'Station' };
  function loanEn(w) {
    const out = [];
    for (let i = 0; i < w.length;) {
      const L = /^[A-Za-z0-9]+/.exec(w.slice(i));
      if (L) { out.push(L[0]); i += L[0].length; continue; }
      let j = w.length, e = null;
      for (; j > i + 1; j--) { const x = w.slice(i, j); if ((e = LW[x] || (i === 0 && j < w.length && dictW(x)))) break; }
      if (!e) return null;
      out.push(e); i = j;
    }
    return out.join(' ');
  }
  // 12차 비평: 택시 건물 이름의 44 %가 12자 넘는 로마자 덩어리 ('Hyeondaehaiperion', 'Seoul Gukjegeumyung Center Sseuri Aiepeussi-dong').
  //   긴 한 낱말(한글 4자 이상)은 아는 조각(뜻 말, 외래어, 단지 이름, 서울 동과 역 이름 줄기)으로 나눠 조각마다 영어나 로마자로 읽는다.
  //   남는 모르는 부분이 길면 두 음절씩 끊는다. 'X동'은 X가 외래어나 뜻 말이면 행정동이 아니라 건물 한 동이다 ('아이에프씨동' -> 'IFC').
  const SEGW = Object.fromEntries(('아파트=Apartment|오피스텔=Officetel|빌딩=Building|타워=Tower|센터=Center|센타=Center|사옥=Office|회관=Hall|오피스=Office|시티=City|타운=Town|뉴타운=New Town|주상복합=Mixed-use|복합=Complex|건물=Building|상가=Shops|근린=Neighborhood|병원=Hospital|의원=Clinic|학교=School|대학교=University|호텔=Hotel|청사=Government Building|지방법원=District Court|법원=Court|검찰청=Prosecutors Office|경찰청=Police Agency|경찰서=Police Station|소방서=Fire Station|구청=District Office|시청=City Hall|우체국=Post Office|교회=Church|성당=Cathedral|도서관=Library|체육관=Gym|기념관=Memorial Hall|박물관=Museum|미술관=Art Museum|연구원=Institute|연구소=Institute|재단=Foundation|협회=Association|연합회=Federation|중앙회=Federation|은행=Bank|증권=Securities|보험=Insurance|생명=Life|화재=Fire|해상=Marine|건설=Construction|전자=Electronics|산업=Industry|개발=Development|공사=Corporation|공단=Corporation|본사=Headquarters|본관=Main Building|별관=Annex|신관=New Building|주차장=Parking|시장=Market|종합=General|한국=Korea|국제=International|금융=Finance|지식=Knowledge|과학=Science|기술=Technology|선수촌=Athletes Village|아시아=Asia|올림픽=Olympic|월드=World|중앙=Central|동부=East|서부=West|남부=South|북부=North|주택=Housing|연립=Row Houses|맨션=Mansion|빌라=Villa|회사=Company|공장=Factory|교육=Education|문화=Culture|예술=Arts|체육=Sports|복지=Welfare|노인=Senior|어린이=Children|청소년=Youth|여성=Women|기독교=Christian|불교=Buddhist|천주교=Catholic|방송=Broadcasting|신문=Newspaper|언론=Press|기념=Memorial|세계=World|평화=Peace|미래=Future|섬유=Textile|자동차=Motors|전력=Power|가스=Gas|석유=Oil|철도=Railway|터미널=Terminal|물류=Logistics|유통=Retail|백화점=Department Store|쇼핑=Shopping|면세점=Duty Free|시네마=Cinema|극장=Theater|강변=Riverside|무역=Trade|래미안=Raemian|푸르지오=Prugio|힐스테이트=Hillstate|자이=Xi|아이파크=I-Park|롯데캐슬=Lotte Castle|롯데=Lotte|캐슬=Castle|더샵=The Sharp|편한세상=Pyeonhan Sesang|센트레빌=Centreville|쉐르빌=Cherville|현대=Hyundai|삼성=Samsung|삼성전자=Samsung Electronics|대림=Daelim|대우=Daewoo|쌍용=Ssangyong|한화=Hanwha|두산=Doosan|효성=Hyosung|우성=Woosung|한신=Hanshin|벽산=Byucksan|건영=Kunyoung|한라=Halla|동아=Dong-A|극동=Kukdong|금호=Kumho|코오롱=Kolon|에스케이=SK|엘지=LG|케이티=KT|씨제이=CJ|지에스=GS|포스코=POSCO|신한=Shinhan|농협=NH|대성=Daesung|경남=Kyungnam|홈타운=Hometown|아크로=Acro|브라운스톤=Brownstone|하이엔드=High-end|에이스=Ace|아너스빌=Honorsville|아너스=Honors|디오빌=Dioville|위브=Weve|르네상스=Renaissance|앰배서더=Ambassador|팰리스=Palace|하이츠=Heights|블루밍=Blooming|리버뷰=Riverview|스카이=Sky|그린=Green|블루=Blue|골드=Gold|골든=Golden|드림=Dream|스타=Star|트윈=Twin|파라곤=Paragon|하이=Hi|빌리지=Village|뉴=New|웰=Well|라이프=Life|플러스=Plus|프라자=Plaza|플라자=Plaza|벤처=Venture|비즈니스=Business|비즈=Biz|디지털=Digital|테크노=Techno|테크=Tech|미디어=Media|멀티미디어=Multimedia|데이터=Data|허브=Hub|스퀘어=Square|퍼스트=First|프리미어=Premier|프리미엄=Premium|센트럴=Central|에버=Ever|휴먼=Human|웨스트=West|이스트=East|사우스=South|노스=North|윙=Wing|콘래드=Conrad|아이에프씨=IFC|하이페리온=Hyperion|메트로=Metro|파크=Park|홈=Home|하우스=House|아카데미=Academy|에코=Eco|모스트=Most|엠파이어=Empire|로얄=Royal|로열=Royal|프린스=Prince|베스트=Best|웨스턴=Western|채널=Channel|리저브=Reserve|스포츠=Sports|패션=Fashion|사이언스=Science|싸이언스=Science|밸리=Valley|벨리=Valley|큐브=Cube|디큐브=D-Cube|스톤=Stone|힐스=Hills|힐=Hill|뷰=View|포레스트=Forest|포레=Foret|시그니처=Signature|트리플=Triple|마스터=Master|오션=Ocean|레이크=Lake|갤러리아=Galleria|갤러리=Gallery|아트=Art|프라임=Prime|헤리티지=Heritage|그랜드=Grand|리버=River|스테이션=Station|메디컬=Medical|오피스타워=Office Tower|트레이드=Trade|인터내셔널=International|글로벌=Global|유니버시티=University|캠퍼스=Campus|코리아=Korea|서울=Seoul|한강=Han River|남산=Namsan|파이낸스=Finance|파이낸셜=Financial|컨벤션=Convention|아트홀=Art Hall|홀=Hall|메이저=Major|빌=Ville|텔=tel').split('|').map(x => x.split('=')));
  // 13차 비평: 외래어와 상표 조각 ('이비스'가 성씨 규칙으로 'Lee Biseu', '노보텔'이 'Noh Botel', '신세계'가 'Sin World'로 읽히던 것). 공식 영문 표기
  Object.assign(SEGW, Object.fromEntries('이비스=Ibis|스타일=Styles|노보텔=Novotel|소피텔=Sofitel|부띠크=Boutique|모나코=Monaco|신세계=Shinsegae|코엑스=COEX|연세=Yonsei|연세대=Yonsei Univ.|경희=Kyung Hee|경희대=Kyung Hee Univ.|현대=Hyundai|롯데=Lotte|트럼프=Trump|스위트=Suites|페어몬트=Fairmont|세브란스=Severance|랜드마크=Landmark|월드마크=World Mark|스탠다드=Standard|차타드=Chartered|스테이트=State|에피소드=Episode|카이트=Kite|마스터즈=Masters|위워크=WeWork|포인트=Point|레스케이프=L’Escape|프레이저=Fraser|플레이스=Place|오크우드=Oakwood|프리미어=Premier|파르나스=Parnas|에쓰오일=S-Oil|케이씨씨=KCC|에프케이아이=FKI|아이에스=IS|힐스=Hills|더힐=The Hill|헬리오=Helio|웰츠=Wellz|앰배서더=Ambassador|메가=Mega|트리움=Trium|게이트웨이=Gateway|게이트=Gate|베어스=Bears|서비스=Service|포스트=Post|그레이트=Great|그레이츠=Greits|와이즈=Wise|스테이=Stay|해링턴=Harrington|라이즈=Ryse|링크=Link|토스뱅크=Toss Bank|뱅크=Bank|하이엔드=High End|에이스=Ace|플렉스=Plex|브이=V|마크=Mark|클래시스=Classys|르메이에르=Le Meilleur|리센츠=Ricenz|프레미어스=Premiers|엠코=Emco|스퀘어=Square|트윈=Twin|센트럴=Central|그랜드=Grand|타임스=Times|퍼스트=First|골드=Gold|스마트=Smart|크리스탈=Crystal|비즈니스=Business|비지니스=Business|스타=Star|제이=J|케이=K|에이=A|비=B|씨=C|디=D|이랜드=E-Land|스타벅스=Starbucks|커피=Coffee|컴포즈=Compose|할리스=Hollys|엠지씨=MGC|이디야=Ediya|투썸플레이스=A Twosome Place|커피빈=Coffee Bean|공차=Gong cha|파리바게뜨=Paris Baguette|뚜레쥬르=Tous les Jours|씨유=CU|세븐일레븐=7-Eleven|이마트=Emart|홈플러스=Homeplus|다이소=Daiso|별관=annex|본관=main building|신관=new wing|병원동=Hospital'.split('|').map(x => x.split('='))));
  const STEMS = new Set('봉천 관악 신림 남현 대학 청룡 역삼 강남 삼성 대치 논현 압구정 청담 개포 수서 신사 도곡 서초 반포 잠원 방배 양재 잠실 송파 신천 석촌 방이 가락 문정 여의도 영등포 당산 문래 신길 이태원 용산 한남 청파 이촌 후암 동자 갈월 남영 청운 종로 청운효자 사직 삼청 가회 인사 이화 혜화 평창 부암 창신 소공 을지로 장충 광희 신당 회현 서교 마포 연남 합정 상암 공덕 망원 아현 도화 성수 성동 왕십리 옥수 금호 행당 사근 응봉 노량진 동작 상도 사당 흑석 대방 신대방 화양 광진 자양 구의 광장 군자 중곡 회기 동대문 전농 청량리 장안 제기 용두 휘경 이문 답십리 공릉 노원 상계 중계 월계 하계 창천 서대문 연희 홍제 남가좌 현저 천연 충현 북아현 신촌 홍은 북가좌 돈암 성북 길음 안암 정릉 동선 보문 종암 장위 석관 마곡 강서 화곡 등촌 방화 공항 발산 가양 염창 구로 신도림 고척 개봉 가리봉 오류 온수 천왕 가산 금천 독산 시흥 양천 신정 신월 불광 은평 갈현 응암 진관 녹번 대조 증산 수색 수유 강북 미아 우이 인수 도봉 쌍문 방학 중화 중랑 면목 상봉 신내 망우 천호 강동 성내 암사 명일 고덕 상일 둔촌 강일 서울 시청 광화문 명동 홍대입구 독립문 연신내 창동 태릉입구 건대입구 선릉 교대 목동 마곡나루 김포공항 공항시장 남구로 구일 오류동 까치산 송정 우장산 증미 신목동 양평 오목교 양천구청 도림천 샛강 여의나루 선유도 마포구청 광흥창 상수 대흥 서강대 이대 애오개 충정로 숙대입구 삼각지 신용산 노들 남성 장승배기 보라매 신풍 대림 당곡 서원 금천구청 관악산 낙성대 개화 개화산 신방화 양천향교 새절 역촌 구파발 구산 가좌 독바위 무악재 경복궁 남태령 사평 서빙고 신반포 내방 구반포 이수 녹사평 종각 안국 충무로 동대입구 신설동 동묘앞 청구 신금호 약수 버티고개 한강진 서울숲 뚝섬 한양대 상왕십리 고려대 제기동 신답 마장 용답 장한평 학여울 개포동 구룡 한티 봉은사 삼성중앙 선정릉 강남구청 학동 신논현 언주 매봉 일원 복정 장지 가락시장 경찰병원 오금 개롱 마천 거여 둔촌오륜 몽촌토성 한성백제 송파나루 석촌고분 대청 삼전 잠실새내 잠실나루 강변 광나루 아차산 사가정 용마산 길동 굽은다리 강동구청 둔촌동 상일동 솔밭공원 솔샘 삼양 가오리 화계 월곡 상월곡 도봉산 수락산 녹천 돌곶이 마들 광운대 외대앞 석계 신이문 먹골 불암산 화랑대 봉화산 양원'.split(' ')), SEGMAX = 6;
  function segEn(w) {
    const s = w.replace(/[^가-힣]/g, '');
    if ((s.length < 4 && !(s.length >= 2 && /[A-Za-z0-9]/.test(w))) || /[^가-힣A-Za-z0-9&.+-]/.test(w)) return null;
    // dp[i] = [비용, 조각들]: 아는 조각 1, 모르는 음절 3
    const n = w.length, dp = [[0, []]];
    for (let i = 0; i < n; i++) {
      const cur = dp[i]; if (!cur) continue;
      const put = (j, c, part) => { const v = cur[0] + c; if (!dp[j] || dp[j][0] > v) dp[j] = [v, [...cur[1], part]]; };
      const L = /^[A-Za-z0-9&.+-]+/.exec(w.slice(i));
      if (L) { put(i + L[0].length, 1, { t: L[0], k: 'l' }); continue; }
      for (let j = Math.min(n, i + SEGMAX); j > i + 1; j--) {
        const x = w.slice(i, j);
        if (SEGW[x]) put(j, 1, { t: SEGW[x], k: 'w' });
        else if (FIX[x]) put(j, 1, { t: FIX[x], k: 'w' });
        else if (STEMS.has(x)) put(j, 1, { t: /.동$/.test(x) ? cap(roman(x.slice(0, -1))) + '-dong' : cap(roman(x)), k: 's' });
        if (STEMS.has(x) && w[j] === '동' && x !== '서울') put(j + 1, 1, { t: cap(roman(x)) + '-dong', k: 's' });
      }
      put(i + 1, 3, { t: w[i], k: 'u' });
    }
    const parts = dp[n]?.[1];
    if (!parts || !parts.some(p => p.k !== 'u' && p.k !== 'l')) return null;
    const out = [];
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i];
      if (p.k !== 'u') { out.push(p); continue; }
      let r = p.t; while (parts[i + 1]?.k === 'u') r += parts[++i].t;
      // 끝의 '동'은 앞이 동, 역 이름 줄기이면 행정동, 뜻 말이나 외래어 뒤면 건물 한 동이라 뺀다
      if (r === '동' && out.length) { const q = out.at(-1); if (q.k === 's' && q.t !== 'Seoul') q.t += '-dong'; continue; }
      if (r === '구' && out.at(-1)?.k === 's') { out.at(-1).t += '-gu'; continue; }
      // 4음절까지는 한 낱말로 (13차 비평: 두 음절씩 끊어 'Seute Iteu' 같은 -eu 조각), 더 길면 세 음절씩
      const ch = []; if (r.length <= 4) ch.push(r); else for (let k = 0; k < r.length; k += 3) ch.push(r.length - k === 4 ? r.slice(k) : r.slice(k, k + 3)), r.length - k === 4 && (k = r.length);
      for (const c of ch) out.push({ t: cap(roman(c)), k: 'u' });
    }
    return out.map(p => p.t).join(' ').replace(/ tel\b/, 'tel');
  }
  // dflt: 외래어 이름인데 종류 말(타워, 아파트..)이 없을 때 쓸 종류 ('Building'). 없으면 로마자
  // 지명, 건물 이름 안에서는 성씨 규칙을 쓰지 않는다 (사람 이름은 personEn)
  // 외래어의 받침 없는 '스, 트, 크, 프, 브, 즈, 츠, 드'(로마자 -eu)는 낱말 안이나 끝에서 자음으로 ('Rekseu' -> 'Reks', 'Taimwokeu' -> 'Taimwok')
  const EUC = { s: 's', t: 't', k: 'k', p: 'p', b: 'b', j: 'z', ch: 'ts', d: 'd' };
  const deEu = r => r.replace(/\b[A-Z][a-z]{3,}\b/g, w => w.replace(/(?<=[a-z])(ch|s|t|k|p|b|j|d)eu(?=$|(?:ch|ss|tt|pp|jj|kk|[bcdfghjklmnpqrstvz])[aeiouwy])/g, (_, c) => EUC[c]));
  function placeEn(t, dflt) { placing++; try { return deEu(placeEn0(t, dflt)).replace(/\b([A-Z][a-z]+) \1\b/g, '$1'); } finally { placing--; } } // 'Hospital Hospital', 'Tower Tower'
  function placeEn0(t, dflt) {
    const t0 = sq(t), e0 = exact.get(t0);
    if (e0 != null && !HAN.test(e0)) return STN.test(t0) ? e0.replace(/ Stn\.$/, ' Station') : e0;
    const pm = /^([^\p{L}\p{N}]+)([가-힣].*)$/u.exec(t0), pe0 = pm && exact.get(pm[2]); // 지도 이름표 '★ 이름': 그림 글자를 떼고 사전부터
    if (pe0 != null && pe0 !== false && !HAN.test(pe0)) return pm[1] + pe0;
    const out = []; let typed = 0;
    const t1 = t0.replace(/(\d+)\s?번\s?출구/g, ' Exit $1 ').replace(/(\d+)\s?구역(?![가-힣])/g, ' Zone $1 ').replace(/\(주\)|㈜|주식회사/g, ' ').replace(/제?(\d+)동(?![가-힣])/g, ' Bldg $1').replace(/(\d+)단지/g, ' Complex $1').replace(/(\d+)\s?층(?![가-힣])/g, ' floor $1 ').replace(/[_ㅡ]+/g, ' ').replace(/(\d+)차/g, ' Phase $1 ').replace(/(?<![A-Za-z])([A-Z])동(?![가-힣])/g, ' Bldg $1 ').replace(/(?:^|\s)(원|투|쓰리)\s(?=아이에프씨)/, (m, x) => ' ' + { 원: 'One', 투: 'Two', 쓰리: 'Three' }[x] + ' ');
    for (let w of t1.split(/\s+/)) {
      if (!w || !HAN.test(w)) { if (w) out.push(w); continue; }
      const sw = STN.test(w) && stnEn(w);
      if (sw) { out.push(sw); continue; }
      // 'X점'(뒤 낱말)은 지점: 신세계백화점 강남점 -> Shinsegae Department Store Gangnam branch
      const br = out.length && /^([가-힣]{2,})점$/.exec(w);
      if (br && !dictW(w) && !SEGW[w]) { const b = br[1]; out.push(((STN.test(b) && stnEn(b)) || dictW(b) || SEGW[b] || segEn(b) || cap(roman(b))) + ' branch'); continue; }
      const bw = /^[가-힣]{2,}동$/.test(w) && (w === '서울동' || !STEMS.has(w.slice(0, -1))) && SEGW[w.slice(0, -1)]; // '아파트동', '아이에프씨동': 건물 한 동
      const e = bw || PW[w] || dictW(w) || LW[w] || SEGW[w];
      if (e) { out.push(e); continue; }
      const pu = /[,.]$/.test(w) ? w.slice(-1) : '', sg = !STN.test(w) && segEn(pu ? w.slice(0, -1) : w); // 긴 낱말은 아는 조각으로 나눠 읽는다 (12차 비평)
      if (sg) { out.push(sg + pu); if (/(?:Apartment|Officetel|Building|Tower|Center|Hotel|Villa|Mansion)$/.test(sg)) typed = 1; continue; }
      if (keepKo(w)) {
        const le = loanEn(w);
        if (le) { out.push(le); continue; }
        // 앞쪽 사전 지명('서울숲..', '망원동..')은 살리고 나머지는 종류로
        let i = w.length - 2, pe = null;
        for (; i >= 2; i--) if ((pe = dictW(w.slice(0, i)))) break;
        const d = !pe && /^([가-힣]{1,3}?동)(?=[가-힣]{2})/.exec(w);
        const dn = !pe && d && !out.length;
        if (pe) out.push(pe); else if (dn) out.push(romanWord(d[1], 0, [d[1]]));
        const tm = PTYPE.find(([re]) => re.test(w)), solo = t1.split(/\s+/).filter(x => HAN.test(x)).length === 1, ty = tm?.[1] || (solo ? dflt : '');
        // 종류 말만 남기지 않는다: 사전 조각이 없으면 이름의 나머지를 로마자로 앞에 둔다 (11차 비평: 택시 줄 'Hotel', 'Hotel 2')
        if (!pe && !dn && (ty || dflt)) { const st = (tm ? w.replace(tm[0], '') : w).replace(/^호텔/, '') || (/^(?:아파트|빌딩|빌라|오피스텔|호텔)$/.test(w) ? '' : w); if (st) out.push(cap(roman(st))); if (!ty) continue; }
        if (ty) { typed = 1; const t2 = out.length && / /.test(ty) ? ty.toLowerCase() : ty; if (!out.includes(t2)) out.push(t2); continue; }
        out.push(romanWord(pe ? w.slice(i) : w, 0, [w])); continue;
      }
      const r = romanize(w, 1); if (!HAN.test(r)) out.push(r);
    }
    let r = out.join(' ').replace(/\s+/g, ' ').trim();
    if (typed) r = r.replace(/ (Bldg|Complex) (?=\d)/, ', $1 ');
    return flr(r) || t1.split(/\s+/).map(w => HAN.test(w) ? cap(roman(w)) : w).join(' ').trim();
  }
  const personEn = t => { const w = sq(t); return /^[가-힣]{2,4}$/.test(w) && SUR[w[0]] ? SUR[w[0]] + ' ' + cap(roman(w.slice(1))) : placeEn(w); };
  function tr(s) {
    if (typeof s !== 'string' || !HAN.test(s)) return s;
    const c = cache.get(s);
    if (c !== undefined) return c;
    const t0 = sq(s), t = t0.replace(/(\d+)\s?번\s?출구/g, 'Exit $1'); // 역 출구 번호는 패턴 키보다 먼저 ('10번 출구'가 '10Beon Exit'으로 나뉘던 것)
    let r = find(t) ?? core(t) ?? t;
    // Whole text left over: romanize only when it reads as a name; other Korean stays visible (and is logged) rather than turned into nonsense.
    if (HAN.test(r) && !window.__i18nStrict) { const rr = route(r, p => (nameLike(p) ? romanize(p) : p)); if (rr && !HAN.test(rr)) r = rr; else if (nameLike(r)) r = romanize(r); else (window.__i18nLeft ||= new Set()).add(t); }
    r = r === t0 ? s : (/^\s*/.exec(s)[0] + r + /\s*$/.exec(s)[0]);
    if (cache.size > 6000) cache.clear();
    cache.set(s, r);
    return r;
  }
  const blocked = el => !el || SKIP[el.nodeName] || el.isContentEditable || !!(el.closest && el.closest('[translate="no"]'));

  function doText(n) {
    const v = n.data;
    if (outs.get(n) === v) return;
    if (!HAN.test(v) || blocked(n.parentElement)) { orig.delete(n); return; }
    const pd = n.parentElement?.dataset, r = pd && 'pl' in pd ? placeEn(v) : pd && 'pn' in pd ? personEn(v) : tr(v);
    if (r === v) return;
    orig.set(n, v); outs.set(n, r); n.data = r;
    if (++adds > 800) { adds = 0; for (const k of orig.keys()) if (!k.isConnected) orig.delete(k); for (const k of attrOrig.keys()) if (!k.isConnected) attrOrig.delete(k); }
  }
  function doAttr(el, a) {
    const v = el.getAttribute(a);
    if (v == null || !HAN.test(v) || blocked(el)) return;
    const r = tr(v);
    if (r === v) return;
    const o = attrOrig.get(el) || {};
    o[a] = v; attrOrig.set(el, o); el.setAttribute(a, r);
  }
  function walk(root) {
    if (!root) return;
    if (root.nodeType === 3) { doText(root); return; }
    if (root.nodeType !== 1 && root.nodeType !== 9 && root.nodeType !== 11) return;
    if (root.nodeType === 1) { if (blocked(root)) return; for (const a of ATTRS) if (root.hasAttribute(a)) doAttr(root, a); }
    const w = document.createTreeWalker(root, 5, { acceptNode: n => (n.nodeType === 1 && (SKIP[n.nodeName] || n.getAttribute('translate') === 'no') ? 2 : 1) });
    for (let n = w.nextNode(); n; n = w.nextNode()) {
      if (n.nodeType === 3) doText(n);
      else for (const a of ATTRS) if (n.hasAttribute(a)) doAttr(n, a);
    }
  }
  function onMut(list) {
    if (!on) return;
    for (const m of list) {
      if (m.type === 'characterData') doText(m.target);
      else if (m.type === 'attributes') { const o = attrOrig.get(m.target); const v = m.target.getAttribute(m.attributeName); if (o && v != null && !HAN.test(v)) continue; doAttr(m.target, m.attributeName); }
      else for (const n of m.addedNodes) walk(n);
    }
  }
  function load() {
    return (dictP ||= Promise.resolve(window.__i18nDict || fetch(new URL('i18n/en.json', document.baseURI)))
      .then(r => { if (!r.ok) throw new Error('en.json ' + r.status); return r.json(); })
      .then(compile)
      .catch(e => { dictP = null; throw e; }));
  }
  async function enable() {
    if (on) return;
    on = true;
    document.documentElement.lang = 'en';
    try { await load(); }
    catch (e) { on = false; document.documentElement.lang = 'ko'; throw e; }
    if (!on) return;
    walk(document.documentElement);
    obs ||= new MutationObserver(onMut);
    obs.observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  }
  function disable() {
    if (!on) return;
    on = false;
    document.documentElement.lang = 'ko';
    if (obs) { obs.takeRecords(); obs.disconnect(); }
    for (const [n, v] of orig) if (n.isConnected && outs.get(n) === n.data) n.data = v;
    for (const [el, o] of attrOrig) for (const a in o) if (el.isConnected) el.setAttribute(a, o[a]);
    orig.clear(); attrOrig.clear();
  }
  function dispose() {
    disable();
    obs = null;
    cache.clear();
    fmemo.clear();
  }
  // en: a place name in English for search ("Gyeongbokgung" finds 경복궁), dictionary first, else romanized; works in Korean mode too
  // Search needs a distinct name. A generic display fallback such as "Apartment complex"
  // would collapse every unrecognised housing brand into the same search result.
  function searchName(s) {
    if (typeof s !== 'string' || !s) return '';
    const exactName = exact.get(sq(s));
    if (exactName != null) return exactName;
    // Include both the romanized name and the building type in English
    // search. Preserve the original key only for a bare generic fallback.
    const value = romanize(s, 1).replace(/\bapartment complex\b/g, 'Apartment Complex');
    return PTYPE.some(([, generic]) => value === generic) ? s : value;
  }
  window.__i18n = {
    enable, disable, dispose,
    tr: s => (on ? tr(s) : s),
    place: (s, dflt) => (on && typeof s === 'string' && HAN.test(s) ? placeEn(s, dflt) : s),
    en: searchName,
    get on() { return on; },
  };
})();
