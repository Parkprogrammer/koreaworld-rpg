// 번들 밖 모듈(public/app-ext/fleet.js 가 부름): 연석과 턱을 바퀴가 하나씩 오르내리게 한다.
// 노면 높이가 갑자기 바뀐 몫을 바퀴마다 step 으로 떼어 둔다. fleet.js 는 이 몫을 과속방지턱처럼 스프링에 건네고, 나머지 매끈한 높이만 차의 자리로 쓴다.
const { abs, min, max, sqrt, exp, atan2 } = Math;
const REACH = .24, ROUND = .09; // 바퀴(반지름 약 .33 m)는 턱 모서리에 24 cm 앞에서 닿기 시작한다. 그때 바퀴 둘레는 바닥에서 9 cm
export const KERB = .2;       // 이보다 높은 단은 오르는 턱이 아니라 땅의 모양으로 본다
const FADE = 3.5;             // 떼어 둔 몫이 차의 자리로 옮겨 가는 빠르기(1/s)
// 바닥과 땅 사이(m): 승용차 14 cm 안팎, 큰 차는 더 높다(공개 제원의 흔한 값, 추정)
export const clearance = spec => (spec.kind === 'moto' ? .14 : spec.height > 2.2 ? .2 : spec.height > 1.6 ? .19 : spec.height < 1.3 ? .11 : .14);

/** 둥근 바퀴가 얹히는 높이: 바로 아래와 앞뒤 모서리 가운데 높은 쪽. ground(x, z) */
export function wheelOn(ground, x, z, fx, fz) {
  const h = ground(x, z), a = ground(x + fx * REACH, z + fz * REACH), b = ground(x - fx * REACH, z - fz * REACH), t = max(a, b) - ROUND;
  return t > h && t - h < KERB ? t : h;
}

export function createKerbRide() {
  const was = [NaN, NaN, NaN, NaN], K = [0, 0, 0, 0], out = { lift: 0, tip: 0, lean: 0, up: 0, down: 0 };
  return {
    out,
    reset() { was.fill(NaN); K.fill(0); out.lift = out.tip = out.lean = out.up = out.down = 0; },
    /**
     * h: 네 바퀴의 노면 높이 [앞왼, 앞오, 뒤왼, 뒤오], go: 이번 화면에 간 거리(m, 뒤로 가면 음수), slope: 길의 기울기, f, b: 앞뒤 축의 자리, w: 바퀴 사이의 반(이륜차 0).
     * lift, tip, lean: 아직 스프링이 나르는 높이와 기울기. up, down: 이번 화면에 오르고 내린 단의 높이(네 바퀴 평균)
     */
    step(h, go, slope, f, b, w, dt) {
      const fade = exp(-dt * FADE), edge = .03 + .06 * abs(go); let up = 0, down = 0;
      for (let i = 0; i < 4; i++) {
        const d = h[i] - was[i] - slope * go; was[i] = h[i]; K[i] *= fade;
        if (!(abs(d) > edge)) continue;       // 처음이거나 매끈한 길
        if (abs(d) > KERB + .02 || abs(go) > 2) { K[i] = 0; continue; } // 옮겨졌거나 큰 단
        K[i] = max(-KERB, min(KERB, K[i] + d)); if (d > 0) up += d / 4; else down -= d / 4;
      }
      for (let i = 0; i < 4; i++) if (abs(K[i]) < 1e-4) K[i] = 0;
      const front = (K[0] + K[1]) / 2, back = (K[2] + K[3]) / 2;
      out.lift = back + (front - back) * -b / (f - b); out.tip = atan2(front - back, f - b); out.lean = w ? atan2((K[1] + K[3] - K[0] - K[2]) / 2, w * 2) : 0;
      out.up = up; out.down = down;
      return out;
    },
  };
}

/** 단을 오르며 잃는 빠르기. up: 네 바퀴 평균으로 오른 높이. 차를 들어 올린 만큼(g h)과 바퀴가 모서리에 부딪혀 잃는 몫(추정) */
export function kerbLoss(speed, up) {
  const v = abs(speed), w = sqrt(max(0, v * v - 2 * 9.81 * up)) * (1 - min(.12, up * 1.1));
  return speed < 0 ? -w : w;
}
/** 부딪힌 세기(m/s): 빠를수록, 단이 높을수록. 내려설 때는 떨어지는 만큼만 */
export const kerbHit = (v, up, down) => abs(v) * min(.5, up * 5) + sqrt(2 * 9.81 * down) * .6;
