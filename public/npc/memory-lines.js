import { nextPromise, promiseState } from './citizen-promise.js';
import { reunion, sawGreeting } from './citizen-memory.js';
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
export function witnessLine(cheer) {
  switch (cheer.tie) {
    case 'fam': return '우리 식구랑 인사하셨죠? 반가워요!';
    case 'friend': return '제 친구랑 인사하셨죠? 반가워요!';
    case 'colleague': return '제 동료랑 인사하셨죠? 반가워요!';
    default: return '오늘은 제가 먼저! 파이팅!';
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

const offer = ['좋아요!', '다음에요.'], answer = ['파이팅!'];
const roles = ['오늘도?', '손인사', '파이팅!'], quiet = ['파이팅!', '오늘도?'];
export function promiseReplies(q,now,place) {
  if (!q || q.place !== place) return;
  switch (promiseState(q,now)) {
    case 'offered': return offer;
    case 'due': return answer;
    case 'kept': return q.style === 'quiet' ? quiet : roles;
  }
}

export function promiseHint(q, now) {
  switch (promiseState(q,now)) {
    case 'offered': return '우리만의 인사를 정할까요? “좋아요” 또는 “다음에요”라고 답해 주세요.';
    case 'today': return `내일부터 사흘간 ${q.place}에서 “오늘도?” 하면 “파이팅!”`;
    case 'due': return `${q.place}에서 다시 만나면 “오늘도?”에 “파이팅!” 하고 답해 주세요.`;
    case 'kept':
      if (q.style === 'quiet') return `${q.place}에선 조용히 손만 흔들어요. 다시 응원하려면 “파이팅!”`;
      if (q.style === 'lead') return `${q.place}에서 먼저 “오늘도?” 해 주세요. 조용히 반길 땐 “손인사”`;
      return `${q.place}에서 먼저 “오늘도?” 해 볼까요? 조용히 반길 땐 “손인사”`;
    default: return '';
  }
}

export function streetPromise(q, activity) {
  if (q.style === 'quiet') return '';
  if (q.style === 'lead') return '저 준비됐어요! 오늘도 먼저 해 주실 거죠?';
  if (q.phase === 'agreed') {
    if (activity === 'lunch_local') return '점심 먹으러 나온 참인데 반가워요! 오늘도?';
    if (activity === 'commute_transit') return '오가는 길에 또 만났네요! 오늘도?';
    if (activity === 'errand_shop') return '볼일 보러 나왔다가 딱 만났네요! 오늘도?';
  }
  return q.phase === 'kept' ? '오늘도 파이팅! 우리 인사 잊지 않았죠?' : '오늘도? 우리 인사 기억나세요?';
}

// Recognise only complete replies. Questions about a plan never advance it.
export function promiseTurn(text, greeting, person, at, place, near, activity) {
  if (greeting && near && sawGreeting(person,place,at))
    return {witness:true,line:'두 분이 반갑게 인사하시는 걸 봤어요. 저까지 덩달아 힘이 나더라고요!'};
  if (!person?.visits) return;
  const q = person.promise, state = promiseState(q,at);
  const local = near && q?.place === place;
  if (greeting) {
    if (!near || reunion(person,place,at)) return;
    if (local && state === 'due') return {line:streetPromise(q,activity)};
    if (local && state === 'kept') {
      if (q.style === 'quiet') return {line:'(눈이 마주치자 반갑게 손을 흔든다.)'};
      if (q.style === 'lead') return {line:'오늘도 제가 받을 차례죠?'};
      return {line:'오늘도 파이팅! 이젠 얼굴만 봐도 힘이 나네요.'};
    }
    if (nextPromise(person,'offer',place,at))
      return {action:'offer',line:`또 뵙네요! 내일부터 사흘 안에 ${place}에서 만나면 제가 “오늘도?” 할게요. “파이팅!” 하고 받아 주실래요? (“좋아요” / “다음에요”)`};
    return;
  }
  const reply = text.trim().replace(/[.!?~。！？]+$/u,'').trim().toLowerCase();
  if (/^(?:우리\s*)?약속(?:이?\s*뭐였지|\s*언제야)?$|^(?:our promise|remind me)$/u.test(reply))
    return {line:promiseHint(q,at) || '지금은 정해 둔 인사가 없어요.'};
  if (!local) return;
  if (state === 'offered' && /^(좋아요|좋아|네|yes|sure)$/.test(reply))
    return {action:'agree',line:'좋아요! 내일부터 사흘 안에 여기서 마주치면 제가 먼저 인사할게요.'};
  if ((state === 'offered' && /^(다음에요|다음에|아니요|아뇨|no|maybe later)$/.test(reply)) ||
      (/^(약속\s*취소|cancel promise)$/.test(reply) && promiseHint(q,at)))
    return {action:'decline',line:'그럼 편하게 인사해요. 만나서 반가웠어요!'};
  const cheer = /^(파이팅|화이팅|fighting|let['’]?s go|you got this)$/.test(reply);
  if (state === 'due' && cheer)
    return {action:'answer',line:'파이팅! 기억하셨네요. 다음엔 먼저 “오늘도?” 해 보실래요? “손인사”라고 하시면 손만 흔들게요.'};
  if (state !== 'kept') return;
  if (/^(오늘도|ready)$/.test(reply))
    return q.style === 'lead' ? {line:'파이팅! 기다리고 있었어요.'} :
      {action:'lead',line:'파이팅! 먼저 해 주시니까 더 좋네요. 다음에도 제가 받을게요.'};
  if (/^(손\s*인사|wave)$/.test(reply))
    return q.style === 'quiet' ? {line:'(웃으며 손을 흔들어 준다.)'} :
      {action:'quiet',line:'그럼 길에선 손만 흔들게요. 다시 소리 내고 싶을 땐 “파이팅!” 해 주세요.'};
  if (cheer)
    return q.style === 'cheer' ? {line:'파이팅! 저도 덩달아 힘이 나요.'} :
      {action:'cheer',line:'파이팅! 다음엔 제가 먼저 응원할게요.'};
}
