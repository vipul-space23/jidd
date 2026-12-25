import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';

import { Pop } from '@/components/motion';
import { FOOD_PHOTOS } from '@/logic/foodPhotos';
import { getFoodEmoji } from '@/logic/mealGenerator';
import { useAccent } from '@/theme/AccentContext';
import { Theme } from '@/theme/theme';

interface FoodDishBadgeProps {
  foodId: string;
  name: string;
  size?: number;
  /** Bounces once each time this changes. */
  popOn?: unknown;
}

/** Real photo of the dish; foods the user added themselves fall back to an emoji. */
export function FoodDishBadge({ foodId, name, size = 48, popOn }: FoodDishBadgeProps) {
  const photo = FOOD_PHOTOS[foodId];
  return (
    <Pop trigger={popOn}>
      <View style={[styles.badge, { width: size, height: size, borderRadius: size * 0.24 }]}>
        {photo ? (
          <Image
            source={photo.source}
            style={styles.photo}
            contentFit="cover"
            transition={150}
            recyclingKey={foodId}
            accessibilityLabel={name}
          />
        ) : (
          <Text style={{ fontSize: Math.round(size * 0.52) }}>{getFoodEmoji(name)}</Text>
        )}
      </View>
    </Pop>
  );
}

/** Protein amount as a coloured tag, so it stands out from the other numbers. */
export function ProteinTag({ grams }: { grams: number }) {
  const { accent, accentSoft } = useAccent();
  return (
    <View style={[styles.tag, { backgroundColor: accentSoft }]}>
      <Text style={[styles.tagText, { color: accent }]}>{Number(grams.toFixed(1))}g protein</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    backgroundColor: Theme.colors.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  photo: {
    width: '100%',
    height: '100%',
  },
  tag: {
    alignSelf: 'flex-start',
    borderRadius: Theme.radius.full,
    paddingHorizontal: 10,
    paddingVertical: 4,
    marginTop: 2,
  },
  tagText: {
    fontSize: 15,
    fontWeight: '900',
    letterSpacing: 0.2,
  },
});
