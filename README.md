# GameZone

A library of browser games, built for iPhone first and at home on Mac and Windows. Open the main page, pick a game, play.


The home page lists every game in `index.html`, newest first. Each card's `data-t` says which kinds it belongs to (`silly`, `quick`, `puzzle`, `calm`), and `src/home/home.js` does the filtering, the recent games and the progress lines. `node tests/home.mjs` checks it.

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

## Moonpull

You are the moon. Your gravity drags a real, flowing sea around a tiny planet: tow boats, carry them over islands, put out fires, drain sandbars, strand sea monsters and slow time with an eclipse.

- `src/moonpull/sea.js` shallow water flowing over 40,962 points (`ball.js`), pulled by the moon and never losing a drop
- `src/moonpull/planet.js` shapes a planet from a short recipe; `levels.js` holds the 24 planets of the voyage, the endless nights and the daily planet
- `src/moonpull/game.js` the rules (no rendering); `stage.js`, `shaders.js`, `toys.js`, `looks.js` the picture; `audio.js` all sound, made in code

Checks: `node tests/moonpull/balance.mjs` has a bot play every planet (`night` for endless nights), `node tests/moonpull/e2e.mjs [case]` plays the real game, `node tests/moonpull/art.mjs <folder> <seconds> [turn]` shoots cover art.

Typeface: Bricolage Grotesque (OFL).

## Sunchaser

Race a solar skiff across a small planet and never let the night catch you. Speed holds up the sun: go fast and it climbs, slow down and it sets. Shade starves you, and rivals' sails cast it.

- `src/sunchaser/world.js` hills, tall things and how much sun reaches any point (no rendering)
- `src/sunchaser/skiff.js`, `run.js` driving, the bot pilot, the night, gates, races and scoring (no rendering)
- `src/sunchaser/look.js`, `build.js`, `view.js` sky, light, one shadow map, shapes made in code
- `src/sunchaser/audio.js` music that opens in the light and goes muffled in shade

Checks: `node tests/sunchaser/bots.mjs` plays the rules at four skill levels (negative is a pilot with slow hands), `node tests/sunchaser/e2e.mjs [case ...]` plays the real game, and its `shade` case proves the shadows you see match the shadows the rules use. `shots.mjs` and `art.mjs` take pictures, `live.mjs` plays the live site.

Typeface: Unbounded (OFL).

## Wallflower

You are a moth cut from wallpaper. Eat pollen while the cat naps, and when it looks, line up with the pattern until you vanish, even from yourself.

- `src/wallflower/game.js` rules, cats, gifts and rooms (no rendering); being hidden is measured by comparing the moth with the paper under it
- `src/wallflower/papers.js` 16 wallpapers drawn in code, `art.js` the wall, moth and cat, `shape.js` the moth's outline

Checks: `node --test tests/unit/wallflower.test.mjs`, `node tests/wallflower/play.mjs <folder> [phone|land|desk]` plays it and takes pictures, `node tests/wallflower/balance.mjs` shows how far players of different skill get, `node tests/wallflower/art.mjs public/art` shoots the covers. Typeface: Elsie Swash Caps (OFL).

## Red Queen

Carrom with a second touch: flick the striker, then tap while it rolls to set off its power. Endless runs with charms and queens, 40 one-flick trick shots, a nightly table, and real carrom against the computer or a friend.

- `src/redqueen/game/table.js` the board physics; `run.js`, `boards.js`, `charms.js` the runs; `classic.js` real carrom; `bot.js` the computer player (no rendering in any of them)
- `src/redqueen/stage.js`, `paint.js`, `fx.js` the lacquered board, its painted inlay and the sparks
- `tools/tricks.mjs <seconds>` searches for trick shot boards that can be solved in one flick

Checks: `node --test tests/unit/redqueen.test.mjs` for the rules, `node tests/redqueen/e2e.mjs [case ...]` plays the real game, `node tests/redqueen/tour.mjs <folder> [phone|land|desk]` takes pictures of every screen, `node tests/redqueen/art.mjs <folder>` shoots cover art.

Wood: Poly Haven (CC0). Typeface: Rozha One (OFL).

## Drapes

You are the curtains of a theatre where everything goes wrong. A thumb drags each one. The audience claps more the wider you are, but they mustn't see the mishaps: Len and his ladder, a man in his pants, a goose, half a horse. A mishap seen for too long costs one of three stars, and so does hiding the star of the show until the crowd is bored. Shadows on the velvet and feet under the hem show who is behind you. Every other act from the fourth is a duet. There are nine mishaps and six stars.

- `src/drapes/game.js` the curtains, the actors and a bot; `players.js` everybody on stage, `scenes.js` the painted scenery, `art.js` the theatre, the velvet and the audience, `audio.js` every sound

Checks: `node --test tests/unit/drapes.test.mjs`, `node tests/drapes/play.mjs <folder> [phone|small|land|desk]` takes pictures, `node tests/drapes/live.mjs` plays with two fingers in real time, `node tests/drapes/art.mjs public/art` shoots the covers. Typeface: Limelight (OFL).

## Gurgle

You are the plughole in somebody's bath. Drawing circles clockwise, anywhere and at any size, makes a whirlpool that swallows what floats past; anticlockwise spits. Rubber ducks and sponges get stuck and have to be spat back at the bather, a goldfish called Nigel is not food, and the bather keeps lowering the plug, which only spitting pushes away. Swirling uses up the water. Being plugged or running dry costs one of three lives. There are 11 things to swallow and six bathers.

- `src/gurgle/game.js` the water, the things in it and a bot; `things.js` the toys and the bathers, `art.js` the bath and the whirlpool, `audio.js` every sound

Checks: `node --test tests/unit/gurgle.test.mjs`, `node tests/gurgle/play.mjs <folder> [phone|small|land|desk]` takes pictures, `node tests/gurgle/live.mjs` plays by touch in real time, `node tests/gurgle/art.mjs public/art` shoots the covers. Typeface: Lilita One (OFL).

## Fit to Burst

A walrus at a banquet swallows every dish whole. The lumps slide down under a striped waistcoat that bends around them, and any lump that sits on a button strains it until it pops. One or two fingers knead lumps smaller and push them aside. Fizz rises and comes out as a burp that loosens every button, melons hardly shrink, eels slip away and chilli works twice as fast. Three popped buttons end the meal, and one is sewn back on every third course. There are 14 dishes and six guests.

- `src/fittoburst/game.js` the lumps, the buttons and a bot; `guests.js` the heads and the dishes, `art.js` the dining room and the waistcoat, `audio.js` every sound

Checks: `node --test tests/unit/fittoburst.test.mjs`, `node tests/fittoburst/play.mjs <folder> [phone|small|land|desk]` takes pictures, `node tests/fittoburst/live.mjs` plays by touch in real time, `node tests/fittoburst/art.mjs public/art` shoots the covers. Typeface: Gravitas One (OFL).

## Shakedown

You are a wet dog in a paddling pool at a party. Rubbing the screen shakes you: water flies the way the finger goes, and a faster rub throws it further. Resting soaks up more from the pool. Soak enough guests to ruin each party. Open umbrellas keep the water off, a sleeping baby is best left dry, and anyone who reaches you with a towel costs one of three lives. There are five parties, each with somebody important, and six dogs.

- `src/shakedown/game.js` the water, the guests and a bot; `people.js` everyone and the dogs, `art.js` the lawns, the pool and the drops, `audio.js` every sound

Checks: `node --test tests/unit/shakedown.test.mjs`, `node tests/shakedown/play.mjs <folder> [phone|small|land|desk]` takes pictures, `node tests/shakedown/live.mjs` plays by touch in real time, `node tests/shakedown/art.mjs public/art` shoots the covers. Typeface: Titan One (OFL).

## Sole Mate

You are chewing gum. Holding stretches you up from the pavement, and any shoe that passes over picks you up; letting go flings you the way the foot was moving. A dotted line shows where you would land. Holding again in the air catches another shoe, and chains score more. Drains and the street sweeper behind you cost one of three lives, puddles stop you sticking for a moment, and a grip only lasts 1.8 seconds. There are five streets with their own mix of eight kinds of shoe.

- `src/solemate/game.js` the walking feet, the flinging and a bot; `things.js` the shoes and what sticks to you, `art.js` the street and the gum, `audio.js` every sound

Checks: `node --test tests/unit/solemate.test.mjs`, `node tests/solemate/play.mjs <folder> [phone|se|land|desk]` takes pictures, `node tests/solemate/live.mjs` plays by touch in real time, `node tests/solemate/art.mjs public/art` shoots the covers. Typeface: Bowlby One (OFL).

## Side Eye

You are a portrait. Holding a finger over a visitor makes the eyes follow them, and enough staring makes them drop something and run. Before anyone turns round a question mark appears, and eyes that are still moving when they look cost one of three lives. Nervous people close together bolt together. Dogs notice a stare and make everyone turn, children turn fast, critics look for a long time and the guard takes the most staring. Each day needs a number of frights before closing time.

- `src/sideeye/game.js` the visitors, their looks and a bot; `people.js` the visitors and what they drop, `art.js` the gallery and six portraits, `audio.js` every sound

Checks: `node --test tests/unit/sideeye.test.mjs`, `node tests/sideeye/play.mjs <folder> [phone|se|land|desk]` takes pictures, `node tests/sideeye/live.mjs` plays by touch in real time, `node tests/sideeye/art.mjs public/art` shoots the covers. Typeface: Abril Fatface (OFL).

## Scritch

You are an itch on a bear. A paw follows you, marks where you are and comes down there, so wait beside a mosquito and then move. Several bugs in one swat score more. Mosquitoes that fill up, and paws that catch you, cost one of three lives. Ladybirds must be spared, beetles take two swats, and a paw on the tickly spot shakes everything off. From the third nap some swats end in a long scratch, and from the fifth both paws work at once.

- `src/scritch/game.js` the paws, the bugs and a bot; `art.js` the bear, its fur and its faces, `audio.js` every sound

Checks: `node --test tests/unit/scritch.test.mjs`, `node tests/scritch/play.mjs <folder> [phone|se|land|desk]` takes pictures, `node tests/scritch/live.mjs` plays by touch in real time, `node tests/scritch/art.mjs public/art` shoots the covers. Typeface: Mochiy Pop One (OFL).

## Copy That

An animal lies on a photocopier and a bar of light crosses the page. Each row is printed at the moment the light reaches it, so dragging the animal along with the light stretches it, dragging sideways bends it, and dragging back past the light prints a second head. Print over the stars and keep off the coffee rings. Too few stars jams the paper. Jams and coffee cost one of three lives. Odd copies are pinned to a wall and unlock paper.

- `src/copythat/animals.js` the animals as simple shapes, shared by the rules and the art; `game.js` the light, the pages (each built around a way through that works), the names for copies and a bot; `art.js` the machine and the printing, `audio.js` every sound

Checks: `node --test tests/unit/copythat.test.mjs`, `node tests/copythat/play.mjs <folder> [phone|se|land|desk]` takes pictures, `node tests/copythat/live.mjs` plays by touch in real time, `node tests/copythat/art.mjs public/art` shoots the covers. Typeface: Chango (OFL).

## Light Sleeper

You are the breath of a sleeping giant. Hold to breathe out: a feather rises and drifts towards your finger. Let go and he breathes in, which pulls it down. Pop dream bubbles with the feather, several in one breath for more. From the second night, blow nightmares away from his mouth. A tickled nose or a nightmare costs one of three lives.

- `src/lightsleeper/game.js` the breath, the feather, the dreams and a bot; `art.js` the giant and his room, `audio.js` the snore, the whistle and the lullaby. The dream pictures come from `src/pinfold/pics.js`

Checks: `node --test tests/unit/lightsleeper.test.mjs`, `node tests/lightsleeper/play.mjs <folder> [phone|se|land|desk]` takes pictures, `node tests/lightsleeper/live.mjs` plays by touch in real time, `node tests/lightsleeper/art.mjs public/art` shoots the covers. Typeface: Galindo (OFL).

## Wax On

A lava lamp where you are the heat. Wax sleeps at the bottom until you hold it. Warm wax wakes, rises and follows your finger, and two warm lumps of a kind melt into the next one up. Hold too long and it boils in two. The biggest lump bursts and warms everything around it. The run ends when the lamp is too full for five seconds.

- `src/waxon/game.js` the heat, the drifting, the joining and a bot; `art.js` the wax, the faces and the lamp, `audio.js` every sound

Checks: `node --test tests/unit/waxon.test.mjs`, `node tests/waxon/play.mjs <folder> [phone|se|land|desk]` takes pictures, `node tests/waxon/live.mjs` plays by touch in real time, `node tests/waxon/art.mjs public/art` shoots the covers. Typeface: Bagel Fat One (OFL).

## Pinfold

A pin-art toy seen from above, with your finger underneath. Push and the pins rise into a hill that slowly sinks; drag and they make a wall. The board tips, so marbles must be rolled into their own pens before they drop off the end. Burrs must stay out. A finished board shows a picture in pins, and there are sixteen to find.

- `src/pinfold/game.js` the height of every pin, the rolling, the boards and a bot; `pics.js` the pictures, `art.js` the pins, `audio.js` every sound

Checks: `node --test tests/unit/pinfold.test.mjs`, `node tests/pinfold/play.mjs <folder> [phone|se|land|desk]` takes pictures, `node tests/pinfold/live.mjs` plays by touch in real time, `node tests/pinfold/art.mjs public/art` shoots the covers. Typeface: Righteous (OFL).

## Curlicue

A one-button game on a drawing toy. A toothed wheel rolls inside a ring with a pen in it: holding slides the pen out, letting go brings it in. Follow the dots, whose notes make the tune, and dodge the ink blots. A finished page is spun into a rosette and kept.

- `src/curlicue/game.js` the wheel, the hidden player who lays the dots so every page can be done, and a bot; `art.js` the plastic and the ink, `audio.js` every sound

Checks: `node --test tests/unit/curlicue.test.mjs`, `node tests/curlicue/play.mjs <folder> [phone|se|land|desk]` takes pictures, `node tests/curlicue/live.mjs` plays by touch in real time, `node tests/curlicue/art.mjs public/art` shoots the covers. Typeface: Pacifico (OFL).

## Lacewing

One thread, drawn with a finger, is mirrored round an embroidery hoop. Whatever the lace closes round is caught: butterflies give thread back, more at once score far more, and wasps snap it. Finished doilies are kept in an album.

- `src/lacewing/game.js` the mirrors, the flood that finds what is walled in, and a bot; `art.js` the hoop, lace and insects, `audio.js` a music box

Checks: `node --test tests/unit/lacewing.test.mjs`, `node tests/lacewing/play.mjs <folder> [phone|se|land|desk]` takes pictures, `node tests/lacewing/live.mjs` plays by touch in real time, `node tests/lacewing/art.mjs public/art` shoots the covers. Typeface: Berkshire Swash (OFL).

## Sandsong

A singing metal plate. Each of six keys shakes it in its own Chladni figure, and sand and glass beads slide to the lines that stay still; two keys together make a third figure. Steer every bead into the ring of its colour, keep clear of the holes, and don't let eight pile up.

- `src/sandsong/game.js` the figures, the shaking and a bot; `art.js` the plate and its sand, `audio.js` the notes and the bass

Checks: `node --test tests/unit/sandsong.test.mjs`, `node tests/sandsong/play.mjs <folder> [phone|se|land|desk]` takes pictures, `node tests/sandsong/live.mjs` plays with two thumbs in real time, `node tests/sandsong/art.mjs public/art` shoots the covers. Typeface: Shrikhand (OFL).

## Downstroke

A word game about the shape of words. A press closes on a word set in metal type, and it prints only if every letter fills its slot: tall in tall, small in small, hanging in hanging. Tap a letter to swap it in; every letter on offer makes a real word. Fewest moves scores most.

- `src/downstroke/game.js` the rules, the search that keeps every shape reachable, and a bot; `words.js` is made by `tools/downstroke_words.py`; `art.js` the press, `audio.js` every sound

Checks: `node --test tests/unit/downstroke.test.mjs`, `node tests/downstroke/play.mjs <folder> [phone|small|land|desk]` takes pictures, `node tests/downstroke/live.mjs` plays by touch in real time, `node tests/downstroke/art.mjs public/art` shoots the covers. Typeface: Arvo (OFL). Words: SUBTLEX-US and an-array-of-english-words.

## Isobar

A weather map where the player is the weather. Dragging the highs and lows reshapes the pressure, and every balloon rides the same wind: clockwise round a high, the other way round a low, fastest where the isobars crowd. Land each balloon at the town with its colour and symbol before its fuel runs out, and blow the storm clouds clear.

- `src/isobar/game.js` the pressure, the wind, the maps and a bot; `art.js` prints the coastline and draws the isobars live, `audio.js` every sound

Checks: `node --test tests/unit/isobar.test.mjs`, `node tests/isobar/play.mjs <folder> [phone|land|desk]` takes pictures, `node tests/isobar/live.mjs` plays by touch in real time, `node tests/isobar/art.mjs public/art` shoots the covers. Typeface: Krona One (OFL).

## Standstill

Runaway fairground rides and one dial. The dial sets how often you see, so a ride looks frozen whenever its rate is a whole multiple of yours: the wagon-wheel effect. Hold it there and everyone hops off. Most rides have several settings, and one setting can stop two at once. A stopped ride follows a gentle turn, so it can be towed to where another one stops too.

- `src/standstill/game.js` the arithmetic, the rides and a bot; `art.js` works out what a stroboscope would show and draws it as smooth motion, so nothing flashes; `audio.js` gives each ride two tones whose beat slows as you close in

Checks: `node --test tests/unit/standstill.test.mjs`, `node tests/standstill/play.mjs <folder> [phone|land|desk]` takes pictures, `node tests/standstill/live.mjs` plays by touch in real time, `node tests/standstill/art.mjs public/art` shoots the covers. Typeface: Chango (OFL).

## Bokeh

A walk through ledges at two to four depths. Only the depth in focus is solid; everything else is blurred light you pass straight through. Drag up or down to pull focus, tap to hop. The music has one player per depth, and only the one in focus is clear.

- `src/bokeh/game.js` lays the walk with a known way through and removes any danger standing on it; it also has the bot. `art.js` bakes each sprite sharp and at three blurs, `audio.js` every sound `scene.js` paints the blurred scenery of each place.

Checks: `node --test tests/unit/bokeh.test.mjs`, `node tests/bokeh/play.mjs <folder> [phone|land|desk]` takes pictures, `node tests/bokeh/live.mjs` plays by touch in real time, `node tests/bokeh/art.mjs public/art` shoots the covers. Typeface: Righteous (OFL). `node tests/originals.mjs [game]` handles the small 2D games roughly: rotating, switching apps, reloading and opening every menu.

## Whiff

A dog in a pencil-drawn park where only smells have colour, and only near the nose. Smells are puffs on a moving wind that bends round hedges and trees. Follow them upwind and dig up what was lost before the walk ends. Standing still widens the nose, and a longer stand is a deep sniff that takes in most of the park; skunks close it.

- `src/whiff/game.js` the park, the wind and a bot that follows its nose; `art.js` pencil and watercolour, `audio.js` every sound

Checks: `node --test tests/unit/whiff.test.mjs`, `node tests/whiff/play.mjs <folder> [phone|land|desk]` takes pictures, `node tests/whiff/live.mjs` plays by touch in real time, `node tests/whiff/art.mjs public/art` shoots the covers. Typeface: Cabin Sketch (OFL).

## Bulb

A long-exposure camera. The shutter is open while you hold, and fireflies draw their trails on the film only while it is open. Fill the whole outline, but let go for headlights, planes, lanterns and lightning. While it is shut the fireflies hurry to the next gap and wait there. Holding uses film, and good photos earn it back.

- `src/bulb/game.js` the rules and a bot, `art.js` scenes, light trails and prints, `audio.js` every sound; `shapes.js` is made by `tools/bulb_shapes.py` from the Shadowcraft outlines

Checks: `node --test tests/unit/bulb.test.mjs`, `node tests/bulb/play.mjs <folder> [phone|land|desk]` takes pictures, `node tests/bulb/live.mjs` plays by touch in real time, `node tests/bulb/art.mjs public/art` shoots the covers. Typeface: Yellowtail (Apache 2.0).

## Ruckus

A carpet simulated as a wave. Lift it under a toy to throw the toy, and the ruck runs on and throws whatever it meets next. Tidy every toy into its basket before the headlights reach the house, and don't wake the cat. A finger held still pins the carpet and stops a ripple.

- `src/ruckus/game.js` the wave, the toys, the cat, and a planner that finds good flicks; `art.js` the room and the carpet, `audio.js` every sound

Checks: `node --test tests/unit/ruckus.test.mjs`, `node tests/ruckus/play.mjs <folder> [phone|land|desk]` takes pictures, `node tests/ruckus/live.mjs` plays by touch in real time, `node tests/ruckus/art.mjs public/art` shoots the covers. Typeface: Shrikhand (OFL).

## Pocketful

A quilt with animals wandering over it, and a zip you can draw anywhere. Whatever the gap opens under falls in, the more in one zip the better, and a full loop drops the whole patch. Pincushions snag the zip and cost a button. Leave it open too long and odd socks climb out.

- `src/pocketful/game.js` the rules and a bot, `art.js` quilt, felt animals and zip (fabrics borrowed from Wallflower), `audio.js` every sound

Checks: `node --test tests/unit/pocketful.test.mjs`, `node tests/pocketful/play.mjs <folder> [phone|land|desk]` takes pictures, `node tests/pocketful/live.mjs` plays by touch in real time, `node tests/pocketful/art.mjs public/art` shoots the covers. Typeface: Gorditas (OFL).

## Ravel

The whole blanket is one strand of stitches. Stretch its width and every stitch lands somewhere new; let go when four of a colour touch and they come off, the strand closes up, and the rest may line up again.

- `src/ravel/game.js` the rules, the endless run, and patterns (puzzles found and proved solvable from a seed, in the browser)
- `src/ravel/art.js` yarn, needle and unravelling; `motifs.js` the mystery scarf pictures, made by `tools/ravel_motifs.py` from the Shadowcraft outlines

Checks: `node --test tests/unit/ravel.test.mjs`, `node tests/ravel/play.mjs <folder> [phone|land|desk]` plays every mode and takes pictures, `node tests/ravel/live.mjs` plays by touch in real time, `node tests/ravel/art.mjs public/art` shoots the covers. Typeface: Sniglet (OFL).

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
