# Seongbukcheon | 성북천

The restored reach from Hansung University station to the Cheonggyecheon, 3.6 km. It is the second channel of `src/cheonggyecheon.js` and shares the walls, water, reeds and railings of the Cheonggyecheon.

한성대입구역에서 청계천까지 복원된 3.6km 구간입니다. 청계천과 같은 코드로 벽과 물, 갈대, 난간을 그립니다.

## What it follows | 근거

- Line, paths, footbridges: OpenStreetMap through Overture Maps (ODbL). The mapped length is 3.65 km, the published one 3.66 to 3.7 km.
- Street heights where main streets cross, from Sinseol-dong to Bomun: NGII HD road map (정밀도로지도, KOGL Type 1).
- Width 19 to 27 m: [Seoul Shinmun, 2009](https://go.seoul.co.kr/news/newsView.php?id=20090415027028). Names and order of the bridges: [Korean Wikipedia](https://ko.wikipedia.org/wiki/성북천).
- Path 3 m wide and painted: [Dongdaemun-gu, 2016](https://v.daum.net/v/iHpuKeH7CB). Green-grey path, narrow water in reeds, white railings, seats at Seongbuk-gu Office: photographs in [2020](https://mediahub.seoul.go.kr/archives/1502842), [2025](https://mediahub.seoul.go.kr/archives/2015670) and [November 2026](https://mediahub.seoul.go.kr/archives/2020158). They were only looked at.

## Estimates and limits | 추정과 한계

- Width at each point, bank shape, depth, stairs, stepping stones and the size of the seats are estimates.
- Above about 1 km from the upper end the terrain of the game stands 5 to 8 m over the survey, and the stream with it. 상류 약 1km는 게임 지형이 실측보다 5~8m 높고 물길도 함께 높습니다.
- The bed of the Cheonggyecheon goes down by up to 3.7 m round the mouth so that Seongbukcheon can run in under Cheonho-daero. Its walls are 7 to 11 m high there, because the streets above still stand too high. 합류부 부근 청계천 벽은 거리 지형이 높아 실제보다 높게 보입니다.
- Not built: the music fountain, the media facade, the tile murals, and the cherry trees along the street.

## Rebuilding | 다시 만들기

```sh
node scripts/grade-seongbukcheon.mjs --write
node scripts/build-cheonggyecheon.mjs
node scripts/build-seongbukcheon.mjs
node scripts/lower-cheonggye-footbridges.mjs
node scripts/trim-cheonggyecheon-paths.mjs
node scripts/build-seongbukcheon.mjs
node scripts/build-cheonggyecheon.mjs
node tests/seongbukcheon.mjs
```
