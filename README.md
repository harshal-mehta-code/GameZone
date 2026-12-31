# GameZone

A library of browser games, built for iPhone first and at home on Mac and Windows. Open the main page, pick a game, play.

## Wingbeat

Be a bird over the real cities of the world. Built with three.js; sound, music and birds are generated in code, and the skies and surfaces are real photographs.

- `src/wingbeat/game/` rules, events, gifts, birds and missions (no rendering)
- `src/wingbeat/world/` streams real map tiles into 3D, with collision
- `src/wingbeat/stage.js`, `world/gfx.js`, `world/shaders.js` the picture: photo skies, sun shadows, reflections, bloom and tone mapping
- `public/wingbeat/gfx/` skies and materials packed by `tools/textures.py`
- `public/wingbeat/cities/` 12 cities baked by `tools/bake.py` from Overture Maps and AWS Terrain Tiles
- Any other place on Earth streams live from OpenFreeMap; live weather comes from Open-Meteo

## Shadowcraft

Turn a floating tangle of junk until its shadow becomes a picture, then watch the picture come alive. The shadow is really cast by the pieces; every level is generated from an outline.

- `src/shadowcraft/tangle.js` breaks an outline into pieces that only line up from one side (or two)
- `src/shadowcraft/game.js` puzzle rules, scoring, the endless candle run and the daily set (no rendering)
- `src/shadowcraft/stage.js`, `wall.js` candle, table, plaster wall and the paper theatre that opens in it
- `src/shadowcraft/data.js` the 128 pictures, their riddles and the story
- `public/shadowcraft/shapes.json` outlines traced by `tools/shapes.mjs`; `gfx/` packed by `tools/shadow_textures.py`

Checks: `node tests/shadowcraft/solve.mjs [style]` proves every picture is solvable, `node tests/shadowcraft/e2e.mjs [case]` plays the real game, `node tests/shadowcraft/tour.mjs <folder> [phone|land|desk]` takes pictures of every screen. After changing outlines run `node tests/shadowcraft/pick.mjs`.

Shadow pictures: game-icons.net by Lorc, Delapouite, Caro Asercion, Skoll and contributors (CC BY 3.0, traced and reshaped) and Microsoft Fluent Emoji (MIT). Materials: Poly Haven (CC0). Typeface: Fraunces (OFL).

## Marmalade

Be an orange cat loose in a seaside town that never ends. Climb the roofs, push things off ledges, collect kittens, outfox dogs, nap in the sun.

- `src/marmalade/town/` builds endless streets block by block in a worker, always the same for the same place
- `src/marmalade/game/` the cat's body and leaps, creatures, whims, dreams and goals (no rendering)
- `src/marmalade/cat/` poses, walking and running gaits, fur, eyes and coats
- `tools/critters.mjs` sculpts the cat, kitten and dog; `tools/props.mjs`, `props_tex.py` and `town_textures.py` pack the scanned objects and surfaces

Checks: `node tests/unit/marmalade.test.mjs` for the rules, `node tests/marmalade/e2e.mjs [case ...]` plays the real game, `node tests/marmalade/art.mjs <folder> <WxH> <scale> "seed,spot,angle,hour"` shoots cover art.

Objects, surfaces and skies: Poly Haven (CC0). Typeface: Grandstander (OFL).

## Foldaway

Fold a paper world until its edges meet, and walk a ladybird home. Colour spreads across every page she can reach.

- `src/foldaway/fold.js` the rules: hinged panels, which edges touch, how she walks round corners and onto the far side, and the solver (no rendering)
- `src/foldaway/levels.js` the story, the endless book and the daily pages; `pages.json` holds the puzzles
- `src/foldaway/view.js`, `art.js` the picture: every page, tree and fence is made in code
- `tools/foldaway_levels.sh [seconds per group]` invents new puzzles, solves each one and keeps the best

Checks: `node --test tests/unit/foldaway.test.mjs` proves every page solvable in the folds it says, `node tests/foldaway/e2e.mjs [case ...]` plays the real game with touches, `node tests/foldaway/shot.mjs <folder> <phone|land|desk> <screen ...>` takes pictures, `node tests/foldaway/art.mjs` shoots cover art.

Typeface: Bricolage Grotesque (OFL).

## Develop

    npm install
    npm run dev                 # http://localhost:5173
    npm test                    # rules, physics, saving
    npm run build && npm run preview -- --port 4173
    BASE=http://localhost:4173 node tests/e2e.mjs     # needs Playwright + Chromium
    node tests/balance.mjs 3 clumsy                   # bots play full flights
    node tests/shade.mjs                              # cost of live shadow updates
    tests/dev/look.sh /tmp/look                       # contact sheet of views (dev server on 5173)
    node tests/soak.mjs                               # memory over many cities

To add a city, add it to `tools/cities.json` and run `python tools/bake.py <id>`.

Map data © OpenStreetMap contributors (ODbL), Overture Maps Foundation. Terrain: Mapzen terrain tiles. Skies and materials: Poly Haven (CC0).
