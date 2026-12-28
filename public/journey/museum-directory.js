import { element, button, select, openDirectory, navigation, tr } from './directory-controls.js';
import { provinces, nearestProvince, provinceLoader, englishSite } from './heritage-directory-core.js';
import { sources, themes, museumRows, findMuseums } from './museum-directory-core.js';

const size = 6;

function renderProvince(root,dialog,rows,options,en) {
  const form = element('form',root,null,'md-filters');
  form.onsubmit = event=>event.preventDefault();
  const query = element('input',form,null,'md-search');
  query.type = 'search';
  query.maxLength = 100;
  query.placeholder = en ? 'Name or district' : '이름 또는 시군';
  query.setAttribute('aria-label',query.placeholder);
  const areas = new Map(rows.map(({area})=>[area.name,en ? area.en : area.name]));
  const choices = [...areas].sort((a,b)=>a[1].localeCompare(b[1],en?'en':'ko'));
  const district = select(form,[['',tr('모든 시군')],...choices]);
  const available = rows.reduce((bits,row)=>bits|row.mask,0);
  const types = themes.flatMap((t,i)=>available & (1<<i) ? [[t[0],t[en?2:1]]] : []);
  const theme = select(form,[['',en?'All name themes':'모든 이름 주제'],...types]);
  button(form,tr('검색 초기화'),()=>{ form.reset(); filter(); });
  const paging = element('div',root,null,'md-bar');
  const prev = button(paging,tr('이전'),()=>{ page--; render(); });
  const output = element('output',paging);
  output.setAttribute('aria-live','polite');
  const next = button(paging,tr('다음'),()=>{ page++; render(); });
  const list = element('div',root);
  let page = 0, matches = rows;

  function render() {
    list.replaceChildren();
    const start = size*page, end = Math.min(start+size,matches.length);
    prev.disabled = !start;
    next.disabled = end===matches.length;
    output.textContent = end ? (start+1)+' - '+end+' / '+matches.length : '0';
    if (!end) element('p',list,en?'No matching places.':'조건에 맞는 장소가 없습니다.');
    for (let i=start;i<end;i++) {
      const row = matches[i];
      const item = element('article',list);
      const name = en ? row.en : row.name;
      element('strong',item,name);
      element('div',item,(en?row.area.en:row.area.name)+' / '+(row.distance/1000).toFixed(1)+' km');
      navigation(dialog,item,row,name,options);
    }
  }
  function filter() {
    matches = findMuseums(rows,{query:query.value,district:district.value,theme:theme.value});
    page = 0;
    render();
  }
  query.oninput = district.onchange = theme.onchange = filter;
  render();
}

export function openMuseumDirectory(options,cd) {
  const view = openDirectory('museum-directory','박물관과 미술관','등록 자료 불러오는 중');
  if (!view) return;
  const {dialog,status,controller} = view;
  const en = !!window.__i18n?.on;
  const bar = element('div',dialog,null,'md-bar');
  const province = select(bar,provinces.map(([key,label])=>[key,en?label:key]));
  province.setAttribute('aria-label',tr('모든 지역'));
  province.value = nearestProvince(options.cities,options.position,cd?.core?.cityAt);
  element('small',bar,tr('가까운 순'));
  element('small',dialog,en
    ? 'Themes use words in venue names. Public records from 2019 to 2026. Opening status unverified.'
    : '이름에 나온 단어로 주제를 나눕니다. 2019~2026년 공공자료로, 운영 여부는 확인되지 않았습니다.');
  const content = element('div',dialog);
  const load = provinceLoader(controller.signal,fetch,sources);
  function refresh() {
    const key = province.value;
    status.hidden = false;
    status.textContent = tr('등록 자료 불러오는 중');
    content.replaceChildren();
    return load(key,data=>{
      if (!dialog.open) return;
      const rows = museumRows(data,key,options.position,options.toXZ,s=>englishSite(s,window.__i18n));
      renderProvince(content,dialog,rows,options,en);
      status.hidden = true;
    },()=>{
      if (!dialog.open) return;
      status.textContent = tr('등록 자료를 불러오지 못했습니다.');
      content.replaceChildren();
      button(content,en?'Retry':'다시 시도',refresh);
    });
  }
  province.onchange = refresh;
  return refresh();
}
