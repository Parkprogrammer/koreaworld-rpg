# 비행 중 장소 이름표 / Place labels in flight

서울 중구에서 북쪽을 바라본 수트 비행 화면입니다. PC 1280x720, 터치 390x844, 한국어, 게임 좌표 (0, 620, 1300), 카메라 각도 0.43 라디안으로 맞췄습니다. 플레이어, 미니맵, 주변 행사 표지를 피해 장소 종류와 이름을 표시합니다. 실제 시간과 지형 로딩에 따라 배경과 행사 표시에도 차이가 있습니다.

Sky Suit facing north in Jung-gu, Seoul. Korean, PC 1280x720 and touch 390x844, position (0, 620, 1300), camera pitch 0.43 radians. Labels show category and name while reserving space for the player, minimap and event sprites. Time and streaming also affect the background and events in the diffs.

Before uses d248f214 base source for the affected views. After uses 1dd981b0. The subsequent compatibility change bcb9e03b preserves the same layout. Shared local public assets predate unrelated phone and save changes. Flight was selected directly for the comparison. Walking and English views were not captured.

변경 전은 d248f214 기준 화면, 변경 후는 1dd981b0 화면입니다. 후속 bcb9e03b는 표시 방식을 유지하고 호환성을 수정했습니다. 공용 로컬 자료는 휴대폰과 저장 기능 수정 전 버전입니다. 비교를 위해 비행 모드로 직접 진입했습니다. 보행과 영어 화면은 별도 촬영하지 않았습니다.

| | Before | After | Diff |
| --- | --- | --- | --- |
| PC | ![](pc-before.png) | ![](pc-after.png) | ![](pc-diff.png) |
| Touch | ![](mobile-before.png) | ![](mobile-after.png) | ![](mobile-diff.png) |
