# 일반철도와 고속철도 / Intercity rail

서울역 앞 파란 KTX 입구, 수서역 앞 보라색 SRT 입구, 영등포역 앞 붉은 무궁화호 입구에서 시작할 수 있습니다.
개찰구를 지나 방면을 확인하고 정차한 열차의 열린 문으로 걸어 들어갑니다. 노선도는 정차 순서를 확인하는 용도입니다.
다음 역에서 내리려면 객실에서 열린 문 쪽으로 걷습니다. 계속 타고 있으면 종점에서 자동으로 내립니다.

- 게임의 63개 역에서 KTX 6개 노선, SRT 2개 노선, 무궁화호 경부선이 양방향으로 운행합니다.
- 철도 개찰구에서 2,600원을 한 번 냅니다. 유료 구역 안에서는 갈아탈 수 있습니다. 도시철도로 갈아탈 때는 밖으로 나가 별도 입구로 들어가야 합니다.
- 정차 10초, 기본 배차 24초, 최고 속도 KTX 1,225 km/h, SRT 300 km/h, 무궁화호 150 km/h는 게임 설정입니다. 짧은 구간에서는 최고 속도에 도달하기 전에 감속합니다. 실제 시간표, 역별 승강장 번호, 운임과 다릅니다.
- 역 건물 앞의 출입구 위치와 대합실, 열차 길이는 플레이에 맞춰 단순화했습니다. 광명, 수서, 동탄은 지하 승강장으로 설정했습니다. 지상 선로 자료의 공백을 연결하는 구간과 터널은 추정치입니다.

## Routes and play

Walk through the signed entrance, pass the fare readers, then board through an open door on the correct platform. The route map is for information. Walk back out during a stop or stay aboard until the terminus. A single 2,600 won game fare covers transfers inside the paid intercity area. Leave the station to switch to urban rail. Urban transfer discounts and K-Pass credits do not apply to this fare.

The nine patterns run both ways with 10 second stops, a base interval of 24 seconds and game speed limits of 1,225 km/h for KTX, 300 km/h for SRT and 150 km/h for Mugunghwa. On short runs trains start braking before reaching their limit. Stations, coach lengths, fares and schedules are simplified for play. Gwangmyeong, Suseo and Dongtan use underground platforms. Entrances are estimates adjusted for obstacles when the street loads.

## 자료와 재생성 / Sources and rebuild

- KTX와 SRT 정차 순서는 기존 [여행 경로 자료](../../public/journey/rail-data.js)를 사용합니다. The six KTX and two SRT patterns come from the existing journey planner.
- 무궁화호는 [경부선 1153 열차](https://k-raildex.com/trains/korail/1153/) 정차역 29개를 사용합니다. The reverse service mirrors the same stops. The [station records](https://k-raildex.com/stations/stn-gwangmyeong/?tt=hsr) informed the station pins.
- 선로는 [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) via Overture, ODbL. Run `python3 scripts/bake-intercity-tracks.py` from the repository root with Python 3.10+ and Node. Local rail samples from `public/rail` and `public/korea/rw_*.json` are linked by distance and a gap penalty. Track IDs are not available for the entire journey. The Gwangmyeong approach uses estimated control points. The Suseo to Dongtan to PyeongtaekJije link uses an estimated tunnel. Other large gaps use covered sections. The game smooths the joins into each platform.
- `node tests/metro-walk.mjs` checks all directions. `node tests/metro-stations.mjs` walks the station fixtures, including the Seoul transfer. PR runs sample five intercity stations. `node tests/transit-transfer.mjs` checks the fare.
