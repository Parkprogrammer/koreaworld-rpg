# 권역 간 환승 / Transfers between service areas

## 한국어

정류장과 노선을 다시 만들거나 시간표를 교체한 뒤 저장소 루트에서 아래 명령을 실행한다.
첫 명령은 지역별 원본 파일을 유지하고 색인만 갱신한다. 나머지 두 명령은 읽기 전용이다.

```sh
node tools/regional-transit/links.mjs
node tools/regional-transit/links.mjs --check
node tests/regional-links.mjs
```

`public/data/regional-transit/index.json`의 각 권역에 선택 항목 `links`가 있다.
`id`는 도착 권역이다. 출발 권역 노선에서 내린 뒤 도착 권역 노선으로 갈아탈 수 있는
정류장 쌍을 방향별로 한 번씩 센다. 같은 정류장을 여러 노선이 거쳐도 중복 계산하지 않는다.
`same`은 하나의 OSM 정류장 노드를 함께 쓰는 쌍의 수다. `walk`는 별개 정류장 사이의
게임 내 승하차 지점의 직선거리가 180 m 이하인 쌍의 수다. 매칭된 승강장이 있으면 그 위치를
사용한다. 이름이 같아도 별개 승강장은 이동 시간이 필요하다.
서비스 날짜가 서로 다르거나 운행편이 명시적으로 없으면 연결을 만들지 않는다.

색인의 연결은 환승 후보다. 보행 경로, 실제 횡단 가능 여부, 시간표상 연결을 보장하지 않는다.
실제 검색은 선택한 두 권역의 정류장 순서와 운행 시각을 확인한다.
예를 들어 오전 10시 영덕 금음3리에서 울진 본동으로 검색하면 금음1리에서
230번에서 204번으로 갈아탄다. 이 예시의 배차는 추정치다.

## English

After rebuilding stops, routes or schedules, run the three commands above from the repository root.
The first updates only the manifest. The other two verify it without writing files.

Each optional `links` entry in `public/data/regional-transit/index.json` names a destination area
by `id`. A directed pair requires a previous call in the origin area and a subsequent call in the
destination area. Each pair of platforms counts once across repeated visits and multiple routes.
`same` counts pairs sharing a global OSM stop node. `walk` counts distinct platforms no more than
180 m apart in a straight line between in-game boarding points, including matched shelter offsets.
Matching names never remove the walking time. Mismatched service
dates and routes with explicitly empty departures are excluded.

Links are spatial candidates. They do not guarantee a usable crossing, a walkable path or a
scheduled connection. The planner checks route order and service times for the selected areas.
For example, a 10:00 search from Geumeum 3-ri in Yeongdeok to Bondong in Uljin changes from
line 230 to line 204 at Geumeum 1-ri. Times in this example are estimated.
