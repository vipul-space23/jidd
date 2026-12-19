import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { ExerciseSheet } from '@/components/ExerciseSheet';
import { GlassCard } from '@/components/GlassCard';
import { PressableScale, Reveal } from '@/components/motion';
import { EXERCISE_GIFS } from '@/logic/exerciseMedia';
import { EXERCISES, MUSCLE_GROUPS } from '@/logic/workout';
import { useAccent } from '@/theme/AccentContext';
import { Theme } from '@/theme/theme';
import type { Exercise, MuscleGroup } from '@/types/workout';

const GROUP_PREVIEW_ID: Record<MuscleGroup, string> = {
  chest: 'ch1',
  back: 'bk5',
  shoulders: 'sh3',
  biceps: 'bi1',
  triceps: 'tr1',
  legs: 'lg1',
  core: 'cr3',
};

export default function ExercisesExploreScreen() {
  const { accent } = useAccent();
  const [selectedGroup, setSelectedGroup] = useState<MuscleGroup | null>(null);
  const [query, setQuery] = useState('');
  const [activeExercise, setActiveExercise] = useState<Exercise | null>(null);

  const visibleExercises = useMemo(() => {
    const q = query.trim().toLowerCase();
    return EXERCISES.filter((ex) => {
      if (q) return ex.name.toLowerCase().includes(q);
      if (selectedGroup) return ex.group === selectedGroup;
      return false;
    });
  }, [query, selectedGroup]);

  const activeGroupLabel = selectedGroup
    ? MUSCLE_GROUPS.find((m) => m.key === selectedGroup)?.label ?? selectedGroup
    : '';

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <TextInput
        style={styles.search}
        value={query}
        onChangeText={setQuery}
        placeholder="Search all exercises..."
        placeholderTextColor={Theme.colors.textMuted}
      />

      {!selectedGroup && !query.trim() ? (
        <View style={styles.grid}>
          {MUSCLE_GROUPS.map((m, idx) => {
            const count = EXERCISES.filter((e) => e.group === m.key).length;
            return (
              <Reveal key={m.key} index={idx} style={styles.groupTileWrap}>
                <PressableScale onPress={() => setSelectedGroup(m.key)}>
                  <GlassCard style={styles.groupTile}>
                    <View style={[styles.groupGifWrap, { borderColor: accent }]}>
                      <Image
                        source={EXERCISE_GIFS[GROUP_PREVIEW_ID[m.key]]}
                        style={styles.groupGif}
                        contentFit="cover"
                      />
                    </View>
                    <Text style={styles.groupTitle}>{m.label}</Text>
                    <Text style={styles.groupCount}>{count} exercises</Text>
                  </GlassCard>
                </PressableScale>
              </Reveal>
            );
          })}
        </View>
      ) : (
        <View style={styles.listWrap}>
          {selectedGroup && !query.trim() ? (
            <PressableScale
              onPress={() => setSelectedGroup(null)}
              style={[styles.backPill, { borderColor: accent }]}>
              <Ionicons name="arrow-back" size={16} color={accent} />
              <Text style={[styles.backText, { color: accent }]}>
                All Muscle Groups • {activeGroupLabel} ({visibleExercises.length})
              </Text>
            </PressableScale>
          ) : (
            <Text style={styles.countText}>{visibleExercises.length} exercises found</Text>
          )}

          {visibleExercises.map((ex, idx) => (
            <Reveal key={ex.id} index={idx}>
              <PressableScale
                style={styles.exRow}
                onPress={() => setActiveExercise(ex)}>
                {EXERCISE_GIFS[ex.id] ? (
                  <Image
                    source={EXERCISE_GIFS[ex.id]}
                    style={styles.thumbGif}
                    contentFit="cover"
                  />
                ) : null}
                <View style={styles.flex1}>
                  <Text style={styles.exName}>{ex.name}</Text>
                  <Text style={styles.exMeta}>
                    {ex.target ?? ex.group} • {ex.equipment}
                  </Text>
                </View>
                <Ionicons name="play-circle-outline" size={22} color={accent} />
              </PressableScale>
            </Reveal>
          ))}
        </View>
      )}

      <ExerciseSheet exercise={activeExercise} onClose={() => setActiveExercise(null)} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
    backgroundColor: Theme.colors.background,
  },
  container: {
    padding: Theme.spacing.md,
    gap: Theme.spacing.md,
    paddingBottom: Theme.spacing.xl,
  },
  flex1: {
    flex: 1,
  },
  search: {
    backgroundColor: Theme.colors.surface,
    borderColor: Theme.colors.border,
    borderWidth: 1,
    borderRadius: Theme.radius.md,
    color: Theme.colors.text,
    paddingHorizontal: Theme.spacing.sm,
    paddingVertical: 10,
    fontSize: Theme.fontSize.sm,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Theme.spacing.sm,
  },
  groupTileWrap: {
    width: '48.5%',
    flexGrow: 1,
  },
  groupTile: {
    alignItems: 'center',
    paddingVertical: Theme.spacing.lg,
    gap: 6,
  },
  groupGifWrap: {
    width: 68,
    height: 68,
    borderRadius: Theme.radius.full,
    borderWidth: 2,
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  groupGif: {
    width: 64,
    height: 64,
  },
  groupTitle: {
    fontSize: Theme.fontSize.md,
    fontWeight: '800',
    color: Theme.colors.text,
  },
  groupCount: {
    fontSize: Theme.fontSize.xs,
    color: Theme.colors.textSecondary,
    fontWeight: '600',
  },
  listWrap: {
    gap: Theme.spacing.xs,
  },
  backPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderRadius: Theme.radius.full,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginBottom: 4,
  },
  backText: {
    fontSize: Theme.fontSize.xs,
    fontWeight: '700',
  },
  countText: {
    fontSize: Theme.fontSize.xs,
    color: Theme.colors.textMuted,
    paddingHorizontal: 4,
  },
  exRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Theme.colors.surface,
    borderColor: Theme.colors.border,
    borderWidth: 1,
    borderRadius: Theme.radius.md,
    padding: Theme.spacing.sm,
    gap: Theme.spacing.sm,
  },
  thumbGif: {
    width: 52,
    height: 52,
    borderRadius: Theme.radius.sm,
    backgroundColor: '#FFFFFF',
  },
  exName: {
    fontSize: Theme.fontSize.sm,
    fontWeight: '700',
    color: Theme.colors.text,
  },
  exMeta: {
    fontSize: Theme.fontSize.xs,
    color: Theme.colors.textSecondary,
    textTransform: 'capitalize',
  },
});
