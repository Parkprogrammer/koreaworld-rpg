# 광양시청 / Gwangyang City Hall

## 위치와 자료 / Site and references

광양시청은 남쪽 회차로에서 소나무를 지나 본관으로 올라간다. 붉은색과 밝은색 포장이 양쪽 날개동 입구까지 이어진다.

At Gwangyang City Hall the south approach passes a pine in the turning circle before climbing to the main doors. Red and pale pavers continue to the entrances on either side.

- [광양시 청사안내도, 본청 / Gwangyang City Hall floor plans](https://gwangyang.go.kr/menu.es?mid=a11306040100)
- [광양사진공간, 광양시청 전경 / Gwangyang municipal archive, aerial view](https://gwangyang.go.kr/gallery.es?mid=a11400000000&bid=0005&act=view&list_no=20847)
- OpenStreetMap contributors, [ODbL](https://www.openstreetmap.org/copyright). [Way 497331252](https://www.openstreetmap.org/way/497331252).

모형의 최고점은 기준점 위 27.356m로 잡았다. 층별 높이와 지붕 단면, 창호, 마감, 조명, 조경과 보행로 경사는 외관 자료와 게임 지형을 바탕으로 추정했다.

The high point of the model sits 27.356 m above its local origin. Storey heights, roof profiles, windows, finishes, lighting, planting and path gradients are estimates based on exterior views and the terrain in the game.

## 외관과 진입로 / Exterior and approach

본관 네 층의 창 위로 두 줄의 태양광 패널이 둥글게 올라간다. 오목하게 휜 측면과 뒤쪽 계단실은 낮은 유리 복도에서 보는 각도에 따라 겹치거나 떨어져 보인다.

Two arcs of solar panels rise over the four storeys of the central block. The curved wing and rear stair tower overlap and separate as the player moves past the low glazed links.

차양 아래에서 천장등은 보이는데 계단 아래쪽이 어두워 정문까지 거리를 가늠하기 어려웠다. 두 줄의 빛을 바닥 줄눈 너머 계단 끝까지 이었다. 보행로 끝에서는 안내판을 담장 안쪽으로 옮겨 잔디와 길 사이에 여유를 뒀다.

The canopy lights were visible from the steps, but the dark lower treads made it hard to judge the distance to the doors. Two rows of light now cross the paving joints and reach the stair edge. Moving the information boards in from the fence leaves more room beside the path.

## 재생성 / Reproduction

GLB 1,290,620 bytes, 19,464 triangles, 2 draws.

```sh
node scripts/gen-gwangyang-city-hall.mjs
node tests/gwangyang-city-hall.mjs
node tests/museum-entrance-cameras.mjs
```
