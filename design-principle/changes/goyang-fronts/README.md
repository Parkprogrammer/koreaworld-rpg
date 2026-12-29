# 고양 일산 라페스타 / La Festa, Ilsan, Goyang

기존 지역 지도와 상가 벽을 기준으로 건물 32동의 창과 외벽, 상점 벽 31면의 148칸을 구분했습니다. 사진 대조 전이라 재료, 색, 창 간격, 층수와 가게 배치는 추정입니다. 출입문, 간판, 건물 도형과 높이는 그대로입니다.

The building outlines and signs are from the game's regional tiles. Finishes on 32 buildings and 148 bays on 31 walls are estimates by trade and mapped dimensions. No street photographs were available for comparison. No new shop names are added.

Desktop, Korean, 1120 × 630, 13:00. Before = `d33914485f3cb6aceb923c2fed3c5ce2aa91a011`. After = this commit. The night views are mobile emulation at 844 × 390, 21:00. Traffic, people and streaming vary.

| View | Before | After |
| --- | --- | --- |
| gallery | ![Before](gallery-before.jpg) | ![After](gallery-after.jpg) |
| cinema | ![Before](cinema-before.jpg) | ![After](cinema-after.jpg) |
| lens | ![Before](lens-before.jpg) | ![After](lens-after.jpg) |
| books | ![Before](books-before.jpg) | ![After](books-after.jpg) |
| plaza | ![Before](plaza-before.jpg) | ![After](plaza-after.jpg) |

![gallery, night](gallery-night.jpg)

![lens, night](lens-night.jpg)

## Reproduce

Start Vite on port 5199. Run the capture on the base and the feature branch separately.

```sh
URL='http://127.0.0.1:5199/?lang=ko&lat=37.661&lon=126.770&touch=0' VIEWS=scripts/goyang/views.json node scripts/snu-station/look.mjs OUT
```

Keep a copy of the views file outside the tree for the base. For mobile use touch=1, PHONE=1 and HOUR=21.
