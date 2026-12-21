import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { useState } from 'react';
import { Linking, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PressableScale, Reveal } from '@/components/motion';
import { EXERCISE_GIFS } from '@/logic/exerciseMedia';
import { getExerciseImageSearchUrl } from '@/logic/workout';
import { useAccent } from '@/theme/AccentContext';
import { Theme } from '@/theme/theme';
import type { Exercise, WarmupMove } from '@/types/workout';

interface ExerciseSheetProps {
  exercise: Exercise | WarmupMove | null;
  /** Optional sets / reps / weight line. */
  guide?: string;
  onClose: () => void;
}

/** Bottom sheet with the exercise animation and its form steps. */
export function ExerciseSheet({ exercise, guide, onClose }: ExerciseSheetProps) {
  const { accent } = useAccent();
  const insets = useSafeAreaInsets();

  // Keep the last exercise on screen while the sheet fades out.
  const [shown, setShown] = useState(exercise);
  if (exercise && exercise !== shown) setShown(exercise);

  return (
    <Modal
      visible={Boolean(exercise)}
      transparent
      animationType="fade"
      onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessibilityLabel="Close exercise"
        />
        {shown ? (
          <Reveal
            distance={260}
            style={[styles.sheet, { paddingBottom: insets.bottom + Theme.spacing.md }]}>
            <View style={styles.header}>
              <View style={styles.headerText}>
                <Text style={styles.title}>{shown.name}</Text>
                <Text style={styles.meta}>
                  {shown.target ?? ('group' in shown ? shown.group : '')} • {shown.equipment}
                </Text>
              </View>
              <PressableScale
                onPress={onClose}
                hitSlop={10}
                style={styles.closeBtn}
                accessibilityLabel="Close">
                <Ionicons name="close" size={22} color={Theme.colors.text} />
              </PressableScale>
            </View>

            <ScrollView
              style={styles.scroll}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.content}>
              {EXERCISE_GIFS[shown.id] ? (
                <View style={styles.gifBox}>
                  <Image source={EXERCISE_GIFS[shown.id]} style={styles.gif} contentFit="contain" />
                </View>
              ) : null}

              {guide ? <Text style={[styles.guide, { color: accent }]}>{guide}</Text> : null}

              {shown.steps && shown.steps.length > 0 ? (
                <View style={styles.steps}>
                  <Text style={styles.label}>Form Steps</Text>
                  {shown.steps.map((step, idx) => (
                    <View key={idx} style={styles.stepRow}>
                      <Text style={[styles.stepNum, { color: accent }]}>{idx + 1}</Text>
                      <Text style={styles.stepText}>{step}</Text>
                    </View>
                  ))}
                </View>
              ) : null}

              <PressableScale
                style={[styles.photosBtn, { borderColor: accent }]}
                onPress={() => Linking.openURL(getExerciseImageSearchUrl(shown.name))}>
                <Ionicons name="images-outline" size={16} color={accent} />
                <Text style={[styles.photosText, { color: accent }]}>More Form Photos (Google)</Text>
              </PressableScale>

              <Text style={styles.attribution}>Media © Gym visual — https://gymvisual.com/</Text>
            </ScrollView>
          </Reveal>
        ) : null}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.72)',
    justifyContent: 'flex-end',
  },
  sheet: {
    maxHeight: '88%',
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    backgroundColor: Theme.colors.surface,
    borderColor: Theme.colors.border,
    borderWidth: 1,
    borderBottomWidth: 0,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: Theme.spacing.md,
    paddingTop: Theme.spacing.md,
    gap: Theme.spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Theme.spacing.sm,
  },
  headerText: {
    flex: 1,
    gap: 3,
  },
  title: {
    fontSize: Theme.fontSize.lg,
    fontWeight: '800',
    color: Theme.colors.text,
  },
  meta: {
    fontSize: Theme.fontSize.xs,
    color: Theme.colors.textSecondary,
    textTransform: 'capitalize',
  },
  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: Theme.radius.full,
    backgroundColor: Theme.colors.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: {
    flexShrink: 1,
  },
  content: {
    gap: Theme.spacing.md,
  },
  gifBox: {
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: Theme.radius.lg,
    padding: Theme.spacing.sm,
  },
  gif: {
    width: 220,
    height: 220,
  },
  guide: {
    fontSize: Theme.fontSize.sm,
    fontWeight: '700',
    textAlign: 'center',
  },
  steps: {
    gap: Theme.spacing.sm,
  },
  label: {
    fontSize: Theme.fontSize.xs,
    fontWeight: '700',
    color: Theme.colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  stepRow: {
    flexDirection: 'row',
    gap: Theme.spacing.sm,
  },
  stepNum: {
    width: 18,
    fontSize: Theme.fontSize.sm,
    fontWeight: '800',
    lineHeight: 20,
  },
  stepText: {
    flex: 1,
    fontSize: Theme.fontSize.sm,
    color: Theme.colors.text,
    lineHeight: 20,
  },
  photosBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: Theme.radius.md,
    paddingVertical: 12,
  },
  photosText: {
    fontSize: Theme.fontSize.sm,
    fontWeight: '700',
  },
  attribution: {
    fontSize: 10,
    color: Theme.colors.textMuted,
    textAlign: 'center',
  },
});
