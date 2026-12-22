# 국내 공항 / Airports in South Korea

게임 검색에서 `김포국제공항 활주로 14L`, `제주공항 활주로` 또는 `ICN`처럼 검색할 수 있습니다. 활주로 검색 결과로 이동해 차고에서 경비행기 또는 여객기를 선택하고 호출하면 활주로 중앙에서 긴 방향을 향합니다. 여객기는 W로 가속하고 스페이스바로 기수를 올립니다. 착륙할 때는 C로 기수를 내리고 S로 감속합니다. 멈춘 뒤에도 S를 누르고 있으면 후진합니다. 여객청사 검색 결과는 건물 앞 보행 지점입니다.

Search by place or airport code, for example `Jeju runway` or `ICN`. Pick a runway, select a light plane or airliner in the garage and summon it. For a jet, accelerate with W and pitch up with Space. Use C to pitch down and S to slow down. Release S before reversing. Terminal results lead to the curb outside.

## 범위와 근거 / Scope and sources

- 인천, 김포, 제주, 김해, 청주, 대구, 무안, 양양, 광주, 울산, 여수, 포항경주, 사천, 군산, 원주. 활주로 25개와 양방향 번호, 여객청사 접근 지점 18개입니다. 여객청사 내부, 실제 운항 여부와 시간표는 반영하지 않습니다. 탑승교 앞 항공기는 배경 모델입니다.
- [OurAirports public domain data](https://ourairports.com/data/) and [field definitions](https://ourairports.com/help/data-dictionary.html) supply the runway end pairs and designators in [sites.js](../public/airports/sites.js). The game projects both ends onto its Seoul metre grid. Lengths and bearings can differ from published values. Widths are grouped into 45 m and 60 m. Cross-checks include [Incheon Airport](https://www.airport.kr/co_ko/767/subview.do) and the [Muan airport profile](https://www.airportal.go.kr/upload/airport/MWX%282024%29.pdf).
- Passenger terminal centres are derived from public passenger terminal features tagged `aeroway=terminal` in [OpenStreetMap](https://www.openstreetmap.org/copyright), © OpenStreetMap contributors, [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The derived coordinates are in [sites.js](../public/airports/sites.js) and [layout.js](../public/airports/layout.js). Gimpo domestic and Incheon T1 retain their existing landmark anchors. Eight regional models use a shared design. Additional concourses and facades are approximate.
- 공항별 지면 높이, 계류장, 탑승교, 유도로, 등화와 접속 동선은 게임용 추정입니다. 군산과 원주의 청사는 활주로에서 떨어져 있어 시가지를 가로지르는 가상 유도로를 만들지 않았습니다. 실제 항공 운항에 사용할 수 없습니다.
- One estimated field level is blended into the surrounding DEM. The browser and PC map adapter grade matching tiles before caching, including the shared boundary samples. Conventional surface road pieces, buildings and vegetation are cleared on the pavement. The separate overview terrain is coarser and distant scenery can change as detailed tiles arrive. Ground markings, lighting, jet bridges, gate positions and the connecting taxiways are illustrative. This is game scenery only.

## 검증 / Verification

Run `node tests/domestic-airports.mjs` for all 15 sites, terminal references and search pins, both directions of all runways, terrain seams, obstacle filtering and model cleanup. Run `node tests/aircraft-models.mjs` for the flight controls, landing gear, takeoff and landing. In a browser revisit Jeju from Incheon, inspect the crossing strips in Jeju, then try the two ends of the same strip. Check that the heading reverses and the old field, parked aircraft and colliders leave together.
