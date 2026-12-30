// The signs of Yeongdeungpo market: one line for each shop bay (the bays themselves: yeongdeungpo-plan.js).
// The shops. Names marked P were read off their signs on the photographs of February 2023, one by one; the others are the names of the shop register in this
//   game (public/chunks/s_-13_10.json) that stand on the same side of the same street. The register gives a house, not a door, so the bay itself is an estimate.
//   Bays that no source names get no sign at all: some are open, some have the shutter down. What a shop sells follows its name; where the name says nothing it is an estimate.
//   [name on the board ("/": where the cube sign breaks the line), goods, 'P' or 'D' (register), what else]
const P = 'P', D = 'D', open = t => [null, t];
export const down = [null, null];
export const SHOPS = {
  mainR0: ['대현/수산', 'fish', P, 'pollack'], mainR1: ['충주/상회', 'fish', P], mainR2: [null, null, P, 'inn'], mainR3: ['늘푸른/주방', 'kitchen', P], mainR4: ['형제/상회', 'dried', D], mainR5: ['푸주간/유통', 'meat', D], mainR6: down,
  mainR7: ['바다수산/식품', 'fish', D], mainR8: ['영암/건채', 'dried', D], mainR9: ['형제김', 'dried', D], mainR10: ['시장/식당', 'meal', D], mainR11: ['봉닭', 'chicken', D], mainR12: open('greens'), mainR13: down, mainR14: ['열이네/마늘생강', 'dried', D],
  mainR15: ['동남축산/유통', 'meat', D], mainR16: ['충남/수산', 'fish', D], mainR17: ['원산/정육점', 'meat', D], mainR18: ['한우촌', 'meat', D], mainR19: ['동남비니루/상사', 'kitchen', D], mainR20: ['경주/상회', 'greens', D], mainR21: ['달성/상회', 'dried', D],
  mainR22: down, mainR23: open('cloth'), mainR24: open('bedding'), mainR25: down, mainR26: open('dried'),
  mainL0: ['서산/칼국수', 'meal', P], mainL1: ['대성/수산', 'fish', P], mainL2: ['안양닭오리/유통', 'chicken', P, 'chicken'], mainL3: ['동조네/건어물', 'dried', D], mainL4: ['반석/수삼', 'dried', D], mainL5: ['민속/떡집', 'rice', D], mainL6: ['영진/식품', 'greens', D], mainL7: open('fish'),
  mainL8: ['미도/식품', 'greens', D], mainL9: ['삼대/떡집', 'rice', D], mainL10: ['중앙/식품', 'greens', D], mainL11: ['금산/인삼', 'dried', D], mainL12: ['목천/상회', 'dried', P],
  mainL13: ['천안/식당', 'meal', D], mainL14: ['호박집', 'sundae', D], mainL15: down, mainL16: ['영등포/상회', 'dried', D], mainL17: ['계절포차/동해', 'fish', D],
  xR0: ['아우내/장터', 'sundae', D], xR1: ['진양/센타', 'cloth', D], xR2: ['정식당', 'meal', D], xR3: down, xR4: open('dried'), xR5: ['진이네', 'greens', D], xR6: ['축복/유통', 'greens', D], xR7: ['거창/상회', 'dried', P], xR8: ['아주/상회', 'cloth', P],
  xL0: ['파로호올갱이/해장국', 'meal', D], xL1: down, xL2: ['예산/식당', 'meal', D], xL3: open('rice'), xL4: ['영등포/아바이순대', 'sundae', D], xL5: down, xL6: ['대림/주방', 'kitchen', P], xL7: ['옛날/칼국수', 'meal', P], xL8: ['오복이네/맛집', 'meal', P, 'obok'],
  xeR0: open('cloth'), xeR1: open('bedding'), xeR2: ['부안/회집', 'fish', D], xeR3: ['조흥/상회', 'cloth', D], xeR4: ['현민/종합상사', 'cloth', D], xeL0: open('cloth'), xeL1: open('cloth'), xeL2: down, xeL3: open('cloth'), xeL4: down,
  dR0: open('sundae'), dR1: ['만수/유통', 'jokbal', D], dR2: ['몽땅/상회', 'sundae', D], dR3: down, dR4: open('rice'), dR5: open('jokbal'), dR6: down, dR7: ['현대/상회', 'sundae', D], dR8: ['한마음/유통', 'sundae', D], dR9: open('sundae'),
  dL0: open('sundae'), dL1: down, dL2: open('sundae'), dL3: ['조가네/식당', 'jokbal', D], dL4: ['진성/상회', 'sundae', D], dL5: ['경기/상회', 'sundae', D], dL6: down, dL7: ['영진/상회', 'sundae', D], dL8: open('sundae'),
};
/** the eating house (register: this side of the alley, 18 m from its north end) */
export const HOUSE_NAME = '토종바로순대', HOUSE_CUBE = '토종바로/순대';

// The older west part under the cream tent: here every shop has a sign of its own kind. [row, side (-1 north or east, 1 south or west), metres along the row, goods, source, sign]
//   sign: name, bg, ink, face ('b' gothic, 'r' round, 's' serif), gap (between letters), sub [words, ink], foot [colour, words], ends (colour of both ends), round [bg, inks, lines] a round sign on an arm (two inks for one line: half each), hang [bg, ink, words] an upright one
//   P: read on the photographs (Kyunghyang weekly, March 2020; city of Seoul, February 2023), layout and colours too. Where along the row it hangs is an estimate, except at gate 1 and at the corner of that alley.
//   D: a name of the register near this place; its board is an estimate (plain printed boards, as most here are).
const W = 'yeongdeungpo-w', G1 = 'yeongdeungpo-g1', NAVY = 0x22347a, RED = 0xb3282c;
export const WEST = [
  [W, -1, 2, 'dried', D, { name: '호진상사', bg: 0xe9e6dc, ink: 0x23262b, face: 'b' }],
  [W, -1, 7.5, 'cloth', D, { name: '미림사', bg: 0xe6e9ea, ink: 0x2c5f38, face: 's', gap: .35 }],
  [W, -1, 11, 'dried', D, { name: '동남상회', bg: 0xf0ede2, ink: NAVY, face: 'b', foot: [NAVY, ''] }],
  [W, -1, 55, 'greens', P, { name: '태환농산', bg: 0xf0c72c, ink: NAVY, face: 'b', ends: RED, round: [0xe9d9a0, [0x7a2a20], ['태환농산']] }],
  [W, 1, 58, 'fish', P, { name: null, round: [0x1b2360, [[0x3fa88c, 0xd8403a], 0xe0685e], ['달성수산', '냉동수산물일체']] }],
  [W, 1, 62, 'bedding', P, { name: '모기장방석전문점', bg: 0xd8a428, ink: 0x1f1a16, face: 'b', round: [0xe8551f, [0x7fe0dc, 0xffffff, 0x4a50c8], ['이불', '할인매장', '아름나라']], hang: [0xd3dc5a, 0xa8281f, '이불전문'] }],
  [W, 1, 66, 'bedding', P, { name: null, round: [0xc8202a, [0xffffff, 0x8fe8a8], ['이불', '도소매']] }],
  [W, 1, 71, 'cloth', D, { name: '대원모자', bg: 0xe8e8e4, ink: RED, face: 'r' }],
  [W, -1, 80, 'toys', P, { name: '하나체육사', bg: 0xf1f2f2, ink: 0x233f8f, face: 'r', gap: .08 }],
  [W, -1, 90, 'toys', P, { name: '중앙문구', bg: 0xddd2b4, ink: 0x2a3f86, face: 'b', gap: .75 }],
  [W, 1, 92, 'cloth', P, { name: '남성토탈패션', bg: 0xf0c52a, ink: 0xc02a24, face: 'b', gap: .06, sub: ['화성상회', 0x22347a] }],
  [W, 1, 104, 'cloth', P, { name: '미진상회', bg: 0xefede8, ink: 0x22306a, face: 's', gap: .5, sub: ['고급여성복전문', 0xb3282c], round: [0xf1efea, [0x22306a, 0xb3282c], ['미진상회', '숙녀복전문']] }],
  [G1, -1, 13, 'dried', D, { name: '신광', bg: 0xe9e6dc, ink: NAVY, face: 'b', gap: .6 }],
  [G1, -1, 17.5, 'meat', D, { name: '대화정육점', bg: 0xb3282c, ink: 0xffffff, face: 'b' }],
  [G1, -1, 28, 'sundae', D, { name: '우가네순대국', bg: 0xf0c52a, ink: 0x8a1f1a, face: 's' }],
  [G1, -1, 32, 'greens', D, { name: '대영', bg: 0xe6e9ea, ink: 0x2c5f38, face: 'b', gap: .6 }],
  [G1, -1, 36, 'fish', P, { name: '입구수산', bg: 0x1f49a8, ink: 0xf4f6fa, face: 'b', gap: .1, lit: 1, hang: [0xf1f2f0, 0x1f49a8, '입구수산', '수산물 도소매 납품전문'] }],
];
/** other writing: read by scripts/markets/yeongdeungpo-letters.py, too. b: heavy gothic, r: round, s: the brush like serif of the shop signs */
export const TEXT = { name: '영등포', year: '1956', kind: ['전통', '시장'], latin: 'Yeongdeungpo Traditional Market', south: '남문', east: '동문', alley: '순대골목', poleL: '청춘만남', poleR: '북적북적', pole2: '야시장', pole3: '입구', way: '순대골목 가는 길', banner: ['모바일 온누리상품권', '영등포 전통시장 10% 할인'], pollack: ['동태포', '대구포', '전문'], inn: ['아랑/여인숙', '반석/교회'], chicken: ['닭', '안양닭 오리 유통'], obok: ['탕', '전문', '오복맛집', '아침 식사됩니다'], arcade: ['영신상가', '남서울상가'], pane: ['순대국', '머리고기', '술국', '왕순대', '포장'], price: ['5,000', '10,000', '3,000', '7,000', '2,000', '1근', '1팩', '3개'], smoke: '금연' };
