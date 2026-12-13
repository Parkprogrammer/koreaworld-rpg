# 국토지리정보원 정밀도로지도 (NGII HD Map) 임포트 안내

[한국어](#국토지리정보원-정밀도로지도-ngii-hd-map-임포트-안내) | [English](#ngii-precision-road-map-hd-map-import-guide)

국토지리정보원(NGII) 정밀도로지도 벡터 SHP 파일을 KO-OP 로컬 3D 좌표(`x, y, z`)와 출처 메타데이터가 포함된 JSON으로 변환하는 도구입니다. 원본 데이터는 별도로 내려받아 로컬 `raw/ngii-hdmap/`에 두고 커밋하지 않습니다 (`raw/`는 `.gitignore`에 포함됨).

## 1. 데이터 내려받기

1. 국토정보플랫폼(https://map.ngii.go.kr/)에서 정밀도로지도(HD Map, 공공누리 제1유형 KOGL Type 1) 벡터 SHP를 내려받습니다.
2. 압축을 풀어 `raw/ngii-hdmap/` 아래에 넣습니다 (하위 폴더도 자동으로 찾습니다).
3. 지원하는 표준 레이어:
   - `A1_NODE`: 도로 노드 (PointZ)
   - `A2_LINK`: 차로 중심선, 3D 고도(Z), 차로 번호(`LaneNo`), 제한속도(`MaxSpeed`), 고가/지하차도 구분(`RoadType`, `LinkType`) (PolyLineZ)
   - `B2_SURFACELINEMARK`: 차선 및 정지선(`Kind=530`) (PolyLineZ)
   - `B3_SURFACEMARK`: 횡단보도(`Kind=5321`, `532`), 회전 화살표 등 노면표시 (PolygonZ)
   - `C1_TRAFFICLIGHT`: 3D 신호등 위치, 종류, 연결 링크 ID (PointZ)

## 2. 실행 방법

```bash
node scripts/import-ngii-hdmap.mjs
```

옵션:
- `--dir=<경로>`: 입력 SHP 폴더 (기본값: `raw/ngii-hdmap`)
- `--out=<경로>`: 출력 JSON 파일 (기본값: `<dir>/hdmap.json`)
- `--srs=EPSG:5186`: 좌표계 강제 지정 (생략 시 `.prj` 또는 좌표 범위로 `EPSG:5186`, `EPSG:5179`, `EPSG:5185`, `EPSG:5187`, `EPSG:5188`, `EPSG:4326` 자동 판별)
- `--encoding=euc-kr`: DBF 문자 인코딩 지정 (생략 시 `.cpg` 우선, 기본 `euc-kr`/CP949)
- `--bbox=S,W,N,E`: WGS84 위경도 영역 필터 (예: `--bbox=37.48,127.01,37.52,127.06`)

## 3. 출력 형식

출력 JSON은 `source: "ngii-hdmap"`, `license: "KOGL Type 1"`, `measured: true` 출처 표시와 요약 통계(`nodes`, `links`, `stopLines`, `crosswalks`, `signals`, `elevRange`), 그리고 KO-OP 서울 원점(`37.5665, 126.9780`) 기준 3D 로컬 좌표(`pos`, `pts`, `rings`)를 담습니다.

---

# NGII Precision Road Map (HD Map) Import Guide

This tool converts National Geographic Information Institute (NGII) Precision Road Map vector shapefiles into provenance-tagged JSON using KO-OP local 3D coordinates (`x, y, z`). Keep raw downloads locally under `raw/ngii-hdmap/` and do not commit them (`raw/` is gitignored).

## 1. Download the data

1. Download NGII Precision Road Map vector SHP files (KOGL Type 1) from https://map.ngii.go.kr/.
2. Extract them into `raw/ngii-hdmap/` (subdirectories are scanned recursively).
3. Supported standard layers:
   - `A1_NODE`: road nodes (PointZ)
   - `A2_LINK`: 3D lane centrelines with Z elevation, `LaneNo`, `MaxSpeed`, and overpass/underpass `RoadType` / `LinkType` (PolyLineZ)
   - `B2_SURFACELINEMARK`: lane markings and stop lines (`Kind=530`) (PolyLineZ)
   - `B3_SURFACEMARK`: crosswalks (`Kind=5321`, `532`) and turn arrows (PolygonZ)
   - `C1_TRAFFICLIGHT`: 3D traffic signal positions, types, and linked link IDs (PointZ)

## 2. Run the importer

```bash
node scripts/import-ngii-hdmap.mjs
```

Options:
- `--dir=<path>`: input SHP directory (default: `raw/ngii-hdmap`)
- `--out=<path>`: output JSON file (default: `<dir>/hdmap.json`)
- `--srs=EPSG:5186`: override source CRS (auto-detected from `.prj` or coordinate bounds for `EPSG:5186`, `EPSG:5179`, `EPSG:5185`, `EPSG:5187`, `EPSG:5188`, `EPSG:4326`)
- `--encoding=euc-kr`: override DBF character encoding (uses `.cpg` when present, otherwise `euc-kr`/CP949)
- `--bbox=S,W,N,E`: WGS84 bounding box filter (for example `--bbox=37.48,127.01,37.52,127.06`)

## 3. Output

The output JSON records `source: "ngii-hdmap"`, `license: "KOGL Type 1"`, `measured: true`, summary counts (`nodes`, `links`, `stopLines`, `crosswalks`, `signals`, `elevRange`), and 3D local coordinates relative to the KO-OP Seoul origin (`37.5665, 126.9780`).
