# GameZone

A library of browser games, built for iPhone first and at home on Mac and Windows. Open the main page, pick a game, play.

## Wingbeat

Be a bird over the real cities of the world. Built with three.js; the sky, sound, music and birds are all generated in code.

- `src/wingbeat/game/` rules, events, gifts, birds and missions (no rendering)
- `src/wingbeat/world/` streams real map tiles into 3D, with collision
- `public/wingbeat/cities/` 12 cities baked by `tools/bake.py` from Overture Maps and AWS Terrain Tiles
- Any other place on Earth streams live from OpenFreeMap; live weather comes from Open-Meteo

## Develop

    npm install
    npm run dev                 # http://localhost:5173
    npm test                    # rules, physics, saving
    npm run build && npm run preview -- --port 4173
    BASE=http://localhost:4173 node tests/e2e.mjs     # needs Playwright + Chromium
    node tests/balance.mjs 3 clumsy                   # bots play full flights
    node tests/soak.mjs                               # memory over many cities

To add a city, add it to `tools/cities.json` and run `python tools/bake.py <id>`.

Map data © OpenStreetMap contributors (ODbL), Overture Maps Foundation. Terrain: Mapzen terrain tiles.
