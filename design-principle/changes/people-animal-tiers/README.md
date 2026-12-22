# People and animals in three versions

[English](#english), [한국어](#한국어)

Follows the [moving asset principles](../../dynamic-assets/README.md): detailed, normal and far.

## English

| Model | Far | Normal | Detailed | Before | Switch |
| --- | ---: | ---: | ---: | --- | --- |
| Person | about 1,550 to 1,640 | 4,480 to 5,960 | 7,970 to 9,770 | detailed and far only | 8 m, then 20 m |
| Street cat | 578 | 3,142 | 6,401 | 8 boxes (96) | 5 m, 16 m |
| Pigeon | 468 | 1,828 | 3,162 | 4 boxes (48) | 5 m, 16 m |
| Grey heron | 1,224 | 1,540 | 3,400 | normal only | 7 m, 28 m |
| Cranes (two kinds) | 1,122 to 1,208 | 1,574 | 3,674 | normal only | 7 m, 28 m |
| Water deer | 1,410 | 3,464 | 6,064 | normal only | 7 m, 28 m |
| Long-tailed goral | 1,408 | 3,376 | 5,976 | normal only | 7 m, 28 m |

- **People.** The far version is the existing street crowd model. It sits slightly over the 1,500 guide because the eyes are added on top. The new normal version keeps every vertex of the detailed parts and only thins the triangle lists (`scripts/bake-avatar-lite.mjs`), so clothes, sleeves, faces and motion work the same way. The detailed version gains shoelaces, soles and, for about four in ten people with bare wrists, a watch. On low quality everyone uses the normal version, also up close.
- Shoes and handbags kept one color up close and another in the crowd. Both now match the crowd model.
- **Cat and pigeon.** Rebuilt from boxes. Whiskers, toes, ear hair, chest fur and layered feathers appear only in the detailed version. Pigeons come in several plumage colors and spread real wings when they take off.
- **DMZ animals.** The body is unchanged. Up close, fur or feathers are planted on it and follow every pose. Far away, pieces smaller than a pixel are dropped.
- Still different between near and far: jacket patterns (plaid, stripes) and the girl's dark leggings, which appear only on one of the two.
- Sizes, coat patterns, the plumage mix and the share of people with a watch are estimates.
- `lite.bin` adds about 295 KB (gzip) when avatars load. Low spec devices still download the same part files, so this saves drawing work, not data.

Before: `feat/people-uniforms` 4339c9b3. After: this branch. Same camera, light and frame for each pair, drawn in a standalone viewer. Orange marks changed pixels. In the sheets below, D or L2 is detailed, N or L1 normal, F or L0 far.

## 한국어

- **사람.** 멀리 버전은 지금 쓰는 거리 군중 모델입니다. 눈을 따로 붙여 기준 1,500개를 조금 넘습니다. 새로 만든 일반 버전은 디테일 버전의 정점을 그대로 두고 삼각형 목록만 줄여(`scripts/bake-avatar-lite.mjs`) 옷, 소매, 얼굴, 움직임이 똑같이 동작합니다. 디테일 버전에는 신발 끈과 밑창이 생겼고, 손목이 드러난 사람 열에 넷쯤은 손목시계를 찹니다. 저화질에서는 가까이서도 모두 일반 버전을 씁니다.
- 가까이서와 멀리서 서로 달랐던 신발과 손가방 색을 군중 모델에 맞췄습니다.
- **고양이와 비둘기.** 상자로 만든 모양을 새로 빚었습니다. 수염, 발가락, 귀털, 가슴 털, 겹친 깃은 디테일 버전에만 있습니다. 비둘기는 털빛이 여러 가지이고 날아오를 때 날개를 폅니다.
- **DMZ 동물.** 몸은 그대로입니다. 가까이서는 털이나 깃을 심어 자세를 따라 움직이고, 멀리서는 한 픽셀이 안 되는 조각을 뺍니다.
- 아직 가까이와 멀리가 다른 점: 체크와 줄무늬는 가까이서만 보이고, 여자아이의 어두운 레깅스는 멀리서만 보입니다.
- 크기, 털 무늬, 털빛 비율, 시계를 찬 사람의 비율은 추정입니다.
- 아바타를 받을 때 `lite.bin`(gzip 약 295 KB)이 더해집니다. 저사양에서도 부품 파일은 똑같이 받으므로 전송량이 아니라 그리는 일이 줄어듭니다.

전: `feat/people-uniforms` 4339c9b3. 후: 이 브랜치. 짝마다 카메라, 빛, 틀이 같고 게임 밖 보기 도구로 그렸습니다. 주황색은 달라진 화소입니다. 아래 그림에서 D와 L2는 디테일, N과 L1은 일반, F와 L0은 멀리 버전입니다.

![People](tiers-people.png)
![Cats](tiers-cats.png)
![DMZ animals](tiers-dmz.png)

| Model | Before | After | Diff |
| --- | --- | --- | --- |
| cat-cheese | ![](cat-cheese-before.png) | ![](cat-cheese-after.png) | ![](cat-cheese-diff.png) |
| cat-mackerel | ![](cat-mackerel-before.png) | ![](cat-mackerel-after.png) | ![](cat-mackerel-diff.png) |
| cat-calico | ![](cat-calico-before.png) | ![](cat-calico-after.png) | ![](cat-calico-diff.png) |
| pigeon | ![](pigeon-before.png) | ![](pigeon-after.png) | ![](pigeon-diff.png) |
| shoes-office | ![](shoes-office-before.png) | ![](shoes-office-after.png) | ![](shoes-office-diff.png) |
| shoes-youth | ![](shoes-youth-before.png) | ![](shoes-youth-after.png) | ![](shoes-youth-diff.png) |
| water-deer | ![](water-deer-before.png) | ![](water-deer-after.png) | ![](water-deer-diff.png) |
| goral | ![](goral-before.png) | ![](goral-after.png) | ![](goral-diff.png) |
| crane | ![](crane-before.png) | ![](crane-after.png) | ![](crane-diff.png) |
