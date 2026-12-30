import { router } from 'expo-router';

import { ExercisePicker } from '@/components/exercise-picker';
import { routes } from '@/routes';

/** All exercises, by muscle group or as one searchable list. Tapping one opens its page. */
export default function ExercisesScreen() {
  return (
    <ExercisePicker
      onPick={(exercise) => router.push(routes.exercise(exercise.id))}
      onOpenMuscle={(muscle) => router.push(routes.exercisesByMuscle(muscle))}
      onNew={() => router.push(routes.newExercise())}
      canShowArchived
    />
  );
}
