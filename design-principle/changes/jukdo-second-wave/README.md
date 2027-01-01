# 죽도에서 두 번째 파도 타기 / A second wave at Jukdo

[이전 / Before](before.png) | [변경 / After](after.png) | [차이 / Diff](diff.png)

첫 파도에서 넘어지면 보드가 다시 바다를 향한다. 대여는 그대로 두고 해변을 향해 돌아설 때와 저을 때의 안내를 다시 한 번씩 보낸다. 낙수한 상태에서는 안내하지 않는다. 전진을 누른 채로 기다리는 동안에도 실제 조작에 필요한 말이 반복 알림으로 사라지지 않게 했다. 이미 끝낸 행동을 제때 확인할 수 있게 휴대폰 첫 줄에 필요한 동작을 담았다.

## 같은 입력으로 비교하기 / Reproducing the comparison

Before `c39b27709bb9e63c9d1a27f231ceb6e52355cc29` (identical surf and toast files to main `b4c46a811b9601fb010b8716e19e247f1fa2b0d6`). After `73e8ef3ad730378d8530f39d68fe404aec507396`.

1. From the activity app, visit Jukdo at 13:00 on 2026-10-11 with a 0.6 m wave reading. Start on a rented board. Paddle to the lineup and turn toward shore.
2. Hold forward and left while standing on the first wave to fall in the foam. The first ride ends after 52 m. Return to the board, paddle out again, turn and hold forward through the second ride. The character stands for a ride of 41 m in about 15 s. One rental costs 30,000 won.
3. The game logic uses a fixed 50 ms step with the beach fixture in `tests/visit-east-surf.mjs`. Both runs follow the same controls even if a direction is missing. The regression checks the message filter as well as the final balance. Both runs had identical results. The change gives the returning rider instructions at the relevant time.
4. The visual comparison replays the resulting event times through the actual browser message queue and rendering code on a fixed background. It isolates the controls from the 3D scene. At 90.10, 92.05 and 96.25 simulated seconds, the next turn, paddle and standing prompts appeared with delays of 0, 250 and 0 ms in the sample. The old UI was blank at the equivalent moments. These are simulated times, not device performance.

위쪽 네 줄은 PC 화면(1280 x 720), 아래쪽 두 줄은 휴대폰 화면(390 x 844)이다. 한국어, 영어 차례이며 각 묶음에서 왼쪽부터 회전, 전진, 파도 잡기, 결과 순서다.

Desktop fills the first four rows, touch the last two. Read across each language group in order, starting with Korean, then English. The frames show turning, paddling, catching the wave and the ride result.
