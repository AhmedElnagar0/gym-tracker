import { router, Stack, useLocalSearchParams } from 'expo-router';

import { ExerciseForm } from '@/components/exercise-form';
import { Notice } from '@/components/ui/notice';
import { Screen } from '@/components/ui/screen';
import { db } from '@/db/client';
import { isMuscleGroup } from '@/domain/constants';
import { createExercise, createVariant, getExercise } from '@/repo/exercises';
import { addExerciseToDayAndReturn } from '@/split-flow';
import { addExerciseAndOpen } from '@/workout-flow';

/**
 * New exercise, or with ?parentId=… a new variant of that exercise. ?muscle=… preselects
 * the muscle group; ?splitId=…&dayId=… also adds the new exercise to that split day, and
 * ?workoutId=… adds it to that workout and opens its logging screen.
 */
export default function NewExerciseScreen() {
  const { parentId, muscle, splitId, dayId, workoutId } = useLocalSearchParams<{
    parentId?: string;
    muscle?: string;
    splitId?: string;
    dayId?: string;
    workoutId?: string;
  }>();
  /** Adds the new exercise to where it was created from. False if there is no such place, or it failed. */
  const addToSource = (exerciseId: string): boolean => {
    if (splitId && dayId) return addExerciseToDayAndReturn(splitId, dayId, exerciseId);
    if (workoutId) return addExerciseAndOpen(workoutId, exerciseId);
    return false;
  };
  const createLabel = dayId ? 'Create and add to day' : workoutId ? 'Create and add to workout' : 'Create exercise';
  const parent = parentId ? getExercise(db, parentId) : undefined;

  if (parentId && !parent) {
    return (
      <Screen>
        <Stack.Screen options={{ title: 'New variant' }} />
        <Notice title="Parent exercise not found" body="It may have been deleted." />
      </Screen>
    );
  }

  return (
    <Screen>
      <Stack.Screen options={{ title: parent ? `New variant` : 'New exercise' }} />
      <ExerciseForm
        mode={parent ? { kind: 'variant', parent } : { kind: 'create', muscleGroup: isMuscleGroup(muscle) ? muscle : undefined }}
        submitLabel={parent ? `Add variant of ${parent.name}` : createLabel}
        onSubmit={(draft) => {
          const result = parent ? createVariant(db, parent.id, draft) : createExercise(db, draft);
          if (result.ok) {
            // If it can't be added there, it still exists: go back to the picker.
            if (!addToSource(result.value)) router.back();
          }
          return result;
        }}
      />
    </Screen>
  );
}
