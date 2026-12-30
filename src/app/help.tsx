import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { GlassCard } from '@/components/GlassCard';
import { getOrCreateDeviceId } from '@/lib/license';
import { useAccent } from '@/theme/AccentContext';
import { Theme } from '@/theme/theme';

const HELP_ENDPOINT = 'https://formsubmit.co/ajax/vipulpatil2500@gmail.com';

export default function HelpScreen() {
  const { accent, accentSoft } = useAccent();
  const [deviceId, setDeviceId] = useState('Loading...');
  const [name, setName] = useState('');
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState<'idle' | 'sending' | 'done' | 'error'>('idle');

  useEffect(() => {
    let active = true;
    getOrCreateDeviceId().then((id) => {
      if (active) setDeviceId(id);
    });
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async () => {
    const trimmedMsg = message.trim();
    if (!trimmedMsg || status === 'sending') return;
    setStatus('sending');

    try {
      const res = await fetch(HELP_ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          _subject: `JIDD License Help Request — ${deviceId}`,
          _captcha: 'false',
          deviceId,
          name: name.trim() || 'JIDD User',
          message: trimmedMsg,
        }),
      });
      if (!res.ok) throw new Error('Failed');
      setStatus('done');
      setMessage('');
    } catch {
      setStatus('error');
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <GlassCard style={styles.card}>
          <View style={[styles.iconCircle, { backgroundColor: accentSoft }]}>
            <Ionicons name="help-circle-outline" size={32} color={accent} />
          </View>
          <Text style={styles.title}>Need Help Logging In?</Text>
          <Text style={styles.sub}>
            Send your message below along with your Device ID. Admin will respond with your activation or renewal code.
          </Text>

          <View style={styles.deviceBox}>
            <Text style={styles.label}>YOUR DEVICE ID (AUTO-ATTACHED)</Text>
            <Text selectable style={[styles.deviceId, { color: accent }]}>
              {deviceId}
            </Text>
          </View>

          {status === 'done' ? (
            <View style={styles.doneBox}>
              <Ionicons name="checkmark-circle" size={36} color={Theme.colors.success} />
              <Text style={styles.doneTitle}>Message Sent!</Text>
              <Text style={styles.sub}>
                Thank you. Admin has received your Device ID and message and will reach out shortly.
              </Text>
              <Pressable
                style={[styles.btn, { backgroundColor: accent }]}
                onPress={() => router.back()}>
                <Text style={styles.btnText}>Back to Activation</Text>
              </Pressable>
            </View>
          ) : (
            <>
              <Text style={styles.label}>Your Name (optional)</Text>
              <TextInput
                style={styles.input}
                value={name}
                onChangeText={setName}
                placeholder="Enter your name"
                placeholderTextColor={Theme.colors.textMuted}
              />

              <Text style={styles.label}>Message</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                value={message}
                onChangeText={(t) => {
                  setMessage(t);
                  if (status === 'error') setStatus('idle');
                }}
                placeholder="Example: Hi, my license expired / I need an activation code..."
                placeholderTextColor={Theme.colors.textMuted}
                multiline
                numberOfLines={4}
                textAlignVertical="top"
              />

              {status === 'error' ? (
                <Text style={styles.err}>
                  Could not send right now. Please check your internet connection and try again.
                </Text>
              ) : null}

              <Pressable
                disabled={status === 'sending' || !message.trim()}
                style={[
                  styles.btn,
                  { backgroundColor: accent },
                  (status === 'sending' || !message.trim()) && styles.disabled,
                ]}
                onPress={() => void handleSubmit()}>
                {status === 'sending' ? (
                  <ActivityIndicator size="small" color={Theme.colors.text} />
                ) : (
                  <Text style={styles.btnText}>Submit Request</Text>
                )}
              </Pressable>
            </>
          )}
        </GlassCard>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: Theme.colors.background },
  container: {
    padding: Theme.spacing.md,
    gap: Theme.spacing.md,
    paddingBottom: Theme.spacing.xl,
  },
  card: { gap: Theme.spacing.sm },
  iconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
  title: {
    fontSize: Theme.fontSize.lg,
    fontWeight: '900',
    color: Theme.colors.text,
    textAlign: 'center',
  },
  sub: {
    fontSize: Theme.fontSize.xs,
    color: Theme.colors.textSecondary,
    lineHeight: 18,
    textAlign: 'center',
  },
  deviceBox: {
    backgroundColor: Theme.colors.surfaceElevated,
    borderRadius: Theme.radius.md,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    padding: Theme.spacing.sm,
    alignItems: 'center',
    gap: 2,
  },
  deviceId: {
    fontSize: Theme.fontSize.sm,
    fontWeight: '900',
    letterSpacing: 1,
  },
  label: {
    fontSize: 11,
    fontWeight: '700',
    color: Theme.colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginTop: 2,
  },
  input: {
    backgroundColor: Theme.colors.surfaceElevated,
    borderColor: Theme.colors.border,
    borderWidth: 1,
    borderRadius: Theme.radius.md,
    color: Theme.colors.text,
    paddingHorizontal: Theme.spacing.sm,
    paddingVertical: 11,
    fontSize: Theme.fontSize.sm,
  },
  textArea: { minHeight: 100 },
  btn: {
    borderRadius: Theme.radius.md,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
    width: '100%',
  },
  btnText: { color: Theme.colors.text, fontSize: Theme.fontSize.sm, fontWeight: '900' },
  disabled: { opacity: 0.55 },
  err: { color: Theme.colors.danger, fontSize: Theme.fontSize.xs, fontWeight: '700', textAlign: 'center' },
  doneBox: { alignItems: 'center', gap: Theme.spacing.sm, paddingVertical: Theme.spacing.md },
  doneTitle: { fontSize: Theme.fontSize.md, fontWeight: '900', color: Theme.colors.success },
});
