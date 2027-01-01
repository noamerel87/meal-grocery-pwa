/**
 * Persistence layer using a clean Repository/Adapter pattern.
 *
 * Active backend: LocalStorageAdapter (offline-first, instant on iPhone Safari).
 * Future backend: FirestoreAdapter skeleton is ready below — simply initialize
 * Firebase, pass `db` and `userId` into `new FirestoreAdapter(db, userId)`, and
 * swap the adapter in `createStorageRepository()`.
 */

export const STORAGE_KEY = 'ma_ochlim_app_state_v1';
export const SCHEMA_VERSION = 1;

/**
 * Canonical application state shape (1:1 compatible with a Firestore document
 * at `users/{uid}/apps/mealPlanner` or split subcollections).
 */
export function createDefaultState() {
  return {
    schemaVersion: SCHEMA_VERSION,
    updatedAt: new Date().toISOString(),
    /**
     * Weekly menu keyed by `${dayId}_${slotId}` (e.g. `sun_lunch`, `tue_dinner`)
     * Value: { recipeId: string, servings: number, addedAt: string }
     */
    weeklyMenu: {},
    /**
     * Array of canonical ingredient names the user currently has at home.
     * Shared across "מה יש לי בבית" and Shopping List ("כבר בבית").
     */
    pantryItems: [],
    /**
     * Array of canonical ingredient names the user dislikes ("לא אוהבת").
     * - Blocks recipes where a disliked item is a CORE ingredient.
     * - Auto-removes disliked items when they are OPTIONAL in a recipe.
     */
    dislikedIngredients: [],
    /**
     * Per-recipe map of optional ingredient keys the user explicitly removed via X:
     * { [recipeId]: string[] }
     */
    recipeExcludedOptional: {},
    /**
     * Manually added shopping list items:
     * Array<{ id: string, name: string, amountText: string, category: string, checked: boolean, createdAt: string }>
     */
    manualShoppingItems: [],
    /**
     * Map of auto-generated shopping item keys (canonical ingredient key) -> boolean (checked)
     */
    checkedAutoItems: {},
    /**
     * Map of auto-generated shopping item keys that were cleared via "ניקוי מסומנים"
     * Key -> menuSignature string (automatically resets if weekly menu changes for that ingredient)
     */
    dismissedAutoItems: {},
    /**
     * User-created personal recipes (same schema as built-in RECIPES)
     */
    customRecipes: [],
    /**
     * User UI preferences
     */
    preferences: {
      mealType: 'both', // 'lunch' | 'dinner' | 'both'
      filters: [], // ['quick', 'meat', 'dairy', 'vegetarian']
      suggestMode: 'suggest', // 'suggest' | 'pantry'
      iosInstallHintDismissed: false,
    },
  };
}

/**
 * LocalStorage implementation
 */
export class LocalStorageAdapter {
  constructor(storageKey = STORAGE_KEY) {
    this.storageKey = storageKey;
  }

  async load() {
    try {
      const raw = window.localStorage.getItem(this.storageKey);
      if (!raw) return createDefaultState();
      const parsed = JSON.parse(raw);
      return mergeWithDefaults(parsed);
    } catch (err) {
      console.warn('[LocalStorageAdapter] Failed to load state:', err);
      return createDefaultState();
    }
  }

  async save(state) {
    const payload = {
      ...state,
      schemaVersion: SCHEMA_VERSION,
      updatedAt: new Date().toISOString(),
    };
    try {
      window.localStorage.setItem(this.storageKey, JSON.stringify(payload));
      return payload;
    } catch (err) {
      console.warn('[LocalStorageAdapter] Failed to save state:', err);
      return payload;
    }
  }

  subscribe(_onChange) {
    // Sync across tabs in the same browser
    const handler = (event) => {
      if (event.key === this.storageKey && event.newValue) {
        try {
          _onChange(mergeWithDefaults(JSON.parse(event.newValue)));
        } catch {
          // ignore malformed storage event
        }
      }
    };
    window.addEventListener('storage', handler);
    return () => window.removeEventListener('storage', handler);
  }
}

/**
 * Firebase / Firestore Adapter (ready to activate when Firebase SDK is added)
 *
 * Usage example:
 *   import { doc, getDoc, setDoc, onSnapshot } from 'firebase/firestore';
 *   const adapter = new FirestoreAdapter({ db, userId, doc, getDoc, setDoc, onSnapshot });
 *   const repo = createStorageRepository(adapter);
 */
export class FirestoreAdapter {
  constructor({ db, userId, doc, getDoc, setDoc, onSnapshot, collectionPath = 'users' }) {
    this.db = db;
    this.userId = userId;
    this.doc = doc;
    this.getDoc = getDoc;
    this.setDoc = setDoc;
    this.onSnapshot = onSnapshot;
    this.collectionPath = collectionPath;
  }

  getDocRef() {
    return this.doc(this.db, this.collectionPath, this.userId, 'apps', 'mealPlanner');
  }

  async load() {
    const snap = await this.getDoc(this.getDocRef());
    if (!snap.exists()) return createDefaultState();
    return mergeWithDefaults(snap.data());
  }

  async save(state) {
    const payload = {
      ...state,
      schemaVersion: SCHEMA_VERSION,
      updatedAt: new Date().toISOString(),
    };
    await this.setDoc(this.getDocRef(), payload, { merge: true });
    return payload;
  }

  subscribe(onChange) {
    return this.onSnapshot(this.getDocRef(), (snap) => {
      if (snap.exists()) {
        onChange(mergeWithDefaults(snap.data()));
      }
    });
  }
}

function mergeWithDefaults(raw) {
  const defaults = createDefaultState();
  if (!raw || typeof raw !== 'object') return defaults;
  return {
    ...defaults,
    ...raw,
    weeklyMenu: raw.weeklyMenu && typeof raw.weeklyMenu === 'object' ? raw.weeklyMenu : {},
    pantryItems: Array.isArray(raw.pantryItems) ? raw.pantryItems : [],
    dislikedIngredients: Array.isArray(raw.dislikedIngredients) ? raw.dislikedIngredients : [],
    recipeExcludedOptional:
      raw.recipeExcludedOptional && typeof raw.recipeExcludedOptional === 'object'
        ? raw.recipeExcludedOptional
        : {},
    manualShoppingItems: Array.isArray(raw.manualShoppingItems) ? raw.manualShoppingItems : [],
    checkedAutoItems:
      raw.checkedAutoItems && typeof raw.checkedAutoItems === 'object'
        ? raw.checkedAutoItems
        : {},
    dismissedAutoItems:
      raw.dismissedAutoItems && typeof raw.dismissedAutoItems === 'object'
        ? raw.dismissedAutoItems
        : {},
    customRecipes: Array.isArray(raw.customRecipes) ? raw.customRecipes : [],
    preferences: {
      ...defaults.preferences,
      ...(raw.preferences && typeof raw.preferences === 'object' ? raw.preferences : {}),
    },
  };
}

export function createStorageRepository(adapter = new LocalStorageAdapter()) {
  return {
    adapter,
    load: () => adapter.load(),
    save: (state) => adapter.save(state),
    subscribe: (cb) => adapter.subscribe(cb),
  };
}
