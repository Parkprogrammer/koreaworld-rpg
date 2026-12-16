# Bowonsa flagpole supports, Seosan / 서산 보원사지 당간지주

The [KHS locator](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=1123401030000&pageNo=1_1_1_1) gives [126.602499416169, 36.7616684572193] in longitude, latitude order. The separate five-story pagoda is visible through the uprights in the [approach photograph](https://t1.daumcdn.net/cfile/blog/99CC544E5CD2D68A19). The supports stand on the east side of the ruins. The model excludes the pagoda, modern barrier, paths and sign. Local +Z faces the approach, with +Y up and the origin centered under the slab. Hold placement until the slab center, grade and bearing are independently established. The [Academy](https://encykorea.aks.ac.kr/Article/E0023482) describes an east-west pair, but the sightline toward the pagoda makes a surveyed axis worth checking.

국가유산포털의 위치는 경도 126.602499416169, 위도 36.7616684572193이다. 절터 동쪽의 두 지주 사이로 별도 모형인 오층석탑이 보인다. 울타리와 안내판, 길은 제외했다. 바닥판 밑면 중심이 원점이고 +Y가 위, +Z가 진입로 쪽이다. 한국민족문화대백과사전의 동서 방향 기록과 석탑으로 이어지는 시선을 실측도에서 대조하고 중심점과 지반 높이를 확인할 때까지 배치하지 않는다.

## Dimensions / 치수

The Academy reports 4.2 m height. The model assumes this starts on the upper plinth. [Seosan](https://www.seosan.go.kr/emd/selectBbsNttList.do?bbsNo=239&integrDeptCode=&key=1919&pageIndex=2&pageUnit=10&searchCnd=all&searchKrwd=) gives 0.37 m width and 0.92 m spacing. [KHS](https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=1123401030000&ctptUid=13898859667654200164) gives about 0.70 m spacing. On the [KHS front view](https://www.heritage.go.kr/unisearch/images/treasure/2021052108273802.jpg) viewed at 500 px wide, the clear opening is roughly 100 px against 510 px of exposed stone. Scaling by 4.2 m suggests 0.82 m. Perspective, the height datum and the definition of spacing remain uncertain.

Estimates in meters include shaft width 0.475 tapering to 0.37 before relief, depth 0.75 to 0.595, plinth height 0.68, seat bore diameter 0.29 and overall X/Y/Z 3.12 x 4.88 x 2.48. The lower square holes sit 0.79 above the plinth by visual proportion. The Academy gives about 1 above ground, with an unclear ground datum. The end views show no clear exit, so the model uses blind sockets. Panel scallops, buried joints, wear and colors are simplified.

문헌 높이 4.2 m를 기단 위부터 적용했다. 서산시는 폭 0.37 m와 간격 0.92 m, 국가유산청은 간격 약 0.70 m를 제시한다. 국가유산청 정면 사진에서 지주 높이 약 510픽셀에 틈 약 100픽셀이므로 순 간격은 0.82 m로 추정했다. 원근과 측정 기준이 불확실하다.

지주 폭은 아래 0.475 m에서 위 0.37 m로, 두께는 0.75 m에서 0.595 m로 줄였다. 기단 높이 0.68 m, 원좌 구멍 지름 0.29 m, 전체 폭 3.12 m, 높이 4.88 m, 깊이 2.48 m는 추정이다. 문헌상 지면에서 약 1 m인 아래 간공은 사진 비례에 따라 기단 위 0.79 m에 두었다. 바깥면에 관통 흔적이 뚜렷하지 않아 안쪽만 팠다. 안상과 결구, 마모와 색은 단순화했다.

## Reimport / 다시 불러온 모형

Compare the [6 May 2019 series](https://hh2953.tistory.com/5298) with the Blender views. Camera poses are approximate. Only the original model appears in the renders.

- [Approach](seosan-bowonsa-flagpole-supports-approach.jpg) and [reverse reference](https://t1.daumcdn.net/cfile/blog/9909AD4E5CD2D69234) show two nearly parallel inner edges and outward rolling crowns. Four vertical rays per crown fell from 4.88 to about 4.675 m toward the outer edge.
- [End](seosan-bowonsa-flagpole-supports-rib.jpg) and [end reference](https://t1.daumcdn.net/cfile/blog/996CA24E5CD2D69909) show the center rib between raised margins. At 2.1 m the center projects 32 to 34 mm beyond the adjacent field on reimport.
- [Crown](seosan-bowonsa-flagpole-supports-crown.jpg) and [seat](seosan-bowonsa-flagpole-supports-socket.jpg) correspond to the [oblique](https://t1.daumcdn.net/cfile/blog/99A2A34E5CD2D6A72D). Rays found both upper cuts, both lower recesses and the concentric seat levels at 0.729 and 0.770 m around the bore.

2019년 5월 6일 사진과 모형을 대조했다. 시점은 추정이다. 각 지주 윗면 네 곳의 높이가 바깥으로 갈수록 4.88 m에서 약 4.675 m로 낮아졌다. 높이 2.1 m에서 바깥면 중앙 띠가 옆 바탕보다 32에서 34 mm 돌출했다. 위아래 홈과 원좌 두 단의 높이 0.729 m와 0.770 m도 확인했다.

Run `blender -b --python-exit-code 1 -P scripts/blender/gen_hero_seosan_bowonsa_flagpole_supports.py` to build. Repeat with `-- review` appended to test and render the GLB. Focused manifest validation passed with 1,084,128 bytes, 43,572 triangles, one draw and no textures.

같은 명령 끝에 `-- review`를 붙이면 저장한 모형을 검사하고 렌더링한다. 명세 검사 결과 1,084,128바이트, 삼각형 43,572개, 그리기 1회, 텍스처 0개로 통과했다.

## Next revision / 다음 수정

At [Jecheon Hanbyeongnu](jecheon-cheongpung-hanbyeongnu.md), compare [plan p. 228](https://portal.nrich.go.kr/file_link/newFolder/1046/Report/20250417175413736_00003.pdf#page=229) and [October 2007 view 3311](https://commons.wikimedia.org/wiki/File:Korea-Jecheon-Cheongpung_Cultural_Properties_Center_Hanbyeong-nu_3311-07.JPG) with a section through the rear stair rail corner. The return ends at 3.93 m and the long rail at 3.92766 m. Check for duplicate caps before editing. Keep the stair opening and lower wing silhouette within 1,223,796 bytes, 23,313 triangles, one draw and zero textures.

다음은 제천 청풍 한벽루다. 평면도 228쪽과 2007년 10월 사진 3311을 뒤쪽 계단 난간 단면과 비교한다. 끝점 3.93 m와 3.92766 m에서 머리 장식이 실제로 겹치는지 먼저 확인한다. 계단 통로와 낮은 익랑 윤곽을 보존하고 1,223,796바이트, 삼각형 23,313개, 그리기 1회, 텍스처 0개 이내로 유지한다.
