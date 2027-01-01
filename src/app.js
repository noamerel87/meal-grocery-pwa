import {
  SUPERMARKET_CATEGORIES,
  WEEKDAYS,
  MEAL_SLOTS,
  QUICK_PANTRY_SUGGESTIONS,
  FILTER_OPTIONS,
  COMMON_DISLIKE_SUGGESTIONS,
} from './data/categories.js';
import { RECIPES } from './data/recipes.js';
import { createStorageRepository, createDefaultState } from './services/storage.js';
import {
  normalizeIngredientName,
  getIngredientKey,
  scaleRecipeIngredients,
  buildPantrySet,
  buildDislikedSet,
  isHighProteinRecipe,
  recipeConflictsWithDislikes,
  getExcludedOptionalKeys,
  rankRecipesByPantry,
  buildShoppingList,
  getAllKnownIngredients,
} from './utils/ingredients.js';
import { formatShoppingListForWhatsApp, copyTextToClipboard } from './utils/whatsapp.js';

// ============================================================================
// Delicate Botanical & Culinary SVG Icons
// ============================================================================

const ICONS = {
  sun: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>`,
  moon: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>`,
  clock: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>`,
  spark: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.6 5.2L19 10l-5.4 1.8L12 17l-1.6-5.2L5 10l5.4-1.8L12 3z"/></svg>`,
  refresh: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>`,
  swap: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/></svg>`,
  close: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`,
  home: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>`,
  copy: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`,
  check: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`,
  leaf: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"/><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/></svg>`,
  basket: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>`,
  botanicalWatermark: `<svg viewBox="0 0 160 160" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M26 138 C52 104 82 68 134 24"/><path d="M64 96 C46 78 46 54 70 46 C78 68 78 82 64 96 Z"/><path d="M88 70 C74 52 78 30 102 26 C106 46 102 60 88 70 Z"/><path d="M74 88 C94 86 116 96 122 118 C98 118 82 106 74 88 Z"/><path d="M100 62 C118 62 136 72 138 92 C118 90 106 78 100 62 Z"/></svg>`,
};

// Cohesive sage / clay / oat gradient tints per recipe diet
function getRecipeHeroStyle(recipe) {
  if (recipe.dietTags.includes('meat')) {
    return {
      bg: 'linear-gradient(145deg, #FAF3EE 0%, #F2E4DB 100%)',
      swatch: '#C2896E',
    };
  }
  if (recipe.dietTags.includes('dairy')) {
    return {
      bg: 'linear-gradient(145deg, #FAF6EE 0%, #F1E9D9 100%)',
      swatch: '#BFA988',
    };
  }
  return {
    bg: 'linear-gradient(145deg, #F3F6F0 0%, #E7EDE2 100%)',
    swatch: '#687A5E',
  };
}

// ============================================================================
// Setup & State
// ============================================================================

const repo = createStorageRepository();
let state = createDefaultState();

function getAllRecipes() {
  return [...(state.customRecipes || []), ...RECIPES];
}

function getRecipesById() {
  return Object.fromEntries(getAllRecipes().map((r) => [r.id, r]));
}

function getKnownIngredients() {
  return getAllKnownIngredients(getAllRecipes());
}

// Ephemeral UI state (not persisted)
const ui = {
  activeTab: 'suggest', // 'suggest' | 'menu' | 'shopping'
  suggestedLunchId: null,
  suggestedDinnerId: null,
  suggestedSingleId: null,
  seenSuggestionIds: new Set(),
  servingsOverride: {},
  showAllMatching: false,
  browseSearch: '',
  showAtHomeList: false,
  selectedMenuDay: 'all', // 'all' or weekday id ('sun'..'sat')
  modal: null,
  toastTimer: null,
};

// DOM References
const mainEl = document.getElementById('main-content');
const modalRoot = document.getElementById('modal-root');
const toastEl = document.getElementById('toast');
const iosBannerEl = document.getElementById('ios-banner');
const headerSubtitleEl = document.getElementById('header-subtitle');
const badgeMenuEl = document.getElementById('badge-menu');
const badgeShoppingEl = document.getElementById('badge-shopping');
const badgeDislikesEl = document.getElementById('badge-dislikes');
const btnOpenDislikesEl = document.getElementById('btn-open-dislikes');

// ============================================================================
// Helpers
// ============================================================================

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function getTodayWeekdayId() {
  const jsDay = new Date().getDay();
  return WEEKDAYS.find((d) => d.jsDay === jsDay)?.id || 'sun';
}

function getSlotKey(dayId, slotId) {
  return `${dayId}_${slotId}`;
}

const DEFAULT_SERVINGS = 4;

function getServingsForRecipe(recipeId) {
  return ui.servingsOverride[recipeId] || DEFAULT_SERVINGS;
}

function getDietLabel(tag) {
  switch (tag) {
    case 'meat':
      return { text: 'בשרי / עוף', cls: 'badge-rose' };
    case 'dairy':
      return { text: 'חלבי', cls: 'badge-sky' };
    case 'vegetarian':
      return { text: 'צמחוני', cls: 'badge-sage' };
    default:
      return { text: tag, cls: 'badge-neutral' };
  }
}

function getMealTypeLabel(mealType) {
  if (mealType === 'lunch') return 'צהריים';
  if (mealType === 'dinner') return 'ערב';
  return 'צהריים / ערב';
}

function showToast(message) {
  toastEl.textContent = message;
  toastEl.classList.remove('hidden');
  clearTimeout(ui.toastTimer);
  ui.toastTimer = setTimeout(() => {
    toastEl.classList.add('hidden');
  }, 2600);
}

async function persistAndRender(skipMainRender = false) {
  await repo.save(state);
  updateBadges();
  if (!skipMainRender) {
    renderMain();
  }
  if (ui.modal) {
    renderModal();
  }
}

function updateBadges() {
  const plannedCount = Object.keys(state.weeklyMenu || {}).length;
  if (plannedCount > 0) {
    badgeMenuEl.textContent = String(plannedCount);
    badgeMenuEl.classList.remove('hidden');
  } else {
    badgeMenuEl.classList.add('hidden');
  }

  const shopping = buildShoppingList(state, getRecipesById());
  if (shopping.remainingCount > 0) {
    badgeShoppingEl.textContent = String(shopping.remainingCount);
    badgeShoppingEl.classList.remove('hidden');
  } else {
    badgeShoppingEl.classList.add('hidden');
  }

  const dislikeCount = (state.dislikedIngredients || []).length;
  if (badgeDislikesEl && btnOpenDislikesEl) {
    if (dislikeCount > 0) {
      badgeDislikesEl.textContent = String(dislikeCount);
      badgeDislikesEl.classList.remove('hidden');
      btnOpenDislikesEl.classList.add('has-items');
    } else {
      badgeDislikesEl.classList.add('hidden');
      btnOpenDislikesEl.classList.remove('has-items');
    }
  }
}

// ============================================================================
// Filtering & Suggestion Logic
// ============================================================================

function getFilteredRecipes(mealTypeOverride = null) {
  const mealType = mealTypeOverride || state.preferences.mealType || 'both';
  const filters = state.preferences.filters || [];
  const wantsQuick = filters.includes('quick');
  const wantsHighProtein = filters.includes('highProtein');
  const dietFilters = filters.filter((f) => f !== 'quick' && f !== 'highProtein');
  const dislikedSet = buildDislikedSet(state.dislikedIngredients);

  return getAllRecipes().filter((recipe) => {
    if (recipeConflictsWithDislikes(recipe, dislikedSet)) {
      return false;
    }
    if (mealType !== 'both' && !recipe.mealTypes.includes(mealType)) {
      return false;
    }
    if (wantsQuick && recipe.prepMinutes > 25) {
      return false;
    }
    if (wantsHighProtein && !isHighProteinRecipe(recipe)) {
      return false;
    }
    if (dietFilters.length > 0) {
      const hasDiet = dietFilters.some((tag) => recipe.dietTags.includes(tag));
      if (!hasDiet) return false;
    }
    return true;
  });
}

function pickRandomRecipe(pool, excludeIds = []) {
  if (!pool.length) return null;
  const excludeSet = new Set(excludeIds.filter(Boolean));
  const fresh = pool.filter((r) => !excludeSet.has(r.id) && !ui.seenSuggestionIds.has(r.id));
  if (fresh.length > 0) {
    const picked = fresh[Math.floor(Math.random() * fresh.length)];
    ui.seenSuggestionIds.add(picked.id);
    return picked;
  }

  pool.forEach((r) => ui.seenSuggestionIds.delete(r.id));
  const fallback = pool.filter((r) => !excludeSet.has(r.id));
  const candidates = fallback.length > 0 ? fallback : pool;
  const picked = candidates[Math.floor(Math.random() * candidates.length)];
  ui.seenSuggestionIds.add(picked.id);
  return picked;
}

function runSuggestion(target = 'all') {
  const mealType = state.preferences.mealType || 'both';

  if (mealType === 'both') {
    const lunchPool = getFilteredRecipes('lunch');
    const dinnerPool = getFilteredRecipes('dinner');

    if (target === 'all' || target === 'lunch') {
      const pickedLunch = pickRandomRecipe(lunchPool, [ui.suggestedLunchId, ui.suggestedDinnerId]);
      ui.suggestedLunchId = pickedLunch ? pickedLunch.id : null;
    }
    if (target === 'all' || target === 'dinner') {
      const pickedDinner = pickRandomRecipe(dinnerPool, [ui.suggestedDinnerId, ui.suggestedLunchId]);
      ui.suggestedDinnerId = pickedDinner ? pickedDinner.id : null;
    }
    ui.suggestedSingleId = null;
  } else {
    const pool = getFilteredRecipes(mealType);
    const picked = pickRandomRecipe(pool, [ui.suggestedSingleId]);
    ui.suggestedSingleId = picked ? picked.id : null;
    ui.suggestedLunchId = null;
    ui.suggestedDinnerId = null;
  }

  renderMain();
}

// ============================================================================
// Pantry Mutations
// ============================================================================

function togglePantryItem(rawName) {
  const canonical = normalizeIngredientName(rawName);
  if (!canonical) return false;
  const key = getIngredientKey(canonical);
  const idx = state.pantryItems.findIndex((item) => getIngredientKey(item) === key);

  if (idx >= 0) {
    state.pantryItems.splice(idx, 1);
    return false;
  }
  state.pantryItems.push(canonical);
  return true;
}

function addPantryItem(rawName) {
  const canonical = normalizeIngredientName(rawName);
  if (!canonical) return false;
  const key = getIngredientKey(canonical);
  const exists = state.pantryItems.some((item) => getIngredientKey(item) === key);
  if (!exists) {
    state.pantryItems.push(canonical);
    return true;
  }
  return false;
}

function toggleDislikedItem(rawName) {
  const canonical = normalizeIngredientName(rawName);
  if (!canonical) return false;
  const key = getIngredientKey(canonical);
  const list = state.dislikedIngredients || [];
  const idx = list.findIndex((item) => getIngredientKey(item) === key);
  if (idx >= 0) {
    list.splice(idx, 1);
    state.dislikedIngredients = list;
    return false;
  }
  state.dislikedIngredients = [...list, canonical];
  return true;
}

function addDislikedItem(rawName) {
  const canonical = normalizeIngredientName(rawName);
  if (!canonical) return false;
  const key = getIngredientKey(canonical);
  const list = state.dislikedIngredients || [];
  if (list.some((item) => getIngredientKey(item) === key)) return false;
  state.dislikedIngredients = [...list, canonical];
  return true;
}

function getManualExcludedForContext(recipeId, editingSlotKey = null) {
  if (editingSlotKey && state.weeklyMenu?.[editingSlotKey]) {
    const entry = state.weeklyMenu[editingSlotKey];
    if (Array.isArray(entry.excludedIngredients)) {
      return entry.excludedIngredients;
    }
  }
  return state.recipeExcludedOptional?.[recipeId] || [];
}

// ============================================================================
// Editorial Recipe Card Component (Inline & Modal)
// ============================================================================

function renderRecipeCardHtml(recipe, options = {}) {
  const {
    slotHeader = '',
    slotIcon = '',
    showAnotherBtn = false,
    anotherTarget = 'all',
    isModal = false,
    editingSlotKey = null,
  } = options;

  const servings = getServingsForRecipe(recipe.id);
  const baseServings = recipe.servings || 2;
  const multiplier = Math.round((servings / baseServings) * 100) / 100;
  const scaledIngredients = scaleRecipeIngredients(recipe, servings);
  const pantrySet = buildPantrySet(state.pantryItems);
  const dislikedSet = buildDislikedSet(state.dislikedIngredients);
  const manualExcluded = getManualExcludedForContext(recipe.id, editingSlotKey);
  const excludedSet = getExcludedOptionalKeys(recipe, manualExcluded, dislikedSet);
  const heroStyle = getRecipeHeroStyle(recipe);

  const dietBadges = recipe.dietTags
    .map((t) => {
      const info = getDietLabel(t);
      return `<span class="badge ${info.cls}">${info.text}</span>`;
    })
    .join('');

  const quickBadge =
    recipe.prepMinutes <= 25
      ? `<span class="badge badge-butter">מהיר להכנה</span>`
      : '';

  const proteinBadge = isHighProteinRecipe(recipe)
    ? `<span class="badge badge-sage">הרבה חלבון</span>`
    : '';

  const multiplierNote =
    multiplier !== 1
      ? `כמויות מותאמות ל-${servings} מנות (×${multiplier})`
      : `לפי המתכון המקורי (${baseServings} מנות)`;

  const activeIngredientsCount = scaledIngredients.filter(
    (ing) => !(ing.optional && excludedSet.has(ing.key))
  ).length;
  const hasOptionalIngredients = scaledIngredients.some((ing) => ing.optional);

  const ingredientsHtml = scaledIngredients
    .map((ing) => {
      const inHome = pantrySet.has(ing.key);
      const isOptional = Boolean(ing.optional);
      const isExcluded = isOptional && excludedSet.has(ing.key);
      const autoDisliked = isOptional && dislikedSet.has(ing.key);

      let controlsHtml = '';
      if (isExcluded) {
        controlsHtml = autoDisliked
          ? `<span class="ing-optional-tag">הוסר (לא אוהבת)</span>`
          : `<button
               type="button"
               class="ing-restore-btn"
               data-action="toggle-optional-ing"
               data-recipe-id="${recipe.id}"
               data-key="${escapeHtml(ing.key)}"
               data-slot-key="${editingSlotKey || ''}"
             >החזר</button>`;
      } else {
        controlsHtml = `
          <span class="ing-qty">${escapeHtml(ing.formattedQty)}</span>
          <button
            type="button"
            class="ing-home-toggle ${inHome ? 'active' : ''}"
            data-action="toggle-pantry"
            data-name="${escapeHtml(ing.canonicalName)}"
            title="סמן שיש בבית"
          >
            ${inHome ? 'יש בבית ✓' : 'יש בבית'}
          </button>
          ${
            isOptional
              ? `<button
                   type="button"
                   class="ing-remove-btn"
                   data-action="toggle-optional-ing"
                   data-recipe-id="${recipe.id}"
                   data-key="${escapeHtml(ing.key)}"
                   data-slot-key="${editingSlotKey || ''}"
                   title="הסר רכיב לא עיקרי מהמתכון ומהקניות"
                   aria-label="הסר ${escapeHtml(ing.canonicalName)}"
                 >${ICONS.close}</button>`
              : ''
          }
        `;
      }

      return `
        <li class="ing-row ${isExcluded ? 'excluded' : inHome ? 'in-pantry' : ''}">
          <div class="ing-name-wrap">
            <span class="ing-dot" aria-hidden="true"></span>
            <span class="ing-name">${escapeHtml(ing.canonicalName)}</span>
            ${isOptional && !isExcluded ? `<span class="ing-optional-tag">אפשר לוותר</span>` : ''}
          </div>
          <div class="ing-right">
            ${controlsHtml}
          </div>
        </li>
      `;
    })
    .join('');

  const stepsHtml = recipe.steps
    .map(
      (step, i) => `
      <li class="step-item">
        <span class="step-num">${i + 1}</span>
        <span>${escapeHtml(step)}</span>
      </li>
    `
    )
    .join('');

  const primaryActionBtn = editingSlotKey
    ? `<button type="button" class="btn btn-primary" data-action="update-slot-servings" data-slot-key="${editingSlotKey}" data-recipe-id="${recipe.id}">
        שמור מספר מנות (${servings})
       </button>`
    : `<button type="button" class="btn btn-primary" data-action="open-add-to-menu" data-recipe-id="${recipe.id}">
        + הוסף לתפריט
       </button>`;

  const anotherBtn = showAnotherBtn
    ? `<button type="button" class="btn btn-secondary" data-action="suggest-another" data-target="${anotherTarget}">
         ${ICONS.refresh}
         <span>הצע אחר</span>
       </button>`
    : '';

  return `
    <article class="recipe-card ${isModal ? 'recipe-card-modal' : ''}">
      <div class="recipe-card-hero" style="background: ${heroStyle.bg};">
        <div class="recipe-hero-pattern" aria-hidden="true">${ICONS.botanicalWatermark}</div>
        ${
          slotHeader
            ? `<div class="recipe-slot-kicker">${slotIcon}<span>${slotHeader}</span></div>`
            : ''
        }
        <div class="recipe-hero-top">
          <div>
            <h2 class="recipe-title">${escapeHtml(recipe.title)}</h2>
            <p class="recipe-desc">${escapeHtml(recipe.description)}</p>
          </div>
        </div>
        <div class="recipe-meta-row">
          <span class="badge badge-neutral">${ICONS.clock} ${recipe.prepMinutes} דקות</span>
          ${quickBadge}
          ${proteinBadge}
          ${dietBadges}
        </div>
      </div>

      <div class="recipe-body">
        <!-- Servings Multiplier -->
        <div class="servings-bar">
          <div class="servings-label">
            <strong>כמות מנות</strong>
            <span>${multiplierNote}</span>
          </div>
          <div class="stepper" role="group" aria-label="שינוי מספר מנות">
            <button type="button" class="stepper-btn" data-action="servings-dec" data-recipe-id="${recipe.id}" aria-label="הפחת מנה">−</button>
            <span class="stepper-value">${servings}</span>
            <button type="button" class="stepper-btn" data-action="servings-inc" data-recipe-id="${recipe.id}" aria-label="הוסף מנה">+</button>
          </div>
        </div>

        <!-- Ingredients -->
        <div>
          <div class="section-header" style="margin-bottom: 10px;">
            <h3 class="section-title">מצרכים (${activeIngredientsCount})</h3>
            <span class="section-subtitle">${hasOptionalIngredients ? 'לחצו ✕ להסרת רכיבים לא עיקריים' : 'סמנו מה כבר במזווה'}</span>
          </div>
          <ul class="ing-list">${ingredientsHtml}</ul>
        </div>

        <div class="divider"></div>

        <!-- Short Prep Steps -->
        <div>
          <div class="section-header" style="margin-bottom: 12px;">
            <h3 class="section-title">אופן ההכנה</h3>
          </div>
          <ol class="steps-list">${stepsHtml}</ol>
        </div>

        <!-- Actions -->
        <div class="btn-row">
          ${primaryActionBtn}
          ${anotherBtn}
        </div>
        ${
          recipe.isCustom
            ? `<div style="text-align:center;"><button type="button" class="link-btn" style="color:var(--blush-dark);" data-action="delete-custom-recipe" data-recipe-id="${recipe.id}">מחק מתכון אישי זה</button></div>`
            : ''
        }
      </div>
    </article>
  `;
}

function filterBrowseList(recipes, query) {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return recipes;
  return recipes.filter((r) => {
    if (r.title.toLowerCase().includes(q)) return true;
    if ((r.description || '').toLowerCase().includes(q)) return true;
    return r.ingredients.some((i) => normalizeIngredientName(i.name).toLowerCase().includes(q));
  });
}

function renderBrowseCardsHtml(recipes) {
  if (!recipes.length) {
    return `<div class="card-soft" style="text-align:center; color:var(--text-secondary); font-size:0.88rem;">לא נמצאו מתכונים התואמים לחיפוש</div>`;
  }
  return recipes
    .map((r) => {
      const diets = r.dietTags.map((t) => getDietLabel(t).text).join(' · ');
      const swatch = getRecipeHeroStyle(r).swatch;
      return `
        <button type="button" class="mini-recipe-card" data-action="open-recipe" data-recipe-id="${r.id}">
          <span class="mini-swatch" style="background:${swatch}" aria-hidden="true"></span>
          <div class="mini-info">
            <p class="mini-title">${escapeHtml(r.title)}${r.isCustom ? ' <span class="badge badge-sage" style="font-size:0.68rem;">אישי</span>' : ''}</p>
            <div class="mini-meta">
              <span>${r.prepMinutes} דק׳</span>
              <span>·</span>
              <span>${r.mealTypes.map(getMealTypeLabel).join(' / ')}</span>
              ${diets ? `<span>·</span><span>${diets}</span>` : ''}
            </div>
          </div>
          <span style="color: var(--text-muted); font-size: 1.2rem;">‹</span>
        </button>
      `;
    })
    .join('');
}

function guessIngredientCategory(name) {
  const n = normalizeIngredientName(name);
  // Look up existing category in built-in recipes first
  for (const r of RECIPES) {
    for (const ing of r.ingredients) {
      if (normalizeIngredientName(ing.name) === n) return ing.category;
    }
  }
  if (/עוף|בשר|פרגית|סלמון|דג|הודו|בקר|קבב/.test(n)) return 'meat';
  if (/גבינה|חלב|שמנת|חמאה|קוטג|יוגורט|ביצ|טופו/.test(n)) return 'dairy';
  if (/לחם|פית|טורט|לחמני|חלה/.test(n)) return 'bakery';
  if (/עגבני|מלפפו|בצל|שום|גזר|קישוא|פלפל|בטטה|תפוח|חסה|ברוקולי|כרובית|תרד|חציל|לימון|אבוקדו|פטריות|כרוב|פטרוזיליה/.test(n)) return 'produce';
  if (/רסק|רוטב|סויה|טריאקי|טחינה|שמן|דבש|סילאן|זיתים|טונה|תירס|פסטו|קוקוס/.test(n)) return 'canned';
  if (/פסטה|אורז|קמח|פתיתים|עדשים|קינואה|קוסקוס|נודלס|אטריות|פירורי/.test(n)) return 'pantry';
  return 'other';
}

function parseIngredientLines(rawText) {
  const knownUnits = ['גרם', 'ק"ג', 'מ"ל', 'ליטר', 'כוסות', 'כוס', 'כפות', 'כף', 'כפיות', 'כפית', 'קופסאות', 'קופסה', 'חבילה', 'פרוסות', 'יח׳'];
  return rawText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const m = line.match(/^(\d+(?:[.,]\d+)?)\s+(.*)$/);
      let amount = 1;
      let rest = line;
      if (m) {
        amount = parseFloat(m[1].replace(',', '.')) || 1;
        rest = m[2].trim();
      }
      let unit = 'יח׳';
      for (const u of knownUnits) {
        if (rest.startsWith(`${u} `)) {
          unit = u === 'כוס' ? 'כוסות' : u === 'כף' ? 'כפות' : u === 'קופסה' ? 'קופסאות' : u;
          rest = rest.slice(u.length).trim();
          break;
        }
      }
      const name = normalizeIngredientName(rest || line);
      return {
        name,
        amount,
        unit,
        category: guessIngredientCategory(name),
      };
    });
}

// ============================================================================
// Screen 1: "הצעות למה לאכול"
// ============================================================================

function renderSuggestScreen() {
  const mode = state.preferences.suggestMode || 'suggest';
  const pantryCount = state.pantryItems.length;

  const intro = `
    <div class="screen-intro">
      <span class="screen-kicker">השראה יומית למטבח</span>
      <h2 class="screen-headline">${mode === 'pantry' ? 'מה אפשר להכין ממה שיש בבית' : 'מה מתחשק לבשל היום?'}</h2>
    </div>
  `;

  const modeSwitcher = `
    <div class="segmented" role="tablist" aria-label="מצב הצעות">
      <button
        type="button"
        class="segmented-btn ${mode === 'suggest' ? 'active' : ''}"
        data-action="set-suggest-mode"
        data-mode="suggest"
        role="tab"
        aria-selected="${mode === 'suggest'}"
      >
        ${ICONS.spark}
        <span>הצע לי ארוחה</span>
      </button>
      <button
        type="button"
        class="segmented-btn ${mode === 'pantry' ? 'active' : ''}"
        data-action="set-suggest-mode"
        data-mode="pantry"
        role="tab"
        aria-selected="${mode === 'pantry'}"
      >
        ${ICONS.leaf}
        <span>מה יש לי בבית</span>
        ${pantryCount > 0 ? `<span class="pill-count">${pantryCount}</span>` : ''}
      </button>
    </div>
  `;

  const dislikedCount = (state.dislikedIngredients || []).length;
  const dislikeBanner =
    dislikedCount > 0
      ? `
        <div class="dislike-banner-inline">
          <span>מסננים אוטומטית לפי <strong>${dislikedCount}</strong> דברים שאת לא אוהבת</span>
          <button type="button" class="link-btn" style="color:var(--blush-dark);" data-action="open-dislikes">עריכה</button>
        </div>
      `
      : '';

  if (mode === 'pantry') {
    return `${intro}${modeSwitcher}${dislikeBanner}${renderPantryMode()}`;
  }
  return `${intro}${modeSwitcher}${dislikeBanner}${renderClassicSuggestMode()}`;
}

function renderClassicSuggestMode() {
  const mealType = state.preferences.mealType || 'both';
  const activeFilters = state.preferences.filters || [];
  const matchingRecipes = getFilteredRecipes();

  const filterChipsHtml = FILTER_OPTIONS.map((opt) => {
    const isActive = activeFilters.includes(opt.id);
    const toneClass =
      opt.id === 'quick'
        ? 'chip-butter'
        : opt.id === 'meat'
          ? 'chip-peach'
          : opt.id === 'dairy'
            ? 'chip-sky'
            : '';
    return `
      <button
        type="button"
        class="chip ${toneClass} ${isActive ? 'active' : ''}"
        data-action="toggle-filter"
        data-filter="${opt.id}"
        aria-pressed="${isActive}"
      >
        <span>${opt.shortLabel}</span>
      </button>
    `;
  }).join('');

  const recipesMap = getRecipesById();
  let resultHtml = '';
  if (mealType === 'both') {
    const lunchRecipe = ui.suggestedLunchId ? recipesMap[ui.suggestedLunchId] : null;
    const dinnerRecipe = ui.suggestedDinnerId ? recipesMap[ui.suggestedDinnerId] : null;

    if (lunchRecipe || dinnerRecipe) {
      resultHtml = `
        <div class="suggest-result-stack">
          ${lunchRecipe ? renderRecipeCardHtml(lunchRecipe, { slotHeader: 'הצעה לצהריים', slotIcon: ICONS.sun, showAnotherBtn: true, anotherTarget: 'lunch' }) : ''}
          ${dinnerRecipe ? renderRecipeCardHtml(dinnerRecipe, { slotHeader: 'הצעה לערב', slotIcon: ICONS.moon, showAnotherBtn: true, anotherTarget: 'dinner' }) : ''}
        </div>
      `;
    }
  } else {
    const singleRecipe = ui.suggestedSingleId ? recipesMap[ui.suggestedSingleId] : null;
    if (singleRecipe) {
      const slotHeader = mealType === 'lunch' ? 'הצעה לצהריים' : 'הצעה לערב';
      const slotIcon = mealType === 'lunch' ? ICONS.sun : ICONS.moon;
      resultHtml = renderRecipeCardHtml(singleRecipe, {
        slotHeader,
        slotIcon,
        showAnotherBtn: true,
        anotherTarget: 'all',
      });
    }
  }

  if (!resultHtml && matchingRecipes.length === 0) {
    resultHtml = `
      <div class="card empty-state">
        <div class="empty-icon-circle">${ICONS.leaf}</div>
        <h3 class="empty-title">לא נמצאו מתכונים בשילוב הזה</h3>
        <p class="empty-desc">נסו להסיר חלק מהפילטרים או להרחיב לסוגי ארוחות נוספים.</p>
        <button type="button" class="btn btn-ghost btn-sm" data-action="clear-filters">איפוס פילטרים</button>
      </div>
    `;
  }

  const browseList = filterBrowseList(matchingRecipes, ui.browseSearch);
  const browseCardsHtml = renderBrowseCardsHtml(browseList);

  return `
    <section class="card suggest-controls" aria-label="בחירת סוג ארוחה ופילטרים">
      <div class="control-group">
        <span class="control-label">סוג ארוחה</span>
        <div class="segmented">
          <button type="button" class="segmented-btn ${mealType === 'lunch' ? 'active' : ''}" data-action="set-meal-type" data-meal-type="lunch">${ICONS.sun} צהריים</button>
          <button type="button" class="segmented-btn ${mealType === 'dinner' ? 'active' : ''}" data-action="set-meal-type" data-meal-type="dinner">${ICONS.moon} ערב</button>
          <button type="button" class="segmented-btn ${mealType === 'both' ? 'active' : ''}" data-action="set-meal-type" data-meal-type="both">שניהם</button>
        </div>
      </div>

      <div class="control-group">
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <span class="control-label">סגנון ותזונה</span>
          ${
            activeFilters.length > 0
              ? `<button type="button" class="link-btn" data-action="clear-filters">איפוס</button>`
              : ''
          }
        </div>
        <div class="chips-wrap">${filterChipsHtml}</div>
      </div>

      <div class="btn-row">
        <button
          type="button"
          class="btn btn-primary"
          data-action="suggest-meal"
          ${matchingRecipes.length === 0 ? 'disabled' : ''}
        >
          ${ICONS.spark}
          <span>הצע לי ארוחה</span>
        </button>
        ${
          resultHtml && matchingRecipes.length > 1
            ? `<button type="button" class="btn btn-secondary" data-action="suggest-another" data-target="all">${ICONS.refresh}<span>הצע אחר</span></button>`
            : ''
        }
      </div>
    </section>

    ${resultHtml}

    <section>
      <div class="section-header">
        <div>
          <h3 class="section-title">ספר המתכונים (${matchingRecipes.length})</h3>
          <p class="section-subtitle">דפדפו, חפשו או הוסיפו מתכונים משלכם</p>
        </div>
        <div style="display:flex; gap:6px;">
          <button type="button" class="btn btn-secondary btn-xs" data-action="open-add-recipe">
            + מתכון משלי
          </button>
          <button type="button" class="btn btn-ghost btn-xs" data-action="toggle-browse">
            ${ui.showAllMatching ? 'הסתר' : 'פתח רשימה'}
          </button>
        </div>
      </div>
      ${
        ui.showAllMatching
          ? `
            <div class="browse-toolbar">
              <input
                type="search"
                id="browse-search-input"
                class="text-input"
                placeholder="חיפוש לפי שם מנה או מצרך..."
                value="${escapeHtml(ui.browseSearch)}"
                aria-label="חיפוש מתכונים"
              />
            </div>
            <div class="browse-grid" id="browse-grid-list">${browseCardsHtml}</div>
          `
          : ''
      }
    </section>
  `;
}

function renderPantryMode() {
  const pantrySet = buildPantrySet(state.pantryItems);
  const activeFilters = state.preferences.filters || [];
  const filteredBase = getFilteredRecipes('both');
  const ranked = rankRecipesByPantry(filteredBase, state.pantryItems, state.dislikedIngredients);

  const datalistOptions = getKnownIngredients()
    .map((ing) => `<option value="${escapeHtml(ing)}"></option>`)
    .join('');

  const quickChipsHtml = QUICK_PANTRY_SUGGESTIONS.map((item) => {
    const active = pantrySet.has(getIngredientKey(item));
    return `
      <button
        type="button"
        class="chip ${active ? 'active' : ''}"
        data-action="toggle-pantry"
        data-name="${escapeHtml(item)}"
      >
        ${active ? '✓ ' : ''}${escapeHtml(item)}
      </button>
    `;
  }).join('');

  const pantryFilterChipsHtml = FILTER_OPTIONS.map((opt) => {
    const isActive = activeFilters.includes(opt.id);
    const toneClass =
      opt.id === 'quick'
        ? 'chip-butter'
        : opt.id === 'meat'
          ? 'chip-peach'
          : opt.id === 'dairy'
            ? 'chip-sky'
            : '';
    return `
      <button
        type="button"
        class="chip ${toneClass} ${isActive ? 'active' : ''}"
        data-action="toggle-filter"
        data-filter="${opt.id}"
        aria-pressed="${isActive}"
      >
        <span>${opt.shortLabel}</span>
      </button>
    `;
  }).join('');

  const quickKeySet = new Set(QUICK_PANTRY_SUGGESTIONS.map((i) => getIngredientKey(i)));
  const customPantry = state.pantryItems.filter((item) => !quickKeySet.has(getIngredientKey(item)));

  const customPantryHtml =
    customPantry.length > 0
      ? `
        <div class="chips-wrap" style="margin-top: 8px;">
          ${customPantry
            .map(
              (item) => `
            <button type="button" class="chip active" data-action="toggle-pantry" data-name="${escapeHtml(item)}">
              ✓ ${escapeHtml(item)} ×
            </button>
          `
            )
            .join('')}
        </div>
      `
      : '';

  const hasPantry = state.pantryItems.length > 0;
  const displayRanked = hasPantry
    ? ranked.filter((r) => r.matchCount > 0)
    : ranked.slice(0, 6);

  const cardsHtml =
    displayRanked.length > 0
      ? displayRanked
          .map((item) => {
            const { recipe, missing, missingCount, matchCount, matchPercent } = item;
            const isReady = missingCount === 0;
            const swatch = getRecipeHeroStyle(recipe).swatch;
            const statusBadge = isReady
              ? `<span class="badge badge-sage">מוכן להכנה · 100%</span>`
              : `<span class="badge ${missingCount <= 2 ? 'badge-butter' : 'badge-peach'}">חסרים ${missingCount} · ${matchPercent}%</span>`;

            const missingSection = isReady
              ? `
                <div class="missing-box ready">
                  <span class="missing-title">כל המצרכים כבר אצלכם במטבח</span>
                </div>
              `
              : `
                <div class="missing-box">
                  <span class="missing-title">מה שחסר בלבד (${missingCount}):</span>
                  <div class="missing-chips">
                    ${missing
                      .map((m) => `<span class="missing-chip">${escapeHtml(normalizeIngredientName(m.name))}</span>`)
                      .join('')}
                  </div>
                </div>
              `;

            return `
              <article class="pantry-card-match">
                <div class="pantry-match-header">
                  <div style="display:flex; gap:12px; align-items:center;">
                    <span class="mini-swatch" style="background:${swatch}" aria-hidden="true"></span>
                    <div>
                      <h3 class="mini-title">${escapeHtml(recipe.title)}</h3>
                      <div class="mini-meta">
                        <span>${recipe.prepMinutes} דק׳</span>
                        <span>·</span>
                        <span>בבית: ${matchCount} מתוך ${recipe.ingredients.length}</span>
                      </div>
                    </div>
                  </div>
                  ${statusBadge}
                </div>

                ${missingSection}

                <div class="btn-row">
                  <button type="button" class="btn btn-ghost btn-sm" data-action="open-recipe" data-recipe-id="${recipe.id}">
                    למתכון המלא
                  </button>
                  <button type="button" class="btn btn-primary btn-sm" data-action="open-add-to-menu" data-recipe-id="${recipe.id}">
                    + הוסף לתפריט
                  </button>
                </div>
              </article>
            `;
          })
          .join('')
      : `
        <div class="card empty-state">
          <div class="empty-icon-circle">${ICONS.leaf}</div>
          <h3 class="empty-title">עדיין אין התאמות</h3>
          <p class="empty-desc">הוסיפו עוד מצרך או שניים מהמקרר ונדרג עבורכם את המתכונים הכי קרובים.</p>
        </div>
      `;

  return `
    <section class="card suggest-controls">
      <div class="section-header" style="margin-bottom:0;">
        <div>
          <h3 class="section-title">המזווה והמקרר שלי</h3>
          <p class="section-subtitle">המצרכים המסומנים יוחרגו אוטומטית מרשימת הקניות</p>
        </div>
        ${
          hasPantry
            ? `<button type="button" class="link-btn" data-action="clear-pantry">נקה הכל</button>`
            : ''
        }
      </div>

      <form id="pantry-add-form" class="pantry-input-row" autocomplete="off">
        <input
          type="text"
          id="pantry-input"
          class="text-input"
          list="known-ingredients-list"
          placeholder="הוסיפו מצרך (עגבניות, חזה עוף, טחינה...)"
          aria-label="הוספת מצרך שיש בבית"
        />
        <datalist id="known-ingredients-list">${datalistOptions}</datalist>
        <button type="submit" class="btn btn-primary btn-sm" style="flex-shrink:0;">הוסף</button>
      </form>

      <div>
        <span class="control-label" style="display:block; margin-bottom:10px;">מצרכים נפוצים</span>
        <div class="chips-wrap">${quickChipsHtml}</div>
        ${customPantryHtml}
      </div>

      <div class="divider"></div>

      <div>
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
          <span class="control-label">סינון נוסף</span>
          ${
            activeFilters.length > 0
              ? `<button type="button" class="link-btn" data-action="clear-filters">איפוס</button>`
              : ''
          }
        </div>
        <div class="chips-wrap">${pantryFilterChipsHtml}</div>
      </div>
    </section>

    <section style="display:flex; flex-direction:column; gap:14px;">
      <div class="section-header" style="margin-bottom:0;">
        <h3 class="section-title">
          ${hasPantry ? `מתכונים מדורגים עבורכם (${displayRanked.length})` : 'בחרו מצרכים למעלה לדירוג חכם'}
        </h3>
      </div>
      ${cardsHtml}
    </section>
  `;
}

// ============================================================================
// Screen 2: "תפריט שבועי" — Editorial Tasting Menu (NOT a Calendar!)
// ============================================================================

function renderWeeklyMenuScreen() {
  const todayId = getTodayWeekdayId();
  const plannedCount = Object.keys(state.weeklyMenu || {}).length;
  const shopping = buildShoppingList(state, getRecipesById());

  // Count how many slots share each batchId so we can badge shared cooking batches
  const batchCounts = {};
  for (const entry of Object.values(state.weeklyMenu || {})) {
    if (entry?.batchId) {
      batchCounts[entry.batchId] = (batchCounts[entry.batchId] || 0) + 1;
    }
  }

  const ribbonPills = [
    `<button type="button" class="day-pill ${ui.selectedMenuDay === 'all' ? 'active' : ''}" data-action="filter-menu-day" data-day="all">כל השבוע</button>`,
    ...WEEKDAYS.map((day) => {
      const hasAny =
        Boolean(state.weeklyMenu?.[getSlotKey(day.id, 'lunch')]) ||
        Boolean(state.weeklyMenu?.[getSlotKey(day.id, 'dinner')]);
      const isActive = ui.selectedMenuDay === day.id;
      return `
        <button type="button" class="day-pill ${isActive ? 'active' : ''}" data-action="filter-menu-day" data-day="${day.id}">
          ${hasAny ? `<span class="day-pill-dot" aria-hidden="true"></span>` : ''}
          <span>${day.label}${day.id === todayId ? ' · היום' : ''}</span>
        </button>
      `;
    }),
  ].join('');

  const daysToShow =
    ui.selectedMenuDay === 'all'
      ? WEEKDAYS
      : WEEKDAYS.filter((d) => d.id === ui.selectedMenuDay);

  const chaptersHtml = daysToShow
    .map((day) => {
      const isToday = day.id === todayId;

      const slotsHtml = MEAL_SLOTS.map((slot) => {
        const slotKey = getSlotKey(day.id, slot.id);
        const entry = state.weeklyMenu?.[slotKey];
        const recipe = entry ? getRecipesById()[entry.recipeId] : null;
        const slotIcon = slot.id === 'lunch' ? ICONS.sun : ICONS.moon;

        if (recipe) {
          const servings = entry.servings || DEFAULT_SERVINGS;
          const removedCount = getExcludedOptionalKeys(
            recipe,
            entry.excludedIngredients || [],
            buildDislikedSet(state.dislikedIngredients)
          ).size;
          const isSharedBatch = Boolean(entry.batchId && batchCounts[entry.batchId] >= 2);
          const sharedBadge = isSharedBatch
            ? `<span class="badge badge-sage" style="font-size:0.68rem;">${entry.isLeftover ? 'מאותה הכנה' : 'הכנה משותפת'}</span>`
            : '';
          return `
            <div class="tasting-card slot-${slot.id}">
              <div class="tasting-top">
                <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                  <span class="meal-course-label ${slot.id}">${slotIcon}<span>ארוחת ${slot.label}</span></span>
                  ${sharedBadge}
                </div>
                <div class="slot-actions">
                  <button
                    type="button"
                    class="slot-icon-btn"
                    data-action="swap-slot"
                    data-day-id="${day.id}"
                    data-slot-id="${slot.id}"
                    title="החלף מנה"
                    aria-label="החלף מנה"
                  >${ICONS.swap}</button>
                  <button
                    type="button"
                    class="slot-icon-btn danger"
                    data-action="remove-slot"
                    data-slot-key="${slotKey}"
                    title="הסר מנה"
                    aria-label="הסר מנה"
                  >${ICONS.close}</button>
                </div>
              </div>

              <button
                type="button"
                class="tasting-recipe-btn"
                data-action="open-slot-recipe"
                data-slot-key="${slotKey}"
                data-recipe-id="${recipe.id}"
              >
                <span class="tasting-recipe-title">${escapeHtml(recipe.title)}</span>
                <span class="tasting-recipe-meta">${isSharedBatch && entry.isLeftover ? `מאותן ${servings} מנות` : `${servings} מנות`} · ${recipe.prepMinutes} דק׳${removedCount > 0 ? ` · ללא ${removedCount} רכיבים` : ''}</span>
              </button>
            </div>
          `;
        }

        return `
          <div class="tasting-card empty">
            <div class="tasting-top">
              <span class="meal-course-label ${slot.id}">${slotIcon}<span>ארוחת ${slot.label}</span></span>
            </div>
            <div class="empty-slot-actions">
              <button
                type="button"
                class="link-btn"
                data-action="open-pick-for-slot"
                data-day-id="${day.id}"
                data-slot-id="${slot.id}"
              >
                + בחירת מנה
              </button>
              <button
                type="button"
                class="btn btn-ghost btn-xs"
                data-action="quick-fill-slot"
                data-day-id="${day.id}"
                data-slot-id="${slot.id}"
              >
                ${ICONS.spark}
                <span>הצע לי</span>
              </button>
            </div>
          </div>
        `;
      }).join('');

      return `
        <section class="day-chapter">
          <div class="day-chapter-header">
            <h3 class="day-chapter-title">יום ${day.label}</h3>
            ${isToday ? `<span class="badge badge-peach">היום</span>` : ''}
            <span class="day-chapter-rule" aria-hidden="true"></span>
          </div>
          <div class="day-meals-grid">${slotsHtml}</div>
        </section>
      `;
    })
    .join('');

  return `
    <div class="screen-intro">
      <span class="screen-kicker">על השולחן השבוע</span>
      <h2 class="screen-headline">התפריט השבועי שלנו</h2>
    </div>

    <section class="menu-hero-card">
      <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:10px;">
        <div>
          <strong style="font-size:1rem;">
            ${plannedCount > 0 ? `${plannedCount} ארוחות מתוכננות` : 'התפריט עדיין פתוח להצעות'}
          </strong>
          <p class="section-subtitle">כל ארוחה שתבחרו מתווספת אוטומטית לרשימת הקניות</p>
        </div>
        <div style="display:flex; gap:8px;">
          <button type="button" class="btn btn-secondary btn-sm" data-action="autofill-week">
            ${ICONS.spark}
            <span>מלא חסרים</span>
          </button>
          ${
            plannedCount > 0
              ? `<button type="button" class="btn btn-danger-soft btn-sm" data-action="clear-week">נקה</button>`
              : ''
          }
        </div>
      </div>

      ${
        plannedCount > 0
          ? `
        <button type="button" class="btn btn-primary btn-block" data-action="go-shopping">
          הכן רשימת קניות מכל התפריט (${shopping.remainingCount} פריטים מ-${plannedCount} ארוחות)
        </button>
      `
          : ''
      }
    </section>

    <div class="menu-day-ribbon" role="tablist" aria-label="סינון לפי יום">
      ${ribbonPills}
    </div>

    <div class="menu-chapters">
      ${chaptersHtml}
    </div>
  `;
}

// ============================================================================
// Screen 3: "רשימת קניות" — Boutique Market Checklist
// ============================================================================

function renderShoppingScreen() {
  const shopping = buildShoppingList(state, getRecipesById());

  const categoryOptionsHtml = SUPERMARKET_CATEGORIES.map(
    (cat) => `<option value="${cat.id}">${cat.label}</option>`
  ).join('');

  const groupsHtml =
    shopping.groups.length > 0
      ? shopping.groups
          .map((group) => {
            const uncheckedInGroup = group.items.filter((i) => !i.checked).length;
            const rowsHtml = group.items
              .map((item) => {
                const sourcesText =
                  item.sources && item.sources.length > 0
                    ? item.sources.join(' · ')
                    : 'הוספה ידנית';

                const rightAction = item.isManual
                  ? `
                    <button
                      type="button"
                      class="slot-icon-btn danger"
                      data-action="delete-manual-item"
                      data-id="${escapeHtml(item.id)}"
                      title="מחק פריט"
                      aria-label="מחק פריט"
                    >${ICONS.close}</button>
                  `
                  : `
                    <button
                      type="button"
                      class="slot-icon-btn"
                      data-action="mark-item-at-home"
                      data-name="${escapeHtml(item.name)}"
                      title="יש לי כבר בבית"
                      aria-label="סמן שיש בבית"
                    >${ICONS.home}</button>
                  `;

                return `
                  <li class="shopping-row ${item.checked ? 'checked' : ''}">
                    <button
                      type="button"
                      class="check-trigger"
                      data-action="toggle-shopping-check"
                      data-id="${escapeHtml(item.id)}"
                      data-key="${escapeHtml(item.key)}"
                      data-manual="${item.isManual ? '1' : '0'}"
                      aria-pressed="${item.checked}"
                    >
                      <span class="checkbox-v" aria-hidden="true">${ICONS.check}</span>
                      <span class="shopping-item-text">
                        <span class="shopping-item-name">${escapeHtml(item.name)}</span>
                        <span class="shopping-item-sources">${escapeHtml(sourcesText)}</span>
                      </span>
                    </button>

                    <div class="shopping-row-right">
                      ${item.amountText ? `<span class="qty-pill">${escapeHtml(item.amountText)}</span>` : ''}
                      ${rightAction}
                    </div>
                  </li>
                `;
              })
              .join('');

            return `
              <section class="category-card">
                <div class="category-header" style="background: var(${group.tintVar}); color: var(${group.accentVar});">
                  <div class="category-title">
                    <span>${group.label}</span>
                  </div>
                  <span class="badge badge-neutral" style="color: inherit;">
                    ${uncheckedInGroup} / ${group.items.length}
                  </span>
                </div>
                <ul class="shopping-items-list">${rowsHtml}</ul>
              </section>
            `;
          })
          .join('')
      : `
        <div class="card empty-state">
          <div class="empty-icon-circle">${ICONS.basket}</div>
          <h3 class="empty-title">רשימת הקניות ריקה</h3>
          <p class="empty-desc">בחרו ארוחות לתפריט השבועי כדי שנאחד אוטומטית את כל המצרכים, או הוסיפו פריטים ידנית למעלה.</p>
          <button type="button" class="btn btn-primary btn-sm" data-action="go-suggest">להשראה לארוחות</button>
        </div>
      `;

  const atHomeSection =
    shopping.atHomeItems.length > 0
      ? `
        <section class="at-home-card">
          <button type="button" class="at-home-toggle" data-action="toggle-at-home-list">
            <span style="display:inline-flex; align-items:center; gap:8px;">
              ${ICONS.home}
              <span>כבר בבית — הוחרגו מהקניות (${shopping.atHomeItems.length})</span>
            </span>
            <span>${ui.showAtHomeList ? '▲' : '▼'}</span>
          </button>
          ${
            ui.showAtHomeList
              ? `
                <div class="at-home-list">
                  ${shopping.atHomeItems
                    .map(
                      (item) => `
                    <div class="at-home-item">
                      <div>
                        <strong>${escapeHtml(item.name)}</strong>
                        <span style="color:var(--text-secondary); font-size:0.82rem;"> (${escapeHtml(item.amountText)})</span>
                      </div>
                      <button
                        type="button"
                        class="link-btn"
                        data-action="restore-from-home"
                        data-name="${escapeHtml(item.name)}"
                      >
                        החזר לקניות
                      </button>
                    </div>
                  `
                    )
                    .join('')}
                </div>
              `
              : ''
          }
        </section>
      `
      : '';

  const restoreDismissedHtml =
    shopping.dismissedItems.length > 0
      ? `
        <div style="text-align:center;">
          <button type="button" class="link-btn" data-action="restore-dismissed">
            שחזר ${shopping.dismissedItems.length} מצרכים שנוקו מהתפריט
          </button>
        </div>
      `
      : '';

  return `
    <div class="screen-intro">
      <span class="screen-kicker">השוק והסופר</span>
      <h2 class="screen-headline">רשימת קניות חכמה</h2>
      <p class="screen-lead">
        ${
          shopping.plannedMealsCount > 0
            ? shopping.uniqueCookingBatches < shopping.plannedMealsCount
              ? `הוכנה מ-${shopping.uniqueCookingBatches} הכנות (שמספיקות ל-${shopping.plannedMealsCount} ארוחות) · נשארו ${shopping.remainingCount} פריטים לקנייה`
              : `הוכנה אוטומטית מ-${shopping.plannedMealsCount} ארוחות בתפריט השבועי · נשארו ${shopping.remainingCount} פריטים לקנייה`
            : shopping.totalActive > 0
              ? `נשארו ${shopping.remainingCount} פריטים לקנייה · סומנו ${shopping.checkedCount}`
              : 'הוסיפו ארוחות לתפריט השבועי כדי שנכין עבורכם רשימת קניות מאוחדת'
        }
      </p>
    </div>

    <section class="card" style="display:flex; flex-direction:column; gap:16px;">
      <div class="btn-row">
        <button
          type="button"
          class="btn btn-whatsapp btn-sm"
          data-action="copy-whatsapp"
          ${shopping.remainingCount === 0 ? 'disabled' : ''}
        >
          ${ICONS.copy}
          <span>העתק ל-WhatsApp</span>
        </button>
        <button
          type="button"
          class="btn btn-danger-soft btn-sm"
          data-action="clear-checked"
          ${shopping.checkedCount === 0 ? 'disabled' : ''}
        >
          נקה מסומנים (${shopping.checkedCount})
        </button>
      </div>

      <div class="divider"></div>

      <form id="manual-shopping-form" class="manual-add-form" autocomplete="off">
        <span class="control-label">הוספה ידנית</span>
        <div class="manual-add-row">
          <input
            type="text"
            id="manual-item-name"
            class="text-input"
            placeholder="מה להוסיף? (חלב, לחם מחמצת...)"
            required
          />
          <input
            type="text"
            id="manual-item-qty"
            class="text-input"
            placeholder="כמות"
          />
        </div>
        <div class="manual-add-bottom">
          <select id="manual-item-category" class="select-input" aria-label="קטגוריה בסופר">
            ${categoryOptionsHtml}
          </select>
          <button type="submit" class="btn btn-primary btn-sm" style="flex-shrink:0;">+ הוסף</button>
        </div>
      </form>
    </section>

    <div style="display:flex; flex-direction:column; gap:16px;">
      ${groupsHtml}
    </div>

    ${atHomeSection}
    ${restoreDismissedHtml}
  `;
}

// ============================================================================
// Modals / Bottom Sheets
// ============================================================================

function openModal(modalData) {
  ui.modal = modalData;
  renderModal();
}

function closeModal() {
  ui.modal = null;
  modalRoot.classList.add('hidden');
  modalRoot.innerHTML = '';
}

function renderModal() {
  if (!ui.modal) {
    modalRoot.classList.add('hidden');
    return;
  }

  const recipesMap = getRecipesById();
  let contentHtml = '';

  if (ui.modal.type === 'recipe') {
    const recipe = recipesMap[ui.modal.recipeId];
    if (!recipe) {
      closeModal();
      return;
    }
    contentHtml = `
      <div class="modal-sheet">
        <div class="sheet-handle"></div>
        <div class="sheet-header">
          <h2 class="sheet-title">כרטיס מתכון</h2>
          <button type="button" class="sheet-close" data-action="close-modal" aria-label="סגור">${ICONS.close}</button>
        </div>
        <div class="sheet-body" style="padding:14px;">
          ${renderRecipeCardHtml(recipe, {
            isModal: true,
            editingSlotKey: ui.modal.editingSlotKey || null,
          })}
        </div>
      </div>
    `;
  } else if (ui.modal.type === 'pick-slot') {
    const recipe = recipesMap[ui.modal.recipeId];
    if (!recipe) {
      closeModal();
      return;
    }
    const servings = getServingsForRecipe(recipe.id);
    const todayId = getTodayWeekdayId();
    const selectedSlots = ui.modal.selectedSlots || [];
    const selectedSet = new Set(selectedSlots);
    const sharedBatch = ui.modal.sharedBatch !== false; // default true

    const rowsHtml = WEEKDAYS.map((day) => {
      const lunchKey = getSlotKey(day.id, 'lunch');
      const dinnerKey = getSlotKey(day.id, 'dinner');
      const lunchEntry = state.weeklyMenu?.[lunchKey];
      const dinnerEntry = state.weeklyMenu?.[dinnerKey];
      const lunchTitle = lunchEntry ? recipesMap[lunchEntry.recipeId]?.title : '';
      const dinnerTitle = dinnerEntry ? recipesMap[dinnerEntry.recipeId]?.title : '';
      const lunchSel = selectedSet.has(lunchKey);
      const dinnerSel = selectedSet.has(dinnerKey);

      return `
        <div class="day-picker-row">
          <span class="day-picker-label">
            ${day.label}${day.id === todayId ? ' ·' : ''}
          </span>
          <button
            type="button"
            class="slot-pick-btn ${lunchSel ? 'selected' : lunchEntry ? 'occupied' : ''}"
            data-action="toggle-pick-slot"
            data-slot-key="${lunchKey}"
          >
            ${lunchSel ? '✓ צהריים' : lunchEntry ? escapeHtml(lunchTitle) : 'צהריים'}
          </button>
          <button
            type="button"
            class="slot-pick-btn ${dinnerSel ? 'selected' : dinnerEntry ? 'occupied' : ''}"
            data-action="toggle-pick-slot"
            data-slot-key="${dinnerKey}"
          >
            ${dinnerSel ? '✓ ערב' : dinnerEntry ? escapeHtml(dinnerTitle) : 'ערב'}
          </button>
        </div>
      `;
    }).join('');

    const selCount = selectedSlots.length;
    const batchModeHtml =
      selCount >= 2
        ? `
          <div class="batch-mode-card">
            <span class="control-label" style="color:var(--sage-dark);">נבחרו ${selCount} ארוחות — איך לחשב בקניות?</span>
            <div class="batch-mode-options">
              <button
                type="button"
                class="batch-option-btn ${sharedBatch ? 'active' : ''}"
                data-action="set-pick-batch-mode"
                data-shared="1"
              >
                <strong>הכנה אחת שמספיקה להכל</strong>
                <span>${servings} מנות סה״כ בקניות</span>
              </button>
              <button
                type="button"
                class="batch-option-btn ${!sharedBatch ? 'active' : ''}"
                data-action="set-pick-batch-mode"
                data-shared="0"
              >
                <strong>הכנה נפרדת לכל ארוחה</strong>
                <span>${servings * selCount} מנות בקניות</span>
              </button>
            </div>
          </div>
        `
        : '';

    let confirmLabel = 'בחרי ארוחה אחת או יותר למעלה';
    if (selCount === 1) {
      confirmLabel = `שבץ בתפריט (${servings} מנות)`;
    } else if (selCount >= 2) {
      confirmLabel = sharedBatch
        ? `שבץ ב-${selCount} ארוחות — הכנה אחת (${servings} מנות בקניות)`
        : `שבץ ב-${selCount} ארוחות (${servings * selCount} מנות בקניות)`;
    }

    contentHtml = `
      <div class="modal-sheet">
        <div class="sheet-handle"></div>
        <div class="sheet-header">
          <h2 class="sheet-title">שיבוץ בתפריט השבועי</h2>
          <button type="button" class="sheet-close" data-action="close-modal" aria-label="סגור">${ICONS.close}</button>
        </div>
        <div class="sheet-body">
          <div class="card-soft" style="display:flex; align-items:center; justify-content:space-between; gap:12px;">
            <div>
              <strong style="font-family:var(--font-serif); font-size:1.08rem;">${escapeHtml(recipe.title)}</strong>
              <div style="font-size:0.8rem; color:var(--text-secondary);">אפשר לסמן כמה ימים/ארוחות לאותה הכנה</div>
            </div>
            <div class="stepper">
              <button type="button" class="stepper-btn" data-action="servings-dec" data-recipe-id="${recipe.id}">−</button>
              <span class="stepper-value">${servings}</span>
              <button type="button" class="stepper-btn" data-action="servings-inc" data-recipe-id="${recipe.id}">+</button>
            </div>
          </div>

          <div class="day-picker-list">${rowsHtml}</div>
          ${batchModeHtml}

          <button
            type="button"
            class="btn btn-primary btn-block"
            data-action="confirm-assign-slots"
            ${selCount === 0 ? 'disabled' : ''}
          >
            ${confirmLabel}
          </button>
          <p class="section-subtitle" style="text-align:center;">משבצות מודגשות בחמרה-חול כבר תפוסות — סימונן יחליף את המנה</p>
        </div>
      </div>
    `;
  } else if (ui.modal.type === 'pick-recipe-for-slot') {
    const { dayId, slotId } = ui.modal;
    const dayObj = WEEKDAYS.find((d) => d.id === dayId);
    const slotObj = MEAL_SLOTS.find((s) => s.id === slotId);
    const dislikedSet = buildDislikedSet(state.dislikedIngredients);
    const allRecs = getAllRecipes().filter((r) => !recipeConflictsWithDislikes(r, dislikedSet));
    const matching = allRecs.filter((r) => r.mealTypes.includes(slotId));
    const others = allRecs.filter((r) => !r.mealTypes.includes(slotId));
    const sortedList = [...matching, ...others];

    const listHtml = sortedList
      .map((r) => {
        const swatch = getRecipeHeroStyle(r).swatch;
        return `
          <button
            type="button"
            class="mini-recipe-card"
            data-action="assign-to-slot"
            data-day-id="${dayId}"
            data-slot-id="${slotId}"
            data-recipe-id="${r.id}"
          >
            <span class="mini-swatch" style="background:${swatch}" aria-hidden="true"></span>
            <div class="mini-info">
              <p class="mini-title">${escapeHtml(r.title)}</p>
              <div class="mini-meta">
                <span>${r.prepMinutes} דק׳</span>
                <span>·</span>
                <span>${DEFAULT_SERVINGS} מנות</span>
              </div>
            </div>
            <span class="badge badge-sage">בחר</span>
          </button>
        `;
      })
      .join('');

    contentHtml = `
      <div class="modal-sheet">
        <div class="sheet-handle"></div>
        <div class="sheet-header">
          <h2 class="sheet-title">יום ${dayObj?.label} — ארוחת ${slotObj?.label}</h2>
          <button type="button" class="sheet-close" data-action="close-modal" aria-label="סגור">${ICONS.close}</button>
        </div>
        <div class="sheet-body">
          <button
            type="button"
            class="btn btn-secondary btn-block"
            data-action="quick-fill-slot"
            data-day-id="${dayId}"
            data-slot-id="${slotId}"
          >
            ${ICONS.spark}
            <span>החלף להצעה אקראית מתאימה</span>
          </button>
          <div class="browse-grid">${listHtml}</div>
        </div>
      </div>
    `;
  } else if (ui.modal.type === 'ios-install') {
    contentHtml = `
      <div class="modal-sheet">
        <div class="sheet-handle"></div>
        <div class="sheet-header">
          <h2 class="sheet-title">הוספה למסך הבית באייפון</h2>
          <button type="button" class="sheet-close" data-action="close-modal" aria-label="סגור">${ICONS.close}</button>
        </div>
        <div class="sheet-body">
          <p class="section-subtitle" style="font-size:0.92rem; color:var(--text);">
            ניתן לשמור את <strong>"מה אוכלים?"</strong> כאפליקציה מלאה על מסך הבית באייפון, כולל עבודה מהירה אופליין:
          </p>
          <ol class="steps-list">
            <li class="step-item">
              <span class="step-num">1</span>
              <span>פתחו את הקישור בדפדפן <strong>Safari</strong> באייפון.</span>
            </li>
            <li class="step-item">
              <span class="step-num">2</span>
              <span>לחצו על כפתור השיתוף <strong>(Share)</strong> בתחתית המסך.</span>
            </li>
            <li class="step-item">
              <span class="step-num">3</span>
              <span>בחרו <strong>"הוסף למסך הבית" (Add to Home Screen)</strong> ואשרו <strong>"הוסף"</strong>.</span>
            </li>
          </ol>
          <button type="button" class="btn btn-primary btn-block" data-action="close-modal">הבנתי</button>
        </div>
      </div>
    `;
  } else if (ui.modal.type === 'add-recipe') {
    contentHtml = `
      <div class="modal-sheet">
        <div class="sheet-handle"></div>
        <div class="sheet-header">
          <h2 class="sheet-title">הוספת מתכון אישי</h2>
          <button type="button" class="sheet-close" data-action="close-modal" aria-label="סגור">${ICONS.close}</button>
        </div>
        <div class="sheet-body">
          <form id="custom-recipe-form" style="display:flex; flex-direction:column; gap:14px;" autocomplete="off">
            <div class="form-field">
              <label class="control-label" for="cr-title">שם המנה</label>
              <input id="cr-title" class="text-input" type="text" placeholder="למשל: קוסקוס של סבתא / פסטה לימון" required />
            </div>

            <div class="form-grid-2">
              <div class="form-field">
                <label class="control-label" for="cr-meal">סוג ארוחה</label>
                <select id="cr-meal" class="select-input">
                  <option value="both">צהריים וערב</option>
                  <option value="lunch">צהריים</option>
                  <option value="dinner">ערב</option>
                </select>
              </div>
              <div class="form-field">
                <label class="control-label" for="cr-diet">סיווג תזונתי</label>
                <select id="cr-diet" class="select-input">
                  <option value="vegetarian">צמחוני</option>
                  <option value="dairy">חלבי + צמחוני</option>
                  <option value="meat">בשרי / עוף</option>
                  <option value="none">דג / פרווה אחר</option>
                </select>
              </div>
            </div>

            <div class="form-grid-2">
              <div class="form-field">
                <label class="control-label" for="cr-time">זמן הכנה (דקות)</label>
                <input id="cr-time" class="text-input" type="number" min="5" max="240" value="25" required />
              </div>
              <div class="form-field">
                <label class="control-label" for="cr-servings">מספר מנות</label>
                <input id="cr-servings" class="text-input" type="number" min="1" max="12" value="4" required />
              </div>
            </div>

            <div class="form-field">
              <label class="control-label" for="cr-ingredients">מצרכים (שורה לכל מצרך)</label>
              <textarea id="cr-ingredients" class="textarea-input" placeholder="500 גרם חזה עוף&#10;2 עגבניות&#10;1 בצל&#10;2 כפות שמן זית" required></textarea>
              <span class="form-hint">האפליקציה תזהה אוטומטית כמויות ויחידות ותאחד אותן ברשימת הקניות</span>
            </div>

            <div class="form-field">
              <label class="control-label" for="cr-steps">שלבי הכנה קצרים (שורה לכל שלב)</label>
              <textarea id="cr-steps" class="textarea-input" placeholder="חותכים את הירקות ומקפיצים במחבת&#10;מוסיפים תיבול ומבשלים 15 דקות" required></textarea>
            </div>

            <button type="submit" class="btn btn-primary btn-block">שמור בספר המתכונים</button>
          </form>
        </div>
      </div>
    `;
  } else if (ui.modal.type === 'dislikes') {
    const dislikedList = state.dislikedIngredients || [];
    const dislikedSet = buildDislikedSet(dislikedList);
    const datalistOptions = getKnownIngredients()
      .map((ing) => `<option value="${escapeHtml(ing)}"></option>`)
      .join('');

    const quickChipsHtml = COMMON_DISLIKE_SUGGESTIONS.map((item) => {
      const active = dislikedSet.has(getIngredientKey(item));
      return `
        <button
          type="button"
          class="chip chip-dislike ${active ? 'active' : ''}"
          data-action="toggle-dislike"
          data-name="${escapeHtml(item)}"
        >
          ${active ? '✕ ' : ''}${escapeHtml(item)}
        </button>
      `;
    }).join('');

    const quickSet = new Set(COMMON_DISLIKE_SUGGESTIONS.map((i) => getIngredientKey(i)));
    const customDislikes = dislikedList.filter((i) => !quickSet.has(getIngredientKey(i)));
    const customHtml =
      customDislikes.length > 0
        ? `
          <div class="chips-wrap" style="margin-top:8px;">
            ${customDislikes
              .map(
                (item) => `
              <button type="button" class="chip chip-dislike active" data-action="toggle-dislike" data-name="${escapeHtml(item)}">
                ✕ ${escapeHtml(item)}
              </button>
            `
              )
              .join('')}
          </div>
        `
        : '';

    contentHtml = `
      <div class="modal-sheet">
        <div class="sheet-handle"></div>
        <div class="sheet-header">
          <h2 class="sheet-title">דברים שאני לא אוהבת</h2>
          <button type="button" class="sheet-close" data-action="close-modal" aria-label="סגור">${ICONS.close}</button>
        </div>
        <div class="sheet-body">
          <div class="card-soft" style="font-size:0.84rem; color:var(--text-secondary); line-height:1.5;">
            <strong style="color:var(--text);">איך זה עובד?</strong><br/>
            • אם רכיב שסימנת הוא <strong>עיקרי</strong> במתכון — המתכון יוסתר מההצעות.<br/>
            • אם הוא <strong>לא עיקרי</strong> (למשל קישוא במוקפץ או זיתים בסלט) — המתכון עדיין יוצע והרכיב יוסר אוטומטית מהמתכון ומהקניות!
          </div>

          <form id="dislike-add-form" class="pantry-input-row" autocomplete="off">
            <input
              type="text"
              id="dislike-input"
              class="text-input"
              list="dislike-ingredients-list"
              placeholder="הוסיפו רכיב (למשל: פטריות, טונה, קישוא...)"
              aria-label="הוספת רכיב שלא אוהבים"
            />
            <datalist id="dislike-ingredients-list">${datalistOptions}</datalist>
            <button type="submit" class="btn btn-primary btn-sm" style="flex-shrink:0;">הוסף</button>
          </form>

          <div>
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
              <span class="control-label">בחירה מהירה (${dislikedList.length} מסומנים)</span>
              ${
                dislikedList.length > 0
                  ? `<button type="button" class="link-btn" style="color:var(--blush-dark);" data-action="clear-dislikes">נקה הכל</button>`
                  : ''
              }
            </div>
            <div class="chips-wrap">${quickChipsHtml}</div>
            ${customHtml}
          </div>

          <button type="button" class="btn btn-primary btn-block" data-action="close-modal">סיום</button>
        </div>
      </div>
    `;
  }

  modalRoot.innerHTML = contentHtml;
  modalRoot.classList.remove('hidden');
}

// ============================================================================
// Main Render Orchestrator
// ============================================================================

function renderMain() {
  document.querySelectorAll('.nav-tab').forEach((btn) => {
    const isActive = btn.dataset.tab === ui.activeTab;
    btn.classList.toggle('active', isActive);
    if (isActive) {
      btn.setAttribute('aria-current', 'page');
    } else {
      btn.removeAttribute('aria-current');
    }
  });

  if (ui.activeTab === 'suggest') {
    headerSubtitleEl.textContent = 'המדריך היומי למטבח הביתי';
    mainEl.innerHTML = renderSuggestScreen();
  } else if (ui.activeTab === 'menu') {
    headerSubtitleEl.textContent = 'התפריט השבועי שלנו';
    mainEl.innerHTML = renderWeeklyMenuScreen();
  } else if (ui.activeTab === 'shopping') {
    headerSubtitleEl.textContent = 'רשימת קניות מסודרת לפי מחלקות';
    mainEl.innerHTML = renderShoppingScreen();
  }
}

function maybeRenderIosBanner() {
  const ua = navigator.userAgent || '';
  const isIos = /iPhone|iPad|iPod/i.test(ua);
  const isStandalone =
    window.matchMedia('(display-mode: standalone)').matches ||
    window.navigator.standalone === true;

  if (isIos && !isStandalone && !state.preferences.iosInstallHintDismissed) {
    iosBannerEl.innerHTML = `
      <div class="ios-banner-card">
        <span>לשמירה כאפליקציה באייפון: לחצו ב-Safari על <strong>שתף</strong> ← <strong>הוסף למסך הבית</strong></span>
        <button type="button" class="ios-banner-close" data-action="dismiss-ios-banner" aria-label="סגור">${ICONS.close}</button>
      </div>
    `;
    iosBannerEl.classList.remove('hidden');
  } else {
    iosBannerEl.classList.add('hidden');
  }
}

// ============================================================================
// Event Handling (Delegated)
// ============================================================================

async function handleAction(actionEl) {
  const action = actionEl.dataset.action;
  if (!action) return;

  switch (action) {
    case 'set-suggest-mode': {
      state.preferences.suggestMode = actionEl.dataset.mode;
      await persistAndRender();
      break;
    }

    case 'set-meal-type': {
      state.preferences.mealType = actionEl.dataset.mealType;
      ui.suggestedLunchId = null;
      ui.suggestedDinnerId = null;
      ui.suggestedSingleId = null;
      await persistAndRender();
      break;
    }

    case 'toggle-filter': {
      const f = actionEl.dataset.filter;
      const current = state.preferences.filters || [];
      if (current.includes(f)) {
        state.preferences.filters = current.filter((x) => x !== f);
      } else {
        state.preferences.filters = [...current, f];
      }
      ui.suggestedLunchId = null;
      ui.suggestedDinnerId = null;
      ui.suggestedSingleId = null;
      await persistAndRender();
      break;
    }

    case 'clear-filters': {
      state.preferences.filters = [];
      await persistAndRender();
      break;
    }

    case 'suggest-meal': {
      runSuggestion('all');
      break;
    }

    case 'suggest-another': {
      runSuggestion(actionEl.dataset.target || 'all');
      break;
    }

    case 'toggle-browse': {
      ui.showAllMatching = !ui.showAllMatching;
      renderMain();
      break;
    }

    case 'filter-menu-day': {
      ui.selectedMenuDay = actionEl.dataset.day || 'all';
      renderMain();
      break;
    }

    case 'servings-inc':
    case 'servings-dec': {
      const recipeId = actionEl.dataset.recipeId;
      const current = getServingsForRecipe(recipeId);
      const next = action === 'servings-inc' ? Math.min(12, current + 1) : Math.max(1, current - 1);
      ui.servingsOverride[recipeId] = next;
      renderMain();
      if (ui.modal) renderModal();
      break;
    }

    case 'toggle-pantry': {
      const name = actionEl.dataset.name;
      const added = togglePantryItem(name);
      showToast(added ? `"${name}" סומן כיש בבית` : `"${name}" הוסר מהמזווה`);
      await persistAndRender();
      break;
    }

    case 'clear-pantry': {
      state.pantryItems = [];
      showToast('רשימת המצרכים בבית נוקתה');
      await persistAndRender();
      break;
    }

    case 'open-recipe': {
      openModal({ type: 'recipe', recipeId: actionEl.dataset.recipeId });
      break;
    }

    case 'open-slot-recipe': {
      const slotKey = actionEl.dataset.slotKey;
      const recipeId = actionEl.dataset.recipeId;
      const entry = state.weeklyMenu?.[slotKey];
      if (entry?.servings) {
        ui.servingsOverride[recipeId] = entry.servings;
      }
      openModal({ type: 'recipe', recipeId, editingSlotKey: slotKey });
      break;
    }

    case 'update-slot-servings': {
      const slotKey = actionEl.dataset.slotKey;
      const recipeId = actionEl.dataset.recipeId;
      const nextServings = getServingsForRecipe(recipeId);
      const targetEntry = state.weeklyMenu[slotKey];
      if (targetEntry) {
        targetEntry.servings = nextServings;
        if (targetEntry.batchId) {
          for (const entry of Object.values(state.weeklyMenu)) {
            if (entry?.batchId === targetEntry.batchId) {
              entry.servings = nextServings;
            }
          }
        }
      }
      closeModal();
      showToast('מספר המנות עודכן והקניות חושבו מחדש');
      await persistAndRender();
      break;
    }

    case 'open-dislikes': {
      openModal({ type: 'dislikes' });
      break;
    }

    case 'toggle-dislike': {
      const name = actionEl.dataset.name;
      const added = toggleDislikedItem(name);
      ui.suggestedLunchId = null;
      ui.suggestedDinnerId = null;
      ui.suggestedSingleId = null;
      showToast(added ? `"${name}" נוסף ל"לא אוהבת"` : `"${name}" הוסר מ"לא אוהבת"`);
      await persistAndRender();
      break;
    }

    case 'clear-dislikes': {
      state.dislikedIngredients = [];
      showToast('רשימת "לא אוהבת" נוקתה');
      await persistAndRender();
      break;
    }

    case 'toggle-optional-ing': {
      const recipeId = actionEl.dataset.recipeId;
      const key = actionEl.dataset.key;
      const slotKey = actionEl.dataset.slotKey;

      const toggleKeyInArray = (arr) => {
        const list = Array.isArray(arr) ? [...arr] : [];
        const idx = list.indexOf(key);
        if (idx >= 0) {
          list.splice(idx, 1);
          return { list, removed: false };
        }
        list.push(key);
        return { list, removed: true };
      };

      let removed = true;
      if (slotKey && state.weeklyMenu?.[slotKey]) {
        const targetEntry = state.weeklyMenu[slotKey];
        const res = toggleKeyInArray(targetEntry.excludedIngredients || []);
        targetEntry.excludedIngredients = res.list;
        if (targetEntry.batchId) {
          for (const entry of Object.values(state.weeklyMenu)) {
            if (entry?.batchId === targetEntry.batchId) {
              entry.excludedIngredients = [...res.list];
            }
          }
        }
        removed = res.removed;
      } else {
        if (!state.recipeExcludedOptional) state.recipeExcludedOptional = {};
        const res = toggleKeyInArray(state.recipeExcludedOptional[recipeId] || []);
        state.recipeExcludedOptional[recipeId] = res.list;
        removed = res.removed;
      }

      showToast(removed ? 'הרכיב הוסר מהמתכון ומרשימת הקניות' : 'הרכיב הוחזר למתכון');
      await persistAndRender();
      break;
    }

    case 'open-add-to-menu': {
      openModal({
        type: 'pick-slot',
        recipeId: actionEl.dataset.recipeId,
        selectedSlots: [],
        sharedBatch: true,
      });
      break;
    }

    case 'toggle-pick-slot': {
      if (ui.modal?.type !== 'pick-slot') break;
      const key = actionEl.dataset.slotKey;
      const list = ui.modal.selectedSlots || [];
      const idx = list.indexOf(key);
      if (idx >= 0) {
        list.splice(idx, 1);
      } else {
        list.push(key);
      }
      ui.modal.selectedSlots = list;
      renderModal();
      break;
    }

    case 'set-pick-batch-mode': {
      if (ui.modal?.type !== 'pick-slot') break;
      ui.modal.sharedBatch = actionEl.dataset.shared === '1';
      renderModal();
      break;
    }

    case 'confirm-assign-slots': {
      if (ui.modal?.type !== 'pick-slot') break;
      const recipeId = ui.modal.recipeId;
      const selectedSlots = ui.modal.selectedSlots || [];
      if (selectedSlots.length === 0) break;

      const servings = getServingsForRecipe(recipeId);
      const excludedIngredients = [...(state.recipeExcludedOptional?.[recipeId] || [])];
      const isShared = selectedSlots.length >= 2 && ui.modal.sharedBatch !== false;
      const batchId = isShared
        ? `batch_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`
        : null;

      // Sort selected slots in chronological weekday + meal order so primary slot is the earliest
      const dayOrder = Object.fromEntries(WEEKDAYS.map((d, i) => [d.id, i]));
      const orderedSlots = [...selectedSlots].sort((a, b) => {
        const [da, sa] = a.split('_');
        const [db, sb] = b.split('_');
        if (dayOrder[da] !== dayOrder[db]) return dayOrder[da] - dayOrder[db];
        return sa === 'lunch' ? -1 : 1;
      });

      orderedSlots.forEach((slotKey, index) => {
        state.weeklyMenu[slotKey] = {
          recipeId,
          servings,
          excludedIngredients: [...excludedIngredients],
          ...(batchId ? { batchId, isLeftover: index > 0 } : {}),
          addedAt: new Date().toISOString(),
        };
      });

      closeModal();
      if (orderedSlots.length === 1) {
        const [dayId, slotId] = orderedSlots[0].split('_');
        const dayLabel = WEEKDAYS.find((d) => d.id === dayId)?.label || '';
        const slotLabel = MEAL_SLOTS.find((s) => s.id === slotId)?.label || '';
        showToast(`נוסף ליום ${dayLabel} (${slotLabel})`);
      } else if (isShared) {
        showToast(`שובץ ב-${orderedSlots.length} ארוחות (הכנה אחת של ${servings} מנות בקניות)`);
      } else {
        showToast(`שובץ ב-${orderedSlots.length} ארוחות נפרדות`);
      }
      await persistAndRender();
      break;
    }

    case 'assign-to-slot': {
      const { dayId, slotId, recipeId } = actionEl.dataset;
      const slotKey = getSlotKey(dayId, slotId);
      const servings = getServingsForRecipe(recipeId);
      const excludedIngredients = [...(state.recipeExcludedOptional?.[recipeId] || [])];
      state.weeklyMenu[slotKey] = {
        recipeId,
        servings,
        excludedIngredients,
        addedAt: new Date().toISOString(),
      };
      const dayLabel = WEEKDAYS.find((d) => d.id === dayId)?.label || '';
      const slotLabel = MEAL_SLOTS.find((s) => s.id === slotId)?.label || '';
      closeModal();
      showToast(`נוסף ליום ${dayLabel} (${slotLabel})`);
      await persistAndRender();
      break;
    }

    case 'remove-slot': {
      const slotKey = actionEl.dataset.slotKey;
      delete state.weeklyMenu[slotKey];
      showToast('הארוחה הוסרה מהתפריט');
      await persistAndRender();
      break;
    }

    case 'swap-slot':
    case 'open-pick-for-slot': {
      openModal({
        type: 'pick-recipe-for-slot',
        dayId: actionEl.dataset.dayId,
        slotId: actionEl.dataset.slotId,
      });
      break;
    }

    case 'open-add-recipe': {
      openModal({ type: 'add-recipe' });
      break;
    }

    case 'delete-custom-recipe': {
      const id = actionEl.dataset.recipeId;
      state.customRecipes = (state.customRecipes || []).filter((r) => r.id !== id);
      for (const [k, v] of Object.entries(state.weeklyMenu || {})) {
        if (v?.recipeId === id) delete state.weeklyMenu[k];
      }
      closeModal();
      showToast('המתכון האישי נמחק');
      await persistAndRender();
      break;
    }

    case 'quick-fill-slot': {
      const { dayId, slotId } = actionEl.dataset;
      const slotKey = getSlotKey(dayId, slotId);
      const currentId = state.weeklyMenu?.[slotKey]?.recipeId;
      const dislikedSet = buildDislikedSet(state.dislikedIngredients);
      const pool = getAllRecipes().filter(
        (r) => r.mealTypes.includes(slotId) && !recipeConflictsWithDislikes(r, dislikedSet)
      );
      const picked = pickRandomRecipe(pool, [currentId]);
      if (picked) {
        state.weeklyMenu[slotKey] = {
          recipeId: picked.id,
          servings: DEFAULT_SERVINGS,
          excludedIngredients: [...(state.recipeExcludedOptional?.[picked.id] || [])],
          addedAt: new Date().toISOString(),
        };
        closeModal();
        showToast(`שובץ: ${picked.title}`);
        await persistAndRender();
      }
      break;
    }

    case 'autofill-week': {
      const used = new Set(Object.values(state.weeklyMenu).map((e) => e.recipeId));
      const dislikedSet = buildDislikedSet(state.dislikedIngredients);
      let added = 0;
      for (const day of WEEKDAYS) {
        for (const slot of MEAL_SLOTS) {
          const slotKey = getSlotKey(day.id, slot.id);
          if (state.weeklyMenu[slotKey]) continue;
          const pool = getAllRecipes().filter(
            (r) => r.mealTypes.includes(slot.id) && !recipeConflictsWithDislikes(r, dislikedSet)
          );
          const fresh = pool.filter((r) => !used.has(r.id));
          const candidates = fresh.length > 0 ? fresh : pool;
          const picked = candidates[Math.floor(Math.random() * candidates.length)];
          if (picked) {
            used.add(picked.id);
            state.weeklyMenu[slotKey] = {
              recipeId: picked.id,
              servings: DEFAULT_SERVINGS,
              excludedIngredients: [...(state.recipeExcludedOptional?.[picked.id] || [])],
              addedAt: new Date().toISOString(),
            };
            added += 1;
          }
        }
      }
      showToast(added > 0 ? `שובצו ${added} ארוחות חדשות לשבוע` : 'השבוע כבר מלא');
      await persistAndRender();
      break;
    }

    case 'clear-week': {
      state.weeklyMenu = {};
      state.checkedAutoItems = {};
      state.dismissedAutoItems = {};
      showToast('התפריט השבועי נוקה');
      await persistAndRender();
      break;
    }

    case 'go-shopping': {
      ui.activeTab = 'shopping';
      renderMain();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      break;
    }

    case 'go-suggest': {
      ui.activeTab = 'suggest';
      renderMain();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      break;
    }

    case 'toggle-shopping-check': {
      const isManual = actionEl.dataset.manual === '1';
      if (isManual) {
        const id = actionEl.dataset.id;
        const item = state.manualShoppingItems.find((i) => i.id === id);
        if (item) item.checked = !item.checked;
      } else {
        const key = actionEl.dataset.key;
        state.checkedAutoItems[key] = !state.checkedAutoItems[key];
      }
      await persistAndRender();
      break;
    }

    case 'delete-manual-item': {
      const id = actionEl.dataset.id;
      state.manualShoppingItems = state.manualShoppingItems.filter((i) => i.id !== id);
      await persistAndRender();
      break;
    }

    case 'mark-item-at-home': {
      const name = actionEl.dataset.name;
      addPantryItem(name);
      showToast(`"${name}" הועבר ל"כבר בבית"`);
      await persistAndRender();
      break;
    }

    case 'restore-from-home': {
      const name = actionEl.dataset.name;
      togglePantryItem(name);
      showToast(`"${name}" הוחזר לרשימת הקניות`);
      await persistAndRender();
      break;
    }

    case 'toggle-at-home-list': {
      ui.showAtHomeList = !ui.showAtHomeList;
      renderMain();
      break;
    }

    case 'clear-checked': {
      const shopping = buildShoppingList(state, getRecipesById());
      state.manualShoppingItems = state.manualShoppingItems.filter((i) => !i.checked);
      for (const item of shopping.allActive) {
        if (!item.isManual && item.checked) {
          state.dismissedAutoItems[item.key] = item.menuSignature;
          delete state.checkedAutoItems[item.key];
        }
      }
      showToast('הפריטים המסומנים נוקו');
      await persistAndRender();
      break;
    }

    case 'restore-dismissed': {
      state.dismissedAutoItems = {};
      showToast('הפריטים שנוקו שוחזרו לרשימה');
      await persistAndRender();
      break;
    }

    case 'copy-whatsapp': {
      const shopping = buildShoppingList(state, getRecipesById());
      const text = formatShoppingListForWhatsApp(shopping);
      const copied = await copyTextToClipboard(text);
      if (copied) {
        showToast('הרשימה הועתקה ל-WhatsApp');
      } else {
        window.prompt('העתיקו את רשימת הקניות:', text);
      }
      break;
    }

    case 'close-modal': {
      closeModal();
      break;
    }

    case 'dismiss-ios-banner': {
      state.preferences.iosInstallHintDismissed = true;
      iosBannerEl.classList.add('hidden');
      await repo.save(state);
      break;
    }
  }
}

document.addEventListener('click', (event) => {
  const tabBtn = event.target.closest('.nav-tab');
  if (tabBtn) {
    ui.activeTab = tabBtn.dataset.tab;
    renderMain();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }

  if (event.target === modalRoot) {
    closeModal();
    return;
  }

  const actionEl = event.target.closest('[data-action]');
  if (actionEl) {
    handleAction(actionEl);
  }
});

document.getElementById('btn-install-info')?.addEventListener('click', () => {
  openModal({ type: 'ios-install' });
});

btnOpenDislikesEl?.addEventListener('click', () => {
  openModal({ type: 'dislikes' });
});

document.getElementById('btn-refresh-app')?.addEventListener('click', async (event) => {
  const btn = event.currentTarget;
  btn.classList.add('spinning');
  showToast('בודק עדכונים ומרענן...');
  try {
    if ('serviceWorker' in navigator) {
      const regs = await navigator.serviceWorker.getRegistrations();
      await Promise.all(regs.map((r) => r.unregister().catch(() => {})));
    }
    if ('caches' in window) {
      const keys = await caches.keys();
      await Promise.all(keys.map((k) => caches.delete(k).catch(() => {})));
    }
  } catch {
    // fallback to reload
  }
  const cleanUrl = `${window.location.origin}${window.location.pathname}?v=${Date.now()}`;
  window.location.replace(cleanUrl);
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && ui.modal) {
    closeModal();
  }
});

document.addEventListener('submit', async (event) => {
  if (event.target.id === 'dislike-add-form') {
    event.preventDefault();
    const input = document.getElementById('dislike-input');
    const raw = input?.value?.trim();
    if (!raw) return;
    const added = addDislikedItem(raw);
    input.value = '';
    ui.suggestedLunchId = null;
    ui.suggestedDinnerId = null;
    ui.suggestedSingleId = null;
    showToast(added ? `"${normalizeIngredientName(raw)}" נוסף ל"לא אוהבת"` : 'הרכיב כבר מסומן ב"לא אוהבת"');
    await persistAndRender();
    return;
  }

  if (event.target.id === 'pantry-add-form') {
    event.preventDefault();
    const input = document.getElementById('pantry-input');
    const raw = input?.value?.trim();
    if (!raw) return;
    const added = addPantryItem(raw);
    input.value = '';
    showToast(added ? `"${normalizeIngredientName(raw)}" נוסף למזווה` : 'המצרך כבר מסומן אצלך בבית');
    await persistAndRender();
    return;
  }

  if (event.target.id === 'manual-shopping-form') {
    event.preventDefault();
    const nameInput = document.getElementById('manual-item-name');
    const qtyInput = document.getElementById('manual-item-qty');
    const catSelect = document.getElementById('manual-item-category');
    const name = nameInput?.value?.trim();
    if (!name) return;

    state.manualShoppingItems.push({
      id: `manual_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      name,
      amountText: qtyInput?.value?.trim() || '',
      category: catSelect?.value || 'other',
      checked: false,
      createdAt: new Date().toISOString(),
    });

    nameInput.value = '';
    if (qtyInput) qtyInput.value = '';
    showToast(`"${name}" נוסף לרשימת הקניות`);
    await persistAndRender();
    return;
  }

  if (event.target.id === 'custom-recipe-form') {
    event.preventDefault();
    const title = document.getElementById('cr-title')?.value?.trim();
    const mealVal = document.getElementById('cr-meal')?.value || 'both';
    const dietVal = document.getElementById('cr-diet')?.value || 'vegetarian';
    const prepMinutes = Math.max(5, parseInt(document.getElementById('cr-time')?.value || '25', 10));
    const servings = Math.max(1, parseInt(document.getElementById('cr-servings')?.value || '4', 10));
    const ingRaw = document.getElementById('cr-ingredients')?.value || '';
    const stepsRaw = document.getElementById('cr-steps')?.value || '';
    if (!title) return;

    const mealTypes = mealVal === 'both' ? ['lunch', 'dinner'] : [mealVal];
    const dietTags =
      dietVal === 'dairy'
        ? ['dairy', 'vegetarian']
        : dietVal === 'none'
          ? []
          : [dietVal];

    const ingredients = parseIngredientLines(ingRaw);
    const steps = stepsRaw
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean);

    const newRecipe = {
      id: `custom_${Date.now()}`,
      title,
      emoji: '🍽️',
      pastelBg: '#F3F6F0',
      mealTypes,
      dietTags,
      prepMinutes,
      servings,
      description: 'מתכון אישי שנוסף לספר המתכונים שלכם.',
      ingredients: ingredients.length > 0 ? ingredients : [{ name: title, amount: 1, unit: 'יח׳', category: 'other' }],
      steps: steps.length > 0 ? steps : ['מכינים לפי הטעם ומגישים חם.'],
      isCustom: true,
    };

    state.customRecipes = [newRecipe, ...(state.customRecipes || [])];
    ui.showAllMatching = true;
    closeModal();
    showToast(`"${title}" נשמר בספר המתכונים`);
    await persistAndRender();
  }
});

// Live search in Recipe Book without losing input focus
document.addEventListener('input', (event) => {
  if (event.target.id === 'browse-search-input') {
    ui.browseSearch = event.target.value;
    const grid = document.getElementById('browse-grid-list');
    if (grid) {
      const matching = getFilteredRecipes();
      const filtered = filterBrowseList(matching, ui.browseSearch);
      grid.innerHTML = renderBrowseCardsHtml(filtered);
    }
  }
});

// ============================================================================
// Service Worker & Boot
// ============================================================================

function registerServiceWorker() {
  if (
    'serviceWorker' in navigator &&
    (location.protocol === 'https:' ||
      location.hostname === 'localhost' ||
      location.hostname === '127.0.0.1')
  ) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch((err) => {
        console.warn('[SW] Registration skipped:', err);
      });
    });
  }
}

async function init() {
  state = await repo.load();
  updateBadges();
  maybeRenderIosBanner();
  renderMain();

  repo.subscribe((nextState) => {
    state = nextState;
    updateBadges();
    renderMain();
  });

  registerServiceWorker();
}

init();
