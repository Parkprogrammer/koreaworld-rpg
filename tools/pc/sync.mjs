// Development builds only. No ports, networking, user profiles or writes to
// the live web client. A receipt is valid for one local set of build outputs.
import { createHash, randomUUID } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { closeSync, existsSync, lstatSync, mkdirSync, openSync, readFileSync,
  readdirSync, readSync, renameSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { python } from '../../scripts/lib/python.mjs';

const root=fileURLToPath(new URL('../../',import.meta.url));
const shared=['src','public','data','world.json','package.json','package-lock.json','scripts/lib'];
const art=['tools/pc','out/pc/detail','out/pc/ultra','out/pc/actors'];
const targets={
  web:{ task:'pc:world', extra:['index.html','vite.config.js','scripts','tools/pc/world/archive.py'],
    output:['out/pc-world/World.zip','out/pc-world/Contents.json'] },
  unreal:{ task:'pc:atlas', extra:art, output:['out/pc-ue/Unreal','out/pc-ue/simulation','out/pc-ue/data'] },
  godot:{ task:'pc:native', extra:art, output:['out/pc-native'] }
};
const block=Buffer.allocUnsafe(1024*1024);
const version=1;
function digest(file) {
  const fd=openSync(file,'r'), hash=createHash('sha256');
  try {
    let n;
    while ((n=readSync(fd,block,0,block.length,null))) hash.update(block.subarray(0,n));
    return hash.digest('hex');
  } finally {closeSync(fd);}
}
function fingerprint(folder,relative,cache=new Map()) {
  if (cache.has(relative)) return cache.get(relative);
  const file=join(folder,relative);
  const stat=lstatSync(file,{throwIfNoEntry:false});
  if (!stat) return null;
  if (stat.isSymbolicLink()) throw Error('Unexpected linked input '+relative);
  if (stat.isFile()) return digest(file);
  if (!stat.isDirectory()) throw Error('Unexpected input '+relative);
  const hash=createHash('sha256');
  for (const name of readdirSync(file).sort()) {
    if (['.DS_Store','.godot','__pycache__'].includes(name)) continue;
    const child=relative+'/'+name;
    hash.update(JSON.stringify([name,fingerprint(folder,child,cache)]));
  }
  const value=hash.digest('hex');
  cache.set(relative,value);
  return value;
}
const record=(folder,files,cache)=>Object.fromEntries(files.map(k=>[k,fingerprint(folder,k,cache)]));
const changed=(prev,next)=>Object.keys(next).filter(k=>next[k]!==prev?.[k]);
function sources(folder,name,cache) {
  const inputs=record(folder,[...shared,...targets[name].extra],cache);
  for (const [path,value] of Object.entries(inputs))
    if (value===null && !path.startsWith('out/pc/')) throw Error('Missing input '+path);
  return { ...inputs,node:process.versions.node,platform:process.platform,arch:process.arch };
}
function products(folder,name) {
  return record(folder,targets[name].output);
}
function receipt(folder,name) {
  return join(folder,'out','pc-sync',name+'.json');
}
function readReceipt(folder,name) {
  try {
    const row=JSON.parse(readFileSync(receipt(folder,name),'utf8'));
    return row.version===version && row.target===name ? row:null;
  } catch (error) {
    if (error.code==='ENOENT' || error instanceof SyntaxError) return null;
    throw error;
  }
}
function writeReceipt(folder,name,source,output) {
  const path=receipt(folder,name), temp=path+'.'+randomUUID();
  mkdirSync(dirname(path),{recursive:true});
  writeFileSync(temp,JSON.stringify({version,target:name,source,output},null,2)+'\n',{flag:'wx'});
  try {renameSync(temp,path);}
  finally {if (existsSync(temp)) unlinkSync(temp);}
}

export function checkRules(folder,name) {
  const directory=name==='unreal'?'pc-ue':'pc-native';
  const files=JSON.parse(readFileSync(join(folder,'tools/pc/runtime-files.json')));
  for(const path of files) {
    if (!/^(?:world\.json|(?:src|tools\/pc|public)\/(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_.-]+\.(?:js|mjs|json|bin))$/.test(path))
      throw Error('Unexpected module in runtime-files.json');
    const copy=join(folder,'out',directory,'simulation',path);
    if (!existsSync(copy) || digest(copy)!==digest(join(folder,path)))
      throw Error('Staged rule differs from source '+path);
  }
  return files.length;
}

function execute(folder,command,args) {
  const p=spawnSync(command,args,{cwd:folder,stdio:'inherit'});
  if (p.error) throw p.error;
  if (p.status!==0) throw Error('Build or verification failed for '+args.at(-1));
}
function build(folder,name) {
  const task=targets[name].task;
  if (process.env.npm_execpath) execute(folder,process.execPath,[process.env.npm_execpath,'run',task]);
  else execute(folder,'npm',['run',task]);
  if (name==='unreal') execute(folder,python,
    ['-B','apps/unreal/BuildTools/prepare.py','verify']);
}

// A build in another terminal or a new checkout must not make a stale
// output appear current. Check the same inputs again before accepting.
export function synchronize({folder=root,requested=['web','unreal'],check=false,force=false,
                             run=build,log=console.log}={}) {
  if (!requested.length || requested.some(k=>!Object.hasOwn(targets,k)) || check && force)
    throw Error('Choose web, unreal or godot, and either --check or --force');
  const cache=new Map(), results=[];
  const selected=[...new Set(requested)];
  const plans=selected.map(name=>({name,source:sources(folder,name,cache)}));
  for (const {name,source} of plans) {
    const last=readReceipt(folder,name);
    const reasons=!last?['first build']:changed(last.source,source);
    if (!reasons.length) reasons.push(...changed(last.output,products(folder,name)));
    if (force) reasons.push('requested');
    // Keep environment-specific builds isolated without reading or storing secrets.
    if (name==='web' && (readdirSync(folder).some(k=>/^\.env($|\.)/.test(k)) ||
        Object.keys(process.env).some(k=>/^(VITE_|SPLIT_R2_ASSETS$)/.test(k))))
      reasons.push('local environment (uncached)');
    let status='current';
    if (reasons.length) {
      log(name+' 갱신 필요 / needs refresh ('+reasons.join(', ')+')');
      if (check) status='stale';
      else {
        run(folder,name);
        const output=products(folder,name);
        if (Object.values(output).some(v=>v===null)) throw Error('Incomplete output for '+name);
        if (name!=='web') checkRules(folder,name);
        if (changed(source,sources(folder,name)).length) throw Error('Inputs changed during '+name+' build, run again');
        writeReceipt(folder,name,source,output);
        status='refreshed';
      }
    } else if (name!=='web') checkRules(folder,name);
    results.push({name,status,reasons});
    if (status!=='stale') log(name+(status==='current'?' 최신 / current':' 갱신 완료 / refreshed'));
  }
  return results;
}

if (process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  const {values}=parseArgs({options:{ target:{type:'string',multiple:true},check:{type:'boolean'},force:{type:'boolean'} }});
  const results=synchronize({requested:values.target,check:values.check,force:values.force});
  if (results.some(item=>item.status==='stale')) process.exitCode=1;
}
