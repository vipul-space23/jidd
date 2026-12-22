import { useVideoPlayer } from 'expo-video';
import { useEffect, useState } from 'react';
import {
  Animated,
  Easing,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  Vibration,
  View,
} from 'react-native';

import { GlassCard } from '@/components/GlassCard';
import type { DailyQuote } from '@/logic/quotes';
import { useAccent } from '@/theme/AccentContext';
import { Theme } from '@/theme/theme';

const COMPLETE_SOUND = require('@/assets/sounds/complete.wav');
const USE_NATIVE_DRIVER = Platform.OS !== 'web';

function playWebChime() {
  try {
    const AudioCtx =
      (window as unknown as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext })
        .AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const start = ctx.currentTime + idx * 0.09;
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.16, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.34);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.36);
    });
  } catch {
    // Audio playback blocked or unavailable
  }
}

interface DayCompleteModalProps {
  visible: boolean;
  dayNumber: number;
  userName: string;
  quote: DailyQuote | null;
  onClose: () => void;
}

export function DayCompleteModal({
  visible,
  dayNumber,
  userName,
  quote,
  onClose,
}: DayCompleteModalProps) {
  const { accent } = useAccent();
  const [pop] = useState(() => new Animated.Value(0));
  const [trophy] = useState(() => new Animated.Value(0));
  const player = useVideoPlayer(COMPLETE_SOUND, (p) => {
    p.loop = false;
    p.muted = false;
  });

  useEffect(() => {
    if (!visible) return;

    pop.setValue(0);
    trophy.setValue(0);
    Animated.parallel([
      Animated.spring(pop, {
        toValue: 1,
        friction: 6,
        tension: 110,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.sequence([
        Animated.timing(trophy, {
          toValue: 1,
          duration: 380,
          easing: Easing.out(Easing.back(1.8)),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.spring(trophy, {
          toValue: 0.9,
          friction: 4,
          tension: 120,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]),
    ]).start();

    if (Platform.OS === 'web') {
      playWebChime();
    } else {
      try {
        Vibration.vibrate([0, 60, 40, 120]);
        player.replay();
      } catch {
        // Ignore playback errors on restricted devices
      }
    }
  }, [visible, pop, trophy, player]);

  const cardScale = pop.interpolate({
    inputRange: [0, 1],
    outputRange: [0.82, 1],
  });
  const cardRotate = pop.interpolate({
    inputRange: [0, 1],
    outputRange: ['-10deg', '0deg'],
  });
  const trophyScale = trophy.interpolate({
    inputRange: [0, 1],
    outputRange: [0.4, 1.15],
  });

  const cleanQuote = quote ? quote.quote.replace(/^[“"]|[”"]$/g, '') : '';

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Animated.View
          style={{
            width: '100%',
            opacity: pop,
            transform: [{ perspective: 900 }, { rotateX: cardRotate }, { scale: cardScale }],
          }}>
          <GlassCard style={[styles.card, { borderColor: Theme.colors.success }]}>
            <Animated.Text
              style={[styles.trophy, { transform: [{ scale: trophyScale }] }]}>
              {dayNumber >= 90 ? '🏆' : '🎉'}
            </Animated.Text>

            <Text style={styles.kicker}>AYYY! DAY {dayNumber} COMPLETE</Text>
            <Text style={styles.title}>Hey {userName}, aaj you made it!</Text>

            <View style={styles.unlockBadge}>
              <Text style={styles.unlockText}>
                {dayNumber >= 90
                  ? 'You completed the 90-Day V-Shape Challenge!'
                  : `Day ${dayNumber + 1} is now unlocked 🔓`}
              </Text>
            </View>

            {quote ? (
              <View style={styles.quoteBox}>
                <Text style={[styles.quoteMark, { color: accent }]}>&ldquo;</Text>
                <Text style={styles.quoteText}>{cleanQuote}</Text>
                <Text style={styles.quoteAuthor}>— {quote.author}</Text>
              </View>
            ) : null}

            <Pressable
              style={[styles.btn, { backgroundColor: accent }]}
              onPress={onClose}>
              <Text style={styles.btnText}>
                {dayNumber >= 90 ? 'Celebrate!' : `Continue to Day ${dayNumber + 1}`}
              </Text>
            </Pressable>
          </GlassCard>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.82)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Theme.spacing.lg,
  },
  card: {
    alignItems: 'center',
    gap: Theme.spacing.sm,
    paddingVertical: Theme.spacing.lg,
    borderWidth: 1.5,
  },
  trophy: {
    fontSize: 54,
    marginBottom: 2,
  },
  kicker: {
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1.2,
    color: Theme.colors.success,
  },
  title: {
    fontSize: Theme.fontSize.lg,
    fontWeight: '900',
    color: Theme.colors.text,
    textAlign: 'center',
  },
  unlockBadge: {
    backgroundColor: 'rgba(34, 197, 94, 0.16)',
    borderColor: Theme.colors.success,
    borderWidth: 1,
    borderRadius: Theme.radius.full,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  unlockText: {
    fontSize: Theme.fontSize.xs,
    fontWeight: '800',
    color: Theme.colors.success,
  },
  quoteBox: {
    width: '100%',
    backgroundColor: '#000000',
    borderColor: '#1E1E28',
    borderWidth: 1,
    borderRadius: Theme.radius.md,
    padding: Theme.spacing.md,
    marginTop: 4,
    gap: 2,
  },
  quoteMark: {
    fontSize: 22,
    fontWeight: '900',
    lineHeight: 22,
  },
  quoteText: {
    fontSize: Theme.fontSize.xs,
    fontWeight: '600',
    color: Theme.colors.text,
    lineHeight: 18,
  },
  quoteAuthor: {
    fontSize: 11,
    color: Theme.colors.textSecondary,
    textAlign: 'right',
    marginTop: 2,
  },
  btn: {
    width: '100%',
    borderRadius: Theme.radius.md,
    paddingVertical: 13,
    alignItems: 'center',
    marginTop: Theme.spacing.xs,
  },
  btnText: {
    color: Theme.colors.text,
    fontSize: Theme.fontSize.sm,
    fontWeight: '800',
  },
});
