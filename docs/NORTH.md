# 북한 지도와 평양 외관 / North Korea and Pyongyang

## 범위 / Scope

북한(KP)의 지형, 건물, 도로와 철도를 별도로 구축한다. 남한의 행정구역, 주민 명부, 인구, 경제 통계에는 이 자료를 합산하지 않는다. 건물 외곽선 개수는 인구, 세대수 또는 실재 건물 총수를 뜻하지 않는다. 지도 제공처와 촬영 시점에 따라 누락과 위치 오차가 있다. 경계는 렌더링과 자료 분류에 쓰는 근삿값이다.

The KP dataset has independent terrain, structures, roads and rail. Its geographic records never count towards the KR administrative, resident, population or economic tables. Footprint counts describe source coverage only. The dates, completeness and precision vary by source. Boundary masks approximate which dataset to render.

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
| [Building height of Asia in 3D-GloBFP](https://doi.org/10.5281/zenodo.12674244) | 건물 높이 추정치 / building height estimates | Yangzi Che et al. (2024), CC BY 4.0 |

> produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA&#59; all rights reserved.

OSM과 Overture를 결합한 파생 벡터 데이터베이스는 ODbL 1.0을 따른다. 지형과 토지 피복은 위의 개별 조건을 유지한다.

The combined OSM and Overture derived vector database is available under ODbL 1.0. Elevation and land-cover layers retain their separate terms above.

## 자료 인덱스 생성 / Building the source index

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
```

도로 폭은 태그와 차로 수를 우선하고 값이 빠진 곳에만 유형별 너비를 쓴다. 지하 철도는 외관에서 제외한다. 건물 높이의 기초값은 중심점과 외접 사각형의 크기가 일치하는 3D-GloBFP 후보에서 얻는다.

Street widths follow tags and lane counts where available, with class defaults for gaps. Underground rail is excluded from the exterior. Height priors use nearby 3D-GloBFP footprints with compatible bounding boxes.
