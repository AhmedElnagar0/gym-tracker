import { and, asc, eq, inArray, max } from 'drizzle-orm';

import { newId } from '@/db/ids';
import { exercises, splitDayExercises, splitDays, splits, splitSchedule, type Exercise } from '@/db/schema';
import type { AppDb } from '@/db/types';
import type { ScheduleMode } from '@/domain/constants';
import { type Direction, moveInOrder, uniqueName } from '@/domain/order';
import type { SplitTemplate } from '@/domain/split-templates';
import { NAME_MAX_LENGTH, normalizeName } from '@/domain/validation';

import { done, fail, ok, type Result } from './result';

// Training splits: a split has ordered days, and each day has ordered exercises with a
// target number of sets. Weekday mode also maps weekdays (0 = Monday) to days.

export type Split = typeof splits.$inferSelect;
export type SplitDay = typeof splitDays.$inferSelect;
export type SplitDayExercise = typeof splitDayExercises.$inferSelect;
export type SplitDayItem = { item: SplitDayExercise; exercise: Exercise };
export type SplitDayDetail = { day: SplitDay; items: SplitDayItem[] };
export type SplitDetail = {
  split: Split;
  days: SplitDayDetail[];
  /** Weekday (0 = Monday … 6 = Sunday) → split day id. Weekdays not in it are rest days. */
  schedule: Map<number, string>;
};

export const MAX_TARGET_SETS = 20;
export const DEFAULT_TARGET_SETS = 3;

// ---------- Reading ----------

function daysOf(db: AppDb, splitIds: string[]): SplitDayDetail[] {
  if (splitIds.length === 0) return [];
  const days = db
    .select()
    .from(splitDays)
    .where(inArray(splitDays.splitId, splitIds))
    .orderBy(asc(splitDays.orderIndex))
    .all();
  if (days.length === 0) return [];
  const items = db
    .select({ item: splitDayExercises, exercise: exercises })
    .from(splitDayExercises)
    .innerJoin(exercises, eq(splitDayExercises.exerciseId, exercises.id))
    .where(
      inArray(
        splitDayExercises.splitDayId,
        days.map((d) => d.id),
      ),
    )
    .orderBy(asc(splitDayExercises.orderIndex))
    .all();
  return days.map((day) => ({ day, items: items.filter((i) => i.item.splitDayId === day.id) }));
}

/** Every split with its days: the active one first, then by name. */
export function listSplits(db: AppDb): { split: Split; days: SplitDayDetail[] }[] {
  const all = db.select().from(splits).all();
  const days = daysOf(
    db,
    all.map((s) => s.id),
  );
  return all
    .sort((a, b) => Number(b.isActive) - Number(a.isActive) || a.name.localeCompare(b.name))
    .map((split) => ({ split, days: days.filter((d) => d.day.splitId === split.id) }));
}

export function getSplit(db: AppDb, id: string): SplitDetail | undefined {
  const split = db.select().from(splits).where(eq(splits.id, id)).get();
  if (!split) return undefined;
  const rows = db.select().from(splitSchedule).where(eq(splitSchedule.splitId, id)).all();
  return { split, days: daysOf(db, [id]), schedule: new Map(rows.map((r) => [r.weekday, r.splitDayId])) };
}

export function getActiveSplit(db: AppDb): SplitDetail | undefined {
  const active = db.select({ id: splits.id }).from(splits).where(eq(splits.isActive, true)).get();
  return active ? getSplit(db, active.id) : undefined;
}

export function getSplitDay(db: AppDb, dayId: string): SplitDayDetail | undefined {
  const day = db.select().from(splitDays).where(eq(splitDays.id, dayId)).get();
  if (!day) return undefined;
  return daysOf(db, [day.splitId]).find((d) => d.day.id === dayId);
}

// ---------- Splits ----------

function checkName(value: string): Result<string> {
  const name = normalizeName(value);
  if (name === '') return fail('Enter a name.');
  if (name.length > NAME_MAX_LENGTH) return fail(`Keep it under ${NAME_MAX_LENGTH} characters.`);
  return ok(name);
}

const splitNames = (db: AppDb) => db.select({ name: splits.name, isActive: splits.isActive }).from(splits).all();

/** Creates an empty split. The first split becomes the active one. */
export function createSplit(db: AppDb, rawName: string): Result<string> {
  const name = checkName(rawName);
  if (!name.ok) return name;
  const id = newId();
  const isActive = !splitNames(db).some((s) => s.isActive);
  db.insert(splits).values({ id, name: name.value, isActive }).run();
  return ok(id);
}

/**
 * Copies a premade split into the user's own splits. Exercises they have deleted or
 * archived are left out; their names are returned in `skipped`.
 */
export function createSplitFromTemplate(db: AppDb, template: SplitTemplate): Result<{ id: string; skipped: string[] }> {
  const existing = splitNames(db);
  const usable = new Set(
    db
      .select({ id: exercises.id, archivedAt: exercises.archivedAt })
      .from(exercises)
      .all()
      .filter((e) => e.archivedAt === null)
      .map((e) => e.id),
  );
  const skipped = new Set<string>();
  const id = newId();

  db.transaction((tx) => {
    tx.insert(splits)
      .values({
        id,
        name: uniqueName(
          template.name,
          existing.map((s) => s.name),
        ),
        isActive: !existing.some((s) => s.isActive),
      })
      .run();
    template.days.forEach((day, dayIndex) => {
      const splitDayId = newId();
      tx.insert(splitDays).values({ id: splitDayId, splitId: id, name: day.name, orderIndex: dayIndex }).run();
      day.exercises.forEach((e, orderIndex) => {
        if (!usable.has(e.exerciseId)) {
          skipped.add(e.name);
          return;
        }
        tx.insert(splitDayExercises)
          .values({ id: newId(), splitDayId, exerciseId: e.exerciseId, orderIndex, targetSets: e.targetSets })
          .run();
      });
    });
  });
  return ok({ id, skipped: [...skipped] });
}

export function renameSplit(db: AppDb, id: string, rawName: string): Result {
  const name = checkName(rawName);
  if (!name.ok) return name;
  db.update(splits).set({ name: name.value }).where(eq(splits.id, id)).run();
  return done();
}

/** Makes this the split the Today screen follows, or with `false` stops following it. */
export function setSplitActive(db: AppDb, id: string, active: boolean): Result {
  if (!db.select({ id: splits.id }).from(splits).where(eq(splits.id, id)).get()) return fail('This split no longer exists.');
  db.transaction((tx) => {
    // Clear the old one first: a unique index allows only one active split at any moment.
    if (active) tx.update(splits).set({ isActive: false }).where(eq(splits.isActive, true)).run();
    tx.update(splits).set({ isActive: active }).where(eq(splits.id, id)).run();
  });
  return done();
}

export function setScheduleMode(db: AppDb, id: string, scheduleMode: ScheduleMode): Result {
  // The weekday mapping is kept when switching to rotation, so switching back restores it.
  db.update(splits).set({ scheduleMode }).where(eq(splits.id, id)).run();
  return done();
}

/** Maps a weekday (0 = Monday) to one of this split's days, or null for a rest day. */
export function setWeekday(db: AppDb, splitId: string, weekday: number, splitDayId: string | null): Result {
  if (!Number.isInteger(weekday) || weekday < 0 || weekday > 6) return fail('Unknown weekday.');
  if (splitDayId === null) {
    db.delete(splitSchedule)
      .where(and(eq(splitSchedule.splitId, splitId), eq(splitSchedule.weekday, weekday)))
      .run();
    return done();
  }
  const day = db.select().from(splitDays).where(eq(splitDays.id, splitDayId)).get();
  if (!day || day.splitId !== splitId) return fail('That day isn’t part of this split.');
  db.insert(splitSchedule)
    .values({ splitId, weekday, splitDayId })
    .onConflictDoUpdate({ target: [splitSchedule.splitId, splitSchedule.weekday], set: { splitDayId } })
    .run();
  return done();
}

/** Deletes a split with its days. Workouts done from it stay in the history. */
export function deleteSplit(db: AppDb, id: string): Result {
  db.delete(splits).where(eq(splits.id, id)).run();
  return done();
}

// ---------- Days ----------

const dayIds = (db: AppDb, splitId: string) =>
  db
    .select({ id: splitDays.id })
    .from(splitDays)
    .where(eq(splitDays.splitId, splitId))
    .orderBy(asc(splitDays.orderIndex))
    .all()
    .map((d) => d.id);

/** Adds a day at the end, named "Day N". Returns its id. */
export function addSplitDay(db: AppDb, splitId: string): Result<string> {
  if (!db.select({ id: splits.id }).from(splits).where(eq(splits.id, splitId)).get()) return fail('This split no longer exists.');
  const days = db.select().from(splitDays).where(eq(splitDays.splitId, splitId)).all();
  const names = new Set(days.map((d) => d.name.toLowerCase()));
  let n = days.length + 1;
  while (names.has(`day ${n}`)) n++;
  const id = newId();
  const orderIndex = Math.max(-1, ...days.map((d) => d.orderIndex)) + 1;
  db.insert(splitDays).values({ id, splitId, name: `Day ${n}`, orderIndex }).run();
  return ok(id);
}

export function renameSplitDay(db: AppDb, dayId: string, rawName: string): Result {
  const name = checkName(rawName);
  if (!name.ok) return name;
  db.update(splitDays).set({ name: name.value }).where(eq(splitDays.id, dayId)).run();
  return done();
}

export function moveSplitDay(db: AppDb, dayId: string, direction: Direction): Result {
  const day = db.select().from(splitDays).where(eq(splitDays.id, dayId)).get();
  if (!day) return fail('This day no longer exists.');
  const order = moveInOrder(dayIds(db, day.splitId), dayId, direction);
  if (!order) return done(); // already at that end
  db.transaction((tx) => {
    order.forEach((id, orderIndex) => tx.update(splitDays).set({ orderIndex }).where(eq(splitDays.id, id)).run());
  });
  return done();
}

/** Deletes a day, its exercises and its weekdays. Workouts done from it stay. */
export function deleteSplitDay(db: AppDb, dayId: string): Result {
  db.delete(splitDays).where(eq(splitDays.id, dayId)).run();
  return done();
}

// ---------- Exercises in a day ----------

export function addExerciseToDay(db: AppDb, dayId: string, exerciseId: string): Result<string> {
  if (!db.select({ id: splitDays.id }).from(splitDays).where(eq(splitDays.id, dayId)).get()) return fail('This day no longer exists.');
  const exercise = db.select({ name: exercises.name }).from(exercises).where(eq(exercises.id, exerciseId)).get();
  if (!exercise) return fail('That exercise no longer exists.');
  const duplicate = db
    .select({ id: splitDayExercises.id })
    .from(splitDayExercises)
    .where(and(eq(splitDayExercises.splitDayId, dayId), eq(splitDayExercises.exerciseId, exerciseId)))
    .get();
  if (duplicate) return fail(`${exercise.name} is already in this day.`);

  const last = db
    .select({ n: max(splitDayExercises.orderIndex) })
    .from(splitDayExercises)
    .where(eq(splitDayExercises.splitDayId, dayId))
    .get();
  const id = newId();
  db.insert(splitDayExercises)
    .values({ id, splitDayId: dayId, exerciseId, orderIndex: (last?.n ?? -1) + 1, targetSets: DEFAULT_TARGET_SETS })
    .run();
  return ok(id);
}

export function setTargetSets(db: AppDb, itemId: string, targetSets: number): Result {
  if (!Number.isInteger(targetSets) || targetSets < 1 || targetSets > MAX_TARGET_SETS) {
    return fail(`Target sets must be between 1 and ${MAX_TARGET_SETS}.`);
  }
  db.update(splitDayExercises).set({ targetSets }).where(eq(splitDayExercises.id, itemId)).run();
  return done();
}

export function moveDayExercise(db: AppDb, itemId: string, direction: Direction): Result {
  const item = db.select().from(splitDayExercises).where(eq(splitDayExercises.id, itemId)).get();
  if (!item) return fail('This exercise is no longer in the day.');
  const ids = db
    .select({ id: splitDayExercises.id })
    .from(splitDayExercises)
    .where(eq(splitDayExercises.splitDayId, item.splitDayId))
    .orderBy(asc(splitDayExercises.orderIndex))
    .all()
    .map((r) => r.id);
  const order = moveInOrder(ids, itemId, direction);
  if (!order) return done();
  db.transaction((tx) => {
    order.forEach((id, orderIndex) =>
      tx.update(splitDayExercises).set({ orderIndex }).where(eq(splitDayExercises.id, id)).run(),
    );
  });
  return done();
}

export function removeExerciseFromDay(db: AppDb, itemId: string): Result {
  db.delete(splitDayExercises).where(eq(splitDayExercises.id, itemId)).run();
  return done();
}
