# 군산시청 / Gunsan City Hall

## 위치와 자료 / Site and references

군산시청 남쪽 진입로는 타원형 화단을 두 갈래로 돈다. 가운데 계단과 양옆 경사로를 지나 같은 현관에 닿는다.

On the south side of Gunsan City Hall the drive splits around an oval garden. Central steps and side ramps lead to the same entrance.

- [군산시 온라인홍보포털, 시청사 전경 / Gunsan municipal archive, overview](https://uprbank.gunsan.go.kr/main/m28/view.do?cntsId=190)
- [군산시 온라인홍보포털, 시 청사 / Gunsan municipal archive, City Hall](https://uprbank.gunsan.go.kr/main/m30/view.do?cntsId=2289)
- OpenStreetMap contributors, [ODbL](https://www.openstreetmap.org/copyright). [Way 94665856](https://www.openstreetmap.org/way/94665856), [Way 1071041830](https://www.openstreetmap.org/way/1071041830), [Way 1071041831](https://www.openstreetmap.org/way/1071041831), [Way 1071041846](https://www.openstreetmap.org/way/1071041846).

모형의 최고점은 기준점 위 49.616m로 잡았다. 층별 높이와 지붕 단면, 창호, 마감, 조명, 조경과 보행로 경사는 외관 자료와 게임 지형을 바탕으로 추정했다.

The high point of the model sits 49.616 m above its local origin. Storey heights, roof profiles, windows, finishes, lighting, planting and path gradients are estimates based on exterior views and the terrain in the game.

## 외관과 진입로 / Exterior and approach

창 여덟 줄을 돌출부 모서리에서 꺾어 옆면으로 이었다. 옥상에는 승강기 기계실과 환기 루버를 구분했다. 광장에서는 초록색 지붕보다 차양 밑 짙은 테두리와 두 줄로 놓인 등이 먼저 보인다.

Eight rows of glazing turn the corners of a shallow projection. Two banks of louvres stand behind the lift housing. From the forecourt the dark edge and twin rows of lights under the canopy come into view before its green roof.

밤에 계단 끝선이 평평한 바닥과 섞여 보였다. 높이 16.5cm인 디딤판 네 장에 각각 빛이 이어지도록 하고, 보행면이 마지막 단에서 현관까지 끊기지 않는지 확인했다.

The stair edges were hard to distinguish from the flat paving at night. Light now reaches each of the four treads, which rise by 16.5 cm apiece. We checked the walking surface from the bottom step through to the doors.

## 재생성 / Reproduction

GLB 969,340 bytes, 18,848 triangles, 2 draws.

```sh
node scripts/gen-gunsan-city-hall.mjs
node tests/gunsan-city-hall.mjs
node tests/museum-entrance-cameras.mjs
```
