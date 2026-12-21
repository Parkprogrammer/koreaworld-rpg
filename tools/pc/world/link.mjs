// Optional second viewport for a local copy of the shipped game. Normal
// browsing and the live site never run this module or the native input path.
import { randomInt } from 'node:crypto';
import { mkdtempSync, mkdirSync, readFileSync, statSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import { parseArgs } from 'node:util';
import { setTimeout as delay } from 'node:timers/promises';
import { playGame } from './session.mjs';
import { launchLocal } from './checkpoint.mjs';
import { openSlot } from './slots.mjs';
import { worldFrame } from './frame.mjs';
import { buildRegion, bundle } from './region.mjs';
import { installRooms, readRoom } from './rooms.mjs';
import { validTile } from './terrain.mjs';
import { encodeFrame, inputState, publish } from './protocol.mjs';

// Nearest first. A jump discards any queued work for the old destination.
// Cache completed map tiles only for the lifetime of this private session.
export function regionQueue(folder, build = buildRegion, radius = 1) {
  if (!Number.isSafeInteger(radius) || radius < 0 || radius > 1000) throw Error('Invalid region radius');
  let desired = [], stopped = false, running, centre, priority;
  const ready = new Map();
  function update(frame) {
    if (stopped) return;
    const [tx,tz] = frame.tile, [x,,z] = frame.player.position;
    const key = tx+'_'+tz, cell = Math.floor(x/125)+','+Math.floor(z/125);
    // No sort per rendered frame. Only reprioritise a pending queue when
    // approaching a different edge of the current tile.
    if (centre === key && (!running || cell === priority)) return running;
    centre = key;
    priority = cell;
    desired = [];
    for (let i = -radius; i <= radius; ++i) for (let j = -radius; j <= radius; ++j) {
      const a = tx+i, b = tz+j, id = a+'_'+b;
      if (!validTile(a,b)) continue;
      const d = Math.hypot(500+i*1000-x,500+j*1000-z);
      desired.push({ a,b,id,d: i || j ? d : -1 });
    }
    desired.sort((a,b) => a.d-b.d);
    for (const { id } of desired) if (ready.has(id)) ready.set(id,Date.now());
    if (!running) running = drain().finally(() => { running = null; });
    return running;
  }
  async function drain() {
    while (!stopped) {
      const next = desired.find(e => !ready.has(e.id));
      if (!next) return;
      const { a,b,id } = next;
      await build(a,b,folder);
      ready.set(id,Date.now());
      // Drop only exact files created in this session. A return visit
      // regenerates them from the same source, with no movement boundary.
      const budget = Math.max(18, 2*desired.length);
      if (ready.size > budget) {
        const oldest = [...ready].filter(([k]) => !desired.some(e => e.id === k)).sort((x,y) => x[1]-y[1])[0];
        if (oldest) {
          for (const ext of ['.json','.kwr']) rmSync(join(folder, oldest[0]+ext), { force: true });
          ready.delete(oldest[0]);
        }
      }
    }
  }
  return { update, ready, async stop() { stopped = true; await running; } };
}

export function connect(page, folder, queue) {
  const session = randomInt(1,0xffffffff);
  const input = join(folder, 'Keys.kwi'), output = join(folder, 'Latest.kwf');
  const receive = inputState(session, async (code,down) => {
    // Dispatch only to the game's event target. Never control the OS or
    // browser shortcuts, type into forms, or inject commands into other sites.
    await page.evaluate(([code,down]) => {
      const g = window.__game;
      if (!g || down && (document.activeElement?.matches('input,textarea,select,[contenteditable]') ||
          document.body.classList.contains('ui-modal'))) return;
      window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code,
        key: code.startsWith('Key') ? code.slice(3).toLowerCase() : code.replace('Left',''),
        shiftKey: g.keys.has('ShiftLeft'), ctrlKey: g.keys.has('ControlLeft'), cancelable: true }));
    }, [code,down]);
  }, async (dx,dy) => {
    await page.evaluate(([x,y]) => {
      const canvas = window.__game?.renderer.domElement;
      if (!canvas || document.pointerLockElement ||
          document.activeElement?.matches('input,textarea,select,[contenteditable]') ||
          document.body.classList.contains('ui-modal')) return;
      // Exercise the same camera drag, sensitivity and invert-Y settings.
      canvas.dispatchEvent(new MouseEvent('mousedown',{ buttons: 1 }));
      window.dispatchEvent(new MouseEvent('mousemove',{ buttons: 1, clientX: x, clientY: y }));
      window.dispatchEvent(new MouseEvent('mouseup'));
    }, [dx,dy]);
  });
  let serial = 0, past = -1, fault, pending, indoor = 0, installed = false;
  async function tick(force = false) {
    if (fault) throw fault;
    let bytes;
    try {
      if (statSync(input).size === 24) bytes = readFileSync(input);
    } catch (e) { if (!['ENOENT','EBUSY','EACCES'].includes(e.code)) throw e; }
    const frame = await page.evaluate(worldFrame);
    if (frame && !installed) {
      await page.evaluate(installRooms);
      installed = true;
    }
    const entering = !!frame?.player.inside;
    const newSample = force || frame && (frame.frame !== past || entering !== !!indoor);
    let ready = !!frame;
    if (newSample && entering) {
      const data = await page.evaluate(readRoom,[...frame.tile,indoor]);
      if (data) {
        if (data.mesh) {
          const bytes = bundle(...frame.tile,[{ kind:'prop', bytes:Buffer.from(data.mesh,'base64') }]);
          publish(join(folder,'Room_'+data.room.serial+'.kwr'),bytes);
          // Keep one prior generation for a slower reader. The session
          // directory is private and is discarded at disconnect.
          if (data.room.serial > 2)
            rmSync(join(folder,'Room_'+(data.room.serial-2)+'.kwr'),{ force:true });
        }
        indoor = data.room.serial;
        frame.room = data.room;
        frame.actors = [];
      } else ready = false;
    } else if (!entering) indoor = 0;
    // Release movement even when a modal has paused the simulation. The
    // primary client owns home and shop interactions and modal decisions.
    await receive(bytes, performance.now(), ready && !frame.controlsBlocked && (!entering || !!indoor));
    if (!ready || !newSample) return null;
    past = frame.frame;
    publish(output, encodeFrame(frame,session,++serial));
    const work = !frame.player.inside && queue.update(frame);
    if (work && work !== pending) {
      pending = work;
      work.catch(e => { fault = e; });
    }
    return frame;
  }
  return { tick, session, release: () => receive(null, Infinity) };
}

export async function run(args=process.argv.slice(2)) {
  const { values: { pack, built, editor, radius, web, slot } } = parseArgs({ args, options: { pack: { type:'string' }, built:{type:'boolean'},
    web:{type:'boolean'},slot:{type:'string'},
    editor: { type:'string' }, radius: { type:'string', default:'1' } } });
  if (web && editor) throw Error('Choose web or the Unreal link');
  if (pack!==undefined && slot!==undefined) throw Error('Slots require the local build');
  if (!/^\d{1,4}$/.test(radius) || +radius > 1000) throw Error('Use a radius in kilometres within the atlas');
  if (editor && (!/^UnrealEditor(\.exe)?$/.test(basename(editor)) || !statSync(editor).isFile()))
    throw Error('Pass the path to UnrealEditor');
  const save=slot===undefined ? undefined : await openSlot(slot);
  const { url,close } = await playGame({pack,built});
  const folder = mkdtempSync(join(tmpdir(), 'KO-OP-'));
  const regions = join(folder,'Regions');
  mkdirSync(regions);
  let browser, native, stream, done = false, fault,session;
  const queue = regionQueue(regions,buildRegion,Number(radius));
  function stop() { done = true; }
  process.once('SIGINT',stop);
  process.once('SIGTERM',stop);
  try {
    const { chromium } = await import('playwright');
    browser = await chromium.launch({ headless: false, executablePath: process.env.CHROME_PATH || undefined,
      args: ['--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows'] });
    session=await launchLocal(browser,url,save);
    const {page}=session;
    page.once('close',stop);
    await page.goto(session.start, { waitUntil:'domcontentloaded' });
    if (save) console.log('로컬 인물 저장 / Local life slot',slot);
    if (!web) console.log('로컬 임시 세션 / Local temporary session', folder);
    console.log('게임을 시작하세요. / Start the game in the local window.');
    if (!web) stream = connect(page,folder,queue);
    if (editor) {
      const project = fileURLToPath(new URL('../../../apps/unreal/KOOPWorld.uproject', import.meta.url));
      native = spawn(resolve(editor), [project,'-game','-KoopLink','-windowed'], {
        env: { ...process.env, KOOP_LINK: folder, KOOP_RADIUS: String(Number(radius)) }, stdio: 'inherit' });
      native.once('error',e => { fault = e; stop(); });
      native.once('exit',code => { if (code) fault = Error('Unreal exited ' + code); stop(); });
    }
    while (!done) {
      const start = performance.now();
      if (!page.url().startsWith(url)) throw Error('Leaving the local game closes the link');
      await stream?.tick();
      await delay(web?250:Math.max(1, 1000/60 - (performance.now()-start)));
    }
    if (fault) throw fault;
  } catch (e) {
    if (!done || fault) throw e;
  } finally {
    if (native?.exitCode === null) native.kill();
    await stream?.release().catch(() => {});
    let saveError;
    try { await session?.finish(); }
    catch (error) { saveError=error; }
    await browser?.close().catch(() => {});
    await close();
    await queue.stop().catch(() => {});
    rmSync(folder, { recursive: true, force: true, maxRetries: 3 });
    if (saveError) throw saveError;
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await run();
