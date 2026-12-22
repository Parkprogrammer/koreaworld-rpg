# Two-wheelers

[한국어](#한국어)

Scooter, delivery scooter, rural motorbike, bicycle and public bikes, drawn again from scratch. The rural motorbike is now a real step-through underbone (17 inch spoked wheels, leg shields, round lamp on the handlebar, lying engine) instead of a repainted scooter. The bicycle model no longer contains a person: the game's own citizens ride the street bikes, and the player's avatar rides the rented one.

| Model | Before | After | Diff |
| --- | --- | --- | --- |
| 125 cc scooter | ![before](scooter-before.png) | ![after](scooter-after.png) | ![diff](scooter-diff.png) |
| Delivery scooter and rider | ![before](delivery-scooter-before.png) | ![after](delivery-scooter-after.png) | ![diff](delivery-scooter-diff.png) |
| Rural motorbike | ![before](rural-motorbike-before.png) | ![after](rural-motorbike-after.png) | ![diff](rural-motorbike-diff.png) |
| Bicycle | ![before](bicycle-before.png) | ![after](bicycle-after.png) | ![diff](bicycle-diff.png) |
| Public bike station | ![before](public-bike-station-before.png) | ![after](public-bike-station-after.png) | ![diff](public-bike-station-diff.png) |
| Player on a rented bike, in the game | ![before](in-game-ride-before.png) | ![after](in-game-ride-after.png) | ![diff](in-game-ride-diff.png) |

- Before is `main` 97f016ac, After is this branch. 1100 x 620 px, the same camera and light in each row. Orange marks changed pixels.
- The first five rows come from a standalone viewer. The last row is the running game. There the street trees and shadows had loaded further in one shot, so the background differs a little too.
- [Delivery scooter and rural motorbike in the game](in-game-motorbikes.jpg) (After only).
- [A citizen riding in the street](in-game-cyclist.jpg) (After only: riders are picked at random).
- Shapes are original designs without makers' marks. Dimensions are estimates of ordinary vehicles of each class.

Triangles:

| Model | Before | Now, near | Now, far |
| --- | --- | --- | --- |
| Scooter you drive | 5,966 | 18,299 | |
| Delivery scooter, rider apart | 1,240 + 340 | 14,231 + 4,208 | |
| Rural motorbike, rider apart | 1,296 + 340 | 11,068 + 4,208 | |
| Street bicycle | 572 with its rider | 5,984 within 45 m | 516 |
| Station with three bikes | 897 | 17,940 within 32 m | 2,352 |

## 한국어

스쿠터, 배달 스쿠터, 시골 오토바이, 자전거, 따릉이를 처음부터 다시 만들었다. 시골 오토바이는 색만 바꾼 스쿠터였는데, 17인치 살바퀴와 다리 가리개, 핸들 위 둥근 전조등, 누운 엔진을 갖춘 실제 언더본 모양으로 바꿨다. 자전거 모델에는 더 이상 사람이 들어 있지 않다. 거리 자전거에는 게임 속 시민이, 빌린 따릉이에는 플레이어의 아바타가 앉아 페달을 밟는다.

- Before는 `main` 97f016ac, After는 이 브랜치다. 1100 x 620 px이고 줄마다 카메라와 빛이 같다. 주황색이 바뀐 픽셀이다.
- 위 다섯 줄은 별도 뷰어, 마지막 줄은 실행 중인 게임 화면이다. 게임 화면은 가로수와 그림자를 불러온 정도가 달라 배경도 조금 다르다.
- [게임 속 배달 스쿠터와 시골 오토바이](in-game-motorbikes.jpg)도 After만 있다.
- [거리에서 자전거를 타는 시민](in-game-cyclist.jpg)은 탈 사람이 무작위라 After만 있다.
- 실제 상표와 엠블럼이 없는 자체 디자인이며, 치수는 같은 급의 일반 차량을 본뜬 추정값이다.

| 삼각형 수 | 이전 | 가까울 때 | 멀 때 |
| --- | --- | --- | --- |
| 직접 타는 스쿠터 | 5,966 | 18,299 | |
| 배달 스쿠터 + 운전자 | 1,240 + 340 | 14,231 + 4,208 | |
| 시골 오토바이 + 운전자 | 1,296 + 340 | 11,068 + 4,208 | |
| 거리 자전거 | 사람 포함 572 | 45 m 안 5,984 | 516 |
| 자전거 세 대가 선 대여소 | 897 | 32 m 안 17,940 | 2,352 |
