import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, Text, View } from 'react-native';

import { GlassCard } from '@/components/GlassCard';
import { useAccent } from '@/theme/AccentContext';
import { Theme } from '@/theme/theme';

const USE_NATIVE_DRIVER = Platform.OS !== 'web';

/**
 * Animated Home card highlighting why doing cardio after weights burns fat
 * without causing muscle loss.
 */
export function CardioCard() {
  const { accent, accentSoft } = useAccent();
  const [pulse] = useState(() => new Animated.Value(1));
  const [stride] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1.12,
          duration: 650,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(pulse, {
          toValue: 1,
          duration: 650,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ])
    );

    const strideLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(stride, {
          toValue: 1,
          duration: 1800,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(stride, {
          toValue: 0,
          duration: 0,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ])
    );

    pulseLoop.start();
    strideLoop.start();
    return () => {
      pulseLoop.stop();
      strideLoop.stop();
    };
  }, [pulse, stride]);

  const runnerX = stride.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 120],
  });

  return (
    <GlassCard style={styles.card}>
      <View style={styles.topRow}>
        <Animated.View
          style={[
            styles.iconCircle,
            { backgroundColor: accentSoft, transform: [{ scale: pulse }] },
          ]}>
          <Ionicons name="heart" size={22} color={accent} />
        </Animated.View>
        <View style={styles.textCol}>
          <Text style={[styles.kicker, { color: accent }]}>CARDIO + MUSCLE SCIENCE</Text>
          <Text style={styles.title}>Lift First, Cardio Second</Text>
        </View>
      </View>

      {/* Animated runner track */}
      <View style={styles.trackWrap}>
        <View style={styles.stagePill}>
          <Ionicons name="barbell-outline" size={14} color={Theme.colors.text} />
          <Text style={styles.stageText}>1. Workout</Text>
        </View>
        <View style={styles.trackLine}>
          <Animated.View
            style={[
              styles.runnerDot,
              { backgroundColor: accent, transform: [{ translateX: runnerX }] },
            ]}>
            <Ionicons name="walk" size={14} color={Theme.colors.text} />
          </Animated.View>
        </View>
        <View style={[styles.stagePill, { borderColor: accent }]}>
          <Ionicons name="flame-outline" size={14} color={accent} />
          <Text style={[styles.stageText, { color: accent }]}>2. Cardio</Text>
        </View>
      </View>

      <Text style={styles.body}>
        Research shows moderate cardio after lifting does{' '}
        <Text style={styles.bold}>not</Text> cause muscle loss — it burns body fat, protects your heart, and keeps you fit.
      </Text>

      <View style={styles.chips}>
        <View style={styles.chip}>
          <Text style={styles.chipText}>15–20 min</Text>
        </View>
        <View style={styles.chip}>
          <Text style={styles.chipText}>Brisk / Incline Walk</Text>
        </View>
        <View style={styles.chip}>
          <Text style={styles.chipText}>Fat Loss Only</Text>
        </View>
      </View>
    </GlassCard>
  );
}

const styles = StyleSheet.create({
  card: { gap: Theme.spacing.sm },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: Theme.spacing.sm },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: Theme.radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textCol: { flex: 1, gap: 1 },
  kicker: { fontSize: 10, fontWeight: '800', letterSpacing: 0.8 },
  title: { fontSize: Theme.fontSize.md, fontWeight: '900', color: Theme.colors.text },
  trackWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Theme.colors.surfaceElevated,
    borderRadius: Theme.radius.md,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    paddingHorizontal: 10,
    paddingVertical: 10,
  },
  stagePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: Theme.radius.full,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    backgroundColor: Theme.colors.surface,
  },
  stageText: { fontSize: 11, fontWeight: '800', color: Theme.colors.text },
  trackLine: {
    flex: 1,
    height: 2,
    backgroundColor: Theme.colors.border,
    justifyContent: 'center',
    overflow: 'hidden',
  },
  runnerDot: {
    position: 'absolute',
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    top: -11,
  },
  body: { fontSize: Theme.fontSize.xs, color: Theme.colors.textSecondary, lineHeight: 18 },
  bold: { color: Theme.colors.text, fontWeight: '900' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: {
    backgroundColor: Theme.colors.surfaceElevated,
    borderColor: Theme.colors.border,
    borderWidth: 1,
    borderRadius: Theme.radius.full,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  chipText: { fontSize: 11, fontWeight: '700', color: Theme.colors.text },
});
