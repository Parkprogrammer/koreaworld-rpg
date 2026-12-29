# 당진시청 / Dangjin City Hall

## 위치와 자료 / Site and references

당진시청은 동쪽 광장에서 유리 사무동과 시의회가 한눈에 들어온다. 본관 아래 통로를 지나 의회 쪽으로 돌아갈 수 있다.

The eastern square at Dangjin City Hall looks onto the glazed offices and the council wing. A passage beneath the offices leads around to the council entrance.

- [디지털당진문화대전, 당진시청 / Digital Dangjin Cultural Encyclopedia, City Hall](https://www.grandculture.net/dangjin/dir/GC06400671)
- [당진시청 전경 / View of Dangjin City Hall](https://dangjin.grandculture.net/dangjin/multimedia/GC064P01432)
- OpenStreetMap contributors, [ODbL](https://www.openstreetmap.org/copyright). [Way 1079657962](https://www.openstreetmap.org/way/1079657962).

모형의 최고점은 기준점 위 47.619m로 잡았다. 층별 높이와 지붕 단면, 창호, 마감, 조명, 조경과 보행로 경사는 외관 자료와 게임 지형을 바탕으로 추정했다.

The high point of the model sits 47.619 m above its local origin. Storey heights, roof profiles, windows, finishes, lighting, planting and path gradients are estimates based on exterior views and the terrain in the game.

## 외관과 진입로 / Exterior and approach

사무동의 휘어진 유리면은 가운데 층에서 가장 넓다. 가로 차양을 유리 굴곡에 맞추고 모서리 밑으로 긴 기둥을 내렸다. 진입로를 따라 돌아선 의회동에는 낮은 타원형 지붕과 기울어진 태양광 패널을 얹었다.

The glass wall bows out around the middle floors. Horizontal shades follow each change in angle. Tall piers stand below the projecting corner. The council wing turns with the drive and has a low oval roof with two tilted banks of solar panels.

광장에서 보면 두 동의 출입구를 구별하기 어려웠다. 돌로 마감한 모서리에 청색 의회 글자를 세우고 본관과 의회 차양 아래의 조명이 각각 문 앞까지 닿게 했다. 통로가 굽은 곳의 조명 옆을 지나 의회동으로 드나들 수 있는지도 확인했다.

The two entrances were hard to tell apart from the square. Blue raised letters now identify the council on the stone return. Each canopy lights the paving up to its own doors. We walked both ways past the lamp on the bend and under the council chamber.

## 재생성 / Reproduction

GLB 1,220,900 bytes, 19,781 triangles, 2 draws.

```sh
node scripts/gen-dangjin-city-hall.mjs
node tests/dangjin-city-hall.mjs
node tests/museum-entrance-cameras.mjs
```
