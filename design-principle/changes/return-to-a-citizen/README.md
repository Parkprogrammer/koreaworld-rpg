# 다른 탭에서 돌아온 시민의 받은 문자 / Coming back to the same citizen

PC | [이전 / Before](pc-before.png) | [변경 / After](pc-after.png) | [차이 / Diff](pc-diff.png)

터치 / Touch | [이전 / Before](mobile-before.png) | [변경 / After](mobile-after.png) | [차이 / Diff](mobile-diff.png)

Before `d44717371bc0aa401ff534781f1e9674aa0cf50d`

After `edb1e353a0695b482291153c9d78cefb55f3940e`

`npm run ui:visual` (Chromium, PC 1280 × 720, touch 390 × 844)

각 묶음에서 처음 두 줄은 PC에서 한국어, 영어 순서로 촬영했다. 터치 화면은 한 줄에 한국어, 영어 순서다.

In each group, desktop comes first in Korean and then English. Each touch row repeats both pairs in that order.

휴대폰과 생활 모듈을 같은 브라우저의 두 탭에서 연다. 2027년 7월 3일 오후 1시로 두 탭의 시계를 고정한다. 왼쪽에서 새 시민은 유진에게 분수 앞에서 만나자는 문자를 받는다. 오른쪽에서는 다른 탭에서 시민을 바꿨다가 돌아온 직후 도착 문자를 받는다. 이전 탭에서도 지호가 보낸 문자가 도착하고 생활 자동 저장이 돈다. 이 탭에서 현재 시민을 다시 선택해 받은 문자를 확인한다.

도시와 서버를 띄우지 않고 게임의 생활, 시민 전환과 문자함 코드를 사용했다. 연락처와 문자는 합성 표본이다. 서로 다른 탭이 같은 시민으로 계속 플레이하는 중에 동시에 쓴 모든 기록을 합치는 검사는 아니다.

Open two tabs with a shared local save. Keep both clocks at 13:00 KST on July 3, 2027. On the left Yujin suggests the fountain after a citizen switch. On the right Yujin has arrived after a round trip through the original citizen. A message from Jiho and a life autosave arrive in the stale tab. Reselect the active citizen and open the inbox there. Both new views keep Yujin's message.

The test uses the game's phone, life and switch functions, with synthetic conversations and a local fixture in place of the city and server. It does not measure simultaneous writes by two tabs that remain on one citizen.

두 번째 묶음에서는 한 시민이 30분 안에 문자 네 통을 받는다. 세 통은 연락처 위에, 첫 문장은 아래에 남는다. 오른쪽은 첫 문장을 검색한 결과다. 받은 문자가 한 통이라도 있으면 비어 있다는 문구가 사라진다.

The second group starts with a fresh inbox and four replies within half an hour. Three appear above the contacts. The first stays in the list below. The right column filters for the first reply. No populated inbox shows the empty state.

검색이 끝날 때까지 관련 없는 항목은 접고 검색어를 지우면 다시 펼친다.

Typing a search hides unrelated sections. Clearing the field restores the full list.
