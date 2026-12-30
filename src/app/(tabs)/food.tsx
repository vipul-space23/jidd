import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Animated,
  Image,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { CalorieRing } from '@/components/CalorieRing';
import { FoodDishBadge, ProteinTag } from '@/components/FoodDishBadge';
import { FoodSheet } from '@/components/FoodSheet';
import { GlassCard } from '@/components/GlassCard';
import { MacroBar } from '@/components/MacroBar';
import { PressableScale, Reveal } from '@/components/motion';
import foodsRaw from '@/data/foods.json';
import { en } from '@/i18n/en';
import { getItem, setItem, STORAGE_KEYS } from '@/lib/storage';
import { calculateTargets } from '@/logic/calculator';
import {
  type DietPreference,
  estimateFoodPriceInr,
  type FoodPrefs,
  isNonVeg,
} from '@/logic/foodDiet';
import {
  comboToLoggedEntries,
  generateDayCombo,
} from '@/logic/mealGenerator';
import { getTodayIso } from '@/logic/plan90';
import { useAccent } from '@/theme/AccentContext';
import { Theme } from '@/theme/theme';
import type {
  FoodItem,
  FoodLogsByDate,
  LoggedFoodEntry,
  MealType,
} from '@/types/food';
import type { UserProfile } from '@/types/profile';

const BASE_FOODS = foodsRaw as FoodItem[];
const MEALS: MealType[] = ['breakfast', 'lunch', 'dinner', 'snacks'];
const USE_NATIVE_DRIVER = Platform.OS !== 'web';

type ActivePanel = 'none' | 'search' | 'custom';

/** Meal most likely being logged right now, so the right tab is already open. */
function getMealForNow(): MealType {
  const hour = new Date().getHours();
  if (hour < 11) return 'breakfast';
  if (hour < 16) return 'lunch';
  if (hour < 19) return 'snacks';
  return 'dinner';
}

function makeEntryId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

function FoodEntryRow({
  entry,
  onToggle,
  onRemove,
  onOpenPhoto,
}: {
  entry: LoggedFoodEntry;
  onToggle: () => void;
  onRemove: () => void;
  onOpenPhoto: () => void;
}) {
  const eaten = entry.eaten === true;
  const [pop] = useState(() => new Animated.Value(1));

  const handlePress = () => {
    Animated.sequence([
      Animated.spring(pop, { toValue: 1.04, friction: 4, tension: 180, useNativeDriver: USE_NATIVE_DRIVER }),
      Animated.spring(pop, { toValue: 1, friction: 5, tension: 150, useNativeDriver: USE_NATIVE_DRIVER }),
    ]).start();
    onToggle();
  };

  const estPrice = Math.max(
    1,
    Math.round(
      estimateFoodPriceInr({
        id: entry.foodId,
        name: entry.name,
        unit: entry.unit,
        calories: entry.calories,
        protein: entry.protein,
        carbs: entry.carbs,
        fat: entry.fat,
      }) * (entry.qty || 1)
    )
  );

  return (
    <Animated.View
      style={[
        styles.entryRow,
        eaten && styles.entryRowEaten,
        { transform: [{ scale: pop }] },
      ]}>
      <PressableScale onPress={handlePress} hitSlop={8}>
        <Ionicons
          name={eaten ? 'checkbox' : 'square-outline'}
          size={22}
          color={eaten ? Theme.colors.success : Theme.colors.textMuted}
        />
      </PressableScale>
      <PressableScale onPress={onOpenPhoto} accessibilityLabel={`View photo of ${entry.name}`}>
        {entry.photoUri ? (
          <Image
            source={{ uri: entry.photoUri }}
            style={styles.scannedThumb}
            resizeMode="cover"
          />
        ) : (
          <FoodDishBadge foodId={entry.foodId} name={entry.name} size={52} popOn={eaten} />
        )}
      </PressableScale>
      <PressableScale style={styles.foodInfo} onPress={handlePress}>
        <Text style={[styles.foodName, eaten && styles.foodNameEaten]}>
          {entry.name}
          {entry.grams ? ` (${entry.grams}g)` : ` × ${entry.qty}`}
        </Text>
        <Text style={styles.foodMeta}>
          {entry.calories} kcal{entry.estimated ? ' (est.)' : ''} •{' '}
          <Text style={styles.priceInline}>~₹{estPrice}</Text> •{' '}
          {entry.time ? `${entry.time} • ` : ''}
          {eaten ? 'Eaten' : 'Tap when eaten'}
        </Text>
        <ProteinTag grams={entry.protein} />
      </PressableScale>
      <PressableScale onPress={onRemove} hitSlop={8}>
        <Ionicons name="trash-outline" size={18} color={Theme.colors.textMuted} />
      </PressableScale>
    </Animated.View>
  );
}

const DIET_CHOICES: { key: DietPreference; emoji: string; title: string; sub: string }[] = [
  {
    key: 'veg',
    emoji: '🥗',
    title: 'Vegetarian (Veg)',
    sub: 'Paneer, dal, curd, soy chunks, chana, oats & tofu',
  },
  {
    key: 'nonveg',
    emoji: '🍗',
    title: 'Non-Vegetarian (Non-Veg)',
    sub: 'Eggs, chicken, fish + high-protein veg staples',
  },
  {
    key: 'mixed',
    emoji: '🍳',
    title: 'Mixed (Veg + Non-Veg)',
    sub: 'Daily combined routine most people follow best',
  },
];

const BUDGET_PRESETS = [
  { value: 100, label: '₹100 / day', tag: 'Suggested' },
  { value: 150, label: '₹150 / day', tag: 'Balanced' },
  { value: 200, label: '₹200 / day', tag: 'Flexible' },
  { value: 300, label: '₹300+ / day', tag: 'High Protein' },
];

export default function FoodScreen() {
  const { accent, accentSoft } = useAccent();
  const params = useLocalSearchParams<{ meal?: MealType }>();
  const [date, setDate] = useState(getTodayIso);
  const [meal, setMeal] = useState<MealType>(getMealForNow);
  const [openFood, setOpenFood] = useState<FoodItem | null>(null);
  const [panel, setPanel] = useState<ActivePanel>('none');

  const [prefsLoaded, setPrefsLoaded] = useState(false);
  const [foodPrefs, setFoodPrefs] = useState<FoodPrefs | null>(null);
  const [setupStep, setSetupStep] = useState<0 | 1 | 2>(0);
  const [draftDiet, setDraftDiet] = useState<DietPreference>('mixed');
  const [draftBudget, setDraftBudget] = useState('100');
  const [editingPrefs, setEditingPrefs] = useState(false);

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [customFoods, setCustomFoods] = useState<FoodItem[]>([]);
  const [todayEntries, setTodayEntries] = useState<LoggedFoodEntry[]>([]);

  // Search state
  const [query, setQuery] = useState('');
  const [selectedFood, setSelectedFood] = useState<FoodItem | null>(null);
  const [qty, setQty] = useState('1');

  const [genPulse] = useState(() => new Animated.Value(1));

  const isFirstTimeEmpty = todayEntries.length === 0 && panel === 'none';

  useEffect(() => {
    if (!isFirstTimeEmpty) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(genPulse, { toValue: 1.03, duration: 900, useNativeDriver: USE_NATIVE_DRIVER }),
        Animated.timing(genPulse, { toValue: 1, duration: 900, useNativeDriver: USE_NATIVE_DRIVER }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [genPulse, isFirstTimeEmpty]);

  // Custom food state
  const [cName, setCName] = useState('');
  const [cUnit, setCUnit] = useState('1 serving');
  const [cCal, setCCal] = useState('');
  const [cPro, setCPro] = useState('');
  const [cCarb, setCCarb] = useState('');
  const [cFat, setCFat] = useState('');

  useFocusEffect(
    useCallback(() => {
      let active = true;
      // This tab stays mounted overnight, so pick up a new day on every visit.
      const today = getTodayIso();
      setDate(today);
      // Home links here with the meal to log. Clear it so later visits keep the chosen tab.
      if (params.meal && MEALS.includes(params.meal)) {
        setMeal(params.meal);
        router.setParams({ meal: undefined });
      }
      Promise.all([
        getItem<UserProfile>(STORAGE_KEYS.PROFILE),
        getItem<FoodItem[]>(STORAGE_KEYS.CUSTOM_FOODS),
        getItem<FoodLogsByDate>(STORAGE_KEYS.FOOD_LOGS),
        getItem<FoodPrefs>(STORAGE_KEYS.FOOD_PREFS),
      ]).then(([savedProfile, savedCustom, savedLogs, savedPrefs]) => {
        if (!active) return;
        setProfile(savedProfile);
        setCustomFoods(savedCustom ?? []);
        setTodayEntries(savedLogs?.[today] ?? []);
        if (savedPrefs) {
          setFoodPrefs(savedPrefs);
          setDraftDiet(savedPrefs.diet);
          setDraftBudget(String(savedPrefs.budgetInr));
        }
        setPrefsLoaded(true);
      });
      return () => {
        active = false;
      };
    }, [params.meal])
  );

  const allFoods = useMemo(() => [...customFoods, ...BASE_FOODS], [customFoods]);
  const filteredFoods = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return allFoods
      .filter((f) => f.name.toLowerCase().includes(q) && (foodPrefs?.diet !== 'veg' || !isNonVeg(f)))
      .slice(0, 10);
  }, [allFoods, foodPrefs?.diet, query]);

  const targets = profile ? calculateTargets(profile) : null;

  const totals = useMemo(() => {
    return todayEntries
      .filter((e) => e.eaten === true)
      .reduce(
        (acc, e) => ({
          calories: acc.calories + e.calories,
          protein: acc.protein + e.protein,
          carbs: acc.carbs + e.carbs,
          fat: acc.fat + e.fat,
        }),
        { calories: 0, protein: 0, carbs: 0, fat: 0 }
      );
  }, [todayEntries]);

  const mealEntries = todayEntries.filter((e) => e.meal === meal);
  const mealEatenKcal = Math.round(
    mealEntries.filter((e) => e.eaten === true).reduce((s, e) => s + e.calories, 0)
  );

  const saveEntries = async (nextEntries: LoggedFoodEntry[]) => {
    setTodayEntries(nextEntries);
    const allLogs = (await getItem<FoodLogsByDate>(STORAGE_KEYS.FOOD_LOGS)) ?? {};
    await setItem(STORAGE_KEYS.FOOD_LOGS, { ...allLogs, [date]: nextEntries });
  };

  const handleAddFood = async () => {
    if (!selectedFood) return;
    const parsedQty = Math.max(0.25, Number(qty) || 1);
    const entry: LoggedFoodEntry = {
      id: makeEntryId(),
      foodId: selectedFood.id,
      name: selectedFood.name,
      unit: selectedFood.unit,
      qty: parsedQty,
      meal,
      calories: Math.round(selectedFood.calories * parsedQty),
      protein: Number((selectedFood.protein * parsedQty).toFixed(1)),
      carbs: Number((selectedFood.carbs * parsedQty).toFixed(1)),
      fat: Number((selectedFood.fat * parsedQty).toFixed(1)),
      eaten: false,
    };
    await saveEntries([...todayEntries, entry]);
    setSelectedFood(null);
    setQuery('');
    setQty('1');
    setPanel('none');
  };

  const handleToggleEaten = async (id: string) => {
    await saveEntries(todayEntries.map((e) => (e.id === id ? { ...e, eaten: !e.eaten } : e)));
  };

  const handleRemoveEntry = async (id: string) => {
    await saveEntries(todayEntries.filter((e) => e.id !== id));
  };

  const hasGenerated = todayEntries.some((e) => e.generated);
  // A generated meal that was already eaten is finished, so it is not filled again.
  const finishedMeals = new Set(
    todayEntries.filter((e) => e.generated && e.eaten === true).map((e) => e.meal)
  );
  const allFinished = finishedMeals.size === MEALS.length;

  /** Fills the day. Foods that were eaten or added by hand are always kept. */
  const handleGenerate = async () => {
    const kept = todayEntries.filter((e) => e.eaten === true || !e.generated);
    const fresh = comboToLoggedEntries(generateDayCombo(targets, 0, foodPrefs?.diet)).filter(
      (e) => !finishedMeals.has(e.meal)
    );
    setPanel('none');
    await saveEntries([...kept, ...fresh]);
  };

  const handleSaveCustom = async () => {
    if (!cName.trim() || !Number(cCal)) return;
    const item: FoodItem = {
      id: `custom-${makeEntryId()}`,
      name: cName.trim(),
      unit: cUnit.trim() || '1 serving',
      calories: Number(cCal) || 0,
      protein: Number(cPro) || 0,
      carbs: Number(cCarb) || 0,
      fat: Number(cFat) || 0,
      custom: true,
    };
    const nextCustom = [item, ...customFoods];
    setCustomFoods(nextCustom);
    await setItem(STORAGE_KEYS.CUSTOM_FOODS, nextCustom);
    setSelectedFood(item);
    setPanel('search');
    setCName('');
    setCCal('');
    setCPro('');
    setCCarb('');
    setCFat('');
  };

  const handleSaveFoodPrefs = async () => {
    const budgetInr = Math.max(50, Math.round(Number(draftBudget) || 100));
    const next: FoodPrefs = {
      diet: draftDiet,
      budgetInr,
      completedSetup: true,
    };
    setFoodPrefs(next);
    setEditingPrefs(false);
    await setItem(STORAGE_KEYS.FOOD_PREFS, next);
  };

  // First-time Food Setup Wizard (Diet -> Daily Budget INR -> Protein Target)
  if (prefsLoaded && (!foodPrefs?.completedSetup || editingPrefs)) {
    const dailyProtein = targets?.proteinG ?? 120;
    const dailyKcal = targets?.targetCalories ?? 2000;
    const dailyCarbs = targets?.carbsG ?? 220;
    const dailyFat = targets?.fatG ?? 60;

    return (
      <ScrollView style={styles.scroll} contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <Reveal key={`food-setup-${setupStep}`} style={styles.wizardWrap}>
          <View style={styles.dotsRow}>
            <View style={[styles.dot, setupStep === 0 ? { width: 22, backgroundColor: accent } : styles.dotOff]} />
            <View style={[styles.dot, setupStep === 1 ? { width: 22, backgroundColor: accent } : styles.dotOff]} />
            <View style={[styles.dot, setupStep === 2 ? { width: 22, backgroundColor: accent } : styles.dotOff]} />
          </View>

          {setupStep === 0 ? (
            <GlassCard style={styles.card}>
              <Text style={[styles.setupKicker, { color: accent }]}>STEP 1 OF 3 • DIET</Text>
              <Text style={styles.setupTitle}>What do you eat?</Text>
              <Text style={styles.setupSub}>
                We&apos;ll tailor your daily food list & combos to match your routine.
              </Text>
              <View style={styles.choiceList}>
                {DIET_CHOICES.map((c) => {
                  const active = draftDiet === c.key;
                  return (
                    <PressableScale
                      key={c.key}
                      onPress={() => setDraftDiet(c.key)}
                      style={[
                        styles.choiceCard,
                        active && { borderColor: accent, backgroundColor: accentSoft },
                      ]}>
                      <Text style={styles.choiceEmoji}>{c.emoji}</Text>
                      <View style={styles.flex1}>
                        <Text style={[styles.choiceTitle, active && { color: accent }]}>{c.title}</Text>
                        <Text style={styles.choiceSub}>{c.sub}</Text>
                      </View>
                      {active ? <Ionicons name="checkmark-circle" size={22} color={accent} /> : null}
                    </PressableScale>
                  );
                })}
              </View>
              <PressableScale
                onPress={() => setSetupStep(1)}
                style={[styles.setupNextBtn, { backgroundColor: accent }]}>
                <Text style={styles.setupNextText}>Next: Daily Budget →</Text>
              </PressableScale>
            </GlassCard>
          ) : setupStep === 1 ? (
            <GlassCard style={styles.card}>
              <Text style={[styles.setupKicker, { color: accent }]}>STEP 2 OF 3 • BUDGET (INR)</Text>
              <Text style={styles.setupTitle}>Daily Food Budget</Text>
              <Text style={styles.setupSub}>
                Even <Text style={{ color: Theme.colors.success, fontWeight: '800' }}>~₹100 / day</Text> works great with eggs, soy chunks, dal, oats, banana & roasted chana.
              </Text>

              <View style={styles.budgetGrid}>
                {BUDGET_PRESETS.map((b) => {
                  const active = Number(draftBudget) === b.value;
                  return (
                    <PressableScale
                      key={b.value}
                      onPress={() => setDraftBudget(String(b.value))}
                      style={[
                        styles.budgetPill,
                        active && { borderColor: accent, backgroundColor: accentSoft },
                      ]}>
                      <Text style={[styles.budgetVal, active && { color: accent }]}>{b.label}</Text>
                      <Text style={styles.budgetTag}>{b.tag}</Text>
                    </PressableScale>
                  );
                })}
              </View>

              <View style={styles.customBudgetRow}>
                <Text style={styles.setupSub}>Or enter custom INR/day:</Text>
                <TextInput
                  style={styles.customBudgetInput}
                  value={draftBudget}
                  onChangeText={setDraftBudget}
                  keyboardType="numeric"
                  maxLength={5}
                  placeholder="100"
                  placeholderTextColor={Theme.colors.textMuted}
                />
              </View>

              <View style={styles.setupNavRow}>
                <PressableScale style={styles.setupBackBtn} onPress={() => setSetupStep(0)}>
                  <Text style={styles.setupBackText}>← Back</Text>
                </PressableScale>
                <PressableScale
                  style={[styles.setupNextBtn, styles.flex1, { backgroundColor: accent }]}
                  onPress={() => setSetupStep(2)}>
                  <Text style={styles.setupNextText}>Next: Protein Target →</Text>
                </PressableScale>
              </View>
            </GlassCard>
          ) : (
            <GlassCard style={[styles.card, { borderColor: accent }]}>
              <Text style={[styles.setupKicker, { color: accent }]}>STEP 3 OF 3 • DAILY TARGET</Text>
              <Text style={styles.setupTitle}>Your Daily Protein Goal</Text>
              <Text style={styles.setupSub}>
                Calculated from your profile stats, goal & activity level.
              </Text>

              <View style={[styles.proteinHeroBox, { backgroundColor: accentSoft, borderColor: accent }]}>
                <Text style={[styles.proteinHeroVal, { color: accent }]}>{dailyProtein}g</Text>
                <Text style={styles.proteinHeroLbl}>PROTEIN PER DAY</Text>
              </View>

              <View style={styles.macroSummaryRow}>
                <View style={styles.macroSummaryPill}>
                  <Text style={styles.macroSummaryVal}>{dailyKcal}</Text>
                  <Text style={styles.macroSummaryLbl}>kcal / day</Text>
                </View>
                <View style={styles.macroSummaryPill}>
                  <Text style={styles.macroSummaryVal}>{dailyCarbs}g</Text>
                  <Text style={styles.macroSummaryLbl}>Carbs</Text>
                </View>
                <View style={styles.macroSummaryPill}>
                  <Text style={styles.macroSummaryVal}>{dailyFat}g</Text>
                  <Text style={styles.macroSummaryLbl}>Fat</Text>
                </View>
              </View>

              <Text style={styles.setupSub}>
                Plan:{' '}
                <Text style={{ color: Theme.colors.text, fontWeight: '800' }}>
                  {draftDiet === 'veg' ? 'Veg Only' : draftDiet === 'nonveg' ? 'Non-Veg' : 'Mixed'}
                </Text>{' '}
                • Budget:{' '}
                <Text style={{ color: Theme.colors.success, fontWeight: '800' }}>
                  ₹{Math.max(50, Math.round(Number(draftBudget) || 100))}/day
                </Text>
              </Text>

              <View style={styles.setupNavRow}>
                <PressableScale style={styles.setupBackBtn} onPress={() => setSetupStep(1)}>
                  <Text style={styles.setupBackText}>← Back</Text>
                </PressableScale>
                <PressableScale
                  style={[styles.setupNextBtn, styles.flex1, { backgroundColor: accent }]}
                  onPress={() => void handleSaveFoodPrefs()}>
                  <Text style={styles.setupNextText}>Show My Food Plan →</Text>
                </PressableScale>
              </View>
            </GlassCard>
          )}
        </Reveal>
      </ScrollView>
    );
  }

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      {/* Editable Diet & Budget Chip */}
      {foodPrefs ? (
        <PressableScale
          onPress={() => {
            setSetupStep(0);
            setEditingPrefs(true);
          }}
          style={styles.prefChip}>
          <Text style={styles.prefChipText}>
            {foodPrefs.diet === 'veg'
              ? '🥗 Veg'
              : foodPrefs.diet === 'nonveg'
                ? '🍗 Non-Veg'
                : '🍳 Mixed (Veg + Non-Veg)'}{' '}
            • ₹{foodPrefs.budgetInr}/day
          </Text>
          <Ionicons name="create-outline" size={16} color={accent} />
        </PressableScale>
      ) : null}

      {/* 1. Ring + Macros Summary Card (matching reference layout) */}
      <Reveal>
        <GlassCard style={styles.ringSummaryCard}>
          <CalorieRing
            consumed={Math.round(totals.calories)}
            target={targets?.targetCalories ?? 2000}
            size={134}
            strokeWidth={11}
          />
          <View style={styles.ringMacrosCol}>
            <Text style={styles.kcalLeftTitle}>
              {Math.max(0, (targets?.targetCalories ?? 2000) - Math.round(totals.calories))}{' '}
              <Text style={styles.kcalLeftSub}>kcal left</Text>
            </Text>
            <MacroBar
              label={en.dashboard.protein}
              consumed={Math.round(totals.protein)}
              target={targets?.proteinG ?? 120}
              color="#60A5FA"
            />
            <MacroBar
              label={en.dashboard.carbs}
              consumed={Math.round(totals.carbs)}
              target={targets?.carbsG ?? 220}
              color={Theme.colors.warning}
            />
            <MacroBar
              label={en.dashboard.fat}
              consumed={Math.round(totals.fat)}
              target={targets?.fatG ?? 60}
              color="#F87171"
            />
          </View>
        </GlassCard>
      </Reveal>

      {/* First-time empty state: Big interactive Generate hero button */}
      {isFirstTimeEmpty ? (
        <Animated.View style={{ transform: [{ scale: genPulse }] }}>
          <PressableScale
            onPress={() => void handleGenerate()}
            style={[styles.heroGenBtn, { backgroundColor: accent }]}>
            <Ionicons name="sparkles" size={22} color={Theme.colors.text} />
            <View>
              <Text style={styles.heroGenTitle}>Generate My Day&apos;s Meals</Text>
              <Text style={styles.heroGenSub}>
                Natural Indian whole foods matched to your target
              </Text>
            </View>
          </PressableScale>
        </Animated.View>
      ) : null}

      {/* 2. 3-Tile Quick Action Row (Scan Food / Find Food / Explore) */}
      <View style={styles.tilesRow}>
        <PressableScale
          onPress={() => router.push('/food-scan')}
          accessibilityLabel="Scan food photo"
          style={[styles.quickTile, styles.tileBlue]}>
          <Ionicons name="camera-outline" size={22} color="#60A5FA" />
          <Text style={styles.quickTileLabel}>Scan</Text>
        </PressableScale>

        <PressableScale
          onPress={() => router.push('/recipes' as never)}
          accessibilityLabel="Gym recipes"
          style={[styles.quickTile, styles.tileAmber]}>
          <Ionicons name="book-outline" size={22} color={Theme.colors.warning} />
          <Text style={styles.quickTileLabel}>Recipes</Text>
        </PressableScale>

        <PressableScale
          onPress={() => router.push('/foods-explore')}
          style={[styles.quickTile, styles.tileRose]}>
          <Ionicons name="restaurant-outline" size={22} color="#F87171" />
          <Text style={styles.quickTileLabel}>Explore</Text>
        </PressableScale>
      </View>

      {/* Shuffle / Generate strip (keeps existing generator handy) */}
      <PressableScale
        onPress={() => void handleGenerate()}
        disabled={allFinished}
        style={[styles.genStrip, allFinished && styles.disabled]}>
        <Ionicons name="shuffle" size={16} color={accent} />
        <Text style={[styles.genStripText, { color: accent }]}>
          {allFinished
            ? 'All meals completed today'
            : hasGenerated
              ? 'Shuffle today’s meal combo'
              : 'Generate today’s meal combo'}
        </Text>
      </PressableScale>

      {/* Today's Meals Summary Card (Breakfast / Lunch / Snacks / Dinner) */}
      <View style={styles.todayHeader}>
        <Text style={styles.todayTitle}>Today&apos;s meals</Text>
        <PressableScale onPress={() => router.push('/foods-explore')}>
          <Text style={[styles.seeAllText, { color: accent }]}>See all</Text>
        </PressableScale>
      </View>
      <GlassCard style={styles.mealsSummaryCard}>
        {(
          [
            { key: 'breakfast', icon: 'cafe-outline', bg: 'rgba(245, 158, 11, 0.16)', color: '#F59E0B' },
            { key: 'lunch', icon: 'sunny-outline', bg: 'rgba(34, 197, 94, 0.16)', color: '#22C55E' },
            { key: 'snacks', icon: 'nutrition-outline', bg: 'rgba(248, 113, 113, 0.16)', color: '#F87171' },
            { key: 'dinner', icon: 'moon-outline', bg: 'rgba(96, 165, 250, 0.16)', color: '#60A5FA' },
          ] as const
        ).map((m, idx) => {
          const entries = todayEntries.filter((e) => e.meal === m.key);
          const kcal = Math.round(entries.reduce((s, e) => s + e.calories, 0));
          const namesPreview =
            entries.length > 0
              ? entries
                  .slice(0, 2)
                  .map((e) => e.name)
                  .join(', ')
              : 'Nothing logged yet';
          const isActive = meal === m.key;
          return (
            <View
              key={m.key}
              style={[
                styles.summaryMealRow,
                idx > 0 && styles.summaryMealDivider,
                isActive && { backgroundColor: 'rgba(255,255,255,0.04)' },
              ]}>
              <PressableScale
                style={styles.summaryMealLeft}
                onPress={() => setMeal(m.key)}>
                <View style={[styles.summaryMealIcon, { backgroundColor: m.bg }]}>
                  <Ionicons name={m.icon} size={20} color={m.color} />
                </View>
                <View style={styles.flex1}>
                  <Text style={[styles.summaryMealTitle, isActive && { color: accent }]}>
                    {en.food.meals[m.key]}
                  </Text>
                  <Text style={styles.summaryMealSub} numberOfLines={1}>
                    {namesPreview}
                  </Text>
                </View>
              </PressableScale>
              {kcal > 0 ? <Text style={styles.summaryMealKcal}>{kcal} kcal</Text> : null}
              <PressableScale
                onPress={() => {
                  setMeal(m.key);
                  setPanel('search');
                }}
                style={[styles.summaryPlusBtn, { backgroundColor: Theme.colors.success }]}
                accessibilityLabel={`Add food to ${en.food.meals[m.key]}`}>
                <Ionicons name="add" size={18} color="#fff" />
              </PressableScale>
            </View>
          );
        })}
      </GlassCard>

      {/* Active Panel (only ONE shows at a time) */}
      {panel === 'search' ? (
        <Reveal>
        <GlassCard style={styles.card}>
          <View style={styles.rowBetween}>
            <Text style={styles.label}>Add to {en.food.meals[meal]}</Text>
            <PressableScale onPress={() => setPanel('custom')}>
              <Text style={[styles.linkText, { color: accent }]}>+ Custom</Text>
            </PressableScale>
          </View>
          <TextInput
            style={styles.input}
            value={query}
            onChangeText={(t) => {
              setQuery(t);
              if (selectedFood) setSelectedFood(null);
            }}
            placeholder={en.food.searchPlaceholder}
            placeholderTextColor={Theme.colors.textMuted}
          />
          {filteredFoods.length > 0 && !selectedFood ? (
            <View style={styles.dropdown}>
              {filteredFoods.map((item) => (
                <PressableScale
                  key={item.id}
                  style={styles.dropdownItem}
                  onPress={() => {
                    setSelectedFood(item);
                    setQuery(item.name);
                  }}>
                  <PressableScale onPress={() => setOpenFood(item)} accessibilityLabel={`View photo of ${item.name}`}>
                    <FoodDishBadge foodId={item.id} name={item.name} size={48} />
                  </PressableScale>
                  <View style={styles.foodInfo}>
                    <Text style={styles.foodName}>{item.name}</Text>
                    <Text style={styles.foodMeta}>{item.unit} • {item.calories} kcal</Text>
                    <ProteinTag grams={item.protein} />
                  </View>
                </PressableScale>
              ))}
            </View>
          ) : null}
          {selectedFood ? (
            <View style={styles.selectedBox}>
              <Text style={[styles.foodName, { color: accent }]}>{selectedFood.name}</Text>
              <View style={styles.qtyRow}>
                <Text style={styles.foodMeta}>Qty</Text>
                <TextInput style={styles.qtyInput} value={qty} onChangeText={setQty} keyboardType="decimal-pad" />
                <PressableScale style={[styles.primaryBtn, { backgroundColor: accent }]} onPress={() => void handleAddFood()}>
                  <Text style={styles.primaryBtnText}>Add</Text>
                </PressableScale>
              </View>
            </View>
          ) : null}
        </GlassCard>
        </Reveal>
      ) : null}

      {panel === 'custom' ? (
        <Reveal>
        <GlassCard style={styles.card}>
          <View style={styles.rowBetween}>
            <Text style={styles.label}>Custom Food</Text>
            <PressableScale onPress={() => setPanel('search')}>
              <Text style={styles.foodMeta}>Back</Text>
            </PressableScale>
          </View>
          <TextInput style={styles.input} placeholder="Food name" placeholderTextColor={Theme.colors.textMuted} value={cName} onChangeText={setCName} />
          <TextInput style={styles.input} placeholder="Unit (e.g. 1 bowl)" placeholderTextColor={Theme.colors.textMuted} value={cUnit} onChangeText={setCUnit} />
          <View style={styles.macroInputs}>
            <TextInput style={styles.macroInput} placeholder="kcal" placeholderTextColor={Theme.colors.textMuted} keyboardType="numeric" value={cCal} onChangeText={setCCal} />
            <TextInput style={styles.macroInput} placeholder="P (g)" placeholderTextColor={Theme.colors.textMuted} keyboardType="decimal-pad" value={cPro} onChangeText={setCPro} />
            <TextInput style={styles.macroInput} placeholder="C (g)" placeholderTextColor={Theme.colors.textMuted} keyboardType="decimal-pad" value={cCarb} onChangeText={setCCarb} />
            <TextInput style={styles.macroInput} placeholder="F (g)" placeholderTextColor={Theme.colors.textMuted} keyboardType="decimal-pad" value={cFat} onChangeText={setCFat} />
          </View>
          <PressableScale style={[styles.primaryBtn, { backgroundColor: accent }]} onPress={() => void handleSaveCustom()}>
            <Text style={styles.primaryBtnText}>Save Food</Text>
          </PressableScale>
        </GlassCard>
        </Reveal>
      ) : null}

      {/* 3. Meal Tabs */}
      <View style={styles.mealTabs}>
        {MEALS.map((m) => {
          const active = m === meal;
          return (
            <PressableScale
              key={m}
              onPress={() => setMeal(m)}
              style={[
                styles.mealTab,
                active && { backgroundColor: accent, borderColor: accent },
              ]}>
              <Text style={[styles.mealTabText, active && styles.mealTabTextActive]}>
                {en.food.meals[m]}
              </Text>
            </PressableScale>
          );
        })}
      </View>

      {/* 4. Clean List for Selected Meal */}
      <View style={styles.list}>
        <Text style={styles.foodMeta}>
          {en.food.meals[meal]} eaten: {mealEatenKcal} kcal
        </Text>
        {mealEntries.length === 0 ? (
          <Reveal key={meal} style={styles.emptyCard}>
            <Text style={styles.foodMeta}>{en.food.emptyMeal}</Text>
          </Reveal>
        ) : (
          mealEntries.map((entry, idx) => (
            <Reveal key={entry.id} index={idx}>
              <FoodEntryRow
                entry={entry}
                onToggle={() => void handleToggleEaten(entry.id)}
                onRemove={() => void handleRemoveEntry(entry.id)}
                onOpenPhoto={() => setOpenFood({ ...entry, id: entry.foodId })}
              />
            </Reveal>
          ))
        )}
      </View>

      <FoodSheet food={openFood} onClose={() => setOpenFood(null)} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: Theme.colors.background },
  container: { padding: Theme.spacing.md, gap: Theme.spacing.md, paddingBottom: Theme.spacing.xl },
  flex1: { flex: 1 },
  foodInfo: { flex: 1, gap: 3 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  card: {
    gap: Theme.spacing.sm,
  },
  cardTitle: { fontSize: Theme.fontSize.md, fontWeight: '800', color: Theme.colors.text },
  label: { fontSize: 11, fontWeight: '800', color: Theme.colors.textSecondary, textTransform: 'uppercase', letterSpacing: 0.6 },
  linkText: { fontSize: Theme.fontSize.xs, fontWeight: '700' },
  kcalText: { fontSize: Theme.fontSize.md, fontWeight: '800' },
  kcalSub: { color: Theme.colors.textSecondary, fontSize: Theme.fontSize.xs, fontWeight: '600' },
  actionRow: { flexDirection: 'row', gap: Theme.spacing.xs },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: Theme.colors.surface,
    borderColor: Theme.colors.border,
    borderWidth: 1,
    borderRadius: Theme.radius.md,
    paddingVertical: 14,
  },
  generateBtn: { flex: 1.5 },
  disabled: { opacity: 0.5 },
  actionText: { color: Theme.colors.text, fontSize: Theme.fontSize.xs, fontWeight: '800' },
  heroGenBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    borderRadius: Theme.radius.lg,
    paddingVertical: 18,
    paddingHorizontal: Theme.spacing.md,
  },
  heroGenTitle: {
    color: Theme.colors.text,
    fontSize: Theme.fontSize.md,
    fontWeight: '900',
  },
  heroGenSub: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: 11,
    fontWeight: '600',
  },
  input: {
    backgroundColor: Theme.colors.surfaceElevated,
    borderColor: Theme.colors.border,
    borderWidth: 1,
    borderRadius: Theme.radius.md,
    color: Theme.colors.text,
    paddingHorizontal: Theme.spacing.sm,
    paddingVertical: 10,
    fontSize: Theme.fontSize.sm,
  },
  dropdown: { borderWidth: 1, borderColor: Theme.colors.border, borderRadius: Theme.radius.md, overflow: 'hidden' },
  dropdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Theme.spacing.sm,
    padding: Theme.spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Theme.colors.border,
    backgroundColor: Theme.colors.surfaceElevated,
  },
  selectedBox: { backgroundColor: Theme.colors.surfaceElevated, borderRadius: Theme.radius.md, padding: Theme.spacing.sm, gap: 6 },
  qtyRow: { flexDirection: 'row', alignItems: 'center', gap: Theme.spacing.sm },
  qtyInput: {
    width: 60,
    backgroundColor: Theme.colors.surface,
    borderColor: Theme.colors.border,
    borderWidth: 1,
    borderRadius: Theme.radius.sm,
    color: Theme.colors.text,
    paddingVertical: 6,
    textAlign: 'center',
    fontSize: Theme.fontSize.sm,
  },
  primaryBtn: { flex: 1, borderRadius: Theme.radius.sm, paddingVertical: 10, alignItems: 'center' },
  primaryBtnText: { color: Theme.colors.text, fontSize: Theme.fontSize.sm, fontWeight: '700' },
  macroInputs: { flexDirection: 'row', gap: Theme.spacing.xs },
  macroInput: {
    flex: 1,
    backgroundColor: Theme.colors.surfaceElevated,
    borderColor: Theme.colors.border,
    borderWidth: 1,
    borderRadius: Theme.radius.sm,
    color: Theme.colors.text,
    paddingVertical: 8,
    fontSize: Theme.fontSize.xs,
    textAlign: 'center',
  },
  mealTabs: { flexDirection: 'row', gap: Theme.spacing.xs },
  mealTab: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: Theme.radius.full,
    backgroundColor: Theme.colors.surface,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    alignItems: 'center',
  },
  mealTabText: { fontSize: 12, fontWeight: '700', color: Theme.colors.textSecondary },
  mealTabTextActive: { color: Theme.colors.text },
  list: { gap: Theme.spacing.xs },
  emptyCard: {
    backgroundColor: Theme.colors.surface,
    borderColor: Theme.colors.border,
    borderWidth: 1,
    borderRadius: Theme.radius.lg,
    padding: Theme.spacing.lg,
    alignItems: 'center',
  },
  entryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Theme.colors.surface,
    borderColor: Theme.colors.border,
    borderWidth: 1,
    borderRadius: Theme.radius.md,
    padding: Theme.spacing.sm,
    gap: Theme.spacing.sm,
  },
  entryRowEaten: { borderColor: Theme.colors.success },
  foodName: { fontSize: Theme.fontSize.sm, fontWeight: '700', color: Theme.colors.text },
  foodNameEaten: { color: Theme.colors.success },
  foodMeta: { fontSize: Theme.fontSize.xs, color: Theme.colors.textSecondary },
  cameraBtn: {
    width: 48,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Theme.colors.surface,
    borderWidth: 1.5,
    borderRadius: Theme.radius.md,
  },
  scannedThumb: {
    width: 52,
    height: 52,
    borderRadius: 12,
  },
  wizardWrap: { gap: Theme.spacing.md, paddingTop: Theme.spacing.sm },
  dotsRow: { flexDirection: 'row', justifyContent: 'center', gap: 6 },
  dot: { height: 6, width: 6, borderRadius: 3 },
  dotOff: { backgroundColor: Theme.colors.border },
  setupKicker: { fontSize: 10, fontWeight: '800', letterSpacing: 0.8 },
  setupTitle: { fontSize: Theme.fontSize.xl, fontWeight: '900', color: Theme.colors.text },
  setupSub: { fontSize: Theme.fontSize.xs, color: Theme.colors.textSecondary, lineHeight: 18 },
  choiceList: { gap: Theme.spacing.xs, marginTop: 4 },
  choiceCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Theme.spacing.sm,
    backgroundColor: Theme.colors.surfaceElevated,
    borderColor: Theme.colors.border,
    borderWidth: 1,
    borderRadius: Theme.radius.md,
    padding: Theme.spacing.md,
  },
  choiceEmoji: { fontSize: 24 },
  choiceTitle: { fontSize: Theme.fontSize.sm, fontWeight: '800', color: Theme.colors.text },
  choiceSub: { fontSize: 11, color: Theme.colors.textSecondary, marginTop: 1 },
  budgetGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Theme.spacing.xs, marginTop: 4 },
  budgetPill: {
    width: '48.5%',
    backgroundColor: Theme.colors.surfaceElevated,
    borderColor: Theme.colors.border,
    borderWidth: 1,
    borderRadius: Theme.radius.md,
    paddingVertical: 14,
    alignItems: 'center',
    gap: 2,
  },
  budgetVal: { fontSize: Theme.fontSize.md, fontWeight: '900', color: Theme.colors.text },
  budgetTag: { fontSize: 11, color: Theme.colors.textSecondary, fontWeight: '600' },
  customBudgetRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 6 },
  customBudgetInput: {
    width: 96,
    backgroundColor: Theme.colors.surfaceElevated,
    borderColor: Theme.colors.border,
    borderWidth: 1,
    borderRadius: Theme.radius.sm,
    color: Theme.colors.text,
    textAlign: 'center',
    paddingVertical: 8,
    fontSize: Theme.fontSize.sm,
    fontWeight: '800',
  },
  setupNavRow: { flexDirection: 'row', gap: Theme.spacing.sm, marginTop: 6 },
  setupBackBtn: {
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderRadius: Theme.radius.md,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    backgroundColor: Theme.colors.surface,
    justifyContent: 'center',
  },
  setupBackText: { color: Theme.colors.text, fontSize: Theme.fontSize.sm, fontWeight: '800' },
  setupNextBtn: {
    borderRadius: Theme.radius.md,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  setupNextText: { color: Theme.colors.text, fontSize: Theme.fontSize.sm, fontWeight: '900' },
  prefChip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Theme.colors.surface,
    borderColor: Theme.colors.border,
    borderWidth: 1,
    borderRadius: Theme.radius.full,
    paddingHorizontal: Theme.spacing.md,
    paddingVertical: 9,
  },
  prefChipText: { color: Theme.colors.text, fontSize: Theme.fontSize.xs, fontWeight: '700' },
  priceInline: { color: Theme.colors.success, fontWeight: '800' },
  proteinHeroBox: {
    borderWidth: 1.5,
    borderRadius: Theme.radius.lg,
    paddingVertical: 18,
    alignItems: 'center',
    gap: 2,
    marginTop: 4,
  },
  proteinHeroVal: { fontSize: 40, fontWeight: '900' },
  proteinHeroLbl: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.9,
    color: Theme.colors.textSecondary,
  },
  macroSummaryRow: { flexDirection: 'row', gap: Theme.spacing.xs },
  macroSummaryPill: {
    flex: 1,
    backgroundColor: Theme.colors.surfaceElevated,
    borderRadius: Theme.radius.md,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    paddingVertical: 10,
    alignItems: 'center',
    gap: 1,
  },
  macroSummaryVal: { fontSize: Theme.fontSize.md, fontWeight: '900', color: Theme.colors.text },
  macroSummaryLbl: { fontSize: 10, fontWeight: '600', color: Theme.colors.textSecondary },
  ringSummaryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Theme.spacing.md,
  },
  ringMacrosCol: {
    flex: 1,
    gap: 8,
  },
  kcalLeftTitle: {
    fontSize: Theme.fontSize.md,
    fontWeight: '900',
    color: Theme.colors.text,
  },
  kcalLeftSub: {
    fontSize: Theme.fontSize.xs,
    fontWeight: '600',
    color: Theme.colors.textSecondary,
  },
  tilesRow: {
    flexDirection: 'row',
    gap: Theme.spacing.xs,
  },
  quickTile: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: Theme.radius.md,
    borderWidth: 1,
    paddingVertical: 14,
  },
  tileBlue: { backgroundColor: 'rgba(96, 165, 250, 0.12)', borderColor: 'rgba(96, 165, 250, 0.28)' },
  tileAmber: { backgroundColor: 'rgba(245, 158, 11, 0.12)', borderColor: 'rgba(245, 158, 11, 0.28)' },
  tileRose: { backgroundColor: 'rgba(248, 113, 113, 0.12)', borderColor: 'rgba(248, 113, 113, 0.28)' },
  quickTileLabel: { fontSize: 12, fontWeight: '800', color: Theme.colors.text },
  genStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    borderRadius: Theme.radius.full,
    backgroundColor: Theme.colors.surface,
    borderWidth: 1,
    borderColor: Theme.colors.border,
  },
  genStripText: { fontSize: 12, fontWeight: '800' },
  todayHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 2,
  },
  todayTitle: { fontSize: Theme.fontSize.md, fontWeight: '900', color: Theme.colors.text },
  seeAllText: { fontSize: Theme.fontSize.xs, fontWeight: '800' },
  mealsSummaryCard: { padding: 0, overflow: 'hidden' },
  summaryMealRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Theme.spacing.sm,
    paddingHorizontal: Theme.spacing.md,
    paddingVertical: 12,
  },
  summaryMealDivider: { borderTopWidth: 1, borderTopColor: Theme.colors.border },
  summaryMealLeft: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: Theme.spacing.sm },
  summaryMealIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryMealTitle: { fontSize: Theme.fontSize.sm, fontWeight: '800', color: Theme.colors.text },
  summaryMealSub: { fontSize: 11, color: Theme.colors.textSecondary, marginTop: 1 },
  summaryMealKcal: { fontSize: Theme.fontSize.xs, fontWeight: '800', color: Theme.colors.text },
  summaryPlusBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
