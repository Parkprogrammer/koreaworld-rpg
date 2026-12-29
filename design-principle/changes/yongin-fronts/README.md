# 용인 보정동 카페거리 / Bojeong Cafe Street, Yongin

기존 지역 지도와 상가 벽을 기준으로 건물 86동의 창과 외벽, 상점 벽 104면의 189칸을 구분했습니다. 사진 대조 전이라 재료, 색, 창 간격, 층수와 가게 배치는 추정입니다. 출입문, 간판, 건물 도형과 높이는 그대로입니다.

The building outlines and signs are from the game's regional tiles. Finishes on 86 buildings and 189 bays on 104 walls are estimates by trade and mapped dimensions. No street photographs were available for comparison. No new shop names are added.

Desktop, Korean, 1120 × 630, 13:00. Before = `890f0daffea5344403e28cee10ea897d94ad8508`. After = this commit. The night views are mobile emulation at 844 × 390, 21:00. Traffic, people and streaming vary.

| View | Before | After |
| --- | --- | --- |
| study | ![Before](study-before.jpg) | ![After](study-after.jpg) |
| roastery | ![Before](roastery-before.jpg) | ![After](roastery-after.jpg) |
| plot | ![Before](plot-before.jpg) | ![After](plot-after.jpg) |
| books | ![Before](books-before.jpg) | ![After](books-after.jpg) |
| milk | ![Before](milk-before.jpg) | ![After](milk-after.jpg) |

![study, night](study-night.jpg)

![roastery, night](roastery-night.jpg)

## Reproduce

Start Vite on port 5199. Run the capture on the base and the feature branch separately.

```sh
URL='http://127.0.0.1:5199/?lang=ko&lat=37.3214&lon=127.11&touch=0' VIEWS=scripts/yongin/views.json node scripts/snu-station/look.mjs OUT
```

Keep a copy of the views file outside the tree for the base. For mobile use touch=1, PHONE=1 and HOUR=21.
