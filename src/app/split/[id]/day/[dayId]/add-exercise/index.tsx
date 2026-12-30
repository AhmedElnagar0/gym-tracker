import { router, Stack, useLocalSearchParams } from 'expo-router';

import { ExercisePicker } from '@/components/exercise-picker';
import { routes } from '@/routes';
import { addExerciseToDayAndReturn } from '@/split-flow';

/** Pick an exercise for a split day, by muscle group or from the full list, or create a new one. */
export default function AddSplitExerciseScreen() {
  const { id, dayId } = useLocalSearchParams<{ id: string; dayId: string }>();
  return (
    <>
      <Stack.Screen options={{ title: 'Add exercise' }} />
      <ExercisePicker
        onPick={(exercise) => addExerciseToDayAndReturn(id, dayId, exercise.id)}
        onOpenMuscle={(muscle) => router.push(routes.addSplitDayExerciseByMuscle(id, dayId, muscle))}
        onNew={() => router.push(routes.newExercise({ splitDay: { splitId: id, dayId } }))}
      />
    </>
  );
}
