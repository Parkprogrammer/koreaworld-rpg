---
license: cc-by-4.0
language:
- ko
- en
pretty_name: "KO-Personas-Full-51M v1.2: Modular 1:1 Synthetic Population & Korean Narrative Personas of South Korea"
size_categories:
- 10M<n<100M
task_categories:
- tabular-classification
- text-generation
- other
tags:
- synthetic
- persona
- korea
- korean
- social-simulation
- social-world-model
- agent-based-model
- digital-twin
- parquet
- duckdb
configs:
- config_name: showcase_prose_ko
  default: true
  data_files: showcase_prose_ko.parquet
- config_name: core_demographics
  data_files: core_demographics.parquet
- config_name: spatial_kinship_od
  data_files: spatial_kinship_od.parquet
- config_name: economy_finance
  data_files: economy_finance.parquet
- config_name: psyche_behavior
  data_files: psyche_behavior.parquet
- config_name: health_policy_civic
  data_files: health_policy_civic.parquet
- config_name: ext_behavioral_swm
  data_files: ext_behavioral_swm.parquet
- config_name: ext_narrative_plan
  data_files: ext_narrative_plan.parquet
- config_name: ext_prose_ko
  data_files: ext_prose_ko/sido_*.parquet
---

# KO-Personas-Full-51M (v1.2)

[English](#english) | [한국어](#한국어)

---

## English

### Overview

**KO-Personas-Full-51M (v1.2)** is a modular, storage-lean 1:1 synthetic resident dataset of South Korea (`51,217,221` synthetic agents, `agent_id` `uint32` `0..51,217,220`, matching MOIS `DT_1B04005N` end-of-2024 resident registration totals across all 17 provinces and metropolitan cities) created for **KO-OP** ([GitHub](https://github.com/yj-yu/koreaworld-rpg), [Live Demo](https://yj-yu.github.io/koreaworld-rpg/)).

**Strict Synthetic Disclosure (`synthetic: true`, `estimated: true`, `pii_free: true`):**
- Every row in this dataset is a **synthetic model estimate** generated from aggregate public statistics.
- Zero rows describe a real individual, zero personal identifiable information (PII) was used, and no emails, phone numbers, resident registration numbers, URLs, or street addresses appear in any column.
- Full Korean names are generated from birth-cohort x sex pools and filtered through a unified **295-entry real public-figure blocklist** (with Unicode `Cf`/`Mn`/variation-selector normalization and lone-surrogate safety), plus a deterministic secondary surname pool that guarantees `"기타"` never leaks into rendered names.
- Measured aggregate statistical targets (such as MOIS population totals, KOSIS census/HIES/Time Use tables, and KMP 2024-2025 digital adoption shares) are strictly separated from synthetic individual micro-draws.

### Modular Zero-Copy Architecture (v1.2)

All full-population Parquet modules share the exact positional primary key `agent_id` (`uint32`, `0..N-1`) and Zstd level-3 compression. Extension modules never modify the 5 core Parquet files:

1. **5 Core Modules (67 columns total, immutable v1.1 base)**:
   - `core_demographics.parquet` (13 cols): `agent_id`, `sido_id`, `sigungu_id`, `sex`, `age` (`0..100`), `birth_year`, `marital_id`, `edu_id`, `lfp_status`, `ksco7_id`, `ksic_id`, `surname_id`, `given_name_id`
   - `spatial_kinship_od.parquet` (18 cols): household/kinship links, home/work coordinates, nearest school index, `commute_km`, `commute_mode`
   - `economy_finance.parquet` (9 cols): `annual_wage_krw_k`, `hh_disposable_krw_k`, `income_decile`, `housing_tenure`, `monthly_spend_krw_k`, `mpc`, `debt_to_income`, `wfh_eligible`
   - `psyche_behavior.parquet` (18 cols): Big Five (`b5_O..N`), life satisfaction, loneliness, stress, social trust, risk aversion, time discount, prosociality, elasticities, speech register, lifestyle archetype, raw `hobby_mask`
   - `health_policy_civic.parquet` (9 cols): chronic risk index, mobility impairment, social ties, digital literacy, civic policy preferences
2. **Existing Domain Extensions (optional, zero-copy)**:
   - `ext_energy_ev.parquet` (8 cols): KEPCO 2024 summer tariff residential power, AC cooling peak, EV adoption & charging, solar PV
   - `ext_epidemiology.parquet` (8 cols): KDCA 2024-25 vaccination, susceptibility, 5-layer contact rates, isolation compliance
3. **New v1.2 SWM Behavioral & Korean Narrative Extensions (zero-copy)**:
   - `ext_behavioral_swm.parquet` (22 cols): 2-decimal quantized bounded rationality (`loss_aversion_lambda`, `status_quo_bias`, `decoy_sensitivity`, `present_bias_beta`, `social_desirability_bias`), `housing_type_id` (`0..4`: `아파트`, `연립다세대`, `단독주택`, `오피스텔`, `원룸고시원`, strictly forbidding `원룸고시원` for multi-person or owner/other households), age/employment-guarded `dsr_ratio` (strictly `0.0` for all minors `age < 19` and non-earners), cleaned `hobby_mask_clean` (2-3 valid age/income/marital-guarded bits with zero impossible minor golf/stock/real-estate/parenting), `career_goal_id`, `skill_mask` (`uint32` indexing `SKILL_CATALOG_32`), PIANO 6 `civic_role_id`, KMP 2024/2025 `digital_ai_2024 <= digital_ai_2025` and `shortform_2024 <= shortform_2025`, and 6 pre-sim behavioral history codes `hist_code_0..5` (`[spending, housing, commute, civic, media, micro_econ]`)
   - `ext_narrative_plan.parquet` (10 cols): ultra-lean factorized narrative blueprint (`agent_id`, `narrative_seed`, `voice_style_id`, `life_stage_id`, `work_frame_id`, `daily_rhythm_id`, `civic_stance_id`, `hobby_primary_id`, `hobby_secondary_id`, `local_flavor_id`) for deterministic on-the-fly streaming rendering
   - `showcase_prose_ko.parquet`: stratified Dataset Viewer preview (default `100,000` rows across 17 sidos x 7 age bands) with key demographics + 3 Nemotron-style natural Korean prose columns (`persona` <= 125 chars, `professional_persona` <= 95 chars, `daily_civic_persona` <= 95 chars)
   - `ext_prose_ko/sido_00.parquet .. sido_16.parquet` (optional Full Materialized-Prose Mode): 17 province-sharded Parquet files materializing all 3 Korean prose columns for every single resident (`51,217,221` rows total)
   - `render_ko_personas_prose.py` & `ko_personas_dataset.py`: standalone Python modules included in the repo so users of Compact Modular Mode can stream Korean prose on the fly in `< 2 GB` RAM

### Storage Budget Comparison (Measured Smoke Benchmark vs Estimated 51.2M Projection)

The table below strictly separates **measured** Zstd level-3 Parquet sizes from a reproducible `N=20,000` synthetic smoke benchmark (`seed=20261403`, `showcase_n=2,000`, `--materialize-prose`, `20,000 / 20,000 = 100.00%` unique `persona`) from **estimated** linear bytes/row projections to `51,217,221` rows. Because small-N runs include fixed Parquet footer and dictionary metadata overhead (especially across 17 small province row groups in the core smoke files), actual full-scale 51.2M bytes/row is slightly lower than these linear projections.

| Module / Mode | Measured Rows (`N=20,000` smoke) | Measured Bytes (`measured: true`) | Measured B/row (`measured: true`) | Projected 51,217,221-Row Size (`estimated: true`) |
|---|---:|---:|---:|---:|
| 5 Core Modules (`core_*` .. `health_*`, 67 cols) | 20,000 | 2,069,744 B | 103.487 B/row | 4.936 GB |
| `ext_behavioral_swm.parquet` (22 cols) | 20,000 | 354,382 B | 17.719 B/row | 0.845 GB |
| `ext_narrative_plan.parquet` (10 cols) | 20,000 | 271,651 B | 13.583 B/row | 0.648 GB |
| `showcase_prose_ko.parquet` (stratified preview) | 2,000 | 372,838 B | 186.419 B/row | 0.0174 GB (100k preview) |
| **Compact Modular Mode Total** | **20,000 (+2k preview)** | **3,068,615 B** | **134.789 B/row (core+ext)** | **6.446 GB** |
| `ext_prose_ko/sido_00..16.parquet` (17 shards, 3 prose cols) | 20,000 | 1,397,547 B | 69.877 B/row | 3.333 GB |
| **Full Materialized-Prose Mode Total** | **20,000 (all 17 shards)** | **4,466,162 B** | **204.666 B/row (core+ext+prose)** | **9.779 GB** |

### Quickstart Loading Examples

#### 1. DuckDB (Zero-Copy SQL Join Across Modular Parquet Files)

```python
import duckdb

con = duckdb.connect()
df = con.execute("""
    SELECT c.agent_id, c.sido_id, c.age, b.housing_type_id, b.dsr_ratio,
           b.loss_aversion_lambda, b.digital_ai_2025, n.life_stage_id
    FROM read_parquet('core_demographics.parquet') c
    JOIN read_parquet('ext_behavioral_swm.parquet') b USING(agent_id)
    JOIN read_parquet('ext_narrative_plan.parquet') n USING(agent_id)
    WHERE c.sido_id = 0 AND c.age BETWEEN 25 AND 39
    LIMIT 20
""").fetchdf()
print(df.head())
```

#### 2. Polars (Lazy Scan & Filter)

```python
import polars as pl

core = pl.scan_parquet("core_demographics.parquet")
swm = pl.scan_parquet("ext_behavioral_swm.parquet")
plan = pl.scan_parquet("ext_narrative_plan.parquet")

seoul_30s = (
    core.filter((pl.col("sido_id") == 0) & pl.col("age").is_between(30, 39))
    .join(swm, on="agent_id")
    .join(plan, on="agent_id")
    .select(["agent_id", "age", "housing_type_id", "dsr_ratio", "civic_role_id"])
    .limit(100)
    .collect()
)
```

#### 3. Hugging Face `datasets` (Instant Viewer Showcase or Sharded Prose)

```python
from datasets import load_dataset

# Default stratified 100k Korean prose showcase
showcase = load_dataset("YOUR_ORG/ko-personas-51m", "showcase_prose_ko", split="train", streaming=True)
for row in showcase.take(3):
    print(row["full_name"], row["persona"])
```

#### 4. On-the-Fly Streaming Korean Prose Renderer (`render_ko_personas_prose.py`)

```bash
# Stream Seoul (sido 0) residents directly from the Compact Modular Mode files (< 2 GB RAM)
python3 render_ko_personas_prose.py --dir . --sido 0 --limit 1000 --format jsonl --out seoul_1k.jsonl

# Materialize a specific province shard to Zstd-3 Parquet
python3 render_ko_personas_prose.py --dir . --sido 8 --format parquet --out gyeonggi_prose.parquet
```

### Provenance, Licenses & Safety

- **Dataset License**: Synthetic dataset outputs are released under **CC BY 4.0**. Pipeline code in `koreaworld-rpg` is MIT licensed.
- **Public Statistical Inputs (Measured Aggregate Targets)**:
  - MOIS `DT_1B04005N` end-of-2024 resident registration population (`51,217,221`), Statistics Korea KOSIS census, HIES, Household Finances, and Time Use tables (Korea Open Government License Type 1).
  - KISDI Korea Media Panel (KMP) 2024-2025 generative AI & short-form video adoption rates by age band.
  - Spatial building/school calibration from OpenStreetMap / Overture Maps (ODbL 1.0) and MOLIT V-World (KOGL Type 1).
- **Privacy & Realism Guarantees**:
  - Zero PII, zero real personal records, 295-entry real public-figure blocklist, zero `"기타"` surname leaks, zero minor mortgage/DSR (`dsr_ratio == 0.0` for all `age < 19` and non-earners), zero impossible minor golf/stock/real-estate/parenting hobbies, zero multi-person or owner `원룸고시원`, and zero banned punctuation (`U+2013`, `U+2014`, `U+00B7`).
- **Limitations**:
  - Individual traits, bounded rationality parameters, behavioral history codes, and Korean prose are model estimates (`synthetic: true`, `estimated: true`) designed for agent-based social world simulation and evaluation, not empirical survey records or forecasts.

---

## 한국어

### 개요

**KO-Personas-Full-51M (v1.2)** 는 행정안전부 2024년 말 주민등록인구(`DT_1B04005N`, 전국 17개 시도 총 `51,217,221`명)에 맞춘 1:1 합성 인구 데이터셋입니다. 모든 모듈이 공통 기본키 `agent_id` (`uint32`, `0..51,217,220`)로 정렬되어 있어, 5개 핵심 Parquet 파일을 건드리지 않고(Zero-Copy) 행동경제(SWM) 및 한국어 줄글(Nemotron 스타일 3개 패싯) 확장 모듈을 결합할 수 있습니다.

**합성 데이터 및 정직한 표기 원칙 (`synthetic: true`, `estimated: true`, `pii_free: true`):**
- 이 데이터셋의 모든 행은 공공 집계 통계에서 생성한 **합성 모형 추정치**이며 실존 인물의 기록이 아닙니다.
- 이메일, 전화번호, 주민등록번호, URL, 도로명 상세주소 등 개인정보(PII)를 일절 포함하지 않습니다.
- 출생 코호트와 성별에 맞춘 한국어 성명을 생성하며, **295명 실존 정치인 및 저명 공직자, 유명인 차단 목록**(Unicode `Cf`/`Mn`/변형 선택자 정규화 적용)으로 필터링하고, 성씨 코드 `40("기타")`는 결정론적 보조 성씨 풀로 치환해 `"기타"` 누출을 원천 차단합니다.
- 실측 공공 통계 목표치(행안부, 통계청 KOSIS, KMP 2024-2025 등)와 합성 개인 모형 추정치를 엄격히 분리해 표기합니다.

### v1.2 모듈형 아키텍처

1. **핵심 5개 모듈 (총 67컬럼, 불변 v1.1 기반)**:
   - `core_demographics.parquet`, `spatial_kinship_od.parquet`, `economy_finance.parquet`, `psyche_behavior.parquet`, `health_policy_civic.parquet`
2. **기존 도메인 확장 (선택, Zero-Copy)**:
   - `ext_energy_ev.parquet` (전력, 냉방, 전기차, 태양광), `ext_epidemiology.parquet` (백신, 접촉 행렬, 격리 순응도)
3. **신규 v1.2 행동 SWM 및 한국어 줄글 확장 (Zero-Copy)**:
   - `ext_behavioral_swm.parquet` (22컬럼): 제한적 합리성 5지표(소수점 2자리 양자화 `float32`), 주거유형 `housing_type_id` (`아파트`, `연립다세대`, `단독주택`, `오피스텔`, `원룸고시원`, 다인가구 및 자가/기타의 `원룸고시원` 원천 금지), 연령 및 취업 상태 가드가 적용된 `dsr_ratio` (만 19세 미만 미성년자 및 비취업자 전원 `0.0`), 현실성 정제 취미 비트마스크 `hobby_mask_clean` (미성년자 골프/주식/부동산/육아 원천 차단), `career_goal_id`, `skill_mask` (`SKILL_CATALOG_32`), PIANO 6개 시민 역할 `civic_role_id`, KMP 2024-2025 생성형 AI 및 숏폼 이용률(`2024 <= 2025`), 사전 행동 이력 코드 `hist_code_0..5` (`[spending, housing, commute, civic, media, micro_econ]`)
   - `ext_narrative_plan.parquet` (10컬럼): 초경량 요인화 서사 설계도 (`agent_id`, `narrative_seed`, `voice_style_id`, `life_stage_id`, `work_frame_id`, `daily_rhythm_id`, `civic_stance_id`, `hobby_primary_id`, `hobby_secondary_id`, `local_flavor_id`)
   - `showcase_prose_ko.parquet`: Hugging Face 뷰어용 17개 시도 x 7개 연령대 층화 미리보기(기본 10만 행)와 3개 한국어 줄글 컬럼(`persona`, `professional_persona`, `daily_civic_persona`)
   - `ext_prose_ko/sido_00.parquet .. sido_16.parquet` (선택형 전체 줄글 실체화 모드): 전국 5,121만 행 전체의 3개 한국어 줄글을 17개 시도별 Parquet 샤드로 저장
   - `render_ko_personas_prose.py`: 컴팩트 모듈 모드(~6.45 GB 추정)만 다운로드한 사용자도 2 GB 미만 메모리에서 원하는 시도, 시군구, 연령대의 한국어 줄글을 즉시 스트리밍 생성할 수 있는 독립 Python 렌더러

### 저장 용량 비교 (N=20,000 실측 스모크 벤치마크 및 5,121만 행 선형 추정)

아래 표는 `N=20,000` 합성 스모크 벤치마크(`seed=20261403`, Zstd 레벨 3, `showcase_n=2,000`, `--materialize-prose`, `persona` 고유율 `20,000 / 20,000 = 100.00%`)의 **실측값**(`measured: true`)과 이를 `51,217,221`행으로 선형 외삽한 **추정치**(`estimated: true`)를 구분해 제시합니다. 소규모 실행에는 Parquet 푸터와 사전 메타데이터 고정 오버헤드가 포함되므로 실제 5,121만 행 전체 빌드에서는 행당 바이트 수가 이보다 소폭 더 낮아집니다.

| 모듈 / 배포 모드 | 스모크 실측 행 수 | 실측 파일 크기 (`measured: true`) | 실측 행당 바이트 (`measured: true`) | 51,217,221행 추정 용량 (`estimated: true`) |
|---|---:|---:|---:|---:|
| 핵심 5개 모듈 (67컬럼) | 20,000 | 2,069,744 B | 103.487 B/row | 4.936 GB |
| `ext_behavioral_swm.parquet` (22컬럼) | 20,000 | 354,382 B | 17.719 B/row | 0.845 GB |
| `ext_narrative_plan.parquet` (10컬럼) | 20,000 | 271,651 B | 13.583 B/row | 0.648 GB |
| `showcase_prose_ko.parquet` (층화 미리보기) | 2,000 | 372,838 B | 186.419 B/row | 0.0174 GB (10만 행 기준) |
| **컴팩트 모듈 모드 합계** | **20,000 (+2k 미리보기)** | **3,068,615 B** | **134.789 B/row (핵심+확장)** | **6.446 GB** |
| `ext_prose_ko/sido_00..16.parquet` (17개 샤드, 줄글 3컬럼) | 20,000 | 1,397,547 B | 69.877 B/row | 3.333 GB |
| **전체 줄글 실체화 모드 합계** | **20,000 (17개 샤드 포함)** | **4,466,162 B** | **204.666 B/row (핵심+확장+줄글)** | **9.779 GB** |

### 라이선스 및 출처

- 합성 데이터셋 산출물은 **CC BY 4.0** 라이선스로 배포되며, 생성 파이프라인 코드는 MIT 라이선스입니다.
- 공공 집계 입력 출처: 행정안전부 주민등록인구(`DT_1B04005N`), 통계청 KOSIS 인구, 가계동향, 생활시간조사(공공누리 제1유형), 정보통신정책연구원 한국미디어패널(KMP 2024-2025), OpenStreetMap / Overture Maps (ODbL 1.0), 국토교통부 V-World (공공누리 제1유형).
