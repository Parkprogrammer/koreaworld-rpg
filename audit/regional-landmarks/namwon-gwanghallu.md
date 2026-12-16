# Namwon Gwanghallu Pavilion

## Scope and inventory

The worktree was clean at `ee09feb2`. The latest asset commit `cedeeb82` contains tier-two candidate 1, Jecheon Hanbyeongnu. Namwon was next in the queue. The hero GLBs, manifests, generators and placement inventory contained no Namwon Gwanghallu asset. Searches for Gwanghallu and 광한루 returned no issue. Wishlist #63 had no assignment or comments, and the open regional PR #73 covers Busan Beomeosa. The active asset branches and local worktrees were checked for competing work. One new exterior covers the pavilion and its two attached structures within Gwanghalluwon. [Wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Busan PR](https://github.com/yj-yu/koreaworld-rpg/pull/73)

## Architectural references and dimensions

| Feature | Evidence | Model |
| --- | --- | --- |
| Main pavilion | Heritage register records five front bays, four side bays, a paljak roof and double eaves. AKS describes square stone piers beneath the timber columns. | Six major pond-facing post lines, open undercroft and shallow plinth. |
| Main post grid and deck | A-05 plan scale bar gives about 15.3 x 10.9 m from the outer main post centers. A-06 elevation gives about 2.4 m from grade to the deck and 11.9 m to the raised ridge tips. These are readings rounded from the public survey thumbnails. | 15.30 x 10.90 m grid, 2.37 m deck, 12.00 m overall. |
| East Yoseongak | Three by two bays from the designation account, with an ondol room. A-05 shows the shallower east wing aligned with the pond-side deck and stepped in at the rear. A-06 shows a lower wing roof and a raised joining section. | Approximately 9.7 x 5.45 m at the outer posts. Shared deck, masonry lower enclosure and a lower roof with an intermediate junction. |
| North Wolrang | One by three bays and single eaves. A-05 shows the rear attachment at the middle bay, and A-07 through A-09 show the roof descending in three sections. | Approximately 3.2 x 7.4 m stair post grid and three descending roof sections, with a timber flight to the main deck. |

[KHS digital register](https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=1123502810000&ctptUid=13898859668960200274) [Academy of Korean Studies](https://encykorea.aks.ac.kr/Article/E0005330) [Scale-bar survey sheets](https://digital.khs.go.kr/buis/buisDetail.do?bizUid=13898748262101900042&ctptNo=1123502810000&ctptUid=13898859668960200274) [July 2026 designation coverage](https://en.sedaily.com/culture/2026/07/01/namwons-gwanghallu-setting-of-chunhyangjeon-designated)

Thicknesses, tile pitch, stone profiles, stair risers, apron openings and exact roof joins are modeling estimates. The bracket carving, decorative paint, doors and plaque lettering are simplified or omitted. Public images and scans were used for observation and scale readings. Meshes and vertex colors were authored in Blender.

## Site and bearing

The heritage register identifies the building at Cheongeo-dong 78, Namwon. The official map control returns WGS84 [127.379771273587, 35.4039546620623], within the main pavilion outline on OSM. The geometry origin is the main plinth center, at ground height. The manifest uses the rounded official locator provisionally.

OSM way 666037082 identifies the same building and shows the stepped east extension. The west-to-east direction of its pond-side edge (nodes 6235574177 to 6235574176) is approximately 97 degrees true, using longitude scaled by cosine of latitude. Its parallel north edge (6235574172 to 6235574173) gives approximately the same bearing. The outward pond-facing normal is therefore about 187 degrees true, consistent with the documented south-facing elevation. OSM is the source of the angular estimate. A georeferenced survey or recent orthophoto is still needed to validate the exact center, angle and grade before changing the placement. Local +Z faces the pond and local +Y is up. [Official map control](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=1123502810000&pageNo=1_1_1_1) [OpenStreetMap building](https://www.openstreetmap.org/way/666037082) [OpenStreetMap contributors and ODbL](https://www.openstreetmap.org/copyright)

## Blender verification

The exported GLB was reimported into Blender 5.3 and rendered with Cycles from four illustrative viewpoints. The camera poses approximate the source approaches. The views isolate the building from the pond, bridge, landscaping and paths.

| View | Comparison |
| --- | --- |
| [South across the pond](namwon-gwanghallu-south.jpg) | KHS's photograph dated 2015 and the July 2026 publication show the long raised central ridge, lifted corners, six pond-side main post lines and the lower attached east wing. The front render was checked against those landmarks. |
| [Southwest](namwon-gwanghallu-southwest.jpg) | The July 2026 KHS photograph from Ojakgyo shows the timber-board end gable above the low hip, paired eave lines, open undercroft and square tapering piers. The oblique render exposes the same construction. |
| [Pond rail and east joint](namwon-gwanghallu-detail.jpg) | The southwest photograph shows a continuous handrail, timber uprights and repeated pierced panels above the raised floor. The render verifies that the model uses openings in the apron below the uprights, continuing toward the masonry-backed wing under the lower roofs. The opening shapes and joint flashing are approximate. |
| [North stair](namwon-gwanghallu-north.jpg) | A-07 through A-09 and the KHS survey archive image show the stair meeting the rear middle bay under three roof sections. The final model has a continuous flight under those sections, with a landing at deck height. |

[2015 KHS representative photograph](https://www.heritage.go.kr/unisearch/images/treasure/thumb/2021051117363802.jpg) [KHS pond approaches published 2026-07-01](https://en.sedaily.com/culture/2026/07/01/namwons-gwanghallu-setting-of-chunhyangjeon-designated) [KHS survey archive stair photograph](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13984453162556246907&type=T)

The focused landmark check passed with 37,301 triangles, one draw call, zero embedded images, base Y=0 and bounds 30.23 x 12.00 x 22.41 m. The GLB is 1,540,380 bytes and uses supported position quantization. Precise placement and in-game access are pending the site verification above.

## Next revision round

Queue Andong Unheung-dong Five-story Brick Pagoda as the next revision in a different city. The current model has a plain slab where the Korea Heritage Service photographs and south survey show a relief panel on the second tier. Compare its position, projection and surround with the survey and a focused south-oblique Blender render. Revise the slab where the reference supports the change while retaining the existing landmark budget and published 8.35 m height. [Andong baseline verification](andong-unheung-pagoda.md) [KHS survey and niche detail](https://digital.khs.go.kr/buis/buisDetail.do?bizUid=13905569506817001496&ctptNo=1123700560000&ctptUid=13898859667286200133)

## Main ridge revision

At clean head `eb5269de`, the last asset commit covered Danyang Hyangsan-ri. Both tier-two entries already had committed assets, and the Danyang audit queued this Namwon revision. The inventory and active art branches showed one Gwanghallu asset. Wishlist #63 had no assignees or comments, and the open regional PR #73 covered Busan Beomeosa. [Wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Open regional PR](https://github.com/yj-yu/koreaworld-rpg/pull/73)

The top edge of the main ridge rises gradually from its center to both tips in the 2000 south elevation A-06 and the 2015 pond-side photograph. The baseline kept the center nearly flat and concentrated the rise at the ends. At halfway from center to tip, it had 0.038 m of its 0.60 m center-to-tip rise. The revised quadratic gives 0.15 m at that point and blends into the hip shoulder through the upper tile courses. The curve, symmetry and retained 0.60 m rise are modeling estimates. The survey thumbnail establishes the broad profile. Individual ridge-end shapes and asymmetry still need higher-resolution evidence. [A-06 south elevation](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13903000883591717378&type=T) [2015 pond-side photograph](https://www.heritage.go.kr/unisearch/images/treasure/thumb/2021051117363802.jpg)

- [Baseline south](namwon-gwanghallu-south.jpg) and [revised south](namwon-gwanghallu-ridge-south.jpg) use the same approximate approach. The revised silhouette shows the broader ridge sag above the double eaves, open undercroft and lower east wing. The intermediate roof still steps down from the main roof to the wing as visible in A-06.
- [Baseline southwest](namwon-gwanghallu-southwest.jpg) and [revised southwest](namwon-gwanghallu-ridge-southwest.jpg) use the same approximate oblique camera. The revised GLB still shows the boarded end gable above the lower hip and the paired eaves, with the east wing meeting the raised deck. The overlaps and timber decoration are simplified. [Published southwest view from Ojakgyo](https://en.sedaily.com/culture/2026/07/01/namwons-gwanghallu-setting-of-chunhyangjeon-designated)

The revised views are Cycles renders of the final GLB reimported into Blender. A small increase in mesh simplification keeps the export within its previous envelope. The focused validator passed with zero warnings at 1,530,160 bytes, 36,824 triangles, one draw call, zero textures and bounds of 30.23 x 12.00 x 22.41 m with a Y=0 base. The existing provisional origin and estimated pond-facing bearing still require independent site validation before placement.

## Next regional revision round

Queue Jecheon Cheongpung Hanbyeongnu for a focused roof review. The heritage front photo shows a broad shallow main-ridge sag, while the generator uses an eighth-power rise concentrated near the ends. Match the current front and stair-wing oblique cameras to the public views, check the amount of rise across the span, and revise the main profile where both approaches support it. Verify the hip-and-gable silhouette and lower stair-wing junction. Keep the asset unplaced within 1,356,972 bytes, 25,324 triangles and one draw call. [Jecheon baseline](jecheon-cheongpung-hanbyeongnu.md) [KHS front photograph](https://www.heritage.go.kr/unisearch/images/treasure/1617057.jpg) [Dated wing oblique](https://commons.wikimedia.org/wiki/File:Korea-Jecheon-Cheongpung_Cultural_Properties_Center_Hanbyeong-nu_3309-07.JPG)

## Pond-side railing apron revision

The worktree was clean at `fb15f054` after Daegu's former Banyawol Station. The GLB and manifest inventory showed that Jecheon Hanbyeongnu and Namwon Gwanghallu already had committed assets. Wishlist #63 had no assignees or comments, the open regional PR covered Busan Beomeosa, and the open issue search for Gwanghallu and 광한루 returned no matches. This revision follows the [Dongducheon handoff](dongducheon-normash.md) in a different city from the latest asset round. [Wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Open regional PR](https://github.com/yj-yu/koreaworld-rpg/pull/73)

The full-resolution 2015 KHS front photograph shows a green apron board between each pair of red stiles, with a wide central lobe and two smaller side lobes. The south elevation establishes the apron band above the deck and its continuation toward the east wing. The KHS oblique published on 24 April 2026 shows the band under the handrail and the same raised pavilion, open undercroft and lower east roof from Ojakgyo. The exact board thickness, cut profile and corner joinery are unresolved. The updated pond-facing runs use 39 cut-through boards in the existing model's rail spacing. At the modeled pitch of roughly 0.67 m, each simplified opening is about 0.28 m wide and 0.09 m high in a 0.055 m thick board. All these dimensions and the board count are modeling estimates. [2015 KHS front photograph](https://www.heritage.go.kr/unisearch/images/treasure/2021051117363802.jpg) [KHS south elevation A-06](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13903000883591717378&type=T) [KHS oblique published by Dong-A Ilbo](https://www.donga.com/news/Culture/article/all/20260424/133805970/1)

- [Baseline apron](namwon-gwanghallu-apron-baseline.jpg) and [revised apron](namwon-gwanghallu-apron-detail.jpg) are matched Cycles renders of the reimported GLBs. The close oblique shows the modeled cut walls in the lobed openings. On the revised GLB, 273 short rays checked the unobstructed center and side lobes, the solid valleys and the solid bands above and below on all 39 pond-facing panels.
- The [revised south approach](namwon-gwanghallu-apron-south.jpg) was compared with A-06 and the KHS photographs for the broad main-ridge curve, lifted corners, tall posts, open undercroft and stepped east wing. Camera poses are illustrative. Export simplification was adjusted to stay inside the existing asset envelope.
- Focused asset validation passed with 1,524,756 bytes, 36,679 triangles, one draw call and zero embedded images or warnings. Bounds are 30.23 x 12.00 x 22.41 m in X/Y/Z with the base at Y=0. The game uses an approximate placement. The provisional origin `[127.379771, 35.403955]`, estimated pond-facing bearing of 187 degrees true and ground grade still need independent georeferenced confirmation.

## Next regional revision after the railing apron

Carry forward the first-roof drip groove review for Taebaek's Bonjeoksa Site Three-story Stone Pagoda. The May 2017 field visit identifies the groove and the 2023 measured survey catalogue indexes a comparison figure on p. 85. The public catalogue provides the index. The underside detail and section were unavailable this round. Obtain those views to establish the path, corner treatment and depth before cutting the stone. Compare the full hill-backed silhouette and a low soffit view after any supported edit. Preserve the 2.97 m height, upper finial socket, unplaced status and current ceilings of 341,352 bytes, 6,412 triangles, one draw call and zero textures. [Taebaek audit](taebaek-bonjeoksa-pagoda.md) [May 2017 field visit](https://12977705.tistory.com/8725416) [2023 measured survey catalogue](https://dl.nanet.go.kr/detail/MONO12024000009701)

## West railing / 서쪽 난간

The [KHS west view](https://digital.khs.go.kr/heri/imageViewObjectStorageFile.do?elementsUid=&ctptNo=1123502810000&type=O&sn=4&isDetail=true) and [west elevation A-08](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13903000883620717380&type=T) place the rail below the boarded gable, with the stair wing at left. The [southwest photograph published on 24 April 2026](https://www.donga.com/news/Culture/article/all/20260424/133805970/1) resolves 17 dark lobed openings between red uprights. The west photograph has no confirmed capture date. The count agrees with the model. Equal spacing over 11.50 m, a 0.284 x 0.090 m cut and 0.055 m thickness are estimates using the pond-side profile. The rear pattern remains unresolved.

[Before](namwon-gwanghallu-west-before.jpg) and [after](namwon-gwanghallu-west.jpg) show the same west section at 42 mm, from Blender XYZ (-11, -3, 2.32) toward (-7.99, -1.4, 2.69). The separate strips left rectangular gaps. The revised boards enclose each cut and expose its interior walls. The [southwest approach](namwon-gwanghallu-ojakgyo.jpg) retains the lifted ridge ends, open stone and timber supports and lower connected east roof seen from Ojakgyo. The camera is illustrative. The [OSM outline](https://www.openstreetmap.org/way/666037082) gives 97.0 degrees true along both edges identified above, hence about 187 degrees toward the pond. The plinth center, grade and bearing still need survey confirmation.

Blender reimport checks used 0.076 m rays centered across the board thickness. Four samples per opening checked clear space at the center, upper center and side lobes. Four checked solid material at the two valleys and above and below the cut. All 448 passed across 17 west and 39 pond panels. Longer rays can reach posts behind the pond rail. With the packing error limit adjusted from 0.005 to 0.006, the watermarked GLB uses 1,500,448 bytes, 36,225 triangles, one draw and no textures. Bounds remain 30.23 x 12.00 x 22.41 m, Y up, base Y=0.

국가유산청 서측 사진과 좌측면도로 난간 위치를 확인했다. 2026년 4월 24일 공개된 오작교 쪽 사진에서 서쪽 투각 17개를 세어 기존 사각 틈을 세 갈래 투각으로 바꿨다. 간격 0.676 m, 구멍 0.284 x 0.090 m, 판 두께 0.055 m는 추정이다. 같은 시점에서 수정 전후를 비교하고 남서쪽에서 용마루와 기둥, 동쪽 지붕 연결을 살폈다. 다시 불러온 모델의 서쪽과 연못 쪽 판 56개에서 광선 검사 448건을 통과했다. 연못 방향은 약 187도로 추정하며 기단 중심과 지면 높이, 방위를 검증할 때까지 배치하지 않는다.

### Next revision / 다음 수정

Review the [Jecheon Hanbyeongnu](jecheon-cheongpung-hanbyeongnu.md) front plaque. The [heritage photograph](https://www.heritage.go.kr/unisearch/images/treasure/1617057.jpg) shows a framed dark panel with light lettering in the second bay from the left. The generator uses two plain boxes. Match the [three inventory entries](https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=1123305280000&ctptUid=13898859670490200399) to a dated oblique before assigning S01 dimensions or refining the frame. Preserve the existing byte, triangle and draw limits.

다음은 제천 한벽루 정면 왼쪽 두 번째 칸의 현판이다. 사진의 테두리와 현재 단순한 판을 비교하고 촬영일이 확인된 사선 사진과 현판 세 점의 목록을 대조한다. S01 해당 여부를 확인한 뒤 기존 용량과 성능 한도 안에서 수정한다.

## Yoseongak east railing / 요선각 동쪽 난간

The [November 2020 east elevation A-09](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13903000883635717381&type=T) shows the short railing below the lower gable, in front of the main roof and descending stair. In the [KHS right-side photograph](https://digital.khs.go.kr/heri/imageViewObjectStorageFile.do?elementsUid=&ctptNo=1123502810000&type=O&sn=5&isDetail=true), nine panels run between the corner uprights. The last opening is foreshortened. The photo has no confirmed capture date. The [2015 pond photograph](https://www.heritage.go.kr/unisearch/images/treasure/2021051117363802.jpg) and [southwest view published 24 April 2026](https://www.donga.com/news/Culture/article/all/20260424/133805970/1) support the pierced band and overall roof and column arrangement. The east cuts borrow the pond profile. Their three lobes, 0.280 x 0.090 m opening, 0.055 m depth and uniform 0.666 m pitch are estimates.

[Before](namwon-gwanghallu-east-return-before.jpg) and [after](namwon-gwanghallu-east-return.jpg) use the same 53 mm Blender camera at (21.3, -4.6, 2.26) aimed at (17.72, -3.31, 2.73). The former strips left rectangular gaps and exposed overlapping edges. Each revised board encloses one opening. The [east view](namwon-gwanghallu-east-elevation.jpg) checks the nine panels and stepped roofs against A-09. The [southeast view](namwon-gwanghallu-southeast.jpg) shows the raised main ridge ends, pier lines, lower wing junction and continuous pond rail. Views are illustrative. The rear apron pattern and exact roof intersections remain unresolved.

On reimport, eight 0.076 m rays per board checked the center, high center, side lobes, valleys and solid margins. All 520 passed across 9 east, 39 south and 17 west boards. Continuous strips on the remaining runs remove internal faces. The watermarked GLB uses 1,262,284 bytes, 35,532 triangles, one draw and no images. The two edges of [OSM way 666037082](https://www.openstreetmap.org/way/666037082) listed above give 96.99 and 96.98 degrees true respectively. Keep the provisional pond normal of 187 degrees unplaced pending survey of the plinth center, bearing and grade.

2020년 11월 우측면도 A-09에서 낮은 합각 아래 난간 위치를 확인했다. 촬영일이 확인되지 않은 국가유산청 우측 사진에서 모서리 사이 판 아홉 개를 세었다. 2015년 정면과 2026년 4월 공개된 남서쪽 사진을 참고해 연못 쪽 투각을 동쪽까지 이었다. 세 갈래 모양, 구멍 0.280 x 0.090 m, 두께 0.055 m와 간격 0.666 m는 추정이다. 같은 시점의 전후 화면과 동쪽 및 남동쪽 렌더에서 용마루, 기둥, 지붕 연결과 난간을 확인했다. 다시 불러온 판 65개의 광선 검사 520건을 통과했다. 뒤쪽 판 모양과 지붕 접합부는 미확인이다. 연못 방향은 약 187도로 추정하며 기단 중심, 방위와 지면 높이를 확인할 때까지 배치하지 않는다.

## Wolrang from the west / 서쪽에서 본 월랑

The November 2020 KHS [rear A-07](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13903000883604717379&type=T), [west A-08](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13903000883620717380&type=T) and [east A-09](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13903000883635717381&type=T) show a centered entry hip and three descending eaves. The [west approach published 25 September 2020](https://bergen.tistory.com/243) shows the upper screen with a clipped lower corner, vertical bars above it and two level rail runs. The [opposite KHS view](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13984453162556246907&type=T) confirms the profile. Photo capture dates are unknown. The [north photograph](https://digital.khs.go.kr/heri/imageViewObjectStorageFile.do?elementsUid=&ctptNo=1123502810000&type=O&sn=3&isDetail=true) shows the exposed end gable above the hip.

[Before](namwon-gwanghallu-wolrang-before.jpg) and [after](namwon-gwanghallu-wolrang-after.jpg) use a 45 mm camera at Blender (-16, 10, 1.65) looking at (0, 9.7, 3.1). Three overlapping complete hips and a diagonal rail obscured the bay changes. The upper covers now lap over the next roof and only the entrance has a hip. The [rear oblique](namwon-gwanghallu-rear-after.jpg) checks the descent behind the wing. The [pond approach](namwon-gwanghallu-pond-after.jpg) retains the lifted ridge tips, open pier bays, lower east junction and pierced rail seen in the same September publication.

A [secondary account](https://bae6607.tistory.com/7496430) describes two flights of five. The landings at 0.35, 1.36 and 2.37 m, 0.28 m going, 0.202 m rise, rail spacing and hidden roof overlaps are estimates. Verify with an interior section before modeling access. Reimport rays checked ten treads and three landings to 10 mm, plus six solid and open samples on each side. All 25 passed. The packed GLB retains the original bounds at 1,087,496 bytes, 30,809 triangles, one draw and zero textures. Recomputing the two OSM edges above gave 96.99 and 96.98 degrees true. The inferred pond normal of 187 degrees remains provisional. Keep unplaced pending independent center, grade and bearing checks.

2020년 11월 배면도와 양쪽 측면도, 2020년 9월 25일 공개된 서쪽 사진과 국가유산청 반대편 사진을 대조했다. 사진 촬영일은 미확인이다. 입구 쪽에만 합각과 추녀를 남기고 위쪽 지붕 두 단을 겹쳤다. 경사 난간을 수평 난간 두 줄로 바꾸고 윗칸에 아래 모서리가 꺾인 판벽과 살대를 넣었다. 계단 두 구간 각 다섯 단은 답사 기록을 따랐다. 계단참 높이 0.35, 1.36, 2.37 m와 디딤판 깊이 0.28 m, 단높이 0.202 m, 난간 간격과 지붕 이음은 추정이다. 같은 시점의 전후 화면과 뒤쪽 사선, 연못 쪽에서 지붕선과 기둥, 익랑과 난간을 확인했다. 다시 불러온 모형에서 광선 검사 25건을 통과했다. 연못 방향은 약 187도로 추정한다. 기단 중심과 높이, 방위 확인 전까지 배치하지 않는다.

### Next revision / 다음 수정

Review the three hanging dragon stones at [Boseong Beolgyo Honggyo](boseong-beolgyo-honggyo.md). Compare [October 2012 views 01 to 04](https://dapsa.kr/blog/?p=48137) and [August 2015 view 3](https://www.hiks.or.kr/HonamHeritage/28/read/493) with a dated underside close-up before changing the estimated 0.47 m drop or carving. Preserve all three span proportions and the current ceilings of 1,165,228 bytes, 16,224 triangles and one draw.

다음은 보성 벌교 홍교의 용두석 세 개다. 2012년 10월과 2015년 8월 사진을 촬영일이 확인된 홍예 안쪽 근접 사진과 대조한 뒤 돌출 길이 추정값 0.47 m와 조각을 검토한다. 경간 비율과 기존 용량, 삼각형 수, 드로 콜 한도를 유지한다.

## Apron boards beside Wolrang / 월랑 양옆 난간판

The [November 2020 KHS rear elevation A-07](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13903000883604717379&type=T) places two rail runs either side of the stair. The [KHS rear photograph](https://digital.khs.go.kr/heri/imageViewObjectStorageFile.do?elementsUid=&ctptNo=1123502810000&type=O&sn=3&isDetail=true) shows the green band. In the [north approach published 25 September 2020](https://bergen.tistory.com/243), look past the lower gate in 20200920_122539.jpg. Both sides have a large central lobe flanked by two smaller lobes. The filename suggests 20 September, with no independent capture date. The photograph does not establish the full count or exact contour.

[Before](namwon-gwanghallu-north-boards-before.jpg) and [after](namwon-gwanghallu-north-boards-after.jpg) face the west run from Blender XYZ (-4.4, 9.6, 2.32) at 38 mm. Rectangular slots extended almost to the posts. Ten pierced boards per side now occupy the existing spacing. Pitches of 0.649 m west and 0.636 m east, 55 mm thickness, 90 mm opening height and paint are estimates. Internal board ends and buried bottom faces were omitted. In the [pond view before](namwon-gwanghallu-pond-check-before.jpg) and [after](namwon-gwanghallu-pond-check-after.jpg), the raised ridge tips, open column bays, lower wing connection and pond rail retain their profile. Compare the [2015 pond photograph](https://www.heritage.go.kr/unisearch/images/treasure/2021051117363802.jpg) and the wider pond view in the September account. The carved borders and painted outlines remain simplified.

On the reimported GLBs, 76 mm rays crossed each board perpendicular to its face. At 185 mm above the deck, test the center and solid margins at 30% of pitch either side. At 12 mm higher, test both lobes at 15.5%. At 36 mm higher, test the open center and solid valleys at 9%. Across 85 boards the baseline missed 80 solid samples on the rear runs. All 680 revised samples passed. The focused check returned 1,076,092 bytes, 30,666 triangles, one draw and no images. Rechecking the two [OSM edges](https://www.openstreetmap.org/way/666037082) above gave 96.99 and 96.98 degrees true. The pond normal remains about 187 degrees. Keep unplaced until center, bearing and grade have independent confirmation.

2020년 11월 국가유산청 배면도 A-07에서 계단 양옆의 난간 위치를 확인했다. 2020년 9월 25일 공개된 북쪽 사진에서 가운데가 크고 양옆이 작은 투각 구멍이 보인다. 파일명은 9월 20일을 가리키지만 촬영일은 별도로 확인하지 못했다. 직사각형 틈을 투각 판으로 바꿨다. 양쪽 각 열 장, 서쪽 간격 0.649 m와 동쪽 0.636 m, 두께 55 mm와 구멍 높이 90 mm, 색과 윤곽은 추정이다. 연못 쪽 전후 화면에서 용마루 양 끝, 기둥 사이, 익랑 연결과 난간을 비교했다. 다시 불러온 모형에서 판 85장의 광선 검사 680건을 통과했다. 연못 방향은 약 187도로 추정하며 중심, 방위와 지면 높이 확인 전까지 배치하지 않는다.

## East wing roof junction / 동쪽 익랑 지붕 연결부

The November 2020 KHS [south elevation A-06](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13903000883591717378&type=T) shows the upper ridge dropping about 11 pixels near the join, with a 10 m scale bar about 162 pixels long. The lower edge continues out to the east corner. In the [east elevation A-09](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13903000883635717381&type=T), two gable peaks sit above one low eave. The [2015 pond photograph](https://www.heritage.go.kr/unisearch/images/treasure/2021051117363802.jpg) confirms the main roof overlaps the wing. Trees hide part of the junction. The drawings give a stronger constraint on its profile.

| Blender view | Before | After |
| --- | --- | --- |
| Pond, five bays and raised rail | [Front](namwon-gwanghallu-step-front-before.jpg) | [Front](namwon-gwanghallu-step-front-after.jpg) |
| Looking west along the ridges | [East](namwon-gwanghallu-step-east-before.jpg) | [East](namwon-gwanghallu-step-east-after.jpg) |
| Junction from (23, -31, 12) toward (11, -4, 7), 11 m frame | [Detail](namwon-gwanghallu-step-joint-before.jpg) | [Detail](namwon-gwanghallu-step-joint-after.jpg) |

Two overlapping hip roofs produced an extra turned-up corner. The revised slopes meet below a narrow timber gable. The step at local X 11.32 m drops from 9.31 to 8.64 m at the ridge centerlines. That 0.67 m difference, the 4.98 m eave datum, rear symmetry and hidden intersection with the main roof are estimates. The front and east views retain the raised main ridge tips, open column spacing, pond rail and lower wing.

On both reimports, cast down from Blender Z 14 m at X 10.65, 10.95, 11.15, 11.50, 11.80, 12.10, 12.35 and 12.60 m. At Y -7.12 and 1.68 m the old surface peaked at 5.948 m before falling to about 5.01 m. All 16 new samples hit at 5.008 m. At Y -2.72 m the revised ridge falls from 9.395 to 8.704 m across the join. Five main ridge samples at Y 0 and X 0, +/-3.5 and +/-7 m were unchanged to 1 mm. The asset uses 919,832 bytes, 26,529 triangles, one draw and no images. The two OSM edges above still give 96.99 and 96.98 degrees true. Keep unplaced pending independent confirmation of the plinth center, grade and bearing.

2020년 11월 국가유산청 정면도 A-06에서 익랑 용마루는 한 단 낮아지고 아래 처마는 동쪽 끝까지 이어진다. 우측면도 A-09에서 박공 두 개가 한 처마 위에 보인다. 2015년 연못 쪽 사진에서는 나무가 연결부 일부를 가린다. 두 지붕이 겹쳐 생긴 여분의 처마 모서리를 없앴다. 연결 위치 X 11.32 m, 용마루 단차 0.67 m, 처마 높이 4.98 m와 뒤쪽 형상은 추정이다. 정면, 동쪽과 사선에서 전후 모습을 대조하고 각 모형에서 광선 29개로 처마와 용마루를 확인했다. 본루 기둥 간격과 연못 쪽 난간을 유지했다. 기단 중심, 지면 높이와 방위를 따로 확인하기 전까지 배치하지 않는다.

### Next revision / 다음 수정

At [Boseong Beolgyo Honggyo](boseong-beolgyo-honggyo.md), compare the curb projection above the broad outer arch with the adjoining center span in [October 2012 views 03 and 04](https://dapsa.kr/blog/?p=48137) and [August 2015 view 3](https://www.hiks.or.kr/HonamHeritage/28/read/493). Check the exposed support heights relative to the curb before changing the broad arch. Preserve the three openings and dragon stones, 1,165,228 bytes, 16,224 triangles and one draw as limits.

다음은 보성 벌교 홍교의 넓은 바깥 홍예다. 2012년 10월 사진 03과 04, 2015년 8월 사진 3에서 가장자리 돌 대비 받침의 노출 높이를 가운데 경간과 대조한 뒤 수정 여부를 판단한다. 세 홍예와 용두석을 유지하고 1,165,228바이트, 삼각형 16,224개, 드로 콜 1회 이내로 제한한다.

## Pond rail spacing / 연못 쪽 난간 간격

In the [2015 KHS pond view](https://www.heritage.go.kr/unisearch/images/treasure/2021051117363802.jpg), count the pierced boards from the west corner. In the 4000 px photograph, every fourth interval ends near image X 1315, 1756, 2205, 2652 and 3052 px, lining up with the columns behind. The [November 2020 south elevation A-06](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13903000883591717378&type=T) shows the same rhythm, including a narrower eastern bay. The west rail starts outside the first post. Shadows and foliage obscure the wing end.

The [old rail](namwon-gwanghallu-spacing-rail-before.jpg) had 24 equal main panels and an extra junction at X 8.02 m. The [revised rail](namwon-gwanghallu-spacing-rail-after.jpg) divides each run into four, from X -8.02 through -4.77, -1.53, 1.66, 4.77 and 7.65 m. Pitches of 0.8125, 0.8100, 0.7975, 0.7775 and 0.7200 m are estimates from the existing grid. The wing shares the last upright and continues to X 17.72 m in 15 estimated intervals. The [old](namwon-gwanghallu-spacing-pond-before.jpg) and [new elevations](namwon-gwanghallu-spacing-pond-after.jpg) retain the lifted main ridge, six column lines, raised floor and stepped wing roof.

Blender orthographic frames look along +Y from (0, -36, 2.8) at 16.9 m width and (4, -46, 6) at 33 m. On each reimport, scan from X -8.15 to 17.84 m every centimetre at Y -6 and Z 2.8 m, range 0.265 m. The 40 upright locations became 36. At Z 2.555 m each panel midpoint was clear and each 22 percent point hit wood, across 39 old and 35 new openings. The packed model uses 908,304 bytes, 26,133 triangles and one draw. Independent calculations on the two OSM edges above give 96.99 and 96.98 degrees true. Keep unplaced until the center, grade and bearing have independent survey confirmation.

2015년 국가유산청 연못 사진과 2020년 11월 정면도 A-06에서 서쪽 모서리부터 동쪽 연결 기둥까지 본루 다섯 칸마다 난간판 네 개를 확인했다. 같은 간격의 24개를 20개로 바꾸고 익랑과 연결 기둥을 공유했다. 간격 0.7200~0.8125 m와 나무에 가린 익랑 쪽 15개는 추정이다. 블렌더에서 전후 정면과 상세 화면을 비교해 용마루, 기둥 여섯 줄과 익랑의 단차를 확인했다. 다시 불러온 모형에서 난간 기둥 위치는 40곳에서 36곳으로 줄었고 난간판 35개의 중앙은 모두 뚫려 있다. 지도상 두 변의 방위각은 96.99도와 96.98도다. 중심, 지면 높이와 방위를 별도로 검증하기 전까지 배치하지 않는다.

### Next revision / 다음 수정

For [Boseong Beolgyo Honggyo](boseong-beolgyo-honggyo.md), check the three pendant dragon stones identified by [KHS](https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=1123603040000&ctptUid=13898859669121200288). Compare the [October 2012 views](https://dapsa.kr/blog/?p=48137) and [August 2015 elevation](https://www.hiks.or.kr/img/newsletter/newsletter146_img3.jpg) with dated underside closeups before revising the uniform 0.47 m drops. Preserve the unequal spans and limits of 1,165,228 bytes, 16,224 triangles and one draw.

다음은 보성 벌교 홍교다. 2012년 10월과 2015년 8월 사진에 더해 촬영일이 확인되는 하부 근접 사진으로 용두석 세 곳의 돌출 길이를 대조한다. 확인 전에는 추정값 0.47 m를 유지한다. 홍예별 경간 차이를 보존하고 1,165,228바이트, 삼각형 16,224개, 드로 콜 1회 이내로 제한한다.

## In-game orientation and approaches / 게임 내 배치와 접근

The nearest street is north of the garden. Using it to choose the front turned the southern pond rail north. The KHS west view above, the [pond](https://www.openstreetmap.org/way/546241681), the stepped building outline and [Esri World Imagery](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/17/51737/111913) agree on the relative directions. The image date is unknown. The front now faces about 187° in game coordinates. The east wing and rear stair face east and north respectively. An estimated center about 4.3 m west and 1.1 m south of the provisional register point seats the east footing and leaves the first step visible. The center of that tread cleared the ground in the mobile view. The slope covered up to 5 cm of its uphill corner. The model center, angle and elevation remain estimates. The original locator in the contribution manifest is unchanged.

The three collision surfaces follow the main supports, east wing and recessed stair opening. With a 0.4 m walking radius, the old roof rectangle blocked 262 of 1,409 samples along nearby paths in [OpenFreeMap](https://openfreemap.org/) tile 14/13989/6467. A half turn alone blocked 667. The new collision surfaces block none along those centerlines. The test samples centerlines at 5 cm intervals. Some outer parts of the 2.6 m wide paths still touch the pillars. The stairs remain an exterior model. A short regression follows the two branches in `node tests/regional-heritage-detail.mjs`. Path references [546241692](https://www.openstreetmap.org/way/546241692) and [546241702](https://www.openstreetmap.org/way/546241702) © [OpenStreetMap contributors, ODbL](https://www.openstreetmap.org/copyright).

가까운 도로를 향하던 본루를 연지 쪽으로 돌리고 익랑과 월랑을 동쪽과 북쪽에 맞췄다. 기단 위치와 높이는 게임용 추정치다. 경사진 지형 때문에 첫 발판 한쪽 가장자리는 최대 5 cm 묻힌다. 외곽을 본루·익랑·월랑 세 부분으로 나눠 북쪽 산책로의 중심을 지나 첫 발판 앞까지 걸어갈 수 있다. 계단을 올라 누각에 진입하는 기능은 포함하지 않는다.

## Wolrang and the east roof / 월랑과 동쪽 익랑 지붕

The November 2020 KHS [rear](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13903000883604717379&type=T), [west](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13903000883620717380&type=T) and [east](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13903000883635717381&type=T) elevations show three descending roof sections at the rear and two gable peaks over one continuous east eave. The [south elevation](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13903000883591717378&type=T) shows four rail panels per main bay and a step in the ridge. Its 10 m scale bar spans roughly 162 pixels, giving about 30.3 m across the roof in the preview. The [north approach published in September 2020](https://bergen.tistory.com/243) informs the pierced rail panels, while the [two flights of five](https://bae6607.tistory.com/7496430) are a secondary account. The 20 rear boards, 0.51, 1.44 and 2.37 m landings, 0.67 m ridge step and concealed joints are estimates. The bottom landing ends at local Z −12.72 m to match the existing garden path collider. The plinth and pond-facing orientation remain approximate.

| WebGL, 600 × 390 | Previous | Revised |
| --- | --- | --- |
| Wolrang | [Before](namwon-gwanghallu-wing-north-old.jpg) | [After](namwon-gwanghallu-wing-north-new.jpg) |
| Roof junction | [Before](namwon-gwanghallu-wing-roof-old.jpg) | [After](namwon-gwanghallu-wing-roof-new.jpg) |
| Pond rail | [Before](namwon-gwanghallu-wing-axisrail-old.jpg) | [After](namwon-gwanghallu-wing-axisrail-new.jpg) |
| Landing on sampled terrain | [Before](namwon-gwanghallu-wing-threshold-old.jpg) | [After](namwon-gwanghallu-wing-threshold-new.jpg) |

Both landing views use a 1 m grid sampled from the game. At 49 points on the lower landing, a provisional 0.35 m landing dipped up to 0.124 m into the interpolated terrain. With two equal flights of five 0.186 m rises, the least clearance was about 0.036 m. These clearances describe a single game terrain sample.

The reimported GLB retains its 30.23 × 12.00 × 22.41 m bounds. Eight 76 mm rays checked openings and solid margins on each of 81 boards. All 648 samples passed. The five pond rail posts at the bay ends now align with the columns. The 16 low eave samples at Z −1.68 and 7.12 m meet at 5.008 m within 3 mm. The same bracket helper builds both pavilions. `tests/regional-heritage-detail.mjs` checks that Hanbyeongnu's transverse ties and ridge posts stay out of this open hall and that the landing meets the garden collision boundary.

국가유산청 배면도와 양쪽 측면도를 참고해 월랑의 지붕 세 단과 뒤쪽 투각 난간, 동쪽 익랑 아래 처마가 이어지는 모습을 구현했다. 계단 수와 높이, 난간판 수, 용마루 단차와 보이지 않는 접합부는 추정이다. 본루 난간은 한 칸당 네 판으로 맞췄다. 기존 게임 지형의 1 m 격자 보간값을 기준으로 월랑 아래 계단참이 지면에 묻히지 않도록 높이를 조정했다. 월랑 맨 아래 계단참 끝은 기존 정원 산책로의 충돌 경계에 맞췄다. 기단 위치와 연못 방향은 유지했다.
