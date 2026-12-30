# 대전 둔산동 타임월드 주변 / Dunsan-dong, Daejeon

타임월드 서쪽과 북쪽의 점포를 게임에서 추출한 벽의 방향과 간판 순서에 맞춰 배치했다. 백화점은 기존 랜드마크를 유지한다.

- 동쪽을 보는 상가와 서쪽을 보는 상가 사이의 카페 골목에서는 금은방의 진열창과 커피 가게의 천막, 면집의 나무살을 나눴다.
- 남쪽 음식점 골목에는 고깃집의 금속 차양과 접이문, 포차의 낮은 창을 배치했다. 학원이나 의원으로만 확인된 칸은 그대로 뒀다.
- 건물 중심과 높이는 지역 타일에서 읽었다. 실제 사진은 대조하지 못했다. 층수, 창 배열, 색, 마감, 진열 방식은 추정이다. 상호를 추가하거나 높이와 충돌 윤곽을 바꾸지 않았다.

Shop treatments follow the order of the in-game signs. Glazing, awnings and finishes are estimates. The department store landmark and all collision shapes stay unchanged. The views use world metres.

```sh
node scripts/regional-streets/build.mjs dunsan
node scripts/snu-station/fronts.mjs
node tests/regional-streets.mjs
node tests/storefronts.mjs
# Vite on port 5199
node scripts/regional-streets/walls.mjs dunsan /tmp/dunsan.json
VIEWS=scripts/dunsan/views.json node scripts/snu-station/look.mjs /tmp/dunsan-day
```
