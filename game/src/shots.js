// The screenshot scenes behind ?shot=cover|title|play|end. Each one arranges a real
// garden by hand — beds planted, growth set stage by stage, the gardener caught mid-task —
// then steps the world a fixed number of times so the water is still in the air when the
// frame is taken. Same seed, same frame, every run.

import { WEATHERS } from './seasons.js';
import { STEP } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { TOOL_CAN, plotRect } from './world.js';

const SUN = WEATHERS.find((w) => w.id === 'sun');
const RAIN = WEATHERS.find((w) => w.id === 'rain');

/** Plant one bed with an exact amount of growth (in growth days) and soil moisture. */
function plant(world, index, cropId, growthDays, moisture) {
  const plot = world.state.plots[index];
  plot.cropId = cropId;
  plot.growth = growthDays;
  plot.moisture = moisture;
}

/** A garden arranged to show every stage at once: the arrangement the cover is judged on. */
function arrangeShowGarden(world) {
  const plan = [
    ['tomato', 5.0, 0.8], ['marigold', 3.0, 0.65], ['carrot', 2.2, 0.9], ['pumpkin', 5.2, 0.55], ['moonmelon', 6.0, 0.75], ['marigold', 1.2, 0.4],
    ['carrot', 4.0, 0.7], ['tomato', 2.6, 0.3], ['moonmelon', 3.8, 0.85], ['marigold', 3.0, 0.6], ['pumpkin', 7.0, 0.8], ['tomato', 0.6, 0.95],
    ['pumpkin', 3.1, 0.5], ['carrot', 0.2, 0.9], ['tomato', 5.0, 0.7], ['marigold', 1.9, 0.15], ['carrot', 4.0, 0.65], ['moonmelon', 1.4, 0.5],
    [null, 0, 0.45], ['pumpkin', 4.9, 0.6], ['marigold', 2.7, 0.8], ['tomato', 3.4, 0.45], ['carrot', 1.1, 0.7], ['moonmelon', 6.0, 0.9],
  ];
  plan.forEach(([cropId, growth, moisture], index) => {
    if (cropId) plant(world, index, cropId, growth, moisture);
    else world.state.plots[index].moisture = moisture;
  });
}

function stockPockets(world, { coins, earned, seeds, produce, harvested, planted }) {
  const inv = world.state.inventory;
  inv.coins = coins;
  inv.earned = earned;
  Object.assign(inv.seeds, seeds);
  Object.assign(inv.produce, produce);
  inv.harvested = harvested;
  inv.planted = planted;
}

function settle(world, seconds) {
  for (let i = 0; i < seconds / STEP; i += 1) world.step(STEP, null, null);
}

export function stageShot(name, world) {
  world.reset(11);
  const { state } = world;

  if (name === 'title') {
    arrangeShowGarden(world);
    state.day = 6;
    state.weather[5] = SUN;
    stockPockets(world, {
      coins: 64, earned: 38,
      seeds: { marigold: 3, carrot: 2, tomato: 2 },
      produce: { marigold: 2, carrot: 1 },
      harvested: 5, planted: 24,
    });
    state.gardener.x = 380;
    state.gardener.y = 648;
    state.gardener.tool = 'marigold';
    state.hintTime = 0;
    settle(world, 0.5);
    return { screen: SCREEN_TITLE };
  }

  if (name === 'play') {
    // Autumn, late in the year: a pumpkin ready under a grey sky, the basket half sold.
    arrangeShowGarden(world);
    state.day = 24;
    state.weather[23] = RAIN;
    stockPockets(world, {
      coins: 388, earned: 512,
      seeds: { marigold: 1, carrot: 0, tomato: 1, pumpkin: 2 },
      produce: { pumpkin: 1, carrot: 3, tomato: 2 },
      harvested: 41, planted: 58,
    });
    const rect = plotRect(10); // the ripe pumpkin
    state.gardener.x = rect.x + rect.w / 2;
    state.gardener.y = rect.y + rect.h + 16;
    state.gardener.tool = TOOL_CAN;
    world.burst(rect.x + rect.w / 2, rect.y + rect.h / 2 - 6, 'spark', '#f2c14e', 12, 70);
    state.hint = 'The pumpkin is ripe — press E to harvest it.';
    state.hintTime = 99;
    settle(world, 0.35);
    return { screen: SCREEN_PLAY };
  }

  if (name === 'end') {
    arrangeShowGarden(world);
    state.day = 30;
    state.over = true;
    stockPockets(world, {
      coins: 742, earned: 968,
      seeds: { marigold: 0, carrot: 1, tomato: 0, pumpkin: 0 },
      produce: { marigold: 0, carrot: 0, tomato: 0, moonmelon: 0, pumpkin: 0 },
      harvested: 87, planted: 96,
    });
    state.hintTime = 0;
    settle(world, 0.3);
    return { screen: SCREEN_OVER };
  }

  // The cover: high summer, the show garden in full swing, the can mid-pour.
  arrangeShowGarden(world);
  state.day = 14;
  state.weather[13] = SUN;
  stockPockets(world, {
    coins: 236, earned: 412,
    seeds: { marigold: 2, carrot: 3, tomato: 1, moonmelon: 1, pumpkin: 2 },
    produce: { marigold: 3, carrot: 2, tomato: 4, moonmelon: 1, pumpkin: 0 },
    harvested: 23, planted: 37,
  });
  const rect = plotRect(7); // a thirsty young tomato, centre of the beds
  state.gardener.x = rect.x + rect.w / 2 - 6;
  state.gardener.y = rect.y + rect.h + 16;
  state.gardener.face = 1;
  state.gardener.tool = TOOL_CAN;
  state.plots[7].moisture = 1;
  world.burst(rect.x + rect.w / 2 + 16, rect.y + rect.h / 2 - 2, 'drop', '#5aa7d6', 30, 84);
  state.hint = 'Watered. Dark soil, happy roots.';
  state.hintTime = 99;
  settle(world, 0.3);
  return { screen: SCREEN_PLAY };
}
