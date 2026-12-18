// 걸음걸이 개성: 사람마다 팔 흔들기, 몸 흔들림, 손 위치가 다르다. 세 단계(근접 아바타, 군중 셰이더, 원거리 군중)가
// 같은 스타일 번호(0~15)를 쓴다. 군중은 새 속성 없이 aAnim.y 소수부 아래 4비트에 번호를 담는다(styPose).
// 근거와 크기:
//   걸으며 휴대폰: 서울 횡단보도 8곳 14,021명 관찰에서 건너는 중 16.4%, 기다리는 중 20.5%
//     (삼성화재 교통안전문화연구소 2026.11). 서울연구원 인포그래픽(2021): 걸으며 쓰는 시민 69%, 30대 이하 80% 넘음,
//     10~30대는 메신저와 SNS, 40대 이상은 통화가 가장 많다. 나이별 비율과 통화 몫은 이 방향만 따른 게임 추정.
//   성격과 걸음(Satchell 외 2017, J Nonverbal Behav, 29명 탐색 연구): 외향성과 친화성이 높을수록 골반 움직임이 크고,
//     성실성이 높을수록 상체 흔들림이 작고 빠르며, 분노와 공격성은 상체와 골반의 비틀림이 크다. 크기는 추정.
//   슬프거나 우울한 걸음(Michalak 외 2009): 팔 흔들기가 작고, 상체가 처지고, 옆 흔들림이 크다.
//   나이가 들면 팔 흔들기가 줄고 보폭이 짧아진다. 무거운 가방을 든 팔은 덜 흔든다.
//   뒷짐(어르신 산책), 추운 날 주머니에 손, 공원 파워워킹 비율은 관찰 통계가 없어 게임 추정이다.

// 스타일 표: [이름, 왼팔 흔들기, 오른팔 흔들기, 달리기 팔(팔꿈치 굽힘) 섞기, 통화 자세(왼손 귀) 섞기, 옆 흔들림(rad)]
// 흔들기 1 = 원래 Walk 클립, 0 = Idle 처럼 늘어뜨림.
export const STYLES = [
  ['plain', 1, 1, 0, 0, 0],
  ['reserved', .62, .62, 0, 0, .006],
  ['lively', 1.32, 1.32, .08, 0, .02],
  ['brisk', 1.12, 1.12, .3, 0, .004],
  ['power', 1.05, 1.05, .55, 0, .012],
  ['pocket', .1, .1, 0, 0, .012],
  ['shuffle', .42, .42, 0, 0, .032],
  ['swagger', 1.18, 1.18, .05, 0, .045],
  ['kid', 1.38, 1.38, .18, 0, .02],
  ['call', 0, .72, 0, 1, .01],
  ['screen', 0, .5, 0, .6, .008],
  ['stroll', .8, .8, 0, 0, .022],
  ['low', .38, .38, 0, 0, .026],
  ['heavy', .7, .7, 0, 0, .03],
  ['tired', .55, .55, 0, 0, .018],
  ['behind', .08, .08, 0, 0, .014],
];
export const STY = Object.fromEntries(STYLES.map((s, i) => [s[0], i]));

// 셰이더 uniform uSty[32]: 스타일마다 vec4 두 개 (흔들기 왼, 오른, 달리기 팔, 통화) (옆 흔들림, 0, 0, 0)
export function styleTable() {
  const out = new Float32Array(32 * 4);
  STYLES.forEach(([, l, r, run, call, sway], i) => out.set([l, r, run, call, sway, 0, 0, 0], i * 8));
  return out;
}

// aAnim.y 소수부(.38 * q)에 스타일 번호를 함께 담는다. 자세 q는 64단계로 두고 0.5 경계를 지킨다.
// 셰이더: u = f / .38 * 64, 자세 = u / 64, 번호 = int(fract(u) * 16).
export function styPose(q, s = 0) {
  q = Math.min(.999, Math.max(0, +q || 0));
  const Q = q < .5 ? Math.min(31, Math.floor(q * 64)) : Math.min(63, Math.max(32, Math.round(q * 64)));
  return (Q + ((s & 15) + .5) / 16) / 64;
}
export function styOf(y) {
  const f = y - Math.floor(y + .5);
  if (!(f > 0)) return 0;
  const u = f / .38 * 64;
  return Math.floor((u - Math.floor(u)) * 16) & 15;
}

// 결정적 난수: 같은 사람은 같은 선택을 한다 (0~1)
const hr = (seed, k) => {
  let h = Math.imul((seed >>> 0) ^ Math.imul(k + 1, 0x9e3779b1), 0x85ebca6b) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

// 걸으며 휴대폰을 보는 사람의 몫(어느 순간 기준, 게임 추정). 관찰값 16~20%에 평균이 맞게 나이로 기울인다.
export function phoneShare(age) {
  return age < 10 ? .02 : age < 20 ? .27 : age < 30 ? .29 : age < 40 ? .22 : age < 50 ? .16 : age < 60 ? .12 : age < 70 ? .08 : .04;
}
// 휴대폰을 쓰는 사람 가운데 통화 몫 (40대 이상은 통화가 1위)
export const callShare = age => age < 30 ? .14 : age < 40 ? .28 : age < 50 ? .45 : .6;

const LEISURE = new Set(['park_leisure', 'dog_walk', 'night_fountain', 'social_chat', 'errand_shop']);

// p: { seed, age, male, b5:[O,C,E,A,N] (z), mood 0~3 (0 가장 나쁨), activity, carry, cane, rush }
// c: { tempC, hour, rain, t (게임 초), umbrella }
export function pickStyle(p, c = {}) {
  const seed = p.seed >>> 0, age = Number.isFinite(+p.age) ? +p.age : 35, male = !!p.male;
  const [O = 0, C = 0, E = 0, A = 0, N = 0] = p.b5 || [];
  const act = p.activity || '', T = Number.isFinite(c.tempC) ? c.tempC : 15, h = c.hour ?? 12;
  if (age < 13) return hr(seed, 1) < .75 ? STY.kid : STY.lively;
  if (act === 'exercise_run') return STY.brisk;
  // 휴대폰: 40초 단위로 꺼내고 넣는다. 비 오는 날 우산을 들면 줄어든다.
  if (!p.cane && !c.umbrella) {
    const slot = Math.floor(((c.t || 0) + hr(seed, 2) * 40) / 40);
    const share = phoneShare(age) * (c.rain ? .5 : 1) * (p.rush ? .6 : 1);
    if (hr(seed ^ slot * 2654435761, 3) < share) return hr(seed, 4) < callShare(age) ? STY.call : STY.screen;
  }
  // 뒷짐: 어르신, 특히 남자가 산책할 때 (추정)
  if (age >= 60 && !p.cane && !p.carry) {
    const s = (male ? .14 : .04) * (LEISURE.has(act) ? 2.3 : 1) * (age >= 70 ? 1.3 : 1);
    if (hr(seed, 5) < s) return STY.behind;
  }
  // 추운 날 주머니에 손 (8도 아래부터 늘어 영하 10도에서 45%, 남자가 더, 추정)
  if (!p.carry && !p.cane) {
    const s = Math.min(.45, Math.max(0, (8 - T) / 40)) * (male ? 1.25 : .75) * (age >= 70 ? .6 : 1);
    if (hr(seed, 6) < s) return STY.pocket;
  }
  // 파워워킹: 공원과 하천변 아침 저녁, 35~74세 (추정)
  if ((act === 'park_leisure' || act === 'hike') && age >= 35 && age < 75 && (h < 9.5 || h >= 17.5 || act === 'hike')) {
    if (hr(seed, 7) < (male ? .25 : .35)) return STY.power;
  }
  if (age >= 75 || (age >= 65 && hr(seed, 8) < .3)) return STY.shuffle;
  if (p.rush || (act === 'commute_transit' && C > .6 && hr(seed, 9) < .6)) return STY.brisk;
  if (p.mood === 0) return STY.low;
  if (h >= 23 || h < 5) return hr(seed, 10) < .5 ? STY.tired : STY.heavy;
  if (male && age < 40 && E > .6 && A < -.4) return STY.swagger;
  if (E + .5 * A > .8) return STY.lively;
  if (E < -.7 || N > 1) return STY.reserved;
  if (C > .9) return STY.brisk;
  if (LEISURE.has(act)) return STY.stroll;
  // 나머지는 몸집과 개인차로 조금씩 다르게
  const r = hr(seed, 11);
  return r < .12 ? STY.heavy : r < .3 ? STY.reserved : r < .42 ? STY.lively : STY.plain;
}

// 원거리 군중: 사람 데이터가 없으면 아키타입과 씨앗으로 사람을 정한다.
const ARCH_AGE = { 'kr-office-m': [34, 1], 'kr-office-f': [32, 0], 'kr-youth-m': [22, 1], 'kr-youth-f': [22, 0], 'kr-worker': [45, 1],
  'kr-child-boy': [9, 1], 'kr-child-girl': [9, 0], 'kr-senior-m': [72, 1], 'kr-senior-f': [70, 0] };
export function crowdPerson(id, seed) {
  const [a0, m] = ARCH_AGE[id] || [35, hr(seed, 20) < .5];
  const z = k => (hr(seed, k) + hr(seed, k + 7) + hr(seed, k + 13) - 1.5) * 2;
  return { seed, age: a0 + (hr(seed, 21) - .5) * (a0 < 15 ? 4 : 14), male: !!m, b5: [z(30), z(31), z(32), z(33), z(34)],
    carry: /office|youth-f|senior-f/.test(id), cane: id === 'kr-senior-m' };
}

// 근접 아바타가 덧입힐 자세. 뒷짐과 통화의 팔은 avatar-motion.js styleReach가 손목 목표점으로 푼다.
// 군중은 같은 번호를 단순화해서 그린다(주머니와 뒷짐은 팔을 늘어뜨린 채로, 단순화).
// a: 팔 [바깥으로, 앞으로, 팔꿈치, 아래팔 목표 위쪽, 안쪽, 뒤쪽] (0 왼팔, 1 오른팔), to,hd [숙임, 돌림, 기울임]
export function nearPose(s, phase) {
  const sway = STYLES[s]?.[5] || 0, roll = sway * Math.sin(2 * Math.PI * phase);
  switch (s) {
    case STY.pocket: return { a: [[.16, .05, .55, -.2, .9, .1], [.16, .05, .55, -.2, .9, .1]], to: [.04, 0, roll], hd: [.06, 0, 0] };
    case STY.behind: return { to: [.1, 0, roll], hd: [-.08, 0, 0] };
    case STY.call: return { to: [0, 0, roll], hd: [.05, 0, .12] };
    case STY.power: return { a: [[0, 0, 1.1, .5], [0, 0, 1.1, .5]], to: [.06, 0, roll] };
    case STY.low: return { to: [.06, 0, roll], hd: [.16, 0, 0] };
    case STY.swagger: return { a: [[.1, 0, 0], [.1, 0, 0]], to: [-.03, .04 * Math.sin(2 * Math.PI * phase), roll], hd: [-.04, 0, 0] };
    case STY.shuffle: return { to: [.05, 0, roll], hd: [.05, 0, 0] };
    default: return roll ? { to: [0, 0, roll] } : null;
  }
}

// 군중 팔 행렬 굽기: 걷기 행(아키타입마다 0~15)의 팔 뼈를 부모 뼈 기준 상대 행렬로 Idle(16), Run(32~47), 통화(20) 행과 섞어
// 어깨부터 차례로 다시 곱한다. 관절은 부모 공간에서 고정이라 팔이 몸에서 떨어지지 않는다. 팔꿈치처럼 한 축으로 크게 접히는
// 관절도 부모 기준이면 섞은 뒤 축 길이만 맞춰(걷기 행렬 그대로) 회전으로 돌아오고, 길이를 맞추며 밀린 회전 중심은
// 손잡이 IK가 쓰는 관절 좌표(뼈 텍스처 432행부터: 어깨, 팔꿈치, 손목)로 다시 제자리에 둔다.
// 정점마다 계산하면 팔 정점 하나에 행렬 역행렬 십여 개라 무겁다. 불러올 때 한 번 CPU로 구워 두고(16 스타일 x 아키타입 x 16장면 x
// 팔 뼈 6개), 셰이더는 원래 뼈 대신 구운 행을 읽기만 한다. 정점 비용은 그대로다.
// 지팡이(kr-senior-m 오른팔)는 원래 걸음 그대로, 가방 든 오른팔(아키타입 기본 소품)은 흔들기를 0.6배로 줄인다.
export const ARM_BONES = [7, 8, 9, 11, 12, 13];
const CARRY = new Set(['kr-office-m', 'kr-office-f', 'kr-youth-f', 'kr-senior-f']);
// 3x4 행 우선 아핀 행렬
const mul = (A, B) => { const o = new Float64Array(12); for (let r = 0; r < 3; r++) { for (let k = 0; k < 4; k++) o[r * 4 + k] = A[r * 4] * B[k] + A[r * 4 + 1] * B[4 + k] + A[r * 4 + 2] * B[8 + k]; o[r * 4 + 3] += A[r * 4 + 3]; } return o; };
function inv(A) {
  const [a, b, c, , d, e, f, , g, h, i] = A, det = a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g), q = 1 / det;
  const R = [(e * i - f * h) * q, (c * h - b * i) * q, (b * f - c * e) * q, (f * g - d * i) * q, (a * i - c * g) * q, (c * d - a * f) * q, (d * h - e * g) * q, (b * g - a * h) * q, (a * e - b * d) * q];
  const t = [A[3], A[7], A[11]], o = new Float64Array(12);
  for (let r = 0; r < 3; r++) { o[r * 4] = R[r * 3]; o[r * 4 + 1] = R[r * 3 + 1]; o[r * 4 + 2] = R[r * 3 + 2]; o[r * 4 + 3] = -(R[r * 3] * t[0] + R[r * 3 + 1] * t[1] + R[r * 3 + 2] * t[2]); }
  return o;
}
const lerp = (A, B, t) => A.map((v, i) => v + (B[i] - v) * t);
// raw: 섞지 않고 원래 걷기 행만 채운다(굽는 동안 쓸 자리 표시, 빠름). styles: 이번에 구울 번호들(나눠 굽기)
export function bakeArmStyles(bones, texWidth, ids, joints, { out, styles, raw = false } = {}) {
  const NA = ids.length;
  out ||= new Float32Array(18 * 4 * 16 * NA * 16);
  const M = (row, b) => { const o = (row * texWidth + b * 3) * 4; return Float64Array.from(bones.subarray(o, o + 12)); };
  for (const s of styles || STYLES.keys()) for (let ar = 0; ar < NA; ar++) {
    const [, swL0, swR0, rn, ph0] = STYLES[s], base = ar * 48, yi = base + 16, yp = base + 20;
    for (let c = 0; c < 16; c++) {
      const row = (s * NA + ar) * 16 + c;
      for (const L of [true, false]) {
        const cane = !L && ids[ar] === 'kr-senior-m', sw = L ? swL0 : swR0 * (CARRY.has(ids[ar]) ? .6 : 1), ph = L ? ph0 : 0, sb = L ? 6 : 10, n2 = 2 * ar + (L ? 0 : 1);
        let Pw = M(base + c, sb), X = Pw, Pi = M(yi, sb), Pr = rn ? M(base + 32 + c, sb) : Pi, Pp = ph ? M(yp, sb) : Pi;
        for (let j = sb + 1; j <= sb + 3; j++) {
          const Cw = M(base + c, j), Ci = M(yi, j), Cr = rn ? M(base + 32 + c, j) : Ci, Cp = ph ? M(yp, j) : Ci;
          let out12 = Cw;
          if (!raw && !cane && (sw !== 1 || rn || ph)) {
            const W = mul(inv(Pw), Cw), I = mul(inv(Pi), Ci);
            let R = rn ? lerp(W, mul(inv(Pr), Cr), rn) : W;
            R = lerp(I, R, sw);
            if (ph) R = lerp(R, mul(inv(Pp), Cp), ph);
            for (let k = 0; k < 3; k++) { const l = Math.hypot(R[k], R[4 + k], R[8 + k]), lw = Math.hypot(W[k], W[4 + k], W[8 + k]); for (let r = 0; r < 3; r++) R[r * 4 + k] *= lw / l; }
            if (joints) {
              const o = (Math.floor(n2 / 8) * texWidth + n2 % 8 * 7 + (j - sb - 1)) * 4, J = [joints[o], joints[o + 1], joints[o + 2]];
              for (let r = 0; r < 3; r++) R[r * 4 + 3] = J[r] - (R[r * 4] * J[0] + R[r * 4 + 1] * J[1] + R[r * 4 + 2] * J[2]);
            }
            X = mul(X, R);
            out12 = X;
          } else X = Cw;
          const k = ARM_BONES.indexOf(j);
          out.set(out12, (row * 18 + k * 3) * 4);
          Pw = Cw; Pi = Ci; Pr = Cr; Pp = Cp;
        }
      }
    }
  }
  return out;
}

// 군중 정점 셰이더: 걷기 행의 팔 뼈는 구운 텍스처 uW에서 읽는다(스타일 번호는 aAnim.y, styPose).
// 손잡이를 잡은 팔(aFade.w)은 원래 뼈와 IK 그대로. 옆 흔들림은 상체(배~손목)를 허리 높이 기준으로 걸음 주기에 맞춰 좌우로 기울인다.
export function walkStyleShader(sh, styleTex, archCount) {
  if (!styleTex || !sh.vertexShader.includes('void bM(int b')) return;
  sh.uniforms.uW = styleTex; sh.uniforms.uSw = SWAY;
  const hasFade = sh.vertexShader.includes('attribute vec4 aFade;');
  const wrap = `uniform sampler2D uW;uniform float uSw[16];
void bM0(int b,int y0,int y1,float f,out vec4 r0,out vec4 r1,out vec4 r2);
int _sty(){float f=aAnim.y-floor(aAnim.y+.5);if(f<=0.)return 0;return int(fract(f/.38*64.)*16.)&15;}
void bM(int b,int y0,int y1,float f,out vec4 r0,out vec4 r1,out vec4 r2){
int c=y0-(y0/48)*48;
if(c<16&&b>=7&&b<=13&&b!=10${hasFade ? '&&aFade.w==0.' : ''}){
int ya=(_sty()*${archCount | 0}+y0/48)*16,x=(b<10?b-7:b-8)*3,c1=y1-(y1/48)*48;
r0=mix(texelFetch(uW,ivec2(x,ya+c),0),texelFetch(uW,ivec2(x,ya+c1),0),f);
r1=mix(texelFetch(uW,ivec2(x+1,ya+c),0),texelFetch(uW,ivec2(x+1,ya+c1),0),f);
r2=mix(texelFetch(uW,ivec2(x+2,ya+c),0),texelFetch(uW,ivec2(x+2,ya+c1),0),f);
return;}
bM0(b,y0,y1,f,r0,r1,r2);
}
void bM0(int b`;
  sh.vertexShader = sh.vertexShader.replace('void bM(int b', wrap);
  const pivot = sh.vertexShader.includes('vec3 _h3=') ? '_h3.z' : '.95';
  sh.vertexShader = sh.vertexShader.replace('transformed=vec3(dot(_r0,_p4),dot(_r1,_p4),dot(_r2,_p4));',
    `transformed=vec3(dot(_r0,_p4),dot(_r1,_p4),dot(_r2,_p4));
if(aAnim.y>.5&&aAnim.y<1.5){float _sa=uSw[_sty()];
if(_sa!=0.){float _sq0=_b0>=1&&_b0<=13?1.:0.,_sq1=_b1>=1&&_b1<=13?1.:0.;_sa*=sin(6.2832*fract(aAnim.x))*(_b1==_b0?_sq0:_w0*_sq0+(1.-_w0)*_sq1);
float _sc=cos(_sa),_sn=sin(_sa);vec2 _sd=vec2(transformed.x,transformed.y-${pivot});transformed.xy=vec2(_sd.x*_sc-_sd.y*_sn,${pivot}+_sd.x*_sn+_sd.y*_sc);}}`);
}
const SWAY = { value: STYLES.map(s => s[5]) };
