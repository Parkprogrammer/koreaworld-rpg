# 문화역서울284와 서울역 / Culture Station Seoul 284 and Seoul Station

두 역사 모두 광장 쪽인 동쪽(glTF +X)을 바라본다. `world-static.json`의 `seoul-station` 기준점에서 남쪽(+Z)으로 120m 이동하면 신역사 출입구가 보인다. 좌표는 미터 단위다. 하나의 근접 GLB로 교체해 원거리 실루엣과 구역사, 선로 양쪽의 기존 충돌 영역 세 개를 유지한다.

Both station entrances face east toward the square (glTF +X). The modern entrance is 120 m south (+Z) of the `seoul-station` origin in `world-static.json`. A single near GLB works with the existing distant silhouette and three collision volumes, one for the old station and two flanking the tracks.

## 형태 참고 자료 / Visual references

- [구역사 정면 / Historic facade, 2018-11-22](https://commons.wikimedia.org/wiki/File:Old-Seoul-station-20181122-072336.jpg). 녹청 돔과 방사창, 아치 양쪽의 작은 탑, 박공과 벽돌 모서리의 석재 / Patinated dome, radial fanlights, twin turrets, gables and masonry quoins.
- [신역사와 광장 / Modern station and plaza, 2018-11-22](https://commons.wikimedia.org/wiki/File:Seoul-station-20181122-072342.jpg). 유리 입면의 흰색 한영 역명, 돌출 처마, 출입구 위의 차양과 사선 부재 / Stacked white lettering on dark glass, projecting eave, entrance canopy and inclined supports.
- [선로 쪽 / Trackside view](https://commons.wikimedia.org/wiki/File:Seoul_Station_Train_Tracks.jpg). 선로와 역사 사이의 높이차와 철골 / Relative levels and steelwork.
- [옛 출입구 / Earlier entrance](https://commons.wikimedia.org/wiki/File:Seoul_station_(OLD).JPG). 중앙 시계와 창 비례 / Clock and window proportions.

사진은 형상과 색을 비교하는 데 썼다. 생성기가 석재와 벽돌 줄눈, 창호와 실내 조명을 512px 텍스처 두 장에 그린다. 기존 랜드마크의 야간 발광 제어를 따르며 시계는 고정이다. 간판 글자는 메시로 만들었다.

Pictures informed the geometry and palette. The generator draws masonry joints, glazing and interior light patterns into two 512 px texture atlases. The existing landmark night cycle controls emission. The clock is static and letters are mesh geometry.

## 추정 범위 / Estimates

실제 측량 자료가 없는 지붕 곡률과 건물 폭, 창 수, 후면, 남쪽 연결통로, 야간 점등은 추정이다. 두 역사의 간격과 신역사 중앙의 아치형 지붕은 기존 원거리 모델에 맞췄다. 동쪽 지면 경사에 맞춰 문과 계단을 배치했다. 신역사 아래 선로 위로 기준점 높이에서 8m 이상 공간을 남겼다. 영업 시설과 상업 표지는 생략했다.

Roof curvature, widths, window counts, rear elevations, the southern link and evening occupancy are estimates. Station spacing and the vaulted central roof follow the existing far model. Doors and steps follow the terrain at the east entrance. The hall keeps the track space open to at least 8 m above the landmark origin. Shop interiors and commercial signs are omitted.

## 재생성 / Rebuild

Blender 4.3, [Noto Sans CJK Bold](https://github.com/notofonts/noto-cjk) (SIL Open Font License 1.1), npm `gltfpack`.

```sh
blender -b -t 1 --factory-startup --python-exit-code 1 -P scripts/blender/station_seoul.py
node tests/seoul-station-asset.mjs
node tests/seoul-station.mjs
```
