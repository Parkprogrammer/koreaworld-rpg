// The zoo is a local sight. No new clock, saved state or global interaction listener.
import { airNow } from '../gardens/weather.js';
import { open, outside } from './neungdong/plan.js';
import { grounds } from './neungdong/grounds.js';
import { animals } from './neungdong/animals.js';

const notes = {
  meerkat: '뒷발로 일어선 미어캣이 고개를 돌려 주위를 살펴요.',
  otter: '작은발톱수달은 앞발로 물속 돌 틈을 더듬어 먹이를 찾아요.',
  gibbon: '은색기번은 긴 팔로 나뭇가지에 매달려요. 꼬리가 없는 유인원이에요.',
  elephant: '아시아코끼리의 코끝을 보세요. 코로 물을 빨아들여 입으로 옮겨요.',
  bear: '반달가슴곰이 몸을 돌리면 가슴의 밝은 반달무늬를 찾아보세요.',
  fox: '붉은여우의 꼬리 끝은 무슨 색일까요? 몸을 돌릴 때 흰 털을 찾아보세요.',
  pony: '미니말의 갈기와 긴 꼬리를 살펴보세요. 꼬리로 날벌레를 쫓아요.',
  alpaca: '알파카의 짧고 곧은 귀와 목을 덮은 부드러운 털을 살펴보세요.',
  kangaroo: '붉은캥거루는 굵은 꼬리로 균형을 잡으며 두 뒷발로 뛰어요.',
  seal: '점박이물범은 뒷지느러미를 좌우로 저어 헤엄쳐요.',
};

export async function create(ctx) {
  const g = ctx.G(),
    { scene, signal } = ctx;
  // Both sides of the 2 km tile seam are visible from the central path.
  await Promise.all([1940, 2135].map((z) => g.streamer.ensureArrivalGround?.(9200, z)));
  if (signal.aborted) return;
  const park = grounds(ctx);
  let group;
  try {
    group = animals(ctx.THREE, park.pens);
  } catch (e) {
    park.dispose();
    throw e;
  }
  const walls = park.pens.map((y) => y.wall),
    coll = g.streamer.collider;
  let time = 0,
    elapsed = 0,
    temp = airNow(g).celsius,
    dead = false;
  group.update(time, ctx.hour, temp);
  scene.add(park.mesh, group.mesh);
  coll.addExtra(walls);
  return {
    poll() {
      temp = airNow(g).celsius;
      group.update(time, ctx.hour, temp);
    },
    tick(dt) {
      if (!open(ctx.hour)) {
        group.mesh.visible = false;
        return;
      }
      time += dt;
      elapsed += dt;
      if (elapsed < (ctx.low ? 1 / 24 : 1 / 48)) return;
      elapsed = 0;
      group.update(time, ctx.hour, temp);
    },
    near(x, z, out) {
      if (dead || !ctx.foot) return;
      for (const p of park.pens) {
        const [sx, sz] = p.sign,
          d = Math.hypot(x - sx, z - sz);
        if (d > 3.6) continue;
        out.push({
          kind: 'sight',
          placeId: 'neungdong-zoo',
          s: p.kind,
          x: sx,
          z: sz,
          d,
          r: 3.6,
          icon: '🔎',
          label: ctx.tr('{name} 관찰하기').replace('{name}', ctx.tr(p.name)),
          run() {
            if (dead || signal.aborted || !ctx.foot || Math.hypot(ctx.P.x - sx, ctx.P.z - sz) > 3.6) return;
            if (!open(ctx.hour)) return ctx.say('동물원 관람 시간은 오전 10시부터 오후 5시까지예요.');
            if (!outside(p, ctx.hour, temp))
              return ctx.say(ctx.tr('지금은 실내에서 쉬어요. 기온이 {n}℃ 이상이면 밖으로 나와요.').replace('{n}', p.cold));
            const animal = group.herd.find((a) => a.pen === p).root.position;
            ctx.st.camYaw = Math.atan2(ctx.P.x - animal.x, ctx.P.z - animal.z);
            ctx.say(notes[p.kind]);
          },
        });
      }
    },
    dispose() {
      if (dead) return;
      dead = true;
      coll.removeExtra(walls);
      scene.remove(group.mesh, park.mesh);
      group.dispose();
      park.dispose();
    },
  };
}
