import Ionicons from '@expo/vector-icons/Ionicons';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { GlassCard } from '@/components/GlassCard';
import { AnimatedBar, Pop, PressableScale } from '@/components/motion';
import { getItem, setItem, STORAGE_KEYS } from '@/lib/storage';
import { useAccent } from '@/theme/AccentContext';
import { Theme } from '@/theme/theme';

const WATER_VIDEO = require('@/assets/videos/drink-water.mp4');
const DAILY_TARGET_GLASSES = 8;

type WaterLogsByDate = Record<string, number>;

export function DrinkWaterCard() {
  const { accent, accentSoft } = useAccent();
  const [glasses, setGlasses] = useState(0);
  const today = new Date().toISOString().slice(0, 10);

  const player = useVideoPlayer(WATER_VIDEO, (p) => {
    p.loop = true;
    p.muted = true;
    p.play();
  });

  useEffect(() => {
    let active = true;
    getItem<WaterLogsByDate>(STORAGE_KEYS.WATER_LOGS).then((logs) => {
      if (active && logs?.[today] !== undefined) {
        setGlasses(logs[today]);
      }
    });
    return () => {
      active = false;
    };
  }, [today]);

  const updateGlasses = async (delta: number) => {
    const next = Math.max(0, Math.min(20, glasses + delta));
    setGlasses(next);
    const all = (await getItem<WaterLogsByDate>(STORAGE_KEYS.WATER_LOGS)) ?? {};
    await setItem(STORAGE_KEYS.WATER_LOGS, { ...all, [today]: next });
  };

  const liters = ((glasses * 250) / 1000).toFixed(2);
  const pct = Math.min(100, Math.round((glasses / DAILY_TARGET_GLASSES) * 100));

  return (
    <GlassCard style={styles.card}>
      <View style={styles.row}>
        <View style={styles.videoWrap}>
          <VideoView
            player={player}
            style={styles.video}
            contentFit="cover"
            nativeControls={false}
          />
        </View>

        <View style={styles.info}>
          <View style={styles.head}>
            <Text style={styles.title}>Drink Water</Text>
            <Pop trigger={glasses}>
              <Text style={[styles.count, { color: accent }]}>
                {glasses} / {DAILY_TARGET_GLASSES}
              </Text>
            </Pop>
          </View>
          <Text style={styles.sub}>{liters} L today (250ml / glass)</Text>

          <AnimatedBar percent={pct} color={accent} />

          <View style={styles.actions}>
            <PressableScale
              style={styles.minusBtn}
              onPress={() => void updateGlasses(-1)}
              hitSlop={6}
              accessibilityLabel="Remove one glass">
              <Ionicons name="remove" size={16} color={Theme.colors.textSecondary} />
            </PressableScale>
            <PressableScale
              style={[styles.plusBtn, { backgroundColor: accentSoft, borderColor: accent }]}
              onPress={() => void updateGlasses(1)}>
              <Ionicons name="water" size={14} color={accent} />
              <Text style={[styles.plusText, { color: accent }]}>+1 Glass</Text>
            </PressableScale>
          </View>
        </View>
      </View>
    </GlassCard>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: Theme.spacing.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Theme.spacing.md,
  },
  videoWrap: {
    width: 88,
    height: 88,
    borderRadius: Theme.radius.md,
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
  },
  video: {
    width: '100%',
    height: '100%',
  },
  info: {
    flex: 1,
    gap: 6,
  },
  head: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    fontSize: Theme.fontSize.md,
    fontWeight: '800',
    color: Theme.colors.text,
  },
  count: {
    fontSize: Theme.fontSize.md,
    fontWeight: '900',
  },
  sub: {
    fontSize: 11,
    color: Theme.colors.textSecondary,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Theme.spacing.xs,
    marginTop: 2,
  },
  minusBtn: {
    width: 44,
    height: 40,
    borderRadius: Theme.radius.sm,
    backgroundColor: Theme.colors.surfaceElevated,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  plusBtn: {
    flex: 1,
    height: 40,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    borderRadius: Theme.radius.sm,
    borderWidth: 1,
  },
  plusText: {
    fontSize: Theme.fontSize.xs,
    fontWeight: '800',
  },
});
