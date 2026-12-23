# 길 찾기와 현재 목표 / Finding a destination

[Before 980c05295](https://github.com/yj-yu/koreaworld-rpg/commit/980c052956973cc0ca7e2cdbf95236483592f0da) / [After 236585b29](https://github.com/yj-yu/koreaworld-rpg/commit/236585b29023daa109ccaae2c654a83238dad536) / [시나리오 / Scenario](review.mjs)

## 한국어

미니맵을 짧게 누르면 전체 지도가 열립니다. 길게 누르면 손가락을 뗄 때까지 지도가 가운데로 커집니다. 실선은 걷는 길, 점선은 목표 방향이며 숫자는 직선거리입니다. 기호가 겹치면 실제 위치까지 선으로 잇거나 화면 가장자리에서 원래 방향을 가리킵니다. 게임 속 휴대폰에서 긴 목적지 이름은 세 줄까지 표시됩니다.

## English

Tap the minimap to open the travel map. Hold it for a larger live view until release. A solid line follows the walk, a dotted line points toward a goal and the distance is straight-line. Overlapping markers connect to the actual location or keep their bearing at the rim. Long destinations on the in-game phone can use three lines.

## 비교 / Comparison

| 화면 / View | 조건 / State | 캔버스 / Canvas |
| --- | --- | --- |
| [여의도 74m / Yeouido, 74 m](ko/isolated/yeouido/) | 전화로 받은 목적지, 도보 / Phone destination, walking, 0.62 rad | [460 x 460](ko/canvas/yeouido/) |
| [여의도 길게 누르기 / Hold in Yeouido](ko/isolated/held/) | 같은 자리에서 600ms 동안 누른 상태 / Same position and heading, held for 600 ms. |  |
| [여의도 자동보행 / Walking route](ko/isolated/walking/) | 실제 경로 탐색기로 계산한 길 / Game route planner, 0.43 rad. | [460 x 460](ko/canvas/walking/) |
| [서울대벤처타운역 / Seoul Nat'l Univ. Venture Town](ko/isolated/venture/) | 역 중심에 선 보행자 / At the station centre, on foot, 2.22 rad. | [460 x 460](ko/canvas/venture/) |
| [영어 역 이름 / English station name](en/isolated/venture/) | 같은 역과 시선 / Same position, English, 2.22 rad. | [460 x 460](en/canvas/venture/) |
| [강남역 / Gangnam Station](ko/isolated/gangnam/) | 지상 출구, 북쪽을 향한 시선 / Street exits, on foot, facing north. | [460 x 460](ko/canvas/gangnam/) |
| [같은 방향의 목표 5개 / Five destinations due north](ko/isolated/bearings/) | 운전 중 동일한 방향에 있는 목표 / Driving, targets on a common bearing, 0.4 rad. | [460 x 460](ko/canvas/bearings/) |
| [여의도 상공 / Above Yeouido](ko/isolated/flight/) | 비행, 반경 680m / Flying, 680 m radius, 0.25 rad. | [460 x 460](ko/canvas/flight/) |
| [휴대폰의 현재 목표 / Current goal on the phone](en/isolated/phone/) | 영어, 정오 30분, 같은 목적지와 잔액 / English, 12:30, Gangnam Teheran-ro offices, 30,000 won. |  |
| [작은 화면의 휴대폰 / Phone in a short viewport](en/isolated/short/) | 같은 목표와 잔액 / Same errand and balance, touch. |  |

Chrome, DPR 1, Asia/Seoul. PC 1280 x 720, 세로 터치 / portrait touch 390 x 844, 가로 터치 / landscape touch 844 x 390. 작은 화면 / short viewport 390 x 664.

양쪽에서 지형과 도로를 불러오고 같은 좌표와 시선을 사용했습니다. 비교할 조작부만 남겼습니다. 시민과 시계는 멈추고 전화와 일정에 고정한 목표를 줬습니다. 작은 화면은 세로 터치에서만 촬영했습니다. 터치는 브라우저로 재현했습니다.

Both versions load terrain and streets at the same coordinates and headings. The comparison isolates the control under review. The simulation clock and citizens are paused. The phone and schedule use fixed goals. Touch is emulated. The short viewport covers portrait touch only.

## 재현 / Reproduce

두 코드 버전의 개발 서버를 각각 5317, 5318 포트에 띄운 뒤 언어별로 실행합니다.

Serve both revisions on ports 5317 and 5318, then run once per language.

```sh
for lang in ko en
do
  UI_BROWSER_CHANNEL=chrome RADAR_LANG=$lang RADAR_OUTPUT=out/$lang/canvas npm run ui:visual -- --before http://127.0.0.1:5317/ --after http://127.0.0.1:5318/ --scenario design-principle/changes/minimap-wayfinding/review.mjs --out out/$lang/isolated
done
```
