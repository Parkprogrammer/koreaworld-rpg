# 첫차까지 / Until the first train

기준 6a078d3525022416afc76bad12da2128b6aca063  
변경 349a94829d4d67bec8afa0850c73863aa0cbebd0

퀘스트 창의 도시 도장 탭에서 지역 놀이와 날씨를 고릅니다. 되감기 탐정 다음에 첫차까지가 들어갑니다. 기존 카드는 뒤로 이동합니다. 밤을 고른 뒤 같은 창에서 차편, 정류장 수첩, 분실물 접수, 정산과 아침 편지를 볼 수 있습니다. 도시 도장 목록으로 돌아가면 선택한 분류가 유지됩니다.

The city stamp tab gains a card after Rewind Detective in Local activities and weather. Existing cards move down. New views replace the list inside the same dialog. The category selection remains available. The baseline for every new view is the existing activity list, as these views did not exist before.

## 비교 조건 / Comparison setup

- Chromium, PC 1280 × 720, touch 390 × 844 and 844 × 390, scale 1, Korean and English.
- `npm run ui:visual`, original quest manager, quest catalog, city discovery, CSS, shared controls and translations. Isolated local quest fixture with the 3D scene and unrelated district state omitted. The same fresh state is used on both sides. It is not a full WebGL performance run.
- 같은 초기 상태로 실제 퀘스트 창을 열었습니다. 3D 장면과 다른 구의 진행 정보는 비교에서 제외했습니다. 첫 번째 밤에 길 비교, 정류장, 분실물과 도움말을 확인하고 인쇄소 버스로 귀가합니다. 기록에서 되감기를 취소한 뒤 정산과 편지를 확인하고 목록으로 돌아갑니다.
- The panel grows or shrinks with card count. Long content scrolls vertically within the quest body. The layout check rejects horizontal overflow in cards and buttons. The interaction run also rejects residual Korean in English story screens.
- 주황색은 바뀐 픽셀입니다. 카드 개수에 따라 창 높이가 바뀌며 긴 화면은 기존 세로 스크롤을 사용합니다. 목록 외의 영어 화면에 한글이 남거나 카드와 버튼 안에서 가로로 넘치면 검사가 실패합니다.

Each folder pairs the original before, after and pixel diff for one view and language. Each filename begins with pc, mobile or landscape.

Rechecked against main 111ed1c4fa39e236ba66821016efb9d32e91fae1. No change in the quest dialog, CSS, translations or city entry. The intervening regional pass edits affect a separate optional view.

최신 main에서 퀘스트 창, 스타일, 번역과 도시 진입 코드가 그대로임을 확인했습니다. 지역 패스는 별도 화면입니다.
