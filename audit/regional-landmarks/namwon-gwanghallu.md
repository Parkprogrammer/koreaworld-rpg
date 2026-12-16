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

OSM way 666037082 identifies the same building and shows the stepped east extension. The west-to-east direction of its pond-side edge (nodes 6235574177 to 6235574176) is approximately 97 degrees true, using longitude scaled by cosine of latitude. Its parallel north edge (6235574172 to 6235574173) gives approximately the same bearing. The outward pond-facing normal is therefore about 187 degrees true, consistent with the documented south-facing elevation. OSM is the source of the angular estimate. A georeferenced survey or recent orthophoto is still needed to validate the exact center, angle and grade before runtime placement. Local +Z faces the pond and local +Y is up. [Official map control](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=1123502810000&pageNo=1_1_1_1) [OpenStreetMap building](https://www.openstreetmap.org/way/666037082) [OpenStreetMap contributors and ODbL](https://www.openstreetmap.org/copyright)

## Blender verification

The exported GLB was reimported into Blender 5.3 and rendered with Cycles from four illustrative viewpoints. The camera poses approximate the source approaches. The views isolate the building from the pond, bridge, landscaping and paths.

| View | Comparison |
| --- | --- |
| [South across the pond](namwon-gwanghallu-south.jpg) | KHS's photograph dated 2015 and the July 2026 publication show the long raised central ridge, lifted corners, six pond-side main post lines and the lower attached east wing. The front render was checked against those landmarks. |
| [Southwest](namwon-gwanghallu-southwest.jpg) | The July 2026 KHS photograph from Ojakgyo shows the timber-board end gable above the low hip, paired eave lines, open undercroft and square tapering piers. The oblique render exposes the same construction. |
| [Pond rail and east joint](namwon-gwanghallu-detail.jpg) | The southwest photograph shows a continuous handrail, timber uprights and repeated pierced panels above the raised floor. The render verifies that the model uses openings in the apron below the uprights, continuing toward the masonry-backed wing under the lower roofs. The opening shapes and joint flashing are approximate. |
| [North stair](namwon-gwanghallu-north.jpg) | A-07 through A-09 and the KHS survey archive image show the stair meeting the rear middle bay under three roof sections. The final model has a continuous flight under those sections, with a landing at deck height. |

[2015 KHS representative photograph](https://www.heritage.go.kr/unisearch/images/treasure/thumb/2021051117363802.jpg) [KHS pond approaches published 2026-07-01](https://en.sedaily.com/culture/2026/07/01/namwons-gwanghallu-setting-of-chunhyangjeon-designated) [KHS survey archive stair photograph](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13984453162556246907&type=T)

The focused landmark check passed with 37,301 triangles, one draw call, zero embedded images, base Y=0 and bounds 30.23 x 12.00 x 22.41 m. The GLB is 1,540,380 bytes and uses supported position quantization. Placement and in-game access are pending the site verification above.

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
- Focused asset validation passed with 1,524,756 bytes, 36,679 triangles, one draw call and zero embedded images or warnings. Bounds are 30.23 x 12.00 x 22.41 m in X/Y/Z with the base at Y=0. The pavilion remains unplaced. The provisional origin `[127.379771, 35.403955]`, estimated pond-facing bearing of 187 degrees true and ground grade still need independent georeferenced confirmation.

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

### Next revision / 다음 수정

Review the curb joints at [Boseong Beolgyo Honggyo](boseong-beolgyo-honggyo.md). [October 2012 photo 02](https://dapsa.kr/blog/?p=48137) shows a transverse seam on the near left curb. Compare photos 01, 03 and 04 with a second dated approach before changing the current assumption that joints align with projecting supports. Preserve the three openings and dragon stones, 1,198,924 bytes, 16,656 triangles and one draw.

다음은 보성 벌교 홍교의 가장자리 돌 줄눈이다. 2012년 10월 사진 02의 왼쪽 앞 줄눈과 사진 01, 03, 04를 다른 날짜의 진입 사진과 대조해 받침돌과 줄눈이 일치하는지 확인한다. 홍예 세 칸과 용두석, 기존 용량과 성능 한도를 유지한다.
