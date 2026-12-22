import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { GlassCard } from '@/components/GlassCard';
import { useAccent } from '@/theme/AccentContext';
import { Theme } from '@/theme/theme';

const FEEDBACK_ENDPOINT = 'https://formsubmit.co/ajax/vipulpatil2500@gmail.com';
const USE_NATIVE_DRIVER = Platform.OS !== 'web';

interface SuggestionBoxProps {
  userName?: string;
}

export function SuggestionBox({ userName = 'JIDD User' }: SuggestionBoxProps) {
  const { accent } = useAccent();
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState<'idle' | 'sending' | 'done' | 'error'>('idle');
  const [pop] = useState(() => new Animated.Value(0));

  const playDoneAnim = () => {
    pop.setValue(0);
    Animated.spring(pop, {
      toValue: 1,
      friction: 6,
      tension: 120,
      useNativeDriver: USE_NATIVE_DRIVER,
    }).start();
  };

  const handleSubmit = async () => {
    const text = message.trim();
    if (!text || status === 'sending') return;
    setStatus('sending');

    try {
      const res = await fetch(FEEDBACK_ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          _subject: `JIDD App Suggestion from ${userName}`,
          _captcha: 'false',
          name: userName,
          message: text,
        }),
      });

      if (!res.ok) throw new Error('Request failed');

      setMessage('');
      setStatus('done');
      playDoneAnim();
      setTimeout(() => setStatus('idle'), 3500);
    } catch {
      setStatus('error');
      setTimeout(() => setStatus('idle'), 2800);
    }
  };

  return (
    <GlassCard style={styles.card}>
      <Text style={styles.title}>Send a Suggestion</Text>
      <Text style={styles.sub}>Want a change or new feature? Write it below.</Text>

      {status === 'done' ? (
        <Animated.View
          style={[
            styles.doneBox,
            { opacity: pop, transform: [{ scale: pop.interpolate({ inputRange: [0, 1], outputRange: [0.88, 1] }) }] },
          ]}>
          <Ionicons name="checkmark-circle" size={32} color={Theme.colors.success} />
          <Text style={styles.doneText}>Successfully submitted!</Text>
          <Text style={styles.doneSub}>Thank you aapka 🙏</Text>
        </Animated.View>
      ) : (
        <View style={styles.form}>
          <TextInput
            style={styles.input}
            value={message}
            onChangeText={setMessage}
            placeholder="Bhai kuch change kar lo..."
            placeholderTextColor={Theme.colors.textMuted}
            multiline
            maxLength={500}
            editable={status !== 'sending'}
          />

          {status === 'error' ? (
            <Text style={styles.errText}>Could not send right now. Please try again.</Text>
          ) : null}

          <Pressable
            disabled={status === 'sending' || !message.trim()}
            style={({ pressed }) => [
              styles.btn,
              { backgroundColor: accent },
              (!message.trim() || status === 'sending') && styles.btnDisabled,
              pressed && { opacity: 0.85 },
            ]}
            onPress={() => void handleSubmit()}>
            {status === 'sending' ? (
              <ActivityIndicator size="small" color={Theme.colors.text} />
            ) : (
              <>
                <Ionicons name="send" size={14} color={Theme.colors.text} />
                <Text style={styles.btnText}>Submit</Text>
              </>
            )}
          </Pressable>
        </View>
      )}
    </GlassCard>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: Theme.spacing.xs,
  },
  title: {
    fontSize: Theme.fontSize.md,
    fontWeight: '800',
    color: Theme.colors.text,
  },
  sub: {
    fontSize: Theme.fontSize.xs,
    color: Theme.colors.textSecondary,
  },
  form: {
    gap: Theme.spacing.sm,
    marginTop: 4,
  },
  input: {
    backgroundColor: Theme.colors.surfaceElevated,
    borderColor: Theme.colors.border,
    borderWidth: 1,
    borderRadius: Theme.radius.md,
    color: Theme.colors.text,
    paddingHorizontal: Theme.spacing.sm,
    paddingVertical: 10,
    minHeight: 74,
    textAlignVertical: 'top',
    fontSize: Theme.fontSize.sm,
  },
  btn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: Theme.radius.md,
    paddingVertical: 12,
    minHeight: 44,
  },
  btnDisabled: {
    opacity: 0.55,
  },
  btnText: {
    color: Theme.colors.text,
    fontSize: Theme.fontSize.sm,
    fontWeight: '800',
  },
  doneBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Theme.spacing.md,
    gap: 4,
  },
  doneText: {
    fontSize: Theme.fontSize.sm,
    fontWeight: '800',
    color: Theme.colors.success,
  },
  doneSub: {
    fontSize: Theme.fontSize.xs,
    color: Theme.colors.textSecondary,
    fontWeight: '600',
  },
  errText: {
    fontSize: Theme.fontSize.xs,
    color: Theme.colors.danger,
    fontWeight: '600',
  },
});
