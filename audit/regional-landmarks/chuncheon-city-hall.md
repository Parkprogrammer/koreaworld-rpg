# 춘천시청 / Chuncheon City Hall

## 위치와 자료 / Site and references

춘천시청 본관과 시의회는 광장을 사이에 두고 출입구가 갈린다. 잔디를 따라 정자 옆으로 가면 본관 유리 현관이 보인다.

Chuncheon City Hall and the city council have separate entrances off the public square. The walk past the lawn and pavilion leads to the glazed lobby.

- [춘천시 봄내소식지, 춘천시청사 변천사 / Chuncheon municipal newsletter, history of City Hall](https://bomnae.chuncheon.go.kr/contentView?contentNo=425)
- [춘천디지털기록관, 춘천시청 / Chuncheon Digital Archives, City Hall](https://cc-archives.or.kr/kr/types/view.php?idx=22591)
- OpenStreetMap contributors, [ODbL](https://www.openstreetmap.org/copyright). [Way 942812013](https://www.openstreetmap.org/way/942812013), [Way 481318167](https://www.openstreetmap.org/way/481318167), [Way 942812008](https://www.openstreetmap.org/way/942812008).

모형의 최고점은 기준점 위 39.169m로 잡았다. 층별 높이와 지붕 단면, 창호, 마감, 조명, 조경과 보행로 경사는 외관 자료와 게임 지형을 바탕으로 추정했다.

The high point of the model sits 39.169 m above its local origin. Storey heights, roof profiles, windows, finishes, lighting, planting and path gradients are estimates based on exterior views and the terrain in the game.

## 외관과 진입로 / Exterior and approach

본관 가운데는 위에서 내려다보이는 중정을 남겼다. 사무동이 테라스를 가로지르는 곳에는 가는 기둥을 세우고, 낮은 의회동의 돌출부 둘레에는 청동색 테를 둘렀다. 잔디는 바닥분수 쪽으로 네 단에 걸쳐 낮아진다.

An open court cuts into the roof of the main block. Slender piers carry the offices across a terrace. A bronze frame follows the projecting floors of the lower council wing. Four terraces of lawn step down to the dry fountain.

처음에는 정자 안에서 올려다볼 때만 등불 두 개가 보였다. 등불 아래 보도에 빛이 닿는 위치를 따로 잡아 기둥 양쪽에 밝은 자리가 생기도록 했다. 자전거 보관대 앞은 잔디 가장자리를 물려 길을 확보했다.

At first the two lanterns were visible only when looking up inside the pavilion. Each now lights a separate patch of paving beside the central post. The lawn stops short of the bicycle stands to leave a way past them.

옛 건물과 겹쳐 끊겼던 서쪽 보도가 청사 교체 후 이어지면서 보도와 흙바닥 사이에 턱이 생겼다. 보도 가장자리에서 잔디까지 세 구간으로 경사를 나눴다. 청사와 차도 높이는 그대로 두었다.

The west pavement now continues past the old building footprint. Three short slopes lead from its inner edge to the grass. The hall and carriageway stay at their original heights.

## 재생성 / Reproduction

GLB 1,346,940 bytes, 19,925 triangles, 2 draws.

```sh
node scripts/gen-chuncheon-city-hall.mjs
node tests/chuncheon-city-hall.mjs
node tests/museum-entrance-cameras.mjs
```
