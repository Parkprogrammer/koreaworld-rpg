import { action, el, group } from './elements.js';
import { stamp, truck } from './art.js';
import { households } from './households.js';
import { available, chapters, extras, stats } from './campaign.js';
import { names, instructions } from './chapters.js';

function progress(done, total) {
  const node = el('progress','md-progress');
  node.max = total;
  node.value = done;
  node.setAttribute('aria-label',done+' / '+total);
  return node;
}

export function dispatch(ui) {
  const {t,book,open,options} = ui;
  const rows = book.all();
  const finished = rows.filter(s=>s.complete).length;
  const banner = group('md-banner',
    group('md-side',
      el('span','md-kicker',t(['서울 이사 협동조합', 'Seoul moving co-op'])),
      el('h2','',t(['어느 집부터 갈까요?', 'Who needs a hand?'])),
      el('span','md-small',t(['이사 완료', 'Moves completed']) + ' ' + finished + ' / ' + households.length),
      progress(finished,households.length)),truck());
  const district = String(options.current?.());
  const cards = el('div','md-houses');
  for (const [level,house] of households.entries()) {
    const row = rows[level];
    const card = action('house'+level,'',()=>open(level),'md-house');
    const local = house.district === district;
    const info = group('md-side',
      el('span','md-kicker',t(house.area) + (local ? ' / ' + t(['여기', 'Here']) : '')),
      el('strong','',t(house.name)),
      el('span','md-small',row.complete ? t(['안부 묻기', 'Check in']) :
        (row.played+1)+' / '+chapters.length+'  '+t(names[chapters[row.played]])));
    card.append(stamp(house),info,el('span','md-arrow','›'));
    cards.append(card);
  }
  return [banner,group('md-row',
    action('post',t(['이웃 우편함', 'Neighbour mail']),()=>ui.office('all')),
    action('records',t(['나의 이사 기록', 'My moving record']),ui.records),
    el('span','md-small',t(['기기에 자동 저장', 'Autosaves on this device']))),
    cards,
    el('p','md-small',t(['가상의 이웃입니다. 이사 기록은 이 수첩에만 남습니다.',
      'Fictional neighbours. Moves are recorded only in this book.']))];
}

function stageCard(ui,level,key,index,locked,row) {
  const {t,play} = ui;
  const result = row.results[key];
  const draft = row.drafts[key];
  const card = action(key,'',()=>play(level,key),'md-stage',locked);
  const label = locked ? t(['잠김', 'Locked']) : draft ? t(['이어하기', 'Resume']) :
    result ? t(['다시 하기', 'Replay']) : t(['시작', 'Start']);
  card.append(el('span','md-order',result ? '✓' : String(index+1).padStart(2,'0')),
    group('md-side',el('strong','',t(names[key])),el('span','md-small',t(instructions[key]))),
    group('md-side',el('strong','md-cta',label),
      result && el('span','md-small',result.score + ' / 100')));
  return card;
}

export function dossier(ui,level) {
  const {t,book} = ui;
  const house = households[level];
  const row = book.progress(level);
  const current = available(row);
  const moved = current === chapters.length;
  const nodes = [
    group('md-profile',stamp(house),
      group('md-side',el('span','md-kicker',t(house.area)),el('h2','',t(house.name)))),
    el('strong','md-number',t(house.old)+' → '+t(house.next)),
    el('p','md-copy',t(moved ? house.arrival : current >= 3 ? house.wish : house.call)),
    progress(current,chapters.length)
  ];
  if (moved) {
    nodes.push(action('visit',t(['새집 소식과 동네 일감', 'New address and local jobs']),
      ()=>ui.visit(level),'md-primary'));
  }
  nodes.push(group('md-stages',...chapters.map((key,i)=>stageCard(ui,level,key,i,i>current,row))));
  if (row.results.repair) {
    nodes.push(group('md-letter',el('strong','',t(house.box)),el('p','md-copy',t(house.memory))));
  }
  return nodes;
}

export function address(ui,level) {
  const {t,options,book} = ui;
  const house = households[level];
  const here = house.district === String(options.current?.());
  if (here) book.visit(level,house.district);
  const row = book.progress(level);
  const district = options.districts?.find(d=>String(d.code) === house.district);
  const nodes = [
    group('md-profile',stamp(house),
      group('md-side',el('span','md-kicker',t(house.area)),el('h2','',t(house.next)))),
    el('p','md-copy',t(house.arrival))
  ];
  if (row.visited) {
    nodes.push(group('md-letter',el('strong','',t(['이웃이 남긴 쪽지', 'A note from your neighbour'])),
      el('p','md-copy',t(house.return))));
  } else {
    nodes.push(el('p','md-copy',t([
      '지도에 구의 대표 지점을 표시할 수 있습니다. 그 구에서 이 페이지를 다시 열면 이웃의 쪽지가 도착해요.',
      'Mark a district landmark. Reopen this page in the district to get a note.'])));
  }
  if (!here && district && options.mark && [district.tx,district.tz].every(Number.isFinite)) {
    nodes.push(action('pin',t(['동네 지도에 표시', 'Mark district landmark']),()=>{
      ui.close();
      options.mark(district.tx,district.tz,t(house.area));
    }));
  }
  nodes.push(action('letter',t(['이웃의 배달 부탁', 'Neighbour delivery request']),
    ()=>ui.parcel(house.id,'all')));
  nodes.push(el('h3','',t(['이사 후 동네 일감', 'Local jobs after the move'])),
    group('md-stages',...extras.map((key,i)=>stageCard(ui,level,key,i,false,row))));
  return nodes;
}

export function records(ui) {
  const {t,book} = ui;
  const rows = book.all();
  const total = field => rows.reduce((sum,row)=>sum+Number(row[field]),0);
  const jobs = households.map((_,i)=>extras.filter(key=>book.progress(i).results[key]).length);
  const badges = [
    [t(['이사를 마친 집', 'Households moved']),total('complete'),households.length],
    [t(['완료한 단계', 'Stages finished']),total('played'),households.length*chapters.length],
    [t(['만점 단계', 'Perfect stages']),total('perfect'),households.length*chapters.length],
    [t(['받은 쪽지', 'Notes received']),total('visited'),households.length],
    [t(['동네 일감', 'Local jobs']),jobs.reduce((a,b)=>a+b,0),households.length*extras.length]
  ];
  const cards = el('div','md-houses');
  for (const [level,house] of households.entries()) {
    const row = rows[level];
    const card = action('record'+level,'',()=>ui.open(level),'md-house');
    card.append(stamp(house),group('md-side',
      el('strong','',t(house.area) + ' / ' + row.total + ' / 600'),
      el('span','md-small',t(['동네 일감', 'Local jobs']) + ' ' + jobs[level] + ' / ' + extras.length),
      progress(row.total,600)));
    cards.append(card);
  }
  return [
    el('h2','',t(['나의 이사 기록', 'My moving record'])),
    el('p','md-copy',t(['단계별 최고점이 남습니다. 동네 일감은 별도 기록입니다.',
      'Each stage keeps your best score. Local jobs count separately.'])),
    group('md-row',
      action('goals',t(['협동조합 목표', 'Co-op goals']),()=>ui.club(),'md-primary'),
      action('scores',t(['종목별 기록', 'By activity']),()=>ui.club('scores')),
      action('ongoing',t(['진행 중인 판', 'In progress']),()=>ui.club('ongoing'))),
    group('md-row',...badges.map(([label,n,max])=>group('md-medal',
      el('span','md-small',label),el('strong','md-number',n+' / '+max)))),
    cards
  ];
}

export function receipt(ui,level,key,result) {
  const {book,t} = ui;
  const row = book.progress(level);
  const house = households[level];
  const current = stats(row);
  const next = chapters[chapters.indexOf(key)+1];
  const local = extras.includes(key);
  const actions = group('md-row');
  if (local || key === 'meal') {
    actions.append(action('visit',t(['새집 소식과 동네 일감', 'New address and local jobs']),
      ()=>ui.visit(level),'md-primary'));
  } else {
    actions.append(action('next',t(names[next])+' →',()=>ui.play(level,next),'md-primary'));
  }
  actions.append(action('again',t(['다시 도전', 'Try again']),()=>ui.play(level,key)),
    action('overview',t(['이사 목록', 'All moves']),ui.list));
  return [
    group('md-profile',stamp(house),
      group('md-side',el('span','md-kicker',t(house.name)),el('h2','',t(names[key])+' ✓'))),
    el('strong','md-number',t(['이번 점수', 'This score'])+' '+result.score+' / 100'),
    el('span','md-small',t(['최고 점수', 'Best score'])+' '+row.results[key].score+
      ' / '+t(['조작 수', 'Moves'])+' '+result.moves),
    progress(current.played,chapters.length),
    el('p','md-copy',t(key==='meal' ? house.arrival : key==='repair' ? house.memory :
      local ? house.return : house.wish)),
    actions
  ];
}
