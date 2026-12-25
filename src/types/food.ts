export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snacks';

export interface FoodItem {
  id: string;
  name: string;
  unit: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  custom?: boolean;
}

export interface LoggedFoodEntry {
  id: string;
  foodId: string;
  name: string;
  unit: string;
  qty: number;
  meal: MealType;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  eaten?: boolean;
  /** Added by the Generate button, so Generate Another may replace it. */
  generated?: boolean;
  /** Optional fields populated by the on-device food photo scanner. */
  grams?: number;
  time?: string;
  photoUri?: string;
  estimated?: boolean;
}

export type FoodLogsByDate = Record<string, LoggedFoodEntry[]>;
