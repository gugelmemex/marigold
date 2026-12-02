// The five crops of MARIGOLD: what each seed costs, what its harvest sells for, how many
// days it needs, which season loves it, and the colours the renderer draws it with.
// Growth is measured in "growth days": a plot gains them only while its soil is moist.

export const STAGE_SEED = 0;
export const STAGE_SPROUT = 1;
export const STAGE_YOUNG = 2;
export const STAGE_BLOOM = 3;
export const STAGE_RIPE = 4;

export const CROPS = [
  {
    id: 'marigold',
    name: 'Marigold',
    seedPrice: 4,
    sellPrice: 9,
    growDays: 3,
    yieldMin: 1,
    yieldMax: 2,
    season: 'spring',
    blurb: 'Fast and cheerful; the first flower of spring.',
    petal: '#f2a03d',
    petalDeep: '#d97c1e',
    fruit: '#f7b955',
  },
  {
    id: 'carrot',
    name: 'Carrot',
    seedPrice: 6,
    sellPrice: 14,
    growDays: 4,
    yieldMin: 1,
    yieldMax: 3,
    season: 'spring',
    blurb: 'Sweet roots that like cool, damp soil.',
    petal: '#7fae4c',
    petalDeep: '#5d8a34',
    fruit: '#e07b2a',
  },
  {
    id: 'tomato',
    name: 'Tomato',
    seedPrice: 9,
    sellPrice: 22,
    growDays: 5,
    yieldMin: 2,
    yieldMax: 3,
    season: 'summer',
    blurb: 'Thirsty vines; they redden fast in summer sun.',
    petal: '#5d9440',
    petalDeep: '#40692c',
    fruit: '#d63c2a',
  },
  {
    id: 'moonmelon',
    name: 'Moonmelon',
    seedPrice: 20,
    sellPrice: 55,
    growDays: 6,
    yieldMin: 1,
    yieldMax: 2,
    season: 'summer',
    blurb: 'A pale, star-freckled melon. Summer\'s prize.',
    petal: '#4f9e8f',
    petalDeep: '#357365',
    fruit: '#cfe8d8',
  },
  {
    id: 'pumpkin',
    name: 'Pumpkin',
    seedPrice: 14,
    sellPrice: 38,
    growDays: 7,
    yieldMin: 1,
    yieldMax: 2,
    season: 'autumn',
    blurb: 'Slow, sprawling, and worth a fortune in autumn.',
    petal: '#6d9c46',
    petalDeep: '#4e742e',
    fruit: '#e07f24',
  },
];

export const cropById = (id) => CROPS.find((crop) => crop.id === id);

/** The visible growth stage of a planted plot, from its accumulated growth days. */
export function stageOf(plot) {
  if (!plot.cropId) return STAGE_SEED;
  const crop = cropById(plot.cropId);
  const ratio = plot.growth / crop.growDays;
  if (ratio >= 1) return STAGE_RIPE;
  if (ratio >= 0.72) return STAGE_BLOOM;
  if (ratio >= 0.38) return STAGE_YOUNG;
  if (ratio > 0) return STAGE_SPROUT;
  return STAGE_SEED;
}

export const isRipe = (plot) => Boolean(plot.cropId) && stageOf(plot) === STAGE_RIPE;
