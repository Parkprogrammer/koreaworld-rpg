# 서울 밖 생활 수용력과 섬 지역 인구 시뮬레이션

[English](#regional-capacity-and-island-populations)

500 m 칸별 거주, 일자리, 학교, 상점 방문, 여가 수용력은 건물 연면적과 상가 간판 수로 추정한다. 서울 전용 인구 모형이 맡는 칸은 제외한다. 거주 수용력은 시군구 주민등록 인구에, 일자리는 시도 고용에 맞춰 보정한다. 보정 배율에 상한과 하한이 있고 칸별로 반올림하므로 통계와 차이가 난다. 게임 속 통근량과 시간대별 인구도 추정치다.

## 지역을 정하는 방법

생성기는 [2026년 10월 1일 SGIS 경계 자료](../REGIONAL-AREAS.md)를 사용한다. 칸 중앙점이 한 시군구 안에 있으면 행정 중심지까지의 거리와 관계없이 그 지역을 쓴다. 일반구는 소속 시에 합치고 자치구는 구별한다. 인구 자료에 없는 인천 검단구와 영종구는 인천 내 45 km 이내 중심지로 추정한다. 경계가 겹치거나 작은 섬이 빠진 경우에는 기존 45 km 기준을 유지한다. 해안의 한 칸이 여러 지역에 걸칠 수 있다.

이번 자료에서 기존 방식과 비교해 52,766칸의 배정이 달라졌고 옹진군 171칸과 신안군 67칸을 포함해 296칸을 복원했다. 223,611칸 중 5,885칸은 경계가 불확실하고 592칸은 인천의 대체 중심지를 쓴다.

## 실행 중 동작

행정 경계 좌표는 생성기에만 필요하다. 16 km 타일의 칸당 16바이트 형식은 그대로다. 보통은 가까운 행정 중심지로 지역명을 붙인다. 주변에 중심지가 없으면 색인의 `islands`에 기록한 22개 타일의 시군구를 참고한다. 각 항목은 `[gx, gz, short, name]`이다. 한 타일 안에서도 다른 지역이나 소속이 불확실한 칸이 있을 수 있다. 빈 땅과 바다에 배정하는 지역 번호는 -1이다.

플레이어 주변 28 x 28칸의 중심을 8칸 간격으로 맞추면 경계가 확인된 외딴 지역 45곳 중 40곳에서 인구를 생성한다. 나머지 5곳은 추정 거주 수용력이 50명 이하다. 시뮬레이션 표본은 최소 3,000명이다. 주민이 더 적은 곳에서는 표본 한 명이 주민 한 명보다 작은 비중을 차지한다.

## 지역별 연령 구성

행정안전부의 2026년 11월 [주민등록 연령별 인구](../../data/social/korea-sigungu-age-2026-11.json)는 외국인을 제외한다. 시군구별 0~14세와 65세 이상 비율을 경계가 확인된 칸의 거주 수용력으로 가중 평균한다. 인천 영종구와 검단구도 연령 비율은 자체 자료를 쓴다. 566개 타일 중 526개에 확인된 거주 수용력이 있다. 총 41,769,959명분 중 41,563,956명분이다.

색인에 타일마다 두 연령 비율과 확인된 수용력 비율을 각각 1바이트로 담는다. 플레이어 주변에서 실제 읽은 칸의 거주 수용력에 비례해 이 값을 합산한다. 서울의 같은 달 등록 인구 9,267,084명 중 0~14세 787,559명과 65세 이상 1,974,574명을 기준으로 아동과 학생, 은퇴자 역할의 표본 추출 가중치를 조정한다. 확인되지 않은 비중은 시도 모형을 쓰며 시도 유소년 비율이 없으면 그 부분의 아동과 학생 가중치를 유지한다. 한 타일 안의 차이는 반영하지 못한다. 연령만으로 개별 주민의 재학이나 은퇴 여부를 알 수 없다.

## Regional capacity and island populations

The model estimates residents, jobs, school places, shop visits and leisure capacity in 500 m cells using building floor area and shop signs. It skips cells handled by Seoul's separate simulation. It scales housing to registered district populations and jobs to provincial employment. Scale limits and rounding per cell leave differences from published totals. Commuter flows and hourly populations are simulated estimates.

The offline compiler checks each cell centre against [SGIS boundaries dated 1 October 2026](../REGIONAL-AREAS.md). A unique district wins even far from its administrative centre. City wards roll up to their city while autonomous districts remain distinct. Geomdan and Yeongjong lack matching population figures, so they use a proxy within Incheon and within 45 km. Missing small islands and ambiguous boundaries retain the previous 45 km fallback. One coastal cell can span several districts.

Compared with the former centre-based method, 52,766 cells changed assignment. Another 296 cells were recovered, including 171 in Ongjin and 67 in Sinan. Of 223,611 cells, 5,885 have uncertain boundaries and 592 use Incheon proxies.

The client reads the same 16-byte rows in 16 km tiles. Boundary vertices stay offline. Runtime labels normally use nearby administrative centres. When none is nearby, the index supplies 22 tile hints in `islands`, each formatted as `[gx, gz, short, name]`. A tile can include other districts and unverified cells. Empty ground and water have district index -1.

The 28 by 28 player window snaps to an eight-cell grid. Of 45 isolated windows containing confirmed cells, 40 produce populations. The other five have estimated resident capacity of 50 or less. The minimum sample of 3,000 agents represents a weighted population, even in a village with fewer residents.

### Local age profiles

The [November 2026 MOIS register](../../data/social/korea-sigungu-age-2026-11.json) excludes foreign residents. The compiler averages district shares aged 0 to 14 and 65 or older across verified cells, weighted by their estimated resident capacity. Yeongjong and Geomdan use their own age records even when their capacity calibration relies on a nearby district. Verified cells account for 41,563,956 of 41,769,959 resident places across 526 of 566 tiles.

The optional `ages` block stores three bytes per tile in index order, encoded as base64. They are the two age shares and the fraction of resident capacity with confirmed coverage, each rounded to the nearest 1/255. Only resident capacity in the loaded window contributes to the runtime average. Child and student role weights use the younger share relative to Seoul's 787,559 of 9,267,084 residents. The retiree weight uses the older share relative to Seoul's 1,974,574. Unverified capacity retains the provincial model, with no youth adjustment where the projection lacks that series. The estimates cannot resolve differences inside a tile or establish individual student and retirement status.

## 재현 및 검증 / Reproduce and verify

전체 건물 타일과 [경계 자료](../REGIONAL-AREAS.md)가 필요하다. 아래 두 생성 명령은 결과 파일을 덮어쓴다. 검증 명령만 실행해도 된다.

Use the complete building tiles and [boundary snapshot](../REGIONAL-AREAS.md). The first two commands overwrite generated outputs. The remaining commands only check them.

```sh
node scripts/bake-korea-capacity.mjs
node scripts/bake-korea-pulses.mjs
node scripts/bake-korea-capacity.mjs --audit --check
node scripts/bake-korea-pulses.mjs --check
node --test tests/capacity-districts.mjs tests/capacity-ages.mjs tests/region-island-data.mjs
```

테스트는 타일 조회 횟수와 인구 객체가 참조하는 배열의 크기를 검사한다. 휴대폰 전체 메모리나 프레임 지연 시간은 기기에서 따로 측정해야 한다.

The tests bound tile lookups and typed array storage reachable from a population. Total mobile memory and frame latency require separate device measurements.
