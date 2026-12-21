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
import {
  DEFAULT_REMINDERS,
  loadReminders,
  REMINDER_META,
  type ReminderSettings,
  saveReminders,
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
      ]).then(([savedProfile, savedReminders]) => {
        if (!active) return;
        setProfile(savedProfile);
        if (savedProfile?.gender) setGenderTheme(savedProfile.gender);
        setReminders(savedReminders);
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

  const toggleReminder = async (key: keyof ReminderSettings) => {
    const next: ReminderSettings = { ...reminders, [key]: !reminders[key] };
    setReminders(next);
    await saveReminders(next);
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

      {/* Reminders Settings */}
      <Reveal index={1}>
        <GlassCard style={styles.card}>
          <Text style={styles.sectionTitle}>Reminders</Text>
          <Text style={styles.sectionNote}>
            {Platform.OS === 'web'
              ? 'Reminder preferences are saved locally. Push alerts activate in the Android/iOS app.'
              : 'Toggle daily local alerts for meals, workouts, water, and weigh-ins.'}
          </Text>

          {REMINDER_META.map((item) => (
            <View key={item.key} style={styles.reminderRow}>
              <View style={styles.reminderText}>
                <Text style={styles.reminderTitle}>{item.title}</Text>
                <Text style={styles.reminderSub}>{item.subtitle}</Text>
              </View>
              <Switch
                value={reminders[item.key]}
                onValueChange={() => void toggleReminder(item.key)}
                trackColor={{ false: Theme.colors.border, true: accent }}
                thumbColor={Theme.colors.text}
              />
            </View>
          ))}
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
  reminderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderTopWidth: 1,
    borderTopColor: Theme.colors.border,
    gap: Theme.spacing.sm,
  },
  reminderText: {
    flex: 1,
    gap: 2,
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
