// 방 이동과 재접속 중에도 프레임 적분 없이 한국 표준시를 읽는다.
// 서버에 별도 시각 필드가 없으므로 기기의 UTC 시계를 사용한다.
export function seoulHour(ms = Date.now()) {
  return ((ms + 9 * 36e5) % 864e5) / 36e5;
}

export function sessionTime(game) {
  let previous, solo, debug;
  // 교통, 상점과 시민이 쓰는 시각. 혼자 할 때만 기존 테스트 시각을 설정할 수 있다.
  Object.defineProperty(game, 'hour', {
    get() { return game.online.hour ?? debug; },
    set(h) { if (game.online.hour == null) debug = h; },
  });
  return function sync() {
    const h = game.online.hour;
    if (h == null && previous == null) return;
    const env = game.env;
    if (h == null) {
      previous = undefined;
      if (env.tod !== solo) env.syncTime(solo);
      return;
    }
    if (previous == null) {
      if (env.pinnedTod) env.pinTod('');
      solo = env.tod;
    }
    // 시민 일과와 같은 네 시간대. 경계를 넘을 때만 환경맵을 새로 만든다.
    previous = h < 6.5 || h >= 19.5 ? 'night' : h < 10 ? 'morning' : h < 17 ? 'noon' : 'sunset';
    if (env.tod !== previous) env.syncTime(previous);
  };
}
