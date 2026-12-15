// The baked data is optional. Match the entire quantized path, not its index:
// online additions, clipped approaches and edited geometry must miss safely.
export function paintKey(c,w,flags,pts) {
  let h=Math.imul((c*256+flags)^2166136261,16777619);
  const add=x=>{ h=Math.imul(h^Math.round(x*10),16777619); };
  add(w);
  if (typeof pts[0]==='number') for (const x of pts) add(x);
  else for (const p of pts) { add(p[0]); add(p[1]); }
  return h>>>0;
}
