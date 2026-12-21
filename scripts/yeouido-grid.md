# 여의도한강공원 50m 격자

[OpenStreetMap 기여자](https://www.openstreetmap.org/copyright)의 [공원 경계](https://www.openstreetmap.org/relation/7550666)와 주변 도형을 게임 좌표로 옮겼다. 변환된 지도 데이터는 ODbL 1.0을 따른다. 경계 안쪽의 시가지 구멍을 제외하고 바깥 70m까지 겹치는 격자를 포함했다. 서울시 안내도와 출구 안내는 [공원 소개](https://hangang.seoul.go.kr/www/contents/669.do?mid=473) 및 [오시는 길](https://hangang.seoul.go.kr/www/contents/671.do?mid=476)을 참고했다.

셀마다 X, Z 인덱스, 10m 간격 높이 36개, 도형, 시설점, 난간, 공원 면적(㎡)을 저장한다. 높이와 셀 안쪽 위치의 단위는 cm다. 도형의 처음 두 값은 분류와 OSM 참조 번호다. 참조 0은 추정한 시설이다. 참조 번호가 있는 길도 너비나 도색은 추정이 들어간다. 좌표 기준은 게임의 manifest.json과 같다. 표시할 때만 5×5개의 셀을 묶는다. 이 레이어는 시각화용이다. 차량 경로와 지하철 진입 처리, 충돌 및 고가도로 물리는 기존 게임 데이터를 사용한다.

## 거리뷰 표본

- [여의나루역 3번 출구](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=37.5267199,126.9328776&heading=25)에서 2018년 4월의 지붕과 난간을 확인했다.
- [역 북서 방향](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=37.5270678,126.932426&heading=325)에서 2018년 3월의 중앙 분리봉과 가로수를 확인했다.
- [마포대교 남단](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=37.5291,126.9291&heading=55)에서 2014년 11월의 횡단보도를 확인했다.
- [여의동로 남동쪽](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=37.525,126.935&heading=51)에서 2018년 3월의 가로등과 난간을 확인했다.

검색 좌표는 파노라마 촬영 위치와 다를 수 있다. 개별 수목 위치, 등 간격, 역사 구조물의 치수 및 일부 보도 연결부는 추정했다. 지도에 식재가 표시되지 않은 곳은 빠질 수 있다. 거리뷰 영상은 포함하지 않았다.

## 국내 거리뷰와 조경

[관찰 기록](yeouido-observations.csv)은 네이버 거리뷰 52장면과 카카오맵 로드뷰 6장면을 촬영월별로 정리한 것이다. 미니맵 마커와 주변 지형으로 추정한 53개 격자 주변의 표본이며 인접 칸에 걸칠 수 있다. 촬영월은 화면에 표시된 값으로 2010년 1월부터 2026년 7월까지다. 나머지 격자는 국내 거리뷰로 검증하지 않았다. 보도 시설과 벤치, 수영장 차양과 울타리, 마리나 건물과 부잔교는 표본 및 지도에서 추정한 배치다.

Meta and World Resources Institute (WRI) 2026. [Version 2 High Resolution Canopy Height Maps (CHMv2)](https://registry.opendata.aws/dataforgood-fb-forestsv2/). Source imagery for CHM © 2016 Vantor. Accessed 21 December 2026. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

1m 단위로 게임 좌표에 재투영한 수관 높이의 국소 최댓값에서 식재 후보를 추정했다. 1,209개 격자 중심점의 원본 영상 촬영일은 메타데이터 기준 2019년 2월 24일이다. 현재의 개별 나무 위치와 수량은 차이가 있을 수 있다. 기존 오브젝트와 가까운 후보는 렌더링에서 제외할 수 있다.

## 다시 만들기

저장소 루트에서 Python 3.10 이상, Shapely 2.1, Rasterio, NumPy, SciPy와 Node.js를 사용한다. 입력 폴더에 OSM API의 relation/7550666/full.json을 boundary.json으로 저장한다. bake-yeouido-grid.py의 bounds에 적힌 각 범위를 map.json?bbox=로 받아 해당 이름에 .json을 붙여 저장한다. 원본의 변경에 따라 셀 수와 도형이 달라질 수 있다. 먼저 기존 물빛광장 데이터와 여의도 지형, 도로 청크가 있어야 한다.

```sh
node scripts/yeouido-grid-input.mjs input/gridraw.json
python scripts/yeouido-canopy.py input
python scripts/bake-yeouido-grid.py input public/hanriver/yeouido-grid-data.js
node tests/yeouido-grid.mjs
```
