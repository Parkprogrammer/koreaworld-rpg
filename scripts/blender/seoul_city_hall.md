# 서울시청과 서울도서관 / Seoul City Hall and Metropolitan Library

서울광장 남쪽에서 북쪽을 향해 보는 건물이다. 좌표는 `world-static.json`의 `city-hall` 기준 미터이며 정면은 glTF +Z 방향이다. 기존 충돌 영역 안에 두 동을 배치하기 위해 가로 폭과 두 건물 사이 거리를 압축했다. 신청사 위쪽의 처마와 옥상 설비를 포함한 최고점은 기존 설정인 68m에 맞췄다. 도서관 정면 중심은 현장 사진에 보이는 상대적인 위치를 고려해 기준점에서 서쪽 4.8m에 놓았다. 좌표, 비례, 조명, 창 수와 세부 입면은 추정이며 시계는 고정이다.

View from Seoul Plaza looking north. Coordinates are local metres relative to the `city-hall` anchor in `world-static.json`. The front faces glTF +Z. The model compresses the widths and spacing of both buildings to fit the existing collision envelope. Its highest rooftop fixture follows the existing 68 m height. The library entrance sits 4.8 m west of the anchor to approximate the offset seen from the plaza. Placement, proportions, lighting, bay counts and facade details are estimates. The clock is static.

## 형태 참고 자료 / Visual references

- [서울광장 전경 / Seoul Plaza](https://commons.wikimedia.org/wiki/File:서울광장_전경.JPG). 두 동의 상대 위치와 광장을 향한 출입구 / Relative placement and approach.
- [서울시청 신청사 / City Hall, 2019-06-08](https://commons.wikimedia.org/wiki/File:Seoul_City_Hall_20190608_001.jpg). 신청사 상부의 말린 유리 처마와 삼각 유리면 / Rolled brow, structural glass and folded panels.
- [구 서울시청 / Old City Hall](https://commons.wikimedia.org/wiki/File:구_서울시청_(the_Old_Seoul_City_Hall).jpg). 모서리 곡선, 석재 줄눈, 출입구 주변과 시계 / Rounded corners, masonry, portal and clock.
- [옛 정면 / Earlier facade](https://commons.wikimedia.org/wiki/File:Seoul-City.Hall-02.jpg). 현수막이 가리지 않은 출입구 상부 창 배열 / Central windows visible without temporary banners.

사진은 형상과 재질의 참고에만 사용했다. 텍스처 두 장은 생성기가 직접 계산한다. 야간 발광은 기존 랜드마크의 시간대별 재질 전환을 사용하며 추가 동적 광원은 없다.

The photographs informed geometry and surface design. Both texture atlases are generated locally. The existing landmark time-of-day system controls emissive materials with no dynamic lights.

## 재생성 / Rebuild

Blender 4.3, [Noto Sans CJK Bold](https://github.com/notofonts/noto-cjk) (SIL Open Font License 1.1), npm `gltfpack`.

```sh
blender -b -t 1 --factory-startup --python-exit-code 1 -P scripts/blender/gen_seoul_city_hall.py
node tests/seoul-city-hall.mjs
```
