# 국내 공항 / Airports in South Korea

게임 검색에서 `인천국제공항 여객청사 T1`, `제주공항 여객청사` 또는 `ICN`을 입력하고 여객청사를 고릅니다. 공항 안에서 여객기를 새로 호출하려면 청사를 이용합니다. 경비행기와 이미 착륙한 내 기체에는 기존 탑승 조작을 사용할 수 있습니다.

1. 정문으로 걸어 들어가 중앙 계단을 올라갑니다. 청사 안에서는 1인칭 시점입니다.
2. 01번 탑승구에서 유리 탑승교 끝까지 걸어간 뒤 왼쪽으로 돌아 비행기 안으로 들어갑니다. 출발 전에는 같은 길로 되돌아갈 수 있습니다.
3. 기내에서 F 또는 **여객기 출발** 버튼을 누르면 조종을 시작합니다. 연결부가 접히고 여객기가 뒤로 이동합니다. 이후 활주로까지의 지상 활주 구간은 생략합니다.
4. W로 가속하고 스페이스바로 기수를 올립니다. 착륙할 때는 C로 기수를 내리고 S로 감속합니다. 멈춘 뒤에도 S를 누르고 있으면 후진합니다.

Search for a passenger terminal, for example `ICN`. Enter on foot, climb the central stairs to Gate 01, cross the glazed jet bridge and turn left through the aircraft door. Press F or **Depart by plane** in the cabin to take the controls. The bridge retracts before pushback. The game skips the taxi to the first runway. Accelerate with W and pitch up with Space. Use C to pitch down and S to slow down. Release S before reversing. Runway summons remain available for light aircraft.

## 범위와 근거 / Scope and sources

- 인천, 김포, 제주, 김해, 청주, 대구, 무안, 양양, 광주, 울산, 여수, 포항경주, 사천, 군산, 원주. 활주로 25개와 양방향 번호, 여객청사 접근 지점 18개입니다. 각 청사에 보행 가능한 출발 동선 한 곳과 조종 가능한 기체 한 대를 배치합니다. 청사 내부, 탑승교 위치, 01번 탑승구, 기내 앞쪽 6열은 게임용 공통 설계입니다. 실제 탑승교 유무와 무관하게 작은 공항에도 같은 방식을 적용했습니다. 수속대는 배경이며 정기 운항과 승객 모드는 포함하지 않습니다.
- [OurAirports public domain data](https://ourairports.com/data/) and [field definitions](https://ourairports.com/help/data-dictionary.html) supply the runway end pairs and designators in [sites.js](../public/airports/sites.js). The game projects both ends onto its Seoul metre grid. Lengths and bearings can differ from published values. Widths are grouped into 45 m and 60 m. Cross-checks include [Incheon Airport](https://www.airport.kr/co_ko/767/subview.do) and the [Muan airport profile](https://www.airportal.go.kr/upload/airport/MWX%282024%29.pdf).
- Passenger terminal centres are derived from public passenger terminal features tagged `aeroway=terminal` in [OpenStreetMap](https://www.openstreetmap.org/copyright), © OpenStreetMap contributors, [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The derived coordinates are in [sites.js](../public/airports/sites.js) and [layout.js](../public/airports/layout.js). Gimpo domestic and Incheon T1 retain their existing landmark anchors. Eight regional models use a shared design. Additional concourses and facades are approximate.
- 공항별 지면 높이, 계류장, 탑승교, 유도로, 등화와 접속 동선은 게임용 추정입니다. 군산과 원주의 청사는 활주로에서 떨어져 있어 시가지를 가로지르는 가상 유도로를 만들지 않았습니다. 실제 항공 운항에 사용할 수 없습니다.
- One estimated field level is blended into the surrounding DEM. The browser and PC map adapter grade matching tiles before caching, including the shared boundary samples. Conventional surface road pieces, buildings and vegetation are cleared on the pavement. The separate overview terrain is coarser and distant scenery can change as detailed tiles arrive. Ground markings, lighting, jet bridges, gate positions and the connecting taxiways are illustrative. This is game scenery only.

## 검증 / Verification

Run `node tests/domestic-airports.mjs` for all 15 sites, terminal references and search pins, both directions of all runways, terrain seams, obstacle filtering, return walks, early boarding rejection, pushback and model cleanup. Run `node tests/aircraft-models.mjs` for the flight controls, landing gear, takeoff and landing. In a browser revisit Jeju from Incheon, inspect the crossing strips in Jeju, then try the two ends of the same strip. Check that the heading reverses and the old field, parked aircraft and colliders leave together.
