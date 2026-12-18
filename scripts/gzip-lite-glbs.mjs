#!/usr/bin/env node
/**
 * 빌드 뒤 dist/models 안에서 glb-lite(src/glb-lite.js loadGlbGeometries)로만 읽는 GLB를 gzip으로 바꿔 둔다.
 *   대상: public/data/rooftop-props-meta.json files(165개, 시작할 때 모두 받음) + seoul-traffic, seoul-traffic-2, seoul-signal, models/arch/*.glb(arch-instancing).
 *   호스팅(GitHub Pages 등)이 .glb를 압축해 보내지 않아도 전송량이 약 7 MB에서 1.4 MB로 준다. glb-lite는 1f 8b로 시작하면
 *   DecompressionStream('gzip')으로 풀어 읽는다. GLTFLoader로 읽는 파일은 건드리지 않는다. 원본(public/models)은 그대로.
 *   사용: vite build 뒤 node scripts/gzip-lite-glbs.mjs [distDir]
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const ROOT = path.resolve(import.meta.dirname, '..'), DIST = path.resolve(process.argv[2] || path.join(ROOT, 'dist'));
import { liteGeometryPaths } from './lib/lite-geometry-paths.mjs';
let n = 0, a = 0, b = 0;
for (const f of liteGeometryPaths(ROOT, DIST)) {
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) continue;
  const raw = fs.readFileSync(p);
  if (raw[0] === 0x1f && raw[1] === 0x8b) continue; // 이미 gzip
  const gz = zlib.gzipSync(raw, { level: 9 });
  if (gz.length > raw.length * .8) continue; // 이득 적으면 그대로
  fs.writeFileSync(p, gz); n++; a += raw.length; b += gz.length;
}
console.log(`[gzip-lite-glbs] ${n}개 GLB ${(a / 1e6).toFixed(2)} MB -> ${(b / 1e6).toFixed(2)} MB`);
