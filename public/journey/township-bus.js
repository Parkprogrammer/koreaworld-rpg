import { tableWeekday } from '../lib/kr-holidays.js';
import { connections, filterConnections, hubTypes, serviceDay } from './connection-core.js';
import { element, button, select, checkbox, tr } from './directory-controls.js';
import { provinceLoader } from './heritage-directory-core.js';
import { townshipHubs } from './township-index.js';

export const signKinds = {
  board:'읍면 안내판', market:'지역 농산물 판매점 간판', mill:'방앗간 간판', grocer:'식료품점 간판',
};

export function readTownship(data,area,hub,position,display) {
  if (data?.township!==1 || data.airports || data.tour || data.terms?.length!==1 ||
      !Array.isArray(data.terms[0]) || data.terms[0].length!==hub.length ||
      !hub.every((value,i)=>value===data.terms[0][i]) ||
      !Array.isArray(data.lines) || data.lines.some(line=>line[2]&1)) {
    throw Error('Unexpected township connections');
  }
  return connections(data,area,position,display,signKinds);
}

function showTrips(parent,data,context) {
  const {dialog,options,routeCard} = context;
  const form = element('form',parent,null,'md-filters');
  form.onsubmit = e=>e.preventDefault();
  const query = element('input',form,null,'md-search');
  query.type = 'search';
  query.placeholder = tr('읍면 이름, 간판, 정류장 또는 노선 번호');
  query.setAttribute('aria-label',query.placeholder);
  const available = new Set(data.pairs.map(p=>p.site.type));
  const category = select(form,[['',tr('모든 목적지')],...[...available].map(k=>[k,tr(signKinds[k])])]);
  const direction = select(form,[[0,tr('환승 지점에서 출발')],[1,tr('환승 지점으로 복귀')]]);
  category.style.gridColumn = direction.style.gridColumn = '1 / -1';
  const day = select(form,[[1,tr('평일')],[2,tr('토요일')],[4,tr('일요일과 공휴일')]]);
  const today = ()=>String(serviceDay(window.__game?.weekday ?? tableWeekday()));
  day.value = today();
  const both = checkbox(form,tr('왕복 노선만'));
  const timed = checkbox(form,tr('운행 횟수와 시각이 확인된 노선만'));
  button(form,tr('검색 초기화'),()=>{ form.reset(); day.value=today(); refresh(); });
  const nav = element('div',parent,null,'md-bar');
  const prev = button(nav,tr('이전'),()=>{ page--; draw(); });
  const count = element('output',nav);
  count.setAttribute('aria-live','polite');
  const next = button(nav,tr('다음'),()=>{ page++; draw(); });
  const list = element('div',parent);
  let page, matches, filters;
  function refresh() {
    filters = {query:query.value,category:category.value,day:Number(day.value),
      back:Number(direction.value),both:both.checked,timed:timed.checked,exact:true};
    matches = filterConnections(data.pairs,filters);
    page = 0;
    draw();
  }
  function draw() {
    list.replaceChildren();
    const start = page*4;
    prev.disabled = page===0;
    next.disabled = start+4>=matches.length;
    count.textContent = matches.length ? (start+1)+' - '+Math.min(start+4,matches.length)+' / '+matches.length : '0';
    if (!matches.length) element('p',list,tr('조건에 맞는 버스가 없습니다.'));
    for (const row of matches.slice(start,start+4)) {
      routeCard(element('article',list),dialog,options,row,filters,signKinds);
    }
  }
  query.oninput = refresh;
  for (const control of [category,direction,day,both,timed]) control.onchange = refresh;
  refresh();
}

export function showTownship(context) {
  const {root,area,status,signal,credit,display,options} = context;
  credit.textContent = 'SEMAS 2026-09 / SGIS / ESA WorldCover (CC BY 4.0) / TAGO / © OpenStreetMap contributors (ODbL)';
  const hubs = townshipHubs(area);
  if (!hubs.length) {
    status.textContent = tr('이 지역에는 확인된 읍면 연계 버스가 없습니다.');
    return;
  }
  const distance = ([t])=>Math.hypot(options.position.x-t[1],options.position.z-t[2]);
  hubs.sort((a,b)=>distance(a)-distance(b));
  status.textContent = tr('출발할 역이나 터미널을 선택하세요.');
  const prompt = tr('읍면 버스 환승 지점');
  const choice = select(element('div',root,null,'md-filters'),[['',prompt],...hubs.map(([t],i)=>
    [i,display(t[0])+' / '+display(t[3])+' / '+tr(hubTypes[t[4]?'station':'terminal'])])]);
  choice.style.gridColumn = '1 / -1';
  choice.options[0].disabled = true;
  choice.dataset.townshipHub = '';
  element('small',root,tr('안내판은 게임 속 위치이며 간판은 상가 자료를 바탕으로 한 추정 위치입니다. 영업 여부와 실제 보행 경로는 확인되지 않았습니다.'));
  const list = element('div',root);
  const load = provinceLoader(signal,fetch,hubs.map(([,url],i)=>[String(i),null,url]));
  choice.onchange = ()=>{
    const id = choice.value;
    list.replaceChildren();
    status.hidden = false;
    status.textContent = tr('버스 노선 불러오는 중');
    return load(id,data=>{
      const rows = readTownship(data,area,hubs[id][0],options.position,display);
      showTrips(list,rows,context);
      status.hidden = true;
    },()=>{
      list.replaceChildren();
      status.textContent = tr('버스 노선을 불러오지 못했습니다.');
      button(list,tr('다시 시도'),choice.onchange);
    });
  };
}
