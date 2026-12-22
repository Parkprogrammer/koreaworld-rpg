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

Every model has three versions of the same drawing ([side by side](three-versions.jpg): detailed, plain, far):

| Triangles | Before | Detailed | Plain | Far |
| --- | ---: | ---: | ---: | ---: |
| Scooter you drive | 5,966 | 9,464 | 5,027 | 1,383 |
| Delivery scooter | 1,240 | 9,991 | 5,493 | 1,493 |
| Rural motorbike | 1,296 | 8,390 | 5,077 | 1,458 |
| Rider of both | 340 | 2,419 | 1,451 | 781 |
| Street bicycle | 572 with a person | 9,402 | 4,900 | 516 |
| Public bike | 897 for a whole station | 9,474 | 5,280 | 738 |

- Detailed bicycles appear within 14 m (12 m at a station) on medium graphics quality and up. Plain ones reach 45 m (32 m at a station), and low quality uses them up close too.
- Street scooters are switched by the shared street traffic code. On medium quality and up they are detailed within 25 m, plain to 60 m and far beyond. Low quality uses the plain one up to 60 m. The scooter you drive is always near and shows the detailed version for now.
- [In the running game](in-game-versions.jpg), enlarged: detailed at 6 m, plain at 35 m and far at 75 m, by day and at night. The switches were checked in the game on both quality levels.
- These distances are for a 60 degree view and grow while the player zooms in.

## 한국어

스쿠터, 배달 스쿠터, 시골 오토바이, 자전거, 따릉이를 처음부터 다시 만들었다. 시골 오토바이는 색만 바꾼 스쿠터였는데, 17인치 살바퀴와 다리 가리개, 핸들 위 둥근 전조등, 누운 엔진을 갖춘 실제 언더본 모양으로 바꿨다. 자전거 모델에는 더 이상 사람이 들어 있지 않다. 거리 자전거에는 게임 속 시민이, 빌린 따릉이에는 플레이어의 아바타가 앉아 페달을 밟는다.

- Before는 `main` 97f016ac, After는 이 브랜치다. 1100 x 620 px이고 줄마다 카메라와 빛이 같다. 주황색이 바뀐 픽셀이다.
- 위 다섯 줄은 별도 뷰어, 마지막 줄은 실행 중인 게임 화면이다. 게임 화면은 가로수와 그림자를 불러온 정도가 달라 배경도 조금 다르다.
- [게임 속 배달 스쿠터와 시골 오토바이](in-game-motorbikes.jpg)도 After만 있다.
- [거리에서 자전거를 타는 시민](in-game-cyclist.jpg)은 탈 사람이 무작위라 After만 있다.
- 실제 상표와 엠블럼이 없는 자체 디자인이며, 치수는 같은 급의 일반 차량을 본뜬 추정값이다.

모델마다 같은 도면에서 만든 세 버전이 있다([나란히 보기](three-versions.jpg): 디테일, 일반, 멀리).

| 삼각형 수 | 이전 | 디테일 | 일반 | 멀리 |
| --- | ---: | ---: | ---: | ---: |
| 직접 타는 스쿠터 | 5,966 | 9,464 | 5,027 | 1,383 |
| 배달 스쿠터 | 1,240 | 9,991 | 5,493 | 1,493 |
| 시골 오토바이 | 1,296 | 8,390 | 5,077 | 1,458 |
| 두 오토바이의 운전자 | 340 | 2,419 | 1,451 | 781 |
| 거리 자전거 | 사람 포함 572 | 9,402 | 4,900 | 516 |
| 따릉이 | 대여소 전체 897 | 9,474 | 5,280 | 738 |

- 디테일 자전거는 그래픽 품질이 보통 이상일 때 14 m 안(대여소는 12 m)에서 나온다. 일반 버전은 45 m(대여소는 32 m)까지 쓰고, 낮은 품질에서는 가까이서도 쓴다.
- 도로의 스쿠터는 거리 차량 공용 코드가 버전을 바꾼다. 중화질 이상에서는 25 m까지 디테일, 60 m까지 일반, 그 밖은 멀리 버전이다. 저화질은 60 m까지 일반 버전이다. 직접 타는 스쿠터는 늘 가까이 있어 지금은 디테일 버전을 쓴다.
- [실행 중인 게임 화면](in-game-versions.jpg)을 확대한 것으로, 왼쪽부터 6 m 디테일, 35 m 일반, 75 m 멀리이고 위는 낮, 아래는 밤이다. 전환은 두 화질 모두 게임에서 확인했다.
- 거리는 시야각 60도 기준이고, 확대해서 보면 그만큼 늘어난다.
