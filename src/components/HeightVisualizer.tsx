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

import { en } from '@/i18n/en';
import { useAccent } from '@/theme/AccentContext';
import { Theme } from '@/theme/theme';

const MIN_CM = 120;
const MAX_CM = 220;
const USE_NATIVE_DRIVER = Platform.OS !== 'web';

function cmToFtIn(cm: number): { feet: number; inches: number } {
  const totalInches = Math.round(cm / 2.54);
  return {
    feet: Math.floor(totalInches / 12),
    inches: totalInches % 12,
  };
}

function ftInToCm(feet: number, inches: number): number {
  return Math.round((feet * 12 + inches) * 2.54);
}

interface HeightVisualizerProps {
  heightCm: number;
  onChange: (nextCm: number) => void;
}

export function HeightVisualizer({ heightCm, onChange }: HeightVisualizerProps) {
  const { accent } = useAccent();
  const [unit, setUnit] = useState<'cm' | 'ft'>('cm');
  const clamped = Math.max(MIN_CM, Math.min(MAX_CM, heightCm));
  const targetRatio = (clamped - MIN_CM) / (MAX_CM - MIN_CM);

  const [animRatio] = useState(() => new Animated.Value(targetRatio));

  useEffect(() => {
    Animated.timing(animRatio, {
      toValue: targetRatio,
      duration: 220,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: USE_NATIVE_DRIVER,
    }).start();
  }, [animRatio, targetRatio]);

  const scale = animRatio.interpolate({
    inputRange: [0, 1],
    outputRange: [0.72, 1.15],
  });

  const { feet, inches } = cmToFtIn(clamped);

  const step = (deltaCm: number) => {
    onChange(Math.max(MIN_CM, Math.min(MAX_CM, clamped + deltaCm)));
  };

  const handleCmText = (text: string) => {
    const parsed = Number(text.replace(/[^0-9]/g, ''));
    if (Number.isFinite(parsed) && parsed > 0) {
      onChange(parsed);
    }
  };

  const handleFeetText = (text: string) => {
    const f = Number(text.replace(/[^0-9]/g, ''));
    if (Number.isFinite(f) && f >= 0 && f <= 8) {
      onChange(ftInToCm(f, inches));
    }
  };

  const handleInchesText = (text: string) => {
    const inc = Number(text.replace(/[^0-9]/g, ''));
    if (Number.isFinite(inc) && inc >= 0 && inc <= 11) {
      onChange(ftInToCm(feet, inc));
    }
  };

  return (
    <View style={styles.container}>
      {/* Unit toggle */}
      <View style={styles.unitRow}>
        <Pressable
          onPress={() => setUnit('cm')}
          style={[styles.unitBtn, unit === 'cm' && { backgroundColor: accent }]}>
          <Text style={[styles.unitText, unit === 'cm' && styles.unitTextActive]}>
            {en.onboarding.unitCm}
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setUnit('ft')}
          style={[styles.unitBtn, unit === 'ft' && { backgroundColor: accent }]}>
          <Text style={[styles.unitText, unit === 'ft' && styles.unitTextActive]}>
            {en.onboarding.unitFt}
          </Text>
        </Pressable>
      </View>

      {/* Animated height stage + ruler */}
      <View style={styles.stage}>
        <View style={styles.ruler}>
          {[220, 200, 180, 160, 140, 120].map((mark) => (
            <View key={mark} style={styles.rulerRow}>
              <View style={styles.tick} />
              <Text style={styles.rulerLabel}>{mark}</Text>
            </View>
          ))}
        </View>

        <View style={styles.figureArea}>
          <Animated.View style={[styles.figure, { transform: [{ scale }] }]}>
            <View style={[styles.figHead, { backgroundColor: accent }]} />
            <View style={[styles.figTorso, { backgroundColor: accent }]} />
            <View style={styles.figLegs}>
              <View style={[styles.figLeg, { backgroundColor: accent }]} />
              <View style={[styles.figLeg, { backgroundColor: accent }]} />
            </View>
          </Animated.View>
        </View>
      </View>

      {/* Direct typing input + readout */}
      {unit === 'cm' ? (
        <View style={styles.typeRow}>
          <TextInput
            style={styles.typeInput}
            value={String(heightCm)}
            onChangeText={handleCmText}
            keyboardType="numeric"
            maxLength={3}
          />
          <Text style={styles.unitSuffix}>cm</Text>
        </View>
      ) : (
        <View style={styles.typeRow}>
          <TextInput
            style={styles.typeInputSmall}
            value={String(feet)}
            onChangeText={handleFeetText}
            keyboardType="numeric"
            maxLength={1}
          />
          <Text style={styles.unitSuffix}>ft</Text>
          <TextInput
            style={styles.typeInputSmall}
            value={String(inches)}
            onChangeText={handleInchesText}
            keyboardType="numeric"
            maxLength={2}
          />
          <Text style={styles.unitSuffix}>in ({clamped} cm)</Text>
        </View>
      )}

      <View style={styles.controls}>
        <Pressable style={styles.stepBtn} onPress={() => step(-5)}>
          <Text style={styles.stepText}>-5</Text>
        </Pressable>
        <Pressable style={styles.stepBtn} onPress={() => step(-1)}>
          <Text style={styles.stepText}>-1</Text>
        </Pressable>
        <Pressable style={styles.stepBtn} onPress={() => step(1)}>
          <Text style={styles.stepText}>+1</Text>
        </Pressable>
        <Pressable style={styles.stepBtn} onPress={() => step(5)}>
          <Text style={styles.stepText}>+5</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    gap: Theme.spacing.md,
  },
  unitRow: {
    flexDirection: 'row',
    backgroundColor: Theme.colors.surfaceElevated,
    borderRadius: Theme.radius.full,
    padding: 4,
    borderWidth: 1,
    borderColor: Theme.colors.border,
  },
  unitBtn: {
    paddingHorizontal: 18,
    paddingVertical: 6,
    borderRadius: Theme.radius.full,
  },
  unitBtnActive: {
    backgroundColor: Theme.colors.accent,
  },
  unitText: {
    fontSize: Theme.fontSize.xs,
    fontWeight: '700',
    color: Theme.colors.textSecondary,
  },
  unitTextActive: {
    color: Theme.colors.text,
  },
  stage: {
    flexDirection: 'row',
    height: 160,
    width: '100%',
    backgroundColor: Theme.colors.surfaceElevated,
    borderRadius: Theme.radius.lg,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    padding: Theme.spacing.md,
    alignItems: 'flex-end',
  },
  ruler: {
    justifyContent: 'space-between',
    height: '100%',
    paddingRight: Theme.spacing.sm,
    borderRightWidth: 1,
    borderRightColor: Theme.colors.border,
  },
  rulerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  tick: {
    width: 8,
    height: 1,
    backgroundColor: Theme.colors.textMuted,
  },
  rulerLabel: {
    fontSize: 10,
    color: Theme.colors.textMuted,
  },
  figureArea: {
    flex: 1,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  figure: {
    alignItems: 'center',
    gap: 3,
  },
  figHead: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: Theme.colors.accent,
  },
  figTorso: {
    width: 32,
    height: 44,
    borderRadius: 8,
    backgroundColor: Theme.colors.accent,
  },
  figLegs: {
    flexDirection: 'row',
    gap: 6,
  },
  figLeg: {
    width: 11,
    height: 44,
    borderRadius: 5,
    backgroundColor: Theme.colors.accent,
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
    width: 88,
    paddingVertical: 8,
  },
  typeInputSmall: {
    backgroundColor: Theme.colors.surface,
    borderColor: Theme.colors.border,
    borderWidth: 1,
    borderRadius: Theme.radius.md,
    color: Theme.colors.text,
    fontSize: Theme.fontSize.xl,
    fontWeight: '800',
    textAlign: 'center',
    width: 58,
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
    backgroundColor: Theme.colors.surfaceElevated,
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
