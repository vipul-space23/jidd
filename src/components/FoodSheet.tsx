import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { useState } from 'react';
import { Linking, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PressableScale, Reveal } from '@/components/motion';
import { estimateFoodPriceDetails } from '@/logic/foodDiet';
import { FOOD_PHOTOS } from '@/logic/foodPhotos';
import { useAccent } from '@/theme/AccentContext';
import { Theme } from '@/theme/theme';
import type { FoodItem } from '@/types/food';

interface FoodSheetProps {
  food: FoodItem | null;
  /** Leave out to show the photo and macros only. */
  onAdd?: (food: FoodItem) => void;
  onClose: () => void;
}

/** Bottom sheet with a large photo of the food and its macros. */
export function FoodSheet({ food, onAdd, onClose }: FoodSheetProps) {
  const { accent } = useAccent();
  const insets = useSafeAreaInsets();

  // Keep the last food on screen while the sheet fades out.
  const [shown, setShown] = useState(food);
  if (food && food !== shown) setShown(food);
  const photo = shown ? FOOD_PHOTOS[shown.id] : undefined;
  const priceInfo = shown ? estimateFoodPriceDetails(shown) : null;

  return (
    <Modal visible={Boolean(food)} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessibilityLabel="Close food"
        />
        {shown ? (
          <Reveal
            distance={260}
            style={[styles.sheet, { paddingBottom: insets.bottom + Theme.spacing.md }]}>
            <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
              {photo ? (
                <Image source={photo.source} style={styles.photo} contentFit="cover" />
              ) : null}

              <View style={styles.header}>
                <View style={styles.headerText}>
                  <Text style={styles.name}>{shown.name}</Text>
                  <Text style={styles.unit}>{shown.unit}</Text>
                </View>
                <PressableScale
                  onPress={onClose}
                  hitSlop={10}
                  style={styles.closeBtn}
                  accessibilityLabel="Close">
                  <Ionicons name="close" size={22} color={Theme.colors.text} />
                </PressableScale>
              </View>

              <View style={styles.macros}>
                <Macro label="Protein" value={`${shown.protein}g`} color={accent} />
                <Macro label="Calories" value={`${shown.calories}`} color={Theme.colors.text} />
                <Macro label="Carbs" value={`${shown.carbs}g`} color={Theme.colors.success} />
                <Macro label="Fat" value={`${shown.fat}g`} color={Theme.colors.warning} />
              </View>

              {priceInfo ? (
                <View style={styles.priceBox}>
                  <Text style={styles.priceLabel}>Estimated Price (INR)</Text>
                  <Text style={styles.priceVal}>
                    ~₹{priceInfo.servingPrice} / serving
                    {priceInfo.per100gText ? `  •  ${priceInfo.per100gText}` : ''}
                  </Text>
                </View>
              ) : null}

              {onAdd ? (
                <PressableScale
                  style={[styles.addBtn, { backgroundColor: accent }]}
                  onPress={() => {
                    onAdd(shown);
                    onClose();
                  }}>
                  <Text style={styles.addText}>Add to Today</Text>
                </PressableScale>
              ) : null}

              {photo ? (
                <Text style={styles.credit} onPress={() => Linking.openURL(photo.page)}>
                  Photo: {photo.credit} (cropped), Wikimedia Commons
                </Text>
              ) : null}
            </ScrollView>
          </Reveal>
        ) : null}
      </View>
    </Modal>
  );
}

function Macro({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <View style={styles.macro}>
      <Text style={[styles.macroValue, { color }]}>{value}</Text>
      <Text style={styles.macroLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.72)',
    justifyContent: 'flex-end',
  },
  sheet: {
    maxHeight: '88%',
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    backgroundColor: Theme.colors.surface,
    borderColor: Theme.colors.border,
    borderWidth: 1,
    borderBottomWidth: 0,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: Theme.spacing.md,
  },
  scroll: {
    flexShrink: 1,
  },
  content: {
    gap: Theme.spacing.md,
  },
  photo: {
    width: '100%',
    aspectRatio: 1.15,
    borderRadius: Theme.radius.lg,
    backgroundColor: Theme.colors.surfaceElevated,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Theme.spacing.sm,
  },
  headerText: {
    flex: 1,
    gap: 3,
  },
  name: {
    fontSize: Theme.fontSize.lg,
    fontWeight: '800',
    color: Theme.colors.text,
  },
  unit: {
    fontSize: Theme.fontSize.sm,
    color: Theme.colors.textSecondary,
  },
  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: Theme.radius.full,
    backgroundColor: Theme.colors.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  macros: {
    flexDirection: 'row',
    gap: Theme.spacing.sm,
  },
  macro: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
    backgroundColor: Theme.colors.surfaceElevated,
    borderRadius: Theme.radius.md,
    paddingVertical: 12,
  },
  macroValue: {
    fontSize: Theme.fontSize.lg,
    fontWeight: '900',
  },
  macroLabel: {
    fontSize: Theme.fontSize.xs,
    color: Theme.colors.textSecondary,
  },
  priceBox: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: Theme.colors.surfaceElevated,
    borderRadius: Theme.radius.md,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    paddingHorizontal: Theme.spacing.sm,
    paddingVertical: 10,
  },
  priceLabel: {
    fontSize: Theme.fontSize.xs,
    color: Theme.colors.textSecondary,
    fontWeight: '700',
  },
  priceVal: {
    fontSize: Theme.fontSize.xs,
    color: Theme.colors.success,
    fontWeight: '900',
  },
  addBtn: {
    borderRadius: Theme.radius.md,
    paddingVertical: 14,
    alignItems: 'center',
  },
  addText: {
    color: Theme.colors.text,
    fontSize: Theme.fontSize.md,
    fontWeight: '700',
  },
  credit: {
    fontSize: 11,
    color: Theme.colors.textMuted,
    textAlign: 'center',
  },
});
