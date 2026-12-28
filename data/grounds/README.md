# Open grounds outside Seoul / 서울 밖 야외 시설

Pitches, running tracks, playgrounds, golf courses, walls and fences, building sites, allotments and nurseries, quarries and landfills, masts, driving schools, dog parks and small standing things outside 13 km round Seoul City Hall and south of the border, from [Overture Maps](https://overturemaps.org) release 2026-12-16.0 (OpenStreetMap contributors, ODbL 1.0).
서울시청 13 km 밖, 휴전선 남쪽의 경기장, 달리기 트랙, 놀이터, 골프장, 담장과 울타리입니다. 출처는 Overture Maps 2026-12-16.0 (OpenStreetMap 기여자, ODbL 1.0)입니다.

| File | Rows | Read by |
|---|---:|---|
| `pitches.json.gz`, `tracks.json.gz` | 19,920 + 1,369 | `scripts/bake-grounds-pitches.mjs` |
| `playgrounds.json.gz` | 8,545 | `scripts/bake-grounds-playgrounds.mjs` |
| `golf.json.gz` | 8,220 | `scripts/bake-grounds-golf.mjs`, `scripts/paint-golf-ground.mjs` |
| `barriers.json.gz`, `barrier-areas.json` | 18,178 | `scripts/bake-grounds-barriers.mjs` |

## Rebuild / 다시 만들기

1. `python3 scripts/fetch-overture-grounds.py` and `python3 scripts/fetch-overture-barrier-areas.py` read the release from its public bucket.
2. Bake pitches, playgrounds and golf, in any order, then barriers: they stay off pitches and playgrounds that have a fence. / 경기장, 놀이터, 골프장을 먼저, 담장을 마지막에 만듭니다.
3. `node scripts/paint-golf-ground.mjs`, then `node scripts/paint-pitch-ground.mjs`, write fairways, rough and the ground under pitches and playgrounds into `public/korea/sg_*.bin`, so that no tree of the woods stands there. Run them again after `scripts/build-korea-school-grounds.py`, which writes the same files. / 학교 운동장 자료를 다시 만든 뒤에는 이 두 명령도 다시 실행합니다.

Every bake has `--check`, which only compares with what is written. / 모든 명령은 `--check`로 저장된 파일과 비교만 할 수 있습니다.

## Measured and estimated / 실측과 추정

- Measured: position, outline, and kind, surface, height or number of a hole where the map has them. / 실측: 위치, 윤곽, 지도에 적힌 종류, 바닥, 높이, 홀 번호.
- Estimated: the sport of pitches without one in the map (flag in the row), colours, floodlights, fences round pitches and playgrounds, the play equipment, pins, tee markers and distance stakes, the kind of most walls (72 %, flag in the row) and nearly all heights and gates. / 추정: 지도에 없는 종목(표시 있음), 색, 조명탑, 경기장과 놀이터 울타리, 놀이 기구, 깃발과 티 표시, 거리 말뚝, 담장 종류의 72%(표시 있음), 거의 모든 높이와 출입구.
