// 놀이 카드의 그림: 게임의 다른 단추와 같은 24칸 흰 선 (ui/exploration.js의 draw와 같은 방식). 접힌 단추(ui/messages.js)와 카드 안의 글이 함께 쓴다.
// Pictures of the play cards: the game's own 24-unit white line drawings, for the folded button and for the words inside a card.
//
//   lineIcons(box)   글 앞뒤의 그림 글자를 선 그림으로 바꾼다. box.innerHTML을 채운 바로 뒤에 부른다.
// The source text keeps its emoji because it is part of the en.json key. i18n.js reads it back from data-e, so a card can change language as it stands.
export const DRAW = {
  info: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 11v5M12 8h.01',
  skip: 'M20 6a3.5 2 0 1 1-7 0 3.5 2 0 1 1 7 0M13 8Q10 8 9 13 7 9 4 15M2 19q2.5-2 5 0t5 0 5 0 5 0',
  cat: 'M4 14V4l4 3.5q4-1.5 8 0L20 4v10q0 7-8 7t-8-7ZM9 13h.01M15 13h.01M10.5 16.5l1.5 1 1.5-1',
  errand: 'M12 2 3 7v10l9 5 9-5V7ZM3 7l9 5 9-5M12 12v10',
  jegi: 'M9 18h6v3H9ZM12 18V11M9.5 18 5 5q5 1 7 6 2-5 7-6l-4.5 13',
  yut: 'M4 3h3v18H4ZM10.5 3h3v18h-3ZM17 3h3v18h-3ZM4 8l3 2M10.5 13l3 2M17 8l3 2',
  kite: 'M12 2 5 10l7 8 7-8ZM12 2v16M5 10h14M12 18q3 2 0 4',
  fish: 'M3 12q6-8 13-1l5-4v10l-5-4Q9 20 3 12ZM7.5 11h.01',
  busk: 'M9 18V5l11-2v13M9 18a3 3 0 1 1-6 0 3 3 0 1 1 6 0M20 16a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  picnic: 'M3 10h18l-2 11H5ZM6 10a6 6 0 0 1 12 0M9 14v4M15 14v4',
  snow: 'M15.5 7a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0M17.5 16a5.5 5.5 0 1 1-11 0 5.5 5.5 0 1 1 11 0M12 14h.01M12 18h.01M7 13 3 10M17 13l4-3',
  fire: 'M12 9V3M12 21v-6M9 12H3M21 12h-6M9.9 9.9 5.6 5.6M18.4 18.4l-4.3-4.3M9.9 14.1l-4.3 4.3M18.4 5.6l-4.3 4.3',
  stone: 'M15 5.5a3 2 0 1 1-6 0 3 2 0 1 1 6 0M17 11a5 2.6 0 1 1-10 0 5 2.6 0 1 1 10 0M20 18a8 3.3 0 1 1-16 0 8 3.3 0 1 1 16 0',
  puddle: 'M12 2Q8 7 8 10a4 4 0 0 0 8 0q0-3-4-8ZM20 18.5a8 2.8 0 1 1-16 0 8 2.8 0 1 1 16 0',
  bubble: 'M15 10a6 6 0 1 1-12 0 6 6 0 1 1 12 0M21 18a3 3 0 1 1-6 0 3 3 0 1 1 6 0M19 5h.01M6.5 9q.5-2 2.5-2.5',
  plane: 'M21 3 3 10l6 3 2 7 3-5 4 3ZM21 3 9 13l5 2',
  top: 'M12 2v4M5 6h14q1 8-7 15Q4 14 5 6ZM5.5 11h13',
  pinwheel: 'M12 10V3l5 3.5ZM12 10h7l-3.5 5ZM12 10v7l-5-3.5ZM12 10H5l3.5-5ZM12 17v5',
  tuho: 'M8 10h8l-1 3q3 3 1 8H8q-2-5 1-8ZM12 10V2M9.5 10 7 3M14.5 10 17 3',
  meteor: 'M8 11l1.4 3 3.2.4-2.4 2.2.7 3.3L8 18.3 5.1 19.9l.7-3.3-2.4-2.2 3.2-.4ZM12.5 10.5 21 3M15.5 14 21 9.5M10 7l4.5-4',
  bell: 'M6 17v-7a6 6 0 0 1 12 0v7l2 2H4ZM10 22h4M12 4V2',
  boat: 'M2 14h20l-4 6H6ZM6 14l6-10 6 10M12 4v10',
  echo: 'M2 19 9 6l4 7 2-3 7 9Z',
  rod: 'M3 21 19 3M19 3q3 6 1 13M20 16a2 2 0 1 1-4 0M6 17.5l2.5 2.5',
  bite: 'M4 9q6-7 12-1l4-3v8l-4-3q-6 6-12-1ZM8 8.5h.01M3 19q2.5-2 5 0t5 0 5 0',
  hook: 'M15 3v11a5 5 0 0 1-10 0v-2l3 3M17 3a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  splash: 'M12 3Q8 8 8 11a4 4 0 0 0 8 0q0-3-4-8ZM4 9v3M20 9v3M3 20q3-3 6 0t6 0 6 0',
  pin: 'M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21ZM14.5 9.5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0',
  hand: 'M8 12V5.5a1.5 1.5 0 0 1 3 0V11M11 10V4a1.5 1.5 0 0 1 3 0v7M14 11V5.5a1.5 1.5 0 0 1 3 0V15q0 7-6 7-4 0-5.5-4L4 13.5q1.5-1.5 4 1.5',
  go: 'M3 12h17M14 6l6 6-6 6',
  glass: 'M6 3h12M6 21h12M7 3q0 6 5 9 5-3 5-9M7 21q0-6 5-9 5 3 5 9',
  cheer: 'M12 2Q13 11 22 12 13 13 12 22 11 13 2 12 11 11 12 2Z',
  wind: 'M2 9h11a3 3 0 1 0-3-3M2 13h16a3 3 0 1 1-3 3M2 17h7a2.5 2.5 0 1 1-2.5 2.5',
  rope: 'M3 21q5-1 4-6t4-6 4-3 6-3M15 13l6-6M21 12V7h-5',
  rain: 'M7 14a4 4 0 0 1 0-8 5.5 5.5 0 0 1 10.5 1.5A3.5 3.5 0 0 1 17 14ZM8 17l-1 4M12.5 17l-1 4M17 17l-1 4',
  mute: 'M3 9v6h4l5 4V5L7 9ZM16 9l6 6M22 9l-6 6',
  clap: 'M7 21q-4-3-3-8l2-6q2-1 2 1l-.5 4L14 6q2-1 2 1l-3 4 4-2q2 0 1 2l-5 7q-3 4-6 3ZM17 2v2.5M21 4l-2 1.5M22 9h-2.5',
  flame: 'M12 2q0 4 3.5 7.5T18 16q-1 5-6 5t-6-5q-.5-3 2-6 .5 2 2 3Q9 7 12 2Z',
  flake: 'M12 2v20M3.5 7l17 10M20.5 7l-17 10M9 3.5l3 2.5 3-2.5M9 20.5l3-2.5 3 2.5',
  note: 'M6 3h12v18H6ZM9 8h6M9 12h6M9 16h3',
  arrow: 'M4 20 20 4M14 4h6v6M4 20v-4M4 20h4M7 17v-4M7 17h4',
  aim: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M16.5 12a4.5 4.5 0 1 1-9 0 4.5 4.5 0 1 1 9 0M12 12h.01',
  stars: 'M9 5q.5 5 5 5.5-4.5.5-5 5.5-.5-5-5-5.5Q8.5 10 9 5ZM18 3v4M16 5h4M18 16v4M16 18h4M6 20h.01M20 11h.01',
  wave: 'M2 12q2.5-5 5 0t5 0 5 0 5 0',
  leaf: 'M5 20Q3 6 20 4q1 15-12 15M5 20q3-7 9-10',
  apple: 'M12 7q-8-4-8 5 0 5 4 9 2 1 4-.5 2 1.5 4 .5 4-4 4-9 0-9-8-5ZM12 7q0-4 3-5',
  basket: 'M2 10h20l-2.5 11h-15ZM7 10l4-7M17 10l-4-7M9 14v3M15 14v3',
  jar: 'M7 3h10v4H7ZM7 7q-3 2-3 6v5q0 3 3 3h10q3 0 3-3v-5q0-4-3-6M4 14h16',
  pepper: 'M17 6q3 6-3 11-5 4-11 4 7-3 8-10 .5-6 6-5ZM16 6q0-3 3-4',
  shell: 'M12 20Q3 16 3 10q0-6 9-6t9 6q0 6-9 10ZM12 20V4M12 20 6.5 5.5M12 20l5.5-14.5',
};
const url = d => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`)}")`;
export const tuckIcon = k => url(DRAW[k] || DRAW.info);

/** 글에 쓰는 그림 글자 > DRAW의 이름. 변형 문자(U+FE0F)는 뺀 모양 */
export const OF = {
  '🪨': 'stone', '💦': 'splash', '🐈': 'cat', '📦': 'errand', '📍': 'pin', '✋': 'hand', '🖐': 'hand', '➡': 'go', '⌛': 'glass', '🌀': 'top', '🪶': 'jegi',
  '🥢': 'yut', '🎉': 'cheer', '✨': 'cheer', '🪁': 'kite', '💨': 'wind', '🪢': 'rope', '🌧': 'rain', '🐟': 'bite', '🪝': 'hook', '🎣': 'rod', '🎸': 'busk', '🔇': 'mute', '👏': 'clap',
  '🔥': 'flame', '❄': 'flake', '🎒': 'picnic', '📜': 'note', '⛄': 'snow', '🎆': 'fire', '☔': 'puddle', '🫧': 'bubble', '✈': 'plane', '🌬': 'pinwheel', '🏺': 'tuho', '🏹': 'arrow',
  '🎯': 'aim', '🌠': 'meteor', '🌌': 'stars', '🔔': 'bell', '⛵': 'boat', '〰': 'wave', '🏔': 'echo', '🐚': 'shell', '🥬': 'leaf', '🍎': 'apple', '🧺': 'basket', '🫙': 'jar', '🌶': 'pepper',
};
/** 같은 그림 글자가 카드에 따라 다른 것을 뜻할 때 */
const HERE = { 'journey-skip': { '🪨': 'skip' }, 'journey-errand': { '🌀': 'go' } };
/** 윷말의 편: 색이 뜻이라 색 점으로 둔다 */
export const SIDE = { '🔴': '#ff6b5c', '🔵': '#6aa0ff' };
const MARK = new RegExp(`(${[...Object.keys(OF), ...Object.keys(SIDE)].join('|')})\\uFE0F?`, 'u');
const CSS = `.line-ic{display:inline-block;flex:none;width:1.25em;height:1.25em;margin-right:.35em;vertical-align:-.25em;background:currentColor;-webkit-mask:var(--ic) center/contain no-repeat;mask:var(--ic) center/contain no-repeat}.line-ic.mid{margin-left:.35em}.line-ic.end{margin-right:0}.line-ic.side{width:.7em;height:.7em;border-radius:50%;vertical-align:-.02em;-webkit-mask:none;mask:none}`;

export function lineIcons(box, D = globalThis.document) {
  if (!D?.createTreeWalker || !box?.isConnected) return;
  if (!D.getElementById('line-ic-css')) D.head.append(Object.assign(D.createElement('style'), { id: 'line-ic-css', textContent: CSS }));
  const walk = D.createTreeWalker(box, 4), nodes = []; while (walk.nextNode()) nodes.push(walk.currentNode);
  for (let n of nodes) for (let m; (m = MARK.exec(n.data));) {
    const before = n.data.slice(0, m.index).trimEnd(), after = n.data.slice(m.index + m[0].length).trimStart();
    const ic = D.createElement('span'), name = HERE[box.id]?.[m[1]] || OF[m[1]];
    // a name can sit in its own tag beside the picture: keep the space there too
    const prev = n.previousSibling, left = before || (prev && !/^(BR|DIV|P)$/.test(prev.nodeName) && !prev.dataset?.e), right = after || n.nextSibling;
    ic.className = `line-ic${left ? ' mid' : ''}${right ? '' : ' end'}`; ic.dataset.e = m[0]; ic.setAttribute('aria-hidden', 'true');
    if (SIDE[m[1]]) { ic.classList.add('side'); ic.style.background = SIDE[m[1]]; } else ic.style.setProperty('--ic', tuckIcon(name));
    const rest = D.createTextNode(after); n.data = before; n.after(ic, rest); n = rest;
  }
}
