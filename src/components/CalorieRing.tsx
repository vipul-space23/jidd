import { useEffect, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, Text, View } from 'react-native';

import { en } from '@/i18n/en';
import { useAccent } from '@/theme/AccentContext';
import { Theme } from '@/theme/theme';

const USE_NATIVE_DRIVER = Platform.OS !== 'web';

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
  const [intro] = useState(() => new Animated.Value(0));

  useEffect(() => {
    Animated.timing(intro, {
      toValue: 1,
      duration: 650,
      easing: Easing.out(Easing.back(1.1)),
      useNativeDriver: USE_NATIVE_DRIVER,
    }).start();
  }, [intro]);

  const rotateY = intro.interpolate({
    inputRange: [0, 1],
    outputRange: ['-22deg', '0deg'],
  });
  const scale = intro.interpolate({
    inputRange: [0, 1],
    outputRange: [0.88, 1],
  });

  const half = size / 2;
  const rightDeg = Math.min(180, deg);
  const leftDeg = Math.max(0, deg - 180);
  const ringColor = over ? Theme.colors.danger : accent;

  return (
    <Animated.View
      style={[
        styles.wrap,
        {
          width: size,
          height: size,
          opacity: intro,
          transform: [{ perspective: 800 }, { rotateY }, { scale }],
        },
      ]}>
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
        <View
          style={[
            styles.halfRotator,
            {
              width: size,
              height: size,
              left: -half,
              transform: [{ rotate: `${rightDeg - 180}deg` }],
            },
          ]}>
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
        </View>
      </View>

      {/* Left half (only visible above 50%) */}
      {deg > 180 ? (
        <View style={[styles.halfClip, { width: half, height: size, left: 0 }]}>
          <View
            style={[
              styles.halfRotator,
              {
                width: size,
                height: size,
                left: 0,
                transform: [{ rotate: `${leftDeg - 180}deg` }],
              },
            ]}>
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
          </View>
        </View>
      ) : null}

      {/* Center text */}
      <View style={styles.center}>
        <Text style={styles.remainingNum}>
          {over ? `+${consumed - safeTarget}` : remaining}
        </Text>
        <Text style={styles.remainingLabel}>
          {over ? en.dashboard.kcalOver : en.dashboard.kcalLeft}
        </Text>
        <Text style={styles.subTarget}>
          {consumed} / {safeTarget} kcal
        </Text>
      </View>
    </Animated.View>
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
