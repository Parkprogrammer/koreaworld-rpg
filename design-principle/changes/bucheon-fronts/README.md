# 부천역 북부 로데오거리 / Rodeo Street, Bucheon Station

기존 지역 지도와 상가 벽을 기준으로 건물 76동의 창과 외벽, 상점 벽 85면의 161칸을 구분했습니다. 사진 대조 전이라 재료, 색, 창 간격, 층수와 가게 배치는 추정입니다. 출입문, 간판, 건물 도형과 높이는 그대로입니다.

The building outlines and signs are from the game's regional tiles. Finishes on 76 buildings and 161 bays on 85 walls are estimates by trade and mapped dimensions. No street photographs were available for comparison. No new shop names are added.

Desktop, Korean, 1120 × 630, 13:00. Before = `a4c0ab151511a2736cf0e9ca553da4b967bf04c3`. After = this commit. The night views are mobile emulation at 844 × 390, 21:00. Traffic, people and streaming vary.

| View | Before | After |
| --- | --- | --- |
| rodeo | ![Before](rodeo-before.jpg) | ![After](rodeo-after.jpg) |
| toys | ![Before](toys-before.jpg) | ![After](toys-after.jpg) |
| photo | ![Before](photo-before.jpg) | ![After](photo-after.jpg) |
| cafe | ![Before](cafe-before.jpg) | ![After](cafe-after.jpg) |

![rodeo, night](rodeo-night.jpg)

![photo, night](photo-night.jpg)

## Reproduce

Start Vite on port 5199. Run the capture on the base and the feature branch separately.

```sh
URL='http://127.0.0.1:5199/?lang=ko&lat=37.4857&lon=126.782&touch=0' VIEWS=scripts/bucheon/views.json node scripts/snu-station/look.mjs OUT
```

Keep a copy of the views file outside the tree for the base. For mobile use touch=1, PHONE=1 and HOUR=21.
