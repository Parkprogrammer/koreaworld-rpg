// The game is held at its start screen. The live streamer and minimap run
// without the clock, the citizen simulation or the WebGL render loop.
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

export const views = { pc: [1280, 720, false], mobile: [390, 844, true], landscape: [844, 390, true] };

export async function run({ page, url, device, side, capture }) {
  const target = new URL(url);
  target.searchParams.set('lang', process.env.RADAR_LANG || 'ko');
  target.searchParams.set('npc', '0');
  await page.goto(target.href, { waitUntil: 'domcontentloaded', timeout: 120000 });
  await page.waitForFunction(() => window.__game && document.getElementById('start')?.style.display === 'block', null, { timeout: 150000 });
  await page.evaluate(async touch => {
    const g = window.__game;
    await g.ensureAll();
    g.tick(3, 1/60);
    window.previewLife = {};
    const { install } = await import(new URL('npc/goal-pin.js', document.baseURI).href);
    install({ npc: { life: window.previewLife } });
    const { mount } = await import(new URL('ui/exploration.js',document.baseURI).href);
    mount(g, () => g.ensureNpc());
    document.body.classList.toggle('mb-touch', touch);
    document.getElementById('loading').style.display = 'none';
    await document.fonts.ready;
  }, views[device][2]);
  const scenarios = [
    ['venture', -3908.43, 10473.4, 2.22, 'walk'],
    ['gangnam', 4376.57, 7605.62, 0, 'walk'],
    ['yeouido', -4557.814, 4472.949, 0.62, 'walk'],
    ['walking', -4557.814, 4472.949, 0.43, 'walk'],
    ['bearings', -4557.814, 4472.949, 0.4, 'drive'],
    ['flight', -4557.814, 4472.949, 0.25, 'fly'],
  ];
  let prev;
  for (const [name, x, z, angle, mode] of scenarios) {
    if (target.searchParams.get('lang') === 'en' && name !== 'venture') continue;
    if (prev !== x) {
      const settled = await page.evaluate(async ([x,z]) => {
        const g = window.__game;
        g.setMode('walk');
        await g.teleport(x,z);
        const ok = await g.settleScene(55000);
        g.tick(2, 1/60);
        return ok;
      }, [x,z]);
      if (!settled) throw Error('Geometry missing at ' + name);
      prev = x;
    }
    const data = await page.evaluate(async ({name,x,z,angle,mode}) => {
      const g = window.__game, m = g.map, life = window.previewLife;
      const walking = name === 'walking';
      const pos = walking ? {x:x-98,z:z+98} : name === 'yeouido' ? {x:x-74*Math.cos(angle),z:z-74*Math.sin(angle)} : {x,z};
      const state = {...g.st, pos, mode, camYaw:angle, yaw:angle+Math.PI, miniUp:false, seat:null};
      // Fixed targets on a common bearing expose icon and caption collisions.
      const north = distance => ({x,z:z-distance});
      const crowded = name === 'bearings';
      m.mission = () => crowded ? north(990) : null;
      m.phoneGoal = name === 'yeouido' ? {x,z} : crowded ? north(1600) : null;
      if (walking) {
        const { plan } = await import(new URL('nav/nav.js', document.baseURI).href);
        const trip = await plan(g,pos.x,pos.z,x,z,{goalR:4,cache:false});
        if (!trip.ok || trip.pts.length < 2) throw Error('Missing pedestrian route');
        m.phoneGoal = {x,z};
        m.walkRoute = () => ({pts:trip.pts, i:1});
        m.moving = goal => goal === m.phoneGoal;
      } else {
        m.walkRoute = () => null;
        m.moving = () => false;
      }
      m.dest = crowded ? north(2600) : null;
      life.pin = crowded ? {...north(3200), via:north(550)} : null;
      // Wait for the off-thread map painter to deliver the new scale.
      const canvas = document.getElementById('minic');
      let png = '', same = 0;
      for (let i=0; i<30 && same<3; i++) {
        m.drawMini(state, g.camera, true);
        await new Promise(resolve => setTimeout(resolve, 120));
        const next = canvas.toDataURL();
        same = next === png ? same + 1 : 0;
        png = next;
      }
      if (same<3) throw Error('Minimap still changing in ' + name);
      return png.split(',')[1];
    }, {name,x,z,angle,mode});
    if (process.env.RADAR_OUTPUT) {
      const out = join(process.env.RADAR_OUTPUT, name);
      await mkdir(out,{recursive:true});
      await writeFile(join(out,device+'-'+side+'.png'), Buffer.from(data,'base64'));
    }
    await capture(name,'#mini');
  }
}
