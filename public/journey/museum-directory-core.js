import { validFacts, operator, amenities } from './museum-facilities.js';
import { directoryTerms, districtMatch } from './heritage-directory-core.js';

// These are words in published names, not a classification supplied by
// the register. Keep every applicable filter, including the fallback.
export const themes = [
  ['art', '미술과 갤러리', 'Art and galleries', /미술|갤러리|아트센터|아트뮤지엄|조각관/],
  ['history', '역사와 민속', 'History and folklore', /역사|유물|민속|선사|고고|유적|향토|고인돌/],
  ['science', '과학과 자연', 'Science and nature', /과학|천문|자연사|우주|공룡|곤충|화석|생태|지질/],
  ['memory', '기념과 추모', 'Memorials', /기념관|기념전시|기념박물관|추모관/],
  ['literature', '문학', 'Literature', /문학|시인기념관/],
  ['children', '어린이', 'Children', /어린이|아동/],
  ['other', '그 밖의 이름', 'Other names'],
];

export const sources = [
  ['경기', new URL('../data/museum-local/gg.json', import.meta.url)],
  ['강원', new URL('../data/museum-local/gw.json', import.meta.url)],
  ['충북', new URL('../data/museum-local/cb.json', import.meta.url)],
  ['충남', new URL('../data/museum-local/cn.json', import.meta.url)],
  ['전북', new URL('../data/museum-local/jb.json', import.meta.url)],
  ['전남', new URL('../data/museum-local/jn.json', import.meta.url)],
  ['경북', new URL('../data/museum-local/gb.json', import.meta.url)],
  ['경남', new URL('../data/museum-local/gn.json', import.meta.url)],
  ['제주', new URL('../data/museum-local/jj.json', import.meta.url)],
].map(([key,url])=>[key,null,url]);

export function themeMask(name) {
  const words = name.replace(/\s/g,'');
  let bits = 0;
  for (let i=0;i<themes.length-1;i++) {
    if (themes[i][3].test(words)) bits |= 1<<i;
  }
  return bits || 1<<(themes.length-1);
}

const fold = s=>s.normalize('NFC').toLowerCase().replace(/[\s'()-]/g,'');
const label = s=>typeof s==='string' && s.trim() && s.length<=72 && !/[<>\p{Cc}\p{Cf}]/u.test(s);

export function museumRows(data,province,position,toXZ,english) {
  if (data?.v!==1 || data.province!==province || !Array.isArray(data.rows) ||
      !data.rows.length || data.rows.length>180 ||
      (data.facts!==undefined && (!Array.isArray(data.facts) || data.facts.length!==data.rows.length ||
        !data.facts.every(validFacts)))) {
    globalThis.dispatchEvent?.(new Event('koop:skew'));
    throw Error('Unknown museum file');
  }
  const districts = new Map();
  const pins = new Set();
  const rows = data.rows.map((record,i)=>{
    if (!Array.isArray(record) || record.length!==4) throw Error('Unexpected museum row');
    const [district,name,lat,lon] = record;
    if (!label(name) || !label(district) || !/^[가-힣]+[시군]$/.test(district) ||
        !Number.isFinite(lat) || lat<=33 || lat>=39 || !Number.isFinite(lon) || lon<=124 || lon>=132) {
      throw Error('Invalid museum location');
    }
    const [x,z] = toXZ(lat,lon);
    const pin = Math.round(x)+','+Math.round(z);
    if (!Number.isFinite(x) || !Number.isFinite(z) || pins.has(pin)) throw Error('Invalid museum pin');
    pins.add(pin);
    let area = districts.get(district);
    if (!area) {
      const en = english(district);
      districts.set(district,area={name:district,en,search:fold(en)});
    }
    const en = english(name);
    return { name, en, area, facts:data.facts?.[i], x, z, distance:Math.hypot(x-position.x,z-position.z),
      mask:themeMask(name), search:fold(en), local:/[A-Za-z]/.test(name) ? fold(name) : null };
  });
  return rows.sort((a,b)=>a.distance-b.distance);
}

export function findMuseums(rows,{query='',district,theme,owner='',feature=''}={}) {
  if (owner!=='' && !/^[0-3]$/.test(owner) || feature!=='' && !/^[0-9]$/.test(feature)) return [];
  const terms = directoryTerms(query,true);
  const bit = theme ? themes.findIndex(t=>t[0]===theme) : -1;
  if (theme && bit<0) return [];
  return rows.filter(row=>{
    if (district && row.area.name!==district || theme && !(row.mask & (1<<bit))) return false;
    if (owner!=='' && (!row.facts || operator(row.facts)!==Number(owner))) return false;
    if (feature!=='' && (!row.facts || !(amenities(row.facts) & (1<<Number(feature))))) return false;
    for (const term of terms) {
      if (term.ranges) {
        if (!districtMatch(term,row.area.name,row.area.search,row.local ?? row.name)) return false;
      } else if (term.latin && /[가-힣]/.test(term.text)) {
        // Mixed-script titles such as 영월Y파크 need the original Latin letter.
        if (!row.local || (!row.local.includes(term.text) &&
            !districtMatch(term,row.area.name,null,row.local))) return false;
      } else if (!row.search.includes(term.text) && !row.area.search.includes(term.text) &&
                 !districtMatch(term,row.area.name,row.area.search,row.search)) return false;
    }
    return true;
  });
}
