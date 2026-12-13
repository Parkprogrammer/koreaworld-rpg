# 국토지리정보원 정밀도로지도 (NGII HD Map) 수집 및 임포트 안내

[한국어](#국토지리정보원-정밀도로지도-ngii-hd-map-수집-및-임포트-안내) | [English](#ngii-precision-road-map-hd-map-fetch-and-import-guide)

국토지리정보원(NGII) 정밀도로지도를 KO-OP 로컬 3D 좌표(`x, y, z`)와 출처 메타데이터가 포함된 JSON으로 수집, 변환하는 도구입니다. 원본 및 변환 데이터는 로컬 `raw/ngii-hdmap/`에 두고 커밋하지 않습니다 (`raw/`는 `.gitignore`에 포함됨).

## 방법 A. V-World WFS 지원 여부 확인

먼저 아래 레이어가 대상 구역에서 제공되는지 작은 범위로 시험하세요. 수집기는 `https://api.vworld.kr/req/wfs`에 WFS 1.1.0 GetFeature를 요청합니다. HTTP 503은 키의 유효성이나 레이어 지원 여부를 판정할 수 있는 응답이 아닙니다.

1. `VWORLD_API_KEY` 환경변수 또는 `.env` 파일에 V-World 오픈API 키를 설정합니다 (키는 커밋하거나 로그에 출력하지 않습니다).
2. 아래 명령으로 원하는 영역과 레이어를 수집합니다:

```bash
npm run fetch-vworld-hdmap -- --bbox=37.492,127.020,37.504,127.036 --layers=links,surfaceLines,surfaceMarks,signals
```

옵션:
- `--bbox=S,W,N,E`: WGS84 위경도 영역 (기본값: 강남역 일대 `37.492,127.020,37.504,127.036`)
- `--layers=<목록>`: 수집할 레이어 짧은 이름 (쉼표 구분 또는 `all`, 기본값: `links,surfaceLines,surfaceMarks,signals`)
  - `nodes` (`lt_p_a1node`, A1_NODE)
  - `links` (`lt_l_a2link`, A2_LINK)
  - `surfaceLines` (`lt_l_b2surfacelinemark`, B2_SURFACELINEMARK)
  - `surfaceMarks` (`lt_c_b3surfacemark`, B3_SURFACEMARK)
  - `signals` (`lt_p_c1trafficlight`, C1_TRAFFICLIGHT)
  - `driveways` (`lt_c_a3drivewaysection`, A3_DRIVEWAYSECTION)
  - `sidewalks` (`lt_c_a4subsidiarysection`, A4_SUBSIDIARYSECTION)
  - `speedBumps` (`lt_c_c4speedbump`, C4_SPEEDBUMP)
- `--tile=0.005`: WFS 1,000건 제한 회피용 타일 크기(도 단위, 기본값 `0.005`)
- `--out=raw/ngii-hdmap/vworld-hdmap.json`: 출력 JSON 파일 경로
- `--domain=http://localhost:5199`: V-World 키에 등록된 도메인 (기본값: `VWORLD_DOMAIN` 또는 `http://localhost:5199`)

`measured`는 수신한 도형이 있음을 뜻합니다. 누락된 높이는 `null`로 보존합니다. `elevationComplete`가 참인지, `stats.missingZ`와 높이 기준이 적절한지 확인하세요. 결과 전체가 비었거나 응답이 잘못되면 파일을 쓰지 않습니다. 배포 전 각 레이어의 이용 조건을 확인하세요.

## 방법 B. 국토정보플랫폼 SHP 파일 직접 임포트

1. 국토정보플랫폼(https://map.ngii.go.kr/)에서 정밀도로지도(HD Map, 공공누리 제1유형 KOGL Type 1) 벡터 SHP를 내려받습니다.
2. 압축을 풀어 `raw/ngii-hdmap/` 아래에 넣습니다 (하위 폴더도 자동으로 찾습니다).
3. 지원하는 표준 레이어:
   - `A1_NODE`: 도로 노드 (PointZ)
   - `A2_LINK`: 차로 중심선, 3D 고도(Z), 차로 번호(`LaneNo`), 제한속도(`MaxSpeed`), 고가/지하차도 구분(`RoadType`, `LinkType`) (PolyLineZ)
   - `B2_SURFACELINEMARK`: 차선 및 정지선(`Kind=530`) (PolyLineZ)
   - `B3_SURFACEMARK`: 횡단보도(`Kind=5321`, `532`), 회전 화살표 등 노면표시 (PolygonZ)
   - `C1_TRAFFICLIGHT`: 3D 신호등 위치, 종류, 연결 링크 ID (PointZ)

실행 방법:

```bash
node scripts/import-ngii-hdmap.mjs
```

옵션:
- `--dir=<경로>`: 입력 SHP 폴더 (기본값: `raw/ngii-hdmap`)
- `--out=<경로>`: 출력 JSON 파일 (기본값: `<dir>/hdmap.json`)
- `--srs=EPSG:5186`: 좌표계 강제 지정 (생략 시 `.prj` 또는 좌표 범위로 `EPSG:5186`, `EPSG:5179`, `EPSG:5185`, `EPSG:5187`, `EPSG:5188`, `EPSG:4326` 자동 판별)
- `--encoding=euc-kr`: DBF 문자 인코딩 지정 (생략 시 `.cpg` 우선, 기본 `euc-kr`/CP949)
- `--bbox=S,W,N,E`: WGS84 위경도 영역 필터 (예: `--bbox=37.48,127.01,37.52,127.06`)

## 출력 형식

출력 JSON은 `source` (`"vworld-wfs-hdmap"` 또는 `"ngii-hdmap"`), `license: "KOGL Type 1"`, `measured: true` 출처 표시와 요약 통계(`nodes`, `links`, `stopLines`, `crosswalks`, `turnArrows`, `signals`, `speedBumps`, `elevRange`), 그리고 KO-OP 서울 원점(`37.5665, 126.9780`) 기준 3D 로컬 좌표(`pos`, `pts`, `rings`)를 담습니다.

---

# NGII Precision Road Map (HD Map) Fetch and Import Guide

These tools fetch or convert National Geographic Information Institute (NGII) Precision Road Map data into provenance-tagged JSON using KO-OP local 3D coordinates (`x, y, z`). Keep raw downloads and generated files locally under `raw/ngii-hdmap/` and do not commit them (`raw/` is gitignored).

## Option A. Check V-World WFS availability

Test a small area first to check layer coverage. The fetcher requests WFS 1.1.0 GetFeature from `https://api.vworld.kr/req/wfs`. HTTP 503 leaves both key validity and layer availability undetermined.

1. Set `VWORLD_API_KEY` in your shell environment or `.env` file (never commit or print the key).
2. Run the fetcher for your target area and layers:

```bash
npm run fetch-vworld-hdmap -- --bbox=37.492,127.020,37.504,127.036 --layers=links,surfaceLines,surfaceMarks,signals
```

Options:
- `--bbox=S,W,N,E`: WGS84 bounding box (default: Gangnam Station area `37.492,127.020,37.504,127.036`)
- `--layers=<list>`: comma-separated short layer names or `all` (default: `links,surfaceLines,surfaceMarks,signals`)
  - `nodes` (`lt_p_a1node`, A1_NODE)
  - `links` (`lt_l_a2link`, A2_LINK)
  - `surfaceLines` (`lt_l_b2surfacelinemark`, B2_SURFACELINEMARK)
  - `surfaceMarks` (`lt_c_b3surfacemark`, B3_SURFACEMARK)
  - `signals` (`lt_p_c1trafficlight`, C1_TRAFFICLIGHT)
  - `driveways` (`lt_c_a3drivewaysection`, A3_DRIVEWAYSECTION)
  - `sidewalks` (`lt_c_a4subsidiarysection`, A4_SUBSIDIARYSECTION)
  - `speedBumps` (`lt_c_c4speedbump`, C4_SPEEDBUMP)
- `--tile=0.005`: tile size in degrees to stay under the 1,000-feature WFS cap (default `0.005`)
- `--out=raw/ngii-hdmap/vworld-hdmap.json`: output JSON path
- `--domain=http://localhost:5199`: registered V-World API domain (default: `VWORLD_DOMAIN` or `http://localhost:5199`)

`measured` indicates that source geometry was received. Missing elevations remain `null`. Check `elevationComplete`, `stats.missingZ` and the vertical datum. Invalid responses or entirely empty results leave existing files untouched. Verify each layer’s terms before redistributing.

## Option B. Import NGII vector SHP files directly

1. Download NGII Precision Road Map vector SHP files (KOGL Type 1) from https://map.ngii.go.kr/.
2. Extract them into `raw/ngii-hdmap/` (subdirectories are scanned recursively).
3. Supported standard layers:
   - `A1_NODE`: road nodes (PointZ)
   - `A2_LINK`: 3D lane centrelines with Z elevation, `LaneNo`, `MaxSpeed`, and overpass/underpass `RoadType` / `LinkType` (PolyLineZ)
   - `B2_SURFACELINEMARK`: lane markings and stop lines (`Kind=530`) (PolyLineZ)
   - `B3_SURFACEMARK`: crosswalks (`Kind=5321`, `532`) and turn arrows (PolygonZ)
   - `C1_TRAFFICLIGHT`: 3D traffic signal positions, types, and linked link IDs (PointZ)

Run the importer:

```bash
node scripts/import-ngii-hdmap.mjs
```

Options:
- `--dir=<path>`: input SHP directory (default: `raw/ngii-hdmap`)
- `--out=<path>`: output JSON file (default: `<dir>/hdmap.json`)
- `--srs=EPSG:5186`: override source CRS (auto-detected from `.prj` or coordinate bounds for `EPSG:5186`, `EPSG:5179`, `EPSG:5185`, `EPSG:5187`, `EPSG:5188`, `EPSG:4326`)
- `--encoding=euc-kr`: override DBF character encoding (uses `.cpg` when present, otherwise `euc-kr`/CP949)
- `--bbox=S,W,N,E`: WGS84 bounding box filter (for example `--bbox=37.48,127.01,37.52,127.06`)

## Output

The output JSON records `source` (`"vworld-wfs-hdmap"` or `"ngii-hdmap"`), `license: "KOGL Type 1"`, `measured: true`, summary counts (`nodes`, `links`, `stopLines`, `crosswalks`, `turnArrows`, `signals`, `speedBumps`, `elevRange`), and 3D local coordinates relative to the KO-OP Seoul origin (`37.5665, 126.9780`).
