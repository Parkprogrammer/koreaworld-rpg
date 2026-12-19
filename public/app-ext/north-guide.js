// Only the optional guide imports this list. It works with the small map
// directory, even before a crossing, and uses the usual preview and consent.
const sections=[
  ['가까운 순'],
  ['성곽과 옛 건축', /대동문$|남대문|현무문|보통문|칠성문|성 [동서남북]문|성곽|월파루|평양성 글자 새긴 성돌|종각|련광정|을밀대|부벽루|최승대|성균관|선죽교|서원|본궁|선화당|만월대|첨성대|민속려관|부용당|숭령전|백상루|안학궁|통군정|눌리문|인풍루|망미정|경암루|민속거리|구층탑|석당|옛 살림집|구천각|정방루|만노문|만경대고향집|청류정|애련당|전금문|괘궁정|륙승정|시중대|귀틀집|북소문터|향교|동헌|산성|읍성|토성|해주성남문|자안문|동암문|장수봉 장수각|발어참성|개성 내성|제월루|가마터|승전대비|정북사|석빙고/],
  ['사찰과 교회', /^(?!.*창작사$).*사$|안불사|양천사|패엽사|광조사지|삼불암|금장암|장연사|장수산 현암|안화사|자혜사|강서사|화장사|보덕암|상원암|불영대|령통사|장안사 터|묘길상|사원$|성당$|교회$|학림사|백화암부도군|쌍계사|정광사|법운암|오룡사|능인암|마하연|마애불|광제사|불지암|현화사|금선대|법왕대/],
  ['무덤과 고인돌', /고인돌|고분|제릉|호분|릉(?:떼|군)?$|총$|삼묘|문래묘/],
  ['명승과 폭포', /폭포|천지 전망길|옥류동|총석정|사선정|해상산책로|삼선암|해수욕장|유희장|룡문대굴|동굴|물놀이장|동물원|몽금포|내칠보|삼지연 호반|송도원 연못|장수못|만폭동/],
  ['광장과 기념물', /광장|기념|석조군상|개선문|주체사상탑|금수산태양궁전|우의탑|천리마동상|해방탑|판문점|정전협정|북관대첩비/],
  ['역과 항구', /역$|옛 역사|친선다리|비파도다리|보통강 만수교|압록강철교|등대|선착장|부두|유람선|갑문|철도성혁명사적관|지하철도혁명박물관|푸에블로호/],
  ['현대 건축'],
];
// Alternative walking positions in the optional guide. Keep the actual
// map pins at the buildings. Bearings are clockwise from north in degrees.
// Title, existing site, latitude, longitude, bearing, camera pitch in radians.
export const lookouts=[
  ['만수대 헌화대 앞','만수대대기념비',39.03201599,125.75333929,303.854,-0.277],
  ['만수대 왼편 군상','만수대대기념비',39.03154985,125.75330865,308.017,-0.214],
  ['대동강 분수 옆','주체탑거리 석조군상과 분수',39.01626327,125.76275624,359.982,-0.075],
  ['강변에서 올려다본 탑','주체사상탑',39.01794831,125.76228883,105.346,-0.49],
  ['동신동 옥상 글자','동신동 영화과학연구소와 살림집',39.01835637,125.76491806,82.695,-0.299],
  ['고려호텔 세 아치','고려호텔',39.00866558,125.73708319,276.38,-0.154],
  ['과학기술전당과 상징탑','과학기술전당',38.98822352,125.7141454,287.835,-0.208],
  ['쑥섬 유리탑 아래','과학기술전당 탑',38.98998847,125.71173514,278.768,-0.21],
  ['안학궁터 남궁의 돌무리','안학궁터',39.06119576,125.8338448,88.218,0.085],
  ['개성 오천의 다리','개성민속려관',37.97646902,126.55338663,48.006,-0.046],
  ['자남산 기와집 골목','자남산 아래 옛 살림집 골목',37.97557219,126.55550631,75.58,-0.106],
  ['공민왕릉의 두 봉분','공민왕릉',37.9823454,126.4732326,354,-0.14],
  ['숭양서원 안뜰','숭양서원',37.9749216,126.5611552,285,-0.193],
  ['가마의 불길을 따라','원산리 도기와 청자 가마터',38.0884394,126.38146455,276.268,-0.116],
  ['귀진사 처마와 꽃살문','숭덕산 귀진사',38.56143785,126.17389134,317.986,-0.134],
  ['부용당 누각과 뜰','해주 부용당',38.043625,125.7029383,112.75,-0.156],
  ['성불사 마당과 석탑','사리원 성불사',38.58054709,125.7510224,345.576,-0.128],
  ['제월루 옆 돌계단','함흥 제월루',39.91507902,127.52429599,14.114,-0.286],
  ['경성 남문 안쪽','경성읍성 남문',41.66928476,129.66775623,172.74,-0.29],
  ['관폭정에서 본 구룡폭포','금강산 구룡폭포와 관폭정',38.66506889,128.135996,271.31,-0.25],
  ['옥류동 다리 한쪽 끝','금강산 옥류동',38.6738196,128.15021017,188.159,0.061],
  ['암벽에 새긴 묘길상','금강산 만폭동 묘길상',38.63655615,128.09117844,25.964,-0.269],
  ['비봉폭포 아래 탐방로','금강산 비봉폭포와 전망대',38.66818,128.14013219,175.714,-0.236],
  ['장군봉 서쪽의 천지 전망','백두산 장군봉과 천지 전망길',41.99345315,128.07819194,299.254,0.218],
];
// Keep the captions out of shared search, the start map and the crossing.
// Read them once, when someone explicitly opens a note in the directory.
let captions;
function viewNote(item,doc) {
  const name=item[6]?item[1]:item[0];
  const details=doc.createElement('details'), title=doc.createElement('summary'), text=doc.createElement('p');
  title.textContent='관람 포인트';
  title.style.cssText='cursor:pointer;color:#93e4d5;font-weight:700;padding:9px 0';
  details.style.cssText='margin:12px 0 -8px;border-top:1px solid #324359';
  text.style.cssText='margin:0 0 8px;color:#e5eef7;line-height:1.6;word-break:keep-all';
  text.setAttribute('aria-live','polite');
  details.append(title,text);
  details.ontoggle=async()=>{
    if(!details.open)return;
    text.textContent='설명을 불러오는 중입니다.';
    try {
      captions??=fetch(new URL('./north-notes.json',import.meta.url)).then(r=>{
        if(!r.ok)throw Error('Missing guide captions');
        return r.json();
      }).catch(error=>{captions=null;throw error;});
      const pair=(await captions)[name];
      text.textContent=pair?.[doc.documentElement.lang==='en'?1:0]||'이 장소의 설명을 준비하고 있습니다.';
    } catch {
      text.textContent='설명을 불러오지 못했습니다. 접었다가 다시 열어 보세요.';
    }
  };
  return details;
}

export function guideFor(places,distance,xz) {
  const rows=sections.map(()=>[]);
  for(const p of places) {
    if(p.countryCode!=='KP'||p.kind!=='l'||!p.sub.startsWith('북한 '))continue;
    const i=sections.findIndex(([,pattern])=>pattern?.test(p.name));
    const item=[p.name,p.sub,p.kind,p.x,p.z];
    rows[0].push(item);
    rows[i<0?rows.length-1:i].push(item);
  }
  if(!rows[0].length)throw Error('Missing site directory');
  // These are extra angles on existing places, outside the site count.
  const labels=sections.map(([title])=>title);
  if(xz) {
    const names=new Set(rows[0].map(row=>row[0]));
    labels.push('사진 명소');
    rows.push(lookouts.filter(([,name])=>names.has(name)).map(([title,name,a,o,bearing,pitch])=>
      [title,name,'l',...xz(a,o),'',[-bearing*Math.PI/180,pitch]]));
  }
  for(const list of rows)list.sort((a,b)=>distance(a)-distance(b));
  const select=(index=0)=>{
    const buttons=labels.map((title,i)=>rows[i].length?
      '<button data-tour="'+i+'" aria-pressed="'+(i===index)+'"'+
      (i===index?' style="background:#155a50;border-color:#6ee7b7;color:#fff"':'')+
      '>'+title+'</button>':'').join('');
    return {rows:rows[index],select,viewNote,head:'<nav class=kr><button data-tour=close>뒤로</button>'+
      '<b>북한 명소</b><b>'+rows[index].length+'</b>'+buttons+'</nav>'};
  };
  return select();
}
