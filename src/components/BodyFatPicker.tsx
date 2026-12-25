import { Image, type ImageSourcePropType, Pressable, StyleSheet, Text, View } from 'react-native';

import { en } from '@/i18n/en';
import { useAccent } from '@/theme/AccentContext';
import { Theme } from '@/theme/theme';
import type { BodyFatPercent, Gender } from '@/types/profile';

export interface BodyFatOption {
  value: Exclude<BodyFatPercent, null>;
  label: string;
  desc: string;
  image: ImageSourcePropType;
}

const MALE_OPTIONS: BodyFatOption[] = [
  { value: 8, label: '~8%', desc: en.onboarding.bodyFatCards[8], image: require('@/assets/images/bodyfat/bf-8.jpg') },
  { value: 12, label: '~12%', desc: en.onboarding.bodyFatCards[12], image: require('@/assets/images/bodyfat/bf-12.jpg') },
  { value: 15, label: '~15%', desc: en.onboarding.bodyFatCards[15], image: require('@/assets/images/bodyfat/bf-15.jpg') },
  { value: 20, label: '~20%', desc: en.onboarding.bodyFatCards[20], image: require('@/assets/images/bodyfat/bf-20.jpg') },
  { value: 25, label: '~25%', desc: en.onboarding.bodyFatCards[25], image: require('@/assets/images/bodyfat/bf-25.jpg') },
  { value: 30, label: '~30%', desc: en.onboarding.bodyFatCards[30], image: require('@/assets/images/bodyfat/bf-30.jpg') },
  { value: 35, label: '~35%', desc: en.onboarding.bodyFatCards[35], image: require('@/assets/images/bodyfat/bf-35.jpg') },
  { value: 40, label: '40%+', desc: en.onboarding.bodyFatCards[40], image: require('@/assets/images/bodyfat/bf-40.jpg') },
];

const FEMALE_OPTIONS: BodyFatOption[] = [
  { value: 8, label: '~12%', desc: en.onboarding.bodyFatCards[8], image: require('@/assets/images/bodyfat/bf-f-8.jpg') },
  { value: 12, label: '~15%', desc: en.onboarding.bodyFatCards[12], image: require('@/assets/images/bodyfat/bf-f-12.jpg') },
  { value: 15, label: '~20%', desc: en.onboarding.bodyFatCards[15], image: require('@/assets/images/bodyfat/bf-f-15.jpg') },
  { value: 20, label: '~25%', desc: en.onboarding.bodyFatCards[20], image: require('@/assets/images/bodyfat/bf-f-20.jpg') },
  { value: 25, label: '~30%', desc: en.onboarding.bodyFatCards[25], image: require('@/assets/images/bodyfat/bf-f-25.jpg') },
  { value: 30, label: '~35%', desc: en.onboarding.bodyFatCards[30], image: require('@/assets/images/bodyfat/bf-f-30.jpg') },
  { value: 35, label: '~40%', desc: en.onboarding.bodyFatCards[35], image: require('@/assets/images/bodyfat/bf-f-35.jpg') },
  { value: 40, label: '45%+', desc: en.onboarding.bodyFatCards[40], image: require('@/assets/images/bodyfat/bf-f-40.jpg') },
];

export function getBodyFatOption(
  percent: BodyFatPercent,
  gender: Gender
): BodyFatOption | null {
  if (percent === null) return null;
  const list = gender === 'female' ? FEMALE_OPTIONS : MALE_OPTIONS;
  return list.find((o) => o.value === percent) ?? list[3];
}

interface BodyFatPickerProps {
  value: BodyFatPercent;
  gender?: Gender;
  hasSelection?: boolean;
  onChange: (next: BodyFatPercent) => void;
}

export function BodyFatPicker({
  value,
  gender = 'male',
  hasSelection = true,
  onChange,
}: BodyFatPickerProps) {
  const { accent, accentSoft } = useAccent();
  const options = gender === 'female' ? FEMALE_OPTIONS : MALE_OPTIONS;

  return (
    <View style={styles.wrapper}>
      <View style={styles.grid}>
        {options.map((opt) => {
          const selected = hasSelection && value === opt.value;
          return (
            <Pressable
              key={opt.value}
              onPress={() => onChange(opt.value)}
              style={[
                styles.card,
                selected && { borderColor: accent, backgroundColor: accentSoft },
              ]}>
              <Image source={opt.image} style={styles.photo} resizeMode="cover" />
              <Text style={[styles.pctText, selected && { color: accent }]}>
                {opt.label}
              </Text>
              <Text style={styles.descText}>{opt.desc}</Text>
            </Pressable>
          );
        })}
      </View>

      <Pressable
        onPress={() => onChange(null)}
        style={[
          styles.skipBtn,
          hasSelection && value === null && { borderColor: accent, backgroundColor: accentSoft },
        ]}>
        <Text style={[styles.skipText, hasSelection && value === null && { color: accent }]}>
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
  skipText: {
    fontSize: Theme.fontSize.xs,
    fontWeight: '600',
    color: Theme.colors.textSecondary,
  },
});
