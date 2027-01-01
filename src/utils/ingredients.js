/**
 * Smart Hebrew ingredient normalization, scaling, pantry matching,
 * and automatic shopping-list aggregation.
 */

import { SUPERMARKET_CATEGORIES } from '../data/categories.js';

const INGREDIENT_ALIASES = {
  עגבניה: 'עגבניות',
  עגבנייה: 'עגבניות',
  עגבניות: 'עגבניות',
  מלפפון: 'מלפפונים',
  מלפפונים: 'מלפפונים',
  ביצה: 'ביצים',
  ביצים: 'ביצים',
  שום: 'שיני שום',
  'שן שום': 'שיני שום',
  'שיני שום': 'שיני שום',
  'תפוח אדמה': 'תפוחי אדמה',
  'תפוחי אדמה': 'תפוחי אדמה',
  'תפו"א': 'תפוחי אדמה',
  תפוא: 'תפוחי אדמה',
  גזרים: 'גזר',
  קישואים: 'קישוא',
  בצלים: 'בצל',
  פלפל: 'פלפל אדום',
  'פלפלים אדומים': 'פלפל אדום',
  בטטות: 'בטטה',
  "קוטג'": 'קוטג׳',
  קוטג: 'קוטג׳',
  טורטיה: 'טורטיות',
  טורטייה: 'טורטיות',
  פיתה: 'פיתות',
  טונה: 'טונה משומרת',
  תירס: 'תירס משומר',
  חומוס: 'גרגירי חומוס מבושלים',
  'גרגירי חומוס': 'גרגירי חומוס מבושלים',
  עדשים: 'עדשים כתומות',
  בולגרית: 'גבינה בולגרית',
  טחינה: 'טחינה גולמית',
  שמנת: 'שמנת לבישול',
  סויה: 'רוטב סויה',
  לימונים: 'לימון',
  פטריות: 'פטריות',
  אבוקדו: 'אבוקדו',
  עוף: 'חזה עוף',
  'גבינה צהובה': 'גבינה צהובה',
  'גבינ"צ': 'גבינה צהובה',
  גבינצ: 'גבינה צהובה',
  פסטה: 'פסטה',
  ספגטי: 'פסטה',
  בשר: 'בשר בקר טחון',
  'בשר טחון': 'בשר בקר טחון',
  טריאקי: 'רוטב טריאקי',
  פסטו: 'רוטב פסטו',
  סלמון: 'פילה סלמון',
  תרד: 'תרד טרי',
  חצילים: 'חציל',
  דבש: 'דבש / סילאן',
  סילאן: 'דבש / סילאן',
  אפונה: 'אפונה ירוקה',
  פרגית: 'פרגיות',
  'שעועית לבנה': 'שעועית לבנה מבושלת',
  'שעועית אדומה': 'שעועית אדומה מבושלת',
  דג: 'פילה דג לבן',
  דגים: 'פילה דג לבן',
  חלומי: 'גבינת חלומי',
  יוגורט: 'יוגורט',
  ניוקי: 'ניוקי',
  'צ׳ילי מתוק': 'רוטב צ׳ילי מתוק',
  'חמאת בוטנים': 'חמאת בוטנים',
  שרימפס: 'שרימפס',
  'פירות ים': 'שרימפס',
};

export function normalizeIngredientName(rawName) {
  if (!rawName) return '';
  const cleaned = String(rawName)
    .trim()
    .replace(/['’`]/g, '׳')
    .replace(/\s+/g, ' ');
  return INGREDIENT_ALIASES[cleaned] || cleaned;
}

export function getIngredientKey(name) {
  return normalizeIngredientName(name).toLowerCase();
}

/**
 * Formats numbers cleanly with friendly Hebrew-readable fractions.
 */
export function formatAmount(value) {
  if (value === null || value === undefined || Number.isNaN(value)) return '';
  const rounded = Math.round(value * 100) / 100;
  const whole = Math.floor(rounded);
  const frac = Math.round((rounded - whole) * 100) / 100;

  const fractionMap = [
    [0.25, '¼'],
    [0.33, '⅓'],
    [0.5, '½'],
    [0.67, '⅔'],
    [0.75, '¾'],
  ];

  for (const [target, symbol] of fractionMap) {
    if (Math.abs(frac - target) < 0.05) {
      return whole > 0 ? `${whole}${symbol}` : symbol;
    }
  }

  if (Math.abs(rounded - Math.round(rounded)) < 0.05) {
    return String(Math.round(rounded));
  }

  return String(Math.round(rounded * 10) / 10);
}

/**
 * Formats quantity + unit, automatically upgrading grams -> kg and ml -> L.
 */
export function formatQuantityWithUnit(amount, unit) {
  if (!amount && amount !== 0) return unit || '';
  if (unit === 'גרם' && amount >= 1000) {
    const kg = Math.round((amount / 1000) * 100) / 100;
    return `${formatAmount(kg)} ק"ג`;
  }
  if (unit === 'מ"ל' && amount >= 1000) {
    const liters = Math.round((amount / 1000) * 100) / 100;
    return `${formatAmount(liters)} ליטר`;
  }

  const formattedNum = formatAmount(amount);
  // Natural singular forms in Hebrew for 1
  if (amount === 1) {
    if (unit === 'כוסות') return '1 כוס';
    if (unit === 'כפות') return '1 כף';
    if (unit === 'קופסאות') return '1 קופסה';
    if (unit === 'פרוסות') return '1 פרוסה';
  }
  return unit ? `${formattedNum} ${unit}` : formattedNum;
}

/**
 * Scales a recipe's ingredients list for a chosen servings count.
 */
export function scaleRecipeIngredients(recipe, targetServings) {
  const baseServings = recipe.servings || 2;
  const ratio = targetServings / baseServings;
  return recipe.ingredients.map((ing) => {
    const scaledAmount = ing.amount * ratio;
    return {
      ...ing,
      canonicalName: normalizeIngredientName(ing.name),
      key: getIngredientKey(ing.name),
      scaledAmount,
      formattedQty: formatQuantityWithUnit(scaledAmount, ing.unit),
    };
  });
}

/**
 * Checks whether a given ingredient is currently in the user's pantry list.
 */
export function isIngredientInPantry(ingredientName, pantrySet) {
  return pantrySet.has(getIngredientKey(ingredientName));
}

export function buildPantrySet(pantryItems = []) {
  return new Set(pantryItems.map((item) => getIngredientKey(item)));
}

export function buildDislikedSet(dislikedItems = []) {
  return new Set(dislikedItems.map((item) => getIngredientKey(item)));
}

/**
 * Estimates protein richness per serving from core recipe ingredients.
 * Returns true for genuinely high-protein meals (~20g+ protein/serving).
 */
export function isHighProteinRecipe(recipe) {
  if (!recipe) return false;
  if (recipe.highProtein === true || recipe.dietTags?.includes('highProtein')) {
    return true;
  }

  const baseServings = recipe.servings || 2;
  let proteinGramsTotal = 0;

  for (const ing of recipe.ingredients || []) {
    const name = normalizeIngredientName(ing.name);
    const amt = Number(ing.amount) || 0;
    const unit = ing.unit || '';

    // Lean meat, poultry, fish & shrimp (~22g protein per 100g)
    if (
      /חזה עוף|פרגיות|עוף טחון|בשר בקר טחון|פילה סלמון|פילה דג לבן|שרימפס/.test(name) &&
      unit === 'גרם'
    ) {
      proteinGramsTotal += (amt / 100) * 22;
    } else if (/כרעיים|שוקי עוף/.test(name) && unit === 'גרם') {
      // bone-in ~14g protein per 100g raw
      proteinGramsTotal += (amt / 100) * 14;
    } else if (name === 'טונה משומרת' && unit === 'קופסאות') {
      proteinGramsTotal += amt * 26;
    } else if (name === 'ביצים' && unit === 'יח׳') {
      proteinGramsTotal += amt * 6.5;
    } else if (name === 'טופו' && unit === 'גרם') {
      proteinGramsTotal += (amt / 100) * 14;
    } else if (name === 'קוטג׳' && unit === 'גרם') {
      proteinGramsTotal += (amt / 100) * 11;
    } else if (name === 'גבינת חלומי' && unit === 'גרם') {
      proteinGramsTotal += (amt / 100) * 22;
    } else if (name === 'גבינה צהובה' && unit === 'גרם') {
      proteinGramsTotal += (amt / 100) * 24;
    } else if (name === 'גבינה בולגרית' && unit === 'גרם') {
      proteinGramsTotal += (amt / 100) * 14;
    } else if (name === 'גבינה לבנה' && unit === 'גרם') {
      proteinGramsTotal += (amt / 100) * 9;
    } else if (name === 'יוגורט' && unit === 'גרם') {
      proteinGramsTotal += (amt / 100) * 6;
    } else if (/עדשים/.test(name) && unit === 'כוסות') {
      proteinGramsTotal += amt * 36; // dry cup of lentils
    } else if (/גרגירי חומוס|שעועית/.test(name) && unit === 'כוסות') {
      proteinGramsTotal += amt * 15; // cooked cup
    } else if (name === 'קינואה' && unit === 'כוסות') {
      proteinGramsTotal += amt * 24; // dry cup
    } else if (name === 'חמאת בוטנים' && unit === 'כפות') {
      proteinGramsTotal += amt * 4;
    }
  }

  return proteinGramsTotal / baseServings >= 20;
}

/**
 * Returns true if the recipe contains any CORE (non-optional) ingredient
 * that the user marked as disliked ("לא אוהבת").
 * Optional ingredients that are disliked do NOT block the recipe — they are auto-removed!
 */
export function recipeConflictsWithDislikes(recipe, dislikedSet) {
  if (!dislikedSet || dislikedSet.size === 0) return false;
  return recipe.ingredients.some((ing) => {
    if (ing.optional) return false;
    return dislikedSet.has(getIngredientKey(ing.name));
  });
}

/**
 * Computes which optional ingredient keys are excluded for a recipe,
 * combining user's manual X removals and global disliked optional items.
 */
export function getExcludedOptionalKeys(recipe, manualExcluded = [], dislikedSet = new Set()) {
  const manualSet = new Set((manualExcluded || []).map((k) => getIngredientKey(k)));
  const excluded = new Set();

  for (const ing of recipe.ingredients) {
    if (!ing.optional) continue;
    const key = getIngredientKey(ing.name);
    if (manualSet.has(key) || (dislikedSet && dislikedSet.has(key))) {
      excluded.add(key);
    }
  }
  return excluded;
}

/**
 * Filters & ranks recipes based on what the user has in their pantry ("מה יש לי בבית"),
 * automatically respecting global disliked ingredients.
 */
export function rankRecipesByPantry(recipes, pantryItems, dislikedItems = []) {
  const pantrySet = buildPantrySet(pantryItems);
  const dislikedSet = buildDislikedSet(dislikedItems);

  return recipes
    .filter((recipe) => !recipeConflictsWithDislikes(recipe, dislikedSet))
    .map((recipe) => {
      const have = [];
      const missing = [];

      for (const ing of recipe.ingredients) {
        const key = getIngredientKey(ing.name);
        // Skip optional ingredients that user dislikes
        if (ing.optional && dislikedSet.has(key)) continue;

        if (isIngredientInPantry(ing.name, pantrySet)) {
          have.push(ing);
        } else {
          missing.push(ing);
        }
      }

      const total = have.length + missing.length || 1;
      const matchRatio = have.length / total;

      return {
        recipe,
        have,
        missing,
        matchCount: have.length,
        missingCount: missing.length,
        matchPercent: Math.round(matchRatio * 100),
      };
    })
    .sort((a, b) => {
      if (b.matchPercent !== a.matchPercent) return b.matchPercent - a.matchPercent;
      if (a.missingCount !== b.missingCount) return a.missingCount - b.missingCount;
      return a.recipe.prepMinutes - b.recipe.prepMinutes;
    });
}

/**
 * Normalizes unit to base unit before merging quantities.
 */
function toBaseUnit(amount, unit) {
  if (unit === 'ק"ג') return { amount: amount * 1000, unit: 'גרם' };
  if (unit === 'ליטר') return { amount: amount * 1000, unit: 'מ"ל' };
  return { amount, unit: unit || 'יח׳' };
}

/**
 * Builds the complete smart shopping list from:
 * - ALL Weekly menu recipes (auto-merged & scaled by servings)
 * - Respects removed OPTIONAL ingredients (per slot / per recipe / global dislikes)
 * - Pantry items ("כבר בבית")
 * - Checked & dismissed state
 * - Manual shopping items
 */
export function buildShoppingList(state, recipesById) {
  const pantrySet = buildPantrySet(state.pantryItems);
  const dislikedSet = buildDislikedSet(state.dislikedIngredients);
  const aggregated = new Map();
  const seenBatchIds = new Set();
  let plannedMealsCount = 0;
  let uniqueCookingBatches = 0;

  for (const [, entry] of Object.entries(state.weeklyMenu || {})) {
    if (!entry || !entry.recipeId) continue;
    const recipe = recipesById[entry.recipeId];
    if (!recipe) continue;

    plannedMealsCount += 1;

    // If this meal shares a single cooking batch with another day/slot
    // (e.g., cooking 4 servings on Tuesday that also covers Wednesday lunch),
    // count its ingredients ONLY ONCE in the shopping list!
    if (entry.batchId) {
      if (seenBatchIds.has(entry.batchId)) continue;
      seenBatchIds.add(entry.batchId);
    }

    uniqueCookingBatches += 1;
    const servings = entry.servings || recipe.servings || 2;
    const scaled = scaleRecipeIngredients(recipe, servings);
    const manualExcluded =
      Array.isArray(entry.excludedIngredients)
        ? entry.excludedIngredients
        : state.recipeExcludedOptional?.[recipe.id] || [];
    const excludedSet = getExcludedOptionalKeys(recipe, manualExcluded, dislikedSet);

    for (const ing of scaled) {
      // Skip removed optional ingredients!
      if (ing.optional && excludedSet.has(ing.key)) continue;

      const key = ing.key;
      const base = toBaseUnit(ing.scaledAmount, ing.unit);

      if (!aggregated.has(key)) {
        aggregated.set(key, {
          id: `auto:${key}`,
          key,
          name: ing.canonicalName,
          category: ing.category || 'other',
          unitsMap: new Map(),
          sources: new Set(),
          isManual: false,
        });
      }

      const bucket = aggregated.get(key);
      bucket.sources.add(recipe.title);
      const prevAmt = bucket.unitsMap.get(base.unit) || 0;
      bucket.unitsMap.set(base.unit, prevAmt + base.amount);
    }
  }

  const activeAutoItems = [];
  const atHomeItems = [];
  const dismissedItems = [];

  for (const bucket of aggregated.values()) {
    const qtyParts = [];
    for (const [unit, totalAmt] of bucket.unitsMap.entries()) {
      qtyParts.push(formatQuantityWithUnit(totalAmt, unit));
    }
    const amountText = qtyParts.join(' + ');
    const sourcesList = Array.from(bucket.sources);
    const menuSignature = `${amountText}|${sourcesList.length}`;

    const item = {
      id: bucket.id,
      key: bucket.key,
      name: bucket.name,
      category: bucket.category,
      amountText,
      sources: sourcesList,
      isManual: false,
      menuSignature,
      checked: Boolean(state.checkedAutoItems?.[bucket.key]),
    };

    if (pantrySet.has(bucket.key)) {
      atHomeItems.push(item);
    } else if (state.dismissedAutoItems?.[bucket.key] === menuSignature) {
      dismissedItems.push(item);
    } else {
      activeAutoItems.push(item);
    }
  }

  const manualItems = (state.manualShoppingItems || []).map((m) => ({
    ...m,
    key: getIngredientKey(m.name),
    sources: [],
    isManual: true,
  }));

  const allActive = [...activeAutoItems, ...manualItems];

  // Group by supermarket category in display order
  const groups = SUPERMARKET_CATEGORIES.map((cat) => {
    const items = allActive
      .filter((item) => (item.category || 'other') === cat.id)
      .sort((a, b) => {
        // Keep unchecked items above checked items for easy supermarket scanning
        if (a.checked !== b.checked) return a.checked ? 1 : -1;
        return a.name.localeCompare(b.name, 'he');
      });
    return {
      ...cat,
      items,
    };
  }).filter((g) => g.items.length > 0);

  const totalActive = allActive.length;
  const checkedCount = allActive.filter((i) => i.checked).length;
  const remainingCount = totalActive - checkedCount;

  return {
    groups,
    allActive,
    atHomeItems: atHomeItems.sort((a, b) => a.name.localeCompare(b.name, 'he')),
    dismissedItems,
    plannedMealsCount,
    uniqueCookingBatches,
    totalActive,
    checkedCount,
    remainingCount,
  };
}

/**
 * Collects all unique canonical ingredient names across the entire recipe database
 * for autocomplete in "מה יש לי בבית".
 */
export function getAllKnownIngredients(recipes) {
  const set = new Set();
  for (const r of recipes) {
    for (const ing of r.ingredients) {
      set.add(normalizeIngredientName(ing.name));
    }
  }
  return Array.from(set).sort((a, b) => a.localeCompare(b, 'he'));
}
