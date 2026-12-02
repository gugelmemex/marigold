// The gardener's pockets and purse: seed packets owned, produce waiting to sell, and the
// coins that grade the year. Buying and selling live here so the world only asks.

import { CROPS, cropById } from './crops.js';
import { sellPrice } from './seasons.js';
import { START_COINS } from './config.js';

export function createInventory() {
  const seeds = { marigold: 4, carrot: 3, tomato: 2, moonmelon: 0, pumpkin: 0 };
  const produce = { marigold: 0, carrot: 0, tomato: 0, moonmelon: 0, pumpkin: 0 };
  return {
    seeds,
    produce,
    coins: START_COINS,
    earned: 0,
    harvested: 0,
    planted: 0,

    seedCount: (id) => seeds[id] ?? 0,
    produceCount: (id) => produce[id] ?? 0,

    /** Buy one packet of the crop if the purse allows; returns whether it was bought. */
    buySeed(id) {
      const crop = cropById(id);
      if (this.coins < crop.seedPrice) return false;
      this.coins -= crop.seedPrice;
      seeds[id] += 1;
      return true;
    },

    /** Plant one seed of the crop; returns whether there was one to plant. */
    takeSeed(id) {
      if (seeds[id] <= 0) return false;
      seeds[id] -= 1;
      this.planted += 1;
      return true;
    },

    addProduce(id, count) {
      produce[id] += count;
      this.harvested += count;
    },

    /** The coins the whole produce basket would fetch at today's prices. */
    basketValue(day) {
      return CROPS.reduce((sum, crop) => sum + produce[crop.id] * sellPrice(crop, day), 0);
    },

    /** Sell everything in the basket; returns the coins gained. */
    sellAll(day) {
      const gained = this.basketValue(day);
      if (gained <= 0) return 0;
      for (const crop of CROPS) produce[crop.id] = 0;
      this.coins += gained;
      this.earned += gained;
      return gained;
    },
  };
}
