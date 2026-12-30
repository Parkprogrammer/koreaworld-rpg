// Real signs, copied from road view one by one: names, order along the wall, colours, lettering, small plates and which ones are lit. A list per lane (gyeongdong-signs.js), read by kit/row.js.
//   Kinds: 'wood' thick single letters on a band of dark planks, with a low brown case behind them that also carries the small print | 'strip' a printed board with a coloured foot
//   | 'cloth' a printed banner. octagon(): the green lit box over the lane. Each gives a board for signs.js; u runs to the right seen from the lane.
//   Telephone numbers are left out on purpose: that line is drawn as print nobody can read.
const dot = s => s.replaceAll('|', '\u00b7');
const wide = (s, h, gap = 0) => [...s].reduce((a, c) => a + (c === ' ' ? .3 : /[0-9.,|]/.test(c) ? .55 : .93), 0) * h + gap * h * Math.max(0, s.length - 1);
const DAY = 2.62; // over 2.5: lit by day too, as things are under a roof with lamps; the rest is how bright
const CASE = '#4a2c20', PALE = '#d5d1c9', DIM = '#b5aea6';
/** Small plate: up to two lines, '#' a number that is not written out */
const plate = (lines, u, side, h, d) => { const hs = lines.length > 1 ? h * .3 : h * .4, w = Math.max(...lines.map(l => (l[0] === '#' ? (l.length > 1 ? +l.slice(1) : 8) * hs * .56 : wide(l, hs)))) + .06, m = u + side * w / 2;
  return { w, parts: lines.map((l, i) => { const v = lines.length > 1 ? (i ? -1 : 1) * h * .21 : 0; return l[0] === '#' ? ['fine', m, v, w - .06, hs * .8, d, DIM, l.length > 1 ? +l.slice(1) : 8, CASE, DAY] : ['print', dot(l), m, v, w - .02, hs, d, PALE, 9, 0, DAY]; }) }; };
/** s: { name, l, r: lines left and right of the name, h: height of the letters, w: width of the name, lit, face, gap, u: middle of the name, red: [text] a small red plate before it, dot } */
export function wood(s, W) {
  const h = s.h || .52, gap = s.gap ?? .06, nw = s.w || Math.min(W * .74, wide(s.name, h, gap) * .98), on = s.lit !== false, L = s.l && plate(s.l, 0, 1, .27, .115), R = s.r && plate(s.r, 0, 1, .27, .115);
  const all = nw + (L ? L.w + .05 : 0) + (R ? R.w + .05 : 0), a = Math.max(-W / 2 + .06, Math.min(W / 2 - .06 - all, (s.u || 0) - all / 2)), u = a + (L ? L.w + .05 : 0) + nw / 2, out = [['box', a + all / 2, 0, all + .06, .28, .11, CASE, DAY, '#2c1912']];
  if (L) out.push(...plate(s.l, a, 1, .27, .115).parts); if (R) out.push(...plate(s.r, u + nw / 2 + .05, 1, .27, .115).parts);
  if (s.red) { const w = wide(s.red, .17) + .14; out.push(['box', a - w / 2 - .02, 0, w, .26, .12, '#8f1f26', DAY, '#4d1014'], ['print', s.red, a - w / 2 - .02, 0, w * .84, .17, .126, '#7fd3a0', 6, 0, 2.8]); }
  out.push(['raise', s.name, u, s.v || 0, nw, h, .115, .235, on ? '#eaf4ff' : '#9ca0a8', on ? '#aeb8c2' : '#80848a', on ? 3.4 : 2.56, s.face || 9, gap]);
  if (s.under) { out.push(['box', W / 2 - .75, -.38, 1.15, .17, .05, '#7d1d33', DAY], ['fine', W / 2 - .75, -.38, 1, .09, .055, '#e6dcdc', 11, '#7d1d33', DAY]); }
  return { w: W, h: .6, age: 4, parts: out };
}
/** s: { name, bg, ink, foot: colour of the strip, trade: words on it, no: with small print, gap, face, h, seal, side: words left of the name } */
export function strip(s, W, H) {
  const bg = s.bg || '#e8eaec', foot = s.foot, fh = foot ? H * .24 : 0, room = H - fh, v = fh / 2, h = s.h || room * .72, gap = s.gap ?? .62, out = [['box', 0, 0, W - .015, H, .09, bg, DAY, '#8b8f8e']], left = s.side ? W * .3 : 0;
  if (foot) { out.push(['band', 0, -H / 2 + fh / 2, W - .02, fh, .093, foot, DAY]);
    if (s.trade) { const w = Math.min(W * .4, wide(s.trade, fh * .5, .1)), u = -W / 2 + (s.tu ?? .16) * W + w / 2; if (s.mark !== false) out.push(['band', u - w / 2 - .13, -H / 2 + fh / 2, .11, .11, .096, '#e8a33a', .4], ['band', u - w / 2 - .11, -H / 2 + fh / 2 + .02, .06, .05, .098, '#3a8f5a', .4]); out.push(['print', dot(s.trade), u, -H / 2 + fh / 2, w * 1.05, fh * .56, .097, '#f2efe6', 9, .1, 2.7]); }
    if (s.no !== false) out.push(['fine', W * .22, -H / 2 + fh / 2, fh * 4, fh * .5, .097, '#f2efe6', 8, foot, 2.7]); }
  if (s.side) s.side.forEach((t, i) => out.push(['print', t, -W / 2 + left / 2 + .06, v + room * (.16 - i * .3), left * .86, room * .2, .097, '#c22a4a', 9, 0, DAY]));
  if (s.seal) out.push(['band', -W / 2 + W * .52, v, .3, .3, .096, '#c9584a', DAY], ['band', -W / 2 + W * .52, v, .26, .26, .097, bg, DAY], ['print', s.seal, -W / 2 + W * .52, v, .24, .12, .099, '#c9584a', 9, 0, DAY]);
  const nw = Math.min((W - left) * .88, wide(s.name, h, gap)); for (const o of s.face ? [0] : [-.011, 0, .011]) out.push(['print', dot(s.name), (s.u || 0) + left / 2 + o, v, nw, h, .097 + o / 6, s.ink || '#26241f', s.face || 11, gap, .32]); // the thick strokes of an old typeface
  // the joint of two sheets and what years of weather leave under the upper edge
  out.push(['band', 0, H / 2 - .012, W - .02, .024, .094, '#8f8c82', .2]); return { w: W, h: H, parts: out };
}
/** The green eight-cornered lit box over the lane, read from both ways: name, what it sells, small print */
export const octagon = (name, trade) => ({ kind: 'octagon', age: 6, w: .84, h: .84, bg: '#17a48f', parts: [['disc', 0, .27, .075, .087, '#f0f6ee', 3], ['print', name, 0, .1, .66, .19, .088, '#ffffff', 9, 0, 3], ['print', trade, 0, -.08, .6, .1, .088, '#f3ec4e', 9, .05, 3], ['fine', 0, -.2, .46, .07, .088, '#f3ec4e', 8, '#17a48f', 3], ['fine', 0, -.3, .26, .05, .088, '#e8f4ee', 4, '#17a48f', 3]] });
/** A printed banner on cords. lines: [[text, v, h, ink, face]...] in shares of the height */
export const cloth = (W, H, bg, lines, foot) => ({ w: W, h: H, parts: [['box', 0, 0, W, H, .02, bg, 2.75], ...(foot ? [['band', 0, -H * .4, W, H * .2, .023, foot, .35]] : []), ...lines.map(([t, u, v, w, h, ink, f = 9, gap = 0]) => ['print', t, u * W, v * H, w * W, h * H, .026, ink, f, gap, DAY])] });
