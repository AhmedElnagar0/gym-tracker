import type { Href } from 'expo-router';

import type { MuscleGroup } from '@/domain/constants';

// Every in-app link is built here, so a path typo can only happen in one place.
// (Expo Router's experimental typed routes are off: on Windows its generator listed
// every file under src/ as a route and broke type-checking.)

export const routes = {
  backup: (): Href => '/backup',
  /** `muscle` preselects the muscle group. With `splitDay` or `workoutId`, the new exercise is also added there. */
  newExercise: (
    from: { muscle?: MuscleGroup; splitDay?: { splitId: string; dayId: string }; workoutId?: string } = {},
  ): Href => ({
    pathname: '/exercise/new',
    params: { ...(from.muscle ? { muscle: from.muscle } : {}), ...from.splitDay, ...(from.workoutId ? { workoutId: from.workoutId } : {}) },
  }),
  exercisesByMuscle: (muscle: MuscleGroup): Href => ({ pathname: '/exercise/muscle/[muscle]', params: { muscle } }),
  newVariant: (parentId: string): Href => ({ pathname: '/exercise/new', params: { parentId } }),
  exercise: (id: string): Href => ({ pathname: '/exercise/[id]', params: { id } }),
  editExercise: (id: string): Href => ({ pathname: '/exercise/[id]/edit', params: { id } }),
  exercisePhoto: (id: string): Href => ({ pathname: '/exercise/[id]/photo', params: { id } }),
  workout: (id: string): Href => ({ pathname: '/workout/[id]', params: { id } }),
  addExerciseToWorkout: (workoutId: string): Href => ({ pathname: '/workout/[id]/add-exercise', params: { id: workoutId } }),
  addExerciseByMuscle: (workoutId: string, muscle: MuscleGroup): Href => ({
    pathname: '/workout/[id]/add-exercise/[muscle]',
    params: { id: workoutId, muscle },
  }),
  workoutExercise: (workoutId: string, workoutExerciseId: string): Href => ({
    pathname: '/workout/[id]/exercise/[weId]',
    params: { id: workoutId, weId: workoutExerciseId },
  }),
  newSplit: (): Href => '/split/new',
  split: (id: string): Href => ({ pathname: '/split/[id]', params: { id } }),
  splitDay: (splitId: string, dayId: string): Href => ({ pathname: '/split/[id]/day/[dayId]', params: { id: splitId, dayId } }),
  addExerciseToSplitDay: (splitId: string, dayId: string): Href => ({
    pathname: '/split/[id]/day/[dayId]/add-exercise',
    params: { id: splitId, dayId },
  }),
  addSplitDayExerciseByMuscle: (splitId: string, dayId: string, muscle: MuscleGroup): Href => ({
    pathname: '/split/[id]/day/[dayId]/add-exercise/[muscle]',
    params: { id: splitId, dayId, muscle },
  }),
};
