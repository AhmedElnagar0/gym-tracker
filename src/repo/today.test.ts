import { workouts } from '@/db/schema';
import type { AppDb } from '@/db/types';
import { SPLIT_TEMPLATES } from '@/domain/split-templates';
import { toUnix } from '@/domain/time';
import { createTestDb } from '@/test-utils/test-db';

import { listFinishedWorkouts } from './history';
import type { Result } from './result';
import { addSet } from './sets';
import {
  createSplit,
  createSplitFromTemplate,
  deleteSplitDay,
  getSplit,
  removeExerciseFromDay,
  setScheduleMode,
  setSplitActive,
  setTargetSets,
  setWeekday,
} from './splits';
import { getTodayPlan, startWorkoutFromDay } from './today';
import { listWorkoutExercises } from './workout-exercises';
import { deleteWorkout, finishWorkout, getWorkoutDayName, startWorkout } from './workouts';

jest.mock('@/db/ids', () => ({
  newId: () => jest.requireActual<typeof import('crypto')>('crypto').randomUUID(),
}));

function value<T>(result: Result<T>): T {
  if (!result.ok) throw new Error(result.error);
  return result.value;
}

const at = (day: number, hour = 18) => toUnix(new Date(2026, 11, day, hour)); // Dec 2026; the 28th is a Monday

let db: AppDb;
let splitId: string;
const dayId = (name: string) => getSplit(db, splitId)!.days.find((d) => d.day.name === name)!.day.id;
const finished = (id: string, name: string, startedAt: number) =>
  db.insert(workouts).values({ id, startedAt, endedAt: startedAt + 3600, splitDayId: dayId(name) }).run();
const suggestion = (now = at(30)) => getTodayPlan(db, now)?.suggested?.day.name ?? null;

beforeEach(async () => {
  db = await createTestDb({ seed: true });
  splitId = value(createSplitFromTemplate(db, SPLIT_TEMPLATES[0])).id;
});

describe('rotation', () => {
  it('suggests the day after the last one finished', () => {
    expect(suggestion()).toBe('Push A');
    finished('w1', 'Push A', at(20));
    expect(suggestion()).toBe('Pull A');
    finished('w2', 'Legs B', at(22));
    expect(suggestion()).toBe('Push A');
  });

  it('follows what was actually done, and moves back when that is deleted', () => {
    finished('w1', 'Push A', at(20));
    finished('w2', 'Legs A', at(22));
    expect(suggestion()).toBe('Push B');
    value(deleteWorkout(db, 'w2'));
    expect(suggestion()).toBe('Pull A');
  });

  it('ignores unfinished workouts, other splits and empty workouts', () => {
    finished('w1', 'Push A', at(20));
    db.insert(workouts).values({ id: 'free', startedAt: at(21), endedAt: at(21, 19) }).run();
    const other = value(createSplitFromTemplate(db, SPLIT_TEMPLATES[1])).id;
    db.insert(workouts)
      .values({ id: 'other', startedAt: at(22), endedAt: at(22, 19), splitDayId: getSplit(db, other)!.days[2].day.id })
      .run();
    value(startWorkoutFromDay(db, dayId('Legs A')));
    expect(suggestion()).toBe('Pull A');
  });

  it('still suggests something after the last day done was deleted from the split', () => {
    finished('w1', 'Push A', at(20));
    finished('w2', 'Pull A', at(22));
    value(deleteSplitDay(db, dayId('Pull A')));
    expect(suggestion()).toBe('Legs A');
  });

  it('says what was done today', () => {
    finished('w1', 'Push A', at(30, 7));
    expect(getTodayPlan(db, at(30))?.doneToday?.day.name).toBe('Push A');
    expect(getTodayPlan(db, at(31))?.doneToday).toBeNull();
  });
});

describe('weekday mode', () => {
  it('suggests the mapped day, or rest', () => {
    value(setScheduleMode(db, splitId, 'weekday'));
    value(setWeekday(db, splitId, 0, dayId('Push A')));
    value(setWeekday(db, splitId, 6, dayId('Legs B')));
    expect(suggestion(at(28))).toBe('Push A'); // Monday
    expect(suggestion(at(29))).toBeNull(); // Tuesday
    expect(suggestion(at(27))).toBe('Legs B'); // Sunday
  });
});

describe('no suggestion', () => {
  it('without an active split, or without days', () => {
    value(setSplitActive(db, splitId, false));
    expect(getTodayPlan(db)).toBeNull();
    value(createSplit(db, 'Empty'));
    expect(getTodayPlan(db)).toMatchObject({ suggested: null, days: [] });
  });
});

describe('startWorkoutFromDay', () => {
  it('copies the exercises in order with their targets', () => {
    const template = SPLIT_TEMPLATES[0].days[0];
    const id = value(startWorkoutFromDay(db, dayId('Push A')));
    expect(
      listWorkoutExercises(db, id).map((i) => ({
        exerciseId: i.exercise.id,
        name: i.exercise.name,
        targetSets: i.workoutExercise.targetSets,
      })),
    ).toEqual(template.exercises);
    expect(getWorkoutDayName(db, id)).toBe('Push A');
  });

  it('keeps today’s workout separate from the split', () => {
    const id = value(startWorkoutFromDay(db, dayId('Push A')));
    const item = getSplit(db, splitId)!.days[0].items[0].item;
    value(setTargetSets(db, item.id, 9));
    value(removeExerciseFromDay(db, getSplit(db, splitId)!.days[0].items[1].item.id));
    expect(listWorkoutExercises(db, id)).toHaveLength(5);
    expect(listWorkoutExercises(db, id)[0].workoutExercise.targetSets).toBe(4);
  });

  it('refuses while another workout is in progress, or for an unknown day', () => {
    expect(startWorkoutFromDay(db, 'nope').ok).toBe(false);
    value(startWorkout(db));
    expect(startWorkoutFromDay(db, dayId('Push A')).ok).toBe(false);
  });

  it('shows the day in the history', () => {
    const id = value(startWorkoutFromDay(db, dayId('Push A')));
    const first = listWorkoutExercises(db, id)[0];
    value(addSet(db, first.workoutExercise.id, { weight: '60', reps: '8', rpe: null, setType: 'working' }));
    value(finishWorkout(db, id));
    expect(listFinishedWorkouts(db)[0]).toMatchObject({ dayName: 'Push A', setCount: 1 });
  });
});
