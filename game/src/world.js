// The garden itself: twenty-four beds, one gardener, the day clock, and every rule that
// changes them — planting, watering, growing, harvesting, and the weather doing its share.
// The renderer only reads this state; the input only feeds it.

import { BEDS, DAY_SECONDS, FIELD, GARDENER } from './config.js';
import { CROPS, isRipe, stageOf } from './crops.js';
import { TOTAL_DAYS, dealWeather, growthRate, seasonOf } from './seasons.js';
import { createInventory } from './inventory.js';
import { makeRandom } from './random.js';

export const EVENT_YEAR_OVER = 1;
export const TOOL_CAN = 'can';

/** How close the gardener must be to a bed's centre to work it. */
const REACH = 86;
/** Soil moisture lost per day before season and weather have their say. */
const DRY_PER_DAY = 0.34;

export function plotRect(index) {
  const col = index % BEDS.cols;
  const row = Math.floor(index / BEDS.cols);
  return {
    x: BEDS.x + col * (BEDS.plot + BEDS.gap),
    y: BEDS.y + row * (BEDS.plot + BEDS.gap),
    w: BEDS.plot,
    h: BEDS.plot,
  };
}

export function plotIndexAt(x, y) {
  for (let index = 0; index < BEDS.cols * BEDS.rows; index += 1) {
    const rect = plotRect(index);
    if (x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h) return index;
  }
  return -1;
}

export function createWorld(seed = 1) {
  const random = makeRandom(seed);
  const state = {
    plots: [],
    gardener: { x: GARDENER.startX, y: GARDENER.startY, face: 1, tool: CROPS[0].id, moving: false },
    inventory: createInventory(),
    day: 1,
    dayTime: 0,
    weather: [],
    particles: [],
    floaters: [],
    hint: '',
    hintTime: 0,
    walkTo: null,
    pendingPlot: -1,
    over: false,
  };

  const reset = (newSeed = seed) => {
    const rng = makeRandom(newSeed);
    state.plots = Array.from({ length: BEDS.cols * BEDS.rows }, () => ({ cropId: null, growth: 0, moisture: 0.6 }));
    state.gardener = { x: GARDENER.startX, y: GARDENER.startY, face: 1, tool: CROPS[0].id, moving: false };
    state.inventory = createInventory();
    state.day = 1;
    state.dayTime = 0;
    state.weather = dealWeather(rng);
    state.particles = [];
    state.floaters = [];
    state.hint = 'Choose a seed, then plant a bed. Keep the soil dark and damp.';
    state.hintTime = 6;
    state.walkTo = null;
    state.pendingPlot = -1;
    state.over = false;
    return state;
  };
  reset(seed);

  const todayWeather = () => state.weather[Math.min(state.day, TOTAL_DAYS) - 1];

  const say = (text, seconds = 2.6) => {
    state.hint = text;
    state.hintTime = seconds;
  };

  const burst = (x, y, kind, color, count, spread = 60) => {
    for (let i = 0; i < count; i += 1) {
      const angle = random.range(0, Math.PI * 2);
      const speed = random.range(spread * 0.3, spread);
      state.particles.push({
        x, y, kind, color,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - (kind === 'drop' ? 30 : 12),
        life: 0,
        maxLife: random.range(0.4, 0.9),
        size: random.range(2, kind === 'drop' ? 4.5 : 3.4),
      });
    }
  };

  const floatText = (x, y, text, color = '#3c2a18') => {
    state.floaters.push({ x, y, text, color, life: 0 });
  };

  /** The bed the gardener can work right now: the nearest one within reach. */
  const reachPlot = () => {
    let best = -1;
    let bestDistance = REACH;
    for (let index = 0; index < state.plots.length; index += 1) {
      const rect = plotRect(index);
      const dx = rect.x + rect.w / 2 - state.gardener.x;
      const dy = rect.y + rect.h / 2 - state.gardener.y;
      const distance = Math.hypot(dx, dy);
      if (distance < bestDistance) {
        bestDistance = distance;
        best = index;
      }
    }
    return best;
  };

  /** Work one bed: plant it, water it, or harvest it, as its state and the tool in hand say. */
  const interact = (index, audio) => {
    if (index < 0) return;
    const plot = state.plots[index];
    const rect = plotRect(index);
    const cx = rect.x + rect.w / 2;
    const cy = rect.y + rect.h / 2;
    state.gardener.face = cx >= state.gardener.x ? 1 : -1;

    if (isRipe(plot)) {
      const crop = CROPS.find((c) => c.id === plot.cropId);
      const count = random.int(crop.yieldMin, crop.yieldMax);
      state.inventory.addProduce(plot.cropId, count);
      burst(cx, cy - 8, 'spark', '#f2c14e', 14, 70);
      floatText(cx, cy - 30, `+${count} ${crop.name}`, '#7a4f2a');
      plot.cropId = null;
      plot.growth = 0;
      audio?.harvest();
      say(`${crop.name} harvested. Take the basket to the stall when it fills.`);
      return;
    }
    if (!plot.cropId) {
      const tool = state.gardener.tool;
      if (tool === TOOL_CAN) {
        say('That bed is empty — pick a seed packet first (keys 1–5).');
        audio?.deny();
        return;
      }
      if (!state.inventory.takeSeed(tool)) {
        say(`No ${CROPS.find((c) => c.id === tool).name} seeds left — buy more at the seed shelf.`);
        audio?.deny();
        return;
      }
      plot.cropId = tool;
      plot.growth = 0;
      burst(cx, cy, 'spark', '#8a5a33', 8, 44);
      audio?.plant();
      say(`${CROPS.find((c) => c.id === tool).name} planted. It grows while the soil stays damp.`);
      return;
    }
    if (state.gardener.tool === TOOL_CAN) {
      if (plot.moisture > 0.92) {
        say('That soil is already soaked through.');
        return;
      }
      plot.moisture = 1;
      burst(cx, cy - 6, 'drop', '#5aa7d6', 18, 66);
      audio?.water();
      say('Watered. Dark soil, happy roots.');
      return;
    }
    const crop = CROPS.find((c) => c.id === plot.cropId);
    say(plot.moisture <= 0.2
      ? `The ${crop.name} is thirsty — take the can (key 6) and water it.`
      : `The ${crop.name} is growing — ${Math.round((plot.growth / crop.growDays) * 100)}% of the way.`);
  };

  /** Send the gardener walking to a bed, to work it on arrival. */
  const walkToPlot = (index) => {
    const rect = plotRect(index);
    state.walkTo = { x: rect.x + rect.w / 2, y: rect.y + rect.h + 26 };
    state.pendingPlot = index;
  };

  const step = (dt, input, audio) => {
    let events = 0;
    const gardener = state.gardener;
    const weather = todayWeather();
    const season = seasonOf(state.day);

    // --- the gardener moves: held keys first, else the walk a click asked for ---
    const axis = input ? input.axis() : { x: 0, y: 0 };
    let mx = axis.x;
    let my = axis.y;
    if (mx !== 0 || my !== 0) {
      state.walkTo = null;
      state.pendingPlot = -1;
    } else if (state.walkTo) {
      const dx = state.walkTo.x - gardener.x;
      const dy = state.walkTo.y - gardener.y;
      const distance = Math.hypot(dx, dy);
      if (distance < 6) {
        state.walkTo = null;
        const target = state.pendingPlot;
        state.pendingPlot = -1;
        interact(target, audio);
      } else {
        mx = dx / distance;
        my = dy / distance;
      }
    }
    const length = Math.hypot(mx, my) || 1;
    gardener.moving = mx !== 0 || my !== 0;
    if (gardener.moving) {
      gardener.x = Math.min(FIELD.width - 24, Math.max(24, gardener.x + (mx / length) * GARDENER.speed * dt));
      gardener.y = Math.min(FIELD.height - 16, Math.max(120, gardener.y + (my / length) * GARDENER.speed * dt));
      if (mx !== 0) gardener.face = mx > 0 ? 1 : -1;
    }

    // --- the day turns: growth, drying, and the calendar ---
    state.dayTime += dt;
    const dayFraction = dt / DAY_SECONDS;
    for (const plot of state.plots) {
      if (weather.id === 'rain') plot.moisture = Math.min(1, plot.moisture + dayFraction * 1.4);
      else plot.moisture = Math.max(0, plot.moisture - dayFraction * DRY_PER_DAY * season.drying * weather.drying);
      if (plot.cropId && plot.moisture > 0.2) {
        const crop = CROPS.find((c) => c.id === plot.cropId);
        plot.growth = Math.min(crop.growDays, plot.growth + dayFraction * growthRate(crop, state.day, weather));
      }
    }
    if (state.dayTime >= DAY_SECONDS) {
      state.dayTime = 0;
      state.day += 1;
      if (state.day > TOTAL_DAYS) {
        state.over = true;
        events |= EVENT_YEAR_OVER;
      } else {
        audio?.newDay();
        const next = todayWeather();
        say(`${seasonOf(state.day).name}, day ${state.day} of the year — ${next.name.toLowerCase()} today.`, 3.4);
      }
    }

    // --- weather dressing: rain streaks, drifting petals ---
    if (weather.id === 'rain' && random.chance(0.5)) {
      state.particles.push({
        x: random.range(0, FIELD.width), y: random.range(90, 130), kind: 'rain', color: '#5aa7d6',
        vx: -36, vy: 330, life: 0, maxLife: 1.9, size: 2,
      });
    } else if (random.chance(0.02)) {
      state.particles.push({
        x: random.range(0, FIELD.width), y: random.range(120, 200), kind: 'petal', color: '#e9a13b',
        vx: random.range(-16, -6), vy: random.range(8, 20), life: 0, maxLife: random.range(2.4, 4), size: random.range(2.4, 4),
      });
    }

    // --- particles and floaters live and fade ---
    for (const particle of state.particles) {
      particle.life += dt;
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      if (particle.kind === 'drop' || particle.kind === 'spark') particle.vy += 260 * dt;
    }
    state.particles = state.particles.filter((p) => p.life < p.maxLife && p.y < FIELD.height + 12);
    for (const floater of state.floaters) {
      floater.life += dt;
      floater.y -= 26 * dt;
    }
    state.floaters = state.floaters.filter((f) => f.life < 1.4);
    if (state.hintTime > 0) state.hintTime -= dt;

    return events;
  };

  return {
    state,
    reset,
    step,
    interact,
    reachPlot,
    walkToPlot,
    todayWeather,
    say,
    burst,
    floatText,
    stageOf: (plot) => stageOf(plot),
  };
}
