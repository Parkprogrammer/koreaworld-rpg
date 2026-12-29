# 대전 은행동 으능정이거리 / Eunhaeng-dong, Daejeon

스카이로드와 성심당 본점 골목에서 간판을 확인한 벽 89면에 206칸을 배치했다. 제과점 앞은 낮은 진열창과 갈색 천막, 케익부띠끄 쪽은 밝은 진열창과 줄무늬 차양, 구제 옷 가게는 접이창과 빛바랜 천막으로 구분했다. 스카이로드 구조물과 본점의 기존 벽돌 건물은 그대로 둔다.

- 건물 76동의 중심과 높이는 게임의 지역 타일에서 읽었다. 층수, 외장재, 색, 창 분할은 추정이다. 높이와 충돌 윤곽은 바꾸지 않는다.
- 간판 위치와 벽 방향, 칸 폭은 실행 중인 게임에서 읽었다. 상호는 추가하지 않았다. 본점 색은 `public/data/community.json`의 `daejeon-sungsimdang`을 따랐다.
- 거리 사진 대조 전이다. 진열창, 차양 및 장식은 모두 추정이며 비어 있는 칸은 기존 표현을 유지한다.

The 76 building treatments and 206 fitted bays on 89 shop walls are estimates based on game geometry and existing signs. No street photographs were available. The community bakery and the Skyroad landmark retain their existing models. The views file uses world metres.

```sh
node scripts/regional-streets/build.mjs eunhaeng
node scripts/snu-station/fronts.mjs
node tests/regional-streets.mjs
node tests/storefronts.mjs
# With Vite on port 5199
node scripts/regional-streets/walls.mjs eunhaeng /tmp/eunhaeng.json
VIEWS=scripts/eunhaeng/views.json node scripts/snu-station/look.mjs /tmp/eunhaeng-day
```
