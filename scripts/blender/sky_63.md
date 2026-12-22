# 63빌딩 / 63 Building

## 한국어

[한강철교][rail]와 [한강버스][bus]에서 본 [본관][front]의 굽은 하단, 측면 중앙 홈, 두 쌍의 설비층 띠와 옥상 철탑을 참고했다. [동작대교][bridge]와 [공식 석양 사진][sun]에서 보이는 유리의 색 변화, [한강공원][park]과 [저녁 사진][dark]의 길게 이어진 사무실 조명과 모서리의 붉은 불빛도 반영했다.

[높이 자료][height]에 따라 지붕은 249.6m, 안테나는 274m다. [건물 외곽][outline]과 [상부 평면][top]의 긴 변을 게임 좌표로 투영해 0.669라디안의 회전을 얻었다. 게임 지면, 인접 상가와 차양을 고려한 배치(북위 37.519811도, 동경 126.940283도)는 지도상 외곽 중심보다 약 5m 남동쪽이다. 폭은 게임의 52m를 유지했다. 북서쪽 두 계단과 남동쪽 여덟 계단은 이 지형에 맞춘 추정이다.

기단과 계단은 외관용으로 충돌 범위 안에 있다. [공식 소개][site]의 실내 이미지는 디자인 참고용이다. 입구의 형태, 기계실, 창별 점등과 반사는 추정이다. 금빛 유리는 하늘을 비추는 금속성 거울로 두고, 판마다 약 0.5도의 기울기를 법선 맵(추정)으로 넣었다. 아래 네 층은 실제 줄눈 형상을 둔다. 사진은 모델에 포함하지 않았다.

## English

The [railway bridge][rail] and [river bus][bus] views of the [tower][front] show the flared base, recessed spine, two pairs of service bands and open roof mast. The glass tint follows [sunset from Dongjak Bridge][bridge] and the [official photograph][sun]. The [riverside park][park] and [evening][dark] views informed the lit office runs and red corner lights.

The [height reference][height] gives a 249.6 m roof and a 274 m mast. The long edges of the [building][outline] and [upper plan][top] give a rotation of 0.669 radians in game coordinates. The model sits at 37.519811 N, 126.940283 E, about 5 m southeast of the centre of the mapped footprint. This keeps the adjoining shop, an awning and a clear passage. It retains the game's 52 m width. The two northwestern steps and eight southeastern steps follow this terrain.

The skirt and stairs are visual elements inside the collision box. The [official interiors][site] are design references. Entrances, roof plant, occupancy and reflections are estimates. The gold panes are metallic mirrors of the live sky. A normal map tilts each sheet by about half a degree (estimate), and the lowest four floors have modelled joints. All textures are generated without using the source photos as assets.

지도 참고 / Map reference © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL.
## 재생성 / Rebuild

Blender 4.3, Pillow, gltfpack, station_coex.py.

회전은 모델에 구웠다. 두 높이를 유지하려면 위치 양자화를 끈다.
The model includes the bearing. Keep position quantization off to preserve both heights.

```sh
node scripts/align-63-building.mjs --write
blender -b -t 1 --factory-startup --python-exit-code 1 -P scripts/blender/sky_63.py
node scripts/watermark-assets.mjs --register public/models/heroes/63-building.glb
node scripts/verify-asset-watermark.mjs --file public/models/heroes/63-building.glb --blind
node tests/63-building.mjs
```

[site]: https://www.63building.co.kr/about
[sun]: https://www.63building.co.kr/images/about/hero-sunset.jpg
[front]: https://commons.wikimedia.org/wiki/File:63_Building.jpg
[rail]: https://commons.wikimedia.org/wiki/File:Cityscape_of_Yeouido_skyscrapers_and_Hangang_Railway_Bridge_20240501113854.jpg
[bus]: https://commons.wikimedia.org/wiki/File:Hangang_Bus_63_Building_20250918_%2801%29.jpg
[bridge]: https://commons.wikimedia.org/wiki/File:Yeouido_sunset_seen_from_Dongjak_Bridge_20230726.jpg
[park]: https://commons.wikimedia.org/wiki/File:63_Building_and_Yeouido_Han_River_Park_at_Night.jpg
[dark]: https://commons.wikimedia.org/wiki/File:63Building_Yeouido-dong_Seoul.jpg
[height]: https://ko.wikipedia.org/wiki/63빌딩
[outline]: https://www.openstreetmap.org/way/64989671
[top]: https://www.openstreetmap.org/way/463188395
