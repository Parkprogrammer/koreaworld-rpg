# 지방 공원 위치 검증

[전국도시공원정보표준데이터](https://www.data.go.kr/data/15012890/standard.do)의
관리번호, 제공기관명, 모든 기재 주소가 가리키는 지자체와 공표 좌표의
시군구가 일치하는지 대조했다. 불일치가 확인된 9개 지점은 원본에 남기고
지도 검색과 운동장 목적지에서 제외한다. 폐쇄를 뜻하지 않는다.
공식적인 새 좌표 없이 추정 위치로 옮기지 않는다.

| 원문 지자체 | 기준일 | 관리번호 | 좌표상 관할 | 공식 경계까지 게임 내 거리 |
|---|---|---|---|---|
| 경남 양산시 | 2026-11-20 | 48330-00149, 48330-00152부터 48330-00157까지 | 부산 부산진구 6곳, 사상구 1곳 | 9,442~11,093 m |
| 울산 동구 | 2026-07-01 | 31170-00036 | 부산 기장군 | 24,032 m |
| 경북 구미시 | 2026-04-02 | 47190-00175 | 경북 상주시 | 11,649 m |

The [portal metadata](https://www.data.go.kr/catalog/15012890/fileData.json)
specifies 이용허락범위 제한 없음. The reader checks the title, terms and
edition against the archived source. Only park IDs, dates, names and
published coordinates are kept. Never copy contact details or address text.
The district polygons come from the existing Statistics Korea SGIS
administrative boundaries under KOGL Type 1, modified by
[vuski/admdongkor](https://github.com/vuski/admdongkor) under CC BY 4.0.

Only the reviewed IDs are eligible. Reject the refresh if a park is missing,
duplicated, renamed, moved, or if a publisher or recorded address disagrees.
Check both the original and rounded projections. They must land within the
same other district and the original point must be over 2,000 game metres
from every segment of the declared municipality, including islands.
Borderline, reassigned, and ambiguous records require manual review.

The archived rows still determine median splits and name cuts. Remove only
the exact matched rows before emitting leaves, then recalculate bounds,
counts, name ranges, landing checks and directory references. This avoids
moving unrelated destinations between downloads. For the baseline
8795bd9a5940, removing the points before spatial partitioning changed 29
of 32 park pages. Filtering at emission changes only the three containing
disputed points. Seven pages each change for Korean names, Latin names and
initials. Only the Busan and Gyeongbuk district totals change.

| Published data | Before | After |
|---|---:|---:|
| Regional entries | 198,041 | 198,032 |
| Parks | 15,075 | 15,066 |
| Sports destinations | 3,551 | 3,547 |
| Busan activity pack, bytes | 3,267 | 3,052 |
| Regional pages | 1,549 | 1,549 |
| Largest regional page, bytes | 32,768 | 32,768 |

The Busan sports pack loses four exercise equipment targets. The other
15 provinces are unchanged. No consumer needs a new request or an extra
client-side filter. The nine pins have no park bus references.

## Recheck

Run the source comparison with network access. A changed edition needs
review before replacing the evidence. Keep the archived portal data intact.

```sh
python -B scripts/regional-services/review-park-pins.py --download --check
python -B tests/park-evidence.py
node scripts/regional-services/build.mjs --check
node scripts/regional-services/sports-pages.mjs --check
node --test --test-concurrency=1 tests/regional-park-conflicts.test.mjs tests/regional-catalog.test.mjs tests/regional-name-pages.test.mjs tests/regional-district-pages.test.mjs tests/search-park-types.test.mjs tests/search-park-play.test.mjs tests/sports-loop.mjs
```

After reviewing a replacement source edition, omit `--check` from the source
reader and both compilers, inspect the changed destinations, and repeat the
checks. If the municipality corrects a point, review removal of that ID
before refreshing the archive. A nearby point with a similar name cannot
serve as its replacement.
