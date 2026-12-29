# 평택 송탄 신장쇼핑몰 / Sinjang Shopping Mall, Songtan, Pyeongtaek

기존 지역 지도와 상가 벽을 기준으로 건물 158동의 창과 외벽, 상점 벽 221면의 401칸을 구분했습니다. 사진 대조 전이라 재료, 색, 창 간격, 층수와 가게 배치는 추정입니다. 출입문, 간판, 건물 도형과 높이는 그대로입니다.

The building outlines and signs are from the game's regional tiles. Finishes on 158 buildings and 401 bays on 221 walls are estimates by trade and mapped dimensions. No street photographs were available for comparison. No new shop names are added.

Desktop, Korean, 1120 × 630, 13:00. Before = `73911ff9cb4114d0019c85d59162831286623ec1`. After = this commit. The night views are mobile emulation at 844 × 390, 21:00. Traffic, people and streaming vary.

| View | Before | After |
| --- | --- | --- |
| burger | ![Before](burger-before.jpg) | ![After](burger-after.jpg) |
| patch | ![Before](patch-before.jpg) | ![After](patch-after.jpg) |
| suits | ![Before](suits-before.jpg) | ![After](suits-after.jpg) |
| stew | ![Before](stew-before.jpg) | ![After](stew-after.jpg) |
| tacos | ![Before](tacos-before.jpg) | ![After](tacos-after.jpg) |
| market | ![Before](market-before.jpg) | ![After](market-after.jpg) |

![burger, night](burger-night.jpg)

![suits, night](suits-night.jpg)

## Reproduce

Start Vite on port 5199. Run the capture on the base and the feature branch separately.

```sh
URL='http://127.0.0.1:5199/?lang=ko&lat=37.0807&lon=127.052&touch=0' VIEWS=scripts/pyeongtaek/views.json node scripts/snu-station/look.mjs OUT
```

Keep a copy of the views file outside the tree for the base. For mobile use touch=1, PHONE=1 and HOUR=21.
