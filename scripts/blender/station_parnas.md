# Samseong Station, Parnas Tower and the hotel

From the east, two recesses break up the glazed tower. One opens toward the
street. The other cuts into the upper part of the adjacent face. Behind it,
the hotel has a darker wall and a much lower roof. Windows, blinds, lobby
lighting and the folded ribbon on the screen are drawings made by the
generator. The photographs below are visual references only.

Each of the two long street elevations has a 192 by 432 night map in
the same 1024 by 1024 texture as the sky reflection and hotel rooms. Compare
the two bright strips near the roof with the setback over Yeongdong-daero
in the dusk view below. The lights follow groups of bays, with separate
ceiling strips and dim desks. The corner display and hotel ribbon use
original artwork. The pattern is an interpretation of the scene.

The published office height is 183 m. The hotel's 111.6 m silhouette follows
the prior map block, not a survey. Facade widths, structural bays, the 8.8 m
shopping podium, terraces, lighting, stairs and the shape of the passenger
drop-off are visual estimates. They are tied to the current game terrain.

`fit-parnas.mjs` keeps the shops in the existing outline in `c_14_12.bin`.
The office and hotel share that low base. The far skyline uses the same
centres and orientation. The origin is the local map anchor at (7308,6353).
The placement script refuses to replace an unfamiliar block. Verify the
outline before adapting it to newer map geometry.

# 삼성역 파르나스타워와 그랜드 인터컨티넨탈 서울 파르나스

동쪽에서 보면 유리로 감싼 타워에 두 곳이 움푹 들어가 있다. 한 면은
거리에서 시작하고 옆면은 위쪽에 홈이 있다. 그 뒤편 호텔은 벽 색이 짙고
지붕이 훨씬 낮다. 창, 블라인드, 로비 조명과 전광판의 접힌 리본은 생성
스크립트로 직접 그렸다. 아래 사진은 형태와 빛을 확인하는 데만 사용했다.

영동대로에서 보이는 상층 홈은 주황빛을 띤다. 양쪽 사무실은 여러 칸을
묶어 불을 켜고 천장과 책상에 닿는 밝기를 나눴다. 양쪽 면에 192 x 432
픽셀씩 배정하고 하늘 반사와 호텔 객실까지 한 장의 1024 x 1024 텍스처에
넣었다. 사무실 점등 분포는 해 질 녘 사진에서 받은 인상을 살린 연출이다.
모서리 전광판과 호텔의 세로 화면에는 이 장면을 위해 그린 그림을 넣었다.

업무동의 공개 높이는 183m다. 호텔의 111.6m는 기존 지도 건물에서 가져온
추정치다. 입면 너비와 기둥 간격, 8.8m 상가 기단, 테라스, 조명, 계단과
승하차 공간은 사진과 게임 지형을 참고해 근사했다.

`fit-parnas.mjs`는 `c_14_12.bin`의 상가와 건물 번호를 유지하고 두 건물의
낮은 기단을 하나로 잇는다. 원경에도 같은 중심과 방향을 쓴다. 기준점은
게임 지도 좌표 (7308,6353)이다. 건물 윤곽이 바뀐 지도에서는 자동 덮어쓰기가
중단된다. 그때는 새 지도의 경계를 먼저 맞춘다.

## Sources / 참고 자료

- [Office height and floor count / 타워 높이와 층수](https://ko.wikipedia.org/wiki/파르나스_타워)
- [Daytime glazing and roofline / 낮 유리면과 지붕선](https://commons.wikimedia.org/wiki/File:Park_Hyatt_Seoul_view.jpg)
- [East entrance at dusk / 해질녘 동측 진입부](https://commons.wikimedia.org/wiki/File:Teheran-ro_Yeongdong-daero_crossing_3.jpg)
- [Hotel, avenue and lobby lights / 호텔과 대로, 로비 조명](https://commons.wikimedia.org/wiki/File:Teheran-ro_Yeongdong-daero_crossing_7.jpg)
- [Hotel corner / 호텔 모서리](https://commons.wikimedia.org/wiki/File:Teheran-ro_Yeongdong-daero_crossing_8.jpg)

## Build / 제작

Blender needs Pillow and Noto Sans CJK Bold. Set `COEX_FONT` if the font
is elsewhere. Run in the repository root with the project packages installed.

Blender에서 Pillow와 Noto Sans CJK Bold를 사용한다. 글꼴 위치가 다르면
`COEX_FONT`로 지정한다. 프로젝트 패키지 설치 후 저장소 루트에서 실행한다.

```sh
blender -b --factory-startup -t 1 --python-exit-code 1 -P scripts/blender/station_parnas.py
node scripts/fit-parnas.mjs
node scripts/watermark-assets.mjs --file public/models/heroes/samseong-parnas.glb
node scripts/fit-parnas.mjs --check
node tests/station-parnas.mjs
```
