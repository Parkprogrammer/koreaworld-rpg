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

## 재생성 / Reproduction

GLB 1,290,308 bytes, 19,899 triangles, 2 draws.

```sh
node scripts/gen-jinju-city-hall.mjs
node tests/jinju-city-hall.mjs
node tests/museum-entrance-cameras.mjs
```
