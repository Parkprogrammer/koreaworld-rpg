// Only the optional guide imports this list. It works with the small map
// directory, even before a crossing, and uses the usual preview and consent.
const sections=[
  ['가까운 순'],
  ['성곽과 옛 건축', /대동문$|남대문|현무문|보통문|칠성문|성 [동서남북]문|성곽|월파루|평양성 글자 새긴 성돌|종각|련광정|을밀대|부벽루|최승대|성균관|선죽교|서원|본궁|선화당|만월대|첨성대|민속려관|부용당|숭령전|백상루|안학궁|통군정|눌리문|인풍루|망미정|경암루|민속거리|구층탑|석당|옛 살림집|구천각|정방루|만노문|만경대고향집|청류정|애련당|전금문|괘궁정|륙승정|시중대|귀틀집|북소문터|향교|동헌|산성|읍성|토성|해주성남문|자안문|동암문|장수봉 장수각|발어참성|개성 내성|제월루|가마터/],
  ['사찰과 교회', /^(?!.*창작사$).*사$|안불사|양천사|패엽사|광조사지|삼불암|금장암|장연사|장수산 현암|안화사|자혜사|강서사|화장사|보덕암|상원암|불영대|령통사|장안사 터|묘길상|사원$|성당$|교회$|학림사|백화암부도군|쌍계사|정광사|법운암|오룡사|능인암|마하연|마애불|광제사|불지암/],
  ['무덤과 고인돌', /고인돌|고분|제릉|호분|릉(?:떼|군)?$|총$|삼묘/],
  ['명승과 폭포', /폭포|천지 전망길|옥류동|총석정|사선정|해상산책로|삼선암|해수욕장|유희장|룡문대굴|동굴|물놀이장|동물원|몽금포|내칠보|삼지연 호반|송도원 연못|장수못/],
  ['광장과 기념물', /광장|기념|석조군상|개선문|주체사상탑|금수산태양궁전|우의탑|천리마동상|해방탑|판문점|정전협정|북관대첩비/],
  ['역과 항구', /역$|옛 역사|친선다리|비파도다리|보통강 만수교|압록강철교|등대|선착장|부두|유람선|갑문|철도성혁명사적관|지하철도혁명박물관|푸에블로호/],
  ['현대 건축'],
];
export function guideFor(places,distance) {
  const rows=sections.map(()=>[]);
  for(const p of places) {
    if(p.countryCode!=='KP'||p.kind!=='l'||!p.sub.startsWith('북한 '))continue;
    const i=sections.findIndex(([,pattern])=>pattern?.test(p.name));
    const item=[p.name,p.sub,p.kind,p.x,p.z];
    rows[0].push(item);
    rows[i<0?rows.length-1:i].push(item);
  }
  if(!rows[0].length)throw Error('Missing site directory');
  for(const list of rows)list.sort((a,b)=>distance(a)-distance(b));
  const select=(index=0)=>{
    const buttons=sections.map(([title],i)=>rows[i].length?
      '<button data-tour="'+i+'" aria-pressed="'+(i===index)+'"'+
      (i===index?' style="background:#155a50;border-color:#6ee7b7;color:#fff"':'')+
      '>'+title+'</button>':'').join('');
    return {rows:rows[index],select,head:'<nav class=kr><button data-tour=close>뒤로</button>'+
      '<b>북한 명소</b><b>'+rows[index].length+'</b>'+buttons+'</nav>'};
  };
  return select();
}
