# 이삿날 / Moving day

Before `111ed1c4fa39e236ba66821016efb9d32e91fae1`  
After `1b1a6ebfe8f579b2719509e2b6dc07aecfcf5748`

기존 도시 도장 놀이 목록에서 물수제비 아래에 이웃 목록을 여는 카드를 한 장 추가했습니다. 메뉴의 다른 동작과 카드 순서는 유지됩니다. 새 화면은 기존 버전에 없으므로 아래에 변경 후 모습만 별도로 첨부합니다.

The city play section gains one card after stone skipping. The adjacent cards retain their previous order. The new dialog has no counterpart on main, so the extra captures below show only the new flow.

| 화면 / View | 입력 / Input | Before | After | Changed |
| --- | --- | --- | --- | --- |
| 1280 × 720 EN | Mouse | [PC](pc-before.png) | [PC](pc-after.png) | 1.07% |
| 390 × 844 KO | Touch | [Mobile](mobile-before.png) | [Mobile](mobile-after.png) | 6.36% |
| 844 × 390 KO | Touch | [Landscape](landscape-before.png) | [Landscape](landscape-after.png) | 2.40% |
| 320 × 670 EN | Touch | [Small](small-before.png) | [Small](small-after.png) | 3.87% |

[사다리차 / Lift](pair/mobile-after.png) → [적재 / Truck](cargo/mobile-after.png) → [가구 배치 / Layout](room/pc-after.png) → [집들이 / Visit](tour/pc-after.png) → [저녁 / Evening](night/mobile-after.png)

실제 퀘스트 창과 도시 기능을 고정된 테스트 환경에서 열어 비교했습니다. 사다리차에서 상자 두 개를 내리고, 되돌리기와 다시 하기를 거친 뒤 페이지를 새로 열어 이사를 마치고 집을 다시 방문했습니다. 지형과 시민의 실시간 시뮬레이션은 이 비교에 포함되지 않습니다.

The visual runner mounts the real quest manager and city modules with a fixed test environment. On each viewport we collected two boxes, undid and redid the lift, reloaded, finished the move and revisited the saved room. The comparison excludes streaming terrain and live citizen simulation.
