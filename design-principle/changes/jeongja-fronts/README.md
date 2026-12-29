# 성남 분당 정자동 카페거리 / Jeongja Cafe Street, Seongnam

기존 지역 지도와 상가 벽을 기준으로 건물 16동의 창과 외벽, 상점 벽 33면의 99칸을 구분했습니다. 사진 대조 전이라 재료, 색, 창 간격, 층수와 가게 배치는 추정입니다. 출입문, 간판, 건물 도형과 높이는 그대로입니다.

The building outlines and signs are from the game's regional tiles. Finishes on 16 buildings and 99 bays on 33 walls are estimates by trade and mapped dimensions. No street photographs were available for comparison. No new shop names are added.

상호를 확인한 27칸과 상호가 따로 없는 72칸을 구분했습니다. 계단 통로는 게임의 기존 판정으로 비워 둡니다.

27 bays have named signs. The other 72 use the existing generic signs. The game leaves stair entrances open.

Desktop, Korean, 1120 × 630, 13:00. Before = `485ad61eca11d1803f77b58b7db704af997d9e29`. After = this commit. The night views are mobile emulation at 844 × 390, 21:00. Traffic, people and streaming vary.

| View | Before | After |
| --- | --- | --- |
| terrace | ![Before](terrace-before.jpg) | ![After](terrace-after.jpg) |
| corner | ![Before](corner-before.jpg) | ![After](corner-after.jpg) |
| bookshop | ![Before](bookshop-before.jpg) | ![After](bookshop-after.jpg) |
| station | ![Before](station-before.jpg) | ![After](station-after.jpg) |

![terrace, night](terrace-night.jpg)

![corner, night](corner-night.jpg)

## Reproduce

Start Vite on port 5199. Run the capture on the base and the feature branch separately.

```sh
URL='http://127.0.0.1:5199/?lang=ko&lat=37.37&lon=127.106&touch=0' VIEWS=scripts/jeongja/views.json node scripts/snu-station/look.mjs OUT
```

Keep a copy of the views file outside the tree for the base. For mobile use touch=1, PHONE=1 and HOUR=21.
