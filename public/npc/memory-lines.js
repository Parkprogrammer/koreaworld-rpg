import { reunion } from './citizen-memory.js';
// Presentation only. No raw player utterance becomes a rumour.
export function memoryLine(news) {
  if (!news) return '';
  return news.hops
    ? `${news.via} 씨한테 들었어요. “${news.text}”라는 얘기요.`
    : `제가 처음 꺼낸 얘기예요. “${news.text}” 말이에요.`;
}
export function recallLine(text, greeting, last, news, now, place) {
  if (greeting && reunion(last,place,now))
    return `또 오셨네요! 지난번 ${place}에서 제 얘기 들어 주셔서 고마웠어요.`;
  const tip = last?.tip;
  if (tip && tip.place === place && tip.at <= now && now < tip.until) {
    if (greeting && !last.visits)
      return `${tip.via} 씨가 얘기하던 분이시죠? 남의 이야기를 참 잘 들어 주신다고요.`;
    if (!greeting && /누구.*들었|누가.*말해|어떻게.*알|who told|how do you know/i.test(text))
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
