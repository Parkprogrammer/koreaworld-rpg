# 진주시청 / Jinju City Hall

## 위치와 자료 / Site and references

진주시청과 시의회는 보행로 위에 놓인 연결통로로 이어진다. 지상에서는 통로 밑을 지나 둥근 의회동 앞의 바닥분수까지 걸어갈 수 있다.

A covered link between Jinju City Hall and the council building crosses above a footpath. At ground level the path continues under the link to a dry fountain in front of the round council chamber.

- [진주시 제공 청사 전경, 국제뉴스 / Exterior view from Jinju City, Gukje News](https://www.gukjenews.com/news/articleView.html?idxno=3738903)
- [진주시의회 전경, 뉴시스 / Jinju City Council exterior, Newsis](https://www.newsis.com/view/NISX20261125_0003882685)
- OpenStreetMap contributors, [ODbL](https://www.openstreetmap.org/copyright). [Way 452718125](https://www.openstreetmap.org/way/452718125), [Way 1305668216](https://www.openstreetmap.org/way/1305668216).

모형의 최고점은 기준점 위 48.173m로 잡았다. 층별 높이와 지붕 단면, 창호, 마감, 조명, 조경과 보행로 경사는 외관 자료와 게임 지형을 바탕으로 추정했다.

The high point of the model sits 48.173 m above its local origin. Storey heights, roof profiles, windows, finishes, lighting, planting and path gradients are estimates based on exterior views and the terrain in the game.

## 외관과 진입로 / Exterior and approach

동진로 쪽으로 벌어지는 낮은 날개동 뒤에 높은 사무동 세 덩어리를 세웠다. 의회동 앞쪽에는 삼각 유리 지붕을 내밀고 가는 강철 보와 양쪽 기둥이 지붕을 받치게 했다.

Three taller office blocks rise behind the low wings that open towards Dongjin-ro. A projecting glass gable at the council entrance rests on slender steel beams and a pair of posts.

멀리서 보면 바닥분수와 화단이 단색 원반처럼 보였다. 분수에는 방사형 줄눈과 금속 테두리를, 화단에는 높이가 다른 노란 꽃을 더했다. 의회동 입구에서는 걷는 사람 위에 지붕이 남고 뒤따라오는 카메라가 유리 안으로 들어가지 않게 했다.

From a distance the fountain and flower beds looked like solid discs. The fountain now has radial joints and metal rings, while yellow flowers rise to different heights in the beds. The entrance stays open under the gable, with camera stops at the glass.

본관 쪽에서 보면 넓은 안뜰이 한 가지 색으로 보여 보행로를 찾기 어려웠다. 붉은 벽돌 사이에 밝은 돌을 두 줄로 둘러 연결통로 아래까지 길을 냈다. 동진로 쪽 잔디를 가로지르는 길은 본관과 의회동 현관에 맞췄다.

From the main wing the footpath disappeared into a plain court. Two pale stone borders now run between the brick courses and continue under the bridge. Paths across the grass on the Dongjin-ro side line up with the hall and council entrances.

서쪽 진입로는 경사가 바뀌는 곳에서 두 면으로 나눴다. 차선이 만나는 위치를 두 면에서 공유해 굽은 길에서도 흰 선이 이어진다. 연결통로 북쪽에서는 기존 보도와 만나는 지점을 지붕 밖으로 옮겨 통로 아래 석재가 지면에 가리지 않게 했다.

The west drive crosses a change of slope. The two surfaces share the ends of the white lines so the markings follow the bend. At the north end of the covered link the stone path now meets the existing pavement beyond the roof, keeping the stone visible beneath the bridge.

## 재생성 / Reproduction

GLB 1,331,012 bytes, 19,957 triangles, 2 draws.

```sh
node scripts/gen-jinju-city-hall.mjs
node tests/jinju-city-hall.mjs
node tests/museum-entrance-cameras.mjs
```
