// Walking recommendations use map pins. Ride distances are separate.
// Resolve once per visible contact, never in the pedestrian update loop.
const cache = new WeakMap();
const noPins = [];
const usable = a => a && Number.isFinite(a.lat) && Number.isFinite(a.lon) &&
  a.lat > 32 && a.lat < 40 && a.lon > 124 && a.lon < 133;
const key = a => Math.round(a.lat * 1e5) * 1e8 + Math.round(a.lon * 1e5);
const pin = (p,kind) => ({lat:p.lat,lon:p.lon,label:p.label || p.name,kind,key:key(p)});
const green = /숲길|숲 전망대|거울연못|공원|해수욕장|산책로|수목원|해변$/;
const street = /시장|먹자골목|카페 골목|한옥마을|광장$/;
// About twenty minutes at 4.8 km/h before detours. These are bearings,
// not routed trips. A close pin across the river may need a long detour.
const radius = 1600;
function crossesHan(a,b) {
  const spine = globalThis.__game?.hanRiver?.spine, o = globalThis.__game?.manifest?.origin;
  if (!spine || !o) return false;
  const x = (a.lon-o.lon)*o.kx, z = (o.lat-a.lat)*o.kz;
  const dx = (b.lon-a.lon)*o.kx, dz = (a.lat-b.lat)*o.kz;
  for (let i=1;i<spine.length;i++) {
    const [u,v] = spine[i-1], [r,s] = spine[i];
    const det = dx*(s-v) - dz*(r-u);
    if (!det) continue;
    const t = ((u-x)*(s-v) - (v-z)*(r-u)) / det;
    const w = ((u-x)*dz - (v-z)*dx) / det;
    if (t >= 0 && t <= 1 && w >= 0 && w <= 1) return true;
  }
  return false;
}
function closest(origin,pins,skip) {
  const stops = {}, dist = {};
  const kx = Math.cos(origin.lat * Math.PI / 180) * 111320;
  for (const p of pins) {
    if (!usable(p) || !p.name || Math.abs(p.lat-origin.lat)*110950 > radius) continue;
    const d = ((origin.lat-p.lat)*110950)**2 + ((origin.lon-p.lon)*kx)**2;
    if (d > radius**2 || d < 100**2 || p.name === skip) continue;
    const kind = green.test(p.name) ? 'walk' : p.id?.endsWith('-street') || street.test(p.name) ? 'street' : null;
    if (kind && !(dist[kind] <= d) && !crossesHan(origin,p)) { stops[kind] = p; dist[kind] = d; }
  }
  return stops;
}

export function destinations(n, pins = globalThis.__koopLib?.Dist?.SEOUL_HERO_LANDMARKS || noPins) {
  const old = cache.get(n), spine = globalThis.__game?.hanRiver?.spine;
  if (old?.pins === pins && old.anchors === n.anchors && old.spine === spine) return old.route;
  const {leisure,home} = n.anchors || {};
  // Some census residents reuse the home point. Never publish a home, or
  // a generated neighbourhood placeholder, as a place to visit.
  let first = usable(leisure) && leisure.label && !/ 동네 공원$/.test(leisure.label) &&
    (!usable(home) || key(leisure) !== key(home)) ? leisure : null;
  if (!first && usable(home)) {
    const local = closest(home,pins);
    first = local.walk || local.street;
  }
  const route = {};
  if (first) {
    route.first = pin(first,'first');
    const choices = closest(first,pins,route.first.label);
    for (const k of Object.keys(choices)) route[k] = pin(choices[k],k);
  }
  cache.set(n,{pins,anchors:n.anchors,spine,route});
  return route;
}

export const selectedStop = (route,outing) =>
  (outing && outing.origin === route.first?.key && route[outing.next]) || route.first;

const choices = {
  walk: '산책할래요',
  street: '거리 구경할래요',
  first: '처음 추천한 곳으로'
};
const accepts = {
  walk: /^(산책할래요|let['’]s take a walk)$/i,
  street: /^(거리 구경할래요|let['’]s explore the streets)$/i,
  first: /^(처음 추천한 곳으로|back to the first spot)$/i
};
const kinds = Object.keys(choices);
const likes = {walk:'산책이 좋았어요',street:'거리가 좋았어요'};
const liked = {
  walk:/^(산책이 좋았어요|i loved the walk)$/i,
  street:/^(거리가 좋았어요|i loved the street)$/i
};
const visited = (r,o,k) => !!r[k] && r[k].key === o[k];
const favorite = (r,o) => o?.origin === r.first?.key && o?.favorite &&
  visited(r,o,o.favorite) && r[o.favorite];
export function outingReplies(route,o) {
  if (!o || route.first?.key !== o.origin) return [];
  const current = selectedStop(route,o);
  const here = current?.label === o.visited && current.kind !== 'first';
  const fav = favorite(route,o);
  const reactions = here ? Object.keys(likes).filter(k => visited(route,o,k) &&
    (!fav || (current.kind === k && current !== fav))) : [];
  return [...reactions.map(k => likes[k]), ...kinds.filter(k => route[k] && current?.kind !== k).map(k => choices[k])];
}
export function outingTurn(text, greeting, route, o, question, atStop = false) {
  const t = text.trim().replace(/[.!?~。！？]+$/u,'').trim();
  const stop = selectedStop(route,o);
  const fav = favorite(route,o);
  if (!greeting && (text === question || /^Any restaurants or walking paths you often go to nearby$/i.test(t))) {
    if (atStop && stop) {
      const other = stop === route.walk ? route.street : route.walk || route.street;
      return {line:other ? `바로 여기예요! 더 둘러보고 싶으시면 ${other.label} 쪽은 어때요?` :
        '바로 여기예요! 제가 추천한 곳에 벌써 와 계시네요.'};
    }
    if (fav && stop === fav) return {line:`전에 ${fav.label} 쪽이 좋다고 하셨죠? 오늘도 그쪽으로 안내할게요.`};
    return {line:stop ? `저는 ${stop.label} 쪽을 추천해요. 위에 있는 길안내를 눌러 보세요.` :
      '이 근처는 아직 추천할 만한 곳을 잘 몰라요.'};
  }
  if (!o || o.origin !== route.first?.key) return;
  if (greeting ? o.fresh : /^(?:갔다|다녀)\s*왔어요$|^i(?: went there|['’]ve been there)$/i.test(t)) {
    const options = outingReplies(route,o);
    if (!o.fresh) return {line:`${o.visited} 얘기죠? 다음에 그쪽을 지나면 오늘 대화가 생각날 것 같아요.`};
    let line;
    if (o.next === 'first' && fav)
      return {line:`${o.visited}에 다시 오셨네요. 전에 좋다고 하신 ${fav.label} 쪽으로 걸어 볼까요?`,
        action:'notice',kind:fav.kind,pin:fav.key};
    if (o.repeat && o.visited === '연남동 경의선숲길')
      line = fav === route.walk ? '좋아하시는 숲길에 또 가셨네요. 이젠 기차 얘기를 할 때마다 그 길을 걷는 모습이 떠올라요.' :
        '숲길에 또 가셨네요! 이번엔 기차 소리 대신 어떤 소리가 들렸어요?';
    else if (o.repeat && o.visited === '홍대 걷고싶은거리')
      line = fav === route.street ? '좋아하시는 거리로 돌아가셨네요. 오늘은 어떤 곡에 발걸음을 멈추셨어요?' :
        '그 거리에 또 가셨군요. 이번에도 기타 소리에 걸음을 멈추셨어요?';
    else if (o.repeat && o.next === 'first' && options.length)
      line = `${o.visited}에 다시 오셨네요! 오늘은 어느 쪽으로 가 볼까요?`;
    else if (o.repeat && o.next !== 'first')
      line = fav === stop ? `좋아하시는 ${o.visited} 쪽에 또 다녀오셨네요. 오늘은 뭐가 눈에 들어왔어요?` :
        `${o.visited}에 또 가셨네요! 처음 가셨을 때랑 뭐가 달라 보였어요?`;
    else if (o.visited === '연남동 경의선숲길')
      line = '연남동 경의선숲길에 다녀오셨군요! 전 그 길을 걸을 때마다 예전에 기차가 다니던 소리를 상상해요.';
    else if (o.visited === '홍대 걷고싶은거리')
      line = '홍대 걷고싶은거리까지 가셨네요! 전 거기서 기타 소리가 들리면 꼭 한 곡 더 듣고 가게 돼요.';
    else if (o.next === 'first' && route.walk && route.street)
      line = `${o.visited}에 다녀오셨군요! 산책은 ${route.walk.label}, 거리 구경은 ${route.street.label} 쪽이 어때요?`;
    else if (o.next === 'first' && options.length)
      line = `${o.visited}에 다녀오셨군요! 다음엔 ${(route.walk || route.street).label} 쪽도 가 보실래요?`;
    else if (o.next === 'walk') line = `${o.visited}에 다녀오셨네요! 저는 머리가 복잡할 때면 그쪽으로 걸어요.`;
    else if (o.next === 'street') line = `${o.visited}까지 가셨네요! 저는 거기서 사람 구경하다 보면 시간 가는 줄 몰라요.`;
    else line = `${o.visited}에 다녀오셨군요! 제가 아는 길을 같이 아는 분이 생겼네요.`;
    if (!fav && !o.repeat && o.next !== 'first' && visited(route,o,'walk') && visited(route,o,'street'))
      line = route.street.label === '홍대 걷고싶은거리' && route.walk.label === '연남동 경의선숲길'
        ? '두 곳 다 가 보셨네요! 옛 기찻길을 걷던 순간과 거리의 기타 소리, 어느 쪽이 더 마음에 남아요?'
        : '두 곳 다 가 보셨네요! 느긋한 산책과 거리 구경, 어느 쪽이 더 마음에 남아요?';
    return {line,action:'notice'};
  }
  if (greeting) return;
  const kind = Object.keys(likes).find(k => liked[k].test(t));
  if (kind && visited(route,o,kind)) {
    const p = route[kind];
    const line = p.label === o.visited ?
      `다음에 ${route.first.label}에 오시면 제가 먼저 ${p.label} 쪽을 추천할게요.` :
      `${p.label} 쪽이 더 좋으셨군요. 다음에도 기억할게요. 그쪽으로 길안내를 바꿨어요.`;
    return {line,action:'prefer',kind,pin:p.key};
  }
  const next = kinds.find(k => accepts[k].test(t));
  if (!next || !route[next]) return;
  const name = route[next].label;
  const line = next === 'walk' ? `그럼 ${name} 쪽으로 걸어 볼래요? 길안내를 바꿔 뒀어요.` :
    next === 'street' ? `그럼 ${name} 쪽은 어때요? 길안내를 바꿔 뒀어요.` :
    `처음 얘기했던 ${name} 쪽으로 다시 안내할게요.`;
  return {line,action:next};
}
