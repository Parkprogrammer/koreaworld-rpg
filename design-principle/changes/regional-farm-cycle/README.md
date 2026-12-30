# 산지 장터 농장 / Regional farm

- Before `dcf7ed0de420d5e70db8ae8e981c1d90df4ea8c9`
- After `e98aa6c273b71a78cbcd08b7d22cfb9d19294afa`

횡성 집하장, 2026년 11월 11일 오전 10시 KST, 새 운전자 기록을 사용했습니다. PC 1280×720, 터치 390×844에서 같은 폭의 장터 패널을 한국어와 영어로 비교했습니다. 집하장에는 농장 열기 단추가 추가됩니다. 축사 화면에는 사료와 작업 단계가, 옥수수밭에는 농기계 임대가 나타납니다. 임대와 수확을 마치면 창고에 네 상자가 쌓입니다. 출하 단추를 보이도록 양쪽 화면을 330px 아래로 내렸습니다. 기존 버전에 농장이 없어 같은 품목의 기본 출하 화면을 비교 대상으로 사용했습니다.

The paired builds use the rural panel at Hoengseong with a fresh driver save and a fixed 10:00 KST clock on 11 November 2026. PC uses 1280×720 and touch uses 390×844. The isolated panel uses each revision's English dictionary. The depot gains an entry button. The barn shows feed and work progress. The field offers machinery hire. The last view shows four crates after a mechanized corn harvest, with both panels scrolled 330px to expose dispatch. Before shows the corresponding original commodity screen because it has no farm.

각 폴더의 before, after, diff PNG를 비교하세요. 아래 수치는 전체 화면의 변경 픽셀 비율입니다.

Each folder contains before, after and diff PNGs. Percentages are changed viewport pixels from `npm run ui:visual`.

| View | PC | Touch |
| --- | ---: | ---: |
| [depot-ko](depot-ko/) | 2.49% | 14.03% |
| [barn-ko](barn-ko/) | 4.07% | 14.08% |
| [field-ko](field-ko/) | 4.85% | 17.39% |
| [storage-ko](storage-ko/) | 10.95% | 33.24% |
| [depot-en](depot-en/) | 1.62% | 13.09% |
| [barn-en](barn-en/) | 3.16% | 13.65% |
| [field-en](field-en/) | 4.45% | 14.05% |
| [storage-en](storage-en/) | 11.08% | 30.70% |
