// The year's calendar: three seasons of ten days each, the weather dealt to every day,
// and the small ways a season leans on the garden — spring wakes everything, summer
// dries the soil and swells the melons, autumn fattens pumpkins and lifts prices.

import { DAYS_PER_SEASON } from './config.js';

export const SEASONS = [
  { id: 'spring', name: 'Spring', tint: '#a8d08d', growth: 1.15, drying: 0.85, price: 1.0 },
  { id: 'summer', name: 'Summer', tint: '#f2c14e', growth: 1.05, drying: 1.5, price: 1.0 },
  { id: 'autumn', name: 'Autumn', tint: '#dd8a4b', growth: 1.0, drying: 1.0, price: 1.1 },
];

export const WEATHERS = [
  { id: 'sun', name: 'Sunny', growth: 1.05, drying: 1.25 },
  { id: 'cloud', name: 'Cloudy', growth: 1.0, drying: 0.8 },
  { id: 'rain', name: 'Rain', growth: 1.1, drying: 0 },
];

export const TOTAL_DAYS = DAYS_PER_SEASON * SEASONS.length;

/** The season record for a 1-based day of the year. */
export function seasonOf(day) {
  const index = Math.min(SEASONS.length - 1, Math.floor((day - 1) / DAYS_PER_SEASON));
  return { ...SEASONS[index], index, dayInSeason: day - index * DAYS_PER_SEASON };
}

/** Deal the whole year's weather up front from the run's seed, so it never surprises the plan. */
export function dealWeather(random) {
  const days = [];
  for (let day = 1; day <= TOTAL_DAYS; day += 1) {
    const roll = random.next();
    const season = seasonOf(day).id;
    // Rain is common in spring, rare in high summer, and returns with autumn.
    const rainChance = season === 'spring' ? 0.3 : season === 'summer' ? 0.12 : 0.24;
    const id = roll < rainChance ? 'rain' : roll < rainChance + 0.28 ? 'cloud' : 'sun';
    days.push(WEATHERS.find((weather) => weather.id === id));
  }
  return days;
}

/** The growth multiplier a crop feels today: its home season is where it thrives. */
export function growthRate(crop, day, weather) {
  const season = seasonOf(day);
  const home = crop.season === season.id ? 1.3 : 1.0;
  return season.growth * weather.growth * home;
}

/** What one harvested piece sells for today, rounded the way the stall rounds. */
export function sellPrice(crop, day) {
  return Math.round(crop.sellPrice * seasonOf(day).price);
}
