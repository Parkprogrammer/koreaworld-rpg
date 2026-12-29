# 안산 중앙역 로데오거리 / Rodeo Street, Jungang Station, Ansan

기존 지역 지도와 상가 벽을 기준으로 건물 48동의 창과 외벽, 상점 벽 35면의 147칸을 구분했습니다. 사진 대조 전이라 재료, 색, 창 간격, 층수와 가게 배치는 추정입니다. 출입문, 간판, 건물 도형과 높이는 그대로입니다.

The building outlines and signs are from the game's regional tiles. Finishes on 48 buildings and 147 bays on 35 walls are estimates by trade and mapped dimensions. No street photographs were available for comparison. No new shop names are added.

Desktop, Korean, 1120 × 630, 13:00. Before = `32df22da1f003e81b04ff9066adcf638703c4f7d`. After = this commit. The night views are mobile emulation at 844 × 390, 21:00. Traffic, people and streaming vary.

| View | Before | After |
| --- | --- | --- |
| bookshop | ![Before](bookshop-before.jpg) | ![After](bookshop-after.jpg) |
| arcade | ![Before](arcade-before.jpg) | ![After](arcade-after.jpg) |
| fashion | ![Before](fashion-before.jpg) | ![After](fashion-after.jpg) |
| flowers | ![Before](flowers-before.jpg) | ![After](flowers-after.jpg) |
| avenue | ![Before](avenue-before.jpg) | ![After](avenue-after.jpg) |

![bookshop, night](bookshop-night.jpg)

![arcade, night](arcade-night.jpg)

## Reproduce

Start Vite on port 5199. Run the capture on the base and the feature branch separately.

```sh
URL='http://127.0.0.1:5199/?lang=ko&lat=37.318&lon=126.837&touch=0' VIEWS=scripts/ansan/views.json node scripts/snu-station/look.mjs OUT
```

Keep a copy of the views file outside the tree for the base. For mobile use touch=1, PHONE=1 and HOUR=21.
