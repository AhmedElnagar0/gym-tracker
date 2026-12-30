import { router, Stack, useLocalSearchParams } from 'expo-router';

import { MuscleExercisesList } from '@/components/exercise-picker';
import { Notice } from '@/components/ui/notice';
import { Screen } from '@/components/ui/screen';
import { isMuscleGroup, MUSCLE_GROUP_LABELS } from '@/domain/constants';
import { routes } from '@/routes';

/** One muscle group's exercises, opened from the Exercises tab. Tapping one opens its page. */
export default function ExercisesByMuscleScreen() {
  const { muscle } = useLocalSearchParams<{ muscle: string }>();

  if (!isMuscleGroup(muscle)) {
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Exercises' }} />
        <Notice title="Unknown muscle group" body={String(muscle)} />
      </Screen>
    );
  }

  return (
    <>
      <Stack.Screen options={{ title: MUSCLE_GROUP_LABELS[muscle] }} />
      <MuscleExercisesList
        muscle={muscle}
        onPick={(exercise) => router.push(routes.exercise(exercise.id))}
        onNew={() => router.push(routes.newExercise({ muscle }))}
      />
    </>
  );
}
