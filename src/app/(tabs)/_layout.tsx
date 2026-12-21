import Ionicons from "@expo/vector-icons/Ionicons";
import { Tabs } from "expo-router";
import { type ComponentProps, useEffect } from "react";
import {
  type ColorValue,
  Platform,
  StyleSheet,
  type ViewStyle,
} from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { HAS_NATIVE_LIQUID_GLASS } from "@/components/GlassCard";
import { en } from "@/i18n/en";
import { useAccent } from "@/theme/AccentContext";
import { Theme } from "@/theme/theme";

const webTabGlass =
  Platform.OS === "web"
    ? ({
        backdropFilter: "blur(22px) saturate(170%)",
        WebkitBackdropFilter: "blur(22px) saturate(170%)",
      } as ViewStyle)
    : ({} as ViewStyle);

type IconName = ComponentProps<typeof Ionicons>["name"];

function TabIcon({
  name,
  focused,
  color,
}: {
  name: "home" | "barbell" | "nutrition" | "calendar" | "person";
  focused: boolean;
  color: ColorValue;
}) {
  const { accentSoft } = useAccent();
  const active = useSharedValue(focused ? 1 : 0);

  useEffect(() => {
    active.set(withSpring(focused ? 1 : 0, { damping: 14, stiffness: 220 }));
  }, [active, focused]);

  const iconStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 1 + active.get() * 0.1 }],
  }));
  const pillStyle = useAnimatedStyle(() => ({
    opacity: Math.min(1, Math.max(0, active.get())),
    transform: [{ scaleX: 0.5 + active.get() * 0.5 }],
  }));

  const iconName: IconName = focused ? name : `${name}-outline`;
  return (
    <Animated.View style={[styles.tabIcon, iconStyle]}>
      <Animated.View
        style={[styles.tabPill, { backgroundColor: accentSoft }, pillStyle]}
      />
      <Ionicons
        name={iconName}
        size={22}
        color={typeof color === "string" ? color : Theme.colors.textSecondary}
      />
    </Animated.View>
  );
}

export default function TabsLayout() {
  const { accent } = useAccent();
  const insets = useSafeAreaInsets();

  return (
    <Tabs
      screenOptions={{
        // Tab transitions fade the screen, which native Liquid Glass cards cannot render in.
        animation: HAS_NATIVE_LIQUID_GLASS ? "none" : "shift",
        tabBarHideOnKeyboard: true,
        headerStyle: {
          backgroundColor: "rgba(14, 14, 20, 0.85)",
        },
        headerTintColor: Theme.colors.text,
        headerTitleStyle: {
          fontWeight: "700",
        },
        tabBarStyle: {
          height: 60 + insets.bottom,
          backgroundColor:
            Platform.OS === "web"
              ? "rgba(16, 16, 24, 0.68)"
              : "rgba(16, 16, 24, 0.92)",
          borderTopColor: "rgba(255, 255, 255, 0.1)",
          borderTopWidth: 1,
          ...webTabGlass,
        },
        tabBarActiveTintColor: accent,
        tabBarInactiveTintColor: Theme.colors.textSecondary,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: en.tabs.home,
          headerShown: false,
          tabBarIcon: ({ color, focused }) => (
            <TabIcon name="home" focused={focused} color={color} />
          ),
        }}
      />

      <Tabs.Screen
        name="food"
        options={{
          title: en.tabs.food,
          tabBarIcon: ({ color, focused }) => (
            <TabIcon name="nutrition" focused={focused} color={color} />
          ),
        }}
      />

      <Tabs.Screen
        name="workout"
        options={{
          title: en.tabs.workout,
          tabBarIcon: ({ color, focused }) => (
            <TabIcon name="barbell" focused={focused} color={color} />
          ),
        }}
      />

      <Tabs.Screen
        name="plan"
        options={{
          title: en.tabs.plan,
          tabBarIcon: ({ color, focused }) => (
            <TabIcon name="calendar" focused={focused} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: en.tabs.settings,
          tabBarIcon: ({ color, focused }) => (
            <TabIcon name="person" focused={focused} color={color} />
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabIcon: {
    width: 48,
    height: 28,
    alignItems: "center",
    justifyContent: "center",
  },
  tabPill: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    borderRadius: Theme.radius.full,
  },
});
