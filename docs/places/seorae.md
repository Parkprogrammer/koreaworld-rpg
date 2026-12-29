# 서래섬과 반포 쪽 물길 / Seorae Island and the Banpo side channel

## 섬에 들어가는 길

서래1교부터 서래3교까지 동쪽에서 서쪽 순서입니다. 세 다리는 각각 하나의 보행면을 유지합니다. 다리 난간에 달리는 화분과 꽃은 가까이 왔을 때 추가합니다. 플레이어가 떠나거나 자세한 모형을 그릴 여유가 없으면 장식만 먼저 빠집니다. 꽃을 보이는 기간은 5월부터 9월로 추정했습니다. 서래3교에는 흰색 난간과 접어 놓은 차단기, 공원에서 들어갈 때 오른쪽에 있는 표지를 넣었습니다.

기존 수면의 직선 경계가 섬 남쪽 물길을 잘랐습니다. 같은 수면의 남쪽 삼각형 하나에 정점 6개를 추가해 물길을 덮습니다. 발밑 높이가 수면보다 낮을 때만 수영할 수 있습니다. 다리 위의 보행면과 둑에서는 수영을 시작하지 않습니다.

섬과 둑의 높이는 도로 경사와 다리 접속부를 맞추기 위한 추정치입니다. 서래2교 남쪽의 위아래 길은 서로 다른 높이를 유지하고 낮은 길만 다리로 잇습니다. 아래의 항공사진과 사진 자료는 형상과 위치를 확인하는 데만 썼습니다. 촬영 시점에 따라 난간과 식생이 달라 보입니다. 실제 측량 높이와 나무별 정확한 위치는 확인하지 못했습니다.

## Crossing the channel

The bridges run east to west, numbered 1 to 3. Each has a single walkable deck. The local Banpo batch adds brackets and flowers near the visitor. Seasonal changes or a full batch can remove the trim while the deck stays in place. May through September is an estimate. Bridge 3 has straight white rails, an open barrier and a sign on the right when entering from the park.

A straight edge in the old river mesh cut across the channel. Six more vertices in the existing mesh extend its south edge. The swimmer uses the water height and local depth away from the main current. The dry banks and the decks stay walkable. The lower path south of Bridge 2 meets the landing. The upper path keeps its separate grade.

The bank profiles, tree positions, rail dimensions and colours are estimates. The photos span different years. The game does not include any image pixels from these sources.

## 사진과 지도 / References

- [서울연구원 전경 / Seoul Institute overview](https://data.si.re.kr/photo/06O02707Da22000), [다리와 수목 / Bridge approaches](https://data.si.re.kr/photo/06O02704Da22000)
- [난간과 상판 / Deck and rails](https://data.si.re.kr/sites/default/files/photos6/06O02714Da30000.jpg), [꽃 장식 / Flower baskets](https://data.si.re.kr/photo/06O02718Da80000)
- [2025년 5월 서쪽 입구 / West entrance, May 2025](https://www.ohmynews.com/NWS_Web/View/at_pg.aspx?CNTN_CD=A0003127127)
- [서쪽 끝 / West end](https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/18/101570/223541), [서래2교 남쪽 / Bridge 2 approach](https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/203141/447085), Esri World Imagery
- [OpenStreetMap 섬 윤곽 / Island outline](https://www.openstreetmap.org/way/25979109), ways 320797964, 320797973, 320797974 and 617417308. © OpenStreetMap contributors, ODbL.

## 다시 만들기와 검사 / Rebuild and check

두 타일을 같은 원본에서 꺼냅니다. 아래 명령은 현재 결과와 비교만 합니다. 지형을 다시 만들 때는 첫 번째 검사 명령의 `--check`를 `--write`로 바꾸고 `node scripts/build-han-bank.mjs`를 실행합니다. 다른 수정이 들어간 타일은 덮어쓰지 않습니다.

Use the two original metre grids together. The commands below compare the output with the shipped data. To regenerate it, replace the first `--check` with `--write` and run `node scripts/build-han-bank.mjs`. The fitter checks both source hashes and both destinations before writing.

```sh
bank=$(mktemp -d)
for tx in 0 1
do
  tile="height_${tx}_6.bin"
  git show "c9e62cf8ced137ca33dcee9458c1a97e7895bbc8:public/chunks/$tile" > "$bank/$tile"
done
node scripts/fit-seorae.mjs --check "$bank"
node scripts/build-han-bank.mjs --check
node tests/sights-banpo.mjs
node tests/han-reflections.mjs
node tests/han-bank-survey.mjs
```
