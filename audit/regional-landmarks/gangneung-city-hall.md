# 강릉시청 / Gangneung City Hall

## 위치와 자료 / Site and references

강릉시청은 경사면을 따라 낮은 건물이 이어지고 그 뒤로 사무동이 솟는다. 진입로의 삼각형 녹지를 돌아가면 현관이 나온다.

The low wings of Gangneung City Hall follow the hillside below an office tower. The approach curves past a triangular planting bed to the entrance.

- [강릉시청 경관조명 점등식 / Lighting at Gangneung City Hall, Enews Today](https://www.enewstoday.co.kr/news/articleView.html?idxno=2507889)
- OpenStreetMap contributors, [ODbL](https://www.openstreetmap.org/copyright). [Way 356865465](https://www.openstreetmap.org/way/356865465).

모형의 최고점은 기준점 위 77.468m로 잡았다. 층별 높이와 지붕 단면, 창호, 마감, 조명, 조경과 보행로 경사는 외관 자료와 게임 지형을 바탕으로 추정했다.

The high point of the model sits 77.468 m above its local origin. Storey heights, roof profiles, windows, finishes, lighting, planting and path gradients are estimates based on exterior views and the terrain in the game.

## 외관과 진입로 / Exterior and approach

푸른 띠창의 곡면을 따라 작은 환기창을 내고 꼭대기는 기둥과 가로대 사이로 하늘이 보이도록 열었다. 북쪽에서는 현관 뒤에 숨은 둥근 지붕이 드러난다.

Small vents project from the curved bands of blue glass. The sky shows between posts and crossbars at the top. From the north, a barrel roof comes into view behind the lobby.

현관 표지가 문 중심에서 비껴나 석재 기둥에 가려졌다. 문 위로 옮겨 양쪽 기둥 사이에 맞추고, 정면과 옆 출입구의 조명이 보행로에 닿게 했다. 문턱과 차도의 높이 차가 큰 곳은 완만하게 연결했다.

The sign sat off the door axis and a stone fin obscured it. It now sits over the doors between the two inner fins. The lights under both canopies reach the walking surface. Graded paving connects the thresholds to the drive.

## 재생성 / Reproduction

GLB 970,356 bytes, 19,393 triangles, 2 draws.

```sh
node scripts/gen-gangneung-city-hall.mjs
node tests/gangneung-city-hall.mjs
node tests/museum-entrance-cameras.mjs
```
