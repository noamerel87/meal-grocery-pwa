/**
 * Supermarket categories, weekdays, meal slots, and common pantry items.
 * All copy is in Hebrew (RTL).
 */

export const SUPERMARKET_CATEGORIES = [
  {
    id: 'produce',
    label: 'ירקות ופירות',
    emoji: '🥬',
    accentVar: '--cat-produce',
    tintVar: '--cat-produce-tint',
  },
  {
    id: 'meat',
    label: 'בשר, עוף ודגים',
    emoji: '🍗',
    accentVar: '--cat-meat',
    tintVar: '--cat-meat-tint',
  },
  {
    id: 'dairy',
    label: 'מוצרי חלב וביצים',
    emoji: '🧀',
    accentVar: '--cat-dairy',
    tintVar: '--cat-dairy-tint',
  },
  {
    id: 'pantry',
    label: 'מזווה, דגנים וקטניות',
    emoji: '🍝',
    accentVar: '--cat-pantry',
    tintVar: '--cat-pantry-tint',
  },
  {
    id: 'canned',
    label: 'שימורים, רטבים ותבלינים',
    emoji: '🥫',
    accentVar: '--cat-canned',
    tintVar: '--cat-canned-tint',
  },
  {
    id: 'bakery',
    label: 'מאפייה ולחמים',
    emoji: '🥖',
    accentVar: '--cat-bakery',
    tintVar: '--cat-bakery-tint',
  },
  {
    id: 'other',
    label: 'קפואים ואחרים',
    emoji: '🧊',
    accentVar: '--cat-other',
    tintVar: '--cat-other-tint',
  },
];

export const CATEGORY_MAP = Object.fromEntries(
  SUPERMARKET_CATEGORIES.map((cat) => [cat.id, cat])
);

export const WEEKDAYS = [
  { id: 'sun', label: 'ראשון', short: 'א׳', jsDay: 0 },
  { id: 'mon', label: 'שני', short: 'ב׳', jsDay: 1 },
  { id: 'tue', label: 'שלישי', short: 'ג׳', jsDay: 2 },
  { id: 'wed', label: 'רביעי', short: 'ד׳', jsDay: 3 },
  { id: 'thu', label: 'חמישי', short: 'ה׳', jsDay: 4 },
  { id: 'fri', label: 'שישי', short: 'ו׳', jsDay: 5 },
  { id: 'sat', label: 'שבת', short: 'ש׳', jsDay: 6 },
];

export const MEAL_SLOTS = [
  { id: 'lunch', label: 'צהריים', emoji: '☀️' },
  { id: 'dinner', label: 'ערב', emoji: '🌙' },
];

export const QUICK_PANTRY_SUGGESTIONS = [
  'ביצים',
  'עגבניות',
  'מלפפונים',
  'בצל',
  'שיני שום',
  'פסטה',
  'אורז',
  'חזה עוף',
  'גבינה צהובה',
  'קוטג׳',
  'גבינה בולגרית',
  'תפוחי אדמה',
  'בטטה',
  'גזר',
  'פלפל אדום',
  'קישוא',
  'אבוקדו',
  'רסק עגבניות',
  'שמנת לבישול',
  'טחינה גולמית',
  'טורטיות',
  'פתיתים',
  'עדשים כתומות',
  'גרגירי חומוס מבושלים',
  'תירס משומר',
  'טופו',
  'רוטב סויה',
  'לימון',
  'שמן זית',
  'לחם',
];

export const FILTER_OPTIONS = [
  { id: 'quick', label: 'מהיר (עד 25 דק׳)', shortLabel: 'מהיר', emoji: '⚡' },
  { id: 'highProtein', label: 'הרבה חלבון', shortLabel: 'הרבה חלבון', emoji: '💪' },
  { id: 'meat', label: 'בשרי / עוף', shortLabel: 'בשרי/עוף', emoji: '🍗' },
  { id: 'dairy', label: 'חלבי', shortLabel: 'חלבי', emoji: '🧀' },
  { id: 'vegetarian', label: 'צמחוני', shortLabel: 'צמחוני', emoji: '🥗' },
];

export const COMMON_DISLIKE_SUGGESTIONS = [
  'קישוא',
  'פטריות',
  'חציל',
  'בצל',
  'בצל סגול',
  'זיתים',
  'טונה משומרת',
  'פילה סלמון',
  'פילה דג לבן',
  'שרימפס',
  'טופו',
  'ברוקולי',
  'כרובית',
  'תרד טרי',
  'אבוקדו',
  'פטרוזיליה',
  'גבינה בולגרית',
  'קוטג׳',
  'טחינה גולמית',
  'גרגירי חומוס מבושלים',
  'שעועית אדומה מבושלת',
  'שעועית לבנה מבושלת',
  'עדשים כתומות',
  'תירס משומר',
  'חלב קוקוס',
  'פלפל אדום',
  'אפונה ירוקה',
  'חמאת בוטנים',
  'חרדל',
];
