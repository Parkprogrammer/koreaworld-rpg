# 벡스코 제2전시장과 정류장 / BEXCO and the bus stop

[이전 / Before](before.png) | [변경 / After](after.png) | [차이 / Diff](diff.png)

## 자전거로 도착한 경우 / Arriving by bike

게임의 체험 앱에서 벡스코 제2전시장을 고르고, 대여 자전거로 광장에 도착한 상태에서 PC는 F, 휴대폰은 손 모양 버튼을 한 번 눌렀다. 이전 버전은 주차하거나 이동하지 않아 두 번째 화면만 입구 앞 같은 위치로 옮겼다. 수정본은 입구에서 한 번 주차하고 전시장에 들어가는 행동이 보인다.

The first two rows show desktop at 1280 x 720, Korean and then English. The plaza is on the left and the doorway on the right. The third row shows these same four views on a 390 x 844 touch screen. The real building, the hall selection, entrance logic and nearby controls run in Chromium. The comparison fixes the lighting, floor, camera and bike state, simulates the map jump and counts parking calls. It ends at the entry button. Hall tests exercise the next interaction separately.

Before `3ab6a490b11a481a0b29c3a4e96b36573d36cb4f` (the source used here was also unchanged at `b6de8c95d705e9dcf64f70a8e280cd573c072cf7`).

After `064943aee1fc511ac7de8117258b8bd8cb7eb58b`.

## 버스를 기다리는 경우 / Waiting for the bus

아래 네 줄은 [선릉역 정류장 비교](../bus-stop-touch/README.md)다. 한국어 기본, 한국어 겨울, 영어 기본, 영어 겨울 순으로 568 x 361, 667 x 375, 844 x 390 화면을 배치했다.

The final rows repeat the existing [landscape bus evidence](../bus-stop-touch/README.md), including the snow tools. Left to right, the phone widths are 568, 667 and 844 pixels. The middle English example had a touch area that reached into Punch by 9 pixels. The updated buttons receive separate taps.
