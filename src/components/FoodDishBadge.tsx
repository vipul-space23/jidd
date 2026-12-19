import { useEffect, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, Text } from 'react-native';

import { getFoodEmoji } from '@/logic/mealGenerator';
import { Theme } from '@/theme/theme';

const USE_NATIVE_DRIVER = Platform.OS !== 'web';

interface FoodDishBadgeProps {
  name: string;
  size?: number;
  animate?: boolean;
}

export function FoodDishBadge({ name, size = 38, animate = false }: FoodDishBadgeProps) {
  const [scale] = useState(() => new Animated.Value(animate ? 0.6 : 1));

  useEffect(() => {
    if (!animate) return;
    Animated.spring(scale, {
      toValue: 1,
      friction: 5,
      tension: 90,
      useNativeDriver: USE_NATIVE_DRIVER,
    }).start();
    const bob = Animated.loop(
      Animated.sequence([
        Animated.timing(scale, {
          toValue: 1.07,
          duration: 1400,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(scale, {
          toValue: 1,
          duration: 1400,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ])
    );
    bob.start();
    return () => bob.stop();
  }, [animate, scale]);

  return (
    <Animated.View
      style={[
        styles.badge,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          transform: [{ scale }],
        },
      ]}>
      <Text style={{ fontSize: Math.round(size * 0.52) }}>{getFoodEmoji(name)}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  badge: {
    backgroundColor: Theme.colors.surfaceElevated,
    borderColor: Theme.colors.border,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
