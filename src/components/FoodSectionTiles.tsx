import Ionicons from '@expo/vector-icons/Ionicons';
import { StyleSheet, Text, View } from 'react-native';

import { FoodDishBadge } from '@/components/FoodDishBadge';
import { GlassCard } from '@/components/GlassCard';
import { PressableScale, Reveal } from '@/components/motion';
import { en } from '@/i18n/en';
import { useAccent } from '@/theme/AccentContext';
import { Theme } from '@/theme/theme';
import type { MealType } from '@/types/food';

/** The four meals, plus every food ranked by protein. */
export type FoodSection = MealType | 'protein';

function sectionLabel(section: FoodSection): string {
  return section === 'protein' ? 'High Protein' : en.food.meals[section];
}

/** A well-known dish whose photo stands for each section. */
const PREVIEWS: { section: FoodSection; foodId: string; name: string }[] = [
  { section: 'breakfast', foodId: 'f028', name: 'Masala Dosa' },
  { section: 'lunch', foodId: 'f047', name: 'Rajma Masala' },
  { section: 'dinner', foodId: 'f064', name: 'Palak Paneer' },
  { section: 'snacks', foodId: 'f141', name: 'Almonds' },
  { section: 'protein', foodId: 'f081', name: 'Boiled Egg' },
];

/** Big picture buttons: the four meals and High Protein. */
export function FoodSectionTiles({
  caption,
  onSelect,
}: {
  caption: (section: FoodSection) => string;
  onSelect: (section: FoodSection) => void;
}) {
  return (
    <View style={styles.grid}>
      {PREVIEWS.map(({ section, foodId, name }, idx) => (
        <Reveal key={section} index={idx} style={styles.tileWrap}>
          <PressableScale onPress={() => onSelect(section)}>
            <GlassCard style={styles.tile}>
              <FoodDishBadge foodId={foodId} name={name} size={104} />
              <Text style={styles.title}>{sectionLabel(section)}</Text>
              <Text style={styles.caption}>{caption(section)}</Text>
            </GlassCard>
          </PressableScale>
        </Reveal>
      ))}
    </View>
  );
}

/** Returns from one section to the tiles. */
export function AllSectionsButton({
  section,
  onPress,
}: {
  section: FoodSection;
  onPress: () => void;
}) {
  const { accent } = useAccent();
  return (
    <PressableScale onPress={onPress} style={[styles.back, { borderColor: accent }]}>
      <Ionicons name="arrow-back" size={16} color={accent} />
      <Text style={[styles.backText, { color: accent }]}>All Foods • {sectionLabel(section)}</Text>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Theme.spacing.sm,
  },
  tileWrap: {
    width: '48%',
    flexGrow: 1,
  },
  tile: {
    alignItems: 'center',
    gap: 6,
  },
  title: {
    marginTop: 4,
    fontSize: Theme.fontSize.lg,
    fontWeight: '800',
    color: Theme.colors.text,
  },
  caption: {
    fontSize: Theme.fontSize.xs,
    fontWeight: '600',
    color: Theme.colors.textSecondary,
  },
  back: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderRadius: Theme.radius.full,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  backText: {
    fontSize: Theme.fontSize.sm,
    fontWeight: '700',
  },
});
