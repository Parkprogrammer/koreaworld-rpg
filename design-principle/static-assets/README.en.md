# Static asset design principles

**Static asset baseline 0.1**　[한국어](README.md)　[All design principles](../README.en.md)

Static assets are models that stay in place. They fall into the seven kinds below. So far **only props have a triangle budget**. Other budgets, and baselines for shape and color, will be added as the models are refined.

## 1. Kinds

| Kind | Examples | How it is made | Triangle budget |
| --- | --- | --- | --- |
| Ordinary buildings | Apartments, villas, shops | Generated from map outlines | None yet |
| Landmarks | Lotte Tower, 63 Building, stations, bridges | Model files | None yet |
| Heritage surveys | Geunjeongjeon, Gwanghwamun | Model files converted from measured surveys | None yet |
| Campuses and interiors | Seoul National University buildings, cafes, homes | Model files | None yet |
| Street props | Benches, hydrants, bollards | Model files | **2,000 recommended, 5,000 maximum** |
| Trees and plants | Street trees, mountain trees | Generated in code | None yet |
| Roads and facilities | Roads, subway stations, harbours, rest areas | Generated in code | None yet |

New contributed files must still meet the limits in the [asset contribution guide](../../docs/CONTRIBUTING-ASSETS.md#budgets), including kinds without a budget here.

## 2. Prop budget

**Baseline**

- **2,000 recommended.** Build new props within this. If one goes over, say in the PR what the triangles are for.
- **5,000 maximum.** Do not exceed it. The [asset validator](../../public/contribute/asset-checks.mjs) also enforces it for props listed in a contribution manifest.
- Neither number is a target to fill. A prop can be drawn thousands of times in one view, so even 1,000 triangles on a bench is a lot.

About 90% of the prop files on `main` are within the recommendation. Three variants of the eave rain chain (5,316, 6,036 and 6,080) exceed the maximum and need to be reduced.
