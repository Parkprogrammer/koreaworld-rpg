import { reunion } from './citizen-memory.js';
// Presentation only. No raw player utterance becomes a rumour.
export function memoryLine(news) {
  if (!news) return '';
  return news.hops
    ? `${news.via} 씨한테 들었어요. “${news.text}”라는 얘기요.`
    : `제가 처음 꺼낸 얘기예요. “${news.text}” 말이에요.`;
}
export function introductionLine(tip) {
  switch (tip.tie) {
    case 'fam': return `${tip.via} 씨가 저희 식구예요. 지난번에 말벗이 돼 주셨다면서요? 고맙습니다.`;
    case 'colleague': return `같이 일하는 ${tip.via} 씨한테 얘기 들었어요. 다음엔 저도 커피 한잔 같이해요.`;
    case 'cow': return `${tip.via} 씨랑 같은 건물에서 일해요. 이야기를 잘 들어 주신다고 들었어요.`;
    case 'sch': return `${tip.via} 씨랑 같은 학교에 다녀요. 제 얘기도 좀 들어 주실래요?`;
    case 'friend': return `제 친구 ${tip.via} 씨가 얘기하던 분이네요! 저도 한번 뵙고 싶었어요.`;
    default: return `${tip.via} 씨가 얘기하던 분이시죠? 남의 이야기를 참 잘 들어 주신다고요.`;
  }
}
export function streetIntroduction(tip) {
  return `혹시 ${tip.via} 씨가 말씀하신 분이세요?`;
}

function relationshipLine(tip) {
  switch (tip.tie) {
    case 'fam': return `${tip.via} 씨랑 한집에 사는 가족이에요.`;
    case 'colleague': return `${tip.via} 씨는 제 직장 동료예요.`;
    case 'cow': return `${tip.via} 씨와는 일하는 건물이 같아요.`;
    case 'sch': return `${tip.via} 씨랑 같은 학교에 다녀요.`;
    case 'friend': return `${tip.via} 씨와는 친구 사이예요.`;
    default: return `여기 ${tip.place}에서 ${tip.via} 씨와 얘기를 나눴어요.`;
  }
}

export function recallLine(text, greeting, last, news, now, place) {
  if (greeting && reunion(last,place,now))
    return `또 오셨네요! 지난번 ${place}에서 제 얘기 들어 주셔서 고마웠어요.`;
  const tip = last?.tip;
  if (tip && tip.place === place && tip.at <= now && now < tip.until) {
    if (greeting && !last.visits) return introductionLine(tip);
    if (!greeting && /(?:무슨|어떤)\s*(?:사이|관계)|두 분.*어떻게|how do you know (?:each other|them|him|her)|your relationship/i.test(text))
      return relationshipLine(tip);
    if (!greeting && !/소문|rumou?r/i.test(text) && /누구.*들었|누가.*말해|어떻게.*알|who told|how do you know/i.test(text))
      return `${tip.via} 씨한테 직접 들었어요. 여기 ${place}에서요.`;
  }
  if (!greeting && /소문|누구.*들었|누가.*말해|어디.*들었|rumou?r|who told|where did you hear/i.test(text))
    return memoryLine(news) || '아직 들은 얘기가 없어요.';
  if (!greeting && /기억.*나|기억해|만난 적|remember me|met before/i.test(text))
    return last?.place && (last.previous || now-last.last >= 60000)
      ? `기억나요. ${now-last.last >= 60000 ? last.place : last.previous}에서 얘기했잖아요.` : '오늘 처음 인사하는 것 같아요.';
  if (greeting && last?.place && now-last.last >= 60000)
    return `또 만났네요! 지난번엔 ${last.place}에서 얘기했죠.`;
  return '';
}
