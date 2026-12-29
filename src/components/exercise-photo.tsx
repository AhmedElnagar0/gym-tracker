import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Alert, Linking, Pressable, StyleSheet, Text, View } from 'react-native';

import { db } from '@/db/client';
import type { Exercise } from '@/db/schema';
import { effectivePhoto } from '@/domain/photos';
import { useColors } from '@/hooks/use-colors';
import { photoUri, removePhoto, savePhoto } from '@/repo/photos';
import { routes } from '@/routes';
import { fontSize, spacing } from '@/theme';

import { Button } from './ui/button';

/** A small square photo for lists. Shows nothing when there is no photo. */
export function ExerciseThumb({ fileName }: { fileName: string | null | undefined }) {
  const uri = photoUri(fileName);
  if (!uri) return null;
  return <Image source={{ uri }} style={styles.thumb} contentFit="cover" recyclingKey={uri} accessible={false} />;
}

/** The photo at full width; tap for full screen. Shows nothing when there is no photo. */
export function LargePhoto({ exerciseId, name, fileName }: { exerciseId: string; name: string; fileName: string | null }) {
  const uri = photoUri(fileName);
  if (!uri) return null;
  return (
    <Pressable
      accessibilityRole="imagebutton"
      accessibilityLabel={`Photo of ${name}. Tap for full screen.`}
      onPress={() => router.push(routes.exercisePhoto(exerciseId))}>
      <Image source={{ uri }} style={styles.large} contentFit="cover" />
    </Pressable>
  );
}

const PICKER_OPTIONS: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 1 };

/** The exercise page's photo with buttons to take, choose, replace or delete it. */
export function ExercisePhotoEditor({ exercise, parent }: { exercise: Exercise; parent: Exercise | undefined }) {
  const c = useColors();
  const [busy, setBusy] = useState(false);
  const hasOwn = exercise.photoFile !== null;
  const fileName = effectivePhoto(exercise, parent);

  const pick = async (source: 'camera' | 'library') => {
    try {
      if (source === 'camera') {
        const permission = await ImagePicker.requestCameraPermissionsAsync();
        if (!permission.granted) {
          Alert.alert('No camera access', 'Allow the camera for Expo Go in the iPhone’s Settings to take photos.', [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Open Settings', onPress: () => void Linking.openSettings() },
          ]);
          return;
        }
      }
      const picked =
        source === 'camera'
          ? await ImagePicker.launchCameraAsync(PICKER_OPTIONS)
          : await ImagePicker.launchImageLibraryAsync(PICKER_OPTIONS);
      if (picked.canceled) return;
      setBusy(true);
      const result = await savePhoto(db, exercise.id, picked.assets[0]);
      if (!result.ok) Alert.alert('Photo not saved', result.error);
    } catch (e) {
      Alert.alert('Photo not saved', e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const onChange = () => {
    Alert.alert(hasOwn ? 'Replace photo' : 'Add photo', undefined, [
      { text: 'Take photo', onPress: () => void pick('camera') },
      { text: 'Choose from library', onPress: () => void pick('library') },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  const onDelete = () => {
    Alert.alert('Delete this photo?', 'This can’t be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          const result = removePhoto(db, exercise.id);
          if (!result.ok) Alert.alert('Not deleted', result.error);
        },
      },
    ]);
  };

  return (
    <View style={styles.editor}>
      <LargePhoto exerciseId={exercise.id} name={exercise.name} fileName={fileName} />
      {!hasOwn && fileName && parent ? (
        <Text style={[styles.note, { color: c.textMuted }]}>Photo from {parent.name}.</Text>
      ) : null}
      {busy ? (
        <View style={styles.busy}>
          <ActivityIndicator />
          <Text style={[styles.note, { color: c.textMuted }]}>Saving photo…</Text>
        </View>
      ) : null}
      <Button title={hasOwn ? 'Replace photo' : 'Add photo'} variant="secondary" onPress={onChange} disabled={busy} />
      {hasOwn ? <Button title="Delete photo" variant="danger" onPress={onDelete} disabled={busy} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  thumb: { width: 44, height: 44, borderRadius: 8 },
  large: { width: '100%', aspectRatio: 16 / 9, borderRadius: 12 },
  editor: { gap: spacing.sm },
  note: { fontSize: fontSize.small },
  busy: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
});
