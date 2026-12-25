import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { FoodDishBadge, ProteinTag } from '@/components/FoodDishBadge';
import { FoodSheet } from '@/components/FoodSheet';
import {
  AllSectionsButton,
  type FoodSection,
  FoodSectionTiles,
} from '@/components/FoodSectionTiles';
import { Pop, PressableScale, Reveal } from '@/components/motion';
import foodsRaw from '@/data/foods.json';
import { getItem, setItem, STORAGE_KEYS } from '@/lib/storage';
import { estimateFoodPriceInr, type FoodPrefs, isNonVeg } from '@/logic/foodDiet';
import { getTodayIso } from '@/logic/plan90';
import { useAccent } from '@/theme/AccentContext';
import { Theme } from '@/theme/theme';
import type { FoodItem, FoodLogsByDate, LoggedFoodEntry, MealType } from '@/types/food';

const BASE_FOODS = foodsRaw as FoodItem[];

const DIETS = [
  { key: 'veg', label: 'Veg', color: Theme.colors.success },
  { key: 'nonveg', label: 'Non-Veg', color: Theme.colors.danger },
  { key: 'mixed', label: 'Mixed', color: Theme.colors.warning },
] as const;

type Diet = (typeof DIETS)[number]['key'];

function makeEntryId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

function classifyMeal(food: FoodItem): MealType {
  const n = food.name.toLowerCase();
  if (
    n.includes('egg') ||
    n.includes('oats') ||
    n.includes('poha') ||
    n.includes('upma') ||
    n.includes('idli') ||
    n.includes('dosa') ||
    n.includes('uttapam') ||
    n.includes('chilla') ||
    n.includes('pesarattu') ||
    n.includes('daliya') ||
    n.includes('paratha') ||
    n.includes('bread') ||
    n.includes('milk') ||
    n.includes('ragi malt') ||
    n.includes('appam') ||
    n.includes('puttu') ||
    n.includes('dhokla') ||
    n.includes('sprouted') ||
    n.includes('sabudana')
  ) {
    return 'breakfast';
  }
  if (
    n.includes('banana') ||
    n.includes('apple') ||
    n.includes('mango') ||
    n.includes('papaya') ||
    n.includes('watermelon') ||
    n.includes('guava') ||
    n.includes('orange') ||
    n.includes('pomegranate') ||
    n.includes('grape') ||
    n.includes('pear') ||
    n.includes('pineapple') ||
    n.includes('chikoo') ||
    n.includes('muskmelon') ||
    n.includes('date') ||
    n.includes('raisin') ||
    n.includes('almond') ||
    n.includes('walnut') ||
    n.includes('peanut') ||
    n.includes('cashew') ||
    n.includes('pistachio') ||
    n.includes('seed') ||
    n.includes('makhana') ||
    n.includes('roasted chana') ||
    n.includes('coconut water') ||
    n.includes('lassi') ||
    n.includes('chaas') ||
    n.includes('buttermilk') ||
    n.includes('sattu') ||
    n.includes('murmura')
  ) {
    return 'snacks';
  }
  if (
    n.includes('sabzi') ||
    n.includes('palak') ||
    n.includes('bharta') ||
    n.includes('saag') ||
    n.includes('broccoli') ||
    n.includes('cauliflower') ||
    n.includes('cucumber') ||
    n.includes('tomato') ||
    n.includes('onion') ||
    n.includes('carrot') ||
    n.includes('beetroot') ||
    n.includes('capsicum') ||
    n.includes('fish') ||
    n.includes('salmon') ||
    n.includes('rohu') ||
    n.includes('pomfret') ||
    n.includes('surmai') ||
    n.includes('bangda') ||
    n.includes('prawns') ||
    n.includes('tuna') ||
    n.includes('soya') ||
    n.includes('tofu') ||
    n.includes('khichdi') ||
    n.includes('rasam')
  ) {
    return 'dinner';
  }
  return 'lunch';
}

export default function FoodsExploreScreen() {
  const { accent } = useAccent();
  const [section, setSection] = useState<FoodSection | null>(null);
  // Protein list only: null shows both
  const [diet, setDiet] = useState<Diet | null>(null);
  const [query, setQuery] = useState('');
  const [customFoods, setCustomFoods] = useState<FoodItem[]>([]);
  const [foodPrefs, setFoodPrefs] = useState<FoodPrefs | null>(null);
  const [openFood, setOpenFood] = useState<FoodItem | null>(null);
  const [addedId, setAddedId] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      Promise.all([
        getItem<FoodItem[]>(STORAGE_KEYS.CUSTOM_FOODS),
        getItem<FoodPrefs>(STORAGE_KEYS.FOOD_PREFS),
      ]).then(([saved, prefs]) => {
        if (!active) return;
        setCustomFoods(saved ?? []);
        if (prefs) {
          setFoodPrefs(prefs);
          setDiet((cur) => cur ?? prefs.diet);
        }
      });
      return () => {
        active = false;
      };
    }, [])
  );

  const isStrictVeg = foodPrefs?.diet === 'veg';
  const allFoods = useMemo(() => [...customFoods, ...BASE_FOODS], [customFoods]);
  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    const matchesDiet = (f: FoodItem) => {
      if (isStrictVeg) return !isNonVeg(f);
      if (!diet || diet === 'mixed') return true;
      return isNonVeg(f) === (diet === 'nonveg');
    };
    if (q) return allFoods.filter((f) => f.name.toLowerCase().includes(q) && matchesDiet(f));
    if (section === 'protein') {
      return allFoods
        .filter(matchesDiet)
        .sort((a, b) => b.protein - a.protein);
    }
    return allFoods.filter((f) => classifyMeal(f) === section && matchesDiet(f));
  }, [allFoods, diet, isStrictVeg, query, section]);

  const handleAdd = async (food: FoodItem) => {
    const today = getTodayIso();
    const allLogs = (await getItem<FoodLogsByDate>(STORAGE_KEYS.FOOD_LOGS)) ?? {};
    const entry: LoggedFoodEntry = {
      id: makeEntryId(),
      foodId: food.id,
      name: food.name,
      unit: food.unit,
      qty: 1,
      meal: section && section !== 'protein' ? section : classifyMeal(food),
      calories: food.calories,
      protein: food.protein,
      carbs: food.carbs,
      fat: food.fat,
      eaten: false,
    };
    await setItem(STORAGE_KEYS.FOOD_LOGS, {
      ...allLogs,
      [today]: [...(allLogs[today] ?? []), entry],
    });
    setAddedId(food.id);
    setTimeout(() => setAddedId((cur) => (cur === food.id ? null : cur)), 1200);
  };

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <TextInput
        style={styles.search}
        value={query}
        onChangeText={setQuery}
        placeholder="Filter all Indian whole foods..."
        placeholderTextColor={Theme.colors.textMuted}
      />

      {foodPrefs ? (
        <View style={styles.prefBanner}>
          <Text style={styles.prefBannerText}>
            {foodPrefs.diet === 'veg'
              ? 'Veg'
              : foodPrefs.diet === 'nonveg'
                ? 'Non-Veg'
                : 'Mixed (Veg + Non-Veg)'}{' '}
            • Daily budget: <Text style={{ color: Theme.colors.success, fontWeight: '800' }}>₹{foodPrefs.budgetInr}/day</Text>
          </Text>
        </View>
      ) : null}

      {section ? <AllSectionsButton section={section} onPress={() => setSection(null)} /> : null}

      {section === 'protein' && !query.trim() && !isStrictVeg ? (
        <View style={styles.dietRow}>
          {DIETS.map((d) => {
            const active = diet === d.key;
            return (
              <PressableScale
                key={d.key}
                onPress={() => setDiet(active ? null : d.key)}
                accessibilityState={{ selected: active }}
                style={[
                  styles.dietBtn,
                  active && { backgroundColor: accent, borderColor: accent },
                ]}>
                <View style={[styles.dietMark, { borderColor: d.color }]}>
                  <View style={[styles.dietDot, { backgroundColor: d.color }]} />
                </View>
                <Text style={styles.dietText}>{d.label}</Text>
              </PressableScale>
            );
          })}
        </View>
      ) : null}

      {!section && !query.trim() ? (
        <FoodSectionTiles
          caption={(s) =>
            s === 'protein'
              ? 'Highest to lowest'
              : `${allFoods.filter((f) => classifyMeal(f) === s).length} foods`
          }
          onSelect={setSection}
        />
      ) : (
        <Text style={styles.count}>
          {items.length} foods
          {section === 'protein' && !query.trim() ? ' • most protein per serving first' : ''}
        </Text>
      )}

      <Reveal key={`${section ?? 'search'}-${diet ?? 'all'}`} style={styles.list}>
        {items.map((food) => {
          const justAdded = addedId === food.id;
          return (
            <View key={food.id} style={styles.row}>
              <PressableScale style={styles.open} onPress={() => setOpenFood(food)}>
                <FoodDishBadge foodId={food.id} name={food.name} size={64} />
                <View style={styles.info}>
                  <Text style={styles.name}>{food.name}</Text>
                  <Text style={styles.unit}>
                    {food.unit} • <Text style={{ color: Theme.colors.success, fontWeight: '700' }}>~₹{estimateFoodPriceInr(food)}</Text>
                  </Text>
                  <Text style={styles.macros}>
                    {food.calories} kcal • {food.carbs}g C • {food.fat}g F
                  </Text>
                  <ProteinTag grams={food.protein} />
                </View>
              </PressableScale>
              <Pop trigger={justAdded}>
                <PressableScale
                  onPress={() => void handleAdd(food)}
                  style={[
                    styles.addBtn,
                    { backgroundColor: justAdded ? Theme.colors.success : accent },
                  ]}>
                  <Text style={styles.addBtnText}>{justAdded ? 'Added' : '+ Add'}</Text>
                </PressableScale>
              </Pop>
            </View>
          );
        })}
      </Reveal>
      <FoodSheet
        food={openFood}
        onAdd={(food) => void handleAdd(food)}
        onClose={() => setOpenFood(null)}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
    backgroundColor: Theme.colors.background,
  },
  container: {
    padding: Theme.spacing.md,
    gap: Theme.spacing.sm,
    paddingBottom: Theme.spacing.xl,
  },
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
  prefBanner: {
    backgroundColor: Theme.colors.surfaceElevated,
    borderRadius: Theme.radius.md,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    paddingHorizontal: Theme.spacing.sm,
    paddingVertical: 8,
  },
  prefBannerText: {
    fontSize: Theme.fontSize.xs,
    color: Theme.colors.textSecondary,
    fontWeight: '600',
  },
  dietRow: {
    flexDirection: 'row',
    gap: Theme.spacing.sm,
  },
  dietBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Theme.spacing.sm,
    backgroundColor: Theme.colors.surface,
    borderColor: Theme.colors.border,
    borderWidth: 1,
    borderRadius: Theme.radius.md,
    paddingVertical: 14,
  },
  // Square-and-dot mark used on Indian food packets
  dietMark: {
    width: 18,
    height: 18,
    borderWidth: 2,
    borderRadius: 4,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dietDot: {
    width: 8,
    height: 8,
    borderRadius: Theme.radius.full,
  },
  dietText: {
    color: Theme.colors.text,
    fontSize: Theme.fontSize.md,
    fontWeight: '800',
  },
  count: {
    fontSize: Theme.fontSize.xs,
    color: Theme.colors.textMuted,
    paddingHorizontal: 4,
  },
  list: {
    gap: Theme.spacing.xs,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Theme.colors.surface,
    borderColor: Theme.colors.border,
    borderWidth: 1,
    borderRadius: Theme.radius.md,
    padding: Theme.spacing.sm,
    gap: Theme.spacing.sm,
  },
  open: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Theme.spacing.sm,
  },
  info: {
    flex: 1,
    gap: 3,
  },
  name: {
    fontSize: Theme.fontSize.sm,
    fontWeight: '700',
    color: Theme.colors.text,
  },
  unit: {
    fontSize: 11,
    color: Theme.colors.textSecondary,
  },
  macros: {
    fontSize: 11,
    color: Theme.colors.textMuted,
    fontWeight: '600',
  },
  addBtn: {
    paddingHorizontal: 12,
    paddingVertical: 11,
    borderRadius: Theme.radius.sm,
  },
  addBtnText: {
    color: Theme.colors.text,
    fontSize: 12,
    fontWeight: '700',
  },
});
