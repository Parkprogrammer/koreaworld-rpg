# 북한 지도와 평양 외관 / North Korea and Pyongyang

## 범위 / Scope

북한(KP)의 지형, 건물, 도로와 철도를 별도로 구축한다. 남한의 행정구역, 주민 명부, 인구, 경제 통계에는 이 자료를 합산하지 않는다. 건물 외곽선 개수는 인구, 세대수 또는 실재 건물 총수를 뜻하지 않는다. 지도 제공처와 촬영 시점에 따라 누락과 위치 오차가 있다. 경계는 렌더링과 자료 분류에 쓰는 근삿값이다.

The KP dataset has independent terrain, structures, roads and rail. Its geographic records never count towards the KR administrative, resident, population or economic tables. Footprint counts describe source coverage only. The dates, completeness and precision vary by source. Boundary masks approximate which dataset to render.

## 게임에서 둘러보기 / Explore

시작 지도에서 **북한**을 누른 뒤 도시를 고른다. 평양은 중앙광장, 개성은 남대문, 신의주는 철교, 원산은 해상산책로에서 시작한다. 게임 안의 장소 검색에는 28개 도시와 개별 명소가 있다. 평양에서 대동강, 평양역, 미래과학자거리, 려명거리를 찾아볼 수 있다. 북한의 보행자는 장면용 더미다. 실제 주민이나 인구 분포를 나타내지 않는다.

Choose **North Korea** on the start map, then a city. The approaches in Pyongyang, Kaesong, Sinuiju and Wonsan face the central square, south gate, railway bridge and sea walk. In-game search covers 28 cities plus individual sights. Try Taedong River, Pyongyang Station, Mirae Scientists Street and Ryomyong Street. Pedestrians provide ambient movement and carry no resident records or demographic weights.

평양, 원산, 청진의 전차는 OpenStreetMap에 등록된 10개 운행 방향의 선로와 정류장을 따른다. 외관, 배차 간격, 속도, 정차 시간은 장면용 추정이다. 실제 시간표나 운행 여부를 나타내지 않는다.

Trams in Pyongyang, Wonsan and Chongjin use track geometry and stops from ten directional OpenStreetMap route relations. Car bodies, frequency, speed and dwell time are visual estimates. Service availability and schedules are unverified.

장소 검색에서 **곽산역**, **고읍역**을 고르면 승강장 쪽에서 역사를 바라본다. 곽산의 본관과 신호 건물은 OSM 외곽선을 따른다. 고읍은 선로 위의 역 지점만 있어서 2025년 6월과 9월, 2026년 5월 Sentinel-2 51SXD 영상의 밝은 띠와 선로 방향으로 본관의 중심과 길이를 추정했다. 지도에 `footprintEstimated`를 기록한다.

Search for **Kwaksan Station** or **Koup Station** for a platform view. The two buildings at Kwaksan follow mapped outlines. At Koup, only the track node is mapped. The position and extent of the hall are estimated from the alignment of the tracks and a light strip in Sentinel-2 tile 51SXD in June and September 2025 and May 2026. The atlas marks this with `footprintEstimated`.

쌍초상은 [평양역](https://commons.wikimedia.org/?curid=99548530), [곽산역](https://commons.wikimedia.org/?curid=131802587), [고읍역](https://commons.wikimedia.org/?curid=131802588)에서만 사용한다. 사진의 배치를 참고해 새로 만든 고정 삽화다. 평양역의 시계는 게임 시각을 가리킨다. 중앙광장 강 쪽 두 박물관의 열주와 옥상 장식은 2014년, 두 청사와 낮은 관람석은 2018년과 2019년 사진을 참고했다. 시기에 따라 바뀌는 문구와 장식은 사진에서 확인되는 일부만 표현했다.

The paired panels are original, static illustrations placed only at the three stations linked above. The clock at Pyongyang Station follows game time. Views from 2014 inform the colonnades and rooftop panels of the two river galleries. The two opposing office buildings and low stands use references from 2018 and 2019. Some signs and ornaments changed over time. Only selected legible inscriptions are represented.

[거리 사진 자료 / Street references](NORTH_PHOTOS.md)

### 유적과 문화 경관 / Historic sites and cultural landscapes

[지역별 명소와 자료](NORTH_HERITAGE.md)에서 검색 이름과 현장 사진 출처를 볼 수 있다. 만수대대기념비의 계단, 개성민속려관의 개울 양쪽 골목, 강서삼묘 입구와 묘향산 보현사 마당은 걸어서 둘러볼 수 있다. 지역에 다가갈 때만 그곳의 세부 모형을 읽는다. 멀어지면 장면과 충돌 영역, 보행면을 함께 해제한다.

The [site guide](NORTH_HERITAGE.md) lists search names and photographic references. Walk the steps on Mansu Hill, the lanes on both sides of the stream at the Kaesong Folk Hotel, the approach to the Kangso tombs or the court of Pohyon Temple. Site packs load on approach. Moving away releases the geometry, collision shapes and walking surfaces together.

## 휴전선과 메모리 / Crossing and memory

남한에서 시작할 때 북쪽 지형, 시설, 교통 자료를 받지 않는다. 전국 지도와 지명 검색에는 외곽선과 이름을 담은 작은 목록을 쓴다. 경계에 접근하면 250 m 간격의 분류표로 이동할 지역을 판단한다. 게임 경계는 행정구역 자료를 바탕으로 그린 근삿값이다. 실제 휴전선이나 통행 가능 구간을 안내하지 않는다.

남한에서 경계를 넘을 때 한 번 확인하고 동의해야 북한 자료를 받는다. 거절하면 이동 전 위치를 유지한다. 북한에서 바로 시작할 때나 북한 안에서 이동할 때에는 묻지 않는다. 남한으로 바로 이동하면 북한 지형, 특별 건물, 전차와 해당 충돌 영역을 해제한다. 연속 이동 중에는 경계에서 750 m 정도 여유를 두어 양쪽 지도가 반복해서 바뀌는 현상을 줄였다. 브라우저가 받은 파일의 캐시는 브라우저에서 관리한다.

Starting in KR skips the KP terrain, structures and transit. The country map and text search use a small directory of names and an outline. A 250 m cell table checks destinations near the frontier. These approximate administrative cells are for gameplay only. They cannot locate the real armistice line or identify legal crossings.

Travelling from KR to KP asks for confirmation before starting the world download. Cancel keeps the previous position. Direct starts in KP and trips within KP skip the prompt. Jumping back to KR releases the additional terrain, landmark meshes, trams and colliders. Continuous travel allows about 750 m of overlap to reduce repeated loads along the edge. The browser manages its own HTTP cache.

## 자료와 이용 조건 / Sources and permissions

원본 URL과 SHA-256은 [자료 목록](../scripts/north/sources.json)에 고정했다. 원자료, 웹 사진, 위성 사진은 재배포하지 않는다. 아래 자료에서 형상, 분류와 추정값을 만들었다.

[Source manifest](../scripts/north/sources.json) pins input URLs and SHA-256 digests. Geometry, classifications and estimates are derived locally. The game does not distribute source imagery, reference photos or raw archives.

| 자료 / Source | 사용처 / Use | 저작자와 이용 조건 / Credit and terms |
| --- | --- | --- |
| [Geofabrik 2026-12-17](https://download.geofabrik.de/asia/north-korea.html) | 건물, 도로, 철도, 수역, 지명 / outlines, transport, water and names | © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) |
| [Overture 2026-12-16.0](https://docs.overturemaps.org/attribution/) | 행정구역과 중복을 줄인 건물 / divisions and additional footprints | Overture Maps Foundation, ODbL 1.0. East Asia buildings © [Qian Shi et al. (2023)](https://doi.org/10.5281/zenodo.8174931), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| [Copernicus DEM GLO-30](https://dataspace.copernicus.eu/explore-data/data-collections/copernicus-contributing-missions/collections-description/COP-DEM) | 지표면 높이의 재투영, 평활화 / reprojected and filtered surface elevations | Copernicus DEM licence, see below |
| [ESA WorldCover 2021 v200](https://doi.org/10.5281/zenodo.7254221) | 토지 피복 재분류 / reclassified land cover | © ESA WorldCover project 2021, CC BY 4.0. Contains modified Copernicus Sentinel data (2021) |
| [Sentinel-2 L2A](https://registry.opendata.aws/sentinel-2-l2a-cogs/) | 평양 51SYD, 수목과 지붕 색 및 그림자 추정 / vegetation, roof colour and shadow evidence in Pyongyang | Contains modified Copernicus Sentinel data (2025, 2026). 2025-09-21 S2C and 2026-05-14 S2B |
| [Sentinel-2 L2A](https://registry.opendata.aws/sentinel-2-l2a-cogs/) | 지붕색 보조 분류 / Regional roof samples | Contains modified Copernicus Sentinel data (2025, 2026). 개성 52SBH 2026-09-16, 원산 52SCJ 2026-05-01, 함흥 52TCK 2025-08-14, 청진 52TEM 2026-06-02, 신의주 51TXE 2026-09-04, 라선 52TFM 2026-09-12 |
| [Building height of Asia in 3D-GloBFP](https://doi.org/10.5281/zenodo.12674244) | 건물 높이 추정치 / building height estimates | Yangzi Che et al. (2024), CC BY 4.0 |

> produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA&#59; all rights reserved.

OSM과 Overture를 결합한 파생 벡터 데이터베이스는 ODbL 1.0을 따른다. 지형과 토지 피복은 위의 개별 조건을 유지한다.

The combined OSM and Overture derived vector database is available under ODbL 1.0. Elevation and land-cover layers retain their separate terms above.

## 표현 범위와 오차 / Evidence and limits

건물 외곽선에서 만든 입체 1,253,035개에는 한 건물의 여러 부분도 포함된다. 지붕색은 태그를 우선한다. 화질과 피복 조건을 통과한 위성 화소로 평양 82,685개, 나머지 여섯 도시 51,468개를 분류했다. 10 m 화소는 작은 집이나 이웃 지붕을 함께 담을 수 있다. 개성 구시가지의 일부 낮은 집은 사진에 보이는 어두운 기와를 참고해 표현했다. 지표 고도는 40 m 간격으로 다시 표본화했다. 난간, 처마, 돌계단, 교량 부재와 야간 조명은 외관 추정이다.

The 1,253,035 rendered volumes include separate parts of larger buildings. Tagged roof colours take precedence. Satellite samples passed quality and land-cover filters for 82,685 volumes near Pyongyang and 51,468 in the six other cities. A 10 m pixel may include two roofs. Some small low buildings in the old town of Kaesong receive dark tile roofs by analogy with street photographs. Elevation is resampled to a 40 m grid. Railings, eaves, stairs, bridge members and lighting are estimates.

평양 높이 추정기는 인접한 1.5 km 구역을 함께 제외하는 5분할 검증을 한다. OSM 높이 또는 층수에 3.1 m를 곱한 대용값과 비교한 절대 오차 중앙값은 9,173개에서 3.55 m다. 기존 높이 추정값이 있던 4,488개에서는 8.65 m에서 3.41 m로 줄었다. 60 m 이상 556개에서는 23.93 m로 오차가 크다.

Five-fold validation holds out 1.5 km blocks of Pyongyang together. The reference is a tagged OSM height or a floor count times 3.1 m. Median absolute error is 3.55 m across 9,173 examples. For the 4,488 matches to a height prior, the median drops from 8.65 m to 3.41 m. The 556 examples at least 60 m tall have a median error of 23.93 m. Individual towers need separate evidence.

## 게임 파일 만들기 / Build the game files

Python 3.11 이상과 시스템 libarchive가 필요하다. 저장소 밖에 전용 작업 폴더를 만든다. 첫 실행은 수 GB를 내려받고 검증한다. 같은 위치에서 다시 실행하면 원본을 재검증하고 north.sqlite의 features 표를 다시 만든다. 보관 기한이 지난 배포본은 동일한 해시의 캐시를 사용한다.

Use Python 3.11 or later with system libarchive. Start at the repository root. The private cache holds several GB of downloads and an SQLite index. A repeat run verifies cached bytes and replaces the features table in north.sqlite. If a provider retires a release, restore the exact files from a cache matching the manifest.

```sh
tools="$PWD/scripts/north"
mkdir -p ../kp-cache
cd ../kp-cache
python3 -m venv .venv
. .venv/bin/activate
python -m pip install -r "$tools/requirements.txt"
export OPENBLAS_NUM_THREADS=1
python "$tools/sources.py"
python "$tools/heights.py"
python "$tools/streets.py"
python "$tools/terrain.py" --jobs 2
python "$tools/regional_roofs.py"
python "$tools/calibrate.py"
python "$tools/buildings.py" --jobs 2
python "$tools/atlas.py"
node "$tools/models.mjs"
python "$tools/transit.py"
node "$tools/transit-models.mjs"
node "$tools/navigation.mjs"
node "$tools/verify.mjs"
```

`atlas.py`와 `models.mjs`는 게임이 직접 읽는 `public/north/`에 결과를 넣는다. 원본과 중간 산출물은 작업 폴더에 남긴다. `coverage.json`은 재생성할 때 수량과 오차를 확인하는 파일이다. 배포에는 지도 목록, 목록에 연결된 타일, 지형, 외곽선, 스카이라인과 모델, 전차 노선과 차량 묶음이 함께 필요하다. `--central`은 기존 캐시 일부를 갱신할 때만 쓴다.

`atlas.py` and `models.mjs` write the runtime assets to `public/north/`. Source and working files remain in the cache. Check counts and errors in `coverage.json` after each rebuild. Ship the atlas, every referenced page, surface grid, outline, skyline and the scenery, route and tram packs together. Only use `--central` to refresh a populated cache.

`node scripts/north/navigation.mjs`는 배포용 `public/data/frontier.bin`과 `public/data/peninsula.json`을 다시 만든다. / Regenerate the navigation files with this command whenever the map changes.

도로 폭은 태그와 차로 수를 우선하고 값이 빠진 곳에만 유형별 너비를 쓴다. 지하 철도는 외관에서 제외한다. 건물 높이의 기초값은 중심점과 외접 사각형의 크기가 일치하는 3D-GloBFP 후보에서 얻는다.

Street widths follow tags and lane counts where available, with class defaults for gaps. Underground rail is excluded from the exterior. Height priors use nearby 3D-GloBFP footprints with compatible bounding boxes.
