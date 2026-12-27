import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  Alert,
  Platform,
  ScrollView,
  Share,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';

import { UserAvatar } from '@/components/AvatarPicker';
import { BodyFatCard, StepGoalCard } from '@/components/BodyStatCards';
import { GlassCard } from '@/components/GlassCard';
import { PressableScale, Reveal } from '@/components/motion';
import { ReminderTimeModal } from '@/components/ReminderTimeModal';
import {
  DEFAULT_REMINDERS,
  formatReminderTime,
  getNotificationPermissionStatus,
  loadReminders,
  type NotificationPermissionState,
  REMINDER_META,
  type ReminderKey,
  type ReminderSettings,
  requestNotificationPermission,
  saveReminders,
  syncReminderNotifications,
} from '@/lib/reminders';
import { clearAll, exportAll, getItem, importAll, setItem, STORAGE_KEYS } from '@/lib/storage';
import { getTodayIso } from '@/logic/plan90';
import { useAccent } from '@/theme/AccentContext';
import { Theme } from '@/theme/theme';
import type {
  ActivityLevel,
  BodyFatPercent,
  ExperienceLevel,
  Gender,
  Goal,
  UserProfile,
} from '@/types/profile';

function ChipPicker<T extends string>({
  options,
  value,
  accent,
  accentSoft,
  onChange,
}: {
  options: { value: T; label: string }[];
  value: T;
  accent: string;
  accentSoft: string;
  onChange: (next: T) => void;
}) {
  return (
    <View style={styles.chipRow}>
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <PressableScale
            key={opt.value}
            onPress={() => onChange(opt.value)}
            style={[
              styles.chip,
              active && { backgroundColor: accentSoft, borderColor: accent },
            ]}>
            <Text style={[styles.chipText, active && { color: accent, fontWeight: '700' }]}>
              {opt.label}
            </Text>
          </PressableScale>
        );
      })}
    </View>
  );
}

export default function ProfileSettingsScreen() {
  const { accent, accentSoft, setGenderTheme } = useAccent();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [reminders, setReminders] = useState<ReminderSettings>(DEFAULT_REMINDERS);
  const [notifPerm, setNotifPerm] = useState<NotificationPermissionState>('undetermined');
  const [reminderMsg, setReminderMsg] = useState<string | null>(null);
  const [editingReminderKey, setEditingReminderKey] = useState<ReminderKey | null>(null);

  // Inline edit state
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState('');
  const [gender, setGender] = useState<Gender>('male');
  const [age, setAge] = useState('');
  const [heightCm, setHeightCm] = useState('');
  const [weightKg, setWeightKg] = useState('');
  const [goal, setGoal] = useState<Goal>('fat_loss');
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>('moderate');
  const [experienceLevel, setExperienceLevel] = useState<ExperienceLevel>('beginner');
  const [bodyFatPercent, setBodyFatPercent] = useState<BodyFatPercent>(20);

  // Backup / Restore state
  const [showImport, setShowImport] = useState(false);
  const [importJson, setImportJson] = useState('');
  const [backupMsg, setBackupMsg] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      Promise.all([
        getItem<UserProfile>(STORAGE_KEYS.PROFILE),
        loadReminders(),
        getNotificationPermissionStatus(),
      ]).then(([savedProfile, savedReminders, perm]) => {
        if (!active) return;
        setProfile(savedProfile);
        if (savedProfile?.gender) setGenderTheme(savedProfile.gender);
        setReminders(savedReminders);
        setNotifPerm(perm);
      });
      return () => {
        active = false;
      };
    }, [setGenderTheme])
  );

  const startEdit = () => {
    if (!profile) {
      router.push('/onboarding');
      return;
    }
    setName(profile.name);
    setGender(profile.gender);
    setAge(String(profile.age));
    setHeightCm(String(profile.heightCm));
    setWeightKg(String(profile.weightKg));
    setGoal(profile.goal);
    setActivityLevel(profile.activityLevel);
    setExperienceLevel(profile.experienceLevel);
    setBodyFatPercent(profile.bodyFatPercent);
    setEditing(true);
  };

  const saveEdit = async () => {
    if (!profile || !name.trim()) return;
    const next: UserProfile = {
      ...profile,
      name: name.trim(),
      gender,
      age: Math.max(13, Math.min(90, Math.round(Number(age) || profile.age))),
      heightCm: Math.max(100, Math.min(240, Math.round(Number(heightCm) || profile.heightCm))),
      weightKg: Math.max(30, Math.min(250, Number((Number(weightKg) || profile.weightKg).toFixed(1)))),
      goal,
      activityLevel,
      experienceLevel,
      bodyFatPercent,
      updatedAt: new Date().toISOString(),
    };
    await setItem(STORAGE_KEYS.PROFILE, next);
    setProfile(next);
    setGenderTheme(next.gender);
    setEditing(false);
  };

  const toggleReminder = async (key: ReminderKey) => {
    const current = reminders[key];
    const nextEnabled = !current.enabled;
    const next: ReminderSettings = {
      ...reminders,
      [key]: { ...current, enabled: nextEnabled },
    };
    setReminders(next);
    await saveReminders(next);

    if (Platform.OS !== 'web') {
      const result = await syncReminderNotifications(next, { requestPermission: nextEnabled });
      setNotifPerm(result.granted ? 'granted' : await getNotificationPermissionStatus());
      if (nextEnabled && !result.granted) {
        setReminderMsg('Permission denied — enable notifications in phone Settings to receive alerts.');
      } else {
        setReminderMsg(
          nextEnabled
            ? `Saved & scheduled (${formatReminderTime(current.hour, current.minute, current.weekday)}).`
            : 'Reminder turned off.'
        );
      }
    } else {
      setReminderMsg(nextEnabled ? 'Saved! Alerts fire in the Android/iOS app.' : 'Reminder turned off.');
    }
  };

  const saveReminderTime = async (nextTime: { hour: number; minute: number; weekday?: number }) => {
    if (!editingReminderKey) return;
    const key = editingReminderKey;
    const current = reminders[key];
    const nextSchedule = {
      ...current,
      hour: nextTime.hour,
      minute: nextTime.minute,
      ...(typeof nextTime.weekday === 'number' ? { weekday: nextTime.weekday } : {}),
    };
    const next: ReminderSettings = {
      ...reminders,
      [key]: nextSchedule,
    };
    setReminders(next);
    setEditingReminderKey(null);
    await saveReminders(next);

    const formatted = formatReminderTime(nextSchedule.hour, nextSchedule.minute, nextSchedule.weekday);
    if (Platform.OS !== 'web' && nextSchedule.enabled) {
      const result = await syncReminderNotifications(next, { requestPermission: true });
      setNotifPerm(result.granted ? 'granted' : await getNotificationPermissionStatus());
      setReminderMsg(
        result.granted
          ? `Time updated to ${formatted}.`
          : `Time saved (${formatted}), but notification permission is off.`
      );
    } else {
      setReminderMsg(`Time updated to ${formatted}.`);
    }
  };

  const handleEnableNotifications = async () => {
    const granted = await requestNotificationPermission();
    setNotifPerm(granted ? 'granted' : 'denied');
    if (granted) {
      const res = await syncReminderNotifications(reminders);
      setReminderMsg(`Notifications enabled! ${res.scheduled} reminder(s) scheduled.`);
    } else {
      setReminderMsg('Permission denied. Allow notifications in your device Settings.');
    }
  };

  const handleExport = async () => {
    const data = await exportAll();
    const json = JSON.stringify(data, null, 2);
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `jidd-backup-${getTodayIso()}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setBackupMsg('Backup downloaded!');
      return;
    }
    try {
      await Share.share({ message: json, title: 'JIDD Backup JSON' });
      setBackupMsg('Backup ready to save/share!');
    } catch {
      setBackupMsg('Export cancelled.');
    }
  };

  const handleImport = async () => {
    try {
      const parsed = JSON.parse(importJson) as Record<string, unknown>;
      if (!parsed || typeof parsed !== 'object') throw new Error('Invalid');
      await importAll(parsed);
      const refreshed = await getItem<UserProfile>(STORAGE_KEYS.PROFILE);
      if (refreshed) {
        setProfile(refreshed);
        setGenderTheme(refreshed.gender);
      }
      setImportJson('');
      setShowImport(false);
      setBackupMsg('Backup restored successfully!');
    } catch {
      setBackupMsg('Invalid JSON backup.');
    }
  };

  const handleReset = () => {
    const doReset = async () => {
      await clearAll();
      setProfile(null);
      router.replace('/onboarding');
    };

    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.confirm('Reset all JIDD data?')) {
        void doReset();
      }
      return;
    }

    Alert.alert('Reset Data', 'This will delete your profile, logs, and plan on this device.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Reset', style: 'destructive', onPress: () => void doReset() },
    ]);
  };

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      {/* Profile Info / Inline Edit Card */}
      <Reveal>
      <GlassCard style={styles.card}>
        <View style={styles.profileHead}>
          <UserAvatar id={profile?.avatarId} size={56} borderColor={accent} />
          <View style={styles.profileMain}>
            <Text style={styles.name}>{profile?.name ?? 'Athlete'}</Text>
            <Text style={styles.meta}>
              {profile ? `${profile.gender} • ${profile.age} yrs` : 'No profile yet'}
            </Text>
          </View>
          {!editing ? (
            <PressableScale style={[styles.editBtn, { borderColor: accent }]} onPress={startEdit}>
              <Text style={[styles.editBtnText, { color: accent }]}>Edit</Text>
            </PressableScale>
          ) : (
            <PressableScale style={styles.cancelBtn} onPress={() => setEditing(false)}>
              <Text style={styles.cancelText}>Cancel</Text>
            </PressableScale>
          )}
        </View>

        {editing ? (
          <Reveal distance={10} style={styles.editForm}>
            <Text style={styles.fieldLabel}>Name</Text>
            <TextInput style={styles.input} value={name} onChangeText={setName} />

            <Text style={styles.fieldLabel}>Gender</Text>
            <ChipPicker
              options={[
                { value: 'male', label: 'Male' },
                { value: 'female', label: 'Female' },
              ]}
              value={gender}
              accent={accent}
              accentSoft={accentSoft}
              onChange={(next) => {
                setGender(next);
                setGenderTheme(next);
              }}
            />

            <View style={styles.numRow}>
              <View style={styles.numCol}>
                <Text style={styles.fieldLabel}>Age</Text>
                <TextInput style={styles.input} value={age} onChangeText={setAge} keyboardType="numeric" />
              </View>
              <View style={styles.numCol}>
                <Text style={styles.fieldLabel}>Height (cm)</Text>
                <TextInput style={styles.input} value={heightCm} onChangeText={setHeightCm} keyboardType="numeric" />
              </View>
              <View style={styles.numCol}>
                <Text style={styles.fieldLabel}>Weight (kg)</Text>
                <TextInput style={styles.input} value={weightKg} onChangeText={setWeightKg} keyboardType="decimal-pad" />
              </View>
            </View>

            <Text style={styles.fieldLabel}>Goal</Text>
            <ChipPicker
              options={[
                { value: 'fat_loss', label: 'Fat Loss' },
                { value: 'maintain', label: 'Maintain' },
                { value: 'muscle_gain', label: 'Muscle Gain' },
              ]}
              value={goal}
              accent={accent}
              accentSoft={accentSoft}
              onChange={setGoal}
            />

            <Text style={styles.fieldLabel}>Activity</Text>
            <ChipPicker
              options={[
                { value: 'sedentary', label: 'Sedentary' },
                { value: 'light', label: 'Light' },
                { value: 'moderate', label: 'Moderate' },
                { value: 'active', label: 'Active' },
              ]}
              value={activityLevel}
              accent={accent}
              accentSoft={accentSoft}
              onChange={setActivityLevel}
            />

            <Text style={styles.fieldLabel}>Experience</Text>
            <ChipPicker
              options={[
                { value: 'beginner', label: 'Beginner' },
                { value: 'intermediate', label: 'Intermediate' },
                { value: 'advanced', label: 'Advanced' },
              ]}
              value={experienceLevel}
              accent={accent}
              accentSoft={accentSoft}
              onChange={setExperienceLevel}
            />

            <PressableScale style={[styles.saveBtn, { backgroundColor: accent }]} onPress={() => void saveEdit()}>
              <Text style={styles.saveBtnText}>Save Changes</Text>
            </PressableScale>
          </Reveal>
        ) : profile ? (
          <View style={styles.infoGrid}>
            <View style={styles.infoBox}>
              <Text style={styles.infoLabel}>Height</Text>
              <Text style={styles.infoVal}>{profile.heightCm} cm</Text>
            </View>
            <View style={styles.infoBox}>
              <Text style={styles.infoLabel}>Weight</Text>
              <Text style={styles.infoVal}>{profile.weightKg} kg</Text>
            </View>
            <View style={styles.infoBox}>
              <Text style={styles.infoLabel}>Body Fat</Text>
              <Text style={styles.infoVal}>
                {profile.bodyFatPercent !== null ? `~${profile.bodyFatPercent}%` : 'Skipped'}
              </Text>
            </View>
            <View style={styles.infoBox}>
              <Text style={styles.infoLabel}>Goal</Text>
              <Text style={styles.infoVal}>{profile.goal.replace('_', ' ')}</Text>
            </View>
            <View style={styles.infoBox}>
              <Text style={styles.infoLabel}>Activity</Text>
              <Text style={styles.infoVal}>{profile.activityLevel}</Text>
            </View>
            <View style={styles.infoBox}>
              <Text style={styles.infoLabel}>Level</Text>
              <Text style={styles.infoVal}>{profile.experienceLevel}</Text>
            </View>
          </View>
        ) : null}
      </GlassCard>
      </Reveal>

      {profile && !editing ? (
        <>
          <StepGoalCard profile={profile} />
          <BodyFatCard profile={profile} />
        </>
      ) : null}

      {/* Progress Screen Link */}
      <PressableScale
        style={[styles.progressBtn, { borderColor: accent }]}
        onPress={() => router.push('/progress')}>
        <Ionicons name="trending-up" size={20} color={accent} />
        <Text style={[styles.progressBtnText, { color: accent }]}>
          View Weight & Streak Progress
        </Text>
      </PressableScale>

      {/* Notifications & History Link */}
      <PressableScale
        style={[styles.progressBtn, { borderColor: accent }]}
        onPress={() => router.push('/notifications')}>
        <Ionicons name="notifications-outline" size={20} color={accent} />
        <Text style={[styles.progressBtnText, { color: accent }]}>
          Notifications & History
        </Text>
      </PressableScale>

      {/* Reminders Settings */}
      <Reveal index={1}>
        <GlassCard style={styles.card}>
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>Reminders</Text>
            <PressableScale onPress={() => router.push('/notifications')}>
              <Text style={[styles.historyLink, { color: accent }]}>View History</Text>
            </PressableScale>
          </View>
          <Text style={styles.sectionNote}>
            {Platform.OS === 'web'
              ? 'Set custom times and toggle alerts. Device notifications activate in the Android/iOS app.'
              : 'Tap any time pill to customize when your local alert fires, or toggle it on/off.'}
          </Text>

          {Platform.OS !== 'web' && notifPerm !== 'granted' ? (
            <PressableScale
              style={[styles.permBanner, { borderColor: accent, backgroundColor: accentSoft }]}
              onPress={() => void handleEnableNotifications()}>
              <Ionicons name="notifications-off-outline" size={18} color={accent} />
              <Text style={[styles.permBannerText, { color: accent }]}>
                {notifPerm === 'denied'
                  ? 'Alerts are blocked — tap to enable'
                  : 'Tap to enable phone notifications'}
              </Text>
            </PressableScale>
          ) : null}

          {REMINDER_META.map((item) => {
            const cfg = reminders[item.key];
            const timeLabel = formatReminderTime(cfg.hour, cfg.minute, item.weekly ? cfg.weekday : undefined);
            return (
              <View key={item.key} style={styles.reminderRow}>
                <View style={styles.reminderText}>
                  <View style={styles.reminderTitleRow}>
                    <Ionicons
                      name={item.icon}
                      size={15}
                      color={cfg.enabled ? accent : Theme.colors.textMuted}
                    />
                    <Text style={styles.reminderTitle}>{item.title}</Text>
                  </View>
                  <Text style={styles.reminderSub}>{item.message}</Text>
                  <PressableScale
                    style={[
                      styles.timePill,
                      cfg.enabled
                        ? { borderColor: accent, backgroundColor: accentSoft }
                        : styles.timePillMuted,
                    ]}
                    onPress={() => setEditingReminderKey(item.key)}>
                    <Ionicons
                      name="time-outline"
                      size={12}
                      color={cfg.enabled ? accent : Theme.colors.textSecondary}
                    />
                    <Text
                      style={[
                        styles.timePillText,
                        { color: cfg.enabled ? accent : Theme.colors.textSecondary },
                      ]}>
                      {timeLabel}
                    </Text>
                    <Ionicons
                      name="pencil"
                      size={11}
                      color={cfg.enabled ? accent : Theme.colors.textMuted}
                    />
                  </PressableScale>
                </View>
                <Switch
                  value={cfg.enabled}
                  onValueChange={() => void toggleReminder(item.key)}
                  trackColor={{ false: Theme.colors.border, true: accent }}
                  thumbColor={Theme.colors.text}
                />
              </View>
            );
          })}

          {reminderMsg ? <Text style={styles.reminderStatusMsg}>{reminderMsg}</Text> : null}
        </GlassCard>
      </Reveal>

      {/* Backup & Restore */}
      <Reveal index={2}>
        <GlassCard style={styles.card}>
          <Text style={styles.sectionTitle}>Backup & Restore</Text>
          <View style={styles.backupRow}>
            <PressableScale
              style={[styles.saveBtn, styles.flexBtn, { backgroundColor: accent }]}
              onPress={() => void handleExport()}>
              <Text style={styles.saveBtnText}>Export JSON</Text>
            </PressableScale>
            <PressableScale
              style={[styles.editBtn, styles.flexBtn, styles.importToggle, { borderColor: accent }]}
              onPress={() => setShowImport((v) => !v)}>
              <Text style={[styles.editBtnText, { color: accent }]}>Import JSON</Text>
            </PressableScale>
          </View>
          {showImport ? (
            <>
              <TextInput
                style={styles.importInput}
                value={importJson}
                onChangeText={setImportJson}
                placeholder="Paste exported JSON backup here..."
                placeholderTextColor={Theme.colors.textMuted}
                multiline
              />
              <PressableScale
                style={[styles.saveBtn, { backgroundColor: accent }]}
                onPress={() => void handleImport()}>
                <Text style={styles.saveBtnText}>Restore Data</Text>
              </PressableScale>
            </>
          ) : null}
          {backupMsg ? <Text style={styles.sectionNote}>{backupMsg}</Text> : null}
        </GlassCard>
      </Reveal>

      {/* Reset Data */}
      <PressableScale style={styles.resetBtn} onPress={handleReset}>
        <Text style={styles.resetText}>Reset All Local Data</Text>
      </PressableScale>

      {editingReminderKey ? (() => {
        const meta = REMINDER_META.find((m) => m.key === editingReminderKey)!;
        const cfg = reminders[editingReminderKey];
        return (
          <ReminderTimeModal
            key={editingReminderKey}
            visible
            title={meta.title}
            hour={cfg.hour}
            minute={cfg.minute}
            weekday={cfg.weekday ?? meta.defaultWeekday ?? 1}
            showWeekday={Boolean(meta.weekly)}
            onCancel={() => setEditingReminderKey(null)}
            onSave={(next) => void saveReminderTime(next)}
          />
        );
      })() : null}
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
  profileHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Theme.spacing.sm,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: Theme.radius.full,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileMain: {
    flex: 1,
  },
  name: {
    fontSize: Theme.fontSize.lg,
    fontWeight: '800',
    color: Theme.colors.text,
  },
  meta: {
    fontSize: Theme.fontSize.xs,
    color: Theme.colors.textSecondary,
    textTransform: 'capitalize',
  },
  editBtn: {
    borderWidth: 1,
    borderRadius: Theme.radius.full,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  editBtnText: {
    fontSize: Theme.fontSize.xs,
    fontWeight: '700',
  },
  cancelBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  cancelText: {
    fontSize: Theme.fontSize.xs,
    fontWeight: '700',
    color: Theme.colors.textSecondary,
  },
  editForm: {
    gap: Theme.spacing.xs,
    marginTop: Theme.spacing.xs,
  },
  fieldLabel: {
    fontSize: 10,
    color: Theme.colors.textSecondary,
    textTransform: 'uppercase',
    fontWeight: '700',
    marginTop: 4,
  },
  input: {
    backgroundColor: Theme.colors.surfaceElevated,
    borderColor: Theme.colors.border,
    borderWidth: 1,
    borderRadius: Theme.radius.sm,
    color: Theme.colors.text,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: Theme.fontSize.sm,
  },
  numRow: {
    flexDirection: 'row',
    gap: Theme.spacing.xs,
  },
  numCol: {
    flex: 1,
    gap: 2,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  chip: {
    backgroundColor: Theme.colors.surfaceElevated,
    borderColor: Theme.colors.border,
    borderWidth: 1,
    borderRadius: Theme.radius.full,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  chipText: {
    fontSize: Theme.fontSize.xs,
    color: Theme.colors.textSecondary,
    fontWeight: '600',
  },
  saveBtn: {
    borderRadius: Theme.radius.md,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: Theme.spacing.sm,
  },
  saveBtnText: {
    color: Theme.colors.text,
    fontSize: Theme.fontSize.sm,
    fontWeight: '800',
  },
  infoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Theme.spacing.xs,
    marginTop: Theme.spacing.xs,
  },
  infoBox: {
    width: '31.5%',
    flexGrow: 1,
    backgroundColor: Theme.colors.surfaceElevated,
    borderRadius: Theme.radius.md,
    padding: Theme.spacing.sm,
    gap: 2,
  },
  infoLabel: {
    fontSize: 10,
    color: Theme.colors.textMuted,
    textTransform: 'uppercase',
    fontWeight: '700',
  },
  infoVal: {
    fontSize: Theme.fontSize.sm,
    fontWeight: '700',
    color: Theme.colors.text,
    textTransform: 'capitalize',
  },
  sectionTitle: {
    fontSize: Theme.fontSize.md,
    fontWeight: '800',
    color: Theme.colors.text,
  },
  sectionNote: {
    fontSize: Theme.fontSize.xs,
    color: Theme.colors.textMuted,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  historyLink: {
    fontSize: Theme.fontSize.xs,
    fontWeight: '700',
  },
  permBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: Theme.radius.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  permBannerText: {
    flex: 1,
    fontSize: Theme.fontSize.xs,
    fontWeight: '700',
  },
  reminderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: Theme.colors.border,
    gap: Theme.spacing.sm,
  },
  reminderText: {
    flex: 1,
    gap: 4,
  },
  reminderTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  reminderTitle: {
    fontSize: Theme.fontSize.sm,
    fontWeight: '700',
    color: Theme.colors.text,
  },
  reminderSub: {
    fontSize: Theme.fontSize.xs,
    color: Theme.colors.textSecondary,
  },
  timePill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    borderRadius: Theme.radius.full,
    paddingHorizontal: 10,
    paddingVertical: 4,
    marginTop: 2,
  },
  timePillMuted: {
    borderColor: Theme.colors.border,
    backgroundColor: Theme.colors.surfaceElevated,
  },
  timePillText: {
    fontSize: 11,
    fontWeight: '800',
  },
  reminderStatusMsg: {
    fontSize: Theme.fontSize.xs,
    color: Theme.colors.textSecondary,
    marginTop: 4,
  },
  resetBtn: {
    borderWidth: 1,
    borderColor: Theme.colors.danger,
    borderRadius: Theme.radius.md,
    paddingVertical: 12,
    alignItems: 'center',
  },
  resetText: {
    color: Theme.colors.danger,
    fontSize: Theme.fontSize.sm,
    fontWeight: '700',
  },
  progressBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: Theme.radius.lg,
    paddingVertical: 14,
    backgroundColor: Theme.colors.surface,
  },
  progressBtnText: {
    fontSize: Theme.fontSize.sm,
    fontWeight: '800',
  },
  backupRow: {
    flexDirection: 'row',
    gap: Theme.spacing.sm,
  },
  flexBtn: {
    flex: 1,
    marginTop: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  importToggle: {
    borderRadius: Theme.radius.md,
    paddingVertical: 12,
  },
  importInput: {
    backgroundColor: Theme.colors.surfaceElevated,
    borderColor: Theme.colors.border,
    borderWidth: 1,
    borderRadius: Theme.radius.sm,
    color: Theme.colors.text,
    padding: 10,
    minHeight: 88,
    textAlignVertical: 'top',
    fontSize: Theme.fontSize.xs,
  },
});
