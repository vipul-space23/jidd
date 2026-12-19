import { GlassView, isLiquidGlassAvailable, type GlassStyle } from 'expo-glass-effect';
import type { ReactNode } from 'react';
import { Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { Theme } from '@/theme/theme';

export const HAS_NATIVE_LIQUID_GLASS = Platform.OS === 'ios' && isLiquidGlassAvailable();

interface GlassCardProps {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  glassStyle?: GlassStyle;
  interactive?: boolean;
  tintColor?: string;
}

/**
 * Cross-platform Liquid Glass container.
 * - iOS 26+ (including Expo Go SDK 58): Native Apple Liquid Glass via expo-glass-effect
 * - Web (Safari/PWA/Desktop): CSS frosted glass backdrop blur
 * - Android / older iOS: Translucent dark glass surface with specular highlight border
 */
export function GlassCard({
  children,
  style,
  glassStyle = 'regular',
  interactive = false,
  tintColor,
}: GlassCardProps) {
  if (HAS_NATIVE_LIQUID_GLASS) {
    return (
      <GlassView
        glassEffectStyle={glassStyle}
        colorScheme="dark"
        isInteractive={interactive}
        tintColor={tintColor ?? 'rgba(20, 20, 29, 0.45)'}
        style={[styles.base, styles.nativeGlass, style]}>
        {children}
      </GlassView>
    );
  }

  return (
    <View
      style={[
        styles.base,
        Platform.OS === 'web' ? styles.webGlass : styles.androidGlass,
        style,
      ]}>
      {children}
    </View>
  );
}

const webGlassStyle =
  Platform.OS === 'web'
    ? ({
        backdropFilter: 'blur(20px) saturate(160%)',
        WebkitBackdropFilter: 'blur(20px) saturate(160%)',
        boxShadow: '0 8px 32px rgba(0, 0, 0, 0.35), inset 0 1px 0 rgba(255, 255, 255, 0.08)',
      } as ViewStyle)
    : ({} as ViewStyle);

const styles = StyleSheet.create({
  base: {
    borderRadius: Theme.radius.lg,
    padding: Theme.spacing.md,
    borderWidth: 1,
    overflow: 'hidden',
  },
  nativeGlass: {
    borderColor: 'rgba(255, 255, 255, 0.14)',
  },
  webGlass: {
    backgroundColor: 'rgba(22, 22, 32, 0.62)',
    borderColor: 'rgba(255, 255, 255, 0.12)',
    ...webGlassStyle,
  },
  androidGlass: {
    backgroundColor: 'rgba(22, 22, 32, 0.84)',
    borderColor: 'rgba(255, 255, 255, 0.11)',
    elevation: 6,
  },
});
