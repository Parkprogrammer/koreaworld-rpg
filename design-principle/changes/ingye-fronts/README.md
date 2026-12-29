# 수원 인계동 나혜석거리 / Na Hye-seok Street, Suwon

기존 지역 지도와 간판을 기준으로 건물 64동의 창과 외벽, 상점 벽 84면의 180칸을 구분했습니다. 사진 대조 전이라 재료, 색, 창 간격, 층수와 가게 배치는 추정입니다. 출입문, 간판, 건물 도형과 높이는 그대로입니다.

The building outlines and signs are from the game's regional tiles. Finishes on 64 buildings and 180 signed bays on 84 walls are estimates by trade and mapped dimensions. No street photographs were available for comparison. Unmarked bays keep the original front.

Desktop, Korean, 1120 × 630, 13:00. Before = `49488d2d7b5a3e9ef1b7d309899127672a5d4723`. After = this commit. The night views are mobile emulation at 844 × 390, 21:00. Traffic, people and streaming vary.

| View | Before | After |
| --- | --- | --- |
| junction | ![Before](junction-before.jpg) | ![After](junction-after.jpg) |
| east | ![Before](east-before.jpg) | ![After](east-after.jpg) |
| alley | ![Before](alley-before.jpg) | ![After](alley-after.jpg) |
| west | ![Before](west-before.jpg) | ![After](west-after.jpg) |

![junction, night](junction-night.jpg)

![alley, night](alley-night.jpg)

## Reproduce

Start Vite on port 5199. Run the capture on the base and the feature branch separately.

```sh
URL='http://127.0.0.1:5199/?lang=ko&lat=37.264&lon=127.033&touch=0' VIEWS=scripts/ingye/views.json node scripts/snu-station/look.mjs OUT
```

Keep a copy of the views file outside the tree for the base. For mobile use touch=1, PHONE=1 and HOUR=21.
