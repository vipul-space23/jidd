import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { FoodDishBadge } from '@/components/FoodDishBadge';
import foodsRaw from '@/data/foods.json';
import { en } from '@/i18n/en';
import { getItem, setItem, STORAGE_KEYS } from '@/lib/storage';
import { useAccent } from '@/theme/AccentContext';
import { Theme } from '@/theme/theme';
import type { FoodItem, FoodLogsByDate, LoggedFoodEntry, MealType } from '@/types/food';

const BASE_FOODS = foodsRaw as FoodItem[];
const MEALS: MealType[] = ['breakfast', 'lunch', 'dinner', 'snacks'];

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
  const [meal, setMeal] = useState<MealType>('breakfast');
  const [query, setQuery] = useState('');
  const [customFoods, setCustomFoods] = useState<FoodItem[]>([]);
  const [addedId, setAddedId] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      getItem<FoodItem[]>(STORAGE_KEYS.CUSTOM_FOODS).then((saved) => {
        if (active) setCustomFoods(saved ?? []);
      });
      return () => {
        active = false;
      };
    }, [])
  );

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    const all = [...customFoods, ...BASE_FOODS];
    return all.filter((f) => {
      if (q) return f.name.toLowerCase().includes(q);
      return classifyMeal(f) === meal;
    });
  }, [customFoods, meal, query]);

  const handleAdd = async (food: FoodItem) => {
    const today = new Date().toISOString().slice(0, 10);
    const allLogs = (await getItem<FoodLogsByDate>(STORAGE_KEYS.FOOD_LOGS)) ?? {};
    const entry: LoggedFoodEntry = {
      id: makeEntryId(),
      foodId: food.id,
      name: food.name,
      unit: food.unit,
      qty: 1,
      meal,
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
    <ScrollView style={styles.scroll} contentContainerStyle={styles.container}>
      <TextInput
        style={styles.search}
        value={query}
        onChangeText={setQuery}
        placeholder="Filter all Indian whole foods..."
        placeholderTextColor={Theme.colors.textMuted}
      />

      <View style={styles.tabs}>
        {MEALS.map((m) => {
          const active = m === meal;
          return (
            <Pressable
              key={m}
              onPress={() => setMeal(m)}
              style={[
                styles.tab,
                active && { backgroundColor: accent, borderColor: accent },
              ]}>
              <Text style={[styles.tabText, active && styles.tabTextActive]}>
                {en.food.meals[m]}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Text style={styles.count}>{items.length} foods</Text>

      <View style={styles.list}>
        {items.map((food) => {
          const justAdded = addedId === food.id;
          return (
            <View key={food.id} style={styles.row}>
              <FoodDishBadge name={food.name} size={40} />
              <View style={styles.info}>
                <Text style={styles.name}>{food.name}</Text>
                <Text style={styles.unit}>{food.unit}</Text>
                <Text style={styles.macros}>
                  {food.calories} kcal • {food.protein}g P • {food.carbs}g C • {food.fat}g F
                </Text>
              </View>
              <Pressable
                onPress={() => void handleAdd(food)}
                style={[
                  styles.addBtn,
                  { backgroundColor: justAdded ? Theme.colors.success : accent },
                ]}>
                <Text style={styles.addBtnText}>{justAdded ? 'Added' : '+ Add'}</Text>
              </Pressable>
            </View>
          );
        })}
      </View>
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
  tabs: {
    flexDirection: 'row',
    gap: Theme.spacing.xs,
  },
  tab: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: Theme.radius.full,
    backgroundColor: Theme.colors.surface,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    alignItems: 'center',
  },
  tabText: {
    fontSize: 12,
    fontWeight: '700',
    color: Theme.colors.textSecondary,
  },
  tabTextActive: {
    color: Theme.colors.text,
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
  info: {
    flex: 1,
    gap: 2,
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
    paddingVertical: 7,
    borderRadius: Theme.radius.sm,
  },
  addBtnText: {
    color: Theme.colors.text,
    fontSize: 12,
    fontWeight: '700',
  },
});
