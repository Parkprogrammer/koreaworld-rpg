# 수원메쎄 / Suwon Messe

## 위치와 자료 / Site and references

수원역 서쪽 환승센터에서 보면 수원메쎄의 짧은 동쪽 벽이 먼저 보인다. 주황색 금속판이 벽에서 접혀 나와 출입구를 표시한다. 긴 쪽을 따라 걸으면 낮은 차양 두 곳과 그 아래의 유리문이 보인다.

The short east wall of Suwon Messe comes into view first from the transfer centre west of Suwon Station. Folded orange fins project from the wall beside the entrance. Around the corner, two low canopies shade the glass doors on the long facade.

전시장 안내에 따르면 두 홀의 기본 치수는 각각 60×77.5m이며 천장 높이는 12m다. 2홀 모서리에서 220㎡를 뺀 전체 전시 면적은 9,080㎡다. 도로 쪽 모서리를 잘라 낸 형태를 멀리서 보이는 간략한 모형에도 남겼다.

The venue gives nominal dimensions of 60 by 77.5 m for each hall and a 12 m ceiling. A 220 m² cutout at the corner of Hall 2 leaves 9,080 m² of exhibition space. The angled corner next to the road stays visible in the distant model.

- [수원메쎄 전시장 제원과 도면 / Suwon Messe hall specifications and plans](https://suwonmesse.com/facilities_guide/contents/)
- [수원메쎄 시설 개요 / Venue overview](https://suwonmesse.com/suwonmesse/summary/)
- [수원메쎄 오시는 길 / Approach from Suwon Station](https://suwonmesse.com/suwonmesse/contact/)
- OpenStreetMap contributors, [ODbL](https://www.openstreetmap.org/copyright). [Way 837534254](https://www.openstreetmap.org/way/837534254).

모형 최고점은 기준점에서 18.268m로 잡았다. 지붕 높이와 외장, 조명, 진입로 경사는 추정했다. 건물 안은 개방하지 않는다.

The highest point sits 18.268 m above the model origin. Roof heights, finishes, lighting and approach grades are estimates. The interior is closed.

## 외관과 조명 / Exterior and lighting

남쪽 보도에서 긴 창틀 사이로 출입구를 알아볼 수 있게 낮은 날개벽을 문 쪽으로 틀고 네 곳의 출입구까지 유도 블록을 이었다. 밤에는 환승센터를 향한 두 면의 지붕 아래로 빛이 이어진다.

Low wing walls turn towards the doors to mark the entrances between the repeated window frames on the south pavement. Tactile paving leads to all four entrances. At night a strip of light follows the two faces towards the transfer centre.

보행로에 놓은 소나무 아홉 그루의 낮은 가지를 줄여 눈높이에서 문을 볼 수 있게 했다. 벤치 다섯 개는 벽 가까이에 뒀다. 옆 쇼핑몰과 서쪽 주차장은 기존 위치를 유지한다.

The nine pines on the approach have sparse lower branches so pedestrians can see the doors. Five benches stand close to the wall. The neighbouring shopping centre and west car parks stay in place.

## 보행과 시야 / Walking and camera clearance

정밀 지형, 빠른 로딩용 지형, 오프라인 지형에서 각각 162개 경로를 왕복했다. 이동 중 총 453,246회 검사한 결과 발이 지면에서 떨어진 적은 없었다. 검사한 경로에서 한 번에 20cm 이상 높이가 바뀌는 지점은 없었다.

We walked 162 routes in both directions on the detailed, fast and offline terrain. The character stayed grounded across all 453,246 movement samples. No individual step in the tested routes changed the walking height by 20 cm or more.

출입구 주변 시점 197개를 검사했다. 시선 방향으로 카메라에서 첫 표면까지의 최소 거리는 약 0.154m였다.

Across 197 camera probes at the entrances, the smallest gap from the camera to the first surface in view was about 0.154 m.

## 재생성 / Reproduction

GLB 974,012 bytes, 15,729 triangles, 2 draws.

```sh
node scripts/gen-suwon-messe.mjs
node tests/suwon-messe.mjs
node tests/museum-entrance-cameras.mjs
```
