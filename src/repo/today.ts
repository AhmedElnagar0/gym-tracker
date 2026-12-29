import { and, asc, desc, eq, inArray, isNotNull } from 'drizzle-orm';

import { newId } from '@/db/ids';
import { splitDayExercises, splitDays, workoutExercises, workouts } from '@/db/schema';
import type { AppDb } from '@/db/types';
import { calendarDaysBetween } from '@/domain/format';
import { nextInRotation, weekdayIndex } from '@/domain/rotation';
import { nowUnix } from '@/domain/time';

import { fail, ok, type Result } from './result';
import { getActiveSplit, type SplitDayDetail, type SplitDetail } from './splits';
import { getActiveWorkout } from './workouts';

// What the Today screen suggests. It is worked out from the history every time and never
// stored, so editing or deleting a workout corrects it by itself.

export type TodayPlan = SplitDetail & {
  /** The day to do now; null = rest day (weekday mode), or the split has no days. */
  suggested: SplitDayDetail | null;
  /** The day of this split already finished today, if any. */
  doneToday: SplitDayDetail | null;
};

/** The active split and its suggested day, or null when no split is active. */
export function getTodayPlan(db: AppDb, now: number = nowUnix()): TodayPlan | null {
  const detail = getActiveSplit(db);
  if (!detail) return null;
  const ids = detail.days.map((d) => d.day.id);
  const find = (id: string | null | undefined) => detail.days.find((d) => d.day.id === id) ?? null;

  const last =
    ids.length === 0
      ? undefined
      : db
          .select({ dayId: workouts.splitDayId, startedAt: workouts.startedAt })
          .from(workouts)
          .where(and(isNotNull(workouts.endedAt), inArray(workouts.splitDayId, ids)))
          .orderBy(desc(workouts.startedAt))
          .get();

  const suggestedId =
    detail.split.scheduleMode === 'rotation'
      ? nextInRotation(ids, last?.dayId ?? null)
      : detail.schedule.get(weekdayIndex(now));
  return {
    ...detail,
    suggested: find(suggestedId),
    doneToday: last && calendarDaysBetween(last.startedAt, now) === 0 ? find(last.dayId) : null,
  };
}

/**
 * Starts a workout from a split day, with its exercises in order and their target sets.
 * They are copied: changing today's workout never changes the split.
 */
export function startWorkoutFromDay(db: AppDb, splitDayId: string): Result<string> {
  if (getActiveWorkout(db)) return fail('A workout is already in progress. Resume it instead.');
  if (!db.select({ id: splitDays.id }).from(splitDays).where(eq(splitDays.id, splitDayId)).get()) {
    return fail('This day no longer exists.');
  }
  const items = db
    .select()
    .from(splitDayExercises)
    .where(eq(splitDayExercises.splitDayId, splitDayId))
    .orderBy(asc(splitDayExercises.orderIndex))
    .all();
  const workoutId = newId();
  db.transaction((tx) => {
    tx.insert(workouts).values({ id: workoutId, startedAt: nowUnix(), splitDayId }).run();
    items.forEach(({ exerciseId, targetSets }, orderIndex) => {
      tx.insert(workoutExercises).values({ id: newId(), workoutId, exerciseId, orderIndex, targetSets }).run();
    });
  });
  return ok(workoutId);
}
