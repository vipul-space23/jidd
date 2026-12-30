import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';

import { GlassCard } from '@/components/GlassCard';
import { PressableScale, Reveal } from '@/components/motion';
import {
  clearNotificationHistory,
  DEFAULT_REMINDERS,
  formatReminderTime,
  getNotificationPermissionStatus,
  loadNotificationHistory,
  loadReminders,
  type NotificationHistoryItem,
  type NotificationPermissionState,
  REMINDER_META,
  type ReminderSettings,
  requestNotificationPermission,
  sendTestNotification,
  syncReminderNotifications,
} from '@/lib/reminders';
import { useAccent } from '@/theme/AccentContext';
import { Theme } from '@/theme/theme';

function formatTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function getTypeMeta(type: NotificationHistoryItem['type']) {
  if (type === 'test') {
    return { label: 'Test', icon: 'flask-outline' as const, color: Theme.colors.warning };
  }
  if (type === 'reminder') {
    return { label: 'Reminder', icon: 'alarm-outline' as const, color: Theme.colors.success };
  }
  return { label: 'Alert', icon: 'notifications-outline' as const, color: Theme.colors.textSecondary };
}

export default function NotificationsScreen() {
  const { accent, accentSoft } = useAccent();
  const [history, setHistory] = useState<NotificationHistoryItem[]>([]);
  const [reminders, setReminders] = useState<ReminderSettings>(DEFAULT_REMINDERS);
  const [permission, setPermission] = useState<NotificationPermissionState>('undetermined');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [sendingTest, setSendingTest] = useState(false);

  const refresh = useCallback(async () => {
    const [savedHistory, savedReminders, perm] = await Promise.all([
      loadNotificationHistory(),
      loadReminders(),
      getNotificationPermissionStatus(),
    ]);
    setHistory(savedHistory);
    setReminders(savedReminders);
    setPermission(perm);
  }, []);

  useFocusEffect(
    useCallback(() => {
      void refresh();
    }, [refresh])
  );

  const handleEnablePermission = async () => {
    const granted = await requestNotificationPermission();
    setPermission(granted ? 'granted' : 'denied');
    if (granted) {
      const res = await syncReminderNotifications(reminders);
      setStatusMsg(`Notifications enabled! ${res.scheduled} reminder(s) scheduled.`);
    } else {
      setStatusMsg('Permission denied. Enable notifications in your phone Settings.');
    }
  };

  const handleSendTest = async () => {
    if (sendingTest) return;
    setSendingTest(true);
    setStatusMsg(null);
    const result = await sendTestNotification();
    await refresh();
    setSendingTest(false);

    if (result.ok && result.reason === 'web_logged') {
      setStatusMsg('Pop sound played & logged in history. Allow browser notifications for popups.');
    } else if (result.ok) {
      setStatusMsg('Test notification sent with pop sound! Check your notification shade.');
    } else if (result.reason === 'permission_denied') {
      setStatusMsg('Allow notification permission first to receive device alerts.');
    } else {
      setStatusMsg('Could not send test notification right now.');
    }
  };

  const handleClear = () => {
    const doClear = async () => {
      await clearNotificationHistory();
      setHistory([]);
      setStatusMsg('Notification history cleared.');
    };

    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.confirm('Clear notification history?')) {
        void doClear();
      }
      return;
    }

    Alert.alert('Clear History', 'Remove all saved notification history on this device?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Clear', style: 'destructive', onPress: () => void doClear() },
    ]);
  };

  const activeReminders = REMINDER_META.filter((meta) => reminders[meta.key].enabled);

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.container}>
      {/* Status & Actions */}
      <Reveal>
        <GlassCard style={styles.card}>
          <View style={styles.statusRow}>
            <View style={[styles.statusIconWrap, { backgroundColor: accentSoft }]}>
              <Ionicons
                name={permission === 'granted' ? 'notifications' : 'notifications-off-outline'}
                size={22}
                color={accent}
              />
            </View>
            <View style={styles.statusTextWrap}>
              <Text style={styles.cardTitle}>
                {Platform.OS === 'web'
                  ? 'Web Mode'
                  : permission === 'granted'
                    ? 'Alerts Active'
                    : permission === 'denied'
                      ? 'Notifications Blocked'
                      : 'Notifications Not Enabled'}
              </Text>
              <Text style={styles.cardSub}>
                {Platform.OS === 'web'
                  ? 'Custom times are saved here. Device alerts fire on Android/iOS builds.'
                  : permission === 'granted'
                    ? `${activeReminders.length} custom reminder(s) scheduled on this device.`
                    : 'Enable alerts so your daily meal, water, and workout reminders arrive on time.'}
              </Text>
            </View>
          </View>

          <View style={styles.actionRow}>
            {Platform.OS !== 'web' && permission !== 'granted' ? (
              <PressableScale
                style={[styles.primaryBtn, { backgroundColor: accent }]}
                onPress={() => void handleEnablePermission()}>
                <Ionicons name="checkmark-circle-outline" size={18} color={Theme.colors.text} />
                <Text style={styles.primaryBtnText}>Enable Alerts</Text>
              </PressableScale>
            ) : null}

            <PressableScale
              style={[
                styles.secondaryBtn,
                { borderColor: accent },
                (Platform.OS === 'web' || permission === 'granted') && styles.flexFull,
              ]}
              onPress={() => void handleSendTest()}>
              <Ionicons name="paper-plane-outline" size={16} color={accent} />
              <Text style={[styles.secondaryBtnText, { color: accent }]}>
                {sendingTest ? 'Sending...' : 'Send Test Notification'}
              </Text>
            </PressableScale>
          </View>

          {statusMsg ? <Text style={styles.statusMsg}>{statusMsg}</Text> : null}
        </GlassCard>
      </Reveal>

      {/* Active Scheduled Alerts */}
      <Reveal index={1}>
        <GlassCard style={styles.card}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Scheduled Reminders</Text>
            <PressableScale onPress={() => router.back()}>
              <Text style={[styles.linkText, { color: accent }]}>Edit in Profile</Text>
            </PressableScale>
          </View>

          {activeReminders.length === 0 ? (
            <Text style={styles.emptySub}>
              All reminders are currently turned off. Turn them on in Profile to schedule alerts.
            </Text>
          ) : (
            activeReminders.map((meta) => {
              const cfg = reminders[meta.key];
              return (
                <View key={meta.key} style={styles.schedRow}>
                  <Ionicons name={meta.icon} size={18} color={accent} />
                  <View style={styles.schedInfo}>
                    <Text style={styles.schedTitle}>{meta.title}</Text>
                    <Text style={styles.schedSub}>{meta.message}</Text>
                  </View>
                  <View style={[styles.timeBadge, { backgroundColor: accentSoft }]}>
                    <Text style={[styles.timeBadgeText, { color: accent }]}>
                      {formatReminderTime(cfg.hour, cfg.minute, meta.weekly ? cfg.weekday : undefined)}
                    </Text>
                  </View>
                </View>
              );
            })
          )}
        </GlassCard>
      </Reveal>

      {/* Notification History */}
      <Reveal index={2}>
        <GlassCard style={styles.card}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Notification History</Text>
            {history.length > 0 ? (
              <PressableScale onPress={handleClear}>
                <Text style={styles.clearText}>Clear</Text>
              </PressableScale>
            ) : null}
          </View>

          {history.length === 0 ? (
            <View style={styles.emptyBox}>
              <Ionicons name="time-outline" size={32} color={Theme.colors.textMuted} />
              <Text style={styles.emptyTitle}>No notifications yet</Text>
              <Text style={styles.emptySub}>
                Triggered reminders and test alerts will be logged here so you can review them anytime.
              </Text>
            </View>
          ) : (
            history.map((item) => {
              const typeMeta = getTypeMeta(item.type);
              return (
                <View key={item.id} style={styles.historyRow}>
                  <View style={styles.historyIcon}>
                    <Ionicons name={typeMeta.icon} size={18} color={typeMeta.color} />
                  </View>
                  <View style={styles.historyContent}>
                    <View style={styles.historyTop}>
                      <Text style={styles.historyTitle} numberOfLines={1}>
                        {item.title}
                      </Text>
                      <Text style={[styles.typeTag, { color: typeMeta.color }]}>
                        {typeMeta.label}
                      </Text>
                    </View>
                    {item.body ? <Text style={styles.historyBody}>{item.body}</Text> : null}
                    <Text style={styles.historyTime}>{formatTimestamp(item.timestamp)}</Text>
                  </View>
                </View>
              );
            })
          )}
        </GlassCard>
      </Reveal>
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
  card: {
    gap: Theme.spacing.sm,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Theme.spacing.sm,
  },
  statusIconWrap: {
    width: 44,
    height: 44,
    borderRadius: Theme.radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusTextWrap: {
    flex: 1,
    gap: 2,
  },
  cardTitle: {
    fontSize: Theme.fontSize.md,
    fontWeight: '800',
    color: Theme.colors.text,
  },
  cardSub: {
    fontSize: Theme.fontSize.xs,
    color: Theme.colors.textSecondary,
    lineHeight: 16,
  },
  actionRow: {
    flexDirection: 'row',
    gap: Theme.spacing.sm,
    marginTop: 4,
  },
  primaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: Theme.radius.md,
    paddingVertical: 11,
    paddingHorizontal: 12,
  },
  primaryBtnText: {
    color: Theme.colors.text,
    fontSize: Theme.fontSize.xs,
    fontWeight: '800',
  },
  secondaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: Theme.radius.md,
    paddingVertical: 11,
    paddingHorizontal: 12,
    backgroundColor: Theme.colors.surfaceElevated,
  },
  flexFull: {
    flex: 1,
  },
  secondaryBtnText: {
    fontSize: Theme.fontSize.xs,
    fontWeight: '800',
  },
  statusMsg: {
    fontSize: Theme.fontSize.xs,
    color: Theme.colors.textSecondary,
    marginTop: 2,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    fontSize: Theme.fontSize.md,
    fontWeight: '800',
    color: Theme.colors.text,
  },
  linkText: {
    fontSize: Theme.fontSize.xs,
    fontWeight: '700',
  },
  clearText: {
    fontSize: Theme.fontSize.xs,
    fontWeight: '700',
    color: Theme.colors.danger,
  },
  schedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Theme.spacing.sm,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: Theme.colors.border,
  },
  schedInfo: {
    flex: 1,
    gap: 1,
  },
  schedTitle: {
    fontSize: Theme.fontSize.sm,
    fontWeight: '700',
    color: Theme.colors.text,
  },
  schedSub: {
    fontSize: 11,
    color: Theme.colors.textSecondary,
  },
  timeBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Theme.radius.full,
  },
  timeBadgeText: {
    fontSize: 11,
    fontWeight: '800',
  },
  emptyBox: {
    alignItems: 'center',
    paddingVertical: Theme.spacing.lg,
    gap: 6,
  },
  emptyTitle: {
    fontSize: Theme.fontSize.sm,
    fontWeight: '700',
    color: Theme.colors.text,
  },
  emptySub: {
    fontSize: Theme.fontSize.xs,
    color: Theme.colors.textMuted,
    textAlign: 'center',
    lineHeight: 17,
  },
  historyRow: {
    flexDirection: 'row',
    gap: Theme.spacing.sm,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: Theme.colors.border,
  },
  historyIcon: {
    width: 34,
    height: 34,
    borderRadius: Theme.radius.full,
    backgroundColor: Theme.colors.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  historyContent: {
    flex: 1,
    gap: 2,
  },
  historyTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  historyTitle: {
    flex: 1,
    fontSize: Theme.fontSize.sm,
    fontWeight: '700',
    color: Theme.colors.text,
  },
  typeTag: {
    fontSize: 10,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  historyBody: {
    fontSize: Theme.fontSize.xs,
    color: Theme.colors.textSecondary,
    lineHeight: 16,
  },
  historyTime: {
    fontSize: 11,
    color: Theme.colors.textMuted,
    marginTop: 2,
  },
});
