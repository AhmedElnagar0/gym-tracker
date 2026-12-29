import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';

import { db } from '@/db/client';
import { WEEKDAY_NAMES } from '@/domain/constants';
import { useColors } from '@/hooks/use-colors';
import { setWeekday, type SplitDetail } from '@/repo/splits';
import { fontSize, spacing, TAP_TARGET } from '@/theme';

import { ChoiceChips } from './ui/choice-chips';

const REST = 'rest';

/** Monday to Sunday with the day each is mapped to. Tap one to change it. */
export function WeekdaySchedule({ split, days, schedule }: SplitDetail) {
  const c = useColors();
  const [open, setOpen] = useState<number | null>(null);
  const choices = [{ value: REST, label: 'Rest' }, ...days.map(({ day }) => ({ value: day.id, label: day.name }))];

  const choose = (weekday: number, value: string) => {
    const result = setWeekday(db, split.id, weekday, value === REST ? null : value);
    if (result.ok) setOpen(null);
    else Alert.alert('Not changed', result.error);
  };

  return (
    <View style={[styles.card, { backgroundColor: c.surface }]}>
      {WEEKDAY_NAMES.map((name, weekday) => {
        const dayId = schedule.get(weekday);
        const mapped = days.find((d) => d.day.id === dayId)?.day.name;
        const expanded = open === weekday;
        return (
          <View key={name}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${name}: ${mapped ?? 'Rest'}`}
              accessibilityState={{ expanded }}
              onPress={() => setOpen(expanded ? null : weekday)}
              style={({ pressed }) => [styles.row, { opacity: pressed ? 0.6 : 1 }]}>
              <Text style={[styles.label, { color: c.text }]}>{name}</Text>
              <Text style={[styles.value, { color: mapped ? c.accent : c.textMuted }]} numberOfLines={1}>
                {mapped ?? 'Rest'}
              </Text>
            </Pressable>
            {expanded ? (
              <View style={styles.choices}>
                <ChoiceChips choices={choices} value={dayId ?? REST} onChange={(v) => choose(weekday, v)} />
              </View>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 12, paddingHorizontal: spacing.md },
  row: { minHeight: TAP_TARGET - 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md },
  label: { fontSize: fontSize.body },
  value: { flexShrink: 1, fontSize: fontSize.body, fontWeight: '600' },
  choices: { paddingBottom: spacing.md },
});
