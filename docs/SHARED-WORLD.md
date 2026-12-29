# 하나의 세계와 각자의 하루 / One world, local lives

[한국어](#한국어) | [English](#english) | [실행과 검증 / Run and verify](#run)

## 한국어

한 시민이 어제 걸었던 길에서 지인을 다시 만난다. 두 사람이 같이 걸을지는 남은 시간, 가는 방향, 서로의 기억에 달렸다. 누군가의 하루를 미리 쓰지 않고도 다음 만남이 달라지는 것이 목표다.

### 누가 무엇을 기억하는가

| 상태 | 소유자 | 연결이 끊기면 |
| --- | --- | --- |
| 내 몸, 위치, 지갑, 소지품, 대화와 사적인 관계 | 기존 [생활 저장](GOD-BODY.md) | 기기에서 계속 플레이한다. 서로 다른 잔액이나 관계를 합치지 않는다. |
| 거리에서 시민끼리 끝낸 대화와 동행 | 로컬 인구의 두 시민 ID | 한 기기에 최대 128쌍, 7일 동안 활동별 최대 3일을 기억한다. 네트워크 방문 중의 기억은 세션에만 둔다. |
| 동의한 생활 관측과 마지막 공개 요약 | 해당 기기의 IndexedDB | 마지막 리비전에서 관측을 보관한다. 공용 시계는 전진시키지 않는다. |
| 공용 시계, 수신 내역, 지역별 외출 경향 | NationSim의 전용 SQLite 파일 | 서버 프로세스가 멈추면 동결된다. 다른 플레이어가 없어도 켜져 있는 서버는 계속 계산한다. |
| 가상 시민의 관계와 거시 세계 | 같은 월드 전용 MindService와 MacroService | 각 서비스의 체크포인트로 복원한다. 공용 시간을 백본에서 받는다. |

```mermaid
flowchart LR
  A["웹 / PC"] -->|개인 플레이| L["로컬 저장 / Local save"]
  A -->|동의한 관측| Q["기기 보관함 / Outbox"]
  Q -->|같은 서버와 월드| W["공용 시계와 수신 기록 / NationSim"]
  W -->|저장 확인| Q
  W -->|지역별 경향| P["다음 생활 계획 / Plans"]
  P -->|실제 정차 구간| S["만남과 기억 / Minds"]
  S -->|집계 정서| M["도시와 국가 / Macro"]
  P -->|실현된 활동 비율| M
  M -->|지역 조건| P
  W -->|공개 요약| A
  P -->|주변 이동 구간| A
```

### 한 번의 선택이 다음 날들에 닿기까지

1. 실제 유료 식사, 약속 장소의 대면, 함께 걷기 완료만 관측한다. 취소, 단순 접근, 시민끼리 자동으로 나눈 대화는 올리지 않는다. 송신하는 이벤트는 무작위 ID, 기준 리비전, 활동 종류와 가상 시도 네 값이다. 실명, 대화 내용, 시민 ID, 정밀 좌표와 금액은 포함하지 않는다.
2. 수신 확인은 SQLite 커밋 뒤에 보낸다. 같은 관측을 재전송해도 한 번만 집계한다. 서버가 15분 구간을 닫을 때 최근 7일을 요약한다. 시도별 활동 지수는 `round(100 × n / (24 + n))`이다. 한 사람이 반복해도 영향은 점차 작아진다.
3. 한국 시각 오후 6시에 **다다음 날**의 점심 외식, 저녁 외출, 낮 외출 성향을 확정한다. 일찍 귀가한 시민은 이미 다음 날 첫 출발을 정했을 수 있다. 진행 중인 길과 약속을 보전하기 위해 30시간 전에 마감한다. 직장과 학교에 갈 확률, 날씨, 이동 속도는 이 신호로 바꾸지 않는다.
4. 세 성향의 합을 유지하며 각각 최대 2%포인트만 조정한다. 외출할 수 있는 조건이 다르므로 실제 외출 횟수의 합은 달라질 수 있다. 이미 확률이 0이나 1인 선택은 고정된다. 누구를 강제로 만나게 하거나 돈을 직접 지급하지 않는다.
5. 거시 모형은 서버 시민이 실제 선택한 활동을 구간마다 한 번씩 표본으로 남겨 최근 7일 평균을 읽는다. 빠진 구간은 채우지 않는다. 한 구간을 다시 받아도 여론이나 경제가 두 번 움직이지 않는다. 주간 변화와 시민들의 집계 정서는 기존 도시와 국가 모형, 지역 일정에 연결된다.

### 만남을 기억하는 조건

- 길에서는 양쪽이 대화를 마치고 같은 방향의 열린 보도와 일정이 있을 때 보조를 맞춘다. 양쪽 모두 5m 이상 함께 걸어야 동행으로 남는다. 길이 갈라지거나 배우가 교체되면 중단한다. 짧은 재회에서는 먼저 말을 거는 사람이 바뀔 수 있다. 장소 기억에는 250m 격자의 해시를 쓴다.
- 서버에서 자세히 계산 중인 가상 시민은 최근 관측한 상점 또는 여가 정차 구간이 겹쳐야 한다. 20m 격자의 거리 상한이 100m 이하이고, 인사와 왕복을 감당할 시간이 있으며 서로를 골라야 만남으로 본다. 한 번의 방문은 한 번만 센다. 마지막 상대를 기억하면 다음 방문 때 더 짧게 인사할 수 있다. 실제 건물 내부에서 만났다는 보장은 없다.
- 기준값은 모두 **게임 모형의 가정**이다. 관측된 한국인의 인구 통계나 실측 보행 자료가 아니다.

### 단절, 복구와 경계

일반 플레이에서는 관측용 코드나 전국 인구를 추가로 내려받지 않는다. 한 번 연결한 공용 월드의 수신이 끊어지면 기존 로컬 인구나 정적 타일을 사용한다. 오프라인에서 생긴 사적인 변화는 그 저장본에 남는다. 다시 연결해도 로컬 경과 시간, 전체 저장 파일, 시민 관계망을 서버에 덮어쓰지 않는다. 서버를 처음 만나기 전에 쌓인 기록도 소급 전송하지 않는다.

정상 종료 시 마지막 완료 틱을 저장한다. 강제 종료 시 마지막 저장 틱 이후의 시계는 되돌아갈 수 있다. 살아 있는 동안 약 15초마다 또는 구간 경계에서 저장한다. 수신 확인한 관측은 별도 트랜잭션으로 남는다. 서버가 멈춘 기간은 복귀 시 더하지 않는다. 글로벌 동결은 이 모드를 켠 서버에 적용된다. 일반 멀티플레이의 실시간 시계와 기기의 개인 날짜는 독립적이다.

## English

The shared server owns a clock, a population and the consequences of aggregate activity. Each browser or desktop profile owns its personal save. A local encounter can influence the next encounter. An explicitly shared observation can influence later plans in its region. This prototype uses the web runtime shared by the browser and desktop app. Native Unreal and Godot clients have no independent uploader.

### Protocol and authority

- Keep `seoulworld-rpg` and the [existing client identity contract](CLIENTS.md#english). A server creates a random world instance in its private directory. It checks the population fingerprint, geography, seed, travel mode and clock rate on reopen. One SQLite writer owns that directory. A different roster needs a separate world.
- A server sends `communityState` on connect and at completed quarter hours. A client opts in explicitly for the exact WebSocket URL and instance. A link alone grants no permission. Each grant has an independent IndexedDB queue. Two tabs use serialized transactions. The server acknowledges a committed batch by event ID. Only a matching acknowledgement drains it. The last public snapshot stays fixed while the local branch plays.
- One batch contains at most 8 events. An event has exactly `id` (32 random hexadecimal characters), `base` (last observed slot), `area` (one of 17 Korean province codes) and `kind` (`meal`, `meet` or `walk`). Use synthetic virtual places only. The server assigns the next open slot. It never replays a player's clock or imports money, private dialogue, contacts, inventory or actor records.
- Bound the queue at 128 and server admission at 512 per slot. Full server slots defer excess entries. Expired or conflicting entries and local overflow remain local, counted by `privateCount`. Reject future bases. Reject new observations more than 28 served days behind. Expire the receipt ledger only after that retry horizon. A normal observation retries with its original base and ID. A restored world behind a client cannot absorb that newer branch.
- A grant can be withdrawn. The next pairing does not resend discarded entries. Already accepted aggregates are not reversed. IP addresses, existing tile subscriptions and timing may still correlate on the same server. Small counts are distinguishable. These are low trust, capped simulation signals. They confer no ownership or rewards. Do not expose the research server or management APIs to the public Internet.

### Feedback without double counting

The server closes a rolling seven-day window every 900 served seconds. For a discretionary propensity `p` let `w = p(1 - p)`. Each score `s` is its regional saturation index divided by 100. Use `p' = p + 0.08 w (s - mean)`, where `mean` is the weighted mean of the three scores using `w`. A zero denominator leaves the row alone. This preserves the row sum, fixed choices and all commute rules. It bounds a change at two percentage points. The 18:00 KST cutoff applies to the day after tomorrow, since early arrivals can already reserve tomorrow's departure. A restart reconstructs the sealed tables from receipts.

The server can estimate encounters among individually observed public stops. It requires fresh overlapping visits, conservative travel time and reciprocal choice. Only the last partner, encounter time and stop expiry are added to that citizen's checkpoint. Active visits must be observed again. Local street encounters use separate, bounded memory. Neither mechanism turns simulated meetings into fresh client submissions.

The macro service consumes realized population activity and sentiment. It receives no second demand shock from the input scores. It uses the mean of observed quarter-hour samples over the last seven served days, avoiding a weekly update based on a single midnight sample. The same instance and slot cannot advance opinions twice, even after a checkpoint reload. Calendar progress uses elapsed server uptime. No wall time is caught up during downtime.

<a id="run"></a>
## Run

Use Node 22, Python with NumPy, a private state directory and the existing Linux or WSL launcher. These commands keep the three services on loopback. Serve the game from the exact origin below. Substitute the actual game origin and local port together.

```bash
npm run dev -- --host 127.0.0.1 --port 5173 --strictPort
```

In another terminal, start one private world.

```bash
NSIM_STATE_DIR=.cache/nationsim-shared NSIM_PROFILE=rtx5080-dev \
bash scripts/run-rtx5080-server.sh --shared-world --shared-origin http://127.0.0.1:5173 \
  --backend numpy --device cpu --agents 24000 --no-paths --travel line --calib none --detail none
```

Open the local game with `?nationsim=ws://127.0.0.1:8765/ws`. Verify the world instance with the operator's `GET /api/world` → `community.instance`. On a trusted local development page only, inspect the feed and join with the verified value.

```js
const feed = window.__game.nationsim
feed.community()
await feed.joinCommunity('ws://127.0.0.1:8765/ws', '<verified instance>')
feed.community()
```

`await feed.leaveCommunity()` revokes sharing on this profile. `feed.setServer('', { persist: true })` also disconnects the live feed. Neither step removes a personal save. For a remote service use authenticated WSS behind a trusted gateway. Keep secrets out of URLs, page storage, logs and repository files.

Stop the launcher cleanly and keep the directory together. Use the same settings to resume. The default hour takes 3600 served seconds. `--shared-hour-s 2` is for a separate accelerated test world. The three services persist independently. Stop all three before backup and restore them together. An untimely crash can leave different checkpoint ages. The receipt ledger is transactional, not a distributed save of every subsystem. Without a running server, launch normal single player. It never needs this stack.

## Verify

```bash
node tests/shared-world.mjs
node tests/mind-shared-plans.mjs
node tests/shared-history.mjs
node tests/street-meetings.mjs
```

The first command uses Playwright Chromium, two profiles, two tabs, a dropped acknowledgement, a replacement world on the same port, restart and consent withdrawal. It also runs deterministic Python tests. `test_visit_mix.py` compares 6,000 synthetic citizens with the same seed and 24 walk observations in one region. It checks recovery, reservation times, the unaffected region and actual activity. The other commands exercise consent between simulated citizens, repeat visits, body replacement and interruption. They establish behavior in these fixtures, not the frequency of encounters in Korea or performance on a physical phone.
