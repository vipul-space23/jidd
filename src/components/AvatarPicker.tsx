import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { en } from '@/i18n/en';
import { Theme } from '@/theme/theme';

export interface AvatarOption {
  id: string;
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
}

export const AVATARS: AvatarOption[] = [
  { id: 'flame', icon: 'flame', color: '#FF5A1F' },
  { id: 'barbell', icon: 'barbell', color: '#3B82F6' },
  { id: 'flash', icon: 'flash', color: '#F59E0B' },
  { id: 'fitness', icon: 'fitness', color: '#22C55E' },
  { id: 'trophy', icon: 'trophy', color: '#A855F7' },
  { id: 'rocket', icon: 'rocket', color: '#EC4899' },
  { id: 'shield', icon: 'shield-checkmark', color: '#06B6D4' },
  { id: 'star', icon: 'star', color: '#EAB308' },
];

export function getRandomAvatarId(excludeId?: string): string {
  const pool = excludeId ? AVATARS.filter((a) => a.id !== excludeId) : AVATARS;
  return pool[Math.floor(Math.random() * pool.length)].id;
}

export function getAvatarById(id: string): AvatarOption {
  return AVATARS.find((a) => a.id === id) ?? AVATARS[0];
}

interface AvatarPickerProps {
  value: string;
  onChange: (nextId: string) => void;
}

export function AvatarPicker({ value, onChange }: AvatarPickerProps) {
  const current = getAvatarById(value);

  return (
    <View style={styles.wrap}>
      <View
        style={[
          styles.avatarCircle,
          { borderColor: current.color, backgroundColor: `${current.color}22` },
        ]}>
        <Ionicons name={current.icon} size={46} color={current.color} />
      </View>

      <Pressable
        onPress={() => onChange(getRandomAvatarId(value))}
        style={({ pressed }) => [styles.shuffleBtn, pressed && styles.shufflePressed]}>
        <Ionicons name="shuffle" size={16} color={Theme.colors.accent} />
        <Text style={styles.shuffleText}>{en.onboarding.avatarShuffle}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    gap: Theme.spacing.sm,
    marginVertical: Theme.spacing.sm,
  },
  avatarCircle: {
    width: 96,
    height: 96,
    borderRadius: Theme.radius.full,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shuffleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Theme.colors.accentSoft,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Theme.radius.full,
  },
  shufflePressed: {
    opacity: 0.75,
  },
  shuffleText: {
    color: Theme.colors.accent,
    fontSize: Theme.fontSize.xs,
    fontWeight: '700',
  },
});
