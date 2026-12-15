# 63빌딩 / 63 Building

## 한국어

[공식 소개](https://www.63building.co.kr/about)와 [한강 쪽 석양 사진](https://www.63building.co.kr/images/about/hero-sunset.jpg)에서 유리의 세로 이음매와 밝은 가로 띠를 확인했다. [정면](https://commons.wikimedia.org/wiki/File:63_Building.jpg), [한강 쪽 측면](https://commons.wikimedia.org/wiki/File:Hangang_Bus_63_Building_20250918_%2801%29.jpg), [저녁](https://commons.wikimedia.org/wiki/File:63Building_Yeouido-dong_Seoul.jpg) 사진에서 끝으로 갈수록 넓어지는 하부, 측면 중앙의 긴 홈과 설비층 띠 두 쌍, 층마다 다른 불빛을 참고했다. 사진은 모델에 포함하지 않았다.

[높이 자료](https://ko.wikipedia.org/wiki/63빌딩)의 지붕 249.6m와 안테나 274m를 구분한다. 건물 위치, 폭, 깊이 곡선, 회전, 지형 아래 6m 기단과 충돌 범위는 기존 게임 값을 따른다. 기둥과 유리 간격, 입구, 옥상 기계, 반사와 야간 점등은 사진과 배치에 맞춘 추정이다. 한강 쪽 그늘에서도 하늘빛이 섞이도록 유리의 반사 방향을 조금 위로 기울였다. 로비 내부와 창문별 재실은 묘사다. 부속 건물과 주변 경사는 모델 범위에서 제외한다.

북측 출입구의 16단 계단과 남쪽 문턱 높이는 게임 지형에 맞춘 추정입니다. 계단은 외관이며 기존 충돌 영역을 유지합니다.

## English

The [site overview](https://www.63building.co.kr/about) and [riverside sunset view](https://www.63building.co.kr/images/about/hero-sunset.jpg) show narrow vertical joints and pale spandrels. The [front](https://commons.wikimedia.org/wiki/File:63_Building.jpg), [side from the Han](https://commons.wikimedia.org/wiki/File:Hangang_Bus_63_Building_20250918_%2801%29.jpg) and [evening](https://commons.wikimedia.org/wiki/File:63Building_Yeouido-dong_Seoul.jpg) views informed the flared base, recessed central spine, two pairs of service bands and uneven office lighting. All textures are generated, with no photographic assets included.

The [height reference](https://ko.wikipedia.org/wiki/63빌딩) distinguishes a 249.6 m roof from a 274 m mast. Placement, width, depth curve, bearing, 6 m skirt and collision follow the game profile. Mullion spacing, entrances, roof plant, reflections and lights are estimates. The glass uses slightly skyward shading normals to catch more sky light on the shaded river face. Interiors and lit rooms are illustrative. Annexes and terrain are outside this model.

## 재생성 / Rebuild

Blender 4.3, Pillow, Noto Sans CJK Bold (OFL 1.1), gltfpack, station_coex.py.

```sh
blender -b -t 1 --python-exit-code 1 -P scripts/blender/sky_63.py
node tests/63-building.mjs
```

회전 -0.38라디안은 모델에 포함한다. 높이 보존을 위해 위치 양자화를 끈다.

The model includes the -0.38 radian bearing. Leave position quantization off to preserve roof and mast heights.

The north staircase and south sill are fitted to the game terrain. These visual steps stay inside the original collision envelope.
