# Activity arrivals and sleep / 액티비티 도착과 침대

Before `ad3dcf07a7bfa1c8a66893ba798aab4a8f3ee9a8`

After `dab70ee02ec35d67e3510803308b9dd543450213`

PC 1280 x 720, mobile 390 x 844. `npm run ui:visual` in Chromium, device scale 1.

2027년 7월 3일 오후 1시로 맞춰 액티비티 앱의 서핑, 낚시와 궁궐 선택, 화천 도착 직후와 준비된 상태, 첫 방문 안내를 비교했다. 가구 선택 760ms 뒤 ‘자기’ 버튼과 도움말에서 공백을 넣은 제주박물관 검색도 비교했다. 단색 배경 위에서 실제 메뉴와 상호작용을 분리해 촬영했으며 도시 렌더 속도나 실기기 터치 지연을 보여 주는 장면은 아니다. 별도 낚시 자세 비교는 2027년 1월 10일 12시 맑음, 강변 매표소에서 표 한 장을 산 뒤 84번 구멍에서 세 체형을 관찰했다. 손잡이와 손의 기준점 사이를 쟀고 손가락 관통 여부는 따로 측정하지 않았다. 아래 물수제비 장면은 실제 캐릭터 모형을 같은 체형 순서로 따로 촬영한 것이다. 준비 후 600ms에 두 번째로 누르고 810ms에 손에서 돌이 떠난다. 확대 그림의 Pinch는 엄지와 검지 사이 거리다. 수안보온천은 같은 7월과 2027년 1월 10일 오후 1시 한국 시각의 평탄 지형에서 운영 안내와 착석을 각각 확인했다. 경복궁은 첫 안내가 숨겨진 동일한 상태에서 입장료와 투어 초대장을 비교했다. 물수제비는 5m 앞에 수면이 시작되는 평탄 지형에서 접힌 메뉴와 펼친 상태를 비교했다. 서핑은 초보 안내를 켜고 탑승 입력 45초 뒤 첫 회전 메시지가 큐를 통과하는지 비교한다. 실내는 앉지 않고 집 안에서 다른 곳으로 가려 할 때의 문구다. 영문 회전 안내는 길이 때문에 다음 구절이 이어서 뜬다. Turn과 Exit는 마지막 두 안내 수정이 들어간 커밋으로, 다른 화면은 그 직전 커밋으로 촬영했다.

Matched July 3, 2027 at 1 pm KST fixtures show the phone activity rows and palace buttons, a pending and ready ice fishing prompt, and the first visit guide. Also shown are the bedroom choices 760 ms after opening and a Jeju museum search with spaces. The UI runs against a plain background. These captures do not measure device latency or 3D frame time. Separate WebGL model views compare an identical clear January 10, 2027 at noon, hole 84 after one ticket at the river booth. Rows show 1.51, 1.74 and 1.95 m adults. Columns show waiting, lifting, a bite close up and hooking. Grip distances measure anchor alignment. Finger clearance remains unmeasured. A separate model sequence shows the stone throw in the same height order. A second press at 600 ms leads to release at 810 ms. Pinch is the gap between thumb and index finger. Suanbo uses flat ground at the same July hour and on January 10, 2027 at 1 pm KST for the open bath. Gyeongbokgung compares a hidden first lesson with a mounted ticket and tour invite. For stone skipping, the closed and open trays use flat ground with water 5 m ahead. The late turn compares the actual message queue with a first walk open and the last press 45 seconds earlier. For the indoor message the player is standing inside a home and asks to travel elsewhere. Turn and Exit use `dab70ee02ec35d67e3510803308b9dd543450213`. Other UI rows use its parent `5e04111766a80d90a1fe2cb0e30501b615d291d7`. The only subsequent gameplay changes are the two notices. In English the longer turn cue continues on a second line in time.

| Screen | Before | After | Difference |
| --- | --- | --- | --- |
| Phone ko (pc) | [before](activity-top-ko/pc-before.png) | [after](activity-top-ko/pc-after.png) | [diff](activity-top-ko/pc-diff.png) |
| Phone ko (mobile) | [before](activity-top-ko/mobile-before.png) | [after](activity-top-ko/mobile-after.png) | [diff](activity-top-ko/mobile-diff.png) |
| List ko (pc) | [before](activity-list-ko/pc-before.png) | [after](activity-list-ko/pc-after.png) | [diff](activity-list-ko/pc-diff.png) |
| List ko (mobile) | [before](activity-list-ko/mobile-before.png) | [after](activity-list-ko/mobile-after.png) | [diff](activity-list-ko/mobile-diff.png) |
| Arrival ko (pc) | [before](ice-wait-ko/pc-before.png) | [after](ice-wait-ko/pc-after.png) | [diff](ice-wait-ko/pc-diff.png) |
| Arrival ko (mobile) | [before](ice-wait-ko/mobile-before.png) | [after](ice-wait-ko/mobile-after.png) | [diff](ice-wait-ko/mobile-diff.png) |
| Ice ko (pc) | [before](ice-start-ko/pc-before.png) | [after](ice-start-ko/pc-after.png) | [diff](ice-start-ko/pc-diff.png) |
| Ice ko (mobile) | [before](ice-start-ko/mobile-before.png) | [after](ice-start-ko/mobile-after.png) | [diff](ice-start-ko/mobile-diff.png) |
| Guide ko (pc) | [before](first-visit-ko/pc-before.png) | [after](first-visit-ko/pc-after.png) | [diff](first-visit-ko/pc-diff.png) |
| Guide ko (mobile) | [before](first-visit-ko/mobile-before.png) | [after](first-visit-ko/mobile-after.png) | [diff](first-visit-ko/mobile-diff.png) |
| Sleep ko (pc) | [before](sleep-ko/pc-before.png) | [after](sleep-ko/pc-after.png) | [diff](sleep-ko/pc-diff.png) |
| Sleep ko (mobile) | [before](sleep-ko/mobile-before.png) | [after](sleep-ko/mobile-after.png) | [diff](sleep-ko/mobile-diff.png) |
| Place ko (pc) | [before](find-ko/pc-before.png) | [after](find-ko/pc-after.png) | [diff](find-ko/pc-diff.png) |
| Place ko (mobile) | [before](find-ko/mobile-before.png) | [after](find-ko/mobile-after.png) | [diff](find-ko/mobile-diff.png) |
| Palaces ko (pc) | [before](palace-list-ko/pc-before.png) | [after](palace-list-ko/pc-after.png) | [diff](palace-list-ko/pc-diff.png) |
| Palaces ko (mobile) | [before](palace-list-ko/mobile-before.png) | [after](palace-list-ko/mobile-after.png) | [diff](palace-list-ko/mobile-diff.png) |
| Phone en (pc) | [before](activity-top-en/pc-before.png) | [after](activity-top-en/pc-after.png) | [diff](activity-top-en/pc-diff.png) |
| Phone en (mobile) | [before](activity-top-en/mobile-before.png) | [after](activity-top-en/mobile-after.png) | [diff](activity-top-en/mobile-diff.png) |
| List en (pc) | [before](activity-list-en/pc-before.png) | [after](activity-list-en/pc-after.png) | [diff](activity-list-en/pc-diff.png) |
| List en (mobile) | [before](activity-list-en/mobile-before.png) | [after](activity-list-en/mobile-after.png) | [diff](activity-list-en/mobile-diff.png) |
| Arrival en (pc) | [before](ice-wait-en/pc-before.png) | [after](ice-wait-en/pc-after.png) | [diff](ice-wait-en/pc-diff.png) |
| Arrival en (mobile) | [before](ice-wait-en/mobile-before.png) | [after](ice-wait-en/mobile-after.png) | [diff](ice-wait-en/mobile-diff.png) |
| Ice en (pc) | [before](ice-start-en/pc-before.png) | [after](ice-start-en/pc-after.png) | [diff](ice-start-en/pc-diff.png) |
| Ice en (mobile) | [before](ice-start-en/mobile-before.png) | [after](ice-start-en/mobile-after.png) | [diff](ice-start-en/mobile-diff.png) |
| Guide en (pc) | [before](first-visit-en/pc-before.png) | [after](first-visit-en/pc-after.png) | [diff](first-visit-en/pc-diff.png) |
| Guide en (mobile) | [before](first-visit-en/mobile-before.png) | [after](first-visit-en/mobile-after.png) | [diff](first-visit-en/mobile-diff.png) |
| Sleep en (pc) | [before](sleep-en/pc-before.png) | [after](sleep-en/pc-after.png) | [diff](sleep-en/pc-diff.png) |
| Sleep en (mobile) | [before](sleep-en/mobile-before.png) | [after](sleep-en/mobile-after.png) | [diff](sleep-en/mobile-diff.png) |
| Place en (pc) | [before](find-en/pc-before.png) | [after](find-en/pc-after.png) | [diff](find-en/pc-diff.png) |
| Place en (mobile) | [before](find-en/mobile-before.png) | [after](find-en/mobile-after.png) | [diff](find-en/mobile-diff.png) |
| Palaces en (pc) | [before](palace-list-en/pc-before.png) | [after](palace-list-en/pc-after.png) | [diff](palace-list-en/pc-diff.png) |
| Palaces en (mobile) | [before](palace-list-en/mobile-before.png) | [after](palace-list-en/mobile-after.png) | [diff](palace-list-en/mobile-diff.png) |
| bath-closed ko (pc) | [before](bath-closed-ko/pc-before.png) | [after](bath-closed-ko/pc-after.png) | [diff](bath-closed-ko/pc-diff.png) |
| bath-closed ko (mobile) | [before](bath-closed-ko/mobile-before.png) | [after](bath-closed-ko/mobile-after.png) | [diff](bath-closed-ko/mobile-diff.png) |
| bath-open ko (pc) | [before](bath-open-ko/pc-before.png) | [after](bath-open-ko/pc-after.png) | [diff](bath-open-ko/pc-diff.png) |
| bath-open ko (mobile) | [before](bath-open-ko/mobile-before.png) | [after](bath-open-ko/mobile-after.png) | [diff](bath-open-ko/mobile-diff.png) |
| bath-closed en (pc) | [before](bath-closed-en/pc-before.png) | [after](bath-closed-en/pc-after.png) | [diff](bath-closed-en/pc-diff.png) |
| bath-closed en (mobile) | [before](bath-closed-en/mobile-before.png) | [after](bath-closed-en/mobile-after.png) | [diff](bath-closed-en/mobile-diff.png) |
| bath-open en (pc) | [before](bath-open-en/pc-before.png) | [after](bath-open-en/pc-after.png) | [diff](bath-open-en/pc-diff.png) |
| bath-open en (mobile) | [before](bath-open-en/mobile-before.png) | [after](bath-open-en/mobile-after.png) | [diff](bath-open-en/mobile-diff.png) |
| Tour ko (pc) | [before](tour-ko/pc-before.png) | [after](tour-ko/pc-after.png) | [diff](tour-ko/pc-diff.png) |
| Tour ko (mobile) | [before](tour-ko/mobile-before.png) | [after](tour-ko/mobile-after.png) | [diff](tour-ko/mobile-diff.png) |
| Shore ko (pc) | [before](shore-ko/pc-before.png) | [after](shore-ko/pc-after.png) | [diff](shore-ko/pc-diff.png) |
| Shore ko (mobile) | [before](shore-ko/mobile-before.png) | [after](shore-ko/mobile-after.png) | [diff](shore-ko/mobile-diff.png) |
| Throw ko (pc) | [before](throw-ko/pc-before.png) | [after](throw-ko/pc-after.png) | [diff](throw-ko/pc-diff.png) |
| Throw ko (mobile) | [before](throw-ko/mobile-before.png) | [after](throw-ko/mobile-after.png) | [diff](throw-ko/mobile-diff.png) |
| Tour en (pc) | [before](tour-en/pc-before.png) | [after](tour-en/pc-after.png) | [diff](tour-en/pc-diff.png) |
| Tour en (mobile) | [before](tour-en/mobile-before.png) | [after](tour-en/mobile-after.png) | [diff](tour-en/mobile-diff.png) |
| Shore en (pc) | [before](shore-en/pc-before.png) | [after](shore-en/pc-after.png) | [diff](shore-en/pc-diff.png) |
| Shore en (mobile) | [before](shore-en/mobile-before.png) | [after](shore-en/mobile-after.png) | [diff](shore-en/mobile-diff.png) |
| Throw en (pc) | [before](throw-en/pc-before.png) | [after](throw-en/pc-after.png) | [diff](throw-en/pc-diff.png) |
| Throw en (mobile) | [before](throw-en/mobile-before.png) | [after](throw-en/mobile-after.png) | [diff](throw-en/mobile-diff.png) |
| Turn ko (pc) | [before](turn-ko/pc-before.png) | [after](turn-ko/pc-after.png) | [diff](turn-ko/pc-diff.png) |
| Turn ko (mobile) | [before](turn-ko/mobile-before.png) | [after](turn-ko/mobile-after.png) | [diff](turn-ko/mobile-diff.png) |
| Exit ko (pc) | [before](outside-ko/pc-before.png) | [after](outside-ko/pc-after.png) | [diff](outside-ko/pc-diff.png) |
| Exit ko (mobile) | [before](outside-ko/mobile-before.png) | [after](outside-ko/mobile-after.png) | [diff](outside-ko/mobile-diff.png) |
| Turn en (pc) | [before](turn-en/pc-before.png) | [after](turn-en/pc-after.png) | [diff](turn-en/pc-diff.png) |
| Turn en (mobile) | [before](turn-en/mobile-before.png) | [after](turn-en/mobile-after.png) | [diff](turn-en/mobile-diff.png) |
| Exit en (pc) | [before](outside-en/pc-before.png) | [after](outside-en/pc-after.png) | [diff](outside-en/pc-diff.png) |
| Exit en (mobile) | [before](outside-en/mobile-before.png) | [after](outside-en/mobile-after.png) | [diff](outside-en/mobile-diff.png) |

![Hwacheon poses before d532ca2eda43116c5e88756ee2e2236fe26a3fed](ice-pose-before.png)

![Hwacheon poses after 62b9cfbe6fc1dc7dd9ea2c9642bd1824b9c0d9c4](ice-pose-after.png)

![Stone skipping, instrumented character render / 물수제비 자세](stone-skip-poses.png)
