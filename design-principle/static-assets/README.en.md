# Static asset design principles

**Static asset baseline 0.1**　[한국어](README.md)　[All design principles](../README.en.md)

Static assets are models that stay in place: landmarks, campuses and street props. **Only the budgets** are set so far. Baselines for shape and color will be added as the models are refined.

## 1. Budgets

**Baseline**　These are upper limits for one model. They match the table in the [asset contribution guide](../../docs/CONTRIBUTING-ASSETS.md#budgets), and the [validator](../../public/contribute/asset-checks.mjs) enforces them for files listed in a contribution manifest. To change a number, update both documents and the validator together.

| Kind | Examples | Triangles | File | Draw calls | Embedded images | Texture | Max extent |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Prop | Benches, hydrants, bollards | up to 5,000 | 256 KB | 3 | 2 | 512 px | 30 m |
| Landmark | Lotte Tower, stations, bridges | up to 60,000 | 1,536 KB | 8 | 4 | 1,024 px | 600 m |
| Zone | Campuses, shop and home interiors | up to 120,000 | 1,536 KB | 24 | 6 | 1,024 px | 2,500 m |

- The budget is not a target to fill. A prop can be drawn thousands of times in one view, so even 1,000 triangles on a bench is a lot.
- Keep the first screen under 8 MB on desktop and 6 MB on mobile, and the scene under 220 draw calls on desktop and 120 on mobile.
- Use the shared textures the game already loads first. The [asset contribution guide](../../docs/CONTRIBUTING-ASSETS.md#budgets) lists them.

## 2. Are current models within budget?

These triangle counts come from the GLB files on `main`, including files that are not placed in the game.

| Kind | Files | Median | Models over budget |
| --- | ---: | ---: | --- |
| Prop | about 700 | about 760 | Three variants of the eave rain chain (5,316, 6,036, 6,080) |
| Landmark | 1,146 | about 5,000 | Two Bukchon hanok groups (141,810, 73,120), Gyeongbokgung (97,846) |
| Zone | 15 | about 9,800 | Seoul National University buildings (137,211) |

## 3. Not budgeted yet

- **Heritage surveys.** The 76 models converted from measured surveys have a median of about 150,000 triangles. The largest, Geunjeongjeon, has 3,775,433. The landmark budget does not apply to them, and they need their own.
- **Ordinary buildings.** The game builds them from map outlines. Triangles per building have not been measured.
- **Trees, roads and facilities such as stations.** They are made in code and have not been measured.
- **Far versions.** Distant landmark silhouettes are made from a few boxes, but have no triangle limit.
