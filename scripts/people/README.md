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
| `tops.py`, `tops_paint.py` | shirts, knits, vest, blazer, fleece and long coats |
| `bottoms.py`, `bottoms_paint.py` | trousers, shorts, leggings, skirts and the knit dress |
| `shoes.py`, `shoes_paint.py`, `shoe.py` | eight kinds of shoes on one last |
| `hair.py` | 35 hairstyles as narrow strips. `lod0` is the solid hair and its front part is the lighter version; `soft` lists only the ends and single hairs that are blended on top; `swap` moves a style to the other body |
| `face.py` | brows, lashes, lips, eye and age marks, and the shading of faces |
| `pack.py`, `library.py` | compact files and the build itself |

Rules that keep the parts interchangeable:

- Every piece is made on the reference body of `cast.py` in metres, in the pose the skeleton is bound in, and follows the four nearest body points when build or face changes.
- Clothes are painted light and tinted in the game. A piece says which body points it hides, so whatever lies below is left out.
- `layer` orders clothes: 1 trousers and skirts, 1.5 shirts and blouses, 2 knits, 3 blazers and cardigans, 4 coats and jackets. Shirts go under the V-neck sweater, cardigan and blazer, not under the plain sweater. No hood under a high collar.
- `hides` marks body points: 1 covered, 2 would poke through, 4 cloth below may go, 8 next to an open edge so the skin stays.
- Skirts and coats hang on four helper joints (`Skirt.FL`, `FR`, `BL`, `BR`) that `public/people/people.js` moves with the thighs.
- Faces are invented. Heights, builds and shares are estimates. No brand, chain or real person is imitated.

In the browser:

```js
const people = createPeople({ THREE, base });
people.clock.value = seconds; // once per frame
const p = await people.make({ sex, ...faceFor(id, { sex, age, weight }), hair: { style, colour }, wear: [{ name, tint }], shoes: { name, tint } });
// pose p.bones with public/avatar/motion-clips.js, then:
p.settle(); p.face.set({ smile: .6 }); p.face.look(x, y);
```
