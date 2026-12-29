import { libraryRows } from './library-bus-directory.js';
import { districts } from './library-bus-index.js';
import { renderArea } from './connection-directory.js';
import { button, element, openDirectory, tr } from './directory-controls.js';
import { englishSite, provinceLoader } from './heritage-directory-core.js';

// Verify the destination again after fetching. Never show all the city's
// buses if pins and routes came from different deployments.
export function libraryConnections(pack, area, row, position, display) {
  const data = libraryRows(pack,area,position,display);
  const pairs = data.pairs.filter(({site})=>
    site.x===row.x && site.z===row.z && site.name===row.name);
  if (!pairs.length) throw Error('Library no longer served');
  const served = new Set(pairs.map(pair=>pair.terminal));
  return {library:true,pairs,terms:data.terms.filter(term=>served.has(term))};
}

export function showLibraryBus(parent,options,row,id,en,lastTrip = {}) {
  if (!parent.open) return;
  const area = districts.find(entry=>entry[1]===id)?.[0];
  if (!area) throw Error('Unknown library bus district');
  const view = openDirectory('reading-bus','공공도서관 가는 버스','버스 노선 불러오는 중');
  if (!view) return;
  const { dialog, controller, status } = view;
  const signal = controller.signal;
  parent.addEventListener('close',()=>dialog.close(),{signal});
  const forward = action => action && ((...args)=>{
    if (!parent.open) return;
    parent.close();
    action(...args);
  });
  const nav = {mark:forward(options.mark),travel:forward(options.travel)};
  element('strong',dialog,en ? row.en : row.name);
  element('small',dialog,tr('정류장까지는 직선거리입니다. 실제 운행과 도서관 개방 여부를 확인하세요.'));
  const panel = element('div',dialog);
  element('small',dialog,'data.go.kr (15013109) / TAGO / © OpenStreetMap contributors (ODbL)');
  const load = provinceLoader(signal,fetch,districts);
  signal.addEventListener('abort',()=>{
    for (const input of panel.querySelectorAll('select,input')) input.onchange = input.oninput = null;
    panel.replaceChildren();
  },{once:true});
  // Reopening the same library should not fetch and decode the district again.
  // Keep only the selected library's pairs while its result list stays active.
  if (lastTrip.row === row && lastTrip.data) {
    renderArea(panel,dialog,nav,lastTrip.data,false);
    status.hidden = true;
    return;
  }
  lastTrip.data = lastTrip.row = null;
  function refresh() {
    if (!dialog.open) return;
    status.textContent = tr('버스 노선 불러오는 중');
    load(area,pack=>{
      if (!dialog.open || !parent.open) return;
      if (pack?.v!==2) window.dispatchEvent(new Event('koop:skew'));
      const data = libraryConnections(pack,area,row,options.position,
        text=>en ? englishSite(text,window.__i18n) : text);
      renderArea(panel,dialog,nav,data,false);
      lastTrip.data = data;
      lastTrip.row = row;
      status.hidden = true;
    },()=>{
      if (!dialog.open) return;
      panel.replaceChildren();
      status.textContent = tr('버스 노선을 불러오지 못했습니다.');
      button(status,tr('다시 시도'),refresh);
    });
  }
  refresh();
}
