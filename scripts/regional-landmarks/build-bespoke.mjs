#!/usr/bin/env node
// node scripts/regional-landmarks/build-bespoke.mjs [--pack-only] place-id [...]
// Builds the model of a place in ./bespoke and packs it for the web.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { quantize, weld } from '@gltf-transform/functions';
import { checkGlbStats, inspectGlb } from '../../public/contribute/asset-checks.mjs';
import { watermarkFile } from '../watermark-assets.mjs';

process.chdir(path.resolve(import.meta.dirname, '../..'));
const args = process.argv.slice(2), packOnly = args.includes('--pack-only');
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
for (const id of args.filter(a => !a.startsWith('--'))) {
  if (!/^[a-z0-9-]+$/.test(id)) throw new Error('Invalid id ' + id);
  const file = `public/models/heroes/${id}.glb`;
  if (!packOnly) {
    const script = `scripts/blender/gen_hero_${id.replaceAll('-', '_')}.py`;
    if (process.env.PYTHON_BPY) execFileSync(process.env.PYTHON_BPY, [script], { stdio: ['ignore', 'ignore', 'inherit'] });
    else execFileSync('blender', ['-b', '--factory-startup', '-t', '2', '--python-exit-code', '1', '-P', script], { stdio: 'inherit' });
  }
  const doc = await io.read(file);
  await doc.transform(weld(), quantize({ quantizePosition: 16, quantizeNormal: 8, quantizeColor: 8 }));
  const packed = await io.writeBinary(doc), stats = inspectGlb(packed);
  const { errors } = checkGlbStats(stats, 'landmark', file);
  if (errors.length) throw new Error(errors.join('\n'));
  fs.writeFileSync(file, packed);
  const { bytes } = watermarkFile(file);
  console.log(id, stats.tris, 'triangles,', stats.drawCalls, 'draws,', bytes ?? fs.statSync(file).size, 'bytes, min', stats.min.map(v => +v.toFixed(2)).join(' '), 'max', stats.max.map(v => +v.toFixed(2)).join(' '));
}
