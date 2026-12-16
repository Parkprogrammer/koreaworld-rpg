# 삼성역 사거리 남측 두 동의 외장

글라스타워는 삼성역 3번과 4번 출구 쪽, 파크 하얏트 서울은 1번 출구 쪽에 있다. 원래 게임 청크와 두 전용 GLB의 좌표, 가시 거리, 지형 오프셋, 지상 충돌은 유지한다.

## 사진으로 확인한 부분

- [사거리 1번 사진](https://commons.wikimedia.org/wiki/File:Teheran-ro_Yeongdong-daero_crossing_1.jpg)에서 확인되는 호텔의 꺾인 유리 외벽, 매 층 은색 수평선, 저층부의 연속 기둥, 지붕의 돌출 금속 격자와 서쪽 긴 면 오른쪽의 PARK HYATT 한 줄을 반영했다.
- [사거리 5번 사진](https://commons.wikimedia.org/wiki/File:Teheran-ro_Yeongdong-daero_crossing_5.jpg) 왼쪽을 보면 여러 창에 걸쳐 하얗거나 따뜻한 빛이 이어지다가 꺼진 층을 만난다. 삼성역 3번이나 4번 출구 쪽에서 글라스타워의 북쪽 모서리를 올려다보면 층 사이의 금속 띠와 유리에 비친 밝은 하늘을 볼 수 있다.
- [사거리 6번 사진](https://commons.wikimedia.org/wiki/File:Teheran-ro_Yeongdong-daero_crossing_6.jpg)과 [7번 사진](https://commons.wikimedia.org/wiki/File:Teheran-ro_Yeongdong-daero_crossing_7.jpg)은 동쪽에서 본 글라스타워의 곡면, 상단 어두운 판과 흰 GLASS TOWER 한 줄, 그 아래 사선 부재 및 수평 유리창과 층별로 다른 사무실 빛을 보여 준다.
- 사진은 2022년의 참고 자료다. 사진 픽셀이나 외부 글꼴을 배포하지 않는다. 종전 자동 이름표의 최소 사각형 네 면 중 일부는 외벽을 벗어났으므로 그 두 행을 제거하고 확인된 면에만 직접 그린 글자를 입혔다. 기존 저층 상가 간판은 유지한다.

## 게임 좌표와 해석

글라스타워는 c_14_12의 79개 꼭짓점과 높이 138m, 호텔은 c_15_12의 20개 꼭짓점과 높이 100.9m를 사용한다. 모두 게임값이다. 출입구 차양의 정확한 위치와 폭, 층고, 외장 재질, 실내 가구, 조명을 켠 층과 색은 사진에서 영감을 얻은 추정이다. 실제 영업 시간과 객실 점유 상태를 나타내지 않는다. 글라스타워 유리에 비친 건물의 윤곽과 푸른 거리 불빛은 원근에 맞춘 그림이다. 모서리의 넓은 반사는 정점 색에 담아 두므로 보는 위치를 따라 움직이지 않는다. 옥상과 1층 상가에는 기존 건물 표현이 일부 보인다. 지붕의 격자 밑 재질과 뒷면 구조를 확정할 자료는 없다. 게임에서는 서쪽 외벽에서 1.65m 들어간 자리에 격자를 세우고 그 아래에 평평한 유리판을 받쳤다. 옥상 가장자리와 지상 보행로는 기존대로 지나갈 수 있다. 착지 높이는 모델 원점 기준 107.12m에서 지형 오프셋과 격자 사이 높이차를 반영한 지형 기준 105.305m다.

같은 정점의 이웃 벽 법선을 기준으로 모서리를 맞춘다. 두 겹의 작은 무늬를 생성 시점에 그려 낮의 유리와 야간 조명을 한 재질에 넣고, 두 번째 재질은 금속 단면에 사용한다. 기존의 건물당 2드로, 2천 삼각형과 28,000바이트 한도를 유지한다.

## 재생성

1. 저장소 루트에서 `node scripts/gen-samseong-station.mjs`를 실행한다. `scripts/samseong-glass.mjs`가 PNG를 메모리에서 그린다.
2. 기존 프로젝트 절차로 생성된 두 GLB에 지문을 적용하고 해당 레지스트리 두 행을 갱신한다. 자동 간판은 `scripts/build-tower-names.mjs`의 구역별 제외 조건으로 중복을 막는다.
3. `node tests/samseong-station.mjs`로 압축 형식, 지형 기준 차양 통과 높이, 곡면과 꺾이는 면의 연속성, 글자의 방향과 기존 상가 간판의 여유를 검사한다.

## Samseong Station

The photographs linked above establish the curved office frontage and the folded hotel curtain wall. In the office tower the broad strips of cool and warm light alternate with dark floors. The skyline and the blue reflections below are original approximations baked into the two maps and vertex tints. They are fixed in place. The lettering is redrawn on the observed face of each tower. The original chunk footprints and street collision remain unchanged. The rooftop grille sits on a new, inset landing surface. Its dimensions, glazed backing and depth are approximations. Canopy dimensions, internal lighting, furniture and the subdivision of the two envelopes are estimates. The reference images and external fonts are not embedded.
