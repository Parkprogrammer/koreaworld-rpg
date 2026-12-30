import { directoryTerms, districtMatch } from './heritage-directory-core.js';

const number = (n,min,max)=>Number.isSafeInteger(n) && n>=min && n<=max;
const count = (n,max)=>n===null || number(n,1,max);
const key = s=>/^[가-힣0-9]+$/.test(s) ? s : s.normalize('NFC').toLowerCase().replace(/[\s'()-]/g,'');

// Share accessors across a page. A Korean reader should not romanize the
// entire province just to compare seats. The rows own their cached spellings.
class LibraryLabel {
  constructor(name, translate) {
    this.name = name;
    this.translate = translate;
    this.english = this.koreanKey = this.englishKey = undefined;
  }
  get en() { return this.english ??= this.translate(this.name); }
  get local() { return this.koreanKey ??= key(this.name); }
  get search() { return this.englishKey ??= key(this.en); }
}

// Keep located rows separate from labels and inventory-only entries.
// Set up their fields together; translations still run only on demand.
class LocatedLibrary extends LibraryLabel {
  constructor(name,translate,area,x,z,date,seats,books,position) {
    super(name,translate);
    this.area = area;
    this.x = x;
    this.z = z;
    this.date = date;
    this.seats = seats;
    this.books = books;
    this.distance = Math.hypot(x-position.x,z-position.z);
  }
}

export function libraryRows(page,region,position,translate) {
  if (page?.v!==1 || page.region!==region || !Array.isArray(page.rows) ||
      !page.rows.length || page.rows.length>320) {
    globalThis.dispatchEvent?.(new Event('koop:skew'));
    throw Error('Unexpected library page');
  }
  const districts = new Map(), seen = new Set(), dates = new Set();
  return page.rows.map(record=>{
    if (!Array.isArray(record) || record.length!==7) throw Error('Unexpected library record');
    const [name,district,x,z,date,seats,books] = record;
    if (typeof name!=='string' || !name.trim() || name.length>80 || /[<>\p{Cc}\p{Cf}]/u.test(name) ||
        typeof district!=='string' || !/^[가-힣 ]{2,24}$/.test(district) ||
        !number(x,-250000,440000) || !number(z,-190000,515000) ||
        !count(seats,10000) || !count(books,10000000) || (!seats && !books)) throw Error('Invalid public library');
    const pin = x+','+z;
    if (seen.has(pin)) throw Error('Duplicate public library');
    seen.add(pin);
    // A municipal submission often gives the whole district the same date.
    if (!dates.has(date)) {
      if (typeof date!=='string' || !/^202[56]-\d\d-\d\d$/.test(date) ||
          new Date(date).toISOString().slice(0,10)!==date) throw Error('Invalid library date');
      dates.add(date);
    }
    let area = districts.get(district);
    if (!area) districts.set(district,area=new LibraryLabel(district,translate));
    return new LocatedLibrary(name,translate,area,x,z,date,seats,books,position);
  }).sort((a,b)=>a.distance-b.distance);
}

export function selectLibraries(rows,{query='',district='',seats=0,books=0,order='near'}={}) {
  const terms = directoryTerms(query,true);
  const list = rows.filter(row=>{
    if (district && row.area.name!==district || seats>row.seats || books>row.books) return false;
    return terms.every(term=>term.ranges
      ? districtMatch(term,row.area.local,null,row.local)
      : row.local.includes(term.text) || row.search.includes(term.text) ||
        row.area.search.includes(term.text) || districtMatch(term,row.area.local,row.area.search,row.search));
  });
  // Stable sorting keeps closer libraries first when register counts tie.
  if (order==='books' || order==='seats') list.sort((a,b)=>b[order]-a[order]);
  return list;
}

// Only the collections directory uses the yearbook. Transit and small-library
// clients still receive the original coordinate-bearing rows from libraryRows.
export function collectionRows(page,region,position,translate) {
  const rows = libraryRows(page,region,position,translate);
  const data = page.yearbook;
  if (data === undefined) return rows;
  if (data?.date!=='2026-01-01' || !Array.isArray(data.aliases) || !Array.isArray(data.holdings) ||
      data.aliases.length>14 || data.holdings.length>14) throw Error('Invalid yearbook edition');
  const label = value=>typeof value==='string' && value.trim() && value.length<=80 && !/[<>\p{Cc}\p{Cf}]/u.test(value);
  const names = new Set();
  for (const records of [data.aliases,data.holdings]) {
    const alias = records===data.aliases;
    for (const record of records) {
      if (!Array.isArray(record) || record.length!==(alias?3:4)) throw Error('Invalid yearbook row');
      const [district,title,value,books] = record;
      const name = alias ? value : title;
      const normalized = label(name) && key(name);
      if (typeof district!=='string' || !/^[가-힣]{1,8}군$/.test(district) ||
          !normalized || !label(title) || names.has(normalized)) throw Error('Invalid yearbook name');
      names.add(normalized);
      let found, area;
      for (const row of rows) {
        if (row.area.name!==district) continue;
        area = row.area;
        if (row.local===normalized) throw Error('Ambiguous yearbook name');
        if (alias && row.name===title) {
          if (found || row.alias || row.yearbook) throw Error('Ambiguous registered library');
          found = row;
        }
      }
      if (alias) {
        if (!found) throw Error('Missing registered library');
        found.alias = new LibraryLabel(name,translate);
      } else {
        if (!number(value,1,10000) || !number(books,1,10000000)) throw Error('Invalid yearbook counts');
        const row = new LibraryLabel(title,translate);
        row.area = area || new LibraryLabel(district,translate);
        row.yearbook = true;
        row.date = data.date;
        row.seats = value;
        row.books = books;
        // Leave unlocated records after the distance-sorted, verified pins.
        rows.push(row);
      }
    }
  }
  return rows;
}

export function selectCollections(rows,options={}) {
  const hits = selectLibraries(rows,options);
  if (hits.length || !options.query) return hits;
  const full = key(options.query);
  return rows.filter(row=>row.alias?.local===full && (!options.district || row.area.name===options.district) &&
    !(options.seats>row.seats || options.books>row.books));
}
