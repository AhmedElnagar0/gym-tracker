import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { IconButton } from '@/components/ui/icon-button';
import { NameField } from '@/components/ui/name-field';
import { Notice } from '@/components/ui/notice';
import { Screen } from '@/components/ui/screen';
import { Segmented } from '@/components/ui/segmented';
import { WeekdaySchedule } from '@/components/weekday-schedule';
import { db } from '@/db/client';
import { exercises, splitDayExercises, splitDays, splits, splitSchedule } from '@/db/schema';
import { plural } from '@/domain/format';
import { useColors } from '@/hooks/use-colors';
import { useDbQuery } from '@/hooks/use-db-query';
import { addSplitDay, deleteSplit, getSplit, moveSplitDay, renameSplit, setScheduleMode, setSplitActive } from '@/repo/splits';
import { routes } from '@/routes';
import { fontSize, spacing, TAP_TARGET } from '@/theme';

const MODES = [
  { value: 'rotation', label: 'Rotation' },
  { value: 'weekday', label: 'By weekday' },
] as const;

/** One split: its name, whether Today follows it, how days are chosen, and its days. */
export default function SplitScreen() {
  const c = useColors();
  const { id } = useLocalSearchParams<{ id: string }>();
  const detail = useDbQuery(() => getSplit(db, id), [splits, splitDays, splitSchedule, splitDayExercises, exercises]);

  if (!detail) {
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Split' }} />
        <Notice title="Split not found" body="It may have been deleted." />
      </Screen>
    );
  }
  const { split, days } = detail;

  const onAddDay = () => {
    const result = addSplitDay(db, split.id);
    if (result.ok) router.push(routes.splitDay(split.id, result.value));
    else Alert.alert('Not added', result.error);
  };

  const onDelete = () => {
    Alert.alert(`Delete ${split.name}?`, 'Its days are deleted. Workouts you did from it stay in your history.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          deleteSplit(db, split.id);
          router.back();
        },
      },
    ]);
  };

  return (
    <Screen>
      <Stack.Screen options={{ title: split.name }} />
      <NameField label="Name" saved={split.name} onSave={(name) => renameSplit(db, split.id, name)} />

      {split.isActive ? (
        <>
          <Notice title="Active" body="The Today tab suggests workouts from this split." />
          <Button title="Stop following this split" variant="secondary" onPress={() => setSplitActive(db, split.id, false)} />
        </>
      ) : (
        <Button title="Make this the active split" onPress={() => setSplitActive(db, split.id, true)} />
      )}

      <Text style={[styles.heading, { color: c.textMuted }]}>Schedule</Text>
      <Segmented options={MODES} value={split.scheduleMode} onChange={(mode) => setScheduleMode(db, split.id, mode)} />
      <Text style={[styles.body, { color: c.textMuted }]}>
        {split.scheduleMode === 'rotation'
          ? 'Each workout suggests the next day in the list, whenever you train.'
          : 'Each weekday has a set day. Tap one to change it.'}
      </Text>
      {split.scheduleMode === 'weekday' ? <WeekdaySchedule {...detail} /> : null}

      <Text style={[styles.heading, { color: c.textMuted }]}>Days</Text>
      {days.length === 0 ? <Notice title="No days yet" body="Add the first one, e.g. Push or Upper." /> : null}
      {days.map(({ day, items }, index) => (
        <View key={day.id} style={[styles.card, { backgroundColor: c.surface }]}>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push(routes.splitDay(split.id, day.id))}
            style={({ pressed }) => [styles.text, { opacity: pressed ? 0.6 : 1 }]}>
            <Text style={[styles.name, { color: c.text }]}>{day.name}</Text>
            <Text style={[styles.body, { color: c.textMuted }]} numberOfLines={2}>
              {items.length === 0 ? 'No exercises yet' : `${plural(items.length, 'exercise')}: ${items.map((i) => i.exercise.name).join(', ')}`}
            </Text>
          </Pressable>
          <IconButton
            icon="arrow-up"
            label={`Move ${day.name} up`}
            disabled={index === 0}
            onPress={() => moveSplitDay(db, day.id, 'up')}
          />
          <IconButton
            icon="arrow-down"
            label={`Move ${day.name} down`}
            disabled={index === days.length - 1}
            onPress={() => moveSplitDay(db, day.id, 'down')}
          />
        </View>
      ))}
      <Button title="Add day" variant="secondary" onPress={onAddDay} />
      <Button title="Delete split" variant="danger" onPress={onDelete} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  heading: { fontSize: fontSize.small, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5 },
  body: { fontSize: fontSize.body },
  card: { minHeight: TAP_TARGET + 16, borderRadius: 12, paddingRight: spacing.xs, flexDirection: 'row', alignItems: 'center' },
  text: { flex: 1, gap: 2, padding: spacing.md },
  name: { fontSize: fontSize.large, fontWeight: '700' },
});
