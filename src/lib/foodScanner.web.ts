import type { ScanResult } from '@/lib/foodScanner.types';

export * from '@/lib/foodScanner.types';

export function isFoodScannerSupported(): boolean {
  return false;
}

export async function loadFoodModel(): Promise<void> {
  throw new Error('On-device food scanning is available in the Android and iOS app.');
}

export async function scanFoodPhoto(_photoUri: string): Promise<ScanResult> {
  throw new Error('On-device food scanning is available in the Android and iOS app.');
}
