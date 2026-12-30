import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import {
  FlatList,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GlassCard } from '@/components/GlassCard';
import { PressableScale } from '@/components/motion';
import recipesRaw from '@/data/recipes.json';
import { getItem, setItem, STORAGE_KEYS } from '@/lib/storage';
import type { FoodPrefs } from '@/logic/foodDiet';
import { getTodayIso } from '@/logic/plan90';
import { RECIPE_IMAGES } from '@/logic/recipeImages';
import { useAccent } from '@/theme/AccentContext';
import { Theme } from '@/theme/theme';
import type { FoodLogsByDate, LoggedFoodEntry, MealType } from '@/types/food';

export interface RecipeItem {
  id: string;
  name: string;
  diet: 'veg' | 'nonveg';
  prepMinutes: number;
  highProtein: boolean;
  priceInr: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  proteinSource?: string;
  servings: number;
  imageUrl: string;
  ingredients: string[];
  steps: string[];
}

type RecipeFilter = 'all' | 'veg' | 'nonveg' | 'protein' | 'fast';
type PriceLimit = 0 | 40 | 60 | 80;
type SortMode = 'protein' | 'time' | 'price';
type SortDir = 'desc' | 'asc';

const RECIPES = recipesRaw as RecipeItem[];

function findThumb(predicate: (r: RecipeItem) => boolean): number | undefined {
  const match = RECIPES.find((r) => predicate(r) && RECIPE_IMAGES[r.id]);
  return match ? RECIPE_IMAGES[match.id] : RECIPE_IMAGES[RECIPES[0]?.id ?? ''];
}

const TILE_THUMBS = {
  veg: findThumb((r) => r.diet === 'veg'),
  nonveg: findThumb((r) => r.diet === 'nonveg'),
  protein: findThumb((r) => r.protein >= 25),
  fast: findThumb((r) => r.prepMinutes <= 20),
};

const PRICE_CHIPS: { value: PriceLimit; label: string }[] = [
  { value: 0, label: 'Any ₹' },
  { value: 40, label: '≤ ₹40' },
  { value: 60, label: '≤ ₹60' },
  { value: 80, label: '≤ ₹80' },
];

function getMealForNow(): MealType {
  const hour = new Date().getHours();
  if (hour < 11) return 'breakfast';
  if (hour < 16) return 'lunch';
  if (hour < 19) return 'snacks';
  return 'dinner';
}

function makeRecipeEntryId(): string {
  return `rec-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

export default function RecipesScreen() {
  const { accent, accentSoft } = useAccent();
  const insets = useSafeAreaInsets();
  const [filter, setFilter] = useState<RecipeFilter>('all');
  const [priceLimit, setPriceLimit] = useState<PriceLimit>(0);
  // No sort selected by default; tap any chip to cycle High->Low, Low->High, Off.
  const [sortPrefs, setSortPrefs] = useState<Partial<Record<SortMode, SortDir>>>({});
  const [query, setQuery] = useState('');
  const [strictVeg, setStrictVeg] = useState(false);
  const [activeRecipe, setActiveRecipe] = useState<RecipeItem | null>(null);
  const [addedId, setAddedId] = useState<string | null>(null);

  const cycleSort = (mode: SortMode) => {
    setSortPrefs((prev) => {
      const cur = prev[mode];
      const next = { ...prev };
      if (!cur) next[mode] = 'desc';
      else if (cur === 'desc') next[mode] = 'asc';
      else delete next[mode];
      return next;
    });
  };

  useFocusEffect(
    useCallback(() => {
      let active = true;
      getItem<FoodPrefs>(STORAGE_KEYS.FOOD_PREFS).then((prefs) => {
        if (!active) return;
        const veg = prefs?.diet === 'veg';
        setStrictVeg(veg);
        if (veg) setFilter((cur) => (cur === 'nonveg' ? 'veg' : cur));
      });
      return () => {
        active = false;
      };
    }, [])
  );

  const visibleRecipes = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = RECIPES.filter((r) => {
      if (strictVeg && r.diet === 'nonveg') return false;
      if (priceLimit > 0 && r.priceInr > priceLimit) return false;
      if (
        q &&
        !r.name.toLowerCase().includes(q) &&
        !r.ingredients.some((i) => i.toLowerCase().includes(q))
      ) {
        return false;
      }
      if (filter === 'veg') return r.diet === 'veg';
      if (filter === 'nonveg') return r.diet === 'nonveg';
      if (filter === 'protein') return r.highProtein || r.protein >= 18;
      if (filter === 'fast') return r.prepMinutes <= 25;
      return true;
    });

    const activeKeys = Object.keys(sortPrefs) as SortMode[];
    if (activeKeys.length === 0) return filtered;

    const maxProtein = Math.max(1, ...filtered.map((r) => r.protein));
    const maxMins = Math.max(1, ...filtered.map((r) => r.prepMinutes));
    const maxPrice = Math.max(1, ...filtered.map((r) => r.priceInr));

    const score = (r: RecipeItem) => {
      let total = 0;
      if (sortPrefs.protein === 'desc') total += r.protein / maxProtein;
      if (sortPrefs.protein === 'asc') total += 1 - r.protein / maxProtein;
      if (sortPrefs.time === 'desc') total += r.prepMinutes / maxMins;
      if (sortPrefs.time === 'asc') total += 1 - r.prepMinutes / maxMins;
      if (sortPrefs.price === 'desc') total += r.priceInr / maxPrice;
      if (sortPrefs.price === 'asc') total += 1 - r.priceInr / maxPrice;
      return total;
    };

    return [...filtered].sort((a, b) => score(b) - score(a));
  }, [filter, priceLimit, query, sortPrefs, strictVeg]);

  const handleAddRecipe = async (recipe: RecipeItem) => {
    const today = getTodayIso();
    const allLogs = (await getItem<FoodLogsByDate>(STORAGE_KEYS.FOOD_LOGS)) ?? {};
    const entry: LoggedFoodEntry = {
      id: makeRecipeEntryId(),
      foodId: recipe.id,
      name: recipe.name,
      unit: '1 serving',
      qty: 1,
      meal: getMealForNow(),
      calories: recipe.calories,
      protein: recipe.protein,
      carbs: recipe.carbs,
      fat: recipe.fat,
      eaten: false,
    };
    await setItem(STORAGE_KEYS.FOOD_LOGS, {
      ...allLogs,
      [today]: [...(allLogs[today] ?? []), entry],
    });
    setAddedId(recipe.id);
    setTimeout(() => setAddedId((cur) => (cur === recipe.id ? null : cur)), 1400);
  };

  const filterButtons: {
    key: RecipeFilter;
    label: string;
    sub: string;
    icon: keyof typeof Ionicons.glyphMap;
    color: string;
    thumb?: number;
  }[] = [
    {
      key: 'veg',
      label: 'Veg Recipes',
      sub: '100% vegetarian',
      icon: 'leaf-outline',
      color: Theme.colors.success,
      thumb: TILE_THUMBS.veg,
    },
    ...(strictVeg
      ? []
      : [
          {
            key: 'nonveg' as const,
            label: 'Non-Veg',
            sub: 'Eggs, chicken & fish',
            icon: 'flame-outline' as const,
            color: '#F87171',
            thumb: TILE_THUMBS.nonveg,
          },
        ]),
    {
      key: 'protein',
      label: 'High Protein',
      sub: 'Muscle-building picks',
      icon: 'barbell-outline',
      color: accent,
      thumb: TILE_THUMBS.protein,
    },
    {
      key: 'fast',
      label: 'Fast & Cheap',
      sub: 'Ready in ≤ 25 min',
      icon: 'timer-outline',
      color: Theme.colors.warning,
      thumb: TILE_THUMBS.fast,
    },
  ];

  const headerElement = (
    <View style={styles.headerBlock}>
      <TextInput
        style={styles.search}
        value={query}
        onChangeText={setQuery}
        placeholder="Search 150 gym recipes or ingredients..."
        placeholderTextColor={Theme.colors.textMuted}
      />

      <View style={styles.filterGrid}>
        {filterButtons.map((btn) => {
          const active = filter === btn.key;
          return (
            <PressableScale
              key={btn.key}
              onPress={() => setFilter(active ? 'all' : btn.key)}
              style={[
                styles.filterTile,
                { borderColor: active ? btn.color : Theme.colors.border },
                active && styles.filterTileActive,
              ]}>
              {btn.thumb ? (
                <Image source={btn.thumb} style={styles.filterThumb} contentFit="cover" />
              ) : null}
              <View style={styles.filterScrim} />
              <View style={styles.filterContent}>
                <Ionicons name={btn.icon} size={18} color={btn.color} />
                <Text style={[styles.filterTitle, active && { color: btn.color }]}>
                  {btn.label}
                </Text>
                <Text style={styles.filterSub}>{btn.sub}</Text>
              </View>
            </PressableScale>
          );
        })}
      </View>

      <View style={styles.chipRow}>
        {PRICE_CHIPS.map((p) => {
          const active = priceLimit === p.value;
          return (
            <PressableScale
              key={p.value}
              onPress={() => setPriceLimit(p.value)}
              style={[
                styles.smallChip,
                active && { backgroundColor: accent, borderColor: accent },
              ]}>
              <Text style={[styles.smallChipText, active && styles.smallChipTextActive]}>
                {p.label}
              </Text>
            </PressableScale>
          );
        })}
      </View>

      <View style={styles.countRow}>
        <Text style={styles.countText}>
          {visibleRecipes.length} recipes{strictVeg ? ' (Veg Only)' : ''}
        </Text>
        <View style={styles.sortRow}>
          {(
            [
              { key: 'protein', label: 'Protein' },
              { key: 'price', label: 'Budget' },
              { key: 'time', label: 'Time' },
            ] as const
          ).map((s) => {
            const dir = sortPrefs[s.key];
            const active = Boolean(dir);
            const arrow = dir === 'desc' ? ' ↓' : dir === 'asc' ? ' ↑' : '';
            return (
              <Pressable
                key={s.key}
                onPress={() => cycleSort(s.key)}
                style={[
                  styles.sortPill,
                  active && { borderColor: accent, backgroundColor: accentSoft },
                ]}>
                <Text style={[styles.sortText, active && { color: accent }]}>
                  {s.label}
                  {arrow}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
      <Text style={styles.sortHint}>Tap to cycle: High→Low (↓) • Low→High (↑) • Off</Text>
    </View>
  );

  return (
    <View style={styles.screen}>
      <FlatList
        data={visibleRecipes}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={headerElement}
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
        initialNumToRender={10}
        maxToRenderPerBatch={10}
        windowSize={7}
        ListEmptyComponent={
          <GlassCard style={styles.emptyCard}>
            <Text style={styles.emptyText}>No matching recipes found. Try clearing filters.</Text>
          </GlassCard>
        }
        renderItem={({ item: recipe }) => {
          const isAdded = addedId === recipe.id;
          return (
            <GlassCard style={styles.recipeCard}>
              <PressableScale style={styles.recipeTop} onPress={() => setActiveRecipe(recipe)}>
                {RECIPE_IMAGES[recipe.id] ? (
                  <Image source={RECIPE_IMAGES[recipe.id]} style={styles.thumb} contentFit="cover" />
                ) : (
                  <View style={[styles.thumbFallback, { borderColor: accent }]}>
                    <Ionicons
                      name={recipe.diet === 'veg' ? 'leaf-outline' : 'restaurant-outline'}
                      size={26}
                      color={recipe.diet === 'veg' ? Theme.colors.success : accent}
                    />
                  </View>
                )}

                <View style={styles.recipeInfo}>
                  <View style={styles.badgeRow}>
                    <View
                      style={[
                        styles.dietDot,
                        {
                          backgroundColor:
                            recipe.diet === 'veg' ? Theme.colors.success : Theme.colors.danger,
                        },
                      ]}
                    />
                    <Text style={styles.metaSmall}>
                      {recipe.prepMinutes} min •{' '}
                      <Text style={styles.priceGreen}>~₹{recipe.priceInr}</Text>
                    </Text>
                    {recipe.highProtein ? (
                      <Text style={[styles.proPill, { color: accent, backgroundColor: accentSoft }]}>
                        HIGH PROTEIN
                      </Text>
                    ) : null}
                  </View>
                  <Text style={styles.recipeName} numberOfLines={2}>
                    {recipe.name}
                  </Text>
                  <Text style={styles.macroLine}>
                    <Text style={[styles.proBig, { color: accent }]}>{recipe.protein}g P</Text>
                    {'  '}• {recipe.calories} kcal • {recipe.carbs}g C
                  </Text>
                </View>
              </PressableScale>

              <PressableScale
                onPress={() => void handleAddRecipe(recipe)}
                style={[
                  styles.addBtn,
                  { backgroundColor: isAdded ? Theme.colors.success : accent },
                ]}>
                <Text style={styles.addBtnText}>
                  {isAdded ? 'Added to Today ✓' : '+ Add to Today'}
                </Text>
              </PressableScale>
            </GlassCard>
          );
        }}
      />

      <Modal
        visible={Boolean(activeRecipe)}
        transparent
        animationType="fade"
        onRequestClose={() => setActiveRecipe(null)}>
        <View style={styles.backdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setActiveRecipe(null)} />
          {activeRecipe ? (
            <View style={[styles.sheet, { paddingBottom: insets.bottom + Theme.spacing.md }]}>
              <ScrollView contentContainerStyle={styles.sheetContent}>
                {RECIPE_IMAGES[activeRecipe.id] ? (
                  <Image
                    source={RECIPE_IMAGES[activeRecipe.id]}
                    style={styles.heroImg}
                    contentFit="cover"
                  />
                ) : null}
                <View style={styles.sheetHead}>
                  <View style={styles.flex1}>
                    <Text style={styles.sheetTitle}>{activeRecipe.name}</Text>
                    <Text style={styles.metaSmall}>
                      {activeRecipe.diet === 'veg' ? 'Veg' : 'Non-Veg'} • {activeRecipe.prepMinutes} min •{' '}
                      <Text style={styles.priceGreen}>~₹{activeRecipe.priceInr}</Text>
                      {activeRecipe.servings > 1 ? ` • ${activeRecipe.servings} servings` : ''}
                    </Text>
                  </View>
                  <Pressable onPress={() => setActiveRecipe(null)} style={styles.closeBtn}>
                    <Ionicons name="close" size={20} color={Theme.colors.text} />
                  </Pressable>
                </View>

                <View style={styles.macroGrid}>
                  <View style={styles.macroBox}>
                    <Text style={[styles.macroVal, { color: accent }]}>{activeRecipe.protein}g</Text>
                    <Text style={styles.macroLbl}>Protein</Text>
                  </View>
                  <View style={styles.macroBox}>
                    <Text style={styles.macroVal}>{activeRecipe.calories}</Text>
                    <Text style={styles.macroLbl}>kcal</Text>
                  </View>
                  <View style={styles.macroBox}>
                    <Text style={styles.macroVal}>{activeRecipe.carbs}g</Text>
                    <Text style={styles.macroLbl}>Carbs</Text>
                  </View>
                  <View style={styles.macroBox}>
                    <Text style={styles.macroVal}>{activeRecipe.fat}g</Text>
                    <Text style={styles.macroLbl}>Fat</Text>
                  </View>
                </View>

                {activeRecipe.proteinSource ? (
                  <View style={[styles.sourceBox, { borderColor: accent }]}>
                    <Text style={[styles.sourceTitle, { color: accent }]}>MAIN PROTEIN SOURCE</Text>
                    <Text style={styles.bodyLine}>{activeRecipe.proteinSource}</Text>
                  </View>
                ) : null}

                {activeRecipe.ingredients.length > 0 ? (
                  <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Ingredients</Text>
                    {activeRecipe.ingredients.map((ing, i) => (
                      <View key={`${ing}-${i}`} style={styles.ingRow}>
                        <View style={[styles.ingDot, { backgroundColor: accent }]} />
                        <Text style={styles.bodyLine}>{ing}</Text>
                      </View>
                    ))}
                  </View>
                ) : null}

                {activeRecipe.steps.length > 0 ? (
                  <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Steps to Make</Text>
                    {activeRecipe.steps.map((st, i) => (
                      <View key={`${st}-${i}`} style={styles.stepRow}>
                        <View style={[styles.stepBadge, { backgroundColor: accentSoft }]}>
                          <Text style={[styles.stepNum, { color: accent }]}>{i + 1}</Text>
                        </View>
                        <Text style={styles.stepText}>{st}</Text>
                      </View>
                    ))}
                  </View>
                ) : null}

                <PressableScale
                  onPress={() => {
                    void handleAddRecipe(activeRecipe);
                    setActiveRecipe(null);
                  }}
                  style={[styles.addBtn, { backgroundColor: accent }]}>
                  <Text style={styles.addBtnText}>Add to Today</Text>
                </PressableScale>
              </ScrollView>
            </View>
          ) : null}
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Theme.colors.background },
  container: {
    padding: Theme.spacing.md,
    gap: Theme.spacing.sm,
    paddingBottom: Theme.spacing.xl,
  },
  headerBlock: { gap: Theme.spacing.sm, marginBottom: 4 },
  flex1: { flex: 1 },
  search: {
    backgroundColor: Theme.colors.surface,
    borderColor: Theme.colors.border,
    borderWidth: 1,
    borderRadius: Theme.radius.md,
    color: Theme.colors.text,
    paddingHorizontal: Theme.spacing.sm,
    paddingVertical: 10,
    fontSize: Theme.fontSize.sm,
  },
  filterGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Theme.spacing.xs },
  filterTile: {
    width: '48.5%',
    height: 102,
    borderRadius: Theme.radius.md,
    borderWidth: 1,
    overflow: 'hidden',
    backgroundColor: Theme.colors.surfaceElevated,
    justifyContent: 'flex-end',
  },
  filterTileActive: { borderWidth: 2 },
  filterThumb: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  filterScrim: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(11, 11, 15, 0.62)',
  },
  filterContent: { padding: Theme.spacing.sm, gap: 1 },
  filterTitle: { fontSize: Theme.fontSize.sm, fontWeight: '900', color: Theme.colors.text },
  filterSub: { fontSize: 10, color: Theme.colors.text, opacity: 0.85, fontWeight: '600' },
  chipRow: { flexDirection: 'row', gap: 6 },
  smallChip: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: Theme.radius.full,
    backgroundColor: Theme.colors.surface,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    alignItems: 'center',
  },
  smallChipText: { fontSize: 11, fontWeight: '700', color: Theme.colors.textSecondary },
  smallChipTextActive: { color: Theme.colors.text, fontWeight: '800' },
  countRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 2,
  },
  countText: { fontSize: Theme.fontSize.xs, color: Theme.colors.textSecondary, fontWeight: '600' },
  sortRow: { flexDirection: 'row', gap: 4 },
  sortPill: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Theme.radius.full,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    backgroundColor: Theme.colors.surface,
  },
  sortText: { fontSize: 10, fontWeight: '700', color: Theme.colors.textSecondary },
  sortHint: { fontSize: 10, color: Theme.colors.textMuted, textAlign: 'right', marginTop: -2 },
  recipeCard: { gap: Theme.spacing.sm },
  recipeTop: { flexDirection: 'row', gap: Theme.spacing.sm, alignItems: 'center' },
  thumb: {
    width: 78,
    height: 78,
    borderRadius: Theme.radius.md,
    backgroundColor: Theme.colors.surfaceElevated,
  },
  thumbFallback: {
    width: 78,
    height: 78,
    borderRadius: Theme.radius.md,
    backgroundColor: Theme.colors.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  recipeInfo: { flex: 1, gap: 3 },
  badgeRow: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  dietDot: { width: 8, height: 8, borderRadius: 4 },
  metaSmall: { fontSize: 11, color: Theme.colors.textSecondary, fontWeight: '600' },
  priceGreen: { color: Theme.colors.success, fontWeight: '800' },
  proPill: {
    fontSize: 9,
    fontWeight: '900',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Theme.radius.full,
    overflow: 'hidden',
  },
  recipeName: { fontSize: Theme.fontSize.sm, fontWeight: '800', color: Theme.colors.text },
  macroLine: { fontSize: 12, color: Theme.colors.textSecondary },
  proBig: { fontSize: 14, fontWeight: '900' },
  addBtn: { borderRadius: Theme.radius.md, paddingVertical: 11, alignItems: 'center' },
  addBtnText: { color: Theme.colors.text, fontSize: Theme.fontSize.xs, fontWeight: '800' },
  emptyCard: { alignItems: 'center', paddingVertical: Theme.spacing.lg },
  emptyText: { color: Theme.colors.textSecondary, fontSize: Theme.fontSize.sm },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.68)', justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: Theme.colors.surface,
    borderTopLeftRadius: Theme.radius.lg,
    borderTopRightRadius: Theme.radius.lg,
    maxHeight: '88%',
    overflow: 'hidden',
  },
  sheetContent: { padding: Theme.spacing.md, gap: Theme.spacing.sm },
  heroImg: {
    width: '100%',
    height: 190,
    borderRadius: Theme.radius.md,
    backgroundColor: Theme.colors.surfaceElevated,
  },
  sheetHead: { flexDirection: 'row', alignItems: 'center', gap: Theme.spacing.sm },
  sheetTitle: { fontSize: Theme.fontSize.lg, fontWeight: '900', color: Theme.colors.text },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: Theme.colors.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  macroGrid: { flexDirection: 'row', gap: Theme.spacing.xs },
  macroBox: {
    flex: 1,
    backgroundColor: Theme.colors.surfaceElevated,
    borderRadius: Theme.radius.md,
    paddingVertical: 10,
    alignItems: 'center',
  },
  macroVal: { fontSize: Theme.fontSize.md, fontWeight: '900', color: Theme.colors.text },
  macroLbl: { fontSize: 10, color: Theme.colors.textSecondary, fontWeight: '600' },
  sourceBox: {
    borderWidth: 1,
    borderRadius: Theme.radius.md,
    padding: Theme.spacing.sm,
    gap: 2,
    backgroundColor: Theme.colors.surfaceElevated,
  },
  sourceTitle: { fontSize: 10, fontWeight: '900', letterSpacing: 0.7 },
  section: { gap: 6, paddingTop: 6 },
  sectionTitle: {
    fontSize: Theme.fontSize.xs,
    fontWeight: '800',
    color: Theme.colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  ingRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  ingDot: { width: 6, height: 6, borderRadius: 3, marginTop: 6 },
  stepRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  stepBadge: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  stepNum: { fontSize: 11, fontWeight: '900' },
  stepText: { flex: 1, fontSize: Theme.fontSize.xs, color: Theme.colors.text, lineHeight: 19 },
  bodyLine: { flex: 1, fontSize: Theme.fontSize.xs, color: Theme.colors.text, lineHeight: 18 },
});
