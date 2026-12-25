import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { type ComponentRef, useEffect, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AvatarPicker, getRandomAvatarId } from '@/components/AvatarPicker';
import { BodyFatPicker } from '@/components/BodyFatPicker';
import { HeightVisualizer } from '@/components/HeightVisualizer';
import { AnimatedBar, PressableScale, Reveal } from '@/components/motion';
import { WeightVisualizer } from '@/components/WeightVisualizer';
import { en } from '@/i18n/en';
import { getItem, setItem, STORAGE_KEYS } from '@/lib/storage';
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
  WeightEntry,
} from '@/types/profile';

const TOTAL_STEPS = 9;

interface OptionItem<T extends string> {
  value: T;
  label: string;
}

function OptionList<T extends string>({
  options,
  value,
  onChange,
}: {
  options: OptionItem<T>[];
  value: T;
  onChange: (next: T) => void;
}) {
  const { accent, accentSoft } = useAccent();
  return (
    <View style={styles.optionList}>
      {options.map((opt) => {
        const selected = opt.value === value;
        return (
          <PressableScale
            key={opt.value}
            onPress={() => onChange(opt.value)}
            style={[styles.optionCard, selected && { backgroundColor: accentSoft, borderColor: accent }]}>
            <Text style={[styles.optionText, selected && styles.optionTextSelected]}>
              {opt.label}
            </Text>
            {selected ? (
              <Ionicons name="checkmark-circle" size={20} color={accent} />
            ) : null}
          </PressableScale>
        );
      })}
    </View>
  );
}

const GENDER_OPTIONS: OptionItem<Gender>[] = [
  { value: 'male', label: en.onboarding.male },
  { value: 'female', label: en.onboarding.female },
];

const GOAL_OPTIONS: OptionItem<Goal>[] = [
  { value: 'fat_loss', label: en.onboarding.goalFatLoss },
  { value: 'maintain', label: en.onboarding.goalMaintain },
  { value: 'muscle_gain', label: en.onboarding.goalMuscleGain },
];

const ACTIVITY_OPTIONS: OptionItem<ActivityLevel>[] = [
  { value: 'sedentary', label: en.onboarding.activitySedentary },
  { value: 'light', label: en.onboarding.activityLight },
  { value: 'moderate', label: en.onboarding.activityModerate },
  { value: 'active', label: en.onboarding.activityActive },
];

const EXPERIENCE_OPTIONS: OptionItem<ExperienceLevel>[] = [
  { value: 'beginner', label: en.onboarding.expBeginner },
  { value: 'intermediate', label: en.onboarding.expIntermediate },
  { value: 'advanced', label: en.onboarding.expAdvanced },
];

export default function OnboardingScreen() {
  const { accent, setGenderTheme } = useAccent();
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const [step, setStep] = useState(1);
  const [goingBack, setGoingBack] = useState(false);

  const [name, setName] = useState('');
  const [avatarId, setAvatarId] = useState(() => getRandomAvatarId());
  const [gender, setGender] = useState<Gender>('male');
  const [age, setAge] = useState('25');
  const [heightCm, setHeightCm] = useState(172);
  const [weightKg, setWeightKg] = useState('72');
  const [goal, setGoal] = useState<Goal>('fat_loss');
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>('moderate');
  const [experienceLevel, setExperienceLevel] = useState<ExperienceLevel>('beginner');
  const [bodyFatPercent, setBodyFatPercent] = useState<BodyFatPercent>(null);
  const [bodyFatChosen, setBodyFatChosen] = useState(false);
  const [acceptedDisclaimer, setAcceptedDisclaimer] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Pre-fill form when editing an existing profile.
  useEffect(() => {
    let active = true;
    getItem<UserProfile>(STORAGE_KEYS.PROFILE).then((saved) => {
      if (!active || !saved) return;
      setName(saved.name);
      if (saved.avatarId) setAvatarId(saved.avatarId);
      setGender(saved.gender);
      setGenderTheme(saved.gender);
      setAge(String(saved.age));
      setHeightCm(saved.heightCm);
      setWeightKg(String(saved.weightKg));
      setGoal(saved.goal);
      setActivityLevel(saved.activityLevel);
      setExperienceLevel(saved.experienceLevel);
      setBodyFatPercent(saved.bodyFatPercent);
      setBodyFatChosen(true);
      setAcceptedDisclaimer(saved.acceptedDisclaimer);
    });
    return () => {
      active = false;
    };
  }, [setGenderTheme]);

  const handleNext = () => {
    setError(null);
    if (step === 1 && !name.trim()) {
      setError(en.onboarding.errorName);
      return;
    }
    if (step === 3) {
      const ageNum = Number(age);
      if (!Number.isFinite(ageNum) || ageNum < 13 || ageNum > 90) {
        setError(en.onboarding.errorAge);
        return;
      }
    }
    if (step === 4) {
      if (!Number.isFinite(heightCm) || heightCm < 100 || heightCm > 240) {
        setError(en.onboarding.errorHeight);
        return;
      }
    }
    if (step === 5) {
      const weightNum = Number(weightKg);
      if (!Number.isFinite(weightNum) || weightNum < 30 || weightNum > 250) {
        setError(en.onboarding.errorWeight);
        return;
      }
    }
    setGoingBack(false);
    setStep((s) => Math.min(TOTAL_STEPS, s + 1));
    setTimeout(() => scrollRef.current?.scrollTo({ y: 0, animated: true }), 80);
  };

  const handleBack = () => {
    setError(null);
    setGoingBack(true);
    setStep((s) => Math.max(1, s - 1));
    setTimeout(() => scrollRef.current?.scrollTo({ y: 0, animated: true }), 80);
  };

  const handleSave = async () => {
    setError(null);
    if (!acceptedDisclaimer) {
      setError(en.onboarding.errorDisclaimer);
      return;
    }

    setSaving(true);
    try {
      const profile: UserProfile = {
        name: name.trim(),
        avatarId,
        gender,
        age: Math.round(Number(age)),
        heightCm: Math.round(heightCm),
        weightKg: Number(Number(weightKg).toFixed(1)),
        goal,
        activityLevel,
        experienceLevel,
        bodyFatPercent,
        acceptedDisclaimer: true,
        updatedAt: new Date().toISOString(),
      };

      await setItem(STORAGE_KEYS.PROFILE, profile);

      const existingWeights = await getItem<WeightEntry[]>(STORAGE_KEYS.WEIGHT_LOGS);
      if (!existingWeights || existingWeights.length === 0) {
        const today = getTodayIso();
        await setItem<WeightEntry[]>(STORAGE_KEYS.WEIGHT_LOGS, [
          { date: today, weightKg: profile.weightKg },
        ]);
      }

      router.replace('/(tabs)');
    } finally {
      setSaving(false);
    }
  };

  const progressPct = Math.round((step / TOTAL_STEPS) * 100);

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {/* Top progress bar */}
        <View style={styles.topBar}>
          <Text style={styles.brand}>
            {en.app.name} <Text style={[styles.hindi, { color: accent }]}>{en.app.hindiName}</Text>
          </Text>
          <Text style={styles.stepLabel}>
            {en.onboarding.stepOf} {step} / {TOTAL_STEPS}
          </Text>
        </View>
        <View style={styles.progressTrack}>
          <AnimatedBar percent={progressPct} color={accent} height={6} />
        </View>

        <ScrollView
          ref={scrollRef}
          contentContainerStyle={styles.container}
          keyboardShouldPersistTaps="handled">
          <Reveal key={step} from={goingBack ? 'left' : 'right'} distance={24}>
            {step === 1 && (
              <View style={styles.stepBlock}>
                <Text style={styles.question}>{en.onboarding.nameLabel}</Text>
                <AvatarPicker value={avatarId} onChange={setAvatarId} />
                <TextInput
                  style={styles.bigInput}
                  value={name}
                  onChangeText={setName}
                  placeholder={en.onboarding.namePlaceholder}
                  placeholderTextColor={Theme.colors.textMuted}
                  autoFocus
                />
              </View>
            )}

            {step === 2 && (
              <View style={styles.stepBlock}>
                <Text style={styles.question}>{en.onboarding.genderLabel}</Text>
                <OptionList
                  options={GENDER_OPTIONS}
                  value={gender}
                  onChange={(next) => {
                    setGender(next);
                    setGenderTheme(next);
                  }}
                />
              </View>
            )}

            {step === 3 && (
              <View style={styles.stepBlock}>
                <Text style={styles.question}>{en.onboarding.ageLabel}</Text>
                <TextInput
                  style={styles.bigInput}
                  value={age}
                  onChangeText={setAge}
                  keyboardType="numeric"
                />
                <View style={styles.quickRow}>
                  {[-5, -1, 1, 5].map((d) => (
                    <PressableScale
                      key={d}
                      style={styles.quickBtn}
                      onPress={() =>
                        setAge((prev) =>
                          String(Math.max(13, Math.min(90, (Number(prev) || 25) + d)))
                        )
                      }>
                      <Text style={styles.quickText}>{d > 0 ? `+${d}` : d}</Text>
                    </PressableScale>
                  ))}
                </View>
              </View>
            )}

            {step === 4 && (
              <View style={styles.stepBlock}>
                <Text style={styles.question}>{en.onboarding.heightLabel}</Text>
                <HeightVisualizer heightCm={heightCm} onChange={setHeightCm} />
              </View>
            )}

            {step === 5 && (
              <View style={styles.stepBlock}>
                <Text style={styles.question}>{en.onboarding.weightLabel}</Text>
                <WeightVisualizer weightKg={weightKg} onChange={setWeightKg} />
              </View>
            )}

            {step === 6 && (
              <View style={styles.stepBlock}>
                <Text style={styles.question}>{en.onboarding.goalLabel}</Text>
                <OptionList options={GOAL_OPTIONS} value={goal} onChange={setGoal} />
              </View>
            )}

            {step === 7 && (
              <View style={styles.stepBlock}>
                <Text style={styles.question}>{en.onboarding.activityLabel}</Text>
                <OptionList
                  options={ACTIVITY_OPTIONS}
                  value={activityLevel}
                  onChange={setActivityLevel}
                />
              </View>
            )}

            {step === 8 && (
              <View style={styles.stepBlock}>
                <Text style={styles.question}>{en.onboarding.experienceLabel}</Text>
                <OptionList
                  options={EXPERIENCE_OPTIONS}
                  value={experienceLevel}
                  onChange={setExperienceLevel}
                />
              </View>
            )}

            {step === 9 && (
              <View style={styles.stepBlock}>
                <Text style={styles.question}>{en.onboarding.bodyFatLabel}</Text>
                <Text style={styles.hint}>{en.onboarding.bodyFatHint}</Text>
                <BodyFatPicker
                  value={bodyFatPercent}
                  gender={gender}
                  hasSelection={bodyFatChosen}
                  onChange={(next) => {
                    setBodyFatPercent(next);
                    setBodyFatChosen(true);
                    setTimeout(() => {
                      scrollRef.current?.scrollToEnd({ animated: true });
                    }, 120);
                  }}
                />

                <View style={styles.disclaimerCard}>
                  <Text style={styles.disclaimerTitle}>{en.onboarding.disclaimerTitle}</Text>
                  <Text style={styles.disclaimerBody}>{en.onboarding.disclaimerBody}</Text>
                  <PressableScale
                    onPress={() => setAcceptedDisclaimer((prev) => !prev)}
                    style={styles.checkRow}>
                    <Ionicons
                      name={acceptedDisclaimer ? 'checkbox' : 'square-outline'}
                      size={22}
                      color={acceptedDisclaimer ? accent : Theme.colors.textSecondary}
                    />
                    <Text style={styles.checkText}>{en.onboarding.disclaimerAccept}</Text>
                  </PressableScale>
                </View>
              </View>
            )}

          </Reveal>

          {error ? <Text style={styles.error}>{error}</Text> : null}
        </ScrollView>

        {/* Footer nav */}
        <View style={styles.footer}>
          {step > 1 ? (
            <PressableScale style={styles.backBtn} onPress={handleBack}>
              <Text style={styles.backBtnText}>{en.common.back}</Text>
            </PressableScale>
          ) : (
            <View style={styles.backSpacer} />
          )}

          {step < TOTAL_STEPS ? (
            <PressableScale
              style={[
                styles.nextBtn,
                { backgroundColor: accent },
              ]}
              onPress={handleNext}>
              <Text style={styles.nextBtnText}>{en.common.next}</Text>
            </PressableScale>
          ) : (
            <PressableScale
              disabled={saving}
              style={[
                styles.nextBtn,
                { backgroundColor: accent },
                saving && styles.buttonDisabled,
              ]}
              onPress={handleSave}>
              <Text style={styles.nextBtnText}>{en.onboarding.submitButton}</Text>
            </PressableScale>
          )}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Theme.colors.background,
  },
  flex: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Theme.spacing.lg,
    paddingTop: Theme.spacing.md,
    paddingBottom: Theme.spacing.sm,
  },
  brand: {
    fontSize: Theme.fontSize.md,
    fontWeight: '900',
    color: Theme.colors.text,
    letterSpacing: 3,
  },
  hindi: {
    fontWeight: '700',
    letterSpacing: 0,
  },
  stepLabel: {
    fontSize: Theme.fontSize.xs,
    fontWeight: '700',
    color: Theme.colors.textSecondary,
  },
  progressTrack: {
    marginHorizontal: Theme.spacing.lg,
  },
  container: {
    flexGrow: 1,
    padding: Theme.spacing.lg,
    justifyContent: 'center',
  },
  stepBlock: {
    gap: Theme.spacing.md,
  },
  question: {
    fontSize: Theme.fontSize.xl,
    fontWeight: '800',
    color: Theme.colors.text,
    textAlign: 'center',
  },
  hint: {
    fontSize: Theme.fontSize.xs,
    color: Theme.colors.textSecondary,
    textAlign: 'center',
  },
  bigInput: {
    backgroundColor: Theme.colors.surface,
    borderColor: Theme.colors.border,
    borderWidth: 1,
    borderRadius: Theme.radius.lg,
    color: Theme.colors.text,
    paddingHorizontal: Theme.spacing.md,
    paddingVertical: 14,
    fontSize: Theme.fontSize.xl,
    fontWeight: '700',
    textAlign: 'center',
  },
  quickRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: Theme.spacing.sm,
  },
  quickBtn: {
    backgroundColor: Theme.colors.surface,
    borderColor: Theme.colors.border,
    borderWidth: 1,
    borderRadius: Theme.radius.md,
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  quickText: {
    color: Theme.colors.text,
    fontSize: Theme.fontSize.md,
    fontWeight: '700',
  },
  optionList: {
    gap: Theme.spacing.sm,
  },
  optionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Theme.colors.surface,
    borderColor: Theme.colors.border,
    borderWidth: 1,
    borderRadius: Theme.radius.lg,
    paddingHorizontal: Theme.spacing.md,
    paddingVertical: 16,
  },
  optionText: {
    fontSize: Theme.fontSize.md,
    fontWeight: '600',
    color: Theme.colors.textSecondary,
  },
  optionTextSelected: {
    color: Theme.colors.text,
    fontWeight: '700',
  },
  disclaimerCard: {
    backgroundColor: Theme.colors.surface,
    borderColor: Theme.colors.warning,
    borderWidth: 1,
    borderRadius: Theme.radius.lg,
    padding: Theme.spacing.md,
    gap: Theme.spacing.xs,
    marginTop: Theme.spacing.sm,
  },
  disclaimerTitle: {
    fontSize: Theme.fontSize.sm,
    fontWeight: '800',
    color: Theme.colors.warning,
  },
  disclaimerBody: {
    fontSize: Theme.fontSize.xs,
    color: Theme.colors.textSecondary,
    lineHeight: 18,
  },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Theme.spacing.sm,
    marginTop: Theme.spacing.xs,
  },
  checkText: {
    fontSize: Theme.fontSize.sm,
    fontWeight: '600',
    color: Theme.colors.text,
  },
  error: {
    color: Theme.colors.danger,
    fontSize: Theme.fontSize.sm,
    fontWeight: '600',
    textAlign: 'center',
    marginTop: Theme.spacing.md,
  },
  footer: {
    flexDirection: 'row',
    gap: Theme.spacing.sm,
    padding: Theme.spacing.lg,
    borderTopWidth: 1,
    borderTopColor: Theme.colors.border,
    backgroundColor: Theme.colors.background,
  },
  backSpacer: {
    flex: 1,
  },
  backBtn: {
    flex: 1,
    borderRadius: Theme.radius.md,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    backgroundColor: Theme.colors.surface,
    paddingVertical: 14,
    alignItems: 'center',
  },
  backBtnText: {
    color: Theme.colors.textSecondary,
    fontSize: Theme.fontSize.md,
    fontWeight: '700',
  },
  nextBtn: {
    flex: 2,
    borderRadius: Theme.radius.md,
    paddingVertical: 14,
    alignItems: 'center',
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  nextBtnText: {
    color: Theme.colors.text,
    fontSize: Theme.fontSize.md,
    fontWeight: '700',
  },
});
