// Developer audit of game storage names. Never request a profile directory,
// contents of storage, or runtime strings not known from the repository.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseSync } from 'vite';
import { SCOPE,STORE } from '../../public/god/body.js';
import { ACTIVE,RESUME } from './life-state.mjs';
import { slotKeys } from './world/progress.mjs';

const settings={
  interface:['koop.app','koreaJourneyToasts','koreaworld.lighting.v1',
    'seoulworld.lang.v1','seoulworld.ui.v1','seoulworld_recent_tp_v1','seoulworld.lastpos.v1',
    'seoulworld-rpg.dock.v1','seoulworld-rpg.soundtrack.v1','seoulworld-rpg:hi25',
    'seoulworld-rpg:drive-control','seoulworld-rpg.population.v1','seoulworld-rpg.ci.aim'],
  connection:['nationsim','minds','univ.passport.v1','seoulsim.nim.key.llm',
    'seoulworld-rpg.online.v1','seoulworld-rpg.ai-oracle.cfg.v1',
    'seoulworld-rpg.ai-oracle.sec.v1','seoulworld-rpg.twin.v1','seoulworld-rpg.share.v1'],
  private:['seoulworld-rpg.playlog.v1','seoulworld-rpg.psych.v2','seoulworld-rpg.who.v1'],
  cache:['seoulworld-rpg.feed.v1','seoulworld-rpg.news']
};
const local=new Map(Object.entries(settings).flatMap(([reason,names])=>names.map(key=>[key,reason])));
export const reviewed=Object.freeze([...new Set([...slotKeys,...local.keys()])].sort());
// Runs only on a disposable local page. Return numeric positions and a
// count. Neither unrecognised identifiers nor any stored values leave it.
export function sampleStorageNames({origin,keys}) {
  if (location.origin!==origin || location.hostname!=='127.0.0.1') throw Error('Expected a local game page');
  const ids=[];
  let unknown=0;
  for (let i=0;i<localStorage.length;i++) {
    const id=keys.indexOf(localStorage.key(i));
    if (id>=0) ids.push(id);
    else unknown++;
  }
  return {ids,unknown};
}
const prefix=/^(?:seoulworld(?:-rpg)?[._:]|seoulsim\.nim\.key\.|koreaCityStamps)/;
const serial=/^[\w.:-]{1,120}$/;
const literal=node=>node?.type==='Literal' && typeof node.value==='string' ? node.value :
  node?.type==='TemplateLiteral' && !node.expressions.length ? node.quasis[0].value.cooked : null;
const field=node=>node?.computed?literal(node.property):node?.property?.name;

// A literal, or a variable with one distinct string initializer in this file.
// Report unresolved storage operations separately. This is evidence for
// review, never authority to add a new key to a save.
export function discover(file,code,npcKey) {
  const names=new Set(),bindings=new Map(),calls=[],expressions=[];
  if (!/localStorage|[gs]etItem|removeItem|[ls][dv]J\(|seoulworld|seoulsim|koreaCityStamps/.test(code))
    return {names,unresolved:0};
  const {program,errors}=parseSync(file,code);
  if (errors.length) throw Error('Storage scan failed in '+file);
  const queue=[program];
  while (queue.length) {
    const node=queue.pop();
    const value=literal(node);
    if (value && prefix.test(value) && serial.test(value)) names.add(value);
    if (node.type==='VariableDeclarator' && node.id.type==='Identifier') {
      const name=node.id.name,init=literal(node.init);
      bindings.set(name,!bindings.has(name)||bindings.get(name)===init ? init : null);
    }
    if (node.type==='BinaryExpression' && node.operator==='+' && node.left.type==='Identifier' &&
        literal(node.right)) expressions.push(node);
    if (node.type==='MemberExpression' && node.computed && node.object.name==='localStorage')
      calls.push(node.property);
    if (node.type==='CallExpression') {
      const method=field(node.callee);
      if (['getItem','setItem','removeItem'].includes(method) &&
          node.callee.object?.name!=='sessionStorage' && field(node.callee.object)!=='sessionStorage')
        calls.push(node.arguments[0]);
    }
    for (const child of Object.values(node)) {
      if (Array.isArray(child)) {
        for (const item of child) if (item?.type) queue.push(item);
      } else if (child?.type) queue.push(child);
    }
  }
  // Two common patterns are a suffix on a local base key and an NPC
  // suffix on the shared manifest's prefix. Keep the source of each use.
  for (const node of expressions) {
    const base=node.left.name==='KEY' && file.startsWith('public/npc/')?npcKey:bindings.get(node.left.name);
    const name=base+literal(node.right);
    if (base && prefix.test(name) && serial.test(name)) names.add(name);
  }
  let unresolved=0;
  for (const arg of calls) {
    const value=literal(arg)??(arg?.type==='Identifier'?bindings.get(arg.name):null);
    if (value && serial.test(value)) names.add(value);
    else unresolved++;
  }
  return {names,unresolved};
}

function owner(key) {
  if (local.has(key)) {
    if (slotKeys.includes(key)) throw Error('Device-only key in portable storage');
    return local.get(key);
  }
  if (!slotKeys.includes(key)) return 'review';
  if (Object.hasOwn(SCOPE,key)) return SCOPE[key]==='*'?'citizen':'mixed';
  return [STORE,ACTIVE,RESUME].includes(key)?'citizen':'player';
}

export function storageIndex(root,files,samples) {
  const paths=new Map(),computed=[];
  const add=(name,path)=>{
    if (!paths.has(name)) paths.set(name,new Set());
    paths.get(name).add(path);
  };
  const read=file=>readFileSync(join(root,file),'utf8');
  const npcKey=JSON.parse(read('public/data/streamer-shaders.json')).ui.npc.id[0];
  const scan=(name,file,code)=>{
    const {names,unresolved}=discover(name,code,npcKey);
    for (const key of names) add(key,file);
    if (unresolved) computed.push({file,unresolved});
  };
  for (const path of files) scan(path,path,read(path));
  for (const [,attrs,body] of read('index.html').matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/ig)) {
    if (!/type\s*=\s*['"](?:application\/json|importmap)/i.test(attrs)) scan('entry.js','index.html',body);
  }
  for (const path of ['data/streamer-shaders.json','data/avatar-meta.json','data/quests-catalog.json','data/npc/templates.json']) {
    const file='public/'+path;
    JSON.parse(read(file),(_,v)=>{
      if (typeof v==='string' && prefix.test(v) && serial.test(v)) add(v,file);
      return v;
    });
  }
  for (const key of slotKeys) if (!paths.has(key)) paths.set(key,new Set());
  const rows=[...paths.keys()].sort().map(key=>({key,owner:owner(key),sources:[...paths.get(key)].sort()}));
  const total={portable:slotKeys.length,review:rows.filter(row=>row.owner==='review').length,
    device:rows.filter(row=>local.has(row.key)).length,unresolved:computed.reduce((n,r)=>n+r.unresolved,0)};
  if (samples) {
    for (const row of rows) {
      const index=reviewed.indexOf(row.key);
      row.present=samples.filter(s=>s.ids.includes(index)).map(s=>s.phase);
    }
    total.seen=rows.filter(r=>r.present.length).length;
    total.maxUnknown=Math.max(0,...samples.map(s=>s.unknown));
  }
  return {total,rows,computed};
}

export function storageChanges(before,after) {
  if (!before?.rows || !after?.rows) return [];
  const rows=data=>new Map(data.rows.map(row=>{
    if (typeof row.key!=='string' || !serial.test(row.key) ||
        typeof row.owner!=='string' || !/^[a-z]{1,24}$/.test(row.owner) ||
        !Array.isArray(row.sources)) throw Error('Invalid storage inventory');
    return [row.key,row];
  }));
  const a=rows(before),b=rows(after);
  const changes=[];
  for (const key of [...new Set([...a.keys(),...b.keys()])].sort()) {
    const old=a.get(key),next=b.get(key);
    if (old?.owner!==next?.owner || !!old.sources.length!==!!next.sources.length)
      changes.push({key,from:old?.owner,to:next?.owner,sourceLost:!!old?.sources.length && !next?.sources.length});
  }
  return changes;
}
