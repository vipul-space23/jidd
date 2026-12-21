import Ionicons from '@expo/vector-icons/Ionicons';
import { Image, StyleSheet, Text, View } from 'react-native';

import { getBodyFatOption } from '@/components/BodyFatPicker';
import { GlassCard } from '@/components/GlassCard';
import { calculateLeanMassKg, getRecommendedSteps } from '@/logic/calculator';
import { useAccent } from '@/theme/AccentContext';
import { Theme } from '@/theme/theme';
import type { UserProfile } from '@/types/profile';

export function StepGoalCard({ profile }: { profile: UserProfile }) {
  const { accent, accentSoft } = useAccent();
  const goal = getRecommendedSteps(profile.goal, profile.activityLevel);

  return (
    <GlassCard>
      <View style={styles.row}>
        <View style={[styles.iconBox, { backgroundColor: accentSoft }]}>
          <Ionicons name="footsteps" size={24} color={accent} />
        </View>
        <View style={styles.info}>
          <Text style={styles.title}>Daily Steps Target</Text>
          <Text style={[styles.value, { color: accent }]}>
            {goal.steps.toLocaleString()} steps (~{goal.approxKm} km)
          </Text>
          <Text style={styles.note}>{goal.note}</Text>
        </View>
      </View>
    </GlassCard>
  );
}

/** Shows nothing when body fat was skipped. */
export function BodyFatCard({ profile }: { profile: UserProfile }) {
  const { accent } = useAccent();
  const option = getBodyFatOption(profile.bodyFatPercent, profile.gender);
  if (!option) return null;
  const leanMassKg = calculateLeanMassKg(profile.weightKg, profile.bodyFatPercent, profile.gender);

  return (
    <GlassCard>
      <View style={styles.row}>
        <Image
          source={option.image}
          style={[styles.thumb, { borderColor: accent }]}
          resizeMode="cover"
        />
        <View style={styles.info}>
          <Text style={styles.title}>Your Body Fat</Text>
          <Text style={[styles.value, { color: accent }]}>
            {option.label} ({option.desc})
          </Text>
          <Text style={styles.note}>
            Lean mass: {leanMassKg} kg • Used for your protein & calorie targets
          </Text>
        </View>
      </View>
    </GlassCard>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Theme.spacing.md,
  },
  iconBox: {
    width: 46,
    height: 46,
    borderRadius: Theme.radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumb: {
    width: 64,
    height: 76,
    borderRadius: Theme.radius.md,
    borderWidth: 1.5,
  },
  info: {
    flex: 1,
    gap: 3,
  },
  title: {
    fontSize: Theme.fontSize.md,
    fontWeight: '800',
    color: Theme.colors.text,
  },
  value: {
    fontSize: Theme.fontSize.sm,
    fontWeight: '800',
  },
  note: {
    fontSize: Theme.fontSize.xs,
    color: Theme.colors.textSecondary,
    lineHeight: 16,
  },
});
