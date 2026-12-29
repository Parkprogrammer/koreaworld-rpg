# 원주시청 / Wonju City Hall

## 위치와 자료 / Site and references

원주시청과 백운아트홀은 경사면의 같은 단에 있다. 차가 다니는 회차로에서 유리 차양이 시청 현관으로 이어지고, 반대쪽에는 둥근 공연장 로비가 보인다.

Wonju City Hall and Baekun Art Hall share a hillside terrace. A glass canopy runs from the turning loop to City Hall. The round theatre lobby stands across the forecourt.

- [원주시청사 건축 개요 / Wonju City Hall project description](https://www.kolonglobal.com/sub/construction_view.php?gc_ix=150)
- [한국관광공사, 원주 백운아트홀 / Korea Tourism Organization, Wonju Baekun Art Hall](https://english.visitkorea.or.kr/svc/whereToGo/locIntrdn/rgnContentsView.do?vcontsId=1646507)
- [원주시의회 청사안내도 / Wonju City Council building guide](https://council.wonju.go.kr/content/council/buildingGuide.html)
- OpenStreetMap contributors, [ODbL](https://www.openstreetmap.org/copyright). [Way 581720573](https://www.openstreetmap.org/way/581720573), [Way 668656922](https://www.openstreetmap.org/way/668656922), [Way 581720628](https://www.openstreetmap.org/way/581720628), [Way 581720645](https://www.openstreetmap.org/way/581720645).

모형의 최고점은 기준점 위 55.875m로 잡았다. 층별 높이와 지붕 단면, 창호, 마감, 조명, 조경과 보행로 경사는 외관 자료와 게임 지형을 바탕으로 추정했다.

The high point of the model sits 55.875 m above its local origin. Storey heights, roof profiles, windows, finishes, lighting, planting and path gradients are estimates based on exterior views and the terrain in the game.

## 외관과 진입로 / Exterior and approach

사무동 끝에는 세로로 긴 계단실 창을 넣고 위로 돌출된 유리면은 끝에서 한 칸 앞에 멈췄다. 공연장 로비에는 얇은 원형 지붕을 씌워 뒤편의 높은 무대동과 구분했다.

Vertical stair windows frame the office tower. The taller projecting glass panel stops short of the end bay. A thin circular roof distinguishes the theatre lobby from the taller stage house behind it.

차량 통로와 보행로를 같은 색으로 비추면 경계가 흐려졌다. 차양 아래의 푸른빛은 중앙에 두고 가장자리에 따뜻한 빛을 비췄다. 공연장 문 앞에서는 발판, 금속 살, 점자블록의 높이를 따로 유지해 빛이 바닥을 덮지 않도록 했다.

Lighting the drive and walk in the same colour obscured their boundary. The cool light now stays in the centre, with warmer light along the edges. At the theatre doors the mat, metal slats and tactile paving keep their separate heights under the reflected light.

## 재생성 / Reproduction

GLB 1,310,552 bytes, 19,953 triangles, 2 draws.

```sh
node scripts/gen-wonju-city-hall.mjs
node tests/wonju-city-hall.mjs
node tests/museum-entrance-cameras.mjs
```
