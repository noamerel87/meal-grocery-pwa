/**
 * Unified curated Hebrew recipe catalog (188 everyday & weekend dishes,
 * including meat+dairy classics and seafood favorites)
 * split into modular thematic collections for maintainability.
 */

import { MEAT_FISH_RECIPES } from './recipes-meat-fish.js';
import { DAIRY_RECIPES } from './recipes-dairy.js';
import { VEGGIE_RECIPES } from './recipes-veggie.js';
import { NONKOSHER_RECIPES } from './recipes-nonkosher.js';

export const RECIPES = [
  ...MEAT_FISH_RECIPES,
  ...DAIRY_RECIPES,
  ...VEGGIE_RECIPES,
  ...NONKOSHER_RECIPES,
];
