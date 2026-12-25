import { Asset } from 'expo-asset';
import * as ImageManipulator from 'expo-image-manipulator';
import * as jpeg from 'jpeg-js';
import { TurboModuleRegistry } from 'react-native';
import type { ModelSource, TfliteModel } from 'react-native-fast-tflite';

import {
  applyTemperature,
  type FoodPrediction,
  formatDishName,
  getPortionsForLabel,
  LOW_CONFIDENCE_THRESHOLD,
  MODEL_INPUT_SIZE,
  SCANNER_DATA,
  type ScanResult,
} from '@/lib/foodScanner.types';

export * from '@/lib/foodScanner.types';

let cachedModel: TfliteModel | null = null;
let loadPromise: Promise<TfliteModel> | null = null;
let cachedSupport: boolean | null = null;

function getTfliteLoader(): ((source: ModelSource, delegates: never[]) => Promise<TfliteModel>) | null {
  try {
    if (TurboModuleRegistry.get('NitroModules') == null) {
      return null;
    }
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require('react-native-fast-tflite') as typeof import('react-native-fast-tflite');
    return typeof mod?.loadTensorflowModel === 'function' ? mod.loadTensorflowModel : null;
  } catch {
    return null;
  }
}

/**
 * Loads the TFLite model once and reuses it across scans.
 */
export async function loadFoodModel(): Promise<TfliteModel> {
  if (cachedModel) return cachedModel;
  if (!loadPromise) {
    const loader = getTfliteLoader();
    if (!loader) {
      throw new Error(
        'On-device food scanner requires the installed JIDD mobile build (not supported in Expo Go).'
      );
    }
    // Resolve via expo-asset so Android release APKs get a real file:// URI
    // instead of a bare resource name ("assets_foodscanner_food_model") that
    // causes java.net.MalformedURLException inside react-native-fast-tflite.
    loadPromise = (async () => {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const modelModule = require('../../assets/food-scanner/food_model.tflite') as number;
      const asset = Asset.fromModule(modelModule);
      if (!asset.localUri) {
        await asset.downloadAsync();
      }
      const resolvedUri = asset.localUri ?? asset.uri;
      if (!resolvedUri || !resolvedUri.includes('://')) {
        throw new Error(
          `Could not resolve offline food model URI (got "${resolvedUri || 'empty'}").`
        );
      }
      const model = await loader({ url: resolvedUri }, []);
      cachedModel = model;
      return model;
    })().catch((err) => {
      loadPromise = null;
      throw err;
    });
  }
  return loadPromise;
}

const B64_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

function decodeBase64ToBytes(b64: string): Uint8Array {
  const clean = b64.replace(/=+$/, '').replace(/\s+/g, '');
  const len = clean.length;
  const bytes = new Uint8Array(Math.floor((len * 3) / 4));
  let p = 0;

  for (let i = 0; i < len; i += 4) {
    const c1 = B64_CHARS.indexOf(clean[i]);
    const c2 = B64_CHARS.indexOf(clean[i + 1]);
    const c3 = i + 2 < len ? B64_CHARS.indexOf(clean[i + 2]) : -1;
    const c4 = i + 3 < len ? B64_CHARS.indexOf(clean[i + 3]) : -1;

    bytes[p++] = (c1 << 2) | (c2 >> 4);
    if (c3 >= 0) bytes[p++] = ((c2 & 15) << 4) | (c3 >> 2);
    if (c4 >= 0) bytes[p++] = ((c3 & 3) << 6) | c4;
  }
  return bytes;
}

/**
 * Resizes the whole photo to 224x224 (bilinear, respecting EXIF orientation)
 * and extracts raw RGB Float32 values in [0, 255] with no normalisation.
 */
async function imageToFloat32Rgb(photoUri: string): Promise<Float32Array> {
  const resized = await ImageManipulator.manipulateAsync(
    photoUri,
    [{ resize: { width: MODEL_INPUT_SIZE, height: MODEL_INPUT_SIZE } }],
    {
      compress: 0.95,
      format: ImageManipulator.SaveFormat.JPEG,
      base64: true,
    }
  );

  if (!resized.base64) {
    throw new Error('Could not read resized image data.');
  }

  const jpegBytes = decodeBase64ToBytes(resized.base64);
  const raw = jpeg.decode(jpegBytes, { useTArray: true, formatAsRGBA: true });
  const pixelCount = MODEL_INPUT_SIZE * MODEL_INPUT_SIZE;
  const input = new Float32Array(pixelCount * 3);

  for (let i = 0; i < pixelCount; i++) {
    const srcIdx = i * 4;
    const dstIdx = i * 3;
    input[dstIdx] = raw.data[srcIdx]; // R (0-255)
    input[dstIdx + 1] = raw.data[srcIdx + 1]; // G (0-255)
    input[dstIdx + 2] = raw.data[srcIdx + 2]; // B (0-255)
  }
  return input;
}

export function isFoodScannerSupported(): boolean {
  if (cachedSupport !== null) return cachedSupport;
  cachedSupport = getTfliteLoader() !== null;
  return cachedSupport;
}

/**
 * Runs the on-device food model on the given image URI and returns the top 3 guesses.
 */
export async function scanFoodPhoto(photoUri: string): Promise<ScanResult> {
  const model = await loadFoodModel();
  const inputTensor = await imageToFloat32Rgb(photoUri);

  // Run inference; model expects [1, 224, 224, 3] float32 raw RGB 0-255
  const outputs = await model.run([inputTensor.buffer as ArrayBuffer]);

  // Pick the 122-class probability output BY SIZE, not by position (ignore 960 embedding)
  const expectedCount = SCANNER_DATA.numClasses;
  let classProbs: Float32Array | null = null;
  for (const buf of outputs) {
    const arr = new Float32Array(buf);
    if (arr.length === expectedCount) {
      classProbs = arr;
      break;
    }
  }

  if (!classProbs) {
    throw new Error(`Expected ${expectedCount}-class output tensor from food model.`);
  }

  const calibrated = applyTemperature(classProbs, SCANNER_DATA.temperature);

  const ranked = calibrated
    .map((confidence, index) => ({ index, confidence }))
    .sort((a, b) => b.confidence - a.confidence)
    .slice(0, 3);

  const topPredictions: FoodPrediction[] = ranked.map(({ index, confidence }) => {
    const label = SCANNER_DATA.labels[index] ?? 'unknown';
    const nutrition = SCANNER_DATA.nutrition[label] ?? {
      label,
      servingGrams: 100,
      calories: 0,
      protein: 0,
      carbs: 0,
      fat: 0,
      serving: '1 serving',
    };
    return {
      label,
      displayName: formatDishName(label),
      confidence,
      nutrition,
      portions: getPortionsForLabel(label),
    };
  });

  const topConfidence = topPredictions[0]?.confidence ?? 0;
  return {
    topPredictions,
    lowConfidence: topConfidence < LOW_CONFIDENCE_THRESHOLD,
    temperature: SCANNER_DATA.temperature,
  };
}
