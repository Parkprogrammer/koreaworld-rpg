import { closest, hubType } from './catalog.js';

// Match platform codes, initials, local scripts and the displayed name.
// Keep results bounded even for a one-character search on a small screen.
export function findStops(pack, origin, query, names, match, filter) {
  const q = query.trim().replace(/\s+/g, '').toLowerCase();
  return closest(pack.stops, origin, stop => {
    if (filter && hubType(stop.name) !== filter) return false;
    return !q || match(stop.name, q) || match(String(stop.id), q) || match(names(stop.name), q);
  }, 14);
}

export function listPage(items, start, render, change, button) {
  const size = 12;
  const page = items.slice(start, start + size).map((item, i) => render(item, start + i)).join('');
  if (items.length <= size) return page;
  const prev = button('‹', () => change(start - size), 'k', !start);
  const next = button('›', () => change(start + size), 'k', start + size >= items.length);
  return page + '<div class="two">' + prev + next + '</div>' +
    '<center>' + (start + 1) + ' / ' + items.length + '</center>';
}
