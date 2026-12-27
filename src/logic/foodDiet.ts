import type { FoodItem } from '@/types/food';

export type DietPreference = 'veg' | 'nonveg' | 'mixed';

export interface FoodPrefs {
  diet: DietPreference;
  budgetInr: number;
  completedSetup: boolean;
}

/** Eggs count as non-veg, as on Indian food labels. */
const NON_VEG =
  /\b(eggs?|chicken|turkey|mutton|keema|fish|salmon|rohu|catla|hilsa|pomfret|bangda|mackerel|surmai|kingfish|prawns?|tuna|tilapia|sardines?|bone broth|meat|beef|pork|lamb|crab|shrimps?|omelettes?)\b/i;

export function isNonVeg(food: FoodItem): boolean {
  return NON_VEG.test(food.name);
}

/**
 * Rough approximate cost in INR per listed serving for Indian retail/home-cooked foods.
 */
export function estimateFoodPriceInr(food: FoodItem): number {
  const n = food.name.toLowerCase();
  if (/(salmon|almonds?|walnuts?|cashews?|pistachios?|prawns?|shrimp|whey|protein bar|greek yogurt|avocado|berries|olive oil)/.test(n)) {
    return 65;
  }
  if (/(mutton|lamb|kingfish|surmai|pomfret|hilsa|paneer|tofu|fish|tuna|chicken|turkey|mackerel|bangda|rohu|catla)/.test(n)) {
    return 45;
  }
  if (/(egg|omelette|milk|curd|dahi|yogurt|lassi|chaas|buttermilk|cheese|peanut butter|makhana)/.test(n)) {
    return 18;
  }
  if (/(soy|soya|chana|rajma|chole|dal|lentil|moong|masoor|toor|urad|oats|daliya|sprout|sattu|besan)/.test(n)) {
    return 15;
  }
  if (/(banana|apple|orange|guava|papaya|watermelon|roti|chapati|rice|poha|upma|idli|dosa|paratha|bread|potato|sweet potato|khichdi)/.test(n)) {
    return 12;
  }
  return 20;
}

/** Formats an estimated INR price for a single serving plus per-100g when grams are listed. */
export function estimateFoodPriceDetails(food: FoodItem): {
  servingPrice: number;
  per100gText: string | null;
} {
  const servingPrice = estimateFoodPriceInr(food);
  const match = food.unit.match(/(\d+(?:\.\d+)?)\s*(g|gm|gms|gram|grams|ml)\b/i);
  if (match) {
    const qty = Number(match[1]);
    const unit = match[2].toLowerCase() === 'ml' ? '100ml' : '100g';
    if (qty > 0) {
      const per100 = Math.max(1, Math.round((servingPrice / qty) * 100));
      return { servingPrice, per100gText: `~₹${per100} / ${unit}` };
    }
  }
  return { servingPrice, per100gText: null };
}
