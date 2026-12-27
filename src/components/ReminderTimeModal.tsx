import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { PressableScale } from '@/components/motion';
import { formatReminderTime, WEEKDAY_LABELS } from '@/lib/reminders';
import { useAccent } from '@/theme/AccentContext';
import { Theme } from '@/theme/theme';

interface ReminderTimeModalProps {
  visible: boolean;
  title: string;
  hour: number;
  minute: number;
  weekday?: number;
  showWeekday?: boolean;
  onCancel: () => void;
  onSave: (next: { hour: number; minute: number; weekday?: number }) => void;
}

export function ReminderTimeModal({
  visible,
  title,
  hour,
  minute,
  weekday = 1,
  showWeekday = false,
  onCancel,
  onSave,
}: ReminderTimeModalProps) {
  const { accent, accentSoft } = useAccent();
  const [draftHour, setDraftHour] = useState(hour);
  const [draftMinute, setDraftMinute] = useState(minute);
  const [draftWeekday, setDraftWeekday] = useState(weekday);

  const isPm = draftHour >= 12;
  const displayHour = draftHour % 12 === 0 ? 12 : draftHour % 12;

  const adjustHour = (delta: number) => {
    setDraftHour((prev) => (prev + delta + 24) % 24);
  };

  const adjustMinute = (delta: number) => {
    setDraftMinute((prev) => (prev + delta + 60) % 60);
  };

  const setPeriod = (pm: boolean) => {
    setDraftHour((prev) => {
      if (pm && prev < 12) return prev + 12;
      if (!pm && prev >= 12) return prev - 12;
      return prev;
    });
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <Pressable style={styles.backdrop} onPress={onCancel}>
        <Pressable style={styles.sheet} onPress={(e) => e.stopPropagation()}>
          <View style={styles.header}>
            <View>
              <Text style={styles.title}>Edit Time</Text>
              <Text style={styles.subtitle}>{title}</Text>
            </View>
            <PressableScale onPress={onCancel} style={styles.closeBtn}>
              <Ionicons name="close" size={20} color={Theme.colors.textSecondary} />
            </PressableScale>
          </View>

          <View style={[styles.previewBox, { borderColor: accent, backgroundColor: accentSoft }]}>
            <Ionicons name="alarm-outline" size={20} color={accent} />
            <Text style={[styles.previewText, { color: accent }]}>
              {formatReminderTime(draftHour, draftMinute, showWeekday ? draftWeekday : undefined)}
            </Text>
          </View>

          <View style={styles.pickerRow}>
            {/* Hour */}
            <View style={styles.col}>
              <PressableScale style={styles.stepBtn} onPress={() => adjustHour(1)}>
                <Ionicons name="chevron-up" size={22} color={Theme.colors.text} />
              </PressableScale>
              <Text style={styles.valueText}>{String(displayHour).padStart(2, '0')}</Text>
              <Text style={styles.unitLabel}>Hour</Text>
              <PressableScale style={styles.stepBtn} onPress={() => adjustHour(-1)}>
                <Ionicons name="chevron-down" size={22} color={Theme.colors.text} />
              </PressableScale>
            </View>

            <Text style={styles.colon}>:</Text>

            {/* Minute */}
            <View style={styles.col}>
              <PressableScale style={styles.stepBtn} onPress={() => adjustMinute(5)}>
                <Ionicons name="chevron-up" size={22} color={Theme.colors.text} />
              </PressableScale>
              <Text style={styles.valueText}>{String(draftMinute).padStart(2, '0')}</Text>
              <Text style={styles.unitLabel}>Min</Text>
              <PressableScale style={styles.stepBtn} onPress={() => adjustMinute(-5)}>
                <Ionicons name="chevron-down" size={22} color={Theme.colors.text} />
              </PressableScale>
            </View>

            {/* AM / PM */}
            <View style={styles.periodCol}>
              <PressableScale
                onPress={() => setPeriod(false)}
                style={[
                  styles.periodBtn,
                  !isPm && { backgroundColor: accentSoft, borderColor: accent },
                ]}>
                <Text style={[styles.periodText, !isPm && { color: accent }]}>AM</Text>
              </PressableScale>
              <PressableScale
                onPress={() => setPeriod(true)}
                style={[
                  styles.periodBtn,
                  isPm && { backgroundColor: accentSoft, borderColor: accent },
                ]}>
                <Text style={[styles.periodText, isPm && { color: accent }]}>PM</Text>
              </PressableScale>
            </View>
          </View>

          <View style={styles.fineMinRow}>
            <PressableScale style={styles.fineBtn} onPress={() => adjustMinute(-1)}>
              <Text style={styles.fineBtnText}>-1 min</Text>
            </PressableScale>
            <PressableScale style={styles.fineBtn} onPress={() => adjustMinute(1)}>
              <Text style={styles.fineBtnText}>+1 min</Text>
            </PressableScale>
          </View>

          {showWeekday ? (
            <View style={styles.weekdaySection}>
              <Text style={styles.weekdayLabel}>Day of week</Text>
              <View style={styles.weekdayRow}>
                {WEEKDAY_LABELS.map((label, idx) => {
                  const dayNum = idx + 1;
                  const active = dayNum === draftWeekday;
                  return (
                    <PressableScale
                      key={label}
                      onPress={() => setDraftWeekday(dayNum)}
                      style={[
                        styles.dayChip,
                        active && { backgroundColor: accentSoft, borderColor: accent },
                      ]}>
                      <Text style={[styles.dayText, active && { color: accent }]}>{label}</Text>
                    </PressableScale>
                  );
                })}
              </View>
            </View>
          ) : null}

          <View style={styles.actions}>
            <PressableScale style={styles.cancelBtn} onPress={onCancel}>
              <Text style={styles.cancelText}>Cancel</Text>
            </PressableScale>
            <PressableScale
              style={[styles.saveBtn, { backgroundColor: accent }]}
              onPress={() =>
                onSave({
                  hour: draftHour,
                  minute: draftMinute,
                  ...(showWeekday ? { weekday: draftWeekday } : {}),
                })
              }>
              <Text style={styles.saveText}>Save Time</Text>
            </PressableScale>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.72)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: Theme.spacing.md,
  },
  sheet: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: Theme.colors.surface,
    borderRadius: Theme.radius.lg,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    padding: Theme.spacing.md,
    gap: Theme.spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  title: {
    fontSize: Theme.fontSize.lg,
    fontWeight: '800',
    color: Theme.colors.text,
  },
  subtitle: {
    fontSize: Theme.fontSize.xs,
    color: Theme.colors.textSecondary,
    marginTop: 2,
  },
  closeBtn: {
    padding: 4,
  },
  previewBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 10,
    borderRadius: Theme.radius.md,
    borderWidth: 1,
  },
  previewText: {
    fontSize: Theme.fontSize.lg,
    fontWeight: '800',
  },
  pickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  col: {
    alignItems: 'center',
    gap: 6,
  },
  stepBtn: {
    width: 56,
    height: 40,
    borderRadius: Theme.radius.md,
    backgroundColor: Theme.colors.surfaceElevated,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  valueText: {
    fontSize: 32,
    fontWeight: '800',
    color: Theme.colors.text,
    minWidth: 56,
    textAlign: 'center',
  },
  unitLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: Theme.colors.textMuted,
    textTransform: 'uppercase',
  },
  colon: {
    fontSize: 28,
    fontWeight: '800',
    color: Theme.colors.textSecondary,
    paddingBottom: 18,
  },
  periodCol: {
    gap: 8,
    marginLeft: 6,
  },
  periodBtn: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: Theme.radius.md,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    backgroundColor: Theme.colors.surfaceElevated,
  },
  periodText: {
    fontSize: Theme.fontSize.sm,
    fontWeight: '800',
    color: Theme.colors.textSecondary,
  },
  fineMinRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 10,
  },
  fineBtn: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: Theme.radius.full,
    backgroundColor: Theme.colors.surfaceElevated,
    borderWidth: 1,
    borderColor: Theme.colors.border,
  },
  fineBtnText: {
    fontSize: Theme.fontSize.xs,
    fontWeight: '700',
    color: Theme.colors.textSecondary,
  },
  weekdaySection: {
    gap: 6,
  },
  weekdayLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: Theme.colors.textSecondary,
    textTransform: 'uppercase',
  },
  weekdayRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  dayChip: {
    flexGrow: 1,
    minWidth: 42,
    alignItems: 'center',
    paddingVertical: 8,
    borderRadius: Theme.radius.sm,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    backgroundColor: Theme.colors.surfaceElevated,
  },
  dayText: {
    fontSize: 11,
    fontWeight: '700',
    color: Theme.colors.textSecondary,
  },
  actions: {
    flexDirection: 'row',
    gap: Theme.spacing.sm,
    marginTop: 4,
  },
  cancelBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    borderRadius: Theme.radius.md,
    paddingVertical: 12,
    alignItems: 'center',
  },
  cancelText: {
    color: Theme.colors.textSecondary,
    fontSize: Theme.fontSize.sm,
    fontWeight: '700',
  },
  saveBtn: {
    flex: 1,
    borderRadius: Theme.radius.md,
    paddingVertical: 12,
    alignItems: 'center',
  },
  saveText: {
    color: Theme.colors.text,
    fontSize: Theme.fontSize.sm,
    fontWeight: '800',
  },
});
