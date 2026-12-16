# Samseong Station and COEX Artium

The long LED turns from the station toward Yeongdong-daero. The cladding,
inclined blade, V supports and lobby fit building 46 of `c_14_12` in the
game. The existing polygon still determines where one can walk or land.
The entrances are exterior details.

The first-party artwork of white egrets above a river, theatre poster and
ticket windows are generated offline. They occupy one 1024 × 512 image.
The two sides of the display sample a continuous scene. A smaller display
used to sit on the convention building farther north.

The footprint in the source map is approximate. The tagged height of 16 m
in Overture and the game's 39.9 m roof disagree. This model preserves the
game roof. The screen radius, area, doorway positions, roof structure, glow
and night occupancy are visual estimates. The small venue name is plain text.
No sponsor or commercial campaign is reproduced.

# 삼성역과 코엑스 아티움

삼성역에서 바라보면 한 장의 화면이 모서리를 돌아 영동대로까지 이어진다.
전시장에 축소해서 붙여 놓았던 전광판을 실제 아티움 위치로 옮겼다. 게임
지도 `c_14_12`의 46번 건물에 외장재와 로비, 위로 들린 지붕 차양과 V자
받침을 맞췄다. 보행과 옥상 착지는 원래 건물의 경계를 따른다. 출입구는
외관 표현이다.

강과 백로 그림, 작은 공연 포스터와 매표소는 생성기로 직접 그렸다. 주야간
표현을 한 장의 1024 × 512 이미지에 담았다. 외부의 사진과 광고는 포함하지
않는다. 아티움의 명칭만 일반 글자로 넣었다.

오버추어 지도에 기록된 높이 16m와 게임 지붕 높이 39.9m에 차이가 있어 게임
지붕을 유지했다. 화면의 반경과 면적, 출입구 위치, 지붕의 골조, 조명과
야간 창 안의 모습은 사진과 지형에서 추정했다.

## References / 참고 자료

- Overture Maps 2026-11-18.0, OpenStreetMap contributors, ODbL. Footprint
  `015d407a-cdaf-4733-a967-600d660e5b4f`, 코엑스 아티움 (무역회관)
- [Roof and approach from the south / 아티움과 남측 광장](https://commons.wikimedia.org/wiki/File:Park_Hyatt_Seoul_view.jpg)
- [Street-level media corner / 영동대로에서 본 곡면](https://commons.wikimedia.org/wiki/File:Teheran-ro_Yeongdong-daero_crossing_2.jpg)
- [Foyer, thin roof and the evening skyline / 로비와 차양, 밤 풍경](https://commons.wikimedia.org/wiki/File:Teheran-ro_Yeongdong-daero_crossing_3.jpg)
- [Scale relative to Trade Tower / 트레이드타워와의 크기 비교](https://commons.wikimedia.org/wiki/File:Teheran-ro_Yeongdong-daero_crossing_7.jpg)

## Rebuild / 재생성

Run from the project root with Blender 4.3, Pillow, Noto Sans CJK Bold
(SIL OFL 1.1) and the installed project tools. Set `COEX_FONT` if needed.
`station_coex.py` supplies the shared mesh and atlas code.

프로젝트 루트에서 Blender 4.3, Pillow, Noto Sans CJK Bold, 저장소 패키지를
사용한다. 글꼴 위치가 다르면 `COEX_FONT`를 지정한다. 내보내기 도구는
`station_coex.py`와 공유한다.

```sh
blender -b --factory-startup -t 1 --python-exit-code 1 -P scripts/blender/station_artium.py
node scripts/watermark-assets.mjs --file public/models/heroes/samseong-artium.glb
node tests/station-artium.mjs
```
