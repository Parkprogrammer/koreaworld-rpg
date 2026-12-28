# Streets round Itaewon Station

The buildings and shops of Itaewon-ro, the food street behind the big hotel, Bogwang-ro and the way up to the mosque, made recognisable from the street. No interiors: walls and shop fronts only, drawn in the one mesh of `storefronts.js`.

| Area | Files | World metres (x east, z south) |
|---|---|---|
| `north` | `data/itaewon/north.json`, `data/itaewon/fronts/itaewon-north.json` | north of Itaewon-ro |
| `west` | `west.json`, `itaewon-west.json` | south of it, west of Bogwang-ro |
| `east` | `east.json`, `itaewon-east.json` | south of it, east of Bogwang-ro |

The box is x 1040 to 1780, z 3410 to 3850. `areaOf(x, z)` in `areas.mjs` is the exact border. The mosque and the gates of the food street are models of earlier work.

## What follows a source and what is an estimate

- A shop front whose `note` says `estimate` is drafted from the trade in the shop's name.
- Road views are looked at, never stored. No logos, no brand names, no copied chain interiors.

## Work

```sh
node scripts/snu-station/build.mjs --list 1040 1780 3410 3850 5                    # buildings: id, centre, height, shops
node scripts/itaewon/build.mjs                                                     # walls -> building-colors.json
npx vite --port 5199 --host 127.0.0.1 &
DISTRICT=itaewon node scripts/snu-station/walls.mjs walls.json                     # all shop walls with their signs. Do not commit it
node scripts/snu-station/fronts.mjs --draft itaewon-AREA walls.json                # drafts for new walls, old ones are kept
node scripts/snu-station/fronts.mjs                                                # fronts -> public/data/storefronts/
node scripts/recolor-hlod.mjs --area itaewon                                       # far city, once after wall colours changed
```

After a merge take the `building-colors.json` of `main` and run `build.mjs` again. Fields of a wall entry: `scripts/snu-station/README.md`. Fields of a front: `scripts/snu-station/FRONTS.md`.
