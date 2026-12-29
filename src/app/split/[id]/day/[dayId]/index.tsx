import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Alert, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { IconButton } from '@/components/ui/icon-button';
import { NameField } from '@/components/ui/name-field';
import { Notice } from '@/components/ui/notice';
import { Screen } from '@/components/ui/screen';
import { db } from '@/db/client';
import { exercises, splitDayExercises, splitDays } from '@/db/schema';
import { EQUIPMENT_LABELS } from '@/domain/constants';
import { plural } from '@/domain/format';
import { useColors } from '@/hooks/use-colors';
import { useDbQuery } from '@/hooks/use-db-query';
import {
  deleteSplitDay,
  getSplitDay,
  MAX_TARGET_SETS,
  moveDayExercise,
  removeExerciseFromDay,
  renameSplitDay,
  setTargetSets,
} from '@/repo/splits';
import { routes } from '@/routes';
import { fontSize, spacing } from '@/theme';

/** One day of a split: its exercises in order, each with a target number of sets. */
export default function SplitDayScreen() {
  const c = useColors();
  const { id, dayId } = useLocalSearchParams<{ id: string; dayId: string }>();
  const detail = useDbQuery(() => getSplitDay(db, dayId), [splitDays, splitDayExercises, exercises]);

  if (!detail) {
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Day' }} />
        <Notice title="Day not found" body="It may have been deleted." />
      </Screen>
    );
  }
  const { day, items } = detail;

  const onDelete = () => {
    Alert.alert(`Delete ${day.name}?`, 'Workouts you did from it stay in your history.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          deleteSplitDay(db, day.id);
          router.back();
        },
      },
    ]);
  };

  return (
    <Screen>
      <Stack.Screen options={{ title: day.name }} />
      <NameField label="Name" saved={day.name} onSave={(name) => renameSplitDay(db, day.id, name)} />

      <Text style={[styles.heading, { color: c.textMuted }]}>Exercises</Text>
      {items.length === 0 ? <Notice title="No exercises yet" body="Add the first exercise for this day." /> : null}
      {items.map(({ item, exercise }, index) => (
        <View key={item.id} style={[styles.card, { backgroundColor: c.surface }]}>
          <Text style={[styles.name, { color: c.text }]}>
            {index + 1}. {exercise.name}
          </Text>
          <Text style={[styles.meta, { color: c.textMuted }]}>
            {EQUIPMENT_LABELS[exercise.equipment]}
            {exercise.archivedAt !== null ? ' · archived' : ''}
          </Text>
          <View style={styles.controls}>
            <IconButton
              icon="remove-circle-outline"
              label={`Fewer sets of ${exercise.name}`}
              disabled={item.targetSets <= 1}
              onPress={() => setTargetSets(db, item.id, item.targetSets - 1)}
            />
            <Text style={[styles.target, { color: c.text }]}>{plural(item.targetSets, 'set')}</Text>
            <IconButton
              icon="add-circle-outline"
              label={`More sets of ${exercise.name}`}
              disabled={item.targetSets >= MAX_TARGET_SETS}
              onPress={() => setTargetSets(db, item.id, item.targetSets + 1)}
            />
            <View style={styles.spacer} />
            <IconButton
              icon="arrow-up"
              label={`Move ${exercise.name} up`}
              disabled={index === 0}
              onPress={() => moveDayExercise(db, item.id, 'up')}
            />
            <IconButton
              icon="arrow-down"
              label={`Move ${exercise.name} down`}
              disabled={index === items.length - 1}
              onPress={() => moveDayExercise(db, item.id, 'down')}
            />
            <IconButton
              icon="trash-outline"
              label={`Remove ${exercise.name}`}
              danger
              onPress={() => removeExerciseFromDay(db, item.id)}
            />
          </View>
        </View>
      ))}
      <Button title="Add exercise" onPress={() => router.push(routes.addExerciseToSplitDay(id, day.id))} />
      <Button title="Delete day" variant="danger" onPress={onDelete} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  heading: { fontSize: fontSize.small, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5 },
  card: { borderRadius: 12, paddingTop: spacing.md, paddingHorizontal: spacing.md, paddingBottom: spacing.xs, gap: 2 },
  name: { fontSize: fontSize.large, fontWeight: '700' },
  meta: { fontSize: fontSize.small },
  controls: { flexDirection: 'row', alignItems: 'center', marginHorizontal: -spacing.sm },
  target: { minWidth: 56, textAlign: 'center', fontSize: fontSize.body, fontWeight: '600', fontVariant: ['tabular-nums'] },
  spacer: { flex: 1 },
});
