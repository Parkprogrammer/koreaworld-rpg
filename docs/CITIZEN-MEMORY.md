# 시민의 기억과 소문 / Citizen memory and rumours

시민에게 소문을 건넨 뒤 다른 사람과 이야기할 시간을 주세요. 두 사람에게 각각 "누구한테 들었어?"라고 물어보세요. 말을 꺼낸 사람과 전해 들은 사람, 처음 듣는 사람의 답이 다릅니다. 같은 시민에게 1분 이상 지나 다시 인사하면 지난 대화 장소를 언급합니다.

Give a citizen a topic, let them meet someone and ask each "Who told you?" The originator, a listener and a stranger answer differently. Greet the same citizen after at least a minute to hear where you last spoke.

## 저장과 한도 / Storage and limits

- 현재 플레이하는 인물마다 브라우저에 최근 192명의 기록을 저장합니다. 대화와 소문 수신 모두 기록을 갱신합니다. 기존 채팅 기록은 별도로 관리합니다.
- 시민마다 최근 소문 3개를 유지합니다. 최초 등록 후 실제 시간 24시간, 최대 세 번까지 전달합니다. 전달 경로에 있는 시민에게 되돌려 보내지 않습니다.
- 주변 시민의 기존 대화 기회를 사용합니다. 소문이 있을 때만 기존 만남 검사에 표본 시민을 최대 4명 더 넣습니다. 멀리 있는 40만 명의 관계를 매 프레임 검색하지 않습니다.

Each playable identity keeps 192 recently updated citizens in browser storage. Private chat history stays separate. A citizen holds three stories for up to 24 real hours from the original seed. Each path stops after three transfers and cannot revisit a previous speaker. Existing local encounters drive diffusion. While a topic is active the encounter pass considers up to four additional census pedestrians.

## 서버 이전 / Server migration

public/npc/citizen-memory.js 에서 플레이어별로 상태를 만듭니다. 서버로 옮길 때는 서버가 만남과 신원을 검증하고 사건 순서와 시각을 정해야 합니다. 현재는 브라우저에서 실행하며 플레이어 사이에 전파되지 않습니다.

Create one citizenMemory instance per identity. Apply events in order with epoch milliseconds in at and stable citizen UUIDs in id and to. Persist snapshot() and restore with citizenMemory(snapshot). A future server must validate identity, meetings and public text, assign timestamps and order events before replication. The current browser implementation does not sync across players.

| Event | Fields | Effect |
| --- | --- | --- |
| talk | id, at, place | Record a meeting without chat text |
| seed | id, at, text | Introduce a public story |
| share | id, to, at, name, text (optional) | Relay a known story with the immediate source |

검사 / Test with `node tests/citizen-memory.mjs`.
