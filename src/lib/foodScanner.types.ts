import scannerDataRaw from '@/data/foodScannerData.json';

export interface ScannerNutritionRow {
  label: string;
  servingGrams: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  serving: string;
}

export interface PortionOption {
  description: string;
  grams: number;
}

export interface ScannerDataset {
  temperature: number;
  numClasses: number;
  labels: string[];
  nutrition: Record<string, ScannerNutritionRow>;
  portions: Record<string, PortionOption[]>;
}

export const SCANNER_DATA = scannerDataRaw as ScannerDataset;
export const LOW_CONFIDENCE_THRESHOLD = 0.5;
export const MODEL_INPUT_SIZE = 224;

export interface FoodPrediction {
  label: string;
  displayName: string;
  confidence: number;
  nutrition: ScannerNutritionRow;
  portions: PortionOption[];
}

export interface ScanResult {
  topPredictions: FoodPrediction[];
  lowConfidence: boolean;
  temperature: number;
}

/** Converts snake_case labels like "chicken_curry" to "Chicken Curry". */
export function formatDishName(label: string): string {
  return label
    .split('_')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

/** Returns portion options from portions.csv, falling back to the standard serving. */
export function getPortionsForLabel(label: string): PortionOption[] {
  const fromCsv = SCANNER_DATA.portions[label];
  if (fromCsv && fromCsv.length > 0) return fromCsv;
  const nut = SCANNER_DATA.nutrition[label];
  return [
    {
      description: nut?.serving ?? '1 serving',
      grams: nut?.servingGrams ?? 100,
    },
  ];
}

/**
 * Scales per-serving nutrition values by: value * grams / servingGrams.
 */
export function scaleNutrition(
  row: ScannerNutritionRow,
  grams: number
): { calories: number; protein: number; carbs: number; fat: number } {
  const baseGrams = row.servingGrams > 0 ? row.servingGrams : 100;
  const ratio = Math.max(0, grams) / baseGrams;
  return {
    calories: Math.round(row.calories * ratio),
    protein: Number((row.protein * ratio).toFixed(1)),
    carbs: Number((row.carbs * ratio).toFixed(1)),
    fat: Number((row.fat * ratio).toFixed(1)),
  };
}

/**
 * Applies temperature scaling p^(1/T) and renormalises probabilities to sum to 1.
 */
export function applyTemperature(probs: ArrayLike<number>, temperature: number): number[] {
  const t = temperature > 0 ? temperature : 1;
  const invT = 1 / t;
  const scaled: number[] = new Array(probs.length);
  let sum = 0;

  for (let i = 0; i < probs.length; i++) {
    const p = Math.max(0, Number(probs[i]) || 0);
    const val = p > 0 ? Math.pow(p, invT) : 0;
    scaled[i] = val;
    sum += val;
  }

  if (sum <= 0) return scaled;
  for (let i = 0; i < scaled.length; i++) {
    scaled[i] /= sum;
  }
  return scaled;
}
