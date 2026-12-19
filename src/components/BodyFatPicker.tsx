import { Image, type ImageSourcePropType, Pressable, StyleSheet, Text, View } from 'react-native';

import { en } from '@/i18n/en';
import { Theme } from '@/theme/theme';
import type { BodyFatPercent } from '@/types/profile';

interface BodyFatOption {
  value: Exclude<BodyFatPercent, null>;
  label: string;
  desc: string;
  image: ImageSourcePropType;
}

const BODY_FAT_OPTIONS: BodyFatOption[] = [
  {
    value: 8,
    label: '~8%',
    desc: en.onboarding.bodyFatCards[8],
    image: require('@/assets/images/bodyfat/bf-8.jpg'),
  },
  {
    value: 12,
    label: '~12%',
    desc: en.onboarding.bodyFatCards[12],
    image: require('@/assets/images/bodyfat/bf-12.jpg'),
  },
  {
    value: 15,
    label: '~15%',
    desc: en.onboarding.bodyFatCards[15],
    image: require('@/assets/images/bodyfat/bf-15.jpg'),
  },
  {
    value: 20,
    label: '~20%',
    desc: en.onboarding.bodyFatCards[20],
    image: require('@/assets/images/bodyfat/bf-20.jpg'),
  },
  {
    value: 25,
    label: '~25%',
    desc: en.onboarding.bodyFatCards[25],
    image: require('@/assets/images/bodyfat/bf-25.jpg'),
  },
  {
    value: 30,
    label: '~30%',
    desc: en.onboarding.bodyFatCards[30],
    image: require('@/assets/images/bodyfat/bf-30.jpg'),
  },
  {
    value: 35,
    label: '~35%',
    desc: en.onboarding.bodyFatCards[35],
    image: require('@/assets/images/bodyfat/bf-35.jpg'),
  },
  {
    value: 40,
    label: '40%+',
    desc: en.onboarding.bodyFatCards[40],
    image: require('@/assets/images/bodyfat/bf-40.jpg'),
  },
];

interface BodyFatPickerProps {
  value: BodyFatPercent;
  onChange: (next: BodyFatPercent) => void;
}

export function BodyFatPicker({ value, onChange }: BodyFatPickerProps) {
  return (
    <View style={styles.wrapper}>
      <View style={styles.grid}>
        {BODY_FAT_OPTIONS.map((opt) => {
          const selected = value === opt.value;
          return (
            <Pressable
              key={opt.value}
              onPress={() => onChange(opt.value)}
              style={[styles.card, selected && styles.cardSelected]}>
              <Image source={opt.image} style={styles.photo} resizeMode="cover" />
              <Text style={[styles.pctText, selected && styles.pctTextSelected]}>
                {opt.label}
              </Text>
              <Text style={styles.descText}>{opt.desc}</Text>
            </Pressable>
          );
        })}
      </View>

      <Pressable
        onPress={() => onChange(null)}
        style={[styles.skipBtn, value === null && styles.skipBtnSelected]}>
        <Text style={[styles.skipText, value === null && styles.skipTextSelected]}>
          {en.onboarding.bodyFatSkip}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: Theme.spacing.sm,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Theme.spacing.sm,
  },
  card: {
    width: '48%',
    flexGrow: 1,
    backgroundColor: Theme.colors.surfaceElevated,
    borderColor: Theme.colors.border,
    borderWidth: 1,
    borderRadius: Theme.radius.md,
    paddingVertical: Theme.spacing.sm,
    paddingHorizontal: Theme.spacing.xs,
    alignItems: 'center',
    gap: 4,
  },
  cardSelected: {
    borderColor: Theme.colors.accent,
    backgroundColor: Theme.colors.accentSoft,
  },
  photo: {
    width: 96,
    height: 112,
    borderRadius: Theme.radius.sm,
  },
  pctText: {
    fontSize: Theme.fontSize.md,
    fontWeight: '800',
    color: Theme.colors.text,
    marginTop: 2,
  },
  pctTextSelected: {
    color: Theme.colors.accent,
  },
  descText: {
    fontSize: Theme.fontSize.xs,
    color: Theme.colors.textSecondary,
  },
  skipBtn: {
    borderWidth: 1,
    borderColor: Theme.colors.border,
    backgroundColor: Theme.colors.surfaceElevated,
    borderRadius: Theme.radius.md,
    paddingVertical: 10,
    alignItems: 'center',
  },
  skipBtnSelected: {
    borderColor: Theme.colors.accent,
    backgroundColor: Theme.colors.accentSoft,
  },
  skipText: {
    fontSize: Theme.fontSize.xs,
    fontWeight: '600',
    color: Theme.colors.textSecondary,
  },
  skipTextSelected: {
    color: Theme.colors.accent,
  },
});
