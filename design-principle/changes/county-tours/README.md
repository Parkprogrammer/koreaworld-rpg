# 전국 투어 카드 / Regional tour cards

- Before `9579f76f92a28ad0008dca360e56720eb19274fe` (main)
- After `58266b3079efe5d7d12a9f5b2f4fae17cab75f6d`
- PC 1280 x 720, mobile touch 390 x 844, Korean, DPR 1

퀘스트 창의 투어 카드만 분리해서 비교했습니다. 담양에서 시작하는 빈 저장 기록과 대구의 첫 정류장을 방문한 상태를 사용했습니다. 가까운 미완주 코스 세 개와 권역 및 테마를 먼저 표시하고, 진행 중에는 저장하고 멈추는 동작을 안내합니다. 비교에는 다른 카드, 배경 지도와 실제 기기 성능이 포함되지 않습니다.

Isolated Chromium comparison using the repository visual review script, each revision's journey module, quest card rendering code, templates and styles. The picker starts near Damyang with an empty save. The active view follows the first stop in Daegu. Nearby routes and region or theme controls replace the flat list. Pausing retains visits. Each directory contains matched before, after and diff images. The full world, other cards and physical device performance are outside this comparison.

비교 기준은 기여 원장 갱신을 제외하면 300f344335와 같습니다. 지방 여행 수첩 버튼을 유지했습니다.

The baseline differs from 300f344335 only in credits. The regional notebook remains available.
