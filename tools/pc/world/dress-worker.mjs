import { workerData,parentPort } from 'node:worker_threads';
import { encodeOutfit,encodePerson } from './wear.mjs';

const {base,look,sculpt,street,revision,session,level}=workerData;
// The realistic people of the game. `look` is null when the browser shows the
// earlier ones, and missing when only the saved wardrobe is known. A face
// edited in the fitting room still belongs to the earlier portrait.
async function person() {
  const edited=Object.values(sculpt??{}).some(v=>v!==0);
  if (look===null || edited || !['mini','full','ultra'].includes(level)) return;
  const [{fitPerson},{lookFrom}]=await Promise.all([import('./person.mjs'),import('../../../public/people/wardrobe.js')]);
  const model=await fitPerson(look??lookFrom(base,{}),level);
  try { return encodePerson(model,session,revision,level); }
  finally { model.dispose(); }
}
async function avatar() {
  const {atelier}=await import('./atelier.mjs');
  const studio=await atelier();
  try {
    const model=await studio.dress(base,street);
    try { return encodeOutfit(model,session,revision,{level,sculpt}); }
    finally { model.dispose(); }
  } finally { studio.dispose(); }
}
try {
  let result,earlier;
  try { result=await person(); }
  catch (error) { earlier=String(error?.message??error).slice(0,200); }
  result??=await avatar();
  if (earlier) result.earlier=earlier;
  const transfer=[result.out.buffer];
  if (result.finish) transfer.push(result.finish.buffer);
  if (result.expression) transfer.push(result.expression.buffer);
  parentPort.postMessage(result,transfer);
} catch {
  parentPort.postMessage({invalid:true});
}
