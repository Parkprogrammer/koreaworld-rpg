# 구미코 / GumiCo

## 위치와 자료 / Site and references

경북 구미시 산동읍의 구미코에는 높이가 다른 두 진입로가 있다. 남쪽 광장에서 들어서면 로비가 1층이다. 동쪽 주차장에서 접근하면 2층 전시장 옆 출입구와 같은 높이에 닿는다.

GumiCo in Sandong-eup, Gumi, has two approaches at different heights. The south square leads to the ground-floor lobby. The east car park meets the doors beside the exhibition hall one floor up.

구미코 안내에 따르면 전시장은 가로 80m, 세로 40m이고 천장 높이는 9m다. 이 비례로 뒤쪽 전시동을 잡고, 북쪽 벽 가운데에 화물 출입구를 뒀다. 앞쪽 회의동은 한 층씩 물러나 동쪽에 테라스를 남긴다.

GumiCo lists an 80 by 40 m exhibition space with a 9 m ceiling. This sets the proportions of the rear hall. A freight door sits halfway along its north wall. The meeting rooms step back from the east end, leaving space for a terrace.

- [구미코 전시장 안내 / GumiCo exhibition hall](https://gumico.com/infra-info/exhibition)
- [구미코 회의실 배치 / GumiCo meeting rooms](https://gumico.com/infra-info/meeting-room)
- [구미코 주차장 안내 / GumiCo parking guide](https://gumico.com/infra-info/parking)
- OpenStreetMap contributors, [ODbL](https://www.openstreetmap.org/copyright). [Way 605375156](https://www.openstreetmap.org/way/605375156).

모형 최고점은 기준점에서 25.391m로 잡았다. 지붕 높이와 외장, 조명, 진입로 경사는 추정했다. 건물 안은 개방하지 않는다.

The highest point sits 25.391 m above the model origin. Roof heights, finishes, lighting and approach grades are estimates. The interior is closed.

## 외관과 조명 / Exterior and lighting

은색 외벽을 길게 잇는 띠창 사이로 승강기 유리탑을 돌출시켰다. 광장 양쪽에서 봐도 탑의 옆면이 보인다. 밤에는 승강기, 로비와 회의실의 불 켜진 칸이 한 줄로 반복되지 않도록 층마다 위치를 달리했다.

The glass lift projects through the bands of silver cladding far enough to show its sides from both ends of the square. At night, the bright panes shift between the lift, the lobby and the meeting rooms to break up vertical repetition.

광장에는 두 곳의 출입문으로 가는 길을 비워 두고 길 가장자리에 짧은 깃발을 세웠다. 양쪽 옥외계단은 각각 44단이며 중간참이 세 곳이다. 상부 출입구 앞 바닥에는 조명이 비치고 동쪽에는 충전기 두 대와 케이블이 보인다.

Short flags flank the paths to the two banks of doors. Each exterior stair has 44 steps and three intermediate landings. Pools of light mark the paving by the upper entrances. Two chargers with charging cables stand on the east side.

## 보행과 시야 / Walking and camera clearance

정밀 지형, 빠른 로딩용 지형, 오프라인 지형에서 각각 405개 경로를 왕복했다. 이동 중 총 1,852,140회 검사한 결과 발이 지면에서 떨어진 적은 없었다. 경로에서 20cm 이상 높이가 바뀐 129번은 정밀 지형의 기존 도로 경계와 일치했다.

We walked 405 routes in both directions on the detailed, fast and offline terrain. The character stayed grounded across all 1,852,140 movement samples. On the detailed terrain, all 129 height changes of 20 cm or more matched existing road edges in the original scene.

출입구 주변 시점 187개를 검사했다. 시선 방향으로 카메라에서 첫 표면까지의 최소 거리는 약 0.149m였다.

Across 187 camera probes at the entrances, the smallest gap from the camera to the first surface in view was about 0.149 m.

## 재생성 / Reproduction

GLB 1,281,236 bytes, 18,640 triangles, 2 draws.

```sh
node scripts/gen-gumi-convention-center.mjs
node tests/gumi-convention-center.mjs
node tests/museum-entrance-cameras.mjs
```
