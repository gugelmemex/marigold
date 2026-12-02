# MARIGOLD — one year in a little garden

An original gardening game for the make.fun "Make the best gardening game" bounty. You are the gardener of a small walled plot: twenty-four beds, a seed shelf, a watering can, and one year — spring, summer and autumn, ten days each — to turn seeds into coins at the market stall.

![Cover: high summer in the show garden](screenshots/1-cover.jpg)

## How to play

- **Walk** with WASD or the arrow keys. **Work a bed** with E (or Space), or click a bed and the gardener walks over and works it.
- **Choose a tool** with keys 1–6 or the hotbar: five seed packets and the watering can.
- **Plant** an empty bed with a seed selected. Plants grow only while their soil is damp — dark soil is wet, cracked pale soil is thirsty. **Water** with the can (key 6); rain does it for free.
- **Harvest** when a crop glows gold. The basket fills; **sell it all** at the stall panel for coins.
- **Buy seeds** by clicking a row on the seed shelf. Each crop has a home season where it grows 30% faster: marigolds and carrots in spring, tomatoes and moonmelons in summer, pumpkins in autumn (when prices also rise 10%).
- The **calendar** across the top shows all thirty days, grouped by season, with a weather dot for each day — plan plantings around the rain.
- Earn **900 coins** across the year to be named **Master Gardener** on the season-end screen. P pauses.

Five crops, each drawn at five stages of growth — seed, sprout, young plant, bloom, and ripe — with its own colours and silhouette: marigold, carrot, tomato, moonmelon and pumpkin.

## Running it

The game is plain static files under `game/` — no build step, no network. Serve it locally:

```
node serve.ts          # then open http://localhost:8080
```

`main.ts` (Node 22) is the hand-in program: it copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the vendored make.fun library in `vendor/makefun-game.ts`.

## Layout

- `game/src/config.js` — the field, the beds, the day clock, the palette
- `game/src/crops.js` — the five crops: prices, growth, stages
- `game/src/seasons.js` — the year's calendar, weather, and seasonal effects
- `game/src/world.js` — the garden simulation: planting, watering, growing, harvesting
- `game/src/inventory.js` — seeds, produce, and the purse
- `game/src/render.js` — every drawing: beds, crops, gardener, calendar, panels, screens
- `game/src/shots.js` — the staged scenes behind the screenshots
- `game/src/audio.js` — a small WebAudio synth: splashes, chimes, coins

MIT licensed.
