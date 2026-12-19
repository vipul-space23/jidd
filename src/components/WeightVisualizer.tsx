import { useEffect, useState } from 'react';
import {
  Animated,
  Easing,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { useAccent } from '@/theme/AccentContext';
import { Theme } from '@/theme/theme';

const MIN_KG = 35;
const MAX_KG = 150;
const USE_NATIVE_DRIVER = Platform.OS !== 'web';

interface WeightVisualizerProps {
  weightKg: string;
  onChange: (nextKg: string) => void;
}

export function WeightVisualizer({ weightKg, onChange }: WeightVisualizerProps) {
  const { accent, accentSoft } = useAccent();
  const parsed = Number(weightKg);
  const clamped = Number.isFinite(parsed)
    ? Math.max(MIN_KG, Math.min(MAX_KG, parsed))
    : 70;
  const targetRatio = (clamped - MIN_KG) / (MAX_KG - MIN_KG); // 0..1

  const [spin] = useState(() => new Animated.Value(0));
  const [morph] = useState(() => new Animated.Value(targetRatio));

  // Continuous gentle 3D turntable rotation
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(spin, {
          toValue: 1,
          duration: 2400,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(spin, {
          toValue: 0,
          duration: 2400,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [spin]);

  // Smooth morph when weight changes
  useEffect(() => {
    Animated.spring(morph, {
      toValue: targetRatio,
      friction: 6,
      tension: 80,
      useNativeDriver: USE_NATIVE_DRIVER,
    }).start();
  }, [morph, targetRatio]);

  const rotateY = spin.interpolate({
    inputRange: [0, 1],
    outputRange: ['-28deg', '28deg'],
  });

  // Width scaling for body segments (100% GPU-friendly transform)
  const torsoScaleX = morph.interpolate({
    inputRange: [0, 1],
    outputRange: [0.76, 1.55],
  });
  const armScaleX = morph.interpolate({
    inputRange: [0, 1],
    outputRange: [0.8, 1.38],
  });
  const legScaleX = morph.interpolate({
    inputRange: [0, 1],
    outputRange: [0.82, 1.4],
  });
  const bellyScaleY = morph.interpolate({
    inputRange: [0, 1],
    outputRange: [0.95, 1.12],
  });

  const step = (delta: number) => {
    const next = Math.max(MIN_KG, Math.min(MAX_KG, Math.round((clamped + delta) * 10) / 10));
    onChange(String(next));
  };

  const statusLabel =
    clamped < 55
      ? 'Lean Frame'
      : clamped < 75
        ? 'Balanced Build'
        : clamped < 95
          ? 'Solid Build'
          : 'Heavy Build';

  return (
    <View style={styles.container}>
      {/* 3D Rotating Body Stage */}
      <View style={styles.stage}>
        <Text style={[styles.badge, { color: accent, backgroundColor: accentSoft }]}>
          {statusLabel}
        </Text>

        <Animated.View
          style={[
            styles.figure,
            {
              transform: [{ perspective: 700 }, { rotateY }],
            },
          ]}>
          {/* Head */}
          <View style={[styles.head, { backgroundColor: accent }]} />

          {/* Upper Body + Arms */}
          <View style={styles.upperRow}>
            <Animated.View
              style={[
                styles.arm,
                { backgroundColor: accent, transform: [{ scaleX: armScaleX }] },
              ]}
            />
            <Animated.View
              style={[
                styles.torso,
                {
                  backgroundColor: accent,
                  transform: [{ scaleX: torsoScaleX }, { scaleY: bellyScaleY }],
                },
              ]}>
              <View style={styles.torsoHighlight} />
            </Animated.View>
            <Animated.View
              style={[
                styles.arm,
                { backgroundColor: accent, transform: [{ scaleX: armScaleX }] },
              ]}
            />
          </View>

          {/* Legs */}
          <View style={styles.legsRow}>
            <Animated.View
              style={[
                styles.leg,
                { backgroundColor: accent, transform: [{ scaleX: legScaleX }] },
              ]}
            />
            <Animated.View
              style={[
                styles.leg,
                { backgroundColor: accent, transform: [{ scaleX: legScaleX }] },
              ]}
            />
          </View>
        </Animated.View>

        {/* Glowing 3D Platform Ring */}
        <View style={[styles.platform, { borderColor: accent, backgroundColor: accentSoft }]} />
      </View>

      {/* Direct typing readout */}
      <View style={styles.typeRow}>
        <TextInput
          style={styles.typeInput}
          value={weightKg}
          onChangeText={onChange}
          keyboardType="decimal-pad"
          maxLength={5}
        />
        <Text style={styles.unitSuffix}>kg</Text>
      </View>

      {/* Quick adjuster buttons */}
      <View style={styles.controls}>
        {[-5, -1, 1, 5].map((d) => (
          <Pressable key={d} style={styles.stepBtn} onPress={() => step(d)}>
            <Text style={styles.stepText}>{d > 0 ? `+${d}` : d}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    gap: Theme.spacing.md,
  },
  stage: {
    width: '100%',
    height: 220,
    backgroundColor: Theme.colors.surfaceElevated,
    borderColor: Theme.colors.border,
    borderWidth: 1,
    borderRadius: Theme.radius.lg,
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingBottom: 22,
    position: 'relative',
    overflow: 'hidden',
  },
  badge: {
    position: 'absolute',
    top: 12,
    right: 12,
    fontSize: 11,
    fontWeight: '800',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Theme.radius.full,
    overflow: 'hidden',
  },
  figure: {
    alignItems: 'center',
    gap: 4,
    zIndex: 2,
  },
  head: {
    width: 24,
    height: 24,
    borderRadius: 12,
  },
  upperRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
  },
  arm: {
    width: 11,
    height: 52,
    borderRadius: 6,
    marginTop: 2,
    opacity: 0.88,
  },
  torso: {
    width: 44,
    height: 60,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'flex-start',
    paddingTop: 10,
  },
  torsoHighlight: {
    width: '48%',
    height: 26,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.18)',
  },
  legsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  leg: {
    width: 15,
    height: 58,
    borderRadius: 7,
  },
  platform: {
    position: 'absolute',
    bottom: 12,
    width: 132,
    height: 24,
    borderRadius: 66,
    borderWidth: 1.5,
    opacity: 0.7,
    transform: [{ scaleY: 0.45 }],
  },
  typeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Theme.spacing.xs,
  },
  typeInput: {
    backgroundColor: Theme.colors.surface,
    borderColor: Theme.colors.border,
    borderWidth: 1,
    borderRadius: Theme.radius.md,
    color: Theme.colors.text,
    fontSize: Theme.fontSize.xl,
    fontWeight: '800',
    textAlign: 'center',
    width: 96,
    paddingVertical: 8,
  },
  unitSuffix: {
    fontSize: Theme.fontSize.md,
    fontWeight: '700',
    color: Theme.colors.textSecondary,
  },
  controls: {
    flexDirection: 'row',
    gap: Theme.spacing.sm,
  },
  stepBtn: {
    backgroundColor: Theme.colors.surface,
    borderColor: Theme.colors.border,
    borderWidth: 1,
    borderRadius: Theme.radius.md,
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  stepText: {
    color: Theme.colors.text,
    fontSize: Theme.fontSize.md,
    fontWeight: '700',
  },
});
