import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Animated,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { FoodDishBadge } from '@/components/FoodDishBadge';
import { MacroBar } from '@/components/MacroBar';
import foodsRaw from '@/data/foods.json';
import { en } from '@/i18n/en';
import { getItem, setItem, STORAGE_KEYS } from '@/lib/storage';
import { calculateTargets } from '@/logic/calculator';
import {
  comboToLoggedEntries,
  type GeneratedDayCombo,
  generateDayCombo,
} from '@/logic/mealGenerator';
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

type ActivePanel = 'none' | 'search' | 'combo' | 'custom';

function getTodayDateString(): string {
  return new Date().toISOString().slice(0, 10);
}

function makeEntryId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

function FoodEntryRow({
  entry,
  onToggle,
  onRemove,
}: {
  entry: LoggedFoodEntry;
  onToggle: () => void;
  onRemove: () => void;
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

  return (
    <Animated.View
      style={[
        styles.entryRow,
        eaten && styles.entryRowEaten,
        { transform: [{ scale: pop }] },
      ]}>
      <Pressable onPress={handlePress} hitSlop={8}>
        <Ionicons
          name={eaten ? 'checkbox' : 'square-outline'}
          size={22}
          color={eaten ? Theme.colors.success : Theme.colors.textMuted}
        />
      </Pressable>
      <FoodDishBadge name={entry.name} size={34} animate={eaten} />
      <Pressable style={styles.flex1} onPress={handlePress}>
        <Text style={[styles.foodName, eaten && styles.foodNameEaten]}>
          {entry.name} × {entry.qty}
        </Text>
        <Text style={styles.foodMeta}>
          {entry.calories} kcal • {entry.protein}g P • {eaten ? 'Eaten' : 'Tap when eaten'}
        </Text>
      </Pressable>
      <Pressable onPress={onRemove} hitSlop={8}>
        <Ionicons name="trash-outline" size={18} color={Theme.colors.textMuted} />
      </Pressable>
    </Animated.View>
  );
}

export default function FoodScreen() {
  const { accent } = useAccent();
  const [date] = useState(getTodayDateString);
  const [meal, setMeal] = useState<MealType>('breakfast');
  const [panel, setPanel] = useState<ActivePanel>('none');

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [customFoods, setCustomFoods] = useState<FoodItem[]>([]);
  const [todayEntries, setTodayEntries] = useState<LoggedFoodEntry[]>([]);

  // Search state
  const [query, setQuery] = useState('');
  const [selectedFood, setSelectedFood] = useState<FoodItem | null>(null);
  const [qty, setQty] = useState('1');

  // Combo state
  const [comboSeed, setComboSeed] = useState(0);
  const [combo, setCombo] = useState<GeneratedDayCombo | null>(null);
  const [comboAdded, setComboAdded] = useState(false);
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
      Promise.all([
        getItem<UserProfile>(STORAGE_KEYS.PROFILE),
        getItem<FoodItem[]>(STORAGE_KEYS.CUSTOM_FOODS),
        getItem<FoodLogsByDate>(STORAGE_KEYS.FOOD_LOGS),
      ]).then(([savedProfile, savedCustom, savedLogs]) => {
        if (!active) return;
        setProfile(savedProfile);
        setCustomFoods(savedCustom ?? []);
        setTodayEntries(savedLogs?.[date] ?? []);
      });
      return () => {
        active = false;
      };
    }, [date])
  );

  const allFoods = useMemo(() => [...customFoods, ...BASE_FOODS], [customFoods]);
  const filteredFoods = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return allFoods.filter((f) => f.name.toLowerCase().includes(q)).slice(0, 10);
  }, [allFoods, query]);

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

  const handleGenerateCombo = () => {
    const nextSeed = combo ? comboSeed + 1 : comboSeed;
    setComboSeed(nextSeed);
    setCombo(generateDayCombo(targets, nextSeed));
    setComboAdded(false);
    setPanel('combo');
  };

  const handleGenerateAndFill = async () => {
    const nextSeed = combo ? comboSeed + 1 : comboSeed;
    setComboSeed(nextSeed);
    const nextCombo = generateDayCombo(targets, nextSeed);
    setCombo(nextCombo);
    await saveEntries(comboToLoggedEntries(nextCombo));
    setComboAdded(true);
    setPanel('none');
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

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      {/* 1. Simple Daily Totals */}
      <View style={styles.card}>
        <View style={styles.rowBetween}>
          <Text style={styles.cardTitle}>{en.food.dailyTotals}</Text>
          <Text style={[styles.kcalText, { color: accent }]}>
            {Math.round(totals.calories)}{' '}
            <Text style={styles.kcalSub}>/ {targets?.targetCalories ?? 2000} kcal</Text>
          </Text>
        </View>
        <MacroBar label={en.dashboard.protein} consumed={Math.round(totals.protein)} target={targets?.proteinG ?? 120} color={accent} />
        <MacroBar label={en.dashboard.carbs} consumed={Math.round(totals.carbs)} target={targets?.carbsG ?? 220} color={Theme.colors.success} />
        <MacroBar label={en.dashboard.fat} consumed={Math.round(totals.fat)} target={targets?.fatG ?? 60} color={Theme.colors.warning} />
      </View>

      {/* First-time empty state: Big interactive Generate hero button */}
      {isFirstTimeEmpty ? (
        <Animated.View style={{ transform: [{ scale: genPulse }] }}>
          <Pressable
            onPress={() => void handleGenerateAndFill()}
            style={[styles.heroGenBtn, { backgroundColor: accent }]}>
            <Ionicons name="sparkles" size={22} color={Theme.colors.text} />
            <View>
              <Text style={styles.heroGenTitle}>Generate My Day&apos;s Meals</Text>
              <Text style={styles.heroGenSub}>
                Natural Indian whole foods matched to your target
              </Text>
            </View>
          </Pressable>
        </Animated.View>
      ) : null}

      {/* 2. Clean 3-Button Action Bar */}
      <View style={styles.actionRow}>
        <Pressable
          onPress={() => setPanel((p) => (p === 'search' ? 'none' : 'search'))}
          style={[
            styles.actionBtn,
            panel === 'search' && { borderColor: accent, backgroundColor: Theme.colors.surfaceElevated },
          ]}>
          <Ionicons name="search" size={18} color={panel === 'search' ? accent : Theme.colors.text} />
          <Text style={styles.actionText}>Add Food</Text>
        </Pressable>

        <Pressable
          onPress={handleGenerateCombo}
          style={[
            styles.actionBtn,
            panel === 'combo' && { borderColor: accent, backgroundColor: Theme.colors.surfaceElevated },
          ]}>
          <Ionicons name="shuffle" size={18} color={panel === 'combo' ? accent : Theme.colors.text} />
          <Text style={styles.actionText}>Generate</Text>
        </Pressable>

        <Pressable
          onPress={() => router.push('/foods-explore')}
          style={[styles.actionBtn, { backgroundColor: accent, borderColor: accent }]}>
          <Ionicons name="restaurant-outline" size={18} color={Theme.colors.text} />
          <Text style={styles.actionText}>Explore</Text>
        </Pressable>
      </View>

      {/* Active Panel (only ONE shows at a time) */}
      {panel === 'search' ? (
        <View style={styles.card}>
          <View style={styles.rowBetween}>
            <Text style={styles.label}>Add to {en.food.meals[meal]}</Text>
            <Pressable onPress={() => setPanel('custom')}>
              <Text style={[styles.linkText, { color: accent }]}>+ Custom</Text>
            </Pressable>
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
                <Pressable
                  key={item.id}
                  style={styles.dropdownItem}
                  onPress={() => {
                    setSelectedFood(item);
                    setQuery(item.name);
                  }}>
                  <FoodDishBadge name={item.name} size={30} />
                  <View style={styles.flex1}>
                    <Text style={styles.foodName}>{item.name}</Text>
                    <Text style={styles.foodMeta}>{item.unit} • {item.calories} kcal • {item.protein}g P</Text>
                  </View>
                </Pressable>
              ))}
            </View>
          ) : null}
          {selectedFood ? (
            <View style={styles.selectedBox}>
              <Text style={[styles.foodName, { color: accent }]}>{selectedFood.name}</Text>
              <View style={styles.qtyRow}>
                <Text style={styles.foodMeta}>Qty</Text>
                <TextInput style={styles.qtyInput} value={qty} onChangeText={setQty} keyboardType="decimal-pad" />
                <Pressable style={[styles.primaryBtn, { backgroundColor: accent }]} onPress={() => void handleAddFood()}>
                  <Text style={styles.primaryBtnText}>Add</Text>
                </Pressable>
              </View>
            </View>
          ) : null}
        </View>
      ) : null}

      {panel === 'custom' ? (
        <View style={styles.card}>
          <View style={styles.rowBetween}>
            <Text style={styles.label}>Custom Food</Text>
            <Pressable onPress={() => setPanel('search')}>
              <Text style={styles.foodMeta}>Back</Text>
            </Pressable>
          </View>
          <TextInput style={styles.input} placeholder="Food name" placeholderTextColor={Theme.colors.textMuted} value={cName} onChangeText={setCName} />
          <TextInput style={styles.input} placeholder="Unit (e.g. 1 bowl)" placeholderTextColor={Theme.colors.textMuted} value={cUnit} onChangeText={setCUnit} />
          <View style={styles.macroInputs}>
            <TextInput style={styles.macroInput} placeholder="kcal" placeholderTextColor={Theme.colors.textMuted} keyboardType="numeric" value={cCal} onChangeText={setCCal} />
            <TextInput style={styles.macroInput} placeholder="P (g)" placeholderTextColor={Theme.colors.textMuted} keyboardType="decimal-pad" value={cPro} onChangeText={setCPro} />
            <TextInput style={styles.macroInput} placeholder="C (g)" placeholderTextColor={Theme.colors.textMuted} keyboardType="decimal-pad" value={cCarb} onChangeText={setCCarb} />
            <TextInput style={styles.macroInput} placeholder="F (g)" placeholderTextColor={Theme.colors.textMuted} keyboardType="decimal-pad" value={cFat} onChangeText={setCFat} />
          </View>
          <Pressable style={[styles.primaryBtn, { backgroundColor: accent }]} onPress={() => void handleSaveCustom()}>
            <Text style={styles.primaryBtnText}>Save Food</Text>
          </Pressable>
        </View>
      ) : null}

      {panel === 'combo' && combo ? (
        <View style={styles.card}>
          <View style={styles.rowBetween}>
            <View style={styles.flex1}>
              <Text style={styles.cardTitle}>{combo.label}</Text>
              <Text style={styles.foodMeta}>
                {combo.totals.calories} kcal • {combo.totals.protein}g P • {combo.totals.carbs}g C • {combo.totals.fat}g F
              </Text>
            </View>
            <Pressable
              onPress={handleGenerateCombo}
              style={[styles.shuffleChip, { borderColor: accent }]}>
              <Ionicons name="shuffle" size={14} color={accent} />
              <Text style={[styles.linkText, { color: accent }]}>Shuffle</Text>
            </Pressable>
          </View>

          {MEALS.map((m) => (
            <View key={m} style={styles.comboBlock}>
              <Text style={[styles.label, { color: accent }]}>{en.food.meals[m]}</Text>
              {combo.meals[m].map((it, idx) => (
                <View key={`${m}-${it.food.id}-${idx}`} style={styles.comboItemCard}>
                  <FoodDishBadge name={it.food.name} size={34} animate />
                  <View style={styles.flex1}>
                    <Text style={styles.foodName}>{it.food.name}</Text>
                    <Text style={styles.foodMeta}>
                      {Math.round(it.food.calories * it.qty)} kcal • {(it.food.protein * it.qty).toFixed(1)}g P
                    </Text>
                  </View>
                  <View style={styles.qtyPill}>
                    <Text style={styles.qtyPillText}>× {it.qty}</Text>
                  </View>
                </View>
              ))}
            </View>
          ))}

          <Pressable
            disabled={comboAdded}
            style={[
              styles.primaryBtn,
              { backgroundColor: comboAdded ? Theme.colors.success : accent },
            ]}
            onPress={async () => {
              if (!combo || comboAdded) return;
              await saveEntries(comboToLoggedEntries(combo));
              setComboAdded(true);
              setPanel('none');
            }}>
            <Text style={styles.primaryBtnText}>
              {comboAdded ? en.food.comboAdded : en.food.addComboToday}
            </Text>
          </Pressable>
        </View>
      ) : null}

      {/* 3. Meal Tabs */}
      <View style={styles.mealTabs}>
        {MEALS.map((m) => {
          const active = m === meal;
          return (
            <Pressable
              key={m}
              onPress={() => setMeal(m)}
              style={[
                styles.mealTab,
                active && { backgroundColor: accent, borderColor: accent },
              ]}>
              <Text style={[styles.mealTabText, active && styles.mealTabTextActive]}>
                {en.food.meals[m]}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* 4. Clean List for Selected Meal */}
      <View style={styles.list}>
        <Text style={styles.foodMeta}>
          {en.food.meals[meal]} eaten: {mealEatenKcal} kcal
        </Text>
        {mealEntries.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.foodMeta}>{en.food.emptyMeal}</Text>
          </View>
        ) : (
          mealEntries.map((entry) => (
            <FoodEntryRow
              key={entry.id}
              entry={entry}
              onToggle={() => void handleToggleEaten(entry.id)}
              onRemove={() => void handleRemoveEntry(entry.id)}
            />
          ))
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: Theme.colors.background },
  container: { padding: Theme.spacing.md, gap: Theme.spacing.md, paddingBottom: Theme.spacing.xl },
  flex1: { flex: 1 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  card: {
    backgroundColor: Theme.colors.surface,
    borderColor: Theme.colors.border,
    borderWidth: 1,
    borderRadius: Theme.radius.lg,
    padding: Theme.spacing.md,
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
    paddingVertical: 12,
  },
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
  comboBlock: { gap: 6, paddingTop: 6 },
  shuffleChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderRadius: Theme.radius.full,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  comboItemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Theme.spacing.sm,
    backgroundColor: Theme.colors.surfaceElevated,
    borderColor: Theme.colors.border,
    borderWidth: 1,
    borderRadius: Theme.radius.md,
    padding: 8,
  },
  qtyPill: {
    backgroundColor: Theme.colors.surface,
    borderColor: Theme.colors.border,
    borderWidth: 1,
    borderRadius: Theme.radius.full,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  qtyPillText: {
    fontSize: 11,
    fontWeight: '800',
    color: Theme.colors.text,
  },
  mealTabs: { flexDirection: 'row', gap: Theme.spacing.xs },
  mealTab: {
    flex: 1,
    paddingVertical: 9,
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
});
