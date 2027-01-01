# 내 진료비만 내기 / Paying for one patient

- Before `aea23dc6d969ff1af085955d8bb533923340eec8`
- After `38e0d1ce1332d07c1b3d94dc4ad26ce650e854d0`
- Chromium 1280 x 720 keyboard, 390 x 844 touch, Korean and English. See `payment-ko` and `payment-en` for the before, after and diff images.

## 한국어

시민 A에게 미납액 10만 원이 있다. 시민 B로 바꾼 뒤 체력 40인 상태에서 2등급 응급실에 걸어 들어가 진료를 받고 다시 수납 창구로 간다. 이전에는 창구에 20만 원이 보였다. 지금은 B의 진료비 10만 원이 보인다. PC에서 E, 터치 화면에서 버튼을 눌러 결제하고 걸어 나온다. A로 돌아가도 미납 10만 원이 남는다. 기존 공동 저장값에서는 원래 환자를 알 수 없어 처음 활성화한 시민에게 한 번만 귀속한다.

## English

A owes 100,000 won. Switch to B, walk into a grade 2 emergency department at 40 HP, accept treatment and walk back to the desk. In both languages the same receipt changes from 200,000 won to B's own 100,000 won. Press E or tap the button, walk to the door and leave. Returning to A restores the original balance. A legacy shared balance has no patient ID, so it goes to the active citizen once.

## 검증 범위 / Scope

실제 응급실과 직원, 걸음, 시민 전환과 결제 조작을 사용했다. 진료 시간은 빨리 진행하고 지갑으로 들어온 요청과 저장액을 기록했다. 진료비는 게임의 추정값이다.

`npm run ui:visual` used the real room, crew, route, controls and body storage with controlled health, simulated time and an instrumented wallet. The camera is fixed for comparison. Staff idle motion can affect the diff. These are game estimates. No physical device or live server was used.

`node tests/er-room.mjs` covers a rejected debit, storage failure, interruption, an unpaid exit, double input and partial payment. `node tests/pc-life.mjs` covers portable saves. `node tests/visit-tongin-refund.mjs` also checks a failed write using the actual wallet.
