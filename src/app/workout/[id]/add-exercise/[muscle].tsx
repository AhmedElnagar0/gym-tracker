import { router, Stack, useLocalSearchParams } from 'expo-router';

import { MuscleExercisesList } from '@/components/exercise-picker';
import { Notice } from '@/components/ui/notice';
import { Screen } from '@/components/ui/screen';
import { isMuscleGroup, MUSCLE_GROUP_LABELS } from '@/domain/constants';
import { routes } from '@/routes';
import { addExerciseAndOpen } from '@/workout-flow';

/** One muscle group's exercises; tapping one adds it to the workout. */
export default function AddExerciseByMuscleScreen() {
  const { id, muscle } = useLocalSearchParams<{ id: string; muscle: string }>();

  if (!isMuscleGroup(muscle)) {
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Add exercise' }} />
        <Notice title="Unknown muscle group" body={String(muscle)} />
      </Screen>
    );
  }

  return (
    <>
      <Stack.Screen options={{ title: MUSCLE_GROUP_LABELS[muscle] }} />
      <MuscleExercisesList
        muscle={muscle}
        onPick={(exercise) => addExerciseAndOpen(id, exercise.id)}
        onNew={() => router.push(routes.newExercise({ muscle, workoutId: id }))}
      />
    </>
  );
}
