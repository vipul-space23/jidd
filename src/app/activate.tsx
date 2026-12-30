import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { en } from '@/i18n/en';
import { activateWithCode, getOrCreateDeviceId, getStoredLicenseStatus } from '@/lib/license';
import { getItem, STORAGE_KEYS } from '@/lib/storage';
import { useAccent } from '@/theme/AccentContext';
import { Theme } from '@/theme/theme';
import type { UserProfile } from '@/types/profile';

export default function ActivateScreen() {
  const { accent, accentPressed, accentSoft } = useAccent();
  const [deviceId, setDeviceId] = useState<string>(en.common.loading);
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([getOrCreateDeviceId(), getStoredLicenseStatus()]).then(([id, status]) => {
      if (!active) return;
      setDeviceId(id);
      if (status && !status.ok && status.expired) {
        setError(status.error);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const handleCopy = async () => {
    if (!deviceId || deviceId === en.common.loading) return;
    if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard) {
      try {
        await navigator.clipboard.writeText(deviceId);
        setCopied(true);
        setTimeout(() => setCopied(false), 1800);
        return;
      } catch {
        // Fallback below
      }
    }
    try {
      await Share.share({ message: deviceId });
    } catch {
      // User cancelled share sheet
    }
  };

  const handleActivate = async () => {
    setError(null);
    setSubmitting(true);
    try {
      const result = await activateWithCode(code);
      if (result.ok) {
        const profile = await getItem<UserProfile>(STORAGE_KEYS.PROFILE);
        router.replace(profile ? '/(tabs)' : '/onboarding');
      } else {
        setError(result.error);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <View style={[styles.iconCircle, { backgroundColor: accentSoft }]}>
            <Ionicons name="lock-closed" size={28} color={accent} />
          </View>
          <Text style={styles.brand}>
            {en.app.name} <Text style={[styles.hindi, { color: accent }]}>{en.app.hindiName}</Text>
          </Text>
          <Text style={styles.title}>{en.license.title}</Text>
          <Text style={styles.subtitle}>{en.license.subtitle}</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.label}>{en.license.deviceIdLabel}</Text>
          <View style={styles.deviceRow}>
            <Text selectable style={[styles.deviceId, { color: accent }]}>
              {deviceId}
            </Text>
            <Pressable style={[styles.copyBtn, { backgroundColor: accentSoft }]} onPress={handleCopy}>
              <Text style={[styles.copyBtnText, { color: accent }]}>
                {copied ? en.license.copied : en.license.copyButton}
              </Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.label}>{en.license.codeLabel}</Text>
          <TextInput
            style={styles.input}
            value={code}
            onChangeText={(text) => {
              setCode(text);
              if (error) setError(null);
            }}
            placeholder={en.license.codePlaceholder}
            placeholderTextColor={Theme.colors.textMuted}
            autoCapitalize="none"
            autoCorrect={false}
            multiline
            numberOfLines={3}
          />

          {error ? <Text style={styles.error}>{error}</Text> : null}

          <Pressable
            disabled={submitting}
            style={({ pressed }) => [
              styles.button,
              { backgroundColor: pressed ? accentPressed : accent },
              submitting && styles.buttonDisabled,
            ]}
            onPress={handleActivate}>
            <Text style={styles.buttonText}>
              {submitting ? en.license.activating : en.license.activateButton}
            </Text>
          </Pressable>
        </View>

        <Pressable
          onPress={() => router.push('/help' as never)}
          style={styles.helpLink}
          accessibilityLabel="Need help logging in?">
          <Text style={[styles.helpText, { color: accent }]}>
            Need help logging in?
          </Text>
        </Pressable>

        <Text style={styles.footer}>{en.license.footerNote}</Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    backgroundColor: Theme.colors.background,
  },
  container: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: Theme.spacing.lg,
    gap: Theme.spacing.md,
  },
  header: {
    alignItems: 'center',
    gap: Theme.spacing.xs,
    marginBottom: Theme.spacing.sm,
  },
  iconCircle: {
    width: 60,
    height: 60,
    borderRadius: Theme.radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Theme.spacing.xs,
  },
  brand: {
    fontSize: Theme.fontSize.lg,
    fontWeight: '900',
    color: Theme.colors.text,
    letterSpacing: 3,
  },
  hindi: {
    fontWeight: '700',
    letterSpacing: 0,
  },
  title: {
    fontSize: Theme.fontSize.xl,
    fontWeight: '800',
    color: Theme.colors.text,
    marginTop: Theme.spacing.xs,
  },
  subtitle: {
    fontSize: Theme.fontSize.sm,
    color: Theme.colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
  },
  card: {
    backgroundColor: Theme.colors.surface,
    borderColor: Theme.colors.border,
    borderWidth: 1,
    borderRadius: Theme.radius.lg,
    padding: Theme.spacing.md,
    gap: Theme.spacing.sm,
  },
  label: {
    fontSize: Theme.fontSize.xs,
    fontWeight: '700',
    color: Theme.colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  deviceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Theme.spacing.sm,
    backgroundColor: Theme.colors.surfaceElevated,
    borderRadius: Theme.radius.md,
    padding: Theme.spacing.sm,
    borderWidth: 1,
    borderColor: Theme.colors.border,
  },
  deviceId: {
    flex: 1,
    fontSize: Theme.fontSize.sm,
    fontWeight: '700',
    letterSpacing: 1,
  },
  copyBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Theme.radius.sm,
  },
  copyBtnText: {
    fontSize: Theme.fontSize.xs,
    fontWeight: '700',
  },
  input: {
    backgroundColor: Theme.colors.surfaceElevated,
    borderColor: Theme.colors.border,
    borderWidth: 1,
    borderRadius: Theme.radius.md,
    color: Theme.colors.text,
    padding: Theme.spacing.sm,
    minHeight: 84,
    textAlignVertical: 'top',
    fontSize: Theme.fontSize.sm,
  },
  error: {
    color: Theme.colors.danger,
    fontSize: Theme.fontSize.sm,
    fontWeight: '600',
  },
  button: {
    borderRadius: Theme.radius.md,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: Theme.spacing.xs,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: Theme.colors.text,
    fontSize: Theme.fontSize.md,
    fontWeight: '700',
  },
  footer: {
    fontSize: Theme.fontSize.xs,
    color: Theme.colors.textMuted,
    textAlign: 'center',
    marginTop: Theme.spacing.xs,
  },
  helpLink: {
    alignSelf: 'center',
    paddingVertical: 6,
  },
  helpText: {
    fontSize: Theme.fontSize.sm,
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
});
