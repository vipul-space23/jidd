import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router';

import { en } from '@/i18n/en';
import { useAccent } from '@/theme/AccentContext';
import { Theme } from '@/theme/theme';

export default function TabsLayout() {
  const { accent } = useAccent();

  return (
    <Tabs
      screenOptions={{
        headerStyle: {
          backgroundColor: Theme.colors.surface,
        },
        headerTintColor: Theme.colors.text,
        headerTitleStyle: {
          fontWeight: '700',
        },
        tabBarStyle: {
          backgroundColor: Theme.colors.surface,
          borderTopColor: Theme.colors.border,
        },
        tabBarActiveTintColor: accent,
        tabBarInactiveTintColor: Theme.colors.textSecondary,
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: en.tabs.home,
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="home" size={size} color={typeof color === 'string' ? color : Theme.colors.textSecondary} />
          ),
        }}
      />
      <Tabs.Screen
        name="workout"
        options={{
          title: en.tabs.workout,
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="barbell" size={size} color={typeof color === 'string' ? color : Theme.colors.textSecondary} />
          ),
        }}
      />
      <Tabs.Screen
        name="food"
        options={{
          title: en.tabs.food,
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="nutrition" size={size} color={typeof color === 'string' ? color : Theme.colors.textSecondary} />
          ),
        }}
      />
      <Tabs.Screen
        name="plan"
        options={{
          title: en.tabs.plan,
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="calendar" size={size} color={typeof color === 'string' ? color : Theme.colors.textSecondary} />
          ),
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: en.tabs.settings,
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="person" size={size} color={typeof color === 'string' ? color : Theme.colors.textSecondary} />
          ),
        }}
      />
    </Tabs>
  );
}
