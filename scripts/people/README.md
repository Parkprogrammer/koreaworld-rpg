# People

Builds the realistic people of KO-OP: bodies, faces, sewn clothes, shoes and hair as separate packs that fit each other. `public/people/` draws them. Nothing in the game loads them yet.

```
python3 scripts/people/library.py --makehuman <MakeHuman data folder> --freesewing <folder with node_modules/@freesewing> --out <folder> [names]
```

Names are `faces`, `shared`, `body-f`, `<piece>-<f|m>` and `hair-<style>`. Without names everything is built. `--store <folder>` keeps draped cloth between runs. Python needs numpy, scipy, numba, Pillow and matplotlib.

| File | What it does |
|---|---|
| `cast.py` | the list of bodies, face features, expressions, clothes and hair |
| `figure.py`, `mh.py`, `rig.py` | body points, joints and weights from the MakeHuman base (CC0) |
| `cut.py`, `pattern.mjs`, `measure.py` | patterns drafted to the body with FreeSewing (MIT), split into panels |
| `sew.py`, `wear.py` | panels sewn and dropped onto the body, then tied to the skeleton |
| `fabric.py`, `weave.py` | cloth, seams, stitches and buttons painted on the flat pattern |
| `shoe.py`, `hair.py`, `face.py` | shoes, hair, and the shading of faces |
| `pack.py`, `library.py` | compact files and the build itself |

Rules that keep the parts interchangeable:

- Every piece is made on the reference body of `cast.py` in metres, in the pose the skeleton is bound in, and follows the four nearest body points when build or face changes.
- Clothes are painted light and tinted in the game. A piece says which body points it hides, so whatever lies below is left out.
- `layer` orders clothes: 1 trousers and skirts, 2 tops, 3 blazers and cardigans, 4 coats and jackets.
- Faces are invented. Heights, builds and shares are estimates. No brand, chain or real person is imitated.
