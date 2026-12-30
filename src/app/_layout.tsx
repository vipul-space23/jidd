import * as Notifications from 'expo-notifications';
import { DarkTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Platform } from 'react-native';

import {
  appendNotificationHistory,
  configureNotificationHandler,
  loadReminders,
  type NotificationHistoryType,
  type ReminderKey,
  syncReminderNotifications,
} from '@/lib/reminders';
import { useOtaUpdates } from '@/lib/useOtaUpdates';
import { AccentProvider, useAccent } from '@/theme/AccentContext';
import { Theme } from '@/theme/theme';

SplashScreen.preventAutoHideAsync();
configureNotificationHandler();

function recordIncomingNotification(notification: Notifications.Notification): void {
  const req = notification.request;
  const data = req.content.data as Record<string, unknown> | undefined;
  const source = typeof data?.source === 'string' ? data.source : undefined;
  const reminderKey = typeof data?.reminderKey === 'string' ? (data.reminderKey as ReminderKey) : undefined;
  const type: NotificationHistoryType =
    source === 'jidd_test' ? 'test' : source === 'jidd_reminder' ? 'reminder' : 'alert';

  void appendNotificationHistory({
    id: req.identifier,
    title: req.content.title ?? 'JIDD Alert',
    body: req.content.body ?? '',
    type,
    reminderKey,
    timestamp: new Date(notification.date || Date.now()).toISOString(),
  });
}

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
      <Stack
        screenOptions={{
          headerShown: false,
          animation: 'slide_from_right',
          headerBackTitle: 'Back',
        }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="activate" options={{ animation: 'fade' }} />
        <Stack.Screen
          name="help"
          options={{
            headerShown: true,
            title: 'Help & Support',
            headerStyle: { backgroundColor: Theme.colors.surface },
            headerTintColor: Theme.colors.text,
          }}
        />
        <Stack.Screen name="onboarding" options={{ animation: 'fade' }} />
        <Stack.Screen name="(tabs)" options={{ animation: 'fade', title: 'Back' }} />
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
          name="recipes"
          options={{
            headerShown: true,
            title: 'Gym Recipes',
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
        <Stack.Screen
          name="notifications"
          options={{
            headerShown: true,
            title: 'Notifications & History',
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

  useEffect(() => {
    if (Platform.OS === 'web') return;

    void loadReminders().then((settings) => syncReminderNotifications(settings));

    const receivedSub = Notifications.addNotificationReceivedListener((notification) => {
      recordIncomingNotification(notification);
    });
    const responseSub = Notifications.addNotificationResponseReceivedListener((response) => {
      recordIncomingNotification(response.notification);
    });

    return () => {
      receivedSub.remove();
      responseSub.remove();
    };
  }, []);

  return (
    <AccentProvider>
      <RootNavigator />
    </AccentProvider>
  );
}
