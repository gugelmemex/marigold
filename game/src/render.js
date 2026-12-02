// Everything MARIGOLD looks like: the grass, the beds and their crops at every stage of
// growth, the gardener with the tool in hand, the calendar across the top, the seed shelf
// and harvest basket on the right, and the title and season-end screens.

import { COIN_TARGET, DAY_SECONDS, DAYS_PER_SEASON, FIELD, PALETTE } from './config.js';
import { CROPS, STAGE_RIPE, STAGE_SEED, STAGE_SPROUT, STAGE_YOUNG, stageOf } from './crops.js';
import { SEASONS, TOTAL_DAYS, seasonOf, sellPrice } from './seasons.js';
import { TOOL_CAN, plotRect } from './world.js';
import { makeRandom } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

/** Clickable places main.js needs to know about, all in field coordinates. */
export const UI = {
  panelX: 728,
  seedRow: (i) => ({ x: 744, y: 168 + i * 58, w: 464, h: 52 }),
  sellButton: { x: 744, y: 596, w: 464, h: 46 },
  hotbarSlot: (i) => ({ x: 66 + i * 76, y: 700, w: 66, h: 66 }),
};

const inRect = (x, y, r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
export const seedRowAt = (x, y) => CROPS.findIndex((_, i) => inRect(x, y, UI.seedRow(i)));
export const hotbarAt = (x, y) => [0, 1, 2, 3, 4, 5].find((i) => inRect(x, y, UI.hotbarSlot(i))) ?? -1;
export const sellAt = (x, y) => inRect(x, y, UI.sellButton);

// Fixed decoration, dealt once: grass tufts and stones that never move between frames.
const decorRandom = makeRandom(7);
const TUFTS = Array.from({ length: 90 }, () => ({
  x: decorRandom.range(16, FIELD.width - 16),
  y: decorRandom.range(150, FIELD.height - 12),
  s: decorRandom.range(0.7, 1.4),
}));
const CLOUDS = Array.from({ length: 5 }, (_, i) => ({
  x: decorRandom.range(0, FIELD.width),
  y: 108 + i * 8,
  s: decorRandom.range(0.8, 1.5),
  speed: decorRandom.range(4, 9),
}));

const lerpColor = (a, b, t) => {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return `rgb(${pa.map((v, i) => Math.round(v + (pb[i] - v) * t)).join(',')})`;
};

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function drawCropPlant(ctx, crop, stage, cx, cy, t) {
  const sway = Math.sin(t * 1.6 + cx * 0.05) * 2;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(1.55, 1.55);
  if (stage === STAGE_SEED) {
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.beginPath(); ctx.ellipse(0, 16, 20, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#6e4525';
    ctx.beginPath(); ctx.ellipse(0, 12, 16, 7, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e8dcc0';
    for (const dx of [-7, 0, 7]) { ctx.beginPath(); ctx.arc(dx, 9, 2.4, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
    return;
  }
  // Leaves every stage past sprout shares, sized by how far along the plant is.
  const scale = stage === STAGE_SPROUT ? 0.45 : stage === STAGE_YOUNG ? 0.75 : 1;
  ctx.strokeStyle = crop.petalDeep;
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, 16); ctx.quadraticCurveTo(sway * 0.4, 4, sway, -8 * scale); ctx.stroke();
  ctx.fillStyle = crop.petal;
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(0, 6);
    ctx.rotate(side * 0.6 + sway * 0.02);
    ctx.beginPath(); ctx.ellipse(side * 8 * scale, -2, 9 * scale, 4.4 * scale, side * 0.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  if (stage === STAGE_SPROUT) { ctx.restore(); return; }
  ctx.fillStyle = crop.petalDeep;
  ctx.beginPath(); ctx.ellipse(-9, -2, 7 * scale, 3.4 * scale, -0.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(10, 0, 7 * scale, 3.4 * scale, 0.5, 0, Math.PI * 2); ctx.fill();
  if (stage === STAGE_YOUNG) { ctx.restore(); return; }

  const ripe = stage === STAGE_RIPE;
  if (crop.id === 'marigold') {
    const flowers = ripe ? [[-13, -14], [0, -20], [13, -14], [-7, -7], [8, -8]] : [[-8, -12], [6, -15]];
    for (const [fx, fy] of flowers) {
      ctx.fillStyle = ripe ? crop.petal : '#cfe0a8';
      for (let p = 0; p < 6; p += 1) {
        const a = (p / 6) * Math.PI * 2;
        ctx.beginPath(); ctx.arc(fx + Math.cos(a) * 4.4, fy + Math.sin(a) * 4.4, 3.4, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = crop.petalDeep;
      ctx.beginPath(); ctx.arc(fx, fy, 3, 0, Math.PI * 2); ctx.fill();
    }
  } else if (crop.id === 'carrot') {
    ctx.strokeStyle = crop.petal;
    ctx.lineWidth = 2.4;
    for (const dx of [-10, 0, 10]) {
      ctx.beginPath(); ctx.moveTo(dx, 6); ctx.quadraticCurveTo(dx + sway, -6, dx + sway * 1.6, -14); ctx.stroke();
    }
    if (ripe) {
      ctx.fillStyle = crop.fruit;
      for (const dx of [-10, 0, 10]) {
        ctx.beginPath(); ctx.ellipse(dx, 10, 6.4, 4.6, 0, 0, Math.PI * 2); ctx.fill();
      }
    }
  } else if (crop.id === 'tomato') {
    if (ripe) {
      ctx.fillStyle = crop.fruit;
      for (const [fx, fy] of [[-12, -8], [2, -16], [13, -6], [-2, -4]]) {
        ctx.beginPath(); ctx.arc(fx, fy, 7, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        ctx.beginPath(); ctx.arc(fx - 2.4, fy - 2.4, 2.2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = crop.fruit;
      }
    } else {
      ctx.fillStyle = '#f2d24e';
      for (const [fx, fy] of [[-8, -12], [7, -9]]) { ctx.beginPath(); ctx.arc(fx, fy, 3.4, 0, Math.PI * 2); ctx.fill(); }
    }
  } else if (crop.id === 'pumpkin') {
    ctx.strokeStyle = crop.petalDeep;
    ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(-16, 14); ctx.quadraticCurveTo(0, 4, 16, 12); ctx.stroke();
    if (ripe) {
      ctx.fillStyle = crop.fruit;
      ctx.beginPath(); ctx.ellipse(0, 4, 21, 16, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(146,74,16,0.55)';
      ctx.lineWidth = 2;
      for (const dx of [-11, 0, 11]) {
        ctx.beginPath(); ctx.ellipse(dx, 4, 6.4, 15, 0, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.fillStyle = '#5d7a2e';
      ctx.fillRect(-2.4, -16, 4.8, 6);
    } else {
      ctx.fillStyle = '#9dbb6d';
      ctx.beginPath(); ctx.ellipse(6, 6, 9, 7, 0, 0, Math.PI * 2); ctx.fill();
    }
  } else if (crop.id === 'moonmelon') {
    ctx.strokeStyle = crop.petalDeep;
    ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(-16, 14); ctx.quadraticCurveTo(-2, 2, 14, 10); ctx.stroke();
    if (ripe) {
      ctx.fillStyle = crop.fruit;
      ctx.beginPath(); ctx.ellipse(0, 5, 19, 14, -0.2, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#9fc4ae';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(0, 5, 12, 13, -0.2, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#e9a13b';
      for (const [sx, sy] of [[-7, 0], [5, -5], [8, 8]]) {
        ctx.beginPath(); ctx.arc(sx, sy, 1.9, 0, Math.PI * 2); ctx.fill();
      }
    } else {
      ctx.fillStyle = '#dcefe2';
      ctx.beginPath(); ctx.ellipse(4, 8, 8, 6, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}

function drawPlot(ctx, plot, index, t) {
  const rect = plotRect(index);
  const wet = plot.moisture;
  ctx.fillStyle = 'rgba(0,0,0,0.16)';
  roundRect(ctx, rect.x + 3, rect.y + 5, rect.w, rect.h, 12); ctx.fill();
  ctx.fillStyle = lerpColor(PALETTE.soilDry, PALETTE.soilWet, wet);
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 12); ctx.fill();
  ctx.strokeStyle = PALETTE.soilEdge;
  ctx.lineWidth = 3;
  roundRect(ctx, rect.x + 1.5, rect.y + 1.5, rect.w - 3, rect.h - 3, 11); ctx.stroke();
  // Furrows: three soft ridges across the bed, darker where the soil is wet.
  ctx.strokeStyle = wet > 0.5 ? 'rgba(30,16,4,0.28)' : 'rgba(70,40,14,0.22)';
  ctx.lineWidth = 5;
  for (const fy of [26, 48, 70]) {
    ctx.beginPath();
    ctx.moveTo(rect.x + 12, rect.y + fy);
    ctx.quadraticCurveTo(rect.x + rect.w / 2, rect.y + fy + 4, rect.x + rect.w - 12, rect.y + fy);
    ctx.stroke();
  }
  if (wet < 0.2) {
    ctx.strokeStyle = 'rgba(62,38,16,0.6)';
    ctx.lineWidth = 1.4;
    for (const [x1, y1, x2, y2] of [[18, 24, 34, 38], [58, 66, 74, 54], [30, 74, 44, 64]]) {
      ctx.beginPath(); ctx.moveTo(rect.x + x1, rect.y + y1); ctx.lineTo(rect.x + x2, rect.y + y2); ctx.stroke();
    }
  }
  if (!plot.cropId) return;
  const crop = CROPS.find((c) => c.id === plot.cropId);
  const stage = stageOf(plot);
  const cx = rect.x + rect.w / 2;
  const cy = rect.y + rect.h / 2 + 8;
  if (stage === STAGE_RIPE) {
    const pulse = 0.24 + 0.06 * Math.sin(t * 3 + index);
    const glow = ctx.createRadialGradient(cx, cy - 4, 4, cx, cy - 4, 38);
    glow.addColorStop(0, `rgba(242,193,78,${pulse})`);
    glow.addColorStop(1, 'rgba(242,193,78,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(cx, cy - 4, 38, 0, Math.PI * 2); ctx.fill();
  }
  drawCropPlant(ctx, crop, stage, cx, cy, t);
  if (stage !== STAGE_RIPE && plot.moisture <= 0.2) {
    // A small blue droplet, bobbing: this plant is thirsty.
    const bob = Math.sin(t * 4 + index * 1.3) * 2.4;
    ctx.fillStyle = PALETTE.water;
    ctx.beginPath();
    ctx.moveTo(cx + 30, rect.y + 12 + bob);
    ctx.quadraticCurveTo(cx + 38, rect.y + 24 + bob, cx + 30, rect.y + 27 + bob);
    ctx.quadraticCurveTo(cx + 22, rect.y + 24 + bob, cx + 30, rect.y + 12 + bob);
    ctx.fill();
  }
}

function drawGardener(ctx, gardener, t) {
  const { x, y } = gardener;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1.22, 1.22);
  ctx.translate(-x, -y);
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath(); ctx.ellipse(x, y + 16, 17, 5.4, 0, 0, Math.PI * 2); ctx.fill();
  const stepBob = gardener.moving ? Math.abs(Math.sin(t * 11)) * 2.4 : 0;
  // Boots and body.
  ctx.fillStyle = '#6d4525';
  ctx.fillRect(x - 10, y + 8 - stepBob, 7, 9);
  ctx.fillRect(x + 3, y + 8 - (gardener.moving ? 2.4 - stepBob : 0), 7, 9);
  ctx.fillStyle = '#2e7f86';
  roundRect(ctx, x - 12, y - 12 - stepBob, 24, 22, 9); ctx.fill();
  // Head and straw hat.
  ctx.fillStyle = '#f0bd8d';
  ctx.beginPath(); ctx.arc(x, y - 20 - stepBob, 9.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e9c46a';
  ctx.beginPath(); ctx.ellipse(x, y - 24 - stepBob, 15.4, 4.6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(x, y - 28 - stepBob, 8, 5.4, 0, 0, Math.PI); ctx.fill();
  // The tool in hand, on the side the gardener faces.
  const handX = x + gardener.face * 15;
  const handY = y - 2 - stepBob;
  if (gardener.tool === TOOL_CAN) {
    ctx.save();
    ctx.translate(handX, handY);
    ctx.scale(gardener.face, 1);
    ctx.fillStyle = '#7d99ae';
    roundRect(ctx, -3, -6, 17, 13, 3); ctx.fill();
    ctx.fillStyle = '#5d7d94';
    ctx.beginPath(); ctx.moveTo(14, -3); ctx.lineTo(23, 2); ctx.lineTo(14, 4); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.arc(24, 2.4, 2.8, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#5d7d94';
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(5, -8, 6.4, Math.PI, 0); ctx.stroke();
    ctx.restore();
  } else {
    const crop = CROPS.find((c) => c.id === gardener.tool);
    ctx.save();
    ctx.translate(handX, handY);
    ctx.rotate(gardener.face * 0.16);
    ctx.fillStyle = PALETTE.cream;
    roundRect(ctx, -6, -8, 12, 15, 2); ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge; ctx.lineWidth = 1.4;
    roundRect(ctx, -6, -8, 12, 15, 2); ctx.stroke();
    ctx.fillStyle = crop.fruit;
    ctx.beginPath(); ctx.arc(0, 0, 3.6, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

function drawWeatherIcon(ctx, weather, x, y, s = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  if (weather.id === 'sun') {
    ctx.strokeStyle = '#e9a13b';
    ctx.lineWidth = 2.4;
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 10, Math.sin(a) * 10);
      ctx.lineTo(Math.cos(a) * 14, Math.sin(a) * 14);
      ctx.stroke();
    }
    ctx.fillStyle = '#f2c14e';
    ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2); ctx.fill();
  } else if (weather.id === 'cloud') {
    ctx.fillStyle = '#b9c4c9';
    ctx.beginPath(); ctx.ellipse(0, 1, 13, 7, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(-5, -3, 8, 6, 0, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.fillStyle = '#9fb3bd';
    ctx.beginPath(); ctx.ellipse(0, -2, 13, 7, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = PALETTE.water;
    ctx.lineWidth = 2;
    for (const dx of [-7, 0, 7]) {
      ctx.beginPath(); ctx.moveTo(dx, 6); ctx.lineTo(dx - 2.4, 13); ctx.stroke();
    }
  }
  ctx.restore();
}

function drawCalendar(ctx, world, weather) {
  const { state } = world;
  ctx.fillStyle = PALETTE.cream;
  roundRect(ctx, 300, 12, 640, 66, 12); ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge; ctx.lineWidth = 2;
  roundRect(ctx, 300, 12, 640, 66, 12); ctx.stroke();
  SEASONS.forEach((season, s) => {
    const gx = 314 + s * 212;
    ctx.fillStyle = seasonOf(state.day).index === s ? '#3c2a18' : '#8a6c48';
    ctx.font = '700 11px Verdana';
    ctx.textAlign = 'center';
    ctx.fillText(season.name.toUpperCase(), gx + 95, 28);
    for (let d = 0; d < DAYS_PER_SEASON; d += 1) {
      const day = s * DAYS_PER_SEASON + d + 1;
      const cx = gx + d * 19.4;
      ctx.fillStyle = season.tint;
      roundRect(ctx, cx, 34, 16.6, 20, 4); ctx.fill();
      if (day < state.day) { ctx.fillStyle = 'rgba(60,42,24,0.45)'; roundRect(ctx, cx, 34, 16.6, 20, 4); ctx.fill(); }
      if (day === state.day) {
        ctx.strokeStyle = '#c9261e'; ctx.lineWidth = 2.4;
        roundRect(ctx, cx - 1.4, 32.6, 19.4, 22.8, 5); ctx.stroke();
      }
      const w = state.weather[day - 1];
      if (w) {
        ctx.fillStyle = w.id === 'rain' ? '#3d83b5' : w.id === 'cloud' ? '#7d8a90' : '#c97e1e';
        ctx.beginPath(); ctx.arc(cx + 8.3, 62, 2.6, 0, Math.PI * 2); ctx.fill();
      }
    }
  });
  // The day still left, as a draining golden thread under the calendar.
  ctx.fillStyle = 'rgba(60,42,24,0.14)';
  roundRect(ctx, 314, 72, 612, 3.4, 2); ctx.fill();
  ctx.fillStyle = PALETTE.gold;
  roundRect(ctx, 314, 72, 612 * (1 - state.dayTime / DAY_SECONDS), 3.4, 2); ctx.fill();
}

function drawPanel(ctx, world, weather, t) {
  const { state } = world;
  const inv = state.inventory;
  // Purse and title, top-left.
  ctx.fillStyle = PALETTE.woodDark;
  roundRect(ctx, 24, 12, 252, 66, 12); ctx.fill();
  ctx.fillStyle = PALETTE.sky;
  ctx.font = '700 25px Georgia';
  ctx.textAlign = 'left';
  ctx.fillText('MARIGOLD', 40, 43);
  ctx.fillStyle = '#ffe1a8';
  ctx.font = '600 13px Verdana';
  ctx.fillText(`🪙 ${inv.coins} coins   ·   earned ${inv.earned}`, 40, 66);
  // Today's weather, top-right.
  ctx.fillStyle = PALETTE.cream;
  roundRect(ctx, 956, 12, 300, 66, 12); ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge; ctx.lineWidth = 2;
  roundRect(ctx, 956, 12, 300, 66, 12); ctx.stroke();
  drawWeatherIcon(ctx, weather, 988, 45, 1.25);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = '700 16px Verdana';
  ctx.fillText(`${seasonOf(state.day).name} · Day ${state.day} of ${TOTAL_DAYS}`, 1014, 40);
  ctx.fillStyle = PALETTE.inkSoft;
  ctx.font = '13px Verdana';
  const tomorrow = state.day < TOTAL_DAYS ? state.weather[state.day] : null;
  ctx.fillText(`${weather.name} today · ${tomorrow ? `${tomorrow.name.toLowerCase()} tomorrow` : 'the year ends tonight'}`, 1014, 62);

  // The seed shelf.
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, UI.panelX, 108, 496, 352, 14); ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge; ctx.lineWidth = 2;
  roundRect(ctx, UI.panelX, 108, 496, 352, 14); ctx.stroke();
  ctx.fillStyle = PALETTE.ink;
  ctx.font = '700 17px Verdana';
  ctx.fillText('Seed shelf', 744, 136);
  ctx.fillStyle = PALETTE.inkSoft;
  ctx.font = '12px Verdana';
  ctx.fillText('click a row to buy a packet and carry it · keys 1–5', 826, 136);
  CROPS.forEach((crop, i) => {
    const row = UI.seedRow(i);
    const selected = state.gardener.tool === crop.id;
    ctx.fillStyle = selected ? '#fdeed3' : '#ffffff';
    roundRect(ctx, row.x, row.y, row.w, row.h, 9); ctx.fill();
    ctx.strokeStyle = selected ? PALETTE.gold : '#e7d3ac';
    ctx.lineWidth = selected ? 2.6 : 1.4;
    roundRect(ctx, row.x, row.y, row.w, row.h, 9); ctx.stroke();
    ctx.fillStyle = crop.fruit;
    ctx.beginPath(); ctx.arc(row.x + 27, row.y + 26, 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ctx.beginPath(); ctx.arc(row.x + 22, row.y + 21, 4.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = PALETTE.ink;
    ctx.font = '700 15px Verdana';
    ctx.fillText(`${i + 1} · ${crop.name}`, row.x + 50, row.y + 22);
    ctx.fillStyle = PALETTE.inkSoft;
    ctx.font = '12px Verdana';
    ctx.fillText(`${crop.growDays} days · loves ${crop.season}`, row.x + 50, row.y + 40);
    ctx.fillStyle = PALETTE.ink;
    ctx.font = '700 13px Verdana';
    ctx.textAlign = 'right';
    ctx.fillText(`seed ${crop.seedPrice}c · sells ${sellPrice(crop, state.day)}c`, row.x + row.w - 58, row.y + 22);
    ctx.fillStyle = inv.seedCount(crop.id) > 0 ? '#4e7d32' : '#b0492f';
    ctx.fillText(`own ×${inv.seedCount(crop.id)}`, row.x + row.w - 58, row.y + 40);
    ctx.fillStyle = '#8a6c48';
    ctx.font = '700 12px Verdana';
    ctx.fillText('BUY', row.x + row.w - 14, row.y + 33);
    ctx.textAlign = 'left';
  });

  // The harvest basket and its sell button.
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, UI.panelX, 472, 496, 178, 14); ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge; ctx.lineWidth = 2;
  roundRect(ctx, UI.panelX, 472, 496, 178, 14); ctx.stroke();
  ctx.fillStyle = PALETTE.ink;
  ctx.font = '700 17px Verdana';
  ctx.fillText('Harvest basket', 744, 500);
  CROPS.forEach((crop, i) => {
    const x = 744 + i * 94;
    ctx.fillStyle = crop.fruit;
    ctx.beginPath(); ctx.arc(x + 14, 530, 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = PALETTE.ink;
    ctx.font = '700 14px Verdana';
    ctx.fillText(`×${inv.produceCount(crop.id)}`, x + 28, 535);
    ctx.fillStyle = PALETTE.inkSoft;
    ctx.font = '10px Verdana';
    ctx.fillText(crop.name, x, 552);
  });
  const value = inv.basketValue(state.day);
  ctx.fillStyle = value > 0 ? '#d98a1e' : '#cbb590';
  roundRect(ctx, UI.sellButton.x, UI.sellButton.y, UI.sellButton.w, UI.sellButton.h, 10); ctx.fill();
  ctx.fillStyle = '#fff6e3';
  ctx.font = '700 16px Verdana';
  ctx.textAlign = 'center';
  ctx.fillText(value > 0 ? `SELL ALL · ${value} coins` : 'SELL ALL · basket empty', UI.sellButton.x + UI.sellButton.w / 2, UI.sellButton.y + 29);
  ctx.textAlign = 'left';

  // The market stall under the panels.
  const sx = 760;
  const sy = 668;
  ctx.fillStyle = PALETTE.wood;
  ctx.fillRect(sx, sy + 42, 420, 12);
  ctx.fillRect(sx + 14, sy + 54, 14, 52);
  ctx.fillRect(sx + 392, sy + 54, 14, 52);
  for (let i = 0; i < 7; i += 1) {
    ctx.fillStyle = i % 2 ? PALETTE.cream : PALETTE.stallStripe;
    ctx.beginPath();
    ctx.moveTo(sx + i * 60, sy + 42);
    ctx.lineTo(sx + i * 60 + 30, sy + 8);
    ctx.lineTo(sx + i * 60 + 60, sy + 42);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = PALETTE.woodDark;
  roundRect(ctx, sx + 130, sy + 16, 160, 24, 6); ctx.fill();
  ctx.fillStyle = PALETTE.sky;
  ctx.font = '700 14px Verdana';
  ctx.textAlign = 'center';
  ctx.fillText('· MARKET ·', sx + 210, sy + 33);
  ctx.textAlign = 'left';
  // Crates of produce by the stall.
  for (const [dx, color] of [[36, '#d63c2a'], [86, '#e07f24'], [330, '#cfe8d8']]) {
    ctx.fillStyle = PALETTE.wood;
    ctx.fillRect(sx + dx, sy + 66, 44, 30);
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(sx + dx + 12, sy + 68, 8, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(sx + dx + 26, sy + 66, 8, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(sx + dx + 19, sy + 60, 8, 0, Math.PI * 2); ctx.fill();
  }
}

function drawHotbar(ctx, world) {
  const { state } = world;
  const tools = [...CROPS.map((c) => c.id), TOOL_CAN];
  tools.forEach((tool, i) => {
    const slot = UI.hotbarSlot(i);
    const selected = state.gardener.tool === tool;
    ctx.fillStyle = selected ? '#fdeed3' : 'rgba(255,250,240,0.92)';
    roundRect(ctx, slot.x, slot.y, slot.w, slot.h, 10); ctx.fill();
    ctx.strokeStyle = selected ? PALETTE.gold : PALETTE.panelEdge;
    ctx.lineWidth = selected ? 3 : 1.6;
    roundRect(ctx, slot.x, slot.y, slot.w, slot.h, 10); ctx.stroke();
    ctx.fillStyle = PALETTE.inkSoft;
    ctx.font = '700 11px Verdana';
    ctx.fillText(String(i + 1), slot.x + 5, slot.y + 14);
    if (tool === TOOL_CAN) {
      ctx.fillStyle = '#7d99ae';
      roundRect(ctx, slot.x + 16, slot.y + 22, 30, 22, 4); ctx.fill();
      ctx.fillStyle = '#5d7d94';
      ctx.beginPath(); ctx.moveTo(slot.x + 46, slot.y + 27); ctx.lineTo(slot.x + 56, slot.y + 33); ctx.lineTo(slot.x + 46, slot.y + 36); ctx.closePath(); ctx.fill();
      ctx.fillStyle = PALETTE.ink;
      ctx.font = '10px Verdana';
      ctx.textAlign = 'center';
      ctx.fillText('CAN', slot.x + 33, slot.y + 58);
      ctx.textAlign = 'left';
    } else {
      const crop = CROPS.find((c) => c.id === tool);
      ctx.fillStyle = crop.fruit;
      ctx.beginPath(); ctx.arc(slot.x + 33, slot.y + 30, 12, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = PALETTE.ink;
      ctx.font = '700 12px Verdana';
      ctx.textAlign = 'center';
      ctx.fillText(`×${state.inventory.seedCount(tool)}`, slot.x + 33, slot.y + 58);
      ctx.textAlign = 'left';
    }
  });
}

function drawHint(ctx, world) {
  const { state } = world;
  if (state.hintTime <= 0 || !state.hint) return;
  ctx.font = '600 14px Verdana';
  const width = Math.min(660, ctx.measureText(state.hint).width + 34);
  ctx.fillStyle = 'rgba(60,42,24,0.88)';
  roundRect(ctx, 470, 706, width, 34, 17); ctx.fill();
  ctx.fillStyle = '#fff6e3';
  ctx.fillText(state.hint, 487, 728);
}

function drawParticles(ctx, world) {
  for (const p of world.state.particles) {
    const fade = 1 - p.life / p.maxLife;
    ctx.globalAlpha = Math.max(0, fade);
    if (p.kind === 'rain') {
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - 3, p.y + 13); ctx.stroke();
    } else if (p.kind === 'drop') {
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
    } else if (p.kind === 'petal') {
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.ellipse(p.x, p.y, p.size, p.size * 0.55, p.life * 2, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size * fade + 0.6, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
  for (const f of world.state.floaters) {
    ctx.globalAlpha = Math.max(0, 1 - f.life / 1.4);
    ctx.fillStyle = f.color;
    ctx.font = '700 16px Verdana';
    ctx.textAlign = 'center';
    ctx.fillText(f.text, f.x, f.y);
    ctx.textAlign = 'left';
  }
  ctx.globalAlpha = 1;
}

export function drawScene(ctx, world, screen, { t = 0, paused = false } = {}) {
  const { state } = world;
  const weather = world.todayWeather();
  // Grass, with mown stripes and tufts.
  ctx.fillStyle = PALETTE.grass;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  for (let i = 0; i < 8; i += 1) {
    ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.045)';
    ctx.fillRect(0, 96 + i * 88, FIELD.width, 44);
  }
  ctx.strokeStyle = 'rgba(78,125,50,0.5)';
  ctx.lineWidth = 1.6;
  for (const tuft of TUFTS) {
    ctx.beginPath();
    ctx.moveTo(tuft.x, tuft.y);
    ctx.lineTo(tuft.x + 2 * tuft.s, tuft.y - 6 * tuft.s);
    ctx.moveTo(tuft.x + 4 * tuft.s, tuft.y);
    ctx.lineTo(tuft.x + 5 * tuft.s, tuft.y - 5 * tuft.s);
    ctx.stroke();
  }
  // A low fence behind the beds.
  ctx.fillStyle = PALETTE.wood;
  ctx.fillRect(40, 138, 664, 7);
  ctx.fillRect(40, 152, 664, 7);
  for (let x = 52; x < 700; x += 54) ctx.fillRect(x, 130, 9, 38);
  // Clouds drift over the top of the garden on cloudy and sunny days alike.
  if (weather.id !== 'rain') {
    ctx.fillStyle = 'rgba(255,250,240,0.75)';
    for (const cloud of CLOUDS) {
      const x = (cloud.x + t * cloud.speed) % (FIELD.width + 160) - 80;
      ctx.beginPath(); ctx.ellipse(x, cloud.y - 96, 44 * cloud.s, 11 * cloud.s, 0, 0, Math.PI * 2); ctx.fill();
    }
  }

  for (let index = 0; index < state.plots.length; index += 1) drawPlot(ctx, state.plots[index], index, t);
  drawGardener(ctx, state.gardener, t);
  drawParticles(ctx, world);
  drawCalendar(ctx, world, weather);
  drawPanel(ctx, world, weather, t);
  drawHotbar(ctx, world);
  drawHint(ctx, world);

  if (screen === SCREEN_TITLE) {
    ctx.fillStyle = 'rgba(60,42,24,0.45)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = PALETTE.cream;
    roundRect(ctx, 340, 216, 600, 330, 20); ctx.fill();
    ctx.strokeStyle = PALETTE.gold; ctx.lineWidth = 3;
    roundRect(ctx, 340, 216, 600, 330, 20); ctx.stroke();
    ctx.fillStyle = '#7a4f2a';
    ctx.font = '700 64px Georgia';
    ctx.textAlign = 'center';
    ctx.fillText('MARIGOLD', 640, 300);
    ctx.fillStyle = PALETTE.inkSoft;
    ctx.font = 'italic 19px Georgia';
    ctx.fillText('one year in a little garden', 640, 332);
    ctx.fillStyle = PALETTE.ink;
    ctx.font = '15px Verdana';
    ctx.fillText('Plant seeds, keep the soil damp, harvest at the golden glow,', 640, 382);
    ctx.fillText('and sell at the market. Three seasons, thirty days —', 640, 406);
    ctx.fillText(`earn ${COIN_TARGET} coins to be named Master Gardener.`, 640, 430);
    ctx.font = '13px Verdana';
    ctx.fillStyle = PALETTE.inkSoft;
    ctx.fillText('WASD / arrows to walk · E or click a bed to work it · 1–6 choose a tool · P pauses', 640, 470);
    ctx.fillStyle = PALETTE.goldDeep;
    ctx.font = '700 19px Verdana';
    ctx.fillText('Click or press Enter to begin the year', 640, 512);
    ctx.textAlign = 'left';
  }

  if (screen === SCREEN_OVER) {
    const inv = state.inventory;
    const rating = inv.earned >= 900 ? 'Master Gardener' : inv.earned >= 600 ? 'Seasoned Grower' : inv.earned >= 350 ? 'Promising Gardener' : 'First-Season Sprout';
    ctx.fillStyle = 'rgba(44,62,87,0.5)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = PALETTE.cream;
    roundRect(ctx, 330, 190, 620, 400, 20); ctx.fill();
    ctx.strokeStyle = PALETTE.gold; ctx.lineWidth = 3;
    roundRect(ctx, 330, 190, 620, 400, 20); ctx.stroke();
    ctx.fillStyle = '#7a4f2a';
    ctx.font = '700 42px Georgia';
    ctx.textAlign = 'center';
    ctx.fillText('The Year Is Done', 640, 258);
    ctx.fillStyle = PALETTE.goldDeep;
    ctx.font = '700 26px Georgia';
    ctx.fillText(rating, 640, 302);
    ctx.fillStyle = PALETTE.ink;
    ctx.font = '17px Verdana';
    ctx.fillText(`Coins earned at the market: ${inv.earned}`, 640, 356);
    ctx.fillText(`Crops harvested: ${inv.harvested} · Seeds planted: ${inv.planted}`, 640, 388);
    ctx.fillText(`Coins in the purse: ${inv.coins}`, 640, 420);
    ctx.fillStyle = PALETTE.inkSoft;
    ctx.font = '14px Verdana';
    ctx.fillText('Every bed rests now. The marigolds will be back in spring.', 640, 472);
    ctx.fillStyle = PALETTE.goldDeep;
    ctx.font = '700 17px Verdana';
    ctx.fillText('Press Enter to plant another year', 640, 524);
    ctx.textAlign = 'left';
  }

  if (paused && screen === SCREEN_PLAY) {
    ctx.fillStyle = 'rgba(60,42,24,0.45)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = PALETTE.cream;
    ctx.font = '700 44px Georgia';
    ctx.textAlign = 'center';
    ctx.fillText('Paused', 640, 400);
    ctx.font = '16px Verdana';
    ctx.fillText('Press P to return to the garden', 640, 436);
    ctx.textAlign = 'left';
  }
}
