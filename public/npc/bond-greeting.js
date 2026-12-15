// Read only the approaching citizen's saved turn. No scan of neighbours or
// extra timer. The winning speech bubble acknowledges this exact revision.
const DAY = 86400000;
export function bondGreeting(b, now, place) {
  if (!Number.isSafeInteger(b?.at) || b.at > now) return;
  const age = now - b.at;
  const status = bondStatus(b,now);
  if (status === 'hurt' || status === 'cooling') return {quiet:true};
  if (b.greeted || age >= 7 * DAY || b.need) return;
  let line, wave = false;
  if (b.walked) line = '우리 저번에 말없이 걸었는데, 발소리가 딱 맞았죠?';
  else if (b.plan) {
    if (b.plan.place !== place || now < b.plan.at || now - b.plan.at >= DAY) return;
    line = '다녀오셨어요? 이웃한테 안부 전하셨나요?';
  } else if (b.last === 'askQuiet') line = '오늘도 옆에 있어 줄까요?';
  else if (b.last === 'askCheer') line = '그날 얘기한 일, 잘 풀렸어요?';
  else if (b.last === 'askJoke') line = '다음 농담도 준비해 뒀어요!';
  else if (b.last === 'apology') line = '다시 마주치니 좋네요. 그때 얘기해 줘서 고마워요.';
  else if (b.last === 'space') line = '덕분에 마음이 좀 가라앉았어요.';
  else if (b.last === 'quiet') line = '오늘은 제가 옆에 있어 드릴게요.';
  else if (b.last === 'note') line = '안부 쪽지 잘 받았어요. 이렇게 직접 보니 더 좋네요.';
  else if (b.last === 'pass') line = '먼저 인사해 주신 덕분에 하루가 달라졌어요.';
  else if (b.last === 'keep') {
    line = '그날 우리 셋이 나눈 인사, 아직도 기억나요.';
    wave = true;
  } else if (b.last === 'cheer') {
    line = '그때 들은 응원, 오늘은 제가 돌려드릴게요. 힘내요!';
    wave = true;
  } else if (b.last === 'joke') {
    line = '그 농담이 자꾸 생각나서 혼자 웃었어요.';
    wave = true;
  } else if (b.last === 'accept') {
    line = '여기예요! 다음엔 제가 먼저 반긴다고 했죠?';
    wave = true;
  }
  if (line) return {line,event:{type:'bondGreeting',bond:b,wave}};
}

export function inviteOnFoot(hello) {
  const b = hello?.event?.bond;
  if (!b || b.walked || !(b.last === 'keep' || b.last === 'accept' ||
      b.friends && ['askQuiet','askCheer','askJoke'].includes(b.last))) return;
  const line = b.last === 'keep' ? '우리 셋이 인사한 날 기억나요? 나란히 걸어요!' :
    '여기예요, 친구! 제 옆에서 같이 걸어요.';
  return {line,event:{...hello.event,walk:true}};
}

// The temporary boundary ends without a timer. Trust and mutual friendship
// survive it and are shared by street greetings and the conversation card.
export function bondStatus(b,now) {
  if (!Number.isSafeInteger(b?.at) || b.at > now) return 'new';
  if (b.status === 'hurt' || (b.status === 'cooling' && now - b.at < 180000)) return b.status;
  return b.friends ? 'close' : b.trust >= 4 ? 'trusted' : b.trust >= 2 ? 'friendly' : 'new';
}
