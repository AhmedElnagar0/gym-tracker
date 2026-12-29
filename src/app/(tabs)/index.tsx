import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';

import { BackupStatusCard } from '@/components/backup-status-card';
import { Button } from '@/components/ui/button';
import { Notice } from '@/components/ui/notice';
import { Screen } from '@/components/ui/screen';
import { db } from '@/db/client';
import {
  exercises,
  sets,
  splitDayExercises,
  splitDays,
  splits,
  splitSchedule,
  workoutExercises,
  workouts,
} from '@/db/schema';
import { formatClock, plural } from '@/domain/format';
import { useColors } from '@/hooks/use-colors';
import { useDbQuery } from '@/hooks/use-db-query';
import { useRefreshOnReturn } from '@/hooks/use-refresh-on-return';
import type { Result } from '@/repo/result';
import { getTodayPlan, startWorkoutFromDay, type TodayPlan } from '@/repo/today';
import { getActiveWorkout, getWorkoutDayName, getWorkoutSummary, startWorkout } from '@/repo/workouts';
import { routes } from '@/routes';
import { fontSize, spacing } from '@/theme';

function openStarted(result: Result<string>) {
  if (result.ok) router.push(routes.workout(result.value));
  else Alert.alert('Can’t start a workout', result.error);
}

export default function TodayScreen() {
  const c = useColors();
  useRefreshOnReturn();
  const { active, plan } = useDbQuery(() => {
    const workout = getActiveWorkout(db);
    return {
      active: workout
        ? { workout, dayName: getWorkoutDayName(db, workout.id), summary: getWorkoutSummary(db, workout.id) }
        : null,
      plan: getTodayPlan(db),
    };
  }, [workouts, workoutExercises, sets, splits, splitDays, splitDayExercises, splitSchedule, exercises]);

  return (
    <Screen>
      {active ? (
        <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.accent }]}>
          <Text style={[styles.cardTitle, { color: c.text }]}>
            {active.dayName ? `${active.dayName} in progress` : 'Workout in progress'}
          </Text>
          <Text style={[styles.body, { color: c.textMuted }]}>
            Started {formatClock(active.workout.startedAt)} · {plural(active.summary.exerciseCount, 'exercise')} ·{' '}
            {plural(active.summary.setCount, 'set')}
          </Text>
          <Button title="Resume workout" onPress={() => router.push(routes.workout(active.workout.id))} />
        </View>
      ) : (
        <>
          {plan ? <TodayPlanCard key={plan.split.id} plan={plan} /> : null}
          <Button
            title="Start empty workout"
            variant={plan?.suggested ? 'secondary' : 'primary'}
            onPress={() => openStarted(startWorkout(db))}
          />
          {!plan ? (
            <Notice title="No active split" body="Pick a split on the Splits tab to get a suggested workout here." />
          ) : null}
        </>
      )}
      <BackupStatusCard />
    </Screen>
  );
}

/** The active split's suggested day with a start button, and its other days on request. */
function TodayPlanCard({ plan }: { plan: TodayPlan }) {
  const c = useColors();
  const [choosing, setChoosing] = useState(false);
  const { split, days, suggested, doneToday } = plan;
  const others = days.filter((d) => d.day.id !== suggested?.day.id);

  if (days.length === 0) {
    return (
      <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.border }]}>
        <Text style={[styles.cardTitle, { color: c.text }]}>{split.name} has no days yet</Text>
        <Button title="Add days" variant="secondary" onPress={() => router.push(routes.split(split.id))} />
      </View>
    );
  }

  return (
    <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.border }]}>
      <Text style={[styles.label, { color: c.textMuted }]}>{split.name}</Text>
      {doneToday ? <Text style={[styles.body, { color: c.ok }]}>✓ {doneToday.day.name} done today</Text> : null}
      <Text style={[styles.cardTitle, { color: c.text }]}>
        {suggested ? `${doneToday && split.scheduleMode === 'rotation' ? 'Next: ' : ''}${suggested.day.name}` : 'Rest day'}
      </Text>
      {suggested ? (
        <>
          <Text style={[styles.body, { color: c.textMuted }]}>
            {suggested.items.length === 0
              ? 'No exercises in this day yet.'
              : suggested.items.map((i) => `${i.exercise.name} × ${i.item.targetSets}`).join(', ')}
          </Text>
          <Button title={`Start ${suggested.day.name}`} onPress={() => openStarted(startWorkoutFromDay(db, suggested.day.id))} />
        </>
      ) : (
        <Text style={[styles.body, { color: c.textMuted }]}>Nothing is planned for today.</Text>
      )}
      {others.length > 0 ? (
        <Button
          title={choosing ? 'Hide other days' : suggested ? 'Choose another day' : 'Train anyway'}
          variant="plain"
          onPress={() => setChoosing((v) => !v)}
        />
      ) : null}
      {choosing
        ? others.map(({ day }) => (
            <Button
              key={day.id}
              title={`Start ${day.name}`}
              variant="outline"
              onPress={() => openStarted(startWorkoutFromDay(db, day.id))}
            />
          ))
        : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 12, borderWidth: 2, padding: spacing.md, gap: spacing.sm },
  label: { fontSize: fontSize.small, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5 },
  cardTitle: { fontSize: fontSize.large, fontWeight: '700' },
  body: { fontSize: fontSize.body },
});
