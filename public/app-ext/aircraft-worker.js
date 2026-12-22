// 기체 형상을 화면 밖에서 만든다 (fleet-aircraft.js 가 부름)
import { shape } from './fleet-aircraft.js';
self.onmessage = ({ data: { n, id, livery } }) => {
  const s = shape(id, livery), list = [s.body, s.glass, ...s.parts.map(p => p.mesh)].filter(Boolean);
  self.postMessage({ n, shape: s }, list.flatMap(m => [m.pos.buffer, m.norm.buffer, m.col.buffer, m.idx.buffer]));
};
