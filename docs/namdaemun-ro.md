# Namdaemun-ro / 남대문로

Stand at Euljiro 1-ga and follow the east pavement south. After sunset the blue edge of Noon Square leads to the amber curve of the hotel. Keep walking past the post office and look across the road for the two domes of the Money Museum.

을지로입구역에서 남대문로의 동쪽 보도를 따라 내려가 보세요. 해가 지면 눈스퀘어의 파란 테두리 너머로 호텔 모서리를 감싸는 금빛 띠가 보입니다. 우체국 앞에서 길 건너편을 보면 화폐박물관의 돔 두 개가 보입니다.

<a id="euljiro"></a>
## Euljiro 1-ga / 을지로입구

Compare the [intersection at night](https://commons.wikimedia.org/wiki/File:Night_view_of_Euljiro_1-ga_intersection_and_the_Sogong-dong_Lotte_town.jpg) with views from [the station](https://commons.wikimedia.org/wiki/File:Seoul_CBD_along_Euljiro_near_Euljiro_1-ga_Station.jpg) and [the hotel](https://commons.wikimedia.org/wiki/File:Seoul_CBD_along_Euljiro_near_Lotte_Hotel_Seoul.jpg). The hotel slabs step back above the curved shop windows. The [Hana office](https://commons.wikimedia.org/wiki/File:KEB하나은행_을지로_신축본점.png) has narrow fins and a separate roof frame. The 110 m height comes from the game map. The fin spacing and occupied offices are estimates.

[호텔과 백화점의 근거 자료](../contributions/assets/sogong-lotte.json)에 건물별 높이 추정을 기록했습니다. 하나은행은 기존 13변 외곽선과 저층 가게를 유지하고 남쪽의 세로 핀과 모서리 유리창을 다듬었습니다. 창 안의 불빛과 반사는 직접 그린 작은 그림 한 장에 담았습니다.

<a id="myeongdong"></a>
## Myeongdong-gil / 명동길

From the [pavement in April 2020](https://commons.wikimedia.org/wiki/File:Namdaemun-ro_and_Aloft_Seoul_Myeongdong_by_night.jpg), look for the shop lights below the blue trim. [From above in May 2020](https://commons.wikimedia.org/wiki/File:Namdaemun-ro,_Seoul_02.jpg), the same corner reveals a rooftop garden, silver cladding and the steel braces behind a screen. Its size and supports are estimates. We drew the image on the screen. The photographs establish its presence in 2020.

[눈스퀘어 낮](https://www.noonsquare.com/images/hero/noonsquare_img_001.jpg), [밤](https://www.noonsquare.com/images/hero/noonsquare_img_002.jpg), [차양 아래](https://www.noonsquare.com/images/hero/noonsquare_img_003.jpg)의 유리와 금속 마감을 대조했습니다. 서쪽 건물의 높이와 창 분할, 옥상 설비는 추정입니다. 2020년 사진 속 전광판의 현재 모습은 확인하지 못했습니다.

The [hotel gallery](https://www.marriott.com/en-us/hotels/selmo-aloft-seoul-myeongdong/photos/) and [southwest elevation](https://cache.marriott.com/content/dam/marriott-renditions/SELMO/selmo-exterior-5522-hor-clsc.jpg) show the corner windows. The model follows the original 18-point game outline at 87.8 m. The neighbouring buildings leave less room than on the source map.

[골목 보정](../scripts/fit-aloft-footway.mjs)은 Overture Maps 2026-11-18의 보행로 `f1f7e354-6d1e-4096-b661-7630e7ce25ef`와 건물 `3cad3afb-63fd-4ff0-8607-46302efb96cd`를 참고했습니다. 양 끝을 두고 안쪽 네 점만 바꿨습니다. 이는 축소된 호텔 옆을 지나는 게임 속 경로입니다. 등 뒤의 골목까지 실측한 결과로 볼 수 없습니다.

<a id="bank"></a>
## Bank of Korea intersection / 한국은행 사거리

The [bank's plan](https://www.bok.or.kr/portal/main/contents.do?menuNo=200505) distinguishes the offices from the museum. Compare the [2010 view from the post office](https://commons.wikimedia.org/wiki/File:포스트타워에서_촬영.jpg) with the [2024 museum front](https://commons.wikimedia.org/wiki/File:Bank_of_Korea_Museum_20240219.jpg) and [visitor entrance](https://commons.wikimedia.org/wiki/File:Bank_of_Korea_Visitor_Center_20240219.jpg). The older view informed the spacing on the east tower. The more recent views informed the skyline.

기존 12m 기단 위에 본관을 얹고 유리로 된 신별관을 뒤로 물렸습니다. 본관 약 70m, 신별관 약 65m와 계단, 조명은 사진과 게임 지도에서 추정했습니다. 길 맞은편 [서울중앙우체국](../scripts/blender/seoul_post.md)과 [회현지하쇼핑센터 출입구](../scripts/blender/hoehyeon.md)는 각각의 사진과 제작 기록을 참조하세요.

Eight steps lead up to the portico. For a gentler approach take either curve past the hedge. The riser heights follow the game terrain and the photograph gives the proportions. To regenerate both the geometry and walkable surfaces, run `node scripts/fit-bank-portico.mjs --write` with Blender 4.3 and Noto Sans CJK KR Bold installed.

기둥 사이 여덟 단을 오르거나 생울타리 옆으로 돌아 현관까지 갈 수 있습니다. 계단 높이와 양쪽 경사로는 현장 사진의 비율을 게임 지형에 맞춰 추정했습니다. [보행 검사](../tests/bank-portico.mjs)에서 처음 도착했을 때와 지형을 읽은 뒤에 발판과 모델이 맞는지 확인합니다.
