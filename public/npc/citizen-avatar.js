// 거리 인스턴스, 근접 아바타, 깃든 몸이 공유하는 외모. 키는 core.js의 나이별 추정값이다.
import { archAvatar, archLook, packLin, WIDTH } from '../avatar/look.js';
import { hashString, pickCitizenArchetype, realHs } from './core.js';

export function citizenAvatar(n, arch = pickCitizenArchetype(n), seed = hashString(n?.uuid), heightM, look = archLook(n, arch, seed)) {
  if (n?.local && n.profile) return n.profile;
  const height = heightM ?? realHs(n, seed, 1.68) * 1.68;
  const avatar = archAvatar(n, arch, { heightM: height }, look, seed);
  // These three crowd meshes already contain the commuter or school pack.
  if (arch === 'kr-youth-m') avatar.acc.back = ['backpack', '#242830'];
  if (arch === 'kr-child-boy' || arch === 'kr-child-girl') avatar.acc.back = ['backpack', '#f4c422'];
  return avatar;
}

// Match the Wrist.R props in build_korean_citizens.py. Dimensions in
// rig metres are fitted to the new hand and seat. Keep these ambient
// props off local profiles, inventory and the transferable outfit.
const hands = {
  'kr-office-m': { w:.082, d:.35, h:.223, body:0x2a201b, trim:0x181310, brass:true, rigid:true },
  'kr-office-f': { w:.082, d:.24, h:.23, body:0x5a3c2e, trim:0x3b261c, brass:true },
  'kr-youth-f': { w:.088, d:.26, h:.29, body:0xebe3d2, trim:0xcfc4ae },
  'kr-senior-f': { w:.115, d:.27, h:.25, body:0x6d4862, trim:0x4c3245 },
  'kr-senior-m': { h:.959, body:0x593822, trim:0x1e1c1c },
};

// 군중은 같은 프로필에서 셰이더의 세 채널을 뽑는다. 안경 여부는 아래옷 색의 부호로 담는다.
export function lookFor(n, arch, seed, heightM) {
  const look = archLook(n, arch, seed), avatar = citizenAvatar(n, arch, seed, heightM, look);
  // 꾸미기에서 부품 원색을 쓰면 colors에 없는 채널이 있다. 원거리 군중용 팔레트만 보충한다.
  const { bw, acc } = avatar;
  const colors = n?.local ? { ...archAvatar(n, arch, {}, look, seed).colors, ...avatar.colors } : avatar.colors;
  return { avatar, look, carry: n?.local ? undefined : hands[arch], wf: WIDTH[bw + 2] || 1, c: parseInt(colors.top.slice(1), 16),
    lk: [packLin(colors.skin), packLin(colors.hair), packLin(colors.bottom) * (acc?.glasses ? -1 : 1)] };
}
