import { router, Stack, useLocalSearchParams } from 'expo-router';

import { ExerciseForm } from '@/components/exercise-form';
import { Notice } from '@/components/ui/notice';
import { Screen } from '@/components/ui/screen';
import { db } from '@/db/client';
import { isMuscleGroup } from '@/domain/constants';
import { createExercise, createVariant, getExercise } from '@/repo/exercises';
import { addExerciseToDayAndReturn } from '@/split-flow';

/**
 * New exercise, or with ?parentId=… a new variant of that exercise. ?muscle=… preselects
 * the muscle group; ?splitId=…&dayId=… also adds the new exercise to that split day.
 */
export default function NewExerciseScreen() {
  const { parentId, muscle, splitId, dayId } = useLocalSearchParams<{
    parentId?: string;
    muscle?: string;
    splitId?: string;
    dayId?: string;
  }>();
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
        submitLabel={parent ? `Add variant of ${parent.name}` : dayId ? 'Create and add to day' : 'Create exercise'}
        onSubmit={(draft) => {
          const result = parent ? createVariant(db, parent.id, draft) : createExercise(db, draft);
          if (result.ok) {
            // If it can't be added to the day, it still exists: go back to the picker.
            const added = splitId && dayId ? addExerciseToDayAndReturn(splitId, dayId, result.value) : false;
            if (!added) router.back();
          }
          return result;
        }}
      />
    </Screen>
  );
}
