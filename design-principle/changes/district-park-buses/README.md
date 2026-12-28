# 공원 연계 버스 / Park connections

- Before / origin/main `fec6b61adf47b65e3e32c0c658852bdec0fe5aae`
- After / feature `10656ffdc83bdf6c4a0a9788d1a7fcd36d7f6de0`

|화면 / View|기기 / Device|변경 전|변경 후|차이 / Diff|
|---|---|---|---|---|
|공원 / Parks|PC 1366 × 768|[Before](parks/pc-before.png)|[After](parks/pc-after.png)|[0.10%](parks/pc-diff.png)|
|노선이 있는 공원 / Served parks|PC 1366 × 768|[Before](choices/pc-before.png)|[After](choices/pc-after.png)|[4.53%](choices/pc-diff.png)|
|정류장 / Stops|PC 1366 × 768|[Before](pc-before.png)|[After](pc-after.png)|[4.78%](pc-diff.png)|
|공원 / Parks|Mobile 360 × 740|[Before](parks/mobile-before.png)|[After](parks/mobile-after.png)|[14.46%](parks/mobile-diff.png)|
|노선이 있는 공원 / Served parks|Mobile 360 × 740|[Before](choices/mobile-before.png)|[After](choices/mobile-after.png)|[11.82%](choices/mobile-diff.png)|
|정류장 / Stops|Mobile 360 × 740|[Before](mobile-before.png)|[After](mobile-after.png)|[12.07%](mobile-diff.png)|

한국어 화면에서 수요일에 경기 양평군 갈산공원 대표 위치(x 45446, z 8929)를 기준으로 지역 탐색, 시군구별 찾기, 경기, 양평군, 공원 순서로 이동했습니다. 첫 화면은 새 버튼을 보여 줍니다. 두 번째와 세 번째 화면에서는 변경 후에만 공원 연계 버스와 갈산공원 버튼을 차례로 눌렀습니다. 이전 화면에는 새 기능이 없으므로 원래 공원 목록을 비교 대상으로 유지했습니다. 대신터미널에서 양평읍사무소까지 정류장 안내가 보입니다.

Both views start in Korean on Wednesday at Galsan Park in Yangpyeong. The existing search manager opens the district park results. After the first capture, only the feature side selects Buses to parks and then Galsan Park. The comparison side stays on the same original results. The new details show boarding at Daesin Terminal and alighting at Yangpyeong township office.

실제 검색 모듈, 지역 자료, 검색 스타일을 브라우저에서 비교했습니다. 휴대폰은 터치 화면을 모의했습니다. 영문 조작은 별도로 확인했습니다.

The comparison uses the search modal fixture, stylesheet and local district data with `npm run ui:visual`. Mobile captures emulate touch. English controls were checked separately. The fixture excludes the 3D scene.
