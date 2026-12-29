import { Image } from 'expo-image';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { Notice } from '@/components/ui/notice';
import { Screen } from '@/components/ui/screen';
import { db } from '@/db/client';
import { effectivePhoto } from '@/domain/photos';
import { useColors } from '@/hooks/use-colors';
import { getExercise } from '@/repo/exercises';
import { photoUri } from '@/repo/photos';

/** An exercise's photo filling the screen. Pinch to zoom. */
export default function ExercisePhotoScreen() {
  const c = useColors();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [size, setSize] = useState({ width: 0, height: 0 });
  const exercise = getExercise(db, id);
  const parent = exercise?.parentId ? getExercise(db, exercise.parentId) : undefined;
  const uri = exercise ? photoUri(effectivePhoto(exercise, parent)) : null;

  if (!exercise || !uri) {
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Photo' }} />
        <Notice title="No photo" body="It may have been deleted." />
      </Screen>
    );
  }

  return (
    <View
      style={[styles.flex, { backgroundColor: c.background }]}
      onLayout={({ nativeEvent: { layout } }) => setSize({ width: layout.width, height: layout.height })}>
      <Stack.Screen options={{ title: exercise.name }} />
      <ScrollView maximumZoomScale={4} centerContent contentContainerStyle={size}>
        <Image source={{ uri }} style={size} contentFit="contain" accessibilityLabel={`Photo of ${exercise.name}`} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({ flex: { flex: 1 } });
