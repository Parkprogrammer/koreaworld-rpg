# 전라남도립도서관 / Jeonnam Provincial Library

## 위치와 자료 / Site and references

무안군 삼향읍 남악로를 따라 전라남도립도서관의 긴 정면을 놓았다. 남도소리울림터 쪽에서 오면 건물 옆면의 나무 격자부터 보인다.

The long front of Jeonnam Provincial Library follows Namak-ro in Samhyang-eup, Muan. Approaching from Namdo Sori Hall brings the timber screen on the short wall into view first.

- [국가한옥센터 도립도서관 외관 / National Hanok Center exterior photographs](https://www.hanokdb.kr/map/hanokView?gubun=PUBLIC&pid=100189&lname=sub_01)
- [인문360 시설 소개 / Inmun360 library profile](https://inmun360.culture.go.kr/b2bc/com/src/fac/comSrcFaciDetail/43170040?menuCd=NS_SRC_FAC)
- OpenStreetMap contributors, [ODbL](https://www.openstreetmap.org/copyright). [Way 463672328](https://www.openstreetmap.org/way/463672328).

모형 기준점에서 지붕 꼭대기까지 높이는 27.416m로 잡았다. 지붕의 단면과 층별 높이, 창호, 마감, 조명, 조경과 보행로 경사는 외관 자료를 바탕으로 추정했다.

The model roof reaches 27.416 m above the local origin. Roof profiles, floor levels, windows, finishes, lighting, planting and path grades are estimates based on exterior views.

## 외관과 길 / Exterior and approach

세 지붕 중 가운데 용마루를 높이고 그 아래에 출입문을 두 줄로 나눠 달았다. 열람실 창 앞에 밝은 돌기둥을 세우고 돌판 사이로 한글 자음과 모음이 드러나게 했다. 남쪽에는 기울어진 태양광 차양이 있다.

The middle ridge rises above the two banks of entrance doors. Pale stone fins shade the reading windows. Raised Korean consonants and vowels leave the joints between the stone panels visible. A sloping solar canopy shades the south side.

처음에는 박공 아래 넓은 그늘에 기둥과 창문이 묻혔다. 처마까지 둥근 기둥과 나무 격자를 올리고 위층 창 앞에 열린 난간을 달았다. 가까이서 보면 난간 윗면과 그늘진 아래 가로대가 구분된다.

In the first study the posts and windows receded into a broad shadow. Round posts and latticework now reach the eaves, and open rails run in front of the upper windows. From below, light catches the handrail while the lower crosspiece stays in shade.

열람실 앞 자전거 보관대는 기존 지도 타일에서 도서관 모형으로 옮겼다. 세 줄의 중심과 간격을 유지하고 자전거 아홉 대에 페달과 받침대를 달았다. 처음에는 화단이 보관대 뒤쪽 양 끝을 가로막아 화단 길이를 줄였다. 이제 건물 쪽 통로에서도 양쪽으로 나올 수 있다.

The library model takes over the bicycle parking from the map tile. All three rows keep their original centres and spacing. Nine bicycles have pedals and kickstands. In the first layout the planters blocked the ends of the aisle behind the stands. Shorter beds let walkers leave by either end.

## 보행과 시야 / Walking and sight lines

일반 건물 1동을 이 모형으로 교체했다. 상세, 빠른 로딩, 오프라인 지형에서 게임의 보행 코드로 95개 경로를 각각 왕복했다. 총 235,140걸음에서 발이 뜨거나 계획한 경로에서 1mm 이상 벗어나는 경우는 없었다. 도로 경계에서는 138걸음의 높이 차가 20cm 이상이었다. 가장 큰 차이는 25.85cm였다. 해당 구간의 높이는 건물 교체 전과 0.1mm 이내에서 일치했다. 나머지 구간은 최대 17.15cm였다.

The model replaces 1 generic building. The walking code followed 95 routes in both directions on detailed, fast and offline terrain. Across 235,140 steps the walker stayed grounded and within 1 mm of the intended line. At road edges, 138 steps changed height by at least 20 cm, up to 25.85 cm. Heights there matched the original road to within 0.1 mm. Elsewhere the largest change was 17.15 cm.

지형 높이를 바꾼 뒤 다시 확인한 경우를 포함해 입구 주변에서 카메라와 모형 사이의 거리를 169회 측정했다. 가장 좁은 간격은 약 23.3cm였다.

We checked camera clearance at the entrances in 169 views, including a repeat after changing the ground height. The smallest gap was about 23.3 cm.

## 재생성 / Reproduction

GLB 1,250,776 bytes, 19,996 triangles, 2 draws.

```sh
node scripts/gen-jeonnam-provincial-library.mjs
node scripts/bake-grounds-points.mjs
node tests/jeonnam-provincial-library.mjs
node tests/museum-entrance-cameras.mjs
```
