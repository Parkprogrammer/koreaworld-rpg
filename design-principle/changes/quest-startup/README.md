# 시작 화면의 퀘스트 카드 / Quest card at startup

[비교 시나리오 / Scenario](../../quest-startup.mjs)

| 변경 전 / Before | 변경 후 / After | 차이 / Diff |
| --- | --- | --- |
| ![Before](startup/pc-before.png) | ![After](startup/pc-after.png) | ![Diff](startup/pc-diff.png) |

기준 `5d4c28323`, 변경 `66886d3b2`와 `94885e9dc`. 한국어 PC 960 x 540, Chromium, 배율 1. 탐색 화면이 열리기 전 상단 도구와 역 안내, 퀘스트 카드를 함께 표시했다. 빈 카드 위치를 확인할 수 있도록 전후 화면에 노란 윤곽을 덧붙였다. 카드 위쪽이 20px에서 88px로 내려가 겹침이 2건에서 0건으로 줄었다. 플레이 중 배치에는 변화가 없다. 터치 화면은 이 비교에 포함하지 않았다.

Baseline `5d4c28323`, changes `66886d3b2` and `94885e9dc`. Korean desktop, 960 x 540, Chromium at 1x. The toolbar, metro prompt and quest card appear together before the exploration HUD mounts. Both captures outline the empty card in yellow to show its bounds. Moving the top edge from 20px to 88px clears both overlaps. The in-game layout is unchanged. Touch views are outside this comparison.
