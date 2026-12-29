# 의정부 부대찌개거리 / Budae Jjigae Street, Uijeongbu

기존 지역 지도와 상가 벽을 기준으로 건물 149동의 창과 외벽, 상점 벽 178면의 282칸을 구분했습니다. 사진 대조 전이라 재료, 색, 창 간격, 층수와 가게 배치는 추정입니다. 출입문, 간판, 건물 도형과 높이는 그대로입니다.

The building outlines and signs are from the game's regional tiles. Finishes on 149 buildings and 282 bays on 178 walls are estimates by trade and mapped dimensions. No street photographs were available for comparison. No new shop names are added.

Desktop, Korean, 1120 × 630, 13:00. Before = `ed7a1a11f4ca3757a82f3d469f722cd53572be8b`. After = this commit. The night views are mobile emulation at 844 × 390, 21:00. Traffic, people and streaming vary.

| View | Before | After |
| --- | --- | --- |
| odeng | ![Before](odeng-before.jpg) | ![After](odeng-after.jpg) |
| stew | ![Before](stew-before.jpg) | ![After](stew-after.jpg) |
| east | ![Before](east-before.jpg) | ![After](east-after.jpg) |
| north | ![Before](north-before.jpg) | ![After](north-after.jpg) |

![odeng, night](odeng-night.jpg)

![stew, night](stew-night.jpg)

## Reproduce

Start Vite on port 5199. Run the capture on the base and the feature branch separately.

```sh
URL='http://127.0.0.1:5199/?lang=ko&lat=37.7446&lon=127.0495&touch=0' VIEWS=scripts/uijeongbu/views.json node scripts/snu-station/look.mjs OUT
```

Keep a copy of the views file outside the tree for the base. For mobile use touch=1, PHONE=1 and HOUR=21.
