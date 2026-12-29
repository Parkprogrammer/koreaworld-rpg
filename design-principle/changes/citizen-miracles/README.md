# 시민의 소원 / Grant a citizen’s wish

| 기준 / Revision | Commit |
| --- | --- |
| Before, origin/main | `6b0cc9d589f10872bd4342423ce1bd0d1976ac6e` |
| After, feature code | `84972d6e146a9882d7a6383f45eba17c1125f365` |

## 플레이 화면 / In the game

다 같이 저녁을 먹고 싶은 가상 시민의 식탁 위에 옛 사진을 띄웠습니다. 답장에 나온 이야기가 일기에도 한 번 남습니다. 아래 세 장은 한국어, 터치 화면 430 x 932, Chromium 151, 최저 화질에서 3D 장면을 켜고 촬영했습니다. 같은 조건의 전후 비교는 다음 절에서 다룹니다.

A fictional resident misses family dinners. Choose to show an old photograph above the table. The family gathers and the reply appears once in the diary. These three screenshots follow a single play session in Korean with 3D rendering enabled on the lowest preset in Chromium 151 at 430 x 932. The matched comparisons follow below.

| 기적 선택 / Choose | 답장 / Reply | 일기 / Diary |
| --- | --- | --- |
| [![저녁 식탁의 소원 / Family dinner](play/choice.png)](play/choice.png) | [![식구들이 모인 이야기 / The family gathers](play/reply.png)](play/reply.png) | [![오늘의 기록 / Today’s entry](play/diary.png)](play/diary.png) |

## 한국어

나의 하루에 소원 들어주기를 추가했습니다. 도움말에서 직접 이루는 오늘의 소원과 기도로 듣는 사연을 구분합니다.

터치 권능은 기존 네 가지와 소원 들어주기까지 모두 보입니다. 세로 공간이 부족하면 두 열로 놓고, 폭까지 좁으면 단어 단위로 줄을 바꿉니다. 653 x 280에서는 원래 화면 위로 벗어났던 변신과 순간이동도 세 열 배치로 다시 누를 수 있습니다.

기적을 고르면 확인 버튼이 보일 만큼만 스크롤합니다. 짧은 가로 화면에서는 사연을 읽는 동안 왼쪽에 시민 이름과 닫기 버튼이 남습니다. 다음 날 화면은 새 기적을 고르기 전이라 후일담부터 보입니다.

두 버전 모두 한국어, Chromium 151, CSS 픽셀 기준입니다. [비교 시나리오](../../citizen-miracles.mjs)는 각 버전의 메뉴와 터치 조작, 생활 모듈을 마포구의 가상 시민 김지윤에게 연결합니다. 포만감은 27, 나머지 욕구는 54 이상입니다. 2026년 12월 20일 한국 시각 21시 15분에 분식집 사연의 첫 기적을 선택해 확정하고, 다음 게임 날 오전 10시에 뒷이야기를 엽니다.

같은 배경 위에 해당 조작부만 표시했습니다. 전체 메뉴의 다른 항목, 3D 장면, 카메라와 날씨, 주변 인물, 알림과 애니메이션을 제외했습니다. 강변 그림은 사연을 위한 삽화입니다. 새 창 세 장면은 메인에 없어 이전 이미지에 배경만 보입니다. 터치 권능 목록은 PC에 없습니다. 그 외 설명되지 않는 차이는 발견하지 못했습니다.

## English

My day adds Grant a wish. Help distinguishes a citizen’s prayer from Today's wish, which the player completes in the world.

The five touch powers use two columns on short screens and wrap at word boundaries on narrow ones. At 653 x 280, the original vertical stack clips Suit up and Teleport above the viewport. Three columns keep all five buttons within reach.

Selecting a miracle scrolls just enough to reveal Confirm. On short landscape displays the name and Close button stay on the left while the letter scrolls. The next day opens on the follow-up, before selecting a new miracle.

Both revisions use Korean, Chromium 151 and CSS pixels. The [scenario](../../citizen-miracles.mjs) mounts each revision's menu, touch controls and life module for the same fictional citizen, Kim Jiyun in Mapo-gu. Fullness starts at 27, all other needs at 54 or higher. Select and confirm the first miracle in the snack shop story at 21:15 KST on December 20, 2026. Reopen at 10:00 on the following game day.

The captures isolate the controls on a shared backdrop. They exclude unrelated menu sections, the 3D world, camera, weather, crowds, notifications and animation. The riverside is an illustration. The three new dialog states have blank baselines. The touch menu has no desktop counterpart. No other differences remain unexplained.

## 바뀐 픽셀 / Changed pixels

| 화면 / View | PC 1280 x 720 | Touch 390 x 844 | Touch 844 x 390 |
| --- | ---: | ---: | ---: |
| [나의 권능 / My powers](menu/) | 4.54% | 8.42% | 17.89% |
| [도움말 / Help](help/) | 0.71% | 2.22% | 1.95% |
| [터치 권능 / Powers](powers/) | N/A | 2.84% | 4.20% |
| [기도 / Prayer](wish/) | 12.96% | 26.50% | 30.94% |
| [답장 / Reply](reply/) | 6.76% | 14.34% | 16.69% |
| [다음 날 / Next day](tomorrow/) | 14.17% | 28.64% | 36.51% |

| 추가 터치 화면 / Additional touch views | 320 x 440 | 653 x 280 |
| --- | ---: | ---: |
| [터치 권능 / Powers](powers/) | 11.84% | 8.75% |
| [기도 / Prayer](wish/) | 45.68% | 38.83% |
| [답장 / Reply](reply/) | 26.56% | 21.82% |
| [다음 날 / Next day](tomorrow/) | 48.64% | 40.06% |

`npm run ui:visual -- --before <main-root-url> --after <branch-root-url> --scenario design-principle/citizen-miracles.mjs --out <folder>`

`node tests/citizen-miracles.mjs --browser <branch-root-url>`
