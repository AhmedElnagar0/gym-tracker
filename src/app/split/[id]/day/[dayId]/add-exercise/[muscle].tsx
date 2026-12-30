import { router, Stack, useLocalSearchParams } from 'expo-router';

import { MuscleExercisesList } from '@/components/exercise-picker';
import { Notice } from '@/components/ui/notice';
import { Screen } from '@/components/ui/screen';
import { isMuscleGroup, MUSCLE_GROUP_LABELS } from '@/domain/constants';
import { routes } from '@/routes';
import { addExerciseToDayAndReturn } from '@/split-flow';

/** One muscle group's exercises; tapping one adds it to the split day. */
export default function AddSplitExerciseByMuscleScreen() {
  const { id, dayId, muscle } = useLocalSearchParams<{ id: string; dayId: string; muscle: string }>();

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
        onPick={(exercise) => addExerciseToDayAndReturn(id, dayId, exercise.id)}
        onNew={() => router.push(routes.newExercise({ muscle, splitDay: { splitId: id, dayId } }))}
      />
    </>
  );
}
