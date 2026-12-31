# 서울어린이대공원 동물 관찰 / Seoul Children's Grand Park

비교 기준은 main `30fb5475e6`, 게임 변경은 `1538582a14`입니다. 두 버전에서 PC 1100×680, 모바일 390×844, 한국어와 영어로 도움말을 비교했습니다. 변경 전 검색 결과에는 동물원이 없습니다. 변경 후 다섯 목적지에서 사육장 앞 안내판으로 이동합니다.

Help was compared on main `30fb5475e6` and the game branch `1538582a14` in Korean and English. The new search result has five destinations. The isolated menu captures use the real help module and dictionaries on a common background. Orange highlights changed pixels.

| 화면 / View | 이전 / Before | 이후 / After | 차이 / Diff |
| --- | --- | --- | --- |
| PC 한국어 | ![](ko/pc-before.png) | ![](ko/pc-after.png) | ![](ko/pc-diff.png) |
| PC English | ![](en/pc-before.png) | ![](en/pc-after.png) | ![](en/pc-diff.png) |
| 모바일 한국어 | ![](ko/mobile-before.png) | ![](ko/mobile-after.png) | ![](ko/mobile-diff.png) |
| Mobile English | ![](en/mobile-before.png) | ![](en/mobile-after.png) | ![](en/mobile-diff.png) |

## 게임에서 보기 / In game

브라우저에서 각 언어로 새 게임을 시작하고 도움말에서 어린이대공원 또는 Grand Park를 검색합니다. 맹수마을을 선택하고 도착 후 F 키나 터치 버튼으로 관찰합니다. 게임 시각은 6월 12일 정오, 기온은 25.2℃였습니다. 도움말 비교와 별도로 게임 전체 화면을 캡처했습니다. 변경 전에는 목적지가 없어 같은 좌표로 직접 이동했습니다.

Start the game in each language, search Help for Grand Park and select Predator Village. Press F or tap the observation button. These are full gameplay screenshots from Chromium with low graphics, a June 12 noon clock and 25.2°C. The main build has no jump button, so the baseline uses the same coordinates directly (37.549032, 127.082680). Camera orientation changes on observation. Mobile captures use touch emulation.

| 기기 / Device | 한국어 | English |
| --- | --- | --- |
| PC | ![](ko/pc-game.png) | ![](en/pc-game.png) |
| Mobile | ![](ko/mobile-game.png) | ![](en/mobile-game.png) |

[기존 부지 / Original site](ko/site-before.png) | [코끼리사 / Elephant yard](ko/site-after.png)

## 도움말 비교 재현 / Reproduce the Help comparison

두 버전의 Vite 서버를 각각 5791과 5792에서 실행합니다. Start Vite for main on 5791 and the feature branch on 5792.

```sh
dir=design-principle/changes/neungdong-zoo
npm run ui:visual -- --before http://127.0.0.1:5791/ --after http://127.0.0.1:5792/ --scenario "$dir/scenario.mjs" --out "$dir"
```

[서울시설공단 관람안내 / Zoo visitor guide](https://www.sisul.or.kr/open_content/childrenpark/guidance/animal/guide.jsp) | [음악분수 / Fountain](https://sisul.or.kr/open_content/childrenpark/guidance/fun/water.jsp) | [© OpenStreetMap contributors, ODbL](https://www.openstreetmap.org/copyright)

야외 사육장 형태, 마릿수와 이동 경로는 게임용 추정치입니다. Outdoor enclosures, animal counts and motion paths are estimates for the game.
