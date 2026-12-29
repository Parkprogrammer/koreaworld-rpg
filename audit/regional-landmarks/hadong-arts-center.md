# 하동문화예술복지회관 / Hadong Culture, Arts and Welfare Center

## 위치와 자료 / Site and references

섬진강 쪽에서 보이는 긴 현관과 분홍색 띠, 계단 옆 유리탑을 기준으로 정면을 잡았다. 옆면에서는 공연장 뒤 높은 벽과 낮은 복지동 사이의 깊이 차가 드러난다.

The long portico, pink bands and glazed tower beside the stairs orient the building towards the Seomjin River. A side view reveals the depth between the tall stage wall and the lower welfare wing.

- [디지털하동문화대전, 하동문화예술복지회관 / Digital Encyclopedia of Hadong Culture](https://www.grandculture.net/hadong/dir/GC03400668)
- OpenStreetMap contributors, [ODbL](https://www.openstreetmap.org/copyright). [Way 1218158244](https://www.openstreetmap.org/way/1218158244).

모형 기준점에서 가장 높은 부분까지 22.916m로 잡았다. 지붕 형태와 세부 높이, 창호, 마감재와 조명, 조경 및 보행로 경사는 추정값이다.

The model rises 22.916 m above its local origin. Roof profiles, intermediate heights, windows, finishes, lighting, planting and walkway grades are estimates.

## 외관과 길 / Exterior and approach

위층 창을 따라 굽은 벽에 공연장 이름을 한 글자씩 얹었다. 앞뜰 표지석의 한자 표기는 한글로 옮겼다. 아래쪽 회랑과 위층 테라스가 같은 자리에 포개져 있어 계단참에서 방향을 바꿔 올라가거나 지붕 밑으로 곧장 걸어갈 수 있다.

Each letter follows the curve above the upper windows. The inscription on the stone uses Hangul in place of the Hanja in the photograph. Where the terrace covers the lower arcade, the player can walk straight underneath or turn at the landing to climb to the upper level.

차양 바로 밑에서 비스듬히 돌아서면 카메라가 천장에 4cm 이내로 붙었다. 차양의 앞선을 따라 시야 경계를 맞추고 기둥 두 개를 옮겼다. 테라스에서 계단 입구가 어둡게 보여 디딤판 조명 외에 난간 윗면과 안쪽 기둥에도 짧은 등을 넣었다. 뒤편 관리 통로의 기울기는 외벽이 꺾이는 곳에 맞춰 옆길과 이음새 없이 이어지게 했다.

Turning under the canopy brought the camera within 4 cm of the soffit. Its sight boundary now follows the leading edge, and two piers moved. The tread lights were hard to see from the terrace, so short lights now mark the rail caps and inward faces of the posts. The service path follows the offset of the back wall and meets the slope of the side path along the whole joint.

밤에는 위층 글씨가 벽에 묻히고 테라스에서 벤치를 찾기 어려웠다. 글자 앞면에만 따뜻한 빛을 넣고 벽등 네 개 아래의 빛이 각 벤치로 퍼지도록 했다. 표지석 밑의 두 등은 글씨 주위를 아래에서 비춘다. 조명 위치와 밝기는 게임에서 읽기 쉽도록 정한 값이다.

At night the upper lettering faded into the wall, and it was hard to pick out the benches. Only the front of each letter now glows. Four pools of light fall across the stone above the seats. Two lights on the plinth illuminate the carved name from below. Their positions and brightness are estimates for legibility in the game.

## 보행과 시야 / Walking and sight lines

오프라인 지형에서는 아래층 보행로 끝에 흙이 약 91cm 솟아 있었다. 옆 건물을 받치는 지점은 그대로 두고 회관 쪽 지형 격자점 네 개를 낮췄다. 상세, 빠른 로딩, 오프라인 지형에서 아래층 평지와 뒤편 관리 통로의 바닥은 지면보다 각각 최소 17cm와 9cm 높다. 경사로를 포함해 포장면이 만나는 23곳의 높이도 맞췄다.

On offline terrain, the hillside rose about 91 cm through the end of the lower walk. We lowered four terrain vertices on the hall side and kept the one under the next building intact. On all three terrain settings, the lower court clears the ground by at least 17 cm and the rear service strip by at least 9 cm. The paving meets at the same height along 23 joints, including the slopes.

기존 일반 건물 1동이 새 모형과 함께 나타나지 않도록 했다. 상세, 빠른 로딩, 오프라인 지형에서 게임의 보행 코드로 78개 경로를 각각 왕복했다. 총 147,960스텝에서 발이 뜨거나 계획한 경로에서 1mm 이상 벗어난 경우는 없었다. 도로 경계의 43스텝은 높이 차가 20cm 이상이었다. 최대 24.78cm로 건물 교체 전과 0.1mm 이내에서 같았다. 나머지 구간은 최대 19.76cm였다.

The model takes the place of 1 generic building. The walking code followed 78 routes in both directions on detailed, fast and offline terrain. Across 147,960 steps the walker stayed grounded and within 1 mm of the intended line. At the road edge, 43 steps changed height by at least 20 cm, up to 24.78 cm. Heights there matched the original road to within 0.1 mm. The largest step elsewhere was 19.76 cm.

출입구에서 카메라와 모형 표면 사이의 거리를 158회 측정했다. 지형 높이를 바꾼 뒤의 재검사를 포함해 가장 좁은 간격은 약 29.5cm였다.

We measured the gap between the camera and the model on 158 views at the entrances, including a repeat after a change of ground height. The smallest gap was about 29.5 cm.

## 재생성 / Reproduction

GLB 1,161,872 bytes, 18,919 triangles, 2 draws.

```sh
node scripts/gen-hadong-arts-center.mjs
node tests/hadong-arts-center.mjs
node tests/museum-entrance-cameras.mjs
```
