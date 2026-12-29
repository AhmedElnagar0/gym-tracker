import { router } from 'expo-router';
import { Alert } from 'react-native';

import { db } from '@/db/client';
import { addExerciseToDay } from '@/repo/splits';
import { routes } from '@/routes';

/** Adds an exercise to a split day and returns to that day (closing the picker screens). */
export function addExerciseToDayAndReturn(splitId: string, dayId: string, exerciseId: string): void {
  const result = addExerciseToDay(db, dayId, exerciseId);
  if (!result.ok) {
    Alert.alert('Not added', result.error);
    return;
  }
  router.dismissTo(routes.splitDay(splitId, dayId));
}
