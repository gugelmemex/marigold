// MARIGOLD's entry point: boot the garden, run the day clock, and carry the player's
// clicks and keys to the world — tools chosen, beds worked, seeds bought, baskets sold.
// With ?shot= in the address it stages one still frame instead and holds it.

import { STEP } from './config.js';
import { CROPS } from './crops.js';
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, drawScene, hotbarAt, seedRowAt, sellAt } from './render.js';
import { stageShot } from './shots.js';
import { EVENT_YEAR_OVER, TOOL_CAN, createWorld, plotIndexAt } from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') ?? 1) || 1;

const world = createWorld(seed);
const input = createInput(canvas);
const audio = createAudio();
let screen = SCREEN_TITLE;
let paused = false;
let shownHint = '';

const TOOLS = [...CROPS.map((crop) => crop.id), TOOL_CAN];

function sellBasket() {
  const gained = world.state.inventory.sellAll(world.state.day);
  if (gained <= 0) {
    world.say('The basket is empty — harvest something first.');
    audio.deny();
    return;
  }
  world.state.floaters.push({ x: 972, y: 640, text: `+${gained} coins`, color: '#c97e1e', life: 0 });
  world.burst(972, 660, 'spark', '#f2c14e', 16, 80);
  audio.coin();
  world.say(`Sold the basket for ${gained} coins.`);
}

function handleClick({ x, y }) {
  audio.unlock();
  if (screen !== SCREEN_PLAY) {
    startYear();
    return;
  }
  const row = seedRowAt(x, y);
  if (row >= 0) {
    const crop = CROPS[row];
    world.state.gardener.tool = crop.id;
    if (world.state.inventory.buySeed(crop.id)) {
      audio.coin();
      world.say(`Bought a packet of ${crop.name} seeds (${crop.seedPrice} coins).`);
    } else {
      audio.deny();
      world.say(`Not enough coins for ${crop.name} seeds — sell the basket first.`);
    }
    return;
  }
  if (sellAt(x, y)) {
    sellBasket();
    return;
  }
  const slot = hotbarAt(x, y);
  if (slot >= 0) {
    world.state.gardener.tool = TOOLS[slot];
    return;
  }
  const plot = plotIndexAt(x, y);
  if (plot >= 0) world.walkToPlot(plot);
}

function startYear() {
  world.reset(seed);
  screen = SCREEN_PLAY;
  paused = false;
  audio.unlock();
}

const shot = params.get('shot');
if (shot) {
  const staged = stageShot(shot, world);
  drawScene(ctx, world, staged.screen, { t: 2.4 });
  window.__shotReady = true;
} else {
  let last = performance.now();
  let accumulator = 0;
  const frame = (now) => {
    accumulator += Math.min(0.25, (now - last) / 1000);
    last = now;

    for (const click of input.takeClicks()) handleClick(click);

    if (screen !== SCREEN_PLAY) {
      if (input.take('Enter')) startYear();
    } else {
      if (input.take('KeyP')) paused = !paused;
      if (!paused) {
        TOOLS.forEach((tool, i) => {
          if (input.take(`Digit${i + 1}`)) world.state.gardener.tool = tool;
        });
        if (input.take('KeyQ')) world.state.gardener.tool = TOOL_CAN;
        if (input.take('KeyE') || input.take('Space')) {
          world.interact(world.reachPlot(), audio);
        }
        while (accumulator >= STEP) {
          const events = world.step(STEP, input, audio);
          accumulator -= STEP;
          if (events & EVENT_YEAR_OVER) {
            screen = SCREEN_OVER;
            break;
          }
        }
      } else {
        accumulator = 0;
      }
    }

    drawScene(ctx, world, screen, { t: now / 1000, paused });
    if (world.state.hint !== shownHint) {
      shownHint = world.state.hint;
      status.textContent = shownHint;
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
