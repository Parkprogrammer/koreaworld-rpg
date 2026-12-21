import { workerData,parentPort } from 'node:worker_threads';
import { atelier } from './atelier.mjs';
import { encodeOutfit } from './wear.mjs';

const {base,sculpt,revision,session,level}=workerData;
const studio=await atelier();
try {
  const model=await studio.dress(base);
  try {
    const result=encodeOutfit(model,session,revision,{level,sculpt});
    parentPort.postMessage(result,[result.out.buffer]);
  } finally { model.dispose(); }
} catch {
  parentPort.postMessage({invalid:true});
} finally { studio.dispose(); }
