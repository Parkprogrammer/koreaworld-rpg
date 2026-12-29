# 삼척 기존 목록 / Samcheok facility list (EN)

첫 경유지의 삼척평생교육정보관입니다. 긴 영문은 버튼 폭에 맞춰 줄바꿈합니다.

The first stop lists Samcheok Lifelong Education Information Center. A long English name can wrap within the existing button.

Before `890f0daffea5344403e28cee10ea897d94ad8508`

After `f2bf336c90303bc604d249de34c4d46dd669cfeb`

PC 1280 × 720, Mobile 390 × 844, Narrow 360 × 740. Chrome, ko-KR, Asia/Seoul, DPR 1.
KO와 EN은 각각 게임 내부 언어이며 원래 여정과 정류장, 저장 기록 없는 시작 조건을 맞췄습니다.
Both revisions use the same route, stop and empty journey record. KO and EN are the in-game languages.
실제 지역 수첩의 시설 보기 콜백을 직접 열고 해당 시설에 키보드 초점을 맞췄습니다. 전체 게임과 이동, 저장은 제외했습니다.
The isolated fixture opens the original journey facilities callback and focuses the matching facility when present. It omits the game world, travel and saving.
비교는 `npm run ui:visual`로 수행했습니다. 주황색은 RGB 채널 차이가 12를 넘는 픽셀입니다.
The repository comparison marks pixels in orange when any RGB channel differs by more than 12.

`heritage-tourism-samcheok`

## pc 1280 × 720 / 0.00% / 대화상자 가로 초과폭 (dialog overflow) 0px → 0px

원본 / Originals

| Before | After |
| --- | --- |
| ![pc before](pc-before.png) | ![pc after](pc-after.png) |

| Before | After | Diff |
| --- | --- | --- |
| ![pc before](isolated/pc-before.png) | ![pc after](isolated/pc-after.png) | ![pc diff](isolated/pc-diff.png) |

## mobile 390 × 844 / 0.57% / 대화상자 가로 초과폭 (dialog overflow) 0px → 0px

원본 / Originals

| Before | After |
| --- | --- |
| ![mobile before](mobile-before.png) | ![mobile after](mobile-after.png) |

| Before | After | Diff |
| --- | --- | --- |
| ![mobile before](isolated/mobile-before.png) | ![mobile after](isolated/mobile-after.png) | ![mobile diff](isolated/mobile-diff.png) |

## narrow 360 × 740 / 0.98% / 대화상자 가로 초과폭 (dialog overflow) 12px → 0px

원본 / Originals

| Before | After |
| --- | --- |
| ![narrow before](narrow-before.png) | ![narrow after](narrow-after.png) |

| Before | After | Diff |
| --- | --- | --- |
| ![narrow before](isolated/narrow-before.png) | ![narrow after](isolated/narrow-after.png) | ![narrow diff](isolated/narrow-diff.png) |
