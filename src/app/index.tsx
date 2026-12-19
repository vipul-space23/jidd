import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, View } from 'react-native';

import { en } from '@/i18n/en';
import { isLicenseValid } from '@/lib/license';
import { getItem, STORAGE_KEYS } from '@/lib/storage';
import { useAccent } from '@/theme/AccentContext';
import { Theme } from '@/theme/theme';
import type { UserProfile } from '@/types/profile';

const SPLASH_DURATION_MS = 2600;
const USE_NATIVE_DRIVER = Platform.OS !== 'web';

export default function SplashIntroScreen() {
  const { accent } = useAccent();
  const [titleOpacity] = useState(() => new Animated.Value(0));
  const [titleScale] = useState(() => new Animated.Value(0.82));

  const [hindiOpacity] = useState(() => new Animated.Value(0));
  const [hindiGlowOpacity] = useState(() => new Animated.Value(0));

  const [creditOpacity] = useState(() => new Animated.Value(0));
  const [creditTranslateY] = useState(() => new Animated.Value(8));

  useEffect(() => {
    const intro = Animated.sequence([
      // 1. "JIDD" scales and fades in
      Animated.parallel([
        Animated.timing(titleOpacity, {
          toValue: 1,
          duration: 650,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.spring(titleScale, {
          toValue: 1,
          friction: 6,
          tension: 70,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]),
      // 2. "जिद्द" fades in with glow below it
      Animated.parallel([
        Animated.timing(hindiOpacity, {
          toValue: 1,
          duration: 450,
          easing: Easing.out(Easing.quad),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.sequence([
          Animated.timing(hindiGlowOpacity, {
            toValue: 1,
            duration: 450,
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
          Animated.timing(hindiGlowOpacity, {
            toValue: 0.55,
            duration: 350,
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
          Animated.timing(hindiGlowOpacity, {
            toValue: 0.95,
            duration: 350,
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
        ]),
      ]),
      // 3. "made by @vipul.space" fades in
      Animated.parallel([
        Animated.timing(creditOpacity, {
          toValue: 1,
          duration: 500,
          easing: Easing.out(Easing.quad),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(creditTranslateY, {
          toValue: 0,
          duration: 500,
          easing: Easing.out(Easing.quad),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]),
    ]);

    intro.start();

    const timer = setTimeout(() => {
      isLicenseValid()
        .then(async (valid) => {
          if (!valid) {
            router.replace('/activate');
            return;
          }
          const profile = await getItem<UserProfile>(STORAGE_KEYS.PROFILE);
          router.replace(profile ? '/(tabs)' : '/onboarding');
        })
        .catch(() => {
          router.replace('/activate');
        });
    }, SPLASH_DURATION_MS);

    return () => {
      intro.stop();
      clearTimeout(timer);
    };
  }, [
    creditOpacity,
    creditTranslateY,
    hindiGlowOpacity,
    hindiOpacity,
    titleOpacity,
    titleScale,
  ]);

  return (
    <View style={styles.container}>
      <View style={styles.center}>
        <Animated.Text
          style={[
            styles.title,
            {
              opacity: titleOpacity,
              transform: [{ scale: titleScale }],
            },
          ]}>
          {en.app.name}
        </Animated.Text>

        <View style={styles.hindiWrap}>
          {/* Soft animated glow layer behind Hindi text */}
          <Animated.Text
            style={[
              styles.hindiGlow,
              {
                color: accent,
                textShadowColor: accent,
                opacity: hindiGlowOpacity,
              },
            ]}>
            {en.app.hindiName}
          </Animated.Text>

          <Animated.Text
            style={[
              styles.hindi,
              {
                color: accent,
                textShadowColor: accent,
                opacity: hindiOpacity,
              },
            ]}>
            {en.app.hindiName}
          </Animated.Text>
        </View>
      </View>

      <Animated.Text
        style={[
          styles.credit,
          {
            opacity: creditOpacity,
            transform: [{ translateY: creditTranslateY }],
          },
        ]}>
        {en.app.credit}
      </Animated.Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Theme.colors.background,
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 64,
    paddingHorizontal: Theme.spacing.lg,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 60,
    fontWeight: '900',
    color: Theme.colors.text,
    letterSpacing: 10,
  },
  hindiWrap: {
    marginTop: Theme.spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hindiGlow: {
    position: 'absolute',
    fontSize: 34,
    fontWeight: '700',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 24,
  },
  hindi: {
    fontSize: 34,
    fontWeight: '700',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 12,
  },
  credit: {
    fontSize: Theme.fontSize.sm,
    color: Theme.colors.textSecondary,
    letterSpacing: 1,
  },
});
