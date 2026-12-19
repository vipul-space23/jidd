import Ionicons from '@expo/vector-icons/Ionicons';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import {
  Pressable,
  type PressableProps,
  type StyleProp,
  StyleSheet,
  Text,
  type TextProps,
  View,
  type ViewStyle,
} from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { HAS_NATIVE_LIQUID_GLASS } from '@/components/GlassCard';
import { Theme } from '@/theme/theme';

/*
 * Shared motion building blocks. Reanimated skips these animations by itself
 * when the user has "reduce motion" turned on in the system settings.
 */

const EASE_OUT = Easing.out(Easing.cubic);
const STAGGER_MS = 55;
const MAX_STAGGER_STEPS = 8;

interface RevealProps {
  children: ReactNode;
  /** Position in a list: later items start slightly later. */
  index?: number;
  from?: 'bottom' | 'left' | 'right';
  distance?: number;
  style?: StyleProp<ViewStyle>;
}

/** Slides and fades its children in on mount. Change `key` to replay it. */
export function Reveal({ children, index = 0, from = 'bottom', distance = 18, style }: RevealProps) {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.set(
      withDelay(
        Math.min(index, MAX_STAGGER_STEPS) * STAGGER_MS,
        withTiming(1, { duration: 340, easing: EASE_OUT })
      )
    );
  }, [index, progress]);

  const animatedStyle = useAnimatedStyle(() => {
    const offset = (1 - progress.get()) * distance;
    return {
      // Native Liquid Glass does not render inside a transparent parent, so only move it.
      opacity: HAS_NATIVE_LIQUID_GLASS ? 1 : progress.get(),
      transform: [
        { translateX: from === 'bottom' ? 0 : from === 'right' ? offset : -offset },
        { translateY: from === 'bottom' ? offset : 0 },
      ],
    };
  });

  return <Animated.View style={[style, animatedStyle]}>{children}</Animated.View>;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

type PressableScaleProps = Omit<PressableProps, 'style' | 'onPressIn' | 'onPressOut'> & {
  style?: StyleProp<ViewStyle>;
  scaleTo?: number;
};

/** Drop-in Pressable that shrinks slightly while it is held. */
export function PressableScale({ style, scaleTo = 0.96, ...rest }: PressableScaleProps) {
  const scale = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));

  return (
    <AnimatedPressable
      accessibilityRole="button"
      {...rest}
      onPressIn={() => scale.set(withTiming(scaleTo, { duration: 90 }))}
      onPressOut={() => scale.set(withSpring(1, { damping: 14, stiffness: 320 }))}
      style={[style, animatedStyle]}
    />
  );
}

/** Progress bar that glides to its new value. */
export function AnimatedBar({
  percent,
  color,
  height = 8,
}: {
  percent: number;
  color: string;
  height?: number;
}) {
  const value = useSharedValue(0);

  useEffect(() => {
    value.set(withTiming(percent, { duration: 700, easing: EASE_OUT }));
  }, [percent, value]);

  const fillStyle = useAnimatedStyle(() => ({ width: `${value.get()}%` }));

  return (
    <View style={[styles.track, { height }]}>
      <Animated.View style={[styles.fill, { backgroundColor: color }, fillStyle]} />
    </View>
  );
}

/** Column for bar charts that grows up from the bottom. */
export function GrowColumn({
  percent,
  index = 0,
  style,
}: {
  percent: number;
  index?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const value = useSharedValue(0);

  useEffect(() => {
    value.set(
      withDelay(index * STAGGER_MS, withTiming(percent, { duration: 600, easing: EASE_OUT }))
    );
  }, [index, percent, value]);

  const columnStyle = useAnimatedStyle(() => ({ height: `${value.get()}%` }));
  return <Animated.View style={[style, columnStyle]} />;
}

/** Whole number that counts to its new value. */
export function CountUp({
  value,
  duration = 700,
  ...rest
}: TextProps & { value: number; duration?: number }) {
  const reduceMotion = useReducedMotion();
  const [shown, setShown] = useState(0);
  const shownRef = useRef(0);

  useEffect(() => {
    if (reduceMotion) return;
    const from = shownRef.current;
    const start = Date.now();
    let frame = 0;
    const tick = () => {
      const t = Math.min(1, (Date.now() - start) / duration);
      const next = Math.round(from + (value - from) * (1 - (1 - t) ** 3));
      shownRef.current = next;
      setShown(next);
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [duration, reduceMotion, value]);

  return <Text {...rest}>{(reduceMotion ? value : shown).toLocaleString()}</Text>;
}

/** Gives its children a small bounce each time `trigger` changes. */
export function Pop({
  trigger,
  children,
  style,
}: {
  trigger: unknown;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const scale = useSharedValue(1);
  const previous = useRef(trigger);

  useEffect(() => {
    if (previous.current === trigger) return;
    previous.current = trigger;
    scale.set(
      withSequence(withTiming(1.12, { duration: 110 }), withSpring(1, { damping: 9, stiffness: 240 }))
    );
  }, [scale, trigger]);

  const animatedStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));
  return <Animated.View style={[style, animatedStyle]}>{children}</Animated.View>;
}

/** Dropdown arrow that turns over when the section opens. */
export function Chevron({ open }: { open: boolean }) {
  const turn = useSharedValue(open ? 1 : 0);

  useEffect(() => {
    turn.set(withTiming(open ? 1 : 0, { duration: 220, easing: EASE_OUT }));
  }, [open, turn]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${turn.get() * 180}deg` }],
  }));
  return (
    <Animated.View style={animatedStyle}>
      <Ionicons name="chevron-down" size={20} color={Theme.colors.textSecondary} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  track: {
    backgroundColor: Theme.colors.surfaceElevated,
    borderRadius: Theme.radius.full,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: Theme.radius.full,
  },
});
