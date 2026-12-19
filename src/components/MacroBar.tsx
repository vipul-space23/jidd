import { StyleSheet, Text, View } from 'react-native';

import { AnimatedBar } from '@/components/motion';
import { Theme } from '@/theme/theme';

interface MacroBarProps {
  label: string;
  consumed: number;
  target: number;
  color: string;
}

export function MacroBar({
  label,
  consumed,
  target,
  color,
}: MacroBarProps) {
  const safeTarget = Math.max(1, target);
  const pct = Math.min(100, Math.round((consumed / safeTarget) * 100));

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.label}>{label}</Text>
        <Text style={styles.value}>
          {consumed}g <Text style={styles.target}>/ {safeTarget}g</Text>
        </Text>
      </View>
      <AnimatedBar percent={pct} color={color} height={10} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 6,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  label: {
    fontSize: Theme.fontSize.sm,
    fontWeight: '700',
    color: Theme.colors.text,
  },
  value: {
    fontSize: Theme.fontSize.sm,
    fontWeight: '800',
    color: Theme.colors.text,
  },
  target: {
    color: Theme.colors.textSecondary,
    fontWeight: '600',
  },
});
