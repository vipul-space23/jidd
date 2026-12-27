import Ionicons from '@expo/vector-icons/Ionicons';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { Component, type ErrorInfo, type ReactNode, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { GlassCard } from '@/components/GlassCard';
import { en } from '@/i18n/en';
import {
  type FoodPrediction,
  isFoodScannerSupported,
  scaleNutrition,
  scanFoodPhoto,
  type ScanResult,
} from '@/lib/foodScanner';
import { getItem, setItem, STORAGE_KEYS } from '@/lib/storage';
import { getTodayIso } from '@/logic/plan90';
import { useAccent } from '@/theme/AccentContext';
import { Theme } from '@/theme/theme';
import type { FoodLogsByDate, LoggedFoodEntry, MealType } from '@/types/food';

const MEALS: MealType[] = ['breakfast', 'lunch', 'dinner', 'snacks'];

function getMealForNow(): MealType {
  const hour = new Date().getHours();
  if (hour < 11) return 'breakfast';
  if (hour < 16) return 'lunch';
  if (hour < 19) return 'snacks';
  return 'dinner';
}

function getLocalTimeString(): string {
  const now = new Date();
  const h = String(now.getHours()).padStart(2, '0');
  const m = String(now.getMinutes()).padStart(2, '0');
  return `${h}:${m}`;
}

class ScannerErrorBoundary extends Component<
  { children: ReactNode; accent: string },
  { hasError: boolean; message: string }
> {
  state = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error) {
    return {
      hasError: true,
      message: error?.message || 'Unexpected error opening the food scanner.',
    };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Handled via fallback UI so the screen never goes blank.
  }

  render() {
    if (this.state.hasError) {
      return (
        <View style={styles.errorBoundaryWrap}>
          <GlassCard style={styles.card}>
            <Ionicons name="alert-circle-outline" size={34} color={Theme.colors.danger} style={styles.centerIcon} />
            <Text style={styles.title}>Scanner Unavailable</Text>
            <Text style={styles.sub}>{this.state.message}</Text>
            <Pressable
              style={[styles.primaryBtn, { backgroundColor: this.props.accent }]}
              onPress={() => router.back()}>
              <Text style={styles.primaryBtnText}>Back to Food</Text>
            </Pressable>
          </GlassCard>
        </View>
      );
    }
    return this.props.children;
  }
}

export default function FoodScanScreen() {
  const { accent } = useAccent();
  return (
    <ScannerErrorBoundary accent={accent}>
      <FoodScanContent />
    </ScannerErrorBoundary>
  );
}

function FoodScanContent() {
  const { accent, accentSoft } = useAccent();
  const [supported] = useState(() => {
    try {
      return isFoodScannerSupported();
    } catch {
      return false;
    }
  });

  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView>(null);
  const [capturing, setCapturing] = useState(false);

  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [permissionDenied, setPermissionDenied] = useState(false);

  const [result, setResult] = useState<ScanResult | null>(null);
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [gramsText, setGramsText] = useState('100');
  const [meal, setMeal] = useState<MealType>(getMealForNow);
  const [saving, setSaving] = useState(false);
  const saveLockRef = useRef(false);

  const activePrediction: FoodPrediction | null =
    result?.topPredictions[selectedIdx] ?? null;

  const grams = Math.max(1, Number(gramsText) || activePrediction?.nutrition.servingGrams || 100);
  const scaled = activePrediction ? scaleNutrition(activePrediction.nutrition, grams) : null;

  const runModelOnUri = async (uri: string) => {
    setPhotoUri(uri);
    setError(null);
    setResult(null);
    setScanning(true);

    try {
      const scanRes = await scanFoodPhoto(uri);
      setResult(scanRes);
      setSelectedIdx(0);
      const first = scanRes.topPredictions[0];
      const defaultGrams = first?.portions[0]?.grams ?? first?.nutrition.servingGrams ?? 100;
      setGramsText(String(defaultGrams));
      setMeal(getMealForNow());
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not analyse this photo. Please try again or search manually.'
      );
    } finally {
      setScanning(false);
    }
  };

  const handleTakePhoto = async () => {
    if (!cameraRef.current || capturing) return;
    setError(null);
    setCapturing(true);
    try {
      const pic = await cameraRef.current.takePictureAsync({
        quality: 0.85,
        exif: false,
      });
      if (pic?.uri) {
        setPhotoUri(pic.uri);
        setResult(null);
      }
    } catch {
      setError('Could not capture photo. Please try again or choose from gallery.');
    } finally {
      setCapturing(false);
    }
  };

  const handleRequestCamera = async () => {
    setError(null);
    setPermissionDenied(false);
    try {
      const res = await requestPermission();
      if (!res.granted) {
        setPermissionDenied(true);
        setError('Camera permission is needed only to scan your food photos.');
      }
    } catch {
      setError('Could not request camera permission.');
    }
  };

  const handlePickGallery = async () => {
    setError(null);
    setPermissionDenied(false);
    try {
      const existing = await ImagePicker.getMediaLibraryPermissionsAsync();
      let granted = existing.granted;
      if (!granted) {
        const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
        granted = perm.granted;
      }
      if (!granted) {
        setPermissionDenied(true);
        setError('Gallery permission is needed to pick a food photo.');
        return;
      }
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 0.85,
        exif: false,
      });
      if (res.canceled || !res.assets?.[0]?.uri) return;
      setPhotoUri(res.assets[0].uri);
      setResult(null);
      setError(null);
    } catch {
      setError('Could not open gallery. Please try again.');
    }
  };

  const handleSelectPrediction = (idx: number) => {
    setSelectedIdx(idx);
    const pred = result?.topPredictions[idx];
    if (pred) {
      const defaultGrams = pred.portions[0]?.grams ?? pred.nutrition.servingGrams ?? 100;
      setGramsText(String(defaultGrams));
    }
  };

  const handleRetake = () => {
    setPhotoUri(null);
    setResult(null);
    setError(null);
    setPermissionDenied(false);
  };

  const handleAdd = async () => {
    if (!activePrediction || !scaled || !photoUri || saveLockRef.current || saving) return;
    saveLockRef.current = true;
    setSaving(true);

    try {
      const today = getTodayIso();
      const entry: LoggedFoodEntry = {
        id: `scan-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        foodId: `scan_${activePrediction.label}`,
        name: activePrediction.displayName,
        unit: `${Math.round(grams)} g`,
        qty: 1,
        meal,
        calories: scaled.calories,
        protein: scaled.protein,
        carbs: scaled.carbs,
        fat: scaled.fat,
        eaten: true,
        grams: Math.round(grams),
        time: getLocalTimeString(),
        photoUri,
        estimated: true,
      };

      const allLogs = (await getItem<FoodLogsByDate>(STORAGE_KEYS.FOOD_LOGS)) ?? {};
      const existing = allLogs[today] ?? [];
      await setItem(STORAGE_KEYS.FOOD_LOGS, {
        ...allLogs,
        [today]: [...existing, entry],
      });

      router.back();
    } catch {
      setError('Could not save this meal. Please try again.');
      saveLockRef.current = false;
      setSaving(false);
    }
  };

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled">
      {!supported ? (
        <GlassCard style={styles.card}>
          <Ionicons name="phone-portrait-outline" size={34} color={accent} style={styles.centerIcon} />
          <Text style={styles.title}>Requires JIDD Mobile Build</Text>
          <Text style={styles.sub}>
            The offline TFLite food scanner runs on-device in the installed Android or iOS app build (not in Expo Go or Web). Please use Add Food or Explore here.
          </Text>
          <Pressable
            style={[styles.primaryBtn, { backgroundColor: accent }]}
            onPress={() => router.back()}>
            <Text style={styles.primaryBtnText}>Back to Food</Text>
          </Pressable>
        </GlassCard>
      ) : !photoUri ? (
        !permission ? (
          <GlassCard style={styles.loadingCard}>
            <ActivityIndicator size="large" color={accent} />
            <Text style={styles.sub}>Checking camera permission...</Text>
          </GlassCard>
        ) : !permission.granted ? (
          <GlassCard style={styles.card}>
            <View style={[styles.iconCircle, { backgroundColor: accentSoft }]}>
              <Ionicons name="camera" size={34} color={accent} />
            </View>
            <Text style={styles.title}>Allow Camera for Food Scan</Text>
            <Text style={styles.sub}>
              JIDD uses your camera only to photograph your food plate and estimate calories, protein, carbs & fat offline. No audio is recorded.
            </Text>

            {error ? <Text style={styles.warnText}>{error}</Text> : null}

            {permissionDenied && !permission.canAskAgain ? (
              <Pressable
                style={[styles.primaryBtn, { backgroundColor: accent }]}
                onPress={() => void Linking.openSettings()}>
                <Text style={styles.primaryBtnText}>Open Settings</Text>
              </Pressable>
            ) : (
              <Pressable
                style={[styles.primaryBtn, { backgroundColor: accent }]}
                onPress={() => void handleRequestCamera()}>
                <Ionicons name="camera-outline" size={18} color={Theme.colors.text} />
                <Text style={styles.primaryBtnText}>Allow Camera</Text>
              </Pressable>
            )}

            <Pressable
              style={[styles.outlineBtn, { borderColor: Theme.colors.border }]}
              onPress={() => void handlePickGallery()}>
              <Ionicons name="images-outline" size={18} color={Theme.colors.text} />
              <Text style={styles.outlineBtnText}>Choose from Gallery</Text>
            </Pressable>

            <Pressable style={styles.cancelLink} onPress={() => router.back()}>
              <Text style={styles.sub}>Cancel</Text>
            </Pressable>
          </GlassCard>
        ) : (
          <View style={styles.cameraWrap}>
            <View style={styles.cameraFrame}>
              <CameraView ref={cameraRef} style={styles.cameraPreview} facing="back" />
              <View style={styles.cameraOverlay} pointerEvents="none">
                <Text style={styles.cameraHint}>Point at your food plate</Text>
              </View>
            </View>

            {error ? <Text style={styles.warnText}>{error}</Text> : null}

            <View style={styles.cameraControls}>
              <Pressable
                style={styles.ctrlSideBtn}
                onPress={() => void handlePickGallery()}
                accessibilityLabel="Choose food photo from gallery">
                <Ionicons name="images-outline" size={24} color={Theme.colors.text} />
                <Text style={styles.ctrlLabel}>Gallery</Text>
              </Pressable>

              <Pressable
                disabled={capturing}
                style={[styles.shutterOuter, { borderColor: accent }, capturing && styles.disabled]}
                onPress={() => void handleTakePhoto()}
                accessibilityLabel="Take food photo">
                <View style={[styles.shutterInner, { backgroundColor: accent }]} />
              </Pressable>

              <Pressable
                style={styles.ctrlSideBtn}
                onPress={() => router.back()}
                accessibilityLabel="Cancel">
                <Ionicons name="close" size={24} color={Theme.colors.text} />
                <Text style={styles.ctrlLabel}>Cancel</Text>
              </Pressable>
            </View>
          </View>
        )
      ) : (
        <>
          {/* Photo Preview */}
          <GlassCard style={styles.photoCard}>
            <Image source={{ uri: photoUri }} style={styles.preview} resizeMode="cover" />
          </GlassCard>

          {scanning ? (
            <GlassCard style={styles.loadingCard}>
              <ActivityIndicator size="large" color={accent} />
              <Text style={styles.title}>Analysing photo...</Text>
              <Text style={styles.sub}>Running offline food model on your device.</Text>
            </GlassCard>
          ) : !result && !error ? (
            <GlassCard style={styles.card}>
              <Text style={styles.title}>Ready to Scan</Text>
              <Text style={styles.sub}>
                Tap Scan Food below to estimate calories, protein, carbs & fat offline.
              </Text>
              <Pressable
                style={[styles.primaryBtn, { backgroundColor: accent }]}
                onPress={() => void runModelOnUri(photoUri)}>
                <Ionicons name="scan-outline" size={18} color={Theme.colors.text} />
                <Text style={styles.primaryBtnText}>Scan Food</Text>
              </Pressable>
              <View style={styles.rowGap}>
                <Pressable
                  style={[styles.outlineBtn, styles.flex1, { borderColor: Theme.colors.border }]}
                  onPress={handleRetake}>
                  <Ionicons name="camera-outline" size={16} color={Theme.colors.text} />
                  <Text style={styles.outlineBtnText}>Retake</Text>
                </Pressable>
                <Pressable
                  style={[styles.outlineBtn, styles.flex1, { borderColor: Theme.colors.border }]}
                  onPress={() => router.back()}>
                  <Text style={styles.outlineBtnText}>Cancel</Text>
                </Pressable>
              </View>
            </GlassCard>
          ) : error ? (
            <GlassCard style={styles.card}>
              <Text style={styles.warnText}>{error}</Text>
              <View style={styles.rowGap}>
                <Pressable
                  style={[styles.primaryBtn, styles.flex1, { backgroundColor: accent }]}
                  onPress={handleRetake}>
                  <Text style={styles.primaryBtnText}>Retake</Text>
                </Pressable>
                <Pressable
                  style={[styles.outlineBtn, styles.flex1, { borderColor: Theme.colors.border }]}
                  onPress={() => router.back()}>
                  <Text style={styles.outlineBtnText}>Cancel</Text>
                </Pressable>
              </View>
            </GlassCard>
          ) : result && activePrediction && scaled ? (
            <>
              {/* Low confidence warning */}
              {result.lowConfidence ? (
                <GlassCard style={styles.notSureCard}>
                  <Ionicons name="alert-circle" size={20} color={Theme.colors.warning} />
                  <Text style={styles.notSureText}>
                    Not sure about this dish. Pick the closest match below, retake, or search manually in Food.
                  </Text>
                </GlassCard>
              ) : null}

              {/* Result Card */}
              <GlassCard style={styles.card}>
                <View style={styles.rowBetween}>
                  <View style={styles.flex1}>
                    <Text style={styles.kicker}>ESTIMATED RESULT</Text>
                    <Text style={styles.dishTitle}>{activePrediction.displayName}</Text>
                  </View>
                  <Text style={[styles.confBadge, { color: accent, backgroundColor: accentSoft }]}>
                    {Math.round(activePrediction.confidence * 100)}%
                  </Text>
                </View>

                <Text style={styles.servingNote}>
                  Estimated for {Math.round(grams)} g (base serving: {activePrediction.nutrition.serving}, {activePrediction.nutrition.servingGrams} g)
                </Text>

                <View style={styles.macroGrid}>
                  <View style={styles.macroBox}>
                    <Text style={[styles.macroVal, { color: accent }]}>{scaled.calories}</Text>
                    <Text style={styles.macroLbl}>kcal (est.)</Text>
                  </View>
                  <View style={styles.macroBox}>
                    <Text style={styles.macroVal}>{scaled.protein}g</Text>
                    <Text style={styles.macroLbl}>Protein</Text>
                  </View>
                  <View style={styles.macroBox}>
                    <Text style={styles.macroVal}>{scaled.carbs}g</Text>
                    <Text style={styles.macroLbl}>Carbs</Text>
                  </View>
                  <View style={styles.macroBox}>
                    <Text style={styles.macroVal}>{scaled.fat}g</Text>
                    <Text style={styles.macroLbl}>Fat</Text>
                  </View>
                </View>
              </GlassCard>

              {/* Top 3 Guesses */}
              <GlassCard style={styles.card}>
                <Text style={styles.kicker}>TOP 3 GUESSES (TAP TO SELECT)</Text>
                {result.topPredictions.map((pred, idx) => {
                  const active = idx === selectedIdx;
                  return (
                    <Pressable
                      key={pred.label}
                      onPress={() => handleSelectPrediction(idx)}
                      style={[
                        styles.guessRow,
                        active && { borderColor: accent, backgroundColor: accentSoft },
                      ]}>
                      <Text style={[styles.guessName, active && { color: accent }]}>
                        {idx + 1}. {pred.displayName}
                      </Text>
                      <Text style={styles.guessConf}>
                        {Math.round(pred.confidence * 100)}%
                      </Text>
                    </Pressable>
                  );
                })}
              </GlassCard>

              {/* Portion Picker */}
              <GlassCard style={styles.card}>
                <Text style={styles.kicker}>PORTION SIZE (GRAMS)</Text>
                <View style={styles.chipsWrap}>
                  {activePrediction.portions.slice(0, 6).map((p, idx) => {
                    const active = Math.round(grams) === Math.round(p.grams);
                    return (
                      <Pressable
                        key={`${p.description}-${idx}`}
                        onPress={() => setGramsText(String(p.grams))}
                        style={[
                          styles.chip,
                          active && { borderColor: accent, backgroundColor: accentSoft },
                        ]}>
                        <Text style={[styles.chipText, active && { color: accent }]}>
                          {p.description} ({p.grams}g)
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
                <View style={styles.gramsRow}>
                  <Text style={styles.sub}>Custom grams:</Text>
                  <TextInput
                    style={styles.gramsInput}
                    value={gramsText}
                    onChangeText={setGramsText}
                    keyboardType="numeric"
                    maxLength={4}
                  />
                  <Text style={styles.sub}>g</Text>
                </View>
              </GlassCard>

              {/* Meal Selector */}
              <GlassCard style={styles.card}>
                <Text style={styles.kicker}>MEAL</Text>
                <View style={styles.mealRow}>
                  {MEALS.map((m) => {
                    const active = m === meal;
                    return (
                      <Pressable
                        key={m}
                        onPress={() => setMeal(m)}
                        style={[
                          styles.mealPill,
                          active && { backgroundColor: accent, borderColor: accent },
                        ]}>
                        <Text style={[styles.mealText, active && styles.mealTextActive]}>
                          {en.food.meals[m]}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </GlassCard>

              {/* Actions: Add / Retake / Cancel */}
              <Pressable
                disabled={saving}
                style={[
                  styles.primaryBtn,
                  { backgroundColor: accent },
                  saving && styles.disabled,
                ]}
                onPress={() => void handleAdd()}>
                {saving ? (
                  <ActivityIndicator size="small" color={Theme.colors.text} />
                ) : (
                  <Text style={styles.primaryBtnText}>Add (Estimated)</Text>
                )}
              </Pressable>

              <View style={styles.rowGap}>
                <Pressable
                  style={[styles.outlineBtn, styles.flex1, { borderColor: Theme.colors.border }]}
                  onPress={handleRetake}>
                  <Text style={styles.outlineBtnText}>Retake</Text>
                </Pressable>
                <Pressable
                  style={[styles.outlineBtn, styles.flex1, { borderColor: Theme.colors.border }]}
                  onPress={() => router.back()}>
                  <Text style={styles.outlineBtnText}>Cancel</Text>
                </Pressable>
              </View>
            </>
          ) : null}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: Theme.colors.background },
  container: {
    padding: Theme.spacing.md,
    gap: Theme.spacing.md,
    paddingBottom: Theme.spacing.xl,
  },
  flex1: { flex: 1 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  rowGap: { flexDirection: 'row', gap: Theme.spacing.sm },
  card: { gap: Theme.spacing.sm },
  photoCard: { padding: 0, overflow: 'hidden' },
  preview: { width: '100%', height: 220 },
  loadingCard: { alignItems: 'center', paddingVertical: Theme.spacing.lg, gap: 8 },
  iconCircle: {
    width: 68,
    height: 68,
    borderRadius: Theme.radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginBottom: 4,
  },
  centerIcon: { alignSelf: 'center' },
  title: {
    fontSize: Theme.fontSize.lg,
    fontWeight: '800',
    color: Theme.colors.text,
    textAlign: 'center',
  },
  sub: {
    fontSize: Theme.fontSize.xs,
    color: Theme.colors.textSecondary,
    lineHeight: 18,
    textAlign: 'center',
  },
  kicker: {
    fontSize: 10,
    fontWeight: '800',
    color: Theme.colors.textSecondary,
    letterSpacing: 0.8,
  },
  dishTitle: {
    fontSize: Theme.fontSize.xl,
    fontWeight: '900',
    color: Theme.colors.text,
  },
  confBadge: {
    fontSize: Theme.fontSize.xs,
    fontWeight: '800',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Theme.radius.full,
    overflow: 'hidden',
  },
  servingNote: {
    fontSize: 11,
    color: Theme.colors.textMuted,
  },
  macroGrid: { flexDirection: 'row', gap: Theme.spacing.xs, marginTop: 4 },
  macroBox: {
    flex: 1,
    backgroundColor: Theme.colors.surfaceElevated,
    borderRadius: Theme.radius.md,
    paddingVertical: 10,
    alignItems: 'center',
    gap: 2,
  },
  macroVal: { fontSize: Theme.fontSize.md, fontWeight: '900', color: Theme.colors.text },
  macroLbl: { fontSize: 10, color: Theme.colors.textSecondary, fontWeight: '600' },
  notSureCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderColor: Theme.colors.warning,
  },
  notSureText: {
    flex: 1,
    fontSize: Theme.fontSize.xs,
    color: Theme.colors.warning,
    fontWeight: '700',
    lineHeight: 17,
  },
  guessRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: Theme.colors.surfaceElevated,
    borderColor: Theme.colors.border,
    borderWidth: 1,
    borderRadius: Theme.radius.md,
    paddingHorizontal: Theme.spacing.sm,
    paddingVertical: 10,
  },
  guessName: { fontSize: Theme.fontSize.sm, fontWeight: '700', color: Theme.colors.text },
  guessConf: { fontSize: Theme.fontSize.xs, fontWeight: '700', color: Theme.colors.textSecondary },
  chipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: {
    backgroundColor: Theme.colors.surfaceElevated,
    borderColor: Theme.colors.border,
    borderWidth: 1,
    borderRadius: Theme.radius.full,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  chipText: { fontSize: 11, fontWeight: '700', color: Theme.colors.textSecondary },
  gramsRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
  gramsInput: {
    width: 78,
    backgroundColor: Theme.colors.surfaceElevated,
    borderColor: Theme.colors.border,
    borderWidth: 1,
    borderRadius: Theme.radius.sm,
    color: Theme.colors.text,
    textAlign: 'center',
    paddingVertical: 6,
    fontSize: Theme.fontSize.sm,
    fontWeight: '800',
  },
  mealRow: { flexDirection: 'row', gap: 6 },
  mealPill: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: Theme.radius.full,
    backgroundColor: Theme.colors.surfaceElevated,
    borderColor: Theme.colors.border,
    borderWidth: 1,
    alignItems: 'center',
  },
  mealText: { fontSize: 11, fontWeight: '700', color: Theme.colors.textSecondary },
  mealTextActive: { color: Theme.colors.text },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: Theme.radius.md,
    paddingVertical: 14,
  },
  primaryBtnText: { color: Theme.colors.text, fontSize: Theme.fontSize.sm, fontWeight: '800' },
  outlineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: Theme.radius.md,
    borderWidth: 1,
    paddingVertical: 12,
    backgroundColor: Theme.colors.surface,
  },
  outlineBtnText: { color: Theme.colors.text, fontSize: Theme.fontSize.sm, fontWeight: '700' },
  warnBox: { gap: Theme.spacing.sm },
  warnText: { color: Theme.colors.danger, fontSize: Theme.fontSize.xs, fontWeight: '700', textAlign: 'center' },
  errorBoundaryWrap: {
    flex: 1,
    backgroundColor: Theme.colors.background,
    padding: Theme.spacing.md,
    justifyContent: 'center',
  },
  cancelLink: { alignSelf: 'center', paddingVertical: 6 },
  disabled: { opacity: 0.6 },
  cameraWrap: { gap: Theme.spacing.md },
  cameraFrame: {
    width: '100%',
    height: 400,
    borderRadius: Theme.radius.lg,
    overflow: 'hidden',
    backgroundColor: '#000',
    borderWidth: 1,
    borderColor: Theme.colors.border,
  },
  cameraPreview: { flex: 1 },
  cameraOverlay: {
    position: 'absolute',
    bottom: 14,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  cameraHint: {
    backgroundColor: 'rgba(11,11,15,0.7)',
    color: Theme.colors.text,
    fontSize: 12,
    fontWeight: '700',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: Theme.radius.full,
    overflow: 'hidden',
  },
  cameraControls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingVertical: 6,
  },
  ctrlSideBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    width: 68,
  },
  ctrlLabel: {
    fontSize: 11,
    color: Theme.colors.textSecondary,
    fontWeight: '600',
  },
  shutterOuter: {
    width: 74,
    height: 74,
    borderRadius: 37,
    borderWidth: 4,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  shutterInner: {
    width: 56,
    height: 56,
    borderRadius: 28,
  },
});
