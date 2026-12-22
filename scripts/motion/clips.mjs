// What to cut from which recording. Ordinary gait comes from CMU takes at real street speeds. A 100STYLE
// style is added on top as its difference from that actor's own neutral walk, at the same moment of the step.
// The styles are acted strongly, so most people get a share of one (the shares are choices, not measurements).
// `arms` takes the arms from the style as they are, for walks where they hold something ('head': with the head bent to it).
const W = { even: '035/35_01', easy: '007/07_01', long: '038/38_01', quick: '039/39_01', fast: '008/08_03', slow: '012/12_01', amble: '049/49_01', light: '016/16_31' };
const walk = (name, base, add = {}, meta) => ({ name, base: W[base], add, move: 'FW', ...meta });
export const WALKS = [
  walk('plain', 'even'), walk('plain2', 'easy'), walk('plain3', 'long'), walk('plain4', 'light'),
  walk('reserved', 'even', { ArmsBySide: .5 }), walk('lively', 'easy', { Elated: .35 }), walk('brisk', 'quick'), walk('power', 'fast', { March: .2 }),
  walk('pocket', 'even', { HandsInPockets: 1 }, { arms: 1 }), walk('shuffle', 'amble', { Old: .45 }), walk('swagger', 'long', { SwingShoulders: .4 }), walk('kid', 'light', { Elated: .5 }),
  walk('call', 'even', { OnPhoneLeft: 1 }, { arms: 'head' }), walk('callR', 'light', { OnPhoneRight: 1 }, { arms: 'head' }), walk('screen', 'slow', {}, { hold: 'screen' }),
  walk('stroll', 'slow', { LeanBack: .15 }), walk('low', 'slow', { Depressed: .5 }), walk('heavy', 'even', { Heavyset: .5 }), walk('tired', 'slow', { Depressed: .25, BentForward: .2 }),
  walk('behind', 'slow', { ArmsBehindBack: 1 }, { arms: 1 }), walk('narrow', 'light', { CrossOver: .25 }), walk('proud', 'long', { Proud: .5 }),
  walk('old', 'amble', { Old: .8 }), walk('caneR', 'amble', { WalkingStickRight: .8 }, { arms: 1 }), walk('caneL', 'amble', { WalkingStickLeft: .8 }, { arms: 1 }),
  walk('tipsy', 'slow', { Drunk: .5 }), walk('folded', 'even', { ArmsFolded: 1 }, { arms: 1 }), walk('angry', 'quick', { Angry: .5 }),
];
const run = (name, base, add = {}, rightSteps) => ({ name, base, add, move: 'FR', rightSteps });
export const RUNS = [run('jog', '002/02_03'), run('run', '035/35_17'), run('sprint', '016/16_46', {}, [6, 46]), run('runKid', '002/02_03', { Elated: .5 })];

const st = (name, style, meta) => ({ name, style, meta }), cm = (name, file, from, to, meta) => ({ name, cmu: file, from, to, meta });
export const STILLS = [
  st('stand', 'Neutral'), st('standPocket', 'HandsInPockets'), st('standBehind', 'ArmsBehindBack'), st('standFolded', 'ArmsFolded'), st('standHips', 'Akimbo'),
  st('standCall', 'OnPhoneLeft'), st('standCallR', 'OnPhoneRight'), st('standOld', 'Old'), st('standLow', 'Depressed'), st('standProud', 'Proud'),
  st('standScreen', 'Neutral', { hold: 'screen' }), st('standCaneR', 'WalkingStickRight'),
  cm('wait', '040/40_10', 0, 20, { min: 4, max: 9, steps: 1 }), cm('waitHips', '040/40_10', 20, 52, { min: 4, max: 9, steps: 1 }), cm('look', '040/40_11', 0, 25, { min: 4, max: 9, steps: 1 }),
  // stage-sized gestures and a wide stance, so they are eased towards the quiet standing pose
  cm('talk', '019/19_08', 0, 9, { calm: .4 }), cm('talk2', '019/19_08', 8, 17.4, { calm: .45 }), cm('listen', '018/18_08', 0, 17.4, { calm: .55 }),
  cm('sit', '014/14_30', 2.6, 5.4, { min: 1.8 }), cm('sitBack', '114/114_05', 0, 4.2, { min: 2.5 }),
  cm('sitChin', '014/14_30', 18, 20.8, { min: 1.8 }), cm('sitTalk', '019/19_12', 4, 9.6, { min: 2.5 }), cm('sitScreen', '014/14_30', 2.6, 5.4, { min: 1.8, hold: 'screen' }),
];
// Played once, cut at frames of the 60 fps take.
export const ONCE = [
  { name: 'turnL', cmu: '069/69_17', cut: [40, 140] }, { name: 'turnR', cmu: '069/69_18', cut: [58, 156] },
  { name: 'sitDown', cmu: '143/143_18', cut: [45, 120] }, { name: 'standUp', cmu: '143/143_18', cut: [130, 185] },
];
