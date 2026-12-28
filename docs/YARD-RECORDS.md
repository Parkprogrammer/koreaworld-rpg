# 농기계 보유 기록 / Farm equipment records

농기계 임대소 표지판 근처에서 걸어 다닐 때 농기계 기록 보기를 선택합니다. 표지판이 실제 화면에 생성되어야 안내가 나타납니다. 사업소가 보고한 기종별 보유 대수와 기준일을 확인할 수 있습니다. 항목을 선택하면 같은 분류를 보유한 다른 게임 속 임대소 세 곳을 직선거리 순으로 표시합니다. 지도에 표시하면 기존 목적지가 바뀝니다. 주변 지형과 도로에 따라 경로가 달라지거나 접근이 어려울 수 있습니다.

농작업 퀴즈의 질문은 이곳에서 양수로 보고한 항목에 한정합니다. 정답은 한 가지 등록 분류입니다. 분류별 대수는 작업기를 포함할 수 있고, 더하기 기호가 있는 수치는 분리된 원문 그대로 표시합니다. 수량을 합산하거나 실제 임대 가능 대수로 간주하지 않습니다. 화면의 농기계와 위치는 게임의 추정 배치입니다.

## Data and matching

The [national farm machinery rental register](https://www.data.go.kr/data/15017325/standard.do) lists equipment by office. The [file terms](https://www.data.go.kr/data/15017325/fileData.do) specify unrestricted use. The importer checks the terms again before downloading. It excludes staff names, phone numbers, street addresses and unstructured notes.

The 2026-12-28 review used the same 501 records as the existing yard placement source. Its 348 screened entries must reproduce the existing snapshot exactly. A digest binds the eight count fields to those reviewed locations. The nine linked rows with paired entries preserve the plus sign and both figures. Blank and zero have different representations. Only a positive reported value makes a yard eligible for that category.

A yard needs a single screened office less than 100 metres away, the same province and district and the same unique [township polygon](REGIONAL-AREAS.md) for both locations. Markers point to game yards. The register does not give individual machinery positions or a sign bearing. The records run from 2025-12-30 to 2026-11-26.

Of 298 game yards, 211 matched in 74 cities and counties. These include 136 yards in 44 counties. An unmatched yard can show other yards but has no inventory or local quiz. No additional facilities or terrain changes are introduced.

| Register field | Yards reporting equipment |
|---|---:|
| Tractors and implements | 211 |
| Power tillers and implements | 192 |
| Cultivators and implements | 209 |
| Root crop harvesters | 196 |
| Threshers and seed cleaners | 205 |
| Self-propelled seeders | 121 |
| Rice transplanters | 87 |
| Rice harvest and transport equipment | 83 |

The panel opens only within five metres of a placed sign. It reuses the town board provider. Opening the panel loads the guide and one compressed list for all distance comparisons. The guide keeps only three comparison results at a time. Closing drops the rows, cancels pending data requests and leaves no saved quiz state. Moving away, changing bodies and replacing a sign invalidate the previous controls.

## Reproduction

The first command reads the current register. If the location snapshot changes, review the placement inputs and the new licensing and source dates before updating counts. The other checks run offline.

```sh
python -B scripts/regional-services/yard-stock.py --download --check
python -B tests/yard-stock.py
node scripts/regional-services/yard-pages.mjs --check
node tests/yard-records.mjs
node tests/yard-guide.mjs
node tests/town-board.mjs
node tests/data-contracts.mjs
```
