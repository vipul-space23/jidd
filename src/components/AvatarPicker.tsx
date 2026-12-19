import Ionicons from '@expo/vector-icons/Ionicons';
import { Image, type ImageSourcePropType, Pressable, StyleSheet, Text, View } from 'react-native';

import { en } from '@/i18n/en';
import { useAccent } from '@/theme/AccentContext';
import { Theme } from '@/theme/theme';

export interface AvatarOption {
  id: string;
  image: ImageSourcePropType;
}

export const AVATARS: AvatarOption[] = [
  { id: 'av1', image: require('../../avatars/3.jpeg') },
  { id: 'av2', image: require('../../avatars/4.jpeg') },
  { id: 'av3', image: require('../../avatars/5.jpeg') },
  { id: 'av4', image: require('../../avatars/download.jpeg') },
  { id: 'av5', image: require('../../avatars/GYM CAT.jpeg') },
];

export function getRandomAvatarId(excludeId?: string): string {
  const pool = excludeId ? AVATARS.filter((a) => a.id !== excludeId) : AVATARS;
  return pool[Math.floor(Math.random() * pool.length)].id;
}

export function getAvatarById(id: string): AvatarOption {
  return AVATARS.find((a) => a.id === id) ?? AVATARS[0];
}

export function UserAvatar({
  id,
  size = 48,
  borderColor,
}: {
  id?: string;
  size?: number;
  borderColor?: string;
}) {
  const { accent } = useAccent();
  const current = getAvatarById(id ?? 'av1');
  return (
    <Image
      source={current.image}
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        borderWidth: 2,
        borderColor: borderColor ?? accent,
      }}
      resizeMode="cover"
    />
  );
}

interface AvatarPickerProps {
  value: string;
  onChange: (nextId: string) => void;
}

export function AvatarPicker({ value, onChange }: AvatarPickerProps) {
  const { accent, accentSoft } = useAccent();
  return (
    <View style={styles.wrap}>
      <UserAvatar id={value} size={104} />

      <Pressable
        onPress={() => onChange(getRandomAvatarId(value))}
        style={({ pressed }) => [
          styles.shuffleBtn,
          { backgroundColor: accentSoft },
          pressed && styles.shufflePressed,
        ]}>
        <Ionicons name="shuffle" size={16} color={accent} />
        <Text style={[styles.shuffleText, { color: accent }]}>{en.onboarding.avatarShuffle}</Text>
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
  shuffleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Theme.radius.full,
  },
  shufflePressed: {
    opacity: 0.75,
  },
  shuffleText: {
    fontSize: Theme.fontSize.xs,
    fontWeight: '700',
  },
});
