import { DarkTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { useOtaUpdates } from '@/lib/useOtaUpdates';
import { AccentProvider, useAccent } from '@/theme/AccentContext';
import { Theme } from '@/theme/theme';

SplashScreen.preventAutoHideAsync();

function RootNavigator() {
  const { accent } = useAccent();

  const jiddDarkTheme = {
    ...DarkTheme,
    colors: {
      ...DarkTheme.colors,
      primary: accent,
      background: Theme.colors.background,
      card: Theme.colors.surface,
      text: Theme.colors.text,
      border: Theme.colors.border,
      notification: accent,
    },
  };

  return (
    <ThemeProvider value={jiddDarkTheme}>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="activate" options={{ animation: 'fade' }} />
        <Stack.Screen name="onboarding" options={{ animation: 'fade' }} />
        <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />
        <Stack.Screen
          name="workout-log"
          options={{
            headerShown: true,
            title: 'Workout Log',
            headerStyle: { backgroundColor: Theme.colors.surface },
            headerTintColor: Theme.colors.text,
          }}
        />
        <Stack.Screen
          name="foods-explore"
          options={{
            headerShown: true,
            title: 'Explore All Foods',
            headerStyle: { backgroundColor: Theme.colors.surface },
            headerTintColor: Theme.colors.text,
          }}
        />
        <Stack.Screen
          name="food-scan"
          options={{
            headerShown: true,
            title: 'Scan Food',
            headerStyle: { backgroundColor: Theme.colors.surface },
            headerTintColor: Theme.colors.text,
          }}
        />
        <Stack.Screen
          name="exercises-explore"
          options={{
            headerShown: true,
            title: 'Explore Exercises',
            headerStyle: { backgroundColor: Theme.colors.surface },
            headerTintColor: Theme.colors.text,
          }}
        />
        <Stack.Screen
          name="progress"
          options={{
            headerShown: true,
            title: 'Progress',
            headerStyle: { backgroundColor: Theme.colors.surface },
            headerTintColor: Theme.colors.text,
          }}
        />
      </Stack>
    </ThemeProvider>
  );
}

export default function RootLayout() {
  useOtaUpdates();

  useEffect(() => {
    SplashScreen.hideAsync();
  }, []);

  return (
    <AccentProvider>
      <RootNavigator />
    </AccentProvider>
  );
}
