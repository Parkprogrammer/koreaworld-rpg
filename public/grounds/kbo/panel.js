import { teams, hosts, positions, slot, sideOf, orderOf } from './teams.js';
import { pitchCode, location, side } from './rules.js';
import { clamp } from './diamond.js';

const words={
  ball:'볼',strike:'스트라이크',foul:'파울',miss:'헛스윙',walk:'볼넷',strikeout:'삼진',
  ground:'땅볼 아웃',fly:'뜬공 아웃',single:'안타',double:'2루타',triple:'3루타',homer:'홈런',
};
const types=['직구','슬라이더','커브'];
const color=n=>'#'+n.toString(16).padStart(6,'0');
const write=(el,value)=>{if(el.textContent!==String(value))el.textContent=value;};
// Several labels have unrelated avatar and navigation translations.
const baseballTerms={'볼':'Ball','종료':'Final','코스':'Target'};
const tr=s=>globalThis.__i18n?.on?(baseballTerms[s]??globalThis.__i18n.tr(s)):s;
const digits=(s,n)=>tr(s).replace('{n}',n);

export function panel(match,actions){
  const doc=document,root=doc.createElement('div'),events=new AbortController();
  root.id='kbo-view';
  const style=doc.createElement('link');
  style.rel='stylesheet';style.href=new URL('./park.css',import.meta.url).href;doc.head.append(style);
  function add(parent,tag,cls,text=''){
    const el=doc.createElement(tag);
    el.className=cls;el.textContent=text;parent.append(el);
    return el;
  }
  function btn(parent,cls,text,fn){
    const b=add(parent,'button',cls,tr(text));b.type='button';
    b.onclick=e=>{e.stopPropagation();fn();};return b;
  }
  const open=btn(root,'kb-open','야구 경기 보기',()=>actions.open());
  const screen=add(root,'section','kb-screen');
  const strip=add(screen,'header','kb-strip');
  const teamsBox=add(strip,'div','kb-clubs');
  const clubs=[0,1].map(()=>{
    const row=add(teamsBox,'div','kb-club');
    return [add(row,'b',''),add(row,'strong','')];
  });
  const progress=add(strip,'div','kb-inning'),inning=add(progress,'b','');
  const diamond=add(progress,'div','kb-diamond');
  const bags=[0,1,2].map(()=>add(diamond,'i',''));
  const count=add(strip,'div','kb-count');
  const lights=['B','S','O'].map((c,i)=>{
    const line=add(count,'div','',c);
    return Array.from({length:i?2:3},()=>add(line,'i',''));
  });
  const tags=add(screen,'div','kb-tags');
  const live=add(tags,'span','kb-live'), job=add(tags,'span','');
  const actionBar=add(screen,'nav','kb-nav');
  const roster=btn(actionBar,'kb-lineup','선수 참여',()=>{page=page?'':'lineup';rebuild();});
  const speed=btn(actionBar,'kb-rate','1×',()=>{actions.cycle();});
  btn(actionBar,'kb-exit','관람 종료',()=>actions.close());
  const ticker=add(screen,'div','kb-play');
  const who=add(ticker,'div','kb-who');
  const call=add(ticker,'strong','kb-call');
  const how=add(ticker,'div','kb-how');
  const timer=add(ticker,'div','kb-time'),fill=add(timer,'i','');
  const controls=add(screen,'div','kb-input');
  const box=add(controls,'div','kb-grid');
  const right=add(controls,'div','kb-right');
  const pitchTypes=add(right,'div','kb-types');
  const pitches=types.map((name,i)=>btn(pitchTypes,'',name,()=>{type=i;paint();}));
  const go=btn(right,'kb-go','투구',()=>{});
  const dialog=add(screen,'section','kb-dialog');
  let page='',current=1,type=0,zone=12,mode='',grid=[],size=5,notice='',until=0,listing='';
  let on=false,held=null,drawn=null;
  const note=s=>{notice=tr(s);until=performance.now()+1150;};
  function pick(n){
    if(!match.choose(n)){note('다른 사람이 맡고 있어요');return;}
    page='';rebuild();
  }
  const label=n=>!n?tr('관람'):orderOf(n)===0?tr('투수'):digits('{n}번 타자',orderOf(n));
  function rebuild(){
    dialog.hidden=!page;
    if(!page){dialog.replaceChildren();return;}
    dialog.replaceChildren();
    const s=match.s;
    const bar=add(dialog,'div','kb-line');
    add(bar,'strong','',tr('경기 참가 명단'));
    btn(bar,'','닫기',()=>{page='';rebuild();});
    const tabs=add(dialog,'div','kb-tabs');
    s.clubs.forEach((id,i)=>{
      const b=btn(tabs,'',tr(teams[id].name)+'  '+tr(i?'홈':'원정'),()=>{current=i;rebuild();});
      b.setAttribute('aria-pressed',String(i===current));
    });
    const team=teams[s.clubs[current]];
    const list=add(dialog,'div','kb-list');
    for(let j=0;j<=9;j++){
      const role=slot(current,j),busy=match.owners.has(role);
      const b=btn(list,'','',()=>pick(role));
      b.dataset.role=role;
      add(b,'b','',label(role));
      add(b,'span','',positions[j?team.order[j-1]:0]);
      if(busy)add(b,'small','',tr(role===match.role?'나':'참여 중'));
      b.disabled=busy&&match.role!==role;
      b.setAttribute('aria-pressed',String(role===match.role));
    }
    btn(dialog,'kb-watch','관람석에서 보기',()=>pick(0));
    add(dialog,'p','',tr('한 자리만 맡습니다. 내 차례에는 직접 던지거나 치고, 주루와 수비는 자동입니다. 빈자리는 AI가 맡습니다.'));
    const details=add(dialog,'details','');
    add(details,'summary','',tr('2026년 3월 28일 실제 선발 명단'));
    const names=globalThis.__i18n?.on?team.english:team.names;
    for(const [i,n] of names.entries())add(details,'div','kb-player',label(slot(current,i))+'   '+positions[i?team.order[i-1]:0]+'   '+n.replaceAll('_',' '));
    add(details,'p','',tr('개막전 기록입니다. 경기 속 선수는 가상 인물이며 대진과 결과는 모의 경기입니다.'));
    if(!match.online||match.leader&&(match.count===1||s.over)){
      const group=add(dialog,'div','kb-fixture');
      const select=(t,ids,id)=>{
        const wrap=add(group,'label','',tr(t));
        const el=add(wrap,'select','');
        for(const k of ids){const op=add(el,'option','',tr(teams[k].name));op.value=k;}
        el.value=id;return el;
      };
      const home=select('홈',hosts(match.park.id),s.clubs[1]),away=select('원정',teams.map((_,i)=>i),s.clubs[0]);
      const restart=btn(group,'kb-start','1회부터 새 경기',()=>{
        if(actions.restart(+away.value,+home.value)){page='';rebuild();}
      });
      home.onchange=away.onchange=()=>{restart.disabled=home.value===away.value;};
    }
    add(dialog,'p','',tr(match.online?'이 방에서 같은 구장에 들어온 사람들과 경기합니다.':'함께하기에서 같은 방에 접속한 뒤 같은 구장에 들어오면 함께 경기할 수 있어요.'));
  }
  function paint(){
    grid.forEach((el,i)=>el.setAttribute('aria-pressed',String(zone===i)));
    pitches.forEach((el,i)=>el.setAttribute('aria-pressed',String(type===i)));
  }
  function drawGrid(next){
    if(mode===next)return;
    mode=next;controls.hidden=!mode;
    if(!mode)return;
    const throwing=mode==='pitch';
    pitchTypes.hidden=!throwing;
    size=throwing?5:3;
    zone=(size*size-1)/2;
    box.style.setProperty('--size',size);
    box.replaceChildren();
    grid=Array.from({length:size*size},(_,i)=>{
      const x=i%size,y=Math.floor(i/size);
      const b=btn(box,throwing&&(x===0||x===4||y===0||y===4)?'kb-wide':'','',()=>{zone=i;paint();});
      b.setAttribute('aria-label',tr('코스')+' '+(y+1)+' / '+(x+1));
      return b;
    });
    write(go,tr(throwing?'투구':'스윙'));paint();
  }
  function hit(){
    if(page||!on||!mode)return;
    const now=actions.now();
    if(mode==='pitch'){
      if(!match.throw(pitchCode(type,4-zone%5,Math.floor(zone/5)),now))note('다음 공을 준비하세요');
    }else if(!match.swing(zone,now))note('투구가 시작되면 스윙하세요');
  }
  go.onpointerdown=e=>{e.preventDefault();hit();};
  go.onclick=e=>{if(!e.detail)hit();};
  const key=e=>{
    if(!on||e.metaKey||e.ctrlKey||e.altKey)return;
    if(e.code==='Escape'){if(page){page='';rebuild();}else actions.close();}
    else if(e.code==='KeyK'){roster.click();}
    else if(page&&e.target.closest?.('#kbo-view'))return;
    else if(!page&&e.code==='Space'&&!e.repeat)hit();
    else if(!page&&e.code==='KeyZ')actions.cycle();
    else if(!page&&mode){
      const dx=+['ArrowRight','KeyD'].includes(e.code)- +['ArrowLeft','KeyA'].includes(e.code);
      const dy=+['ArrowDown','KeyS'].includes(e.code)- +['ArrowUp','KeyW'].includes(e.code);
      zone=clamp(Math.floor(zone/size)+dy,0,size-1)*size+clamp(zone%size+dx,0,size-1);
      if(/^Digit[123]$/.test(e.code))type=Number(e.code[5])-1;
      paint();
    }
    e.preventDefault();e.stopImmediatePropagation();
  };
  window.addEventListener('keydown',key,{capture:true,signal:events.signal});
  // Drag the view while staying at the same seat, mound or batter's box.
  screen.onpointerdown=e=>{
    if(e.target.closest('button,select,.kb-dialog'))return;
    held=[e.clientX,e.clientY];screen.setPointerCapture(e.pointerId);
  };
  screen.onpointermove=e=>{
    if(!held)return;
    actions.pan(e.clientX-held[0],e.clientY-held[1]);held=[e.clientX,e.clientY];
  };
  screen.onpointercancel=screen.onlostpointercapture=screen.onpointerup=()=>{held=null;};
  screen.ondblclick=e=>{if(!e.target.closest('button'))actions.center();};
  for(const type of ['pointerdown','touchstart','touchmove','mousedown','click','wheel'])root.addEventListener(type,e=>e.stopPropagation());
  doc.body.append(root);root.hidden=true;
  screen.hidden=dialog.hidden=controls.hidden=true;
  return {
    get menu(){return !!page;},
    toggle(enabled){
      on=enabled;
      open.hidden=on;screen.hidden=!on;page='';rebuild();
      doc.body.classList.toggle('kb-playing',on);
    },
    show(value){if(root.hidden===value)root.hidden=!value;},
    step(){
      if(!on)return;
      const {s,time:t,preview:p,result,role}=match, shown=match.shown;
      const b=role===match.batter,arm=role===match.pitcher;
      const sent=!!match.command;
      const ready=!s.over&&!page&&!sent;
      drawGrid(ready&&arm&&!match.pitch?'pitch':ready&&b&&!match.bat?'bat':'');
      const event=result&&t>=result.call?result.kind:match.last;
      const playing=p&&t>=-p.pitch.flight;
      const speedText=playing?tr(types[p.pitch.type])+'  '+p.pitch.speed+' km/h':'';
      write(live,match.online?digits('함께하기 {n}명',match.count):tr('모의 경기'));
      write(job,(role?teams[s.clubs[sideOf(role)]].code+'  ':'')+label(role));
      write(roster,tr(role?'역할 변경':'선수 참여'));
      if(speed.hidden!==match.online)speed.hidden=match.online;
      write(speed,actions.speed()+'×');
      if(drawn!==shown){
        drawn=shown;
      write(inning,shown.over?tr('종료'):(side(shown)?'▼ ':'▲ ')+(1+(shown.half>>1)));
      clubs.forEach(([name,score],i)=>{
        const team=teams[shown.clubs[i]];
        write(name,team.code);name.style.borderColor=color(team.away);
        write(score,shown.score[i]);
      });
      for(let i=0;i<3;i++){
        bags[i].classList.toggle('lit',!!shown.on[i]);
        lights[i].forEach((a,j)=>a.classList.toggle('lit',j<[shown.balls,shown.strikes,shown.outs][i]));
      }
      }
      const team=teams[s.clubs[side(s)]],n=s.next[side(s)];
      write(who,shown.over?tr('경기 종료'):team.code+'   '+digits('{n}번 타자',n+1)+'   '+positions[team.order[n]]+(speedText?'   /   '+speedText:''));
      const diff=shown.score[0]-shown.score[1];
      const outcome=diff?teams[s.clubs[diff>0?0:1]].code+' '+tr('승리'):tr('무승부');
      const desc=event?tr(words[event]):tr('경기 시작');
      const field=p?.field;
      const currentCall=shown.over?outcome:result&&t>=result.call?
        (field?.wall?tr('펜스 반사')+'  /  ':'')+desc+(result.runs?'  +'+result.runs:''):
        playing?t<0?tr('투구 중'):field&&result?tr('인플레이'):tr('포구'):desc;
      write(call,performance.now()<until?notice:currentCall);
      const hint=mode==='pitch'?'코스와 구종을 고르고 투구':mode==='bat'?'공이 흰 선에 닿을 때 스윙':role?'내 차례 외에는 자동 진행':'화면을 끌어 둘러보세요';
      const keys=doc.body.classList.contains('mb-touch')?'':mode==='pitch'?'   WASD / 1 2 3 / Space':mode==='bat'?'   WASD / Space':'   K / Esc';
      write(how,shown.over?tr('선수 참여 메뉴에서 새 경기를 시작하세요'):tr(hint)+keys);
      if(timer.hidden===!!mode)timer.hidden=!mode;
      if(mode){
        const f=mode==='pitch'?clamp((-t-(match.online?2.1:.95))/4):clamp(1+(t+.052)/1.2)*.88;
        fill.style.transform='scaleX('+f+')';
        timer.classList.toggle('kb-aim',mode==='bat');
        if(mode==='bat'&&match.pitch&&t>-.39){
          const {x,y}=location(match.pitch);
          grid.forEach((el,i)=>el.classList.toggle('kb-pitch',i===(y-1)*3+x-1&&x>0&&x<4&&y>0&&y<4));
        }else for(const el of grid)el.classList.remove('kb-pitch');
      }
      const members=[...s.clubs,match.count,+match.leader,+match.online,+s.over,...match.owners.keys()].join();
      if(members!==listing){listing=members;if(page)rebuild();}
    },
    dispose(){events.abort();doc.body.classList.remove('kb-playing');root.remove();style.remove();},
  };
}
