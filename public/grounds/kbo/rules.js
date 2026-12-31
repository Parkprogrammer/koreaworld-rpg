import { BAGS, MOUND, clamp, lerp, stride, trace } from './diamond.js';
import { hitter } from './teams.js';

export const initial=(away,home)=>({
  clubs:[away,home],half:0,outs:0,balls:0,strikes:0,
  score:[0,0],next:[0,0],on:[0,0,0],over:false,
});
export const side=s=>s.half%2;
export const speeds=[148,132,119];
export const pitchCode=(type,x,y)=>1+type*25+y*5+x;
export const swingCode=(cell,beat)=>2+cell*5+beat;
export function location(code) {
  const n=code-1, type=Math.floor(n/25), x=n%5, y=Math.floor(n/5)%5;
  return {x,y,type,speed:speeds[type],v:(x-2)*.176,h:.748+(2-y)*.198,
    inside:x>0&&x<4&&y>0&&y<4, flight:16.9*3.6/speeds[type]};
}
export function source(seed) {
  let x=seed|0;
  return ()=>{ x=(Math.imul(1664525,x)+1013904223)|0; return (x>>>0)/4294967296; };
}
export function autoPitch(seed){
  const rnd=source(seed^0x5ad473ef),pick=()=>Math.floor(rnd()*3)+1;
  const x=pick(),y=pick(),edge=2*Math.round(rnd())*2;
  const n=rnd();
  return pitchCode(Math.floor(rnd()*3),n<.218?edge:x,n>.782?edge:y);
}
export function autoBat(s,code,seed){
  const r=source(seed^0xbafcab73),p=location(code);
  if(r()>(p.inside?(s.strikes===2?.89:.68):.26))return 1;
  const cell=clamp(p.y-1,0,2)*3+clamp(p.x-1,0,2), a=r(), b=r();
  return swingCode(a<.43?cell:Math.floor(r()*9),b<.18?2:b<.51?1:b<.82?3:b<.91?0:4);
}

// The state presented to a new pitch never has three outs or an expired count.
export function settle(state,kind) {
  const s={...state,next:state.next.slice(),on:state.on.slice(),score:state.score.slice()};
  const team=side(s),current=hitter(s),moves=[0,0,0,0];
  if(s.over)return {s,kind:'end',moves,runs:0};
  let runs=0;
  if(kind==='ball'&&++s.balls===4)kind='walk';
  if((kind==='strike'||kind==='miss')&&++s.strikes===3)kind='strikeout';
  if(kind==='foul'&&s.strikes<2)s.strikes++;
  if(['strike','miss','foul','ball'].includes(kind))return {s,kind,moves,runs};
  if(['fly','ground','strikeout'].includes(kind)){
    s.outs++;
    if(kind==='ground')moves[0]=1;
  } else if(kind==='walk'){
    let runner=current;
    for(let i=0;i<4 && runner;i++){
      moves[i]=1;
      if(i===3)runs++;
      else [runner,s.on[i]]=[s.on[i],runner];
    }
  } else {
    const steps={single:1,double:2,triple:3,homer:4}[kind];
    if(!steps)throw Error('Unknown play '+kind);
    s.on=[0,0,0];
    [current,...state.on].forEach((id,i)=>{
      if(!id)return;
      moves[i]=Math.min(4-i,steps);
      if(i+steps>=4)runs++;
      else s.on[i+steps-1]=id;
    });
  }
  // On a walk-off the game ends at the winning run except for a home run.
  if(team && s.half>=17 && kind!=='homer')runs=Math.min(runs,Math.max(0,1+s.score[0]-s.score[1]));
  s.score[team]+=runs;
  s.next[team]=(s.next[team]+1)%9;
  s.balls=s.strikes=0;
  if(team && s.half>=17 && s.score[1]>s.score[0])s.over=true;
  if(s.outs===3){
    s.on.fill(0);
    if((!team&&s.half>=16&&s.score[1]>s.score[0]) ||
       (team&&s.half>=17&&(s.score[0]!==s.score[1]||s.half===21))) s.over=true;
    else {s.half++;s.outs=0;}
  }
  return {s,kind,moves,runs};
}

export function play(state,park,code,bat,seed) {
  const pitch=location(code), rnd=source(seed^0x7b4a317c);
  let kind=pitch.inside?'strike':'ball', field=null;
  const swing=bat>=2, timing=bat===47?-4:swing?(bat-2)%5-2:0;
  if(bat===47)kind='miss';
  else if(swing) {
    const cell=Math.floor((bat-2)/5),dx=pitch.x-1-cell%3, dy=pitch.y-1-Math.floor(cell/3);
    const gap=Math.hypot(dx,dy);
    const skill=1-gap*.233-Math.abs(timing)*.18;
    if(skill<.45)kind='miss';
    else {
      const az=timing*.49+dx*.31+(rnd()-.5)*1.18;
      const lift=(-8+rnd()*44-dy*14)*Math.PI/180;
      const speed=(36+rnd()*17)*skill;
      const flat=speed*Math.cos(lift);
      field=trace(park,[flat*Math.cos(az),flat*Math.sin(az),speed*Math.sin(lift)],pitch.h);
      kind=field.kind;
    }
  }
  const result=settle(state,kind);
  const running=kind==='homer'?5:stride, runTime=Math.max(...result.moves)*running;
  const call=field?.arrival ? (kind==='fly'?field.pickup:kind==='ground'?field.arrival:Math.max(field.pickup,runTime)) : kind==='homer'?field.pickup:.27;
  const duration=Math.max(1.65,runTime+.5,(field?.arrival||0)+.8,call+.9);
  function ball(t){
    const f=clamp(1+t/pitch.flight);
    if(t<0){
      const bend=4*f*(1-f);
      return [16.9*(1-f),.36*(1-f)+pitch.v*f+(pitch.type===1?.32:0)*bend,
        2.11*(1-f)+pitch.h*f+[.13,.23,.56][pitch.type]*bend];
    }
    if(field)return field.ball(t);
    if(t<.06)return lerp([0,pitch.v,pitch.h],[-1.38,pitch.v,pitch.h],t/.06);
    const back=clamp((t-.46)/1.05);
    return [-1.38+(MOUND+1.38)*back,pitch.v*(1-back),pitch.h+(1.61-pitch.h)*back+4.2*back*(1-back)];
  }
  return {...result,ball,field,pitch,swing,timing,call,duration,running};
}

export function runner(p,i,t) {
  const count=p?.moves[i]||0;
  const step=count?clamp(t/p.running,0,count):0;
  const at=i+step;
  if(at>=4||(!i && p?.kind==='ground'&&step>=1))return null;
  const base=Math.floor(at), next=BAGS[(base+1)%4];
  const from=base?BAGS[base]:[-.22,-.87];
  return lerp(from,next,at-base);
}
