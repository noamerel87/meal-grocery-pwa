/**
 * Unified curated Hebrew recipe catalog (155+ everyday & weekend dishes)
 * split into modular thematic collections for maintainability.
 */

import { MEAT_FISH_RECIPES } from './recipes-meat-fish.js';
import { DAIRY_RECIPES } from './recipes-dairy.js';
import { VEGGIE_RECIPES } from './recipes-veggie.js';

export const RECIPES = [
  ...MEAT_FISH_RECIPES,
  ...DAIRY_RECIPES,
  ...VEGGIE_RECIPES,
];
