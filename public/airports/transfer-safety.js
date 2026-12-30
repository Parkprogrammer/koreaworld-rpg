// Passenger transfer pass and cabin safety guidance.
// Pure data helpers: no DOM, network or persistent state. Callers can use these
// for regional airports, hubs and future ferry/rail interchanges alike.
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
const text=(ko,en,english)=>english?en:ko;

export const MIN_CONNECTION_MINUTES=Object.freeze({domestic:45,international:90});

export function connectionWindow({arrival,departure,international=false}={}){
  const a=Number(arrival), d=Number(departure);
  if(!Number.isFinite(a)||!Number.isFinite(d))return {minutes:null,valid:false};
  const minutes=Math.max(0,(d-a)/60);
  const minimum=international?MIN_CONNECTION_MINUTES.international:MIN_CONNECTION_MINUTES.domestic;
  return {minutes,minimum,valid:minutes>=minimum};
}

export function createTransferPass({flight, onward, now=0, international=false}={}){
  if(!flight||!onward)return null;
  const arrive=Number(flight.at), depart=Number(onward.at);
  const window=connectionWindow({arrival:arrive,departure:depart,international});
  if(!window.valid)return null;
  const issued=Number.isFinite(Number(now))?Number(now):0;
  return Object.freeze({
    kind:'air-transfer',
    from:flight.dest?.code||flight.dest?.id||'',
    arriveAt:arrive,
    onward: String(onward.number||''),
    to:onward.dest?.code||onward.dest?.id||'',
    gate:onward.gate??null,
    issuedAt:issued,
    minutes:Math.round(window.minutes),
    minimum:window.minimum,
    international:!!international,
    expiresAt:depart-60,
  });
}

export function transferPassStatus(pass,now=0){
  if(!pass||pass.kind!=='air-transfer')return 'missing';
  const t=Number(now);
  if(!Number.isFinite(t))return 'unknown';
  if(t>=Number(pass.expiresAt))return 'expired';
  if(Number(pass.minutes)<Number(pass.minimum))return 'invalid';
  return Number(pass.expiresAt)-t<=600?'urgent':'valid';
}

export function cabinSafetyBriefing(stage='boarding',english=false){
  const common=[
    text('안전벨트를 매고 좌석 등받이를 세워 주세요.','Fasten your seat belt and keep your seat upright.',english),
    text('비상구 위치와 바닥 유도등을 확인하세요.','Locate the exits and follow the floor path lights.',english),
  ];
  if(stage==='taxi'||stage==='roll'||stage==='climb')return [...common,text('전자기기를 비행기 모드로 전환하세요.','Switch electronic devices to airplane mode.',english)];
  if(stage==='approach'||stage==='land')return [...common,text('착륙 전 테이블을 접고 통로를 비워 주세요.','Stow your table and keep the aisle clear for landing.',english)];
  return common;
}

export function transferGuidance(pass,english=false,now=0){
  if(!pass)return null;
  const status=transferPassStatus(pass,now);
  const gate=pass.gate==null?'':text(` ${pass.gate}번 게이트`,` gate ${pass.gate}`,english);
  const help=text('시간이 부족하면 공항 안내 데스크에서 도움을 요청하세요.','If time is short, ask the airport information desk for help.',english);
  const steps=status==='expired'?[help]:[
    text('도착 후 환승 표지와 보안검색 안내를 따라가세요.','After arrival, follow the transfer signs and security instructions.',english),
    text(`다음 항공편 ${pass.onward}편(${pass.to})${gate}을 확인하세요.`,`Check onward flight ${pass.onward} to ${pass.to}${gate}.`,english),
    help,
  ];
  return {status,title:text('환승 안내','Transfer guidance',english),steps};
}

export function transferNotice(transfer,english=false,now=0){
  if(!transfer)return null;
  const p=transfer.kind==='air-transfer'?transfer:transfer.pass||transfer;
  const guidance=transferGuidance(p,english,now);
  return guidance?guidance.steps.join(' '):null;
}
