# 여정 시설명 줄바꿈과 경유지 자료
## Facilities along local journeys

Before `890f0daffea5344403e28cee10ea897d94ad8508`

After `f2bf336c90303bc604d249de34c4d46dd669cfeb`

PC 1280 × 720, Mobile 390 × 844, Narrow 360 × 740. Chrome, ko-KR, Asia/Seoul, DPR 1.
KO와 EN은 각각 게임 내부 언어이며 원래 여정과 정류장, 저장 기록 없는 시작 조건을 맞췄습니다.
Both revisions use the same route, stop and empty journey record. KO and EN are the in-game languages.
실제 지역 수첩의 시설 보기 콜백을 직접 열고 해당 시설에 키보드 초점을 맞췄습니다. 전체 게임과 이동, 저장은 제외했습니다.
The isolated fixture opens the original journey facilities callback and focuses the matching facility when present. It omits the game world, travel and saving.
비교는 `npm run ui:visual`로 수행했습니다. 주황색은 RGB 채널 차이가 12를 넘는 픽셀입니다.
The repository comparison marks pixels in orange when any RGB channel differs by more than 12.

- [삼척 기존 목록 / Samcheok facility list (KO)](samcheok-ko/README.md)
- [삼척 기존 목록 / Samcheok facility list (EN)](samcheok-en/README.md)
- [성주 신규 경유지 / Seongju added stop (KO)](seongju-ko/README.md)
- [성주 신규 경유지 / Seongju added stop (EN)](seongju-en/README.md)
