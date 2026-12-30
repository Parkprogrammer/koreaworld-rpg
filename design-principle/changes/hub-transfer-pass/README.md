# 환승 탑승권 / Boarding pass guidance

Before `dcf7ed0de420d5e70db8ae8e981c1d90df4ea8c9`  
After `39bdc451e5249542b5e2ffecda56fa0c6e439a79`

김포행 KO531, 1번 탑승구, 14A석, 위탁 수하물, 탑승 15분 전으로 고정했습니다. 환승 시 제주행 KO213과 7번 게이트를 지정했습니다. 직항에는 기내 안내가 추가되고 환승에는 후속 항공편도 표시됩니다. 가로 모드는 아래로 스크롤한 화면도 비교했습니다. 모든 화면에서 가로 넘침 없이 닫기 버튼을 사용할 수 있었습니다.

The same KO531 fixture to Gimpo uses gate 1, seat 14A, checked baggage and 15 minutes until boarding. The transfer fixture adds KO213 to Jeju at gate 7. Both show cabin guidance. Only the connecting itinerary shows onward directions. The dialog stays within the viewport and closes by click or touch. Landscape has 78 px of overflow for the direct flight and 141 px of overflow for the connection, so the final scroll position is shown too.

Vite isolated builds of the two hub dialogs, Chromium 141, Asia/Seoul, Korean and English, reduced motion, DPR 1. `npm run ui:visual` compares the same selector on both builds. No live game state or real phone was used. The comparison uses a supplied connecting pass and does not test issuance.

별도 모바일 모의 시험은 390×844, DPR 2, CPU 4배 제한에서 한국어 환승 탑승권을 36쌍 비교했습니다. 실제 기기와 전체 게임 성능은 검증하지 않았습니다.

| Metric, simulated touch | Before | After |
| --- | ---: | ---: |
| Open and layout, median / p95 ms | 22.2 / 164.6 | 27.6 / 67.5 |
| Next animation frame, median / p95 ms | 27.1 / 182.8 | 33.7 / 85.9 |
| JS heap and buffers, median increase in bytes | 30,866 | 31,666 |
| Retained after GC, median bytes | 0 | 0 |

The median increased while the tail decreased. These measurements cover opening and closing the isolated dialog. They do not establish a frame rate improvement.

| Route / 언어 | View | Before | After | Diff |
| --- | --- | --- | --- | --- |
| direct ko | 1280×720 | ![before](direct-ko/pc-before.png) | ![after](direct-ko/pc-after.png) | ![diff](direct-ko/pc-diff.png) |
| direct ko | 390×844 | ![before](direct-ko/mobile-before.png) | ![after](direct-ko/mobile-after.png) | ![diff](direct-ko/mobile-diff.png) |
| direct ko | 320×640 | ![before](direct-ko/small-before.png) | ![after](direct-ko/small-after.png) | ![diff](direct-ko/small-diff.png) |
| direct ko | 844×390 | ![before](direct-ko/landscape-after.png) | ![after](direct-ko/landscape-after.png) | ![diff](direct-ko/landscape-diff.png) |
| direct ko | 844×390 end | ![before](direct-ko-end/landscape-before.png) | ![after](direct-ko-end/landscape-after.png) | ![diff](direct-ko-end/landscape-diff.png) |
| direct en | 1280×720 | ![before](direct-en/pc-before.png) | ![after](direct-en/pc-after.png) | ![diff](direct-en/pc-diff.png) |
| direct en | 390×844 | ![before](direct-en/mobile-before.png) | ![after](direct-en/mobile-after.png) | ![diff](direct-en/mobile-diff.png) |
| direct en | 320×640 | ![before](direct-en/small-before.png) | ![after](direct-en/small-after.png) | ![diff](direct-en/small-diff.png) |
| direct en | 844×390 | ![before](direct-en/landscape-after.png) | ![after](direct-en/landscape-after.png) | ![diff](direct-en/landscape-diff.png) |
| direct en | 844×390 end | ![before](direct-en-end/landscape-before.png) | ![after](direct-en-end/landscape-after.png) | ![diff](direct-en-end/landscape-diff.png) |
| transfer ko | 1280×720 | ![before](transfer-ko/pc-before.png) | ![after](transfer-ko/pc-after.png) | ![diff](transfer-ko/pc-diff.png) |
| transfer ko | 390×844 | ![before](direct-ko/mobile-before.png) | ![after](transfer-ko/mobile-after.png) | ![diff](transfer-ko/mobile-diff.png) |
| transfer ko | 320×640 | ![before](direct-ko/small-before.png) | ![after](transfer-ko/small-after.png) | ![diff](transfer-ko/small-diff.png) |
| transfer ko | 844×390 | ![before](direct-ko/landscape-after.png) | ![after](direct-ko/landscape-after.png) | ![diff](direct-ko/landscape-diff.png) |
| transfer ko | 844×390 end | ![before](direct-ko-end/landscape-before.png) | ![after](transfer-ko-end/landscape-after.png) | ![diff](transfer-ko-end/landscape-diff.png) |
| transfer en | 1280×720 | ![before](direct-en/pc-before.png) | ![after](transfer-en/pc-after.png) | ![diff](transfer-en/pc-diff.png) |
| transfer en | 390×844 | ![before](direct-en/mobile-before.png) | ![after](transfer-en/mobile-after.png) | ![diff](transfer-en/mobile-diff.png) |
| transfer en | 320×640 | ![before](direct-en/small-before.png) | ![after](transfer-en/small-after.png) | ![diff](transfer-en/small-diff.png) |
| transfer en | 844×390 | ![before](direct-en/landscape-after.png) | ![after](direct-en/landscape-after.png) | ![diff](direct-en/landscape-diff.png) |
| transfer en | 844×390 end | ![before](direct-en-end/landscape-before.png) | ![after](transfer-en-end/landscape-after.png) | ![diff](transfer-en-end/landscape-diff.png) |
