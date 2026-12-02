// MARIGOLD — one year in a little garden. Every shared number lives here: the field, the
// beds, the day clock, and the warm palette the renderer paints with.

export const FIELD = { width: 1280, height: 800 };

/** The beds: a 6 by 4 grid of square plots on the left two-thirds of the field. */
export const BEDS = {
  cols: 6,
  rows: 4,
  plot: 96,
  gap: 14,
  x: 56,
  y: 168,
};

/** The gardener: a small round figure who walks the grass between the beds. */
export const GARDENER = {
  radius: 17,
  speed: 268,
  startX: 368,
  startY: 660,
};

/** One in-game day, in real seconds. A year is three seasons of ten days. */
export const DAY_SECONDS = 14;
export const DAYS_PER_SEASON = 10;

/** Fixed simulation step, so a staged screenshot is the same frame every run. */
export const STEP = 1 / 60;

export const START_COINS = 40;
/** The coin target the season-end screen grades the year against. */
export const COIN_TARGET = 900;

export const PALETTE = {
  sky: '#f7d9a8',
  skyLow: '#fdeed3',
  grass: '#79a84e',
  grassDark: '#6b9a44',
  grassLight: '#8cb85e',
  soil: '#8a5a33',
  soilDry: '#b57f47',
  soilWet: '#472a12',
  soilEdge: '#6e4525',
  wood: '#9c6b3f',
  woodDark: '#7a4f2a',
  cream: '#fff6e3',
  ink: '#3c2a18',
  inkSoft: '#6d5136',
  gold: '#e9a13b',
  goldDeep: '#c97e1e',
  leaf: '#4e7d32',
  leafLight: '#6da544',
  water: '#5aa7d6',
  waterDeep: '#3d83b5',
  panel: '#fffaf0',
  panelEdge: '#d9b98a',
  stallStripe: '#d95f43',
  night: '#2c3e57',
};
