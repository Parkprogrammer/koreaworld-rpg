import { bondStatus } from './bond-greeting.js';
import { greetingWitness, sawGreeting, privateStory } from './citizen-memory.js';
import { promiseState } from './citizen-promise.js';
import { canStop, sameLevel, introductionTie } from './citizen-ties.js';
import { destinations, selectedStop, outingReplies, outingTurn, friendWalk, askFriend, directionLabel,
  walkStory, reverseStart, reverseWalk } from './outing.js';
import { memoryLine, recallLine, promiseTurn, promiseHint, promiseReplies, rumourTurn, rumourReplies, discretionChoice } from './memory-lines.js';
// 시민 서랍(대화, 소문, 관계도), 브라우저 AI 선택, 시민으로 살아보기. 메인 번들 밖 모듈이라 JS 예산에 들지 않는다.
// src/npc/index.js가 템플릿을 읽은 뒤 불러오며, 필요한 함수와 상태(S, 게터와 세터)를 X로 넘긴다.
import { dailyNeeds, sleepPeriod, syncDay, onlineHour, lifeHour, advanceLife } from './daily-life.js';
import { dialectHtml, DIALECT_CSS } from './dialect.js';
import { regionText } from './regional-citizen.js';
import { citizenAvatar } from './citizen-avatar.js';
import { canResume } from './named-citizen.js';
import { sunPhase } from '../lib/sun-times.js';
const bondNames = {
  friendly:'반가운 이웃', trusted:'마음을 터놓는 사이',
  close:'서로 아끼는 친구', hurt:'마음이 상한 사이', cooling:'잠시 거리를 두는 중',
};
const meal = (k, h) => k === 'lunch_local' && h < 10 ? 'breakfast_local' : k === 'lunch_local' && h >= 16 ? 'dinner_local' : k; // 식사 칸 이름은 시각으로 (아침 10시 전, 저녁 16시 뒤)
const { round, max, atan2 } = Math, D = globalThis.document;
// 직접 말을 건 때와 같은 몸의 관계, 기억 저장소를 쓴다. 들은 말과 실제 위치만 남긴다.
export function rememberGreeting({ pAff, getMem, addMem, saveMem, toLL, st }, me, peer, line) {
  const memory = getMem(peer), [lat, lon] = toLL(st.pos.x, st.pos.z);
  addMem(memory, `${peer.displayName} → ${me.displayName} “${line}”`, Date.now(), .65, lat, lon, ['p', 'greeting']);
  pAff.set(peer.uuid, Math.min(1, (pAff.get(peer.uuid) || 0) + .04));
  saveMem(peer);
}

export function create(X) {
  const {
    S, T, ui, social, hvr, esc, cls, d2, f, H, el, fmtTpl, fmtClk, fmtA, HONORIFIC_REGISTERS, NemotronBridge, selectHonorificRegister,
    hashString, addMem, mkO, isKid, npkTrait, spkTp, planAt, cl, rd, ldJ, svJ, mkEl, NID, NK, NT, KEY, getKey, getMem, saveMem, chatMap,
    pAff, actIds, findAg, findNpc, noOcc, occOf, todOf, effW, effH, destFor, swFor, setNav, track, closeDrawer, setOpen, bump,
    stepSocialNow, refreshActive, poolFor, toLL, toX, toZ, atWalkingStop = d => d <= 38, drawerEl, tickerEl, promptEl, bub, st, env, onToast, show, dia,
  } = X;
  // 지방 말씨 줄 모양(npc/dialect.js)
  if (D?.head?.appendChild && !D.getElementById?.('npc-dia-css')) { const s = D.createElement('style'); s.id = 'npc-dia-css'; s.textContent = DIALECT_CSS; D.head.appendChild(s); }
  let cfg = { ...ui.dc }, relIdx = 0;
  const statTxt = () => { const t = hvr[0] + social._s[1], v = hvr[1] + social._s[2]; return f(15, [t, rd(100 - (t ? v / t * 100 : 0), 1)]); };
  const encV = e => [esc(e.aName), esc(e.bName), e.expectedRegister, HONORIFIC_REGISTERS[e.expectedRegister]?.nameKo || '', fmtA(e.affinity), e.diffused ? ui.f[2] : '', esc(e.reply)];
  const ctxFor = n => {
    const h = effH(), w = effW(), ag = findAg(n.uuid), sw = ag || swFor(n, h, w), tg = sw.target || n.anchors[planAt(n,h)?.[3]] || n.anchors.home;
    return mkO(14, [todOf(), h, w, ag?.activity || sw.activity || T?.sp.ra[sw.regime] || NID[2], tg.label, n.anchors.shelter.label || tg.label, sw.spawnTag, sw.weight, ...(ag ? toLL(ag.x, ag.z) : [rd(tg.lat, 4), rd(tg.lon, 4)])]);
  };
  const interFor = n => {
    const p = ui.ir[relIdx] || ui.ir[0], b = pAff.get(n.uuid) || 0;
    const me = life?.n, nb = me && me.districtShort === n.districtShort ? .25 : 0;
    return { ...p, age: me ? me.age : p.age ?? n.age, familiarity: cl((p.familiarity ?? .15) + b + nb, 0, 1), relation: b >= .5 && p.relation === NT[6] ? NT[7] : p.relation };
  };

  const exportJsonl = () => {
    const rows = [...social.feed, { type: T.soc.ev[3], ...social.diffusionReach(social.activeTopic, actIds()), edges: [...social.edges.values()] }];
    const u = URL.createObjectURL(new Blob(rows.map(r => JSON.stringify(r) + '\n')));
    mkEl('a', { href: u, download: ui.f[18] }).click(); setTimeout(() => URL.revokeObjectURL(u), 999); onToast?.(f(3, [rows.length]));
  };

  function nearbyAdult(n) {
    const actor = n.age >= 19 && findAg(n.uuid);
    return actor && canStop(actor) && st?.pos && sameLevel(actor,st.pos) &&
      Math.hypot(actor.x-st.pos.x,actor.z-st.pos.z,actor.y-st.pos.y) < 4.5 ? actor : null;
  }
  // Only the optional face-to-face choices load the social rules. Neither
  // the NPC's answer nor the player's words enter the relay or AI history.
  const book = X.bondBook || Object.create(null);
  let session, lastSession, hadBondButton;
  const canChat = (n,a) => !!a && n.uuid !== life?.n?.uuid && !S.ride?.ag && !globalThis.__game?.traffic?.riding &&
    !st?.inCar && !st?.bike && (!st?.mode || st.mode === 'walk') && st?.onGround !== false;
  const button = (action,label) => `<button type="button" data-bond="${action}">${esc(label)}</button>`;
  async function chooseBond(target) {
    const n = S.sel, journal = social.journal, action = target.dataset.bond;
    if (!n || S.disposed || !S.open || !el('st').contains(target)) return;
    if (action === 'back') { session = null; render(); return; }
    if (action !== 'open' && (session?.n !== n || session.journal !== journal)) { session = null; render(); return; }
    let rules = session?.rules;
    if (action === 'open') {
      target.disabled = true;
      target.textContent = '잠시만요…';
      try { rules = await import('./social-life.js'); }
      catch {
        target.disabled = false;
        target.textContent = '다시 말 걸기';
        return;
      }
    }
    if (!rules || S.disposed || !S.open || S.sel !== n || journal !== social.journal || !el('st').contains(target)) return;
    const actor = nearbyAdult(n);
    if (!canChat(n,actor)) {
      session = null;
      onToast?.('가까이에서 다시 이야기해요.');
      render();
      return;
    }
    const hostId = action === 'pass' ? session.view.link?.from : book[n.uuid]?.bond?.receipt?.from;
    const host = hostId && findAg(hostId);
    const c = {id:n.uuid, age:n.age, support:session?.support, hostHere:!!host && !host.ab, self:life?.n?.uuid, near:true, place:S.curGu, at:Date.now(),
      outgoing:actor.b5?.[2] || 0, stressed:actor.sr || actor.mo < 0,
      busy:actor.activity === 'commute_transit' || actor.activity === 'work_focus', raining:effW() === NK[26]};
    let response;
    if (action !== 'open') {
      const {ref,revision,link} = session.view;
      response = rules.bondTurn(book,c,{id:c.id,action,ref,revision,from:link?.from,planAt:link?.ref});
      if (response?.pin && host?.npc.uuid === response.pin) {
        const map = globalThis.__game?.map;
        if (map) {
          map.dest = {x:host.x,z:host.z,label:host.npc.displayName};
          closeDrawer();
          onToast?.('안부를 기다리는 분의 현재 위치를 지도에 표시했어요.');
          return;
        }
      }
      if (response?.note) {
        getMem(n);
        const source = book[response.from];
        book[response.from] = {...source,bond:response.note,t:c.at};
        saveMem(n);
      }
      if (response?.bond) {
        actor.bondLeave = true;
        if (actor.bondUntil && actor.gm === actor.bondUntil) actor.gm = actor.wv = actor.strollUntil = 0;
        if (action === 'invite' && rules.canWaitHere(actor)) actor.wt = 75;
        getMem(n);
        book[c.id] = {...book[c.id],bond:response.bond};
        if (response.affinity) pAff.set(c.id,cl((pAff.get(c.id) || 0)+response.affinity,0,1));
        saveMem(n);
        if (response.received) dispatchEvent(new CustomEvent('koop:act', {detail:{fx:'jeong',u:n.uuid,n:n.displayName,received:true}}));
      }
    }
    c.support = response?.support;
    const view = rules.bondMenu(book,c);
    session = view ? {n,journal,rules,view,support:c.support,line:response?.line || view.greeting,
      ask:response?.bond?.ask, name:view.link?.other === n.uuid && host?.npc.displayName} : null;
    if (!view) { hadBondButton = false; onToast?.('잠시 뒤에 다시 이야기해요.'); }
    render();
  }
  // Keep the ordinary conversation starters and their scroll position between ticks.
  let replies, lastOuting, lastRoute, lastRumour, lastJournal, lastHeldStory;
  const distanceTo = p => p && st?.pos && toX && toZ ?
    Math.hypot(toX(p.lon)-st.pos.x,toZ(p.lat)-st.pos.z) : Infinity;
  const atStop = (stop,route,o) => !!stop && o?.origin === route.first.key &&
    o.visited === stop.label && atWalkingStop(distanceTo(stop));
  function render(q = '', ctxIn) {
    if (!ui || !S.open) return;
    const RD = ui.rd, at = social.activeTopic;
    if (S.sel) {
      const n = S.sel, c = ctxIn || ctxFor(n), ir = interFor(n), r = selectHonorificRegister(n, ir, ir), pf = pAff.get(n.uuid) || 0, rb = el(NK[2]), sb = el(NK[3]), kd = isKid(n);
      const om = occOf(n), hb = npkTrait(n).join(', '), ll = n.anchors.leisure?.label || c.placeLabel;
      const now = Date.now(), relationship = bondNames[bondStatus(book[n.uuid]?.bond,now)];
      const D2 = { ...n, ...c, ...r, om, hb, ll, rb: kd ? T.ch.tag : relationship || RD.rel[pf >= .5 ? 2 : pf > .08 ? 1 : 0], hl: n.anchors.home.label, rn: c.weather === NK[26] ? '☔ ' : '', ak: ui.ak[c.activity] || c.activity, rl: n.rel?.map(([u, k]) => ui.rn[k] + ' ' + findNpc(u)?.displayName).join(', ') || '-', hv: hvr[1] ? `⚠ ${rd(hvr[1] / hvr[0] * 100, 1)}%` : ui.f[20], tr: ui.tr[cfg.tier], st: statTxt() };
      // 하루 일과: 생활 시뮬레이션 시민은 집, 직장 이야기(persona)와 일정표를, 이름 있는 시민은 구운 일정표(plan)를 보여준다
      // 생활 시뮬 시민: 근처에 보이는 아는 사람(가족, 동료, 학교 친구, 이웃)과 오늘 만난 횟수 (npc-sim.js tick)
      D2.ties = [...new Set([...(n.ties || []).map(([m, k]) => m + '(' + (ui.tie?.[k] || k) + ')'), ...Object.entries(n.met || {}).map(([m, v]) => m + ' ' + v + '회 만남')])].slice(0, 4).join(', ') || '-';
      D2.routine = (n.plan || []).filter(p => p[2] !== 'home_rest').slice(0, 6).map(p => fmtClk(p[0]) + ' ' + (ui.ak[meal(p[2], p[0])] || p[2])).join(', ') || '-';
      D2.bio = n.sim ? n.persona : fmtTpl(ui.bio[kd ? 0 : noOcc(n) ? 2 : 1], D2);
      for (const [k, t] of ui.tx) el(k).textContent = fmtTpl(t, D2);
      el(NK[15]).className = NID[7] + (hvr[1] ? 'warn' : 'ok');
      rb.style.display = kd ? 'none' : '';
      const onR = S.ride?.n.uuid === n.uuid && !S.ride.m, onS = S.ride?.n.uuid === n.uuid && S.ride.m === 1;
      const person = social.journal.recall(n.uuid), route = destinations(n), stop = selectedStop(route,person?.outing);
      cls(rb, 'on', onR); rb.textContent = fmtTpl(onR ? RD.btnOn : RD.btn, [(onR ? S.ride : findAg(n.uuid)?.rd || destFor(n)).l]);
      sb.hidden = !onS && !stop;
      sb.disabled = !onS && atStop(stop,route,person?.outing);
      cls(sb, 'on', onS); sb.textContent = sb.disabled ? `📍 ${stop.label} 도착` :
        fmtTpl(onS ? RD.sOn : RD.sBtn, [onS ? S.ride.l : stop?.label || '']);
      const lb = el('live'); if (lb) { lb.style.display = kd ? 'none' : ''; cls(lb, 'on', life?.n === n); lb.textContent = fmtTpl(LV[+(life?.n === n)], [n.displayName]); }
      H(NK[21], ui.kv.map(([k, t]) => f(6, [k, esc(fmtTpl(t, D2))])).join(''));
      const news = social.journal.heard(n.uuid,Date.now());
      const memories = getMem(n).retrieve(mkO(31, [q || news?.text || c.placeLabel, Date.now(), c.lat, c.lon, 3]));
      const lines = memories.filter(x => !x.memory.tags?.includes('topic')).map(x => x.memory.text);
      if (news) lines.unshift(memoryLine(news));
      const promise = person?.promise;
      const hint = promiseHint(promise,now);
      const near = nearbyAdult(n), offerBond = canChat(n,near);
      if (session && (!offerBond || session.n !== n || session.journal !== social.journal)) session = null;
      const heldStory = near && privateStory(person,S.curGu,now);
      const options = promise && near ? promiseReplies(promise,now,S.curGu) : undefined;
      const rumour = rumourReplies(news,near && S.curGu);
      const outing = onS ? null : person?.outing;
      if (session) {
        if (session !== lastSession) {
          H('st', session.view.choices.map(v => button(v.action,v.label)).join('') + button('back','일상 대화'));
          el('st').scrollLeft = 0;
        }
      } else if (lastSession || hadBondButton !== offerBond || options !== replies || outing !== lastOuting || route !== lastRoute || rumour !== lastRumour ||
          heldStory !== lastHeldStory || lastJournal !== social.journal) {
        lastJournal = social.journal; lastHeldStory = heldStory;
        replies = options; lastOuting = outing; lastRoute = route; lastRumour = rumour;
        const away = outingReplies(route,outing);
        const invite = !onS && friendWalk(n,lastJournal,findNpc,true);
        const offer = !onS && friendWalk(n,lastJournal,findNpc);
        if (offer && !away.includes(offer.question)) away.unshift(offer.question);
        const ask = invite && `${invite.friend.displayName} 씨에게 묻기`;
        if (ask) away.unshift(ask);
        const story = !onS && walkStory(n,lastJournal,findNpc);
        const back = !outing?.returning && outing?.next !== 'reverse' && reverseStart(route,outing);
        const reverse = back && `${back.name}부터 걸을래요`;
        if (reverse) away.unshift(reverse);
        if (story) away.unshift(story.label);
        const starters = options && (promiseState(promise,now) !== 'kept' || promise.at >= outing?.at)
          ? [...options, ...away] : [...away, ...(options || [])];
        if (rumour) starters.push(...rumour);
        if (heldStory) starters.unshift(heldStory);
        if (stop && !onS) starters.push(RD.sAsk);
        starters.push(...ui.st);
        const buttons = starters.map(s => {
          if (s === story?.label) return `<button type="button" data-walk-story="${story.ref}">${esc(s)}</button>`;
          if (s === reverse) return `<button type="button" data-walk-back="${back.key}">${esc(s)}</button>`;
          if (heldStory && s === heldStory) return `<button type="button" data-confide>${esc(discretionChoice(heldStory).label)}</button>`;
          if (s === ask) return `<button type="button" data-walk-friend>${esc(s)}</button>`;
          if (s === offer?.question) return `<button type="button" data-walk-here>${esc(s)}</button>`;
          const label = directionLabel(route,outing,s);
          return label ? `<button type="button" data-walk-to="${esc(s)}">${esc(label)}</button>` : f(14,[esc(s)]);
        });
        if (offerBond) buttons.splice(1,0,button('open','마음 나누기'));
        H('st', buttons.join(''));
        el('st').scrollLeft = 0;
      }
      hadBondButton = offerBond; lastSession = session;
      if (hint) lines.unshift(hint);
      H(NK[20], lines.slice(0,3).map(line => f(7,[0,esc(line)])).join(''));
      const ec = el(NK[19]);
      const messages = (chatMap.get(n.uuid) || []).map(m => f(10, [(m.r ? ' user' : '') + (m.o ? ' old' : ''), (m.d || '') + esc(m.t), m.g ? f(11, [esc(m.g)]) : '']));
      if (session) {
        const tag = session.name ? `${session.name} 씨에게 돌아가기` : D2.rb;
        const line = esc(session.line) + (session.ask ? '<br>' + esc(session.view.greeting) : '');
        messages.push(f(10,['',line,f(11,[esc(tag)])]));
      }
      ec.innerHTML = messages.join(''); ec.scrollTop = ec.scrollHeight;
    }
    const r = social.diffusionReach(at, actIds()), sp = el(NK[6]), svg = el(NK[18]), pos = new Map(), C = ui.zc;
    H(NK[16], f(23, [S.modeLbl, fmtClk(effH()), S.active.length + S.crowd.length, social.edges.size, r.reached, r.total || S.active.length, S.curGu || S.active[0]?.npc.districtShort || T.pr.d.dist]));
    H(NK[17], social.feed.length ? social.feed.slice(0, 6).map(e => f(8, encV(e))).join('') : ui.f[9]);
    cls(el(NK[5]), 'on', S.rainShock); sp.disabled = onlineHour() != null; sp.textContent = fmtTpl(NT[1], [S.speedMult]); cls(sp, 'on', S.speedMult > 1);
    if (!svg) return;
    let out = ui.f[26];
    for (const a of S.active) pos.set(a.npc.uuid, [rd(90 + cl((a.x - S.lastPX) * .72, -76, 76), 1), rd(48 + cl((a.z - S.lastPZ) * .36, -36, 36), 1), a]);
    for (const e of social.edges.values()) { const p = pos.get(e.a), q2 = pos.get(e.b); if (p && q2) out += f(27, [p[0], p[1], q2[0], q2[1], e.sharedTopics?.length ? C.tp : C.e, rd(.7 + cl((e.affinity + 1) * .9, 0, 1.8), 1)]); }
    for (const [u, [px, py, a]] of pos) {
      const s = S.sel?.uuid === u, c = a.talkT > 0 ? C.t : a.specT > 0 ? C.r : at && social.hasTopic(u, at) ? C.tp : (C[a.zone] || C[NT[4]]);
      out += f(28, [px, py, s ? 4.4 : 3.2, c, s ? C.s : C.d, s ? 1.4 : .8, esc(a.npc.displayName), esc(u)]);
    }
    svg.innerHTML = out;
  }

  const injectTopic = (raw, quiet, source) => {
    const n = source || S.sel || S.nearest?.npc || S.active[0]?.npc, txt = (raw || T?.soc.tp[0] || '').trim(), c = n && txt && ctxFor(n);
    const ev = c && social.injectTopic(n, txt, mkO(32, [getMem(n), c.lat, c.lon, c.placeLabel]));
    if (!ev) return null;
    !quiet && onToast?.(f(4, [n.displayName, spkTp(ev.topic)])); stepSocialNow(8, 10); render(ev.topic); return ev;
  };

  const actF = [closeDrawer, exportJsonl, () => S.sel && setNav(S.sel), () => S.sel && setNav(S.sel, 1), () => injectTopic(el(NK[22])?.value),
    () => { S.rainShock = !S.rainShock; st?.pos && refreshActive(st.pos.x, st.pos.z, todOf(), effW()); onToast?.(f(5, [S.rainShock ? 'ON' : 'OFF'])); render(); },
    () => { if (onlineHour() != null) return; S.speedMult = S.speedMult < 10 ? 10 : S.speedMult < 60 ? 60 : 1; S.simClockH = S.speedMult > 1 ? effH() : null; render(); }];
  drawerEl.onclick = ({ target: t }) => {
    if (t.dataset?.bond) return void chooseBond(t);
    if (t.dataset?.walkStory && S.sel) {
      const story = walkStory(S.sel,social.journal,findNpc);
      if (story && story.ref === Number(t.dataset.walkStory)) openDrawer(story.friend.uuid,story);
      return;
    }
    if (t.dataset?.walkBack && S.sel) {
      const back = reverseStart(destinations(S.sel),social.journal.recall(S.sel.uuid)?.outing);
      if (back && back.key === Number(t.dataset.walkBack)) void sendUtterance(`${back.name}부터 걸을래요`);
      return;
    }
    if (t.hasAttribute?.('data-confide') && S.sel && lastHeldStory) {
      const choice = discretionChoice(lastHeldStory);
      return void sendUtterance(choice.label,false,null,choice);
    }
    if (t.dataset?.walkTo) return void sendUtterance(t.dataset.walkTo);
    if (t.hasAttribute?.('data-walk-here') && S.sel) {
      const offer = friendWalk(S.sel,social.journal,findNpc);
      if (offer) void sendUtterance(offer.request,false,offer);
      return;
    }
    if (t.hasAttribute?.('data-walk-friend') && S.sel) {
      const invite = friendWalk(S.sel,social.journal,findNpc,true);
      if (invite) openDrawer(invite.friend.uuid,invite);
      return;
    }
    const nd = t.closest?.(NID[9]); if (nd) return void selectCitizen(findNpc(nd.dataset.u));
    const idx = NK.indexOf(t.id?.slice(3));
    if (t === drawerEl) closeDrawer(); else if (t.id === 'ni-live') liveAs(S.sel); else if (idx >= 0 && idx < 7) actF[idx](); else if (t.tagName === 'BUTTON' && t.closest(NID[8])) void sendUtterance(t.textContent);
  };
  drawerEl.onchange = ({ target: { id, value: v } }) => {
    const k = id.slice(3), tv = v.trim();
    if (k === NK[7]) selectCitizen(S.outingHost?.uuid === v ? S.outingHost : findNpc(v));
    else if (k === NK[8]) { relIdx = +v; render(); }
    else if (k === NID[6]) try { tv ? (sessionStorage[KEY] = tv) : sessionStorage.removeItem(KEY); } catch {}
    else { cfg[k.slice(2)] = tv || cfg[k.slice(2)]; if (k === NK[9]) { if (v > NID[3]) el(NID[5]).value = cfg.endpoint = ui.dc[NK[v === NID[4] ? 10 : 11]]; el('c-model').value = cfg.model = ui.dc[v === LM ? 'wm' : 'model']; lmPick(v === LM); render(); } else if (k === 'c-model' && cfg.tier === LM) lmPick(1); }
  };
  drawerEl.onsubmit = e => { e.preventDefault(); const i = el(NK[23]), v = i?.value.trim(); if (v) { i.value = ''; void sendUtterance(v); } };

  // 시민으로 살아보기: 고른 시민의 모습, 나이, 동네로 바꾸고 그 사람의 하루 계획(routines.json)을 따라 산다.
  // 게임 시계는 실제 90초에 1시간씩 흐르고, 계획 블록의 장소에 닿으면 보상을 받는다. 다른 시민은 그 나이에 맞춰 말을 건다.
  let life = null, LV, chosen = false;
  const lifeKey = KEY + '.life', G = () => window.__game, todIdx = (h, la, lo) => SKY_I[sunPhase(h, la, lo)]; // 그 날, 그 자리의 실제 해 뜨고 지는 시각으로 하늘 (겨울 17시면 노을, 여름 19시도 낮)
  const SKY_I = { noon: 0, sunset: 1, night: 2, morning: 3 };
  let lx = null, lxP = null;
  const WT = '💳 자리 비운 사이 {n} 씨의 통장: 월급 +{i}, 저축 -{s}, 생활비 -{o} (추정)', WT0 = '💳 자리 비운 사이 {n} 씨가 생활비로 {o}를 썼어요 (추정)';
  // 신과 몸 (public/god/body.js): 깃들면 욕구, 지갑, 연락처, 집, 관계가 그 시민의 것으로 바뀌고, 돌아오면 나의 캐릭터('me') 것으로 돌아온다
  const BP = import(/* @vite-ignore */ new URL('god/body.js', D.baseURI).href).catch(() => null);
  let request = 0;
  const playable = n => n?.uuid && !isKid(n) && n.plan?.length && n.anchors?.home && !String(n.uuid).includes(':fam:');
  async function liveAs(n, quiet, hr) {
    if (n && !playable(n)) return;
    chosen = true;
    const ticket = ++request, L = ui.lv, g = G();
    if (life && n?.uuid === life.n.uuid) {
      if (quiet) return;
      n = null;
    }
    // 모듈을 기다리는 동안 다시 고르면 마지막 요청만 저장소와 화면을 바꾼다.
    const body = await BP;
    if (ticket !== request || S.disposed) return;
    let r;
    try {
      const ls = globalThis.localStorage, prev = ls?.getItem(lifeKey);
      if (n) ls?.setItem(lifeKey, n.uuid);
      else ls?.removeItem(lifeKey);
      try {
        r = body.switchTo(n?.uuid || 'me', n, { find: findNpc, toXZ: (la, lo) => [toX(lo), toZ(la)] });
      } catch (error) {
        if (prev == null) ls?.removeItem(lifeKey);
        else ls.setItem(lifeKey, prev);
        throw error;
      }
    } catch {
      onToast?.('시민을 저장하지 못했어요. 이 기기의 저장 공간을 확인해 주세요.');
      return;
    }
    // 지갑, 집, 인간관계가 함께 전환된 뒤에만 이전 시민의 생활을 끝낸다.
    if (life) {
      const was = life;
      life = null; S.simClockH = null; cls(tickerEl, 'show', 0); hudMe(1);
      lx?.end(); lx = null;
      if (!n) {
        g?.avatar?.apply(ldJ(L.ak) || { face: 1, mouth: 1 }, false);
        g?.setSkinMode?.(g?.st?.mode === 'fly' ? 'suit' : 'avatar', true);
        onToast?.(fmtTpl(L.end, [was.n.displayName])); render(); return;
      }
    }
    if (!n) return;
    g?.setSkinMode?.('avatar', true);
    // 길에서 보던 그 시민의 몸: 거리 NPC와 같은 부품, 같은 피부, 머리색, 옷 색, 안경 (public/avatar/look.js)
    const appearance = g?.avatar?.apply(n.profile ?? findAg(n.uuid)?.avatar ?? S.crowd?.find(a => a.npc?.uuid === n.uuid)?.avatar ?? citizenAvatar(n), false);
    life = { n, done: new Set(), k: '' };
    // Start the three independent requests together, only when playing a
    // citizen. A quick switch shares the pending control, never a second one.
    if (!lx && !lxP) {
      lxP = Promise.all([
        import(/* @vite-ignore */ new URL('npc/npc-life.js', D.baseURI).href),
        import(/* @vite-ignore */ new URL('nav/nav.js', D.baseURI).href),
        fetch('data/npc/life.json').then(r => r.json())
      ]).then(([module, nav, data]) => {
        if (!life || S.disposed) return;
        lx = module.create({ g, nav, data, ui, coll: X.coll, toast: onToast, find: findNpc, affinity: pAff,
          remember: (me, peer, line) => rememberGreeting(X, me, peer, line), active: () => S.active });
      }).catch(() => {}).finally(() => { lxP = null; });
    }
    S.simClockH = hr ?? (quiet ? S.simClockH ?? effH() : n.plan.find(r => r[2] !== 'home_rest')?.[0] ?? effH());
    import(/* @vite-ignore */ new URL('home/famout.js', D.baseURI).href).then(m => m.start(g)).catch(() => {}); /* 가족의 출근, 등교 길 (집 근처에서만 계산) */
    // 빙의: 그 시민의 마음 상태가 나의 생활 욕구의 시작값이 된다 (외로우면 친구, 스트레스면 에너지와 재미가 낮게)
    //   처음 깃든 몸이나 오래(AWAY_H) 떠나 있던 몸만 맞춘다. 금방 돌아온 몸은 떠날 때 그대로 (조용한 이어하기도 같은 규칙)
    const active = life;
    void Promise.resolve().then(() => {
      if (active !== life) return;
      const seed = r.fresh || r.away > 6, x = r.settle;
      // 떠나 있던 사이 이 사람이 스스로 산 몫: 월급이 들어오고 생활비가 나갔다 (body.js settleWallet, 단순화)
      if (x && !quiet && (x.inc || x.out)) { const w = v => v.toLocaleString() + (window.__i18n?.on ? ' won' : '원'), W = x.pay ? WT : WT0; setTimeout(() => active === life && onToast?.((window.__i18n?.tr?.(W) ?? W).replace('{n}', n.displayName).replace('{i}', w(x.inc)).replace('{s}', w(x.save)).replace('{o}', w(x.out))), 4200); } if (quiet && !seed) return; return syP().then(() => { if (life !== active) return; const s = PY?.state(n), p = s?.p, U = SJ?.ui || {};
      const v = seed && n.sim && dailyNeeds(n, onlineHour() ?? S.simClockH ?? effH());
      const need = seed && p ? { soc: p.lonely && !s.r.friend ? 25 : p.iso ? 45 : 70, ene: p.stress ? 40 : p.timePoor ? 50 : 75, fun: p.ls <= 5 ? 35 : p.ls >= 8 ? 80 : 60, hun: 70, hyg: 80 } : void 0;
      // 초기 몸에만 오늘의 식사와 수면, 만남을 반영한다. 저장된 몸으로 돌아오면 그대로 이어 간다.
      if (need && v) {
        need.hun = round(v.hun * 100);
        for (const k of ['ene', 'soc', 'fun']) need[k] = round(need[k] * .35 + v[k] * 65);
      }
      const tx = p ? fmtTpl(U.live, [n.displayName, SJ.sitT?.[s.r.friend ? 'relief' : s.t.sit] || '', p.ls]) : '';
      dispatchEvent(new CustomEvent('koop:act', { detail: { fx: 'possess', need, t: tx, quiet: !!quiet } })); quiet || !tx || setTimeout(() => active === life && onToast?.(tx), 2600); }); });
    const hm = n.anchors.home; if (!quiet) { void g?.teleport?.(toX(hm.lon), toZ(hm.lat)); onToast?.(fmtTpl(L.go, [n.displayName, hm.label])); closeDrawer(); }
    render();
    return appearance;
  }
  // 한 줄 "다음": 갈 만한 소원 장소(2 km 안) > 지금 일과(위 줄에 이미 있음) > 일과를 마쳤으면 가장 낮은 욕구. 거리와 방향, 멀면 탈것 (7차 비평)
  function nextLine(g, px, pz, slotDone, dir) {
    const L = ui.lv, w = g?.wishAt, sp = s => `<span>${esc(s)}</span>`;
    if (L.nx && w && Number.isFinite(w.x)) { const d = round(d2(w.x, w.z, px, pz)); if (d <= 2000) return `<br>${sp(L.nx)}: ${sp(L.nxW)} <span translate="no">${esc(w.label || '')}</span> ${d}m ${dir(w.x, w.z)}${d > 1200 ? ', ' + sp(L.nxFar) : ''}`; }
    const N = g?.life?.state?.n; if (!L.nx || !slotDone || !N) return '';
    const lo = Object.keys(L.nxN || {}).filter(k => N[k] < 50).sort((a, b) => N[a] - N[b])[0];
    return lo ? `<br>${sp(L.nx)}: ${sp(L.nxN[lo])}` : '';
  }
  function lifeStep(dt, px, pz) {
    cls(tickerEl, 'show', 0);
    const L = ui.lv, n = life.n, h = lifeHour(S, dt, effH), b = planAt(n, h), ti = todIdx(h, ...toLL(px, pz)), g = G();
    const today = syncDay(life, h);
    life.sleeping = b && sleepPeriod(n, b, h);
    if (!life.online && env && (env.pinnedTod || env.tod !== L.t[ti])) env.applyTod(ti, true);
    if (!b) return;
    const an = n.anchors[b[3]] || n.anchors.home, tx = toX(an.lon), tz = toZ(an.lat), d = round(d2(tx, tz, px, pz)), k = b[0] + b[2];
    life.atBed = life.sleeping && d <= 45;
    if (k !== life.k) { life.k = k; if (!life.done.has(k)) onToast?.(fmtTpl(L.now, [fmtClk(h), ui.ak[meal(b[2], b[0])] || b[2], an.label])); }
    const dir = (x, z) => ui.rd.dirs[round(((atan2(x - px, pz - z) * 57.3 + 360) % 360) / 45) & 7], ak = ui.ak[meal(b[2], b[0])] || b[2];
    const pay = (xp, won, m, mt, la, lo) => {
      // 경험치는 신에게, 돈은 지금 몸의 지갑으로 (quests 모듈을 거쳐야 메모리 값과 저장값이 어긋나지 않는다)
      g?.ensureQuests?.().then(q => q?.addXp?.(xp, won), () => {});
      if (m) { addMem(getMem(m), mt, Date.now(), .85, la, lo, ['p']); saveMem(m); }
    };
    const fin = () => { if (life?.done !== today || today.has(k)) return; life.done.add(k); pay(40, 2e3, n, fmtTpl(L.mem, [an.label, ak]), an.lat, an.lon); onToast?.(fmtTpl(L.done, [ak, an.label])); };
    lx?.step(dt, { n, b, an, tx, tz, d, h, online: life.online, sleeping: life.sleeping, done: life.done.has(k), fin, rain: effW() === NK[26], adv: m => advanceLife(S, m) });
    if (d <= 45 && !life.done.has(k) && !lx?.owns?.(b[2])) fin(); // 자동 생활이 맡은 일(점심, 커피, 장보기, 수다)은 그 일을 마쳐야 끝난다
    // 작은 사건: 출근,업무 블록 절반이 지나도 멀면 직장 전화, 자유 시간엔 가까운 이웃의 심부름 부탁.
    if (/comm|work/.test(b[2]) && !life.done.has(k) && life.lw !== k && h - b[0] > (b[1] - b[0]) * .5 && d > 300) { life.lw = k; onToast?.(fmtTpl(L.late, [an.label])); }
    const q = life.q, nb = S.active.find(a => a.npc !== n && !isKid(a.npc) && d2(a.x, a.z, px, pz) < 12), nr = nb && d2(nb.x, nb.z, px, pz);
    if (!q && (life.qT = (life.qT || 0) + dt) > 100 && !/comm|work|home/.test(b[2]) && nr && nr < 12) {
      const op = S.citizens.flatMap(c => L.qa.map(k => c.anchors[k]).filter(t => t && (t.d = d2(toX(t.lon), toZ(t.lat), px, pz)) > 120 && t.d < 900)), to = op[hashString(nb.npc.uuid) % op.length], qx = to && toX(to.lon), qz = to && toZ(to.lat);
      if (to) { life.q = { m: nb.npc, l: to.label, x: qx, z: qz }; onToast?.(fmtTpl(L.ask, [nb.npc.displayName, to.label])); }
      life.qT = 0;
    }
    if (q && d2(q.x, q.z, px, pz) <= 30) { life.q = null; pAff.set(q.m.uuid, cl((pAff.get(q.m.uuid) || 0) + .2, 0, 1)); pay(60, 3e3, q.m, fmtTpl(L.qmem, [q.l])); onToast?.(fmtTpl(L.qdone, [q.m.displayName])); }
    // 8차: 화면 아래 띠(#npc-ticker)는 폰에서 조이스틱과 버튼을 덮어 없앴다. 같은 내용은 장소 카드(#hud) 안 한 줄로 옮긴다
    //   (장소 카드를 눌러 펼칠 때만). 0.5초마다, 글이 바뀔 때만 고친다
    if ((life.hT = (life.hT || 0) - dt) > 0) return; life.hT = .5;
    const me = hudMe(); if (!me) return;
    const ht = fmtTpl(L.tk, [esc(n.displayName), n.age, esc(occOf(n)), fmtClk(h), esc(ak), esc(an.label), life.done.has(k) ? L.ok : d + 'm ' + dir(tx, tz)])
      + (life.q ? '<br>' + fmtTpl(L.qtk, [esc(life.q.m.displayName), esc(life.q.l), round(d2(life.q.x, life.q.z, px, pz)) + 'm ' + dir(life.q.x, life.q.z)]) : nextLine(g, px, pz, life.done.has(k), dir));
    if (me.dataset.h !== ht) { me.dataset.h = ht; me.innerHTML = ht; }
    me.hidden = false;
  }
  // 장소 카드 안 '지금 이 사람' 줄 (#hud-me). 띠를 지울 때 함께 지운다
  function hudMe(off) {
    const hud = D.getElementById('hud'); let me = D.getElementById('hud-me');
    if (off) { me?.remove(); return null; }
    if (!me && hud) { me = D.createElement('div'); me.id = 'hud-me'; me.className = 'sub'; me.hidden = true; hud.append(me); }
    return me;
  }
  // 브라우저 내장 AI (tier3, 선택 기능): 고른 사람만 public/llm/npc-llm.js와 모델을 받는다. 준비 전에는 미리 써둔 대사로 대답한다.
  const LM = 'tier3', lmKey = KEY + '.llm', lmMod = () => import(/* @vite-ignore */ new URL('llm/npc-llm.js', D.baseURI).href);
  const lmGet = () => lmMod().then(m => m.get(cfg.model, t => H('tier', t)), () => 0);
  const lmPick = on => { try { on ? (localStorage[lmKey] = cfg.model) : localStorage.removeItem(lmKey); } catch {} on && lmGet(); };

  // 대본 대화 다양화: 플레이어 말의 의도(인사, 밥, 날씨, 약속 등)를 골라 templates.json ci 문장으로 답하고,
  // 같은 시민에게 최근 한 말은 되풀이하지 않는다. 브라우저 AI를 켠 경우에는 그 답을 그대로 쓴다.
  const CI = T.ci; CI && (CI.rx ||= CI.order.map(k => [k, RegExp(CI.re[k], 'i')])); // templates.json ci, 템플릿과 함께 받는다
  const said = new Map(), JS = { '이에요': '예요', '이야': '야', '이라': '라', '이네': '네', '이었': '였', '이 ': '가 ' };
  const fillC = (s, v) => s.replace(/\{(\w+)\}(이에요|이야|이라|이네|이었|이 )?/g, (_, k, j) => {
    const x = String(v[k] ?? ''), q = x.charCodeAt(x.length - 1) - 0xAC00;
    return x + (j ? (q >= 0 && q < 11172 && q % 28 === 0 ? JS[j] : j) : '');
  });
  function vary(n, c, text, lv, rep) {
    const rc = said.get(n.uuid) || [], pick = a => { const fr = a.filter(x => !rc.includes(x)); return (fr.length ? fr : a)[Math.random() * (fr.length || a.length) | 0]; };
    if (CI) {
      const h = effH(), P = CI[lv === 'L0' ? 'c' : 'p'], u = String(text).trim(), it = u !== ui.gr && CI.rx.find(([, r]) => r.test(u))?.[0];
      const nx = n.plan?.find(r => r[0] > h && r[2] !== 'home_rest'), an = n.anchors || {};
      const v = { o: occOf(n), d: n.districtShort || n.district, p: c.placeLabel, h: an.home?.label, l: an.leisure?.label || c.placeLabel, k: an.work?.label || c.placeLabel,
        t: CI.tod[h < 5 ? 0 : h < 11 ? 1 : h < 14 ? 2 : h < 18 ? 3 : h < 21 ? 4 : 5], a: ui.ak[c.activity] || c.activity, wx: CI.wxk[c.weather] || T.wk[c.weather] || c.weather,
        x: nx ? fmtClk(nx[0]) + ' ' + (CI.xk[nx[2]] || ui.ak[nx[2]]) : CI.xk.home_rest, q: u.replace(/["'<>]/g, '').slice(0, 14) };
      // 대화 중간에 다시 인사하는 기본 문장(t0 3번 묶음)은 맞장구 문장으로 바꾼다.
      const hiAgain = u !== ui.gr && rc.length && T.t0[lv]?.[3]?.some(t => rep.startsWith(t.split('{')[0]));
      if (it || hiAgain || rc.includes(rep)) rep = fillC(pick(P[it] || P.any), v);
    }
    rc.push(rep); rc.length > 8 && rc.shift(); said.set(n.uuid, rc);
    return rep;
  }

  // 시민 자기 이야기(public/npc/npc-story.js): 하루, 일, 동네, 가족, 요즘 일을 물으면 그 시민의 시뮬레이션 상태로 답한다.
  // 정치, 선거, 정책 질문은 브라우저 AI에도 넘기지 않고 일상 이야기로 돌린다. AI 답에 정치 이야기가 섞이면 자기 이야기로 바꾼다.
  // 처음 말을 걸 때만 불러온다 (게임 시작과 매 프레임 비용 0)
  // 마음 모형(public/npc/psyche.js, docs/research/PSYCHE.md)도 함께 받는다: 기분, 외로움, 스트레스가 대화와 말벗 보상, 빙의 시작 상태에 들어간다
  let SY = null, syQ = null, PY = null, SJ = null;
  const syP = () => syQ ||= Promise.all([import(/* @vite-ignore */ new URL('npc/npc-story.js', D.baseURI).href), fetch(new URL('data/npc/stories.json', D.baseURI)).then(r => r.json()),
    import(/* @vite-ignore */ new URL('npc/psyche.js', D.baseURI).href).then(m => m.load(D.baseURI, { rain: () => effW() === NK[26] })).catch(() => null)])
    .then(([m, j, py]) => (PY = py, SJ = j, SY = m.create(j, { now: effH, findAg, hobby: n => npkTrait(n)[0], ak: k => ui.ak[k] || k, tie: k => ui.tie?.[k] || k, psy: py ? n => py.state(n) : void 0 })), () => null);
  // 말벗: 외롭거나 고립된 시민과 진짜로 이야기를 나누면(인사 말고) 하루 한 번 그 시민의 외로움이 풀리고, 3일째에는 단골 이웃이 된다
  function comfort(n, lv) {
    const k = PY && !isKid(n) ? PY.comfort(n) : 0; if (!k) return null;
    const s = PY.state(n), U = SJ.ui || {};
    onToast?.(fmtTpl(k === 2 ? U.friend : s.p.lonely ? U.comfort : U.visit, [n.displayName, s.r.visits]));
    dispatchEvent(new CustomEvent('koop:act', { detail: { fx: 'jeong', u: n.uuid, n: n.displayName } })); // 나의 생활: 정을 나눴어요
    return s.p.lonely && k === 1 ? SY.say(n, 'thanks', lv) : '';
  }

  async function sendUtterance(text, met, invite, choice) {
    if (!S.sel || S.disposed) return;
    if (text !== ui.gr) session = null;
    const journal = social.journal, now = Date.now(), district = S.curGu;
    const n = S.sel, c = ctxFor(n), ir = interFor(n), ms = getMem(n), msgs = chatMap.get(n.uuid) || [];
    const history = journal.recall(n.uuid);
    const news = journal.heard(n.uuid,now);
    const actor = (history?.visits || history?.cheer || news?.hops) && nearbyAdult(n);
    const route = destinations(n);
    const back = text !== ui.gr && reverseStart(route,history?.outing);
    const story = !invite && text.endsWith('얘기하기') && walkStory(n,journal,findNpc);
    const trip = choice ? null : invite ? askFriend(text,invite) :
      story && story.friend.uuid === n.uuid && text === story.label ? askFriend(story.request,story) :
      back && text === `${back.name}부터 걸을래요` ? reverseWalk(route,history.outing,atWalkingStop(distanceTo(back))) :
      outingTurn(text,text === ui.gr,route,history?.outing,ui.rd.sAsk,
        atStop(selectedStop(route,history?.outing),route,history?.outing)) ||
      (text !== ui.gr && askFriend(text,friendWalk(n,journal,findNpc)));
    if (trip && trip.action !== 'notice' && trip.action !== 'share') {
      const next = trip.kind || trip.action;
      const d = distanceTo(trip.action === 'askFriend' ? route.later[trip.kind] :
        trip.action === 'reverse' && !trip.here ? back :
        next === 'detour' ? selectedStop(route,{...history.outing,next}) :
        next ? route[next] : selectedStop(route,history?.outing));
      if (Number.isFinite(d) && d > 1600) trip.line += ` 여기서 직선으로 약 ${(d/1000).toFixed(1)}km예요.`;
    }
    const promise = promiseTurn(text,text === ui.gr,history,now,district,!!actor,actor?.activity);
    const turn = choice || trip || (text !== ui.gr && rumourTurn(text,news,actor && district)) || promise;
    // A new arrival and an agreed call-and-response can fall on the same turn.
    if (trip && text === ui.gr && promise?.line && promiseState(history?.promise,now) === 'due')
      trip.line += ' ' + promise.line;
    // A neighbour who knows our greeting can open the exchange. Don't put
    // the default small talk in the player's mouth, especially on a quiet wave.
    const initiated = text === ui.gr && turn;
    if (!initiated) msgs.push({ r: 1, t: directionLabel(route,history?.outing,text) || text });
    chatMap.set(n.uuid, msgs); render(text, c);
    const sy = SY || await syP(), si = sy && text !== ui.gr ? sy.intent(text) : null, sc = { ...c, todHour: effH() };
    if (journal !== social.journal || S.disposed) return;
    const topic = news?.hold ? null : news?.text;
    const w2 = T.soc.we.slice(2).includes(c.activity), evObj = w2 || topic ? { name: topic || c.placeLabel, type: w2 ? c.activity : NT[5] } : null;
    const answer = turn?.line || recallLine(text, text === ui.gr, history, news, now, district);
    const lf = !answer && cfg.tier === LM && si !== 'pol' && await lmGet(), tr = answer || si === 'pol' || ((n.local || life?.n?.local) && !lf) ? 'tier0' : cfg.tier === LM && !lf ? NID[3] : cfg.tier;
    const res = await new NemotronBridge({ ...cfg, tier: tr, fetchFn: lf || void 0, apiKey: getKey() }).generateDialogue(mkO(30, [n, ir, { ...c, setting: ir.setting, event: evObj, met, ak: ui.ak[c.activity] || c.activity, plan: n.plan?.filter(r => r[2] !== 'home_rest').map(r => `${fmtClk(r[0])} ${ui.ak[r[2]]}(${n.anchors[r[3]]?.label})`).join(', '), who: life && fmtTpl(ui.lv.who, [life.n.displayName, life.n.age, occOf(life.n), life.n.districtShort]), lt: met && ldJ(KEY + '.mem', {})[n.uuid]?.c?.findLast(m => m.r && m.t !== ui.gr)?.t?.slice(0, 18), lf: sy?.factText(n, sc) }, ms.retrieve(mkO(31, [text, Date.now(), c.lat, c.lon, 4])), text]));
    if (S.disposed || journal !== social.journal) return;
    const { honorific: h, compliance: cp } = res;
    if (res.tierUsed === 'tier0' && !res.injectionDetected) res.reply = si ? sy.tell(n, sc, si, h.level) : vary(n, c, text, h.level, res.reply);
    else if (sy?.pol(res.reply)) res.reply = sy.tell(n, sc, 'day', h.level);
    const thanks = !turn && text !== ui.gr && sy && !res.injectionDetected && si !== 'pol' ? comfort(n, h.level) : null;
    if (thanks) res.reply += ' ' + thanks;
    // 지방 시민이면 대답 속 '서울' 을 그 도시로(regional-citizen.js), 기억에도 그대로
    const recall = !res.injectionDetected && si !== 'pol' && answer;
    let reply = recall;
    if (recall && trip?.action) {
      if (!journal.apply({type:'outing',id:n.uuid,at:now,action:trip.action,origin:route.first.key,
          kind:trip.kind,pin:trip.pin,start:trip.start,to:trip.to,ref:trip.ref,here:trip.here})) reply = '';
      else {
        if (trip.action === 'prefer') {
          const intro = friendWalk(n,journal,findNpc,true);
          if (intro) reply += ` 그다음 길은 제 친구 ${intro.friend.displayName} 씨에게도 물어보세요.`;
        }
        if (trip.action === 'askFriend' || trip.action === 'share') S.outingHost = n;
        if (S.ride?.m && S.ride.n.uuid === n.uuid && trip.action !== 'notice' && trip.action !== 'share') setNav(0);
      }
    } else if (recall && turn?.rumour) {
      const r = turn.news;
      if (S.curGu !== district || !nearbyAdult(n) || !journal.apply({type:'rumour',action:turn.rumour,
        id:n.uuid,at:now,place:district,origin:r.origin,received:r.at}))
        reply = (choice || turn.rumour === 'cancelOne') ? '지금은 부탁을 바꿀 수 없어요. 가까이서 다시 확인해 주세요.' : '';
    } else if (recall && turn?.action) {
      const to = turn.action === 'answer'
        ? greetingWitness(journal,S.active.concat(S.crowd.filter(a => a.npc?.npc_id)),actor,st.pos,now)
        : undefined;
      const witness = to && findAg(to)?.npc;
      const tie = witness && introductionTie(n,witness);
      if (S.curGu !== district || !nearbyAdult(n) ||
          !journal.apply({type:'promise',action:turn.action,id:n.uuid,at:now,place:district,to,tie})) reply = '';
    }
    res.reply = reply || regionText(n, res.reply);
    journal.apply({type:'talk',id:n.uuid,at:now,place:district || c.placeLabel,
      greeting:text === ui.gr,deferCheer:!(turn?.witness && reply),comforted:!!district && thanks !== null});
    hvr[0]++; hvr[1] += !cp.compliant; pAff.set(n.uuid, cl((pAff.get(n.uuid) || 0) + .04, 0, 1));
    addMem(ms, initiated ? res.reply : f(17, [text, res.reply.split(/(?<=[.!?])/)[0]]), Date.now(), .86, c.lat, c.lon, [c.placeLabel, h.level, 'p']);
    const spoken = trip && reply ? T.reg.L1 : h;
    const g = f(16, [spoken.level, spoken.nameKo]);
    if (initiated) msgs.push({ t: res.reply, g });
    else {
      // 첫 인사에 경상,전라,충청 도시면 그 고장 말씨 한 줄과 영어 풀이(시민마다 같은 줄, dialect.js)
      const dl = text === ui.gr && dia?.();
      msgs.push({ t: res.reply, g, d: dl ? dialectHtml(dl, hashString(n.uuid)) : '' });
    }
    render(text, c); saveMem(n);
    dispatchEvent(new CustomEvent('koop:act', { detail: { fx: 'talk', u: n.uuid, n: n.displayName } })); // 나의 생활(public/life)
  }

  function selectCitizen(n,invite) {
    if (!n) return;
    session = null;
    hadBondButton = undefined;
    S.sel = n; track(n); el(NK[7]).value = n.uuid;
    if (invite && invite.friend.uuid === n.uuid) return void sendUtterance(invite.request,false,invite);
    const cm = chatMap.get(n.uuid), person = social.journal.recall(n.uuid), now = Date.now();
    const witness = sawGreeting(person,S.curGu,now) && nearbyAdult(n);
    if (!witness && !person?.outing?.fresh && cm?.some(m => !m.o) && now-(person?.last || 0)<60000) return render();
    if (!cm) chatMap.set(n.uuid, []);
    void sendUtterance(ui.gr, !!cm?.length);
  }
  function openDrawer(uuid,invite) {
    if (S.disposed || !S.citizens.length) return false;
    D.exitPointerLock?.();
    const loc = poolFor(st?.pos.x || 0, st?.pos.z || 0, S.curGu)[1];
    const host = S.outingHost, pending = host && social.journal.recall(host.uuid)?.outing?.fresh;
    const t = (uuid && findNpc(uuid)) || (pending && host) || S.nearest?.npc || S.active[0]?.npc || loc[0] || S.citizens[0], m = new Map();
    for (const c of [t,host, ...S.active.map(a => a.npc), ...loc, ...S.citizens]) if (c && !m.has(c.uuid)) m.set(c.uuid, c);
    H(NK[7], [...m.values()].map(c => f(12, [c.uuid, esc(c.displayName), c.districtShort, findAg(c.uuid) ? ui.rd.near : ''])).join(''));
    setOpen(true); bump(0); show(promptEl, 0); show(bub, 0); selectCitizen(t,invite); return true;
  }
  const topics = T.soc.tp;
  drawerEl.innerHTML = fmtTpl(ui.dh, [ui.ir.map((x, i) => f(13, [i, x.label])).join(''), ui.st.map(s => f(14, [s])).join(''), esc(topics[0] || ''), topics.map(t => f(13, [esc(t), ''])).join(''), cfg.model, cfg.endpoint]);
  el(NID[6]).value = getKey();
  try { const m = localStorage[lmKey]; if (m) { el(NK[9]).value = cfg.tier = LM; el('c-model').value = cfg.model = m; } } catch {}
  // 이어하기: 저장된 시민에게 다시 깃든다. 그 시민을 못 찾거나 깃든 사람이 없으면 몸도 'me' 로 맞춘다 (몸 저장과 살아보기 저장이 어긋나지 않게)
  /* 깃들었던 몸이 있으면 그 가족 시민(famout.js)을 처음부터 세계에 둔다 */
  try { if (Object.keys(JSON.parse(localStorage['seoulworld-rpg.body.v1'] || '{}').by || {}).some(k => k !== 'me')) setTimeout(() => import(/* @vite-ignore */ new URL('home/famout.js', D.baseURI).href).then(m => m.start(G())).catch(() => {}), 3000); } catch {}
  LV = ui.lv.b;
  // 느린 시작 화면에서 고르기 전에 옛 몸을 입지 않는다. 한 번 선택했다면 이어하기는 취소한다.
  const restore = () => setTimeout(async () => {
    if (S.disposed || !canResume(globalThis, chosen)) return;
    try {
      const u = localStorage[lifeKey];
      const national = u?.startsWith('national:');
      const c = national ? await X.resolveCitizen(u) : u && S.citizens.find(c => c.uuid === u);
      if (national && (!c || S.disposed || !canResume(globalThis, chosen) || localStorage[lifeKey] !== u)) return;
      void liveAs(playable(c) ? c : null, 1);
    } catch {}
  }, 1500);
  const startButton = D.getElementById('start');
  if (startButton && !startButton.disabled && D.getElementById('loading')?.style.display !== 'none')
    startButton.addEventListener('click', restore, { once: true });
  else restore();
  const lm = on => {
    if (on === void 0) return cfg.tier === LM;
    el(NK[9]).value = cfg.tier = on ? LM : 'tier0'; el('c-model').value = cfg.model = ui.dc[on ? 'wm' : 'model']; lmPick(on); render(); return on;
  };
  return { render, openDrawer, liveAs, lifeStep, sendUtterance, injectTopic, lm, get life() { return life; } };
}
