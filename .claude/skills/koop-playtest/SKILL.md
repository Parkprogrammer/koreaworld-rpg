---
name: koop-playtest
description: Reproduce KO-OP gameplay bugs through player input and verify the effect, persistence, and recovery. Use for interactions, activity rewards, controls, and missing prompts. 액티비티 보상, 상호작용, 입력, 안내 누락을 검증합니다.
---

# KO-OP gameplay checks / 플레이 검증

[한국어](#한국어) | [English](#english)

## 한국어

1. 먼저 플레이어가 겪는 증상을 한 문장으로 쓴다. 장소, 시작 상태, 입력, 기대하는 변화를 기록한다. 예를 들어 강에서 연습 물고기를 한 마리 잡으면 재미가 한 번 올라야 한다.
2. 경로를 고른다. 장소 등록과 진입은 `node tests/activity-entrances.mjs`, 휴대전화와 상호작용 버튼은 Chromium을 준비하고 `node tests/activity-phone.mjs`로 재현한다. 후자는 강을 가정한 시험 장면이다. 배포 지도에서 낚시터가 보인다는 증거로 쓰지 않는다.
3. 입력 직전과 직후 값을 비교한다. 낚시 예제는 `__game.life.state.n.fun`과 저장된 `seoulworld-rpg.life.v1`의 `n.fun`이 함께 80에서 95가 된다. 안내를 다시 열어도 보상이 중복되지 않아야 한다. 취소, 범위 이탈, 최대치 도달도 바뀐 경로에 맞춰 확인한다.
4. 실제 장면에서는 `npm run dev`로 서버를 띄우고 새 브라우저 문맥을 쓴다. 좌표로 접근해도 마지막 행동은 플레이어 입력으로 한다. 로딩이 사라지고 프레임이 진행됐는지 확인한다. 소품도 배치된 뒤에 관찰한다. 화면 문제라면 입력 전후 같은 카메라로 캡처하고 조작 버튼이 대상을 가리는지 본다.
5. 메뉴를 닫고 다시 움직인다. PC에서는 키를 뗀 뒤의 프레임, 터치에서는 버튼에서 손을 뗀 뒤의 프레임까지 본다. 같은 저장을 다시 불러와야 하는 기능은 새로 연 세션에서도 값을 확인한다. 기존 사용자의 저장을 바꾸지 않는다.

장소별 놀이의 경우 `node scripts/ci-tests.mjs only visit-namsangol.mjs visit-ikseon-pay.mjs`로 판이 끝나는 순간을 확인한다. 제기차기는 3번으로 개인 기록 경험치를 받아도 재미는 그대로다. 10번과 12번을 연달아 성공하면 판마다 한 번씩 오른다. 인형 뽑기는 빈 집게, 첫 성공, 재성공 순으로 확인한다. 마지막 모금이 입에 닿기 직전에 일어나면 나가는 중에 보상이 생기지 않아야 한다.

장소의 성공 처리가 한 번만 실행되는 지점에서 `K.fun()`을 호출한다. 일일 경험치 제한은 그 뒤에 확인한다. `K.reward()`는 기록 경신과 추가 보너스에도 쓰므로 각 지급을 따로 센다.

거리에서 E키 안내가 보이지 않으면 `public/interact/city-interact.js`가 선택한 `__game.interact.current`와 화면의 `button.ci-prompt`를 비교한다. 버튼 가운데에서 `document.elementFromPoint`가 버튼이나 그 안의 요소를 가리키는지 확인한 뒤 실제 키와 터치로 조작한다.

UI를 바꿨으면 [디자인 원칙](../../../design-principle/ui-ux/README.en.md)과 `AGENTS.md`의 검수를 따른다. 입력, 화면, 실제 상태, 저장값 중 처음 틀린 단계를 고친다. 화면만 갱신하고 보상 함수가 두 번 불리는 문제를 남기지 않는다.

환선굴은 `public/caves/room.js`에서 터치 조작을 처리한다. 휴대폰 검사에서 입장권 한 장으로 두 번 들어가고 두 번째 방문에 조이스틱과 점프 버튼으로 난간에 올랐다가 내려온다. 발 높이는 탐방로에서 0cm, 난간에서 105cm, 내려온 뒤 0cm다. 관람 보상은 `public/caves/site.js`에서 관람 구간의 90%를 넘어 정상 퇴장할 때 따로 확인한다.

## English

1. Write one player-visible symptom. Pin the place, initial state, input and expected effect. A practice catch on the river should reward the player once.
2. For registration and entry use `node tests/activity-entrances.mjs`. For phone actions and interaction buttons use `node tests/activity-phone.mjs` with Chromium installed. Its river is a fixture. Check placement separately in the streamed world.
3. Read the live and saved values on both sides of the input. In the fishing fixture, `__game.life.state.n.fun` and `n.fun` in `seoulworld-rpg.life.v1` both go from 80 to 95. Reopening the prompt must not pay again. Check cancellation, leaving range and the cap where relevant.
4. Start `npm run dev` in a fresh browser context. Coordinates can shorten the approach. Use player input for the last action. Wait for the loading overlay to clear, a new world frame and the relevant prop placement. For visual bugs, compare the same camera before and after the action, including any HUD obstruction.
5. Close the menu and move again. Observe a frame after key or touch release. For persistent effects, open another session with the same test save. Keep personal saves untouched.

Run `node scripts/ci-tests.mjs only visit-namsangol.mjs visit-ikseon-pay.mjs` to check the end of a round. A three-kick personal best earns XP alone. Ten kicks and then twelve each earn one fun boost. Try an empty claw, a win and a repeat win. Get up just before the last sip reaches the mouth and check that the exit animation cannot award it.

For visit games, call `K.fun()` once at the transition to success, before any daily XP limit. Track `K.reward()` separately because it also pays for personal records and extra bonuses.

For a missing street prompt, compare `__game.interact.current` from `public/interact/city-interact.js` with the visible `button.ci-prompt`. Check that `document.elementFromPoint` at its center hits the button or a descendant. Then exercise the keyboard and touch controls.

Follow [the design rules](../../../design-principle/ui-ux/README.en.md) and `AGENTS.md` for UI work. Isolate the first divergence among input, display, simulation and storage. Check that one interaction produces one effect.

Trace cave touch controls in `public/caves/room.js`. The phone test visits Hwanseongul twice on one ticket. On the second visit the stick and jump button take the feet from the trail to 105 cm and back to 0 cm. Check the tour reward separately in `public/caves/site.js` after passing 90% of the open trail and leaving normally.

[Routing, sources and updates / 선택, 출처와 갱신](../../../docs/GAME-SKILLS.md)
