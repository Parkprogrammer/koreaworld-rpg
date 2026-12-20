# 세로 화면의 시민 이름 / Citizen names in portrait mode

[비교 시나리오 / Scenario](../../phone-profile.mjs)

| 변경 전 / Before | 변경 후 / After | 차이 / Diff |
| --- | --- | --- |
| ![Before](profile/mobile-before.png) | ![After](profile/mobile-after.png) | ![Diff](profile/mobile-diff.png) |

기준 `5d4c28323`, 변경 `e0d414da8`와 `cba973237`. Chromium, 게임 언어 영어, 390 x 664, 터치, 배율 1. 시간과 뉴스, 프로필을 게임에서 불러온 뒤 같은 시각과 이름, 레벨로 고정했다. 초상화와 상태 막대는 자리를 유지하고 가렸다. 뉴스 버튼을 누르는 영역과 겹치던 이름을 줄바꿈했다. 폭 320, 360, 375, 390, 430px에서 버튼 간격은 8px 이상이다. PC와 가로 화면의 프로필은 그대로다.

Baseline `5d4c28323`, changes `e0d414da8` and `cba973237`. Chromium, English game text, touch, 390 x 664 at 1x. The scenario freezes the loaded controls with a fixed clock, name and level. It masks the portrait and meters while preserving their space. Wrapping the long name keeps it clear of the news button. The measured gap is at least 8px at widths of 320, 360, 375, 390 and 430px. Desktop and landscape profiles are unchanged.
