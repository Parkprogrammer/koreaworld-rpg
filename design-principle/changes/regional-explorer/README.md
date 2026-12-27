# 지역 탐색 / Regional explorer

[Before 78293a48](https://github.com/yj-yu/koreaworld-rpg/commit/78293a48e3284361c0d0f58f3b911820018a18f8) and [After e67dcfd9](https://github.com/yj-yu/koreaworld-rpg/commit/e67dcfd9580461af463c70679ced822873c8b009)

홍도에 게임 위치를 고정하고 한국어 검색 창을 비교했습니다. 기존 화면에는 지역 탐색이 없어 같은 위치의 전국 바로가기를 표시했습니다. 울릉군 선택과 독도박물관 주변 정류장 추가는 실제 지역 색인을 사용했습니다.

The comparison uses the search component and production place data with a fixed in-game position on Hongdo. The baseline shows the nationwide shortcuts where the new screens were absent. The district view selects Ulleung. The itinerary starts at Dokdo Museum and adds a modeled stop. The map, other result providers and travel are isolated from this comparison. Both sides use Korean Chromium at 1280 x 720 and touch emulation at 390 x 844.

| 화면 / View | Desktop | Touch |
| --- | --- | --- |
| 전국 바로가기 / Shortcuts | [Comparison](entry/) | [View](entry/mobile-after.png) |
| 종류 / Categories | [Comparison](categories/) | [View](categories/mobile-after.png) |
| 분교 / Schools | [Comparison](schools/) | [View](schools/mobile-after.png) |
| 울릉군 / District | [Comparison](district/) | [View](district/mobile-after.png) |
| 일정 / Itinerary | [Comparison](itinerary/) | [View](itinerary/mobile-after.png) |
