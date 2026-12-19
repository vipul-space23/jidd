import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { CountUp } from '@/components/motion';
import { en } from '@/i18n/en';
import { useAccent } from '@/theme/AccentContext';
import { Theme } from '@/theme/theme';

interface CalorieRingProps {
  consumed: number;
  target: number;
  size?: number;
  strokeWidth?: number;
}

export function CalorieRing({
  consumed,
  target,
  size = 176,
  strokeWidth = 14,
}: CalorieRingProps) {
  const safeTarget = Math.max(1, target);
  const ratio = Math.min(1, Math.max(0, consumed / safeTarget));
  const deg = ratio * 360;
  const remaining = Math.max(0, safeTarget - consumed);
  const over = consumed > safeTarget;

  const { accent } = useAccent();
  const sweep = useSharedValue(0);

  useEffect(() => {
    sweep.set(withTiming(deg, { duration: 900, easing: Easing.out(Easing.cubic) }));
  }, [deg, sweep]);

  // The ring is two clipped halves: the right one fills first, then the left.
  const rightStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${Math.min(180, sweep.get()) - 180}deg` }],
  }));
  const leftStyle = useAnimatedStyle(() => ({
    opacity: sweep.get() > 180 ? 1 : 0,
    transform: [{ rotate: `${Math.max(0, sweep.get() - 180) - 180}deg` }],
  }));

  const half = size / 2;
  const ringColor = over ? Theme.colors.danger : accent;

  return (
    <View style={[styles.wrap, { width: size, height: size }]}>
      {/* Background track */}
      <View
        style={[
          styles.track,
          {
            width: size,
            height: size,
            borderRadius: half,
            borderWidth: strokeWidth,
          },
        ]}
      />

      {/* Right half */}
      <View style={[styles.halfClip, { width: half, height: size, left: half }]}>
        <Animated.View
          style={[styles.halfRotator, { width: size, height: size, left: -half }, rightStyle]}>
          <View
            style={[
              styles.halfArc,
              {
                width: size,
                height: size,
                borderRadius: half,
                borderWidth: strokeWidth,
                borderColor: ringColor,
                borderLeftColor: 'transparent',
                borderBottomColor: 'transparent',
                transform: [{ rotate: '45deg' }],
              },
            ]}
          />
        </Animated.View>
      </View>

      {/* Left half (only visible above 50%) */}
      <View style={[styles.halfClip, { width: half, height: size, left: 0 }]}>
        <Animated.View
          style={[styles.halfRotator, { width: size, height: size, left: 0 }, leftStyle]}>
          <View
            style={[
              styles.halfArc,
              {
                width: size,
                height: size,
                borderRadius: half,
                borderWidth: strokeWidth,
                borderColor: ringColor,
                borderRightColor: 'transparent',
                borderTopColor: 'transparent',
                transform: [{ rotate: '45deg' }],
              },
            ]}
          />
        </Animated.View>
      </View>

      {/* Center text */}
      <View style={styles.center}>
        {over ? (
          <Text style={styles.remainingNum}>+{consumed - safeTarget}</Text>
        ) : (
          <CountUp value={remaining} style={styles.remainingNum} />
        )}
        <Text style={styles.remainingLabel}>
          {over ? en.dashboard.kcalOver : en.dashboard.kcalLeft}
        </Text>
        <Text style={styles.subTarget}>
          {consumed} / {safeTarget} kcal
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  track: {
    position: 'absolute',
    borderColor: Theme.colors.surfaceElevated,
  },
  halfClip: {
    position: 'absolute',
    top: 0,
    overflow: 'hidden',
  },
  halfRotator: {
    position: 'absolute',
    top: 0,
  },
  halfArc: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  remainingNum: {
    fontSize: 30,
    fontWeight: '900',
    color: Theme.colors.text,
  },
  remainingLabel: {
    fontSize: Theme.fontSize.xs,
    fontWeight: '700',
    color: Theme.colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  subTarget: {
    fontSize: Theme.fontSize.xs,
    color: Theme.colors.textMuted,
    marginTop: 4,
  },
});
