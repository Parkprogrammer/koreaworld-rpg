import { arrivals, gateway } from './forum-entry.js';

// Door centres and outward normals in the local frame of civic-daejeon-convention.
export const venue = {
  id: 'civic-daejeon-convention',
  code: 'DCC',
  building: 1,
  color: '#233861',
  name: '대전컨벤션센터 제1전시장',
  label: '대전컨벤션센터 제1전시장 들어가기',
  welcome: '정면은 109~112호예요. 승강기로 2층 그랜드볼룸에 갈 수 있어요.',
  doors: [
    gateway(-51, 55.85, 0, 5, 0.1, 0, 'DCC   109 / 110'),
    gateway(30, 40.5, 0, 4, 0.1, 3, 'DCC   111 / 112'),
    gateway(-9, -2.35, 0, 4, 0.1, 1, 'DCC   제1전시장'),
  ],
};

export function create(K) {
  return arrivals(K, venue, () => import('./dcc-inside.js'));
}
