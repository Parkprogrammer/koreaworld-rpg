# 제천시청 / Jecheon City Hall

## 위치와 자료 / Site and references

제천시청 앞 주차장에서 올려다보면 본관 중앙의 넓은 차양과 서쪽 민원실의 둥근 차양이 보인다. 두 입구 사이에는 평탄한 길이 있다.

The broad main canopy and the vaulted entrance to the public service desk at Jecheon City Hall overlook a lower car park. A level walk connects the two thresholds.

- [디지털제천문화대전, 제천시청 전경 / Digital Jecheon Cultural Encyclopedia, City Hall](https://jecheon.grandculture.net/jecheon/multimedia/GC033P02128)
- [중도일보, 청사 앞 주차장과 진입로 / Joongdo Ilbo, car park and entrance drives](https://www.joongdo.co.kr/web/view.php?key=20261229010009638)
- [제천시청 옥상녹화 / Jecheon City Hall roof garden project](https://www.biotope.co.kr/blog/jecheon-cityhall-green-roof)
- OpenStreetMap contributors, [ODbL](https://www.openstreetmap.org/copyright). [Way 469363125](https://www.openstreetmap.org/way/469363125).

모형의 최고점은 기준점 위 30.87m로 잡았다. 층별 높이와 지붕 단면, 창호, 마감, 조명, 조경과 보행로 경사는 외관 자료와 게임 지형을 바탕으로 추정했다.

The high point of the model sits 30.87 m above its local origin. Storey heights, roof profiles, windows, finishes, lighting, planting and path gradients are estimates based on exterior views and the terrain in the game.

## 외관과 진입로 / Exterior and approach

외벽 타일 사이로 적갈색 창틀을 끼우고 층마다 블라인드 높이를 달리했다. 본관 6층 위 옥상정원에는 굽은 돌길이 두 식물 벽 사이를 지나 원형 화단을 돌아간다.

Reddish frames interrupt the tiled walls, with blinds at different heights on each floor. On the roof above the sixth floor, a curved stone path passes between two planted screens and around a circular bed.

높은 곳에서 보면 화단과 길의 모양이 비슷했다. 포장 돌의 크기를 달리하고 담장에는 잎이 무리 지어 자라게 했다. 차양 밑에서는 등기구 열두 개 중 여섯 개가 위를 향하고 있었다. 위치는 유지한 채 모두 아래를 향하게 고치고 금속 발판과 점자블록에 닿는 빛을 확인했다.

The beds and paths looked alike from above. Uneven paving stones and clusters of leaves on the screens now separate them. Six of the twelve lights under the entrance roofs faced upwards. All twelve now face down at their original positions. We checked the light on the metal grate and tactile paving.

처음에는 두 횡단보도 아래가 회색 바닥으로 이어져 주차장과 진입로를 구분하기 어려웠다. 양쪽에 녹지를 두고 가장자리를 돌아 내려오는 차로와 그 사이의 넓은 보행 공간을 구분했다. 횡단보도 옆에는 파란 주차면과 빗금 친 승하차 공간을 그렸다. 차선과 구획의 폭은 게임 속 경사에 맞춰 조정했다. 경사 아래에서는 잔디가 길을 가로지르지 않게 두 차로를 이었다. 연석과 차선의 꼭짓점은 기존 보행면의 높이에 맞췄다.

The two crossings once ended on an uninterrupted grey slope. Curving lanes now run around grass verges on either side of a broad paved approach. A blue parking bay and a striped transfer aisle sit beside each crossing. Lane and bay widths are estimates fitted to the slope in the game. The two lanes join at the foot of the slope, where grass once cut across the drive. The kerbs and lane markings follow the original walking surface.

## 재생성 / Reproduction

GLB 1,197,260 bytes, 19,809 triangles, 2 draws.

```sh
node scripts/gen-jecheon-city-hall.mjs
node tests/jecheon-city-hall.mjs
node tests/museum-entrance-cameras.mjs
```
