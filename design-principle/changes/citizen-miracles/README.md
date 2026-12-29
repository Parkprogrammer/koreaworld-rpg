# 시민의 소원 / Grant a citizen’s wish

| 기준 / Revision | Commit |
| --- | --- |
| Before, origin/main | `72a43176d0557e5943a54d7964b9e21f0290b03f` |
| After, feature code | `3d4e2a2120b1f0443d581674146f125ce990a9f2` |

## 한국어

나의 하루에 소원 들어주기를 추가했습니다. 기존 권능은 모두 남아 있습니다. 짧은 가로 화면에서는 다섯 가지 터치 권능을 두 열로 놓았습니다. 도움말에서 직접 이루는 오늘의 소원과 기도로 듣는 사연을 구분합니다.

두 버전 모두 한국어, Chromium 151, CSS 픽셀 기준입니다. [비교 시나리오](../../citizen-miracles.mjs)는 각 버전의 메뉴와 터치 조작, 생활 모듈을 마포구의 가상 시민 김지윤에게 연결합니다. 포만감은 27, 나머지 욕구는 54 이상입니다. 2026년 12월 20일 한국 시각 21시 15분에 분식집 사연의 첫 기적을 선택해 확정하고, 다음 게임 날 오전 10시에 뒷이야기를 엽니다.

같은 배경 위에 해당 조작부만 표시했습니다. 전체 메뉴의 다른 항목, 3D 장면, 카메라와 날씨, 주변 인물, 알림과 애니메이션을 제외했습니다. 강변 그림은 사연을 위한 삽화입니다. 새 창 세 장면은 메인에 없어 이전 이미지에 배경만 보입니다. 터치 권능 목록은 PC에 없습니다. 그 외 설명되지 않는 차이는 발견하지 못했습니다.

## English

My day adds Grant a wish while keeping every existing power. Short landscape screens use two columns for the five touch actions. Help distinguishes a citizen’s prayer from Today's wish, which the player completes in the world.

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
| [다음 날 / Next day](tomorrow/) | 14.17% | 28.64% | 36.50% |

`npm run ui:visual -- --before <main-root-url> --after <branch-root-url> --scenario design-principle/citizen-miracles.mjs --out <folder>`

`node tests/citizen-miracles.mjs --browser <branch-root-url>`
