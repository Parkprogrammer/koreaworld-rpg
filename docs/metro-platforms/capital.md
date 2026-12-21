# 수도권 운행 구간 / Capital area services

[서울 기본 자료](../../public/data/subway-stations.json)의 308개 역 순서를 유지합니다. [추가 역 목록](../../data/transit/capital-stations.tsv)은 노선 연결 키, 시군, OpenStreetMap 노드 번호 순입니다. 기존 저장 및 온라인 역 번호를 바꾸지 않도록 새 역은 끝에 추가합니다. 같은 이름인 서울 5호선 양평과 경기 경의중앙선 양평은 다른 역입니다. 공항 자기부상열차를 포함한 25개 노선, 35개 정차 계통을 게임에서 운행합니다. 두 개 이상의 노선이 만나는 역은 120곳입니다.

- [노선별 정차 순서](../../scripts/lib/capital-network.mjs)는 [서울교통공사](https://www.seoulmetro.co.kr/kr/cyberStation.do), [인천교통공사](https://www.ictr.or.kr/main/railway/intro.jsp), [수도권 역 목록](https://moduway.kr/stations), [노선별 시간표](https://trovia.kr/), [인천공항](https://www.airport.kr/ap_ko/985/subview.do)과 지도상의 철도역을 대조해 구성했습니다.
- 1호선은 인천, 신창, 광명, 서동탄 방면이 서로 다른 열차입니다. 경의중앙선은 문산에서 임진강 방면으로 갈아탑니다. [GTX-A](https://www.gg.go.kr/contents/contents.do?ciIdx=497&menuId=1850)는 운정중앙에서 서울역, 수서에서 동탄까지 따로 운행합니다. [서울역과 수서 사이 직결과 위례선](https://www.redaily.co.kr/news/articleView.html?idxno=18004), 신안산선 등 개통을 확인하지 못한 구간은 포함하지 않습니다.
- 수도권 전철이 연결되는 춘천, 신창 방면까지 포함합니다. 별도 발권하는 일반열차, 관광 전용 열차, 보안 구역 내부 셔틀, 모든 급행과 단거리 회차편을 재현하지는 않습니다. 실제 노선의 운행 요일이나 노선별 추가 운임 대신 게임 공통 운행 규칙과 운임을 적용합니다.
- 역 중심과 출입구의 원자료는 [대한민국 추출본](https://download.geofabrik.de/asia/south-korea.html)의 [OpenStreetMap 기여자](https://www.openstreetmap.org/copyright) 데이터입니다. ODbL 1.0을 따릅니다. 여러 운영사의 승강장 위치는 환승역 한 곳으로 묶었습니다. 주변 출입구를 거리로 연결하고 차도와 건물을 피해 방향과 위치를 보정했습니다. 사용 가능한 출입구가 없던 9개 역은 위치도 추정해 exitEst로 기록합니다.
- 신규 역의 깊이, 출입구 방향, 계단, 승강장 마감과 환승 통로는 추정입니다. 실제 지상선과 고가선도 게임에서는 대부분 터널입니다. 23m는 지형 고도와 선로 경사를 고려한 기본 깊이이며 실측 깊이가 아닙니다. 서울의 기존 사진 목록을 추가 역에 대한 사진 검증으로 계산하지 않습니다.

## 다시 만들기 / Rebuild

Use the Geofabrik South Korea extract for 2026-12-20 and a Python interpreter with osmium 4.4.0. Run from the repository root. Input data and runtime tables derived from OpenStreetMap are subject to ODbL 1.0. The generated module contains station coordinates, fitted entrances and indexed stopping patterns. Preserve the order of existing rows when extending the registry. For each added route check its connection at the city boundary and any branch or non-through terminal.

```sh
PYTHON=python3 node scripts/bake-capital-subway.mjs /path/to/south-korea-261220.osm.pbf
node tests/metro-walk.mjs
node tests/metro-interchange.mjs
node tests/metro-stations.mjs
```

This is a stopping-service simulation. Separate GTX-A segments, the Imjingang shuttle and the two stations named Yangpyeong are intentional. The game uses a common service clock and fare model. Depth, tunnel alignment, platform finishes, exit orientation, entrances marked exitEst and pedestrian paths are estimates. Timetables, express variants and surface or elevated sections are simplified.
