# 종각역에서 지하철 타기 / Boarding at Jonggak

[기준 코드](https://github.com/yj-yu/koreaworld-rpg/commit/dbe433fa60e1c30cc911cc6a0f2f4710b26a76e2)와 [지하철 변경 코드](https://github.com/yj-yu/koreaworld-rpg/commit/22119f614a56aac103f2725fd9e6f53ed14684f5)를 각각 빌드해 비교했습니다. 두 화면 모두 서울 종각역, 한국어, 여름 정오, 최저 화질, 기기 배율 1입니다. PC는 1280 × 720, 터치 기기는 390 × 844입니다. 화면의 차이를 확인할 수 있도록 게임 배경과 다른 조작부를 가렸습니다.

- [입구](entrance)에서 기존 승차 버튼과 계단 진입 후 나타나는 요금 안내를 비교합니다. 기준 버전에는 걸어 들어가는 계단과 개찰구가 없어 두 화면은 진입 과정의 서로 다른 시점입니다.
- [노선도](map)에서 역을 확인하고, [휴대폰](phone)에서 열차 방향과 남은 시간을 봅니다. 출발 시각과 대기 시간은 촬영 시점에 따라 달라집니다.
- 각 폴더의 before, after, diff는 순서대로 기준 화면, 변경 화면, 픽셀 차이입니다. 아래 GIF는 실제 플레이에서 대기와 반복되는 이동을 줄이고 일부 구간을 빨리 재생한 영상입니다.

The [baseline](https://github.com/yj-yu/koreaworld-rpg/commit/dbe433fa60e1c30cc911cc6a0f2f4710b26a76e2) and [subway build](https://github.com/yj-yu/koreaworld-rpg/commit/22119f614a56aac103f2725fd9e6f53ed14684f5) use Jonggak, Korean, summer noon, low graphics and device scale 1. Desktop uses 1280 × 720 and touch uses 390 × 844. The comparison tool masks the world and unrelated controls.

- [Entrance](entrance) pairs the original boarding action with the fare notice on the stairs. These are consecutive interaction points because the baseline has no walkable station interior.
- [Map](map) and [phone](phone) compare the route map and departures at the same station. Departure times and countdowns depend on capture time.
- Each folder contains before, after and pixel difference images. The gameplay clips omit waits and speed up parts of the walk and ride.

[계단과 개찰구 / Stairs and gates](entry.gif) | [열차 탑승 / Boarding](train.gif) | [환승 / Transfer](transfer.gif) | [인천 환승 / Incheon transfer](incheon.gif)
