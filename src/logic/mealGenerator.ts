import foodsRaw from '@/data/foods.json';
import type { NutritionTargets } from '@/logic/calculator';
import { type DietPreference, isNonVeg } from '@/logic/foodDiet';
import type { FoodItem, LoggedFoodEntry, MealType } from '@/types/food';

const FOODS = foodsRaw as FoodItem[];

export function getFoodEmoji(name: string): string {
  const n = name.toLowerCase();
  if (n.includes('egg') || n.includes('omelette')) return '🥚';
  if (n.includes('chicken') || n.includes('tandoori') || n.includes('tikka')) return '🍗';
  if (n.includes('fish') || n.includes('salmon') || n.includes('rohu') || n.includes('tuna') || n.includes('prawn') || n.includes('pomfret') || n.includes('surmai') || n.includes('bangda')) return '🐟';
  if (n.includes('paneer') || n.includes('cheese') || n.includes('tofu') || n.includes('chenna')) return '🧀';
  if (n.includes('milk') || n.includes('lassi') || n.includes('chaas') || n.includes('buttermilk') || n.includes('sattu') || n.includes('coconut water')) return '🥛';
  if (n.includes('curd') || n.includes('dahi') || n.includes('yogurt')) return '🥣';
  if (n.includes('chapati') || n.includes('roti') || n.includes('phulka') || n.includes('paratha') || n.includes('thepla') || n.includes('dosa') || n.includes('chilla') || n.includes('appam')) return '🫓';
  if (n.includes('rice') || n.includes('khichdi') || n.includes('pulao') || n.includes('poha') || n.includes('upma') || n.includes('oats') || n.includes('daliya') || n.includes('quinoa')) return '🍚';
  if (n.includes('dal') || n.includes('rajma') || n.includes('chole') || n.includes('chana') || n.includes('sambar') || n.includes('kadhi') || n.includes('curry') || n.includes('lobia') || n.includes('soya')) return '🥘';
  if (n.includes('banana')) return '🍌';
  if (n.includes('apple')) return '🍎';
  if (n.includes('mango')) return '🥭';
  if (n.includes('orange')) return '🍊';
  if (n.includes('watermelon')) return '🍉';
  if (n.includes('grape')) return '🍇';
  if (n.includes('almond') || n.includes('walnut') || n.includes('peanut') || n.includes('cashew') || n.includes('pistachio') || n.includes('seed') || n.includes('makhana')) return '🥜';
  if (n.includes('broccoli') || n.includes('palak') || n.includes('spinach') || n.includes('bhindi') || n.includes('cucumber') || n.includes('sabzi') || n.includes('gobi') || n.includes('saag') || n.includes('beans')) return '🥗';
  if (n.includes('potato')) return '🥔';
  return '🍽️';
}

export interface ComboMealItem {
  food: FoodItem;
  qty: number;
  meal: MealType;
}

export interface GeneratedDayCombo {
  label: string;
  meals: Record<MealType, ComboMealItem[]>;
  totals: { calories: number; protein: number; carbs: number; fat: number };
}

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function filterPool(keywords: string[]): FoodItem[] {
  const matched = FOODS.filter((f) => {
    const n = f.name.toLowerCase();
    return keywords.some((k) => n.includes(k));
  });
  return matched.length > 0 ? matched : FOODS.slice(0, 10);
}

const BREAKFAST_MAIN = filterPool(['poha', 'upma', 'idli', 'dosa', 'chilla', 'oats', 'daliya', 'paratha', 'omelette', 'scrambled', 'uttapam', 'pesarattu']);
const BREAKFAST_SIDE = filterPool(['curd', 'dahi', 'yogurt', 'boiled', 'sprouted', 'milk', 'banana', 'apple', 'sattu']);
const LUNCH_CARB = filterPool(['chapati', 'roti', 'phulka', 'rice', 'quinoa', 'millet', 'khichdi']);
const LUNCH_PROTEIN = filterPool(['dal', 'rajma', 'chole', 'chana', 'paneer', 'chicken', 'fish', 'tofu', 'soya', 'egg curry']);
const DINNER_CARB = filterPool(['chapati', 'phulka', 'jowar', 'bajra', 'ragi', 'multigrain', 'khichdi', 'soup']);
const DINNER_PROTEIN = filterPool(['paneer', 'soya', 'tofu', 'chicken', 'fish', 'egg bhurji', 'dal', 'rohu', 'tilapia', 'prawn']);
const VEGGIES = filterPool(['sabzi', 'palak', 'broccoli', 'bhindi', 'cucumber', 'saag', 'bharta', 'mushroom', 'beans']);
const SNACK_FRUIT = filterPool(['banana', 'apple', 'guava', 'orange', 'papaya', 'watermelon', 'pomegranate', 'kiwi', 'pear', 'berries']);
const SNACK_NUTS = filterPool(['almond', 'walnut', 'peanut', 'makhana', 'roasted chana', 'cashew', 'seed', 'buttermilk', 'chaas']);

const LABELS = [
  'Balanced Desi Combo',
  'Fresh Whole-Food Day',
  'High-Protein Home Meals',
  'Clean Natural Plan',
  'Energy & Recovery Menu',
];

function pickByDiet(pool: FoodItem[], diet?: DietPreference): FoodItem {
  if (diet === 'veg') {
    const vegOnly = pool.filter((f) => !isNonVeg(f));
    if (vegOnly.length > 0) return pickRandom(vegOnly);
    const anyVeg = FOODS.filter((f) => !isNonVeg(f));
    return pickRandom(anyVeg.length > 0 ? anyVeg : pool);
  }
  if (diet === 'nonveg') {
    const nonVegOnly = pool.filter((f) => isNonVeg(f));
    if (nonVegOnly.length > 0) return pickRandom(nonVegOnly);
  }
  return pickRandom(pool);
}

export function generateDayCombo(
  targets: NutritionTargets | null,
  seedIndex: number,
  diet?: DietPreference
): GeneratedDayCombo {
  const chosen: { food: FoodItem; qty: number; meal: MealType }[] = [
    { food: pickByDiet(BREAKFAST_MAIN, diet), qty: 1.5, meal: 'breakfast' },
    { food: pickByDiet(BREAKFAST_SIDE, diet), qty: 1, meal: 'breakfast' },
    { food: pickByDiet(LUNCH_CARB, diet), qty: 2, meal: 'lunch' },
    { food: pickByDiet(LUNCH_PROTEIN, diet), qty: 1, meal: 'lunch' },
    { food: pickByDiet(VEGGIES, diet), qty: 1, meal: 'lunch' },
    { food: pickByDiet(DINNER_CARB, diet), qty: 2, meal: 'dinner' },
    { food: pickByDiet(DINNER_PROTEIN, diet), qty: 1, meal: 'dinner' },
    { food: pickByDiet(VEGGIES, diet), qty: 1, meal: 'dinner' },
    { food: pickByDiet(SNACK_FRUIT, diet), qty: 1, meal: 'snacks' },
    { food: pickByDiet(SNACK_NUTS, diet), qty: 1, meal: 'snacks' },
  ];

  const baseCal = chosen.reduce((s, it) => s + it.food.calories * it.qty, 0);
  const scale =
    targets && baseCal > 0
      ? Math.max(0.75, Math.min(1.45, targets.targetCalories / baseCal))
      : 1;

  const meals: Record<MealType, ComboMealItem[]> = {
    breakfast: [],
    lunch: [],
    dinner: [],
    snacks: [],
  };

  let calories = 0;
  let protein = 0;
  let carbs = 0;
  let fat = 0;

  for (const it of chosen) {
    const qty = Math.max(0.5, Math.round(it.qty * scale * 2) / 2);
    meals[it.meal].push({ food: it.food, qty, meal: it.meal });
    calories += it.food.calories * qty;
    protein += it.food.protein * qty;
    carbs += it.food.carbs * qty;
    fat += it.food.fat * qty;
  }

  return {
    label: LABELS[Math.abs(seedIndex) % LABELS.length],
    meals,
    totals: {
      calories: Math.round(calories),
      protein: Math.round(protein),
      carbs: Math.round(carbs),
      fat: Math.round(fat),
    },
  };
}

export function comboToLoggedEntries(combo: GeneratedDayCombo): LoggedFoodEntry[] {
  const out: LoggedFoodEntry[] = [];
  const all = [
    ...combo.meals.breakfast,
    ...combo.meals.lunch,
    ...combo.meals.dinner,
    ...combo.meals.snacks,
  ];
  for (const item of all) {
    out.push({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      foodId: item.food.id,
      name: item.food.name,
      unit: item.food.unit,
      qty: item.qty,
      meal: item.meal,
      calories: Math.round(item.food.calories * item.qty),
      protein: Number((item.food.protein * item.qty).toFixed(1)),
      carbs: Number((item.food.carbs * item.qty).toFixed(1)),
      fat: Number((item.food.fat * item.qty).toFixed(1)),
      eaten: false,
      generated: true,
    });
  }
  return out;
}
