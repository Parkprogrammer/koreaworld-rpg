// Let the pressed state paint before loading the city. A hidden tab may not
// receive animation frames, so the timer can take over, exactly once.
export function afterStartPaint(start, frame = requestAnimationFrame, schedule = setTimeout) {
  let pending = true;
  const run = () => {
    if (!pending) return;
    pending = false;
    start();
  };
  frame(() => schedule(run, 0));
  schedule(run, 250);
}

// 입력을 처리한 뒤 선택한 시민이 정해지면 첫 장면을 연다.
// 느린 망에서 모델 하나가 응답하지 않아도 도시 자체를 잠그지 않는다.
export function startWhenReady(open, prepare, avatar, limit = 10000) {
  let started = false;
  const enter = () => {
    if (started) return;
    started = true;
    clearTimeout(timer);
    open();
  };
  const timer = setTimeout(enter, limit);
  const city = prepare(enter);
  // 시작을 누른 뒤에만 부른다. 시민 전환과 같은 요청을 공유하되 내 코디를 기다리느라 조작을 막지 않는다.
  avatar?.ensureReady().catch(e => console.warn('[avatar]', e));
  return city.finally(enter);
}

// Apply the link at first paint, even if dressing or loading a nearby model
// times out. A later completion must not turn a camera the player has moved.
export function faceArrival(st, pick, params, toXZ) {
  const bearing = params.get('bearing');
  if (!pick || !/^\d{1,3}$/.test(bearing) || +bearing >= 360 ||
    pick.lat !== +params.get('lat') || pick.lon !== +params.get('lon')) return;
  const [x, z] = toXZ(pick.lat, pick.lon);
  if (!(Math.hypot(st.pos.x - x, st.pos.z - z) < 2)) return;
  st.camYaw = -bearing * Math.PI / 180;
  st.yaw = st.camYaw + Math.PI;
  st.camPitch = Math.PI / 180;
}

// 첫 렌더가 GPU에서 늦게 끝나면 파란 대역만 찍힌 장면이 로딩창 뒤에 남는다.
// 원래 대역만 가리고, 화면을 연 뒤에도 응답이 없을 때만 되살린다.
export function hideStandIn(host, avatar) {
  // 시민 전환 중에는 입고 있던 모습이 있어도 ready가 잠깐 꺼진다.
  if (avatar.ready || avatar.profile) return;
  const original = host.children.slice();
  for (const part of original) part.visible = false;
  return () => {
    if (!avatar.ready && host.children.length === original.length)
      for (const part of original) part.visible = true;
  };
}

// 시작과 큰 장면 전환 때만 GPU가 끝내지 못한 화면을 쌓지 않는다.
// 동기 대기 없이 다음 화면에서 다시 확인한다. 정상 주행에서는 펜스를 만들지 않는다.
export function firstFrames(gl) {
  let fence, left = 12;
  return {
    rearm(n) { left = Math.max(left, n); },
    // All sync objects are invalidated on context loss.
    contextLost() { fence = null; },
    ready() {
      if (!fence) return true;
      if (!gl.isContextLost() && gl.clientWaitSync(fence, 0, 0) === gl.TIMEOUT_EXPIRED) return false;
      gl.deleteSync(fence);
      fence = null;
      return true;
    },
    submitted() {
      if (!fence && left > 0 && !gl.isContextLost()) {
        left--;
        fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      }
    },
  };
}
