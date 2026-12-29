# 국립민속박물관 파주 / National Folk Museum of Korea, Paju


## 위치와 자료 / Site and references

경기 파주시 탄현면 헤이리로 30에 있는 개방형 수장고다. 서울 종로구의 국립민속박물관은 그대로 두었다. 건원엔지니어링이 기록한 규모는 지하 1층, 지상 2층, 연면적 10,202㎡다.

The open storage museum stands at 30 Heyri-ro in Tanhyeon-myeon, Paju. The museum in Jongno, Seoul, is separate and unchanged. Kunwon Engineering reports two storeys and one basement level with a total floor area of 10,202 square metres.

- [렉터스의 정면, 유리 로비와 수장 타워 사진 / LECTUS, entrance, glazing and display towers](https://lectus.kr/%EC%8B%9C%EA%B0%84%EC%9D%84-%EB%93%9C%EB%9F%AC%EB%82%B8-%EA%B3%B5%EA%B0%84-%EA%B5%AD%EB%A6%BD%EB%AF%BC%EC%86%8D%EB%B0%95%EB%AC%BC%EA%B4%80-%ED%8C%8C%EC%A3%BC/)
- [건원엔지니어링의 규모와 조감도 / Kunwon Engineering, dimensions and aerial perspective](https://www.kunwoneng.com/ko/project/127/%EA%B5%AD%EB%A6%BD%EB%AF%BC%EC%86%8D%EB%B0%95%EB%AC%BC%EA%B4%80-%EA%B0%9C%EB%B0%A9%ED%98%95%EC%88%98%EC%9E%A5%EA%B3%A0)
- OpenStreetMap contributors, [ODbL](https://www.openstreetmap.org/copyright). [Way 1034082931](https://www.openstreetmap.org/way/1034082931).

모형 기준점에서 가장 높은 부분까지 19.53m로 잡았다. 높이, 창호, 마감재와 조명, 조경 및 보행로 경사는 추정값이다.

The model rises 19.53 m above its local origin. Height, windows, finishes, lighting, planting and walkway grades are estimates.

## 외관과 길 / Exterior and approach

길게 이어진 뒷동에서 두 동이 돌출하고 그 사이의 유리 로비는 한 칸 물러난다. 양 끝에는 창살을 닮은 이중 금속 테를 두르고, 로비 앞에는 지붕보다 높은 세로 날을 세웠다. 항아리 유리 장식과 세 수장 타워의 수납칸, 병과 그릇 실루엣은 새로 그렸다.

Two wings project from a long rear range. Double steel flanges frame their windows. Taller fins stand forward of the recessed lobby glass. The jar graphic, storage racks and silhouettes of bottles and bowls are new drawings.


첫 모형의 빈 돌마당에 줄눈과 좌판이 달린 화단을 추가했다. 좌판이 발목 높이의 충돌 검사에서 빠지지 않게 한 뒤 폭을 73cm 줄여 양옆 길을 남겼다. 6단 계단에서 갈라지는 경사로는 양쪽 모두 통행할 수 있다. 포장 끝은 기존 별동이 시작하기 약 1.5m 전에 지면으로 내려간다.

The first unbroken stone apron now has joints and low planters with wooden seats. The seats are included in the walking collision check. Making the planters 73 cm narrower preserves the paths beside them. The flights to either side of the six steps are sloped walks. The paving ends about 1.5 m before a retained outbuilding.

## 보행과 시야 / Walking and sight lines

기존 일반 건물 한 동을 교체했다. 상세, 빠른 로딩, 오프라인 지형에서 게임의 보행 코드로 53개 경로를 각각 왕복했다. 총 159,576스텝에서 발이 뜨거나 계획한 경로에서 1mm 이상 벗어난 경우는 없었다. 한 걸음의 최대 높이 차는 17.50cm였다.

The model replaces one generic building. The walking code followed 53 routes in both directions on detailed, fast and offline terrain. Across 159,576 steps the walker stayed grounded and within 1 mm of the intended line. The largest vertical step was 17.50 cm.

출입구에서 카메라와 모형 표면 사이의 거리를 76회 측정했다. 지형 높이를 바꾼 뒤의 재검사를 포함해 가장 좁은 간격은 약 18.7cm였다.

We measured the gap between the camera and the model on 76 views at the entrances, including a repeat after a change of ground height. The smallest gap was about 18.7 cm.

## 재생성 / Reproduction

GLB 848,056 bytes, 13,610 triangles, 2 draws.

```sh
node scripts/gen-paju-folk-archive.mjs
node tests/paju-folk-archive.mjs
node tests/museum-entrance-cameras.mjs
```
