import type { FoodItem } from '@/types/food';

/** Eggs count as non-veg, as on Indian food labels. */
const NON_VEG =
  /\b(eggs?|chicken|turkey|mutton|keema|fish|salmon|rohu|catla|hilsa|pomfret|bangda|mackerel|surmai|kingfish|prawns?|tuna|tilapia|sardines?|bone broth|meat|beef|pork|lamb|crab|shrimps?|omelettes?)\b/i;

export function isNonVeg(food: FoodItem): boolean {
  return NON_VEG.test(food.name);
}
