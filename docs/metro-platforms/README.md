# 서울 승강장 외관 자료 / Seoul platform references

[사진 출처와 관찰 기록](sources.tsv)은 게임의 서울 역 ID와 노선 ID를 조합한 목록입니다. 노선이 다르면 같은 역도 따로 봅니다. 기록은 사진에 잡힌 구간에 한정됩니다. 양방향, 지선과 모든 승강장 번호를 따로 촬영한 자료가 아닙니다. 사진마다 촬영 시기가 달라 현재 시설과 차이가 날 수 있습니다.

[The catalogue](sources.tsv) uses one row per Seoul station ID and line ID. It describes the photographed section. It does not distinguish every track, direction or branch. Images span different dates and refurbishments. Follow the file pages for attribution and licensing. No photographs ship with the game.

## 추가 사진과 구조 / Additional views and layout

처음에 일부 요소가 보이지 않았던 148개 역의 역과 노선 조합 193개를 다시 대조했습니다. `source`는 기존 사진, `additional_view`는 위키미디어 공용 추가 사진, `naver_view`는 네이버 이미지 검색으로 찾은 사진이 실린 페이지입니다. 원본을 배포하지 않습니다. 일부 카페 글은 로그인이 필요합니다. `station_layout`은 [서울교통공사 역사 건축 정보](https://www.data.go.kr/data/15044258/fileData.do) 또는 역별 구조 설명입니다. 같은 승강장의 다른 방향을 보여 주는 사진과 구조 자료를 같이 확인했습니다. 촬영 시점이나 방향이 서로 다른 경우도 있습니다.

The second pass covers 193 station and line pairs at 148 stations. Follow `source` for the original view, `additional_view` for another Commons image and `naver_view` for a page found through Naver image search. Some cafe posts require sign-in. The optional `station_layout` links to operator records or station descriptions. Multiple sources can describe the same platform at different dates or angles.

- **N**  양방향 운행을 짝지을 수 있는 62개 조합에서 승강장 양면을 연결했습니다. 통로 폭과 중앙 칸막이 위치, 색은 추정값입니다. 지선과 본선의 승강장은 분리했습니다.
- **N**  Open island passages join opposing through services at 62 station and line pairs. Passage width, screen positions and cladding are estimated. The Line 2 branch remains separate from the loop.
- **U**  양면에 선로가 보이지만 종점, 복합식, 다른 노선과의 공유 등으로 반대편 운행을 그대로 연결하기 어려운 18곳입니다. 이 경우 뒤쪽 추가 스크린도어는 고정된 외관입니다. 수도권 확장 이후 수서 GTX-A에서도 승차할 수 있습니다.
- **U**  In 18 cases, including terminals, shared tracks and multi-platform stations, the extra screens behind the boarding area are decorative. The expanded network includes playable service at Suseo on GTX-A.

## 관찰과 추정 / Evidence and estimates

- 순서대로 벽, 기둥, 천장, 조명, 선택적인 천장색입니다. `-`는 판독 불가, `x`는 사진 속 벽 앞에 기둥이 없는 구간입니다. `O`는 옥외 또는 개방면으로, 벽 재질을 뜻하지 않습니다. `scope`에는 같은 역 다른 선로를 참고했거나 역명판 등 일부만 보이는 사례를 표시했습니다.
- Each profile records wall, column, ceiling, light and an optional ceiling tint. A dash leaves the component to a line or outdoor default. An open run of wall is distinct from an unseen column. O describes exposure, not a measured wall finish. Scope notes flag limited views and shared or inferred tracks.
- 색상과 치수, 줄눈 간격, 반복 횟수는 근사치입니다. 역의 폭과 출입구, 선로 높이, 환승구는 기존 보행 모델에 맞췄습니다. 수도권의 [지상선과 고가선](capital.md)은 승강장과 역 사이 선로를 구분해 모델링합니다. 통로 양쪽과 승강장 끝벽의 마감은 보이는 면에서 확장했습니다.
- Dimensions, colours, tile pitch, repetitions and unseen returns are estimates. The existing route determines platform width, access, track level and transfer openings. Real outdoor stations that still run in a simulated tunnel use an enclosed canopy treatment. This is a visual reference set, not an engineering survey.

| 구분 / Field | 코드 / Key |
| --- | --- |
| 벽 / Wall | A white tile, B sand tile, C blue, D dark, E brick, F lime, G mint, H yellow, I steel, J rose, K purple, L burgundy, M patterned, N connected island, O open, P grey panels, Q white panels, R turquoise, S stone, T timber, U fixed far screens |
| 기둥 / Column | a white round, b tiled round, c stainless round, d rectangular, e stone pier, f dark, g green tile, h burgundy, i narrow steel, j yellow, k terracotta tile, l red pier, n blue, r rose, s square tiled, t teal, u red, v lime, w broad pier, x clear wall bay, y dark with yellow cap |
| 천장 / Ceiling | 0 white panels, 1 warm panels, 2 grid, 3 exposed services, 4 pitched, 5 vault, 6 stepped, 7 slats, 8 open canopy, 9 grey panels |
| 조명 / Light | s strip, p panel, d downlight, h pendant |
| 천장색 / Tint | 벽과 같은 팔레트 / same palette as wall |

## 갱신 / Maintenance

사진을 바꾸면 출처와 관찰값을 함께 고치고 [게임 데이터](../../public/metro/platform-finishes.js)에 같은 코드를 반영하세요. [렌더러](../../public/metro/metro-architecture.js)는 현재 정차역만 구성합니다. 새로 관찰한 특징은 사진에서 보이지 않는 요소와 구분하세요.

Update the source row and the matching compact profile together. Keep new geometry within the existing walking clearances. Run `node tests/metro-stations.mjs` to compare catalogue keys with the game, exercise station changes and check clearances in play. Use `node tests/metro-interchange.mjs` for transfer and tunnel envelopes.

## 환승 통로 / Interchange walks

[환승역별 사진 목록](transfers.tsv)은 역마다 마감을 정할 때 참고한 구간을 구분합니다. 환승 통로 39곳, 계단참이나 대합실 등 연결부 28곳, 승강장 주변 53곳입니다. 한 역에서 본 마감을 그 역의 다른 구간에도 사용합니다. `inferred`는 위 승강장 자료 또는 공통 마감으로 보완한 경우입니다. 개별 사진의 촬영일과 이용 조건은 원본 링크에서 확인할 수 있습니다.

The [interchange catalogue](transfers.tsv) distinguishes corridor views at 39 stations, landings or halls at 28, and adjoining platforms at 53. One sample can inform several connections. The last group includes 35 stations marked `inferred` where the platform catalogue or a common finish supplies the palette. Follow the source links for dates and licensing.

[서울교통공사 환승역거리 소요시간 정보](https://data.seoul.go.kr/dataList/OA-13290/F/1/datasetView.do)의 2025년 3월 자료에서 노선 간 137개 항목을 대조했습니다. 게임의 거리는 승강장 끝 환승구부터 다음 환승구까지 계단을 포함해 잽니다. 통로는 게임 속 선로와 승강장의 높이에 맞춰 생성합니다. 실측 동선과 다를 수 있으며 같은 층에서 즉시 갈아타는 역도 계단을 이용할 수 있습니다.

For context we checked 137 interline records in the March 2025 [Seoul Metro transfer distance dataset](https://data.seoul.go.kr/dataList/OA-13290/F/1/datasetView.do). Game distances include stairs between platform doorways. The game fits passages around its own tracks and floor levels. A real cross-platform interchange can still require stairs in the game.
