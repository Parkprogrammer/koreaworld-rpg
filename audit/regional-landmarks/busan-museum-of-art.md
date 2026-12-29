# 부산시립미술관 / Busan Museum of Art

## 위치와 자료 / Site and references

부산 해운대구 우동의 부산시립미술관이다. 2026년 재개관 뒤의 배치에 맞춰 주 출입구가 에이펙로 건너편 벡스코를 향하게 했다.

The Busan Museum of Art stands in U-dong, Haeundae-gu. The main doors face BEXCO across APEC-ro, following the arrangement at the 2026 reopening.

- [국제신문 재개관 현장 / Kookje Daily at the reopening](https://www.kookje.co.kr/news2011/asp/newsbody.asp?key=20260917.22002005226)
- [부산시립미술관 야경 / K-ARTNOW night view](https://k-artnow.com/ko/posts.php?co_id=1790318759)
- [문화매거진 리모델링 이전의 미술관 / Munwha Magazine before renovation](https://www.munwhamagazine.co.kr/news/articleView.html?idxno=418)
- OpenStreetMap contributors, [ODbL](https://www.openstreetmap.org/copyright). [Way 458811965](https://www.openstreetmap.org/way/458811965).

모형 기준점에서 지붕 꼭대기까지 높이는 22.674m로 잡았다. 지붕의 단면과 층별 높이, 창호, 마감, 조명, 조경과 보행로 경사는 외관 자료를 바탕으로 추정했다.

The model roof reaches 22.674 m above the local origin. Roof profiles, floor levels, windows, finishes, lighting, planting and path grades are estimates based on exterior views.

## 외관과 길 / Exterior and approach

긴 전시실 네 곳의 지붕은 가운데로 낮아진다. 정면의 빛나는 띠 다섯 줄은 양옆으로 꺾여 이어진다. 전시 안내판 네 장에 그린 다리, 언덕마을, 돛, 파도는 게임을 위해 새로 만든 그림이다.

The four gallery roofs slope inward to central valleys. Five glowing bands wrap around the front corners. The four display panels carry original drawings of a bridge, hillside houses, a sail and a wave.

첫 모형에서는 간판 글자가 유리창을 침범하고 외벽 모서리 틈으로 안쪽 벽이 보였다. 간판을 창 사이 석재 폭에 맞추고 유리와 금속 테두리가 각자 돌출된 깊이에서 이웃 면과 맞닿게 했다. 모서리 양쪽을 비스듬히 보며 이음새와 밤 조명을 확인했다.

In the first model the lettering ran onto the glass and a gap at the front corners exposed the wall behind the screen. The name now fits between the windows. The glass and projecting rails meet at separate mitres. Oblique views from both sides show the joints and the night lighting.

## 보행과 시야 / Walking and sight lines

일반 건물 2동을 이 모형으로 교체했다. 상세, 빠른 로딩, 오프라인 지형에서 게임의 보행 코드로 166개 경로를 각각 왕복했다. 총 439,896걸음에서 발이 뜨거나 계획한 경로에서 1mm 이상 벗어나는 경우는 없었다. 한 걸음의 최대 높이 차는 4.51cm였다.

The model replaces 2 generic buildings. The walking code followed 166 routes in both directions on detailed, fast and offline terrain. Across 439,896 steps the walker stayed grounded and within 1 mm of the intended line. The largest vertical step was 4.51 cm.

지형 높이를 바꾼 뒤 다시 확인한 경우를 포함해 입구 주변에서 카메라와 모형 사이의 거리를 149회 측정했다. 가장 좁은 간격은 약 18.0cm였다.

We checked camera clearance at the entrances in 149 views, including a repeat after changing the ground height. The smallest gap was about 18.0 cm.

## 재생성 / Reproduction

GLB 1,016,872 bytes, 17,129 triangles, 2 draws.

```sh
node scripts/gen-busan-museum-of-art.mjs
node tests/busan-museum-of-art.mjs
node tests/museum-entrance-cameras.mjs
```
