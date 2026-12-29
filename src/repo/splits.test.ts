import { eq } from 'drizzle-orm';

import { exercises, splits, splitSchedule, workouts } from '@/db/schema';
import { BENCH_PRESS, DEADLIFT, DIPS, PEC_DECK } from '@/db/seed-data';
import type { AppDb } from '@/db/types';
import { SPLIT_TEMPLATES } from '@/domain/split-templates';
import { createTestDb } from '@/test-utils/test-db';

import { deleteExercise, setArchived } from './exercises';
import type { Result } from './result';
import {
  addExerciseToDay,
  addSplitDay,
  createSplit,
  createSplitFromTemplate,
  deleteSplit,
  deleteSplitDay,
  getActiveSplit,
  getSplit,
  getSplitDay,
  listSplits,
  moveDayExercise,
  moveSplitDay,
  removeExerciseFromDay,
  renameSplit,
  renameSplitDay,
  setScheduleMode,
  setSplitActive,
  setTargetSets,
  setWeekday,
} from './splits';

jest.mock('@/db/ids', () => ({
  newId: () => jest.requireActual<typeof import('crypto')>('crypto').randomUUID(),
}));

const PPL = SPLIT_TEMPLATES[0];

function value<T>(result: Result<T>): T {
  if (!result.ok) throw new Error(result.error);
  return result.value;
}

let db: AppDb;
beforeEach(async () => {
  db = await createTestDb({ seed: true });
});

const dayNames = (id: string) => getSplit(db, id)!.days.map((d) => d.day.name);
const itemNames = (dayId: string) => getSplitDay(db, dayId)!.items.map((i) => i.exercise.name);

describe('templates', () => {
  it('copies the days and exercises in order with their targets', () => {
    const { id, skipped } = value(createSplitFromTemplate(db, PPL));
    expect(skipped).toEqual([]);
    const detail = getSplit(db, id)!;
    expect(detail.split).toMatchObject({ name: PPL.name, scheduleMode: 'rotation', isActive: true });
    expect(
      detail.days.map((d) => ({
        name: d.day.name,
        exercises: d.items.map((i) => ({ exerciseId: i.exercise.id, name: i.exercise.name, targetSets: i.item.targetSets })),
      })),
    ).toEqual(PPL.days);
  });

  it('editing one copy changes neither the template nor another copy', () => {
    const before = JSON.stringify(PPL);
    const a = value(createSplitFromTemplate(db, PPL)).id;
    const b = value(createSplitFromTemplate(db, PPL)).id;
    const day = getSplit(db, a)!.days[0];
    value(setTargetSets(db, day.items[0].item.id, 9));
    value(renameSplitDay(db, day.day.id, 'Mine'));
    value(removeExerciseFromDay(db, day.items[1].item.id));
    expect(JSON.stringify(PPL)).toBe(before);
    expect(getSplit(db, b)!.days[0].day.name).toBe('Push A');
    expect(getSplit(db, b)!.days[0].items).toHaveLength(5);
    expect(getSplit(db, b)!.split.name).toBe(`${PPL.name} 2`);
  });

  it('skips exercises that were deleted or archived, and says which', () => {
    value(deleteExercise(db, PEC_DECK.id!));
    value(setArchived(db, DIPS.id!, true));
    const { id, skipped } = value(createSplitFromTemplate(db, PPL));
    expect(skipped.sort()).toEqual(['Dips', 'Pec Deck']);
    expect(itemNames(getSplit(db, id)!.days[0].day.id)).not.toContain('Pec Deck');
  });
});

describe('splits', () => {
  it('needs a name', () => {
    expect(createSplit(db, '   ').ok).toBe(false);
    const id = value(createSplit(db, '  My   split '));
    expect(getSplit(db, id)!.split.name).toBe('My split');
    expect(renameSplit(db, id, '').ok).toBe(false);
    value(renameSplit(db, id, 'Other'));
    expect(getSplit(db, id)!.split.name).toBe('Other');
  });

  it('activates only the first automatically, and keeps at most one active', () => {
    const a = value(createSplit(db, 'A'));
    const b = value(createSplit(db, 'B'));
    expect(getActiveSplit(db)?.split.id).toBe(a);
    value(setSplitActive(db, b, true));
    expect(db.select().from(splits).where(eq(splits.isActive, true)).all().map((s) => s.id)).toEqual([b]);
    expect(listSplits(db).map((s) => s.split.name)).toEqual(['B', 'A']);
    value(setSplitActive(db, b, false));
    expect(getActiveSplit(db)).toBeUndefined();
    expect(setSplitActive(db, 'nope', true).ok).toBe(false);
  });

  it('deleting one keeps the workouts done from it', () => {
    const id = value(createSplitFromTemplate(db, PPL)).id;
    const dayId = getSplit(db, id)!.days[0].day.id;
    db.insert(workouts).values({ id: 'w', startedAt: 1, endedAt: 2, splitDayId: dayId }).run();
    value(deleteSplit(db, id));
    expect(listSplits(db)).toEqual([]);
    expect(db.select().from(workouts).get()).toMatchObject({ id: 'w', splitDayId: null });
    expect(db.select().from(exercises).all()).toHaveLength(32);
  });
});

describe('days', () => {
  it('adds, renames, moves and deletes', () => {
    const id = value(createSplit(db, 'S'));
    const one = value(addSplitDay(db, id));
    const two = value(addSplitDay(db, id));
    const three = value(addSplitDay(db, id));
    expect(dayNames(id)).toEqual(['Day 1', 'Day 2', 'Day 3']);
    value(moveSplitDay(db, three, 'up'));
    expect(dayNames(id)).toEqual(['Day 1', 'Day 3', 'Day 2']);
    value(moveSplitDay(db, one, 'up')); // already first
    expect(dayNames(id)).toEqual(['Day 1', 'Day 3', 'Day 2']);
    value(deleteSplitDay(db, one));
    value(renameSplitDay(db, two, 'Legs'));
    value(addSplitDay(db, id));
    expect(dayNames(id)).toEqual(['Day 3', 'Legs', 'Day 4']);
  });
});

describe('exercises in a day', () => {
  let dayId: string;
  beforeEach(() => {
    dayId = value(addSplitDay(db, value(createSplit(db, 'S'))));
  });

  it('adds with 3 target sets, once only', () => {
    value(addExerciseToDay(db, dayId, BENCH_PRESS.id!));
    expect(getSplitDay(db, dayId)!.items[0].item.targetSets).toBe(3);
    expect(addExerciseToDay(db, dayId, BENCH_PRESS.id!)).toMatchObject({ ok: false, error: 'Bench Press is already in this day.' });
    expect(addExerciseToDay(db, dayId, 'nope').ok).toBe(false);
    expect(addExerciseToDay(db, 'nope', BENCH_PRESS.id!).ok).toBe(false);
  });

  it('reorders and removes', () => {
    const bench = value(addExerciseToDay(db, dayId, BENCH_PRESS.id!));
    value(addExerciseToDay(db, dayId, DEADLIFT.id!));
    value(addExerciseToDay(db, dayId, DIPS.id!));
    value(moveDayExercise(db, bench, 'down'));
    expect(itemNames(dayId)).toEqual(['Deadlift', 'Bench Press', 'Dips']);
    value(removeExerciseFromDay(db, bench));
    value(addExerciseToDay(db, dayId, BENCH_PRESS.id!));
    expect(itemNames(dayId)).toEqual(['Deadlift', 'Dips', 'Bench Press']);
  });

  it('limits target sets', () => {
    const item = value(addExerciseToDay(db, dayId, BENCH_PRESS.id!));
    for (const bad of [0, 21, 2.5]) expect(setTargetSets(db, item, bad).ok).toBe(false);
    value(setTargetSets(db, item, 5));
    expect(getSplitDay(db, dayId)!.items[0].item.targetSets).toBe(5);
  });

  it('blocks deleting an exercise the split uses', () => {
    value(addExerciseToDay(db, dayId, PEC_DECK.id!));
    expect(deleteExercise(db, PEC_DECK.id!)).toMatchObject({ ok: false });
  });
});

describe('weekday schedule', () => {
  it('maps, remaps and clears weekdays', () => {
    const id = value(createSplit(db, 'S'));
    const a = value(addSplitDay(db, id));
    const b = value(addSplitDay(db, id));
    value(setScheduleMode(db, id, 'weekday'));
    for (const d of [0, 2, 4]) value(setWeekday(db, id, d, a));
    value(setWeekday(db, id, 2, b));
    value(setWeekday(db, id, 4, null));
    expect([...getSplit(db, id)!.schedule]).toEqual([
      [0, a],
      [2, b],
    ]);
    value(deleteSplitDay(db, a));
    expect([...getSplit(db, id)!.schedule]).toEqual([[2, b]]);
  });

  it('rejects another split’s day and unknown weekdays', () => {
    const id = value(createSplit(db, 'S'));
    const other = value(addSplitDay(db, value(createSplit(db, 'T'))));
    expect(setWeekday(db, id, 0, other).ok).toBe(false);
    expect(setWeekday(db, id, 7, null).ok).toBe(false);
    expect(db.select().from(splitSchedule).all()).toEqual([]);
  });
});
