# 천안예술의전당 / Cheonan Arts Center

## 위치와 자료 / Site and references

천안시 동남구 성남면에 자리한 천안예술의전당이다. 공연장과 미술관을 잇는 다리 아래로 광장까지 길을 냈다.

Cheonan Arts Center stands in Seongnam-myeon, Dongnam-gu, Cheonan. A path runs under the bridge between the concert hall and the gallery to the plaza.

- [천안예술의전당 공연장 안내 / Cheonan Arts Center visitor guide](https://www.cnac.or.kr/)
- [디지털천안문화대전 외관 사진 / Encyclopedia of Korean Local Culture, Cheonan](https://www.grandculture.net/cheonan/dir/GC04501566)
- OpenStreetMap contributors, [ODbL](https://www.openstreetmap.org/copyright). [Way 1144336892](https://www.openstreetmap.org/way/1144336892).

모형 기준점에서 지붕 꼭대기까지 높이는 35.839m로 잡았다. 지붕의 단면과 층별 높이, 창호, 마감, 조명, 조경과 보행로 경사는 외관 자료를 바탕으로 추정했다.

The model roof reaches 35.839 m above the local origin. Roof profiles, floor levels, windows, finishes, lighting, planting and path grades are estimates based on exterior views.

## 외관과 길 / Exterior and approach

로비의 긴 유리벽과 소공연장의 짧은 곡면 사이에 야외 공연장을 두었다. 무대 앞쪽은 판재 32장을 원호에 맞춰 자르고 옆면까지 나무로 막았다. 주차장 쪽에서는 금속 지붕 끝이 낮아진다.

The outdoor stage sits between the long sweep of the glass lobby and the tighter curve of the small hall. Thirty-two boards follow the front of the stage, with a timber rim below them. The metal roof slopes down toward the car park.

나무 앞에서 잔디가 돌바닥을 뚫고 올라왔다. 입구의 경사가 바뀌는 곳에 돌 열 줄 너비의 완만한 참을 두고 양쪽 끝을 원래 경사에 맞췄다. 보행 높이도 포장과 같은 삼각형을 따라 바뀐다.

Grass broke through the stone near the trees. A shallow landing ten courses wide now joins the two slopes. The walking surface follows the same triangles as the paving.

## 보행과 시야 / Walking and sight lines

일반 건물 1동을 이 모형으로 교체했다. 상세, 빠른 로딩, 오프라인 지형에서 게임의 보행 코드로 198개 경로를 각각 왕복했다. 총 501,240걸음에서 발이 뜨거나 계획한 경로에서 1mm 이상 벗어나는 경우는 없었다. 도로 경계에서는 27걸음의 높이 차가 20cm 이상이었다. 가장 큰 차이는 23.69cm였다. 해당 구간의 높이는 건물 교체 전과 0.1mm 이내에서 일치했다. 나머지 구간은 최대 16.62cm였다.

The model replaces 1 generic building. The walking code followed 198 routes in both directions on detailed, fast and offline terrain. Across 501,240 steps the walker stayed grounded and within 1 mm of the intended line. At road edges, 27 steps changed height by at least 20 cm, up to 23.69 cm. Heights there matched the original road to within 0.1 mm. Elsewhere the largest change was 16.62 cm.

지형 높이를 바꾼 뒤 다시 확인한 경우를 포함해 입구 주변에서 카메라와 모형 사이의 거리를 131회 측정했다. 가장 좁은 간격은 약 29.0cm였다.

We checked camera clearance at the entrances in 131 views, including a repeat after changing the ground height. The smallest gap was about 29.0 cm.

## 재생성 / Reproduction

GLB 1,321,888 bytes, 19,611 triangles, 2 draws.

```sh
node scripts/gen-cheonan-arts-center.mjs
node tests/cheonan-arts-center.mjs
node tests/museum-entrance-cameras.mjs
```
