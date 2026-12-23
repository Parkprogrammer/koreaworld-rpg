// Daejeon Dunsan civic centre. Outlines and headings come from the mapped buildings, heights and floors from public records.
// Run: node scripts/regional-landmarks/chungcheong/daejeon-civic.mjs [id ...]
import { createHeritageBuilder } from '../../lib/heritage-park-kit.mjs';
import { GLASS, LIT, rect, prism, parapet, windowsAll, letters, stairs, flagpole, finishSite } from '../../lib/modern-kit.mjs';

const only = process.argv.slice(2), sites = {};

// City hall: two 21 storey slabs side by side, joined by a recessed glass core and a bridge at the top, on a low podium.
sites['civic-daejeon-city-hall'] = async () => {
  const b = createHeritageBuilder({ seed: 11, emissive: [.72, .6, .38], waterOpts: { rough: .16, metal: .35 } });
  const wall = '#c9c5bb', shade = '#a9a69e', glass = '#43606f';
  prism(b, rect(-66, 66, -27, 27), -5, 8.6, wall, { roofHex: '#8f938f' });
  windowsAll(b, rect(-66, 66, -27, 27), { y0: .4, floors: 2, fh: 4.1, bay: 4, style: 'ribbon', sill: .6, head: .7, glass, frame: shade, lit: .45 });
  parapet(b, rect(-66, 66, -27, 27), 8.6, 1, wall);
  for (const s of [-1, 1]) {
    const P = rect(...(s < 0 ? [-52, -11] : [11, 52]), -12, 12);
    prism(b, P, 8.6, 86, wall, { roofHex: '#8b8f8d' });
    windowsAll(b, P, { y0: 9, floors: 19, fh: 4, bay: 3.4, style: 'ribbon', sill: 1, head: .7, glass, frame: shade, lit: .3 });
    parapet(b, P, 86, 1.6, shade);
    prism(b, rect(s * 31 - 9, s * 31 + 9, -6, 6), 86, 90.5, shade);
  }
  const core = rect(-11, 11, -8, 8);
  prism(b, core, 8.6, 78, '#5d7480', { bucket: GLASS });
  windowsAll(b, core, { y0: 9, floors: 17, fh: 4, bay: 2.7, style: 'curtain', glass, frame: '#d9dcdd', lit: .5 });
  prism(b, rect(-11, 11, -10, 10), 78, 86, shade, { bottom: true });
  letters(b, '대전광역시', { y: 79.8, z: 10, h: 3.4, bucket: LIT, hex: '#eef0f0', depth: .3 });
  prism(b, rect(-13, 13, 27, 34), 5.6, 6.6, shade, { bottom: true });
  for (const x of [-11, -4, 4, 11]) prism(b, rect(x - .4, x + .4, 32, 32.8), -2, 5.6, wall, { top: false });
  stairs(b, -13, 13, 34, 0, .8, '#b8b4aa');
  for (let i = 0; i < 5; i++) flagpole(b, -24 + i * 2.6, 38, 12, ['#f4f4f2', '#dfe8f4', '#f4f4f2', '#cfe5d4', '#f4f4f2'][i]);
  await finishSite(b, { group: 'daejeon-civic', id: 'civic-daejeon-city-hall', name: '대전광역시청', en: 'Daejeon Metropolitan City Hall', gu: '대전 서구', enGu: 'Seo-gu, Daejeon',
    lat: 36.350415, lon: 127.385031, ry: 0, footprint: rect(-70, 70, -32, 36), coll: [[-66, 66, -27, 27, 8.6], [-52, 52, -12, 12, 86]], notes: 'Outline and heading from the mapped building. 21 storeys above ground (public record). Height, bay widths, podium, colours, roof plant, entrance canopy and night lighting are estimates. Hand-drawn lettering, no imagery or logos.' });
};

for (const [id, f] of Object.entries(sites)) if (!only.length || only.includes(id)) await f();
