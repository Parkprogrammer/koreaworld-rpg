# 군산새만금컨벤션센터 / Gunsan Saemangeum Convention Center

## 위치와 자료 / Site and references

군산 산업단지 안쪽의 넓은 광장에서 두 건물을 한눈에 볼 수 있다. 동쪽을 향한 본관의 긴 지붕 아래로 유리벽이 휘고, 한쪽 끝의 청동색 외피가 둥근 회의실을 감싼다. 낮은 통로를 따라가면 본관과 각도가 다른 전시동에 닿는다.

The broad square in the Gunsan industrial district brings both buildings into view. Glass curves under the long roof of the east-facing main hall. Bronze panels wrap the round meeting room at one end. A low gallery leads to the exhibition hall, which sits at an angle to the main building.

지스코는 실내전시장의 폭과 길이를 80m와 36.6m, 천장 높이를 7m로 안내한다. 모형에서는 이 치수로 전시동의 긴 면을 정했다. 본관과 전시동은 지도에 있던 건물 두 동을 각각 대체한다.

GSCO lists an 80 by 36.6 m indoor exhibition space with a 7 m ceiling. Those dimensions set the proportions of the long hall. The new main building and exhibition hall replace two separate map buildings.

- [군산새만금컨벤션센터 시설 개요 / GSCO venue overview](https://www.gsco.kr/contents.htm?code=1_1)
- [지스코 전시장 규격과 층별 평면 / GSCO exhibition dimensions and floor plans](https://www.gsco.kr/contents.htm?code=3_1)
- [지스코 오시는 길 / Road access to GSCO](https://www.gsco.kr/contents.htm?code=4_5)
- OpenStreetMap contributors, [ODbL](https://www.openstreetmap.org/copyright). [Way 1518717712](https://www.openstreetmap.org/way/1518717712), [Way 1318336962](https://www.openstreetmap.org/way/1318336962).

모형 최고점은 기준점에서 19.774m로 잡았다. 지붕 높이와 외장, 조명, 진입로 경사는 추정했다. 건물 안은 개방하지 않는다.

The highest point sits 19.774 m above the model origin. Roof heights, finishes, lighting and approach grades are estimates. The interior is closed.

## 외관과 조명 / Exterior and lighting

본관과 전시동을 멀리서도 구별할 수 있도록 전시동 앞 경사로와 문을 벽 각도에 맞춰 돌리고, 남쪽 유리는 본관보다 녹색을 더 썼다. 두꺼운 처마 아래에서는 출입구 세 곳의 손잡이와 문 위 유리가 보이도록 조명을 나눴다.

The ramp and doors follow the turn of the exhibition hall. Its greener south-facing glazing helps distinguish it from the main building across the square. Under the deep eaves, separate lights pick out the handles and transoms at the three main entrances.

광장 가운데는 야외 전시에 쓸 수 있도록 비워 뒀다. 화단과 낮은 의자는 유리벽 가까이 놓고, 주차장에서 들어오는 길 양쪽에 소나무를 한 그루씩 심었다.

The middle of the square stays open for outdoor exhibitions. Low seats and planters sit beside the glass, with one pine on each side of the approach from the car park.

## 보행과 시야 / Walking and camera clearance

정밀 지형, 빠른 로딩용 지형, 오프라인 지형에서 각각 253개 경로를 왕복했다. 이동 중 총 1,526,886회 검사한 결과 발이 지면에서 떨어진 적은 없었다. 경로에서 20cm 이상 높이가 바뀐 49번은 정밀 지형의 기존 도로 경계와 일치했다.

We walked 253 routes in both directions on the detailed, fast and offline terrain. The character stayed grounded across all 1,526,886 movement samples. On the detailed terrain, all 49 height changes of 20 cm or more matched existing road edges in the original scene.

출입구 주변 시점 287개를 검사했다. 시선 방향으로 카메라에서 첫 표면까지의 최소 거리는 약 0.153m였다.

Across 287 camera probes at the entrances, the smallest gap from the camera to the first surface in view was about 0.153 m.

## 재생성 / Reproduction

GLB 1,279,076 bytes, 18,639 triangles, 2 draws.

```sh
node scripts/gen-gunsan-saemangeum-convention-center.mjs
node tests/gunsan-saemangeum-convention-center.mjs
node tests/museum-entrance-cameras.mjs
```
