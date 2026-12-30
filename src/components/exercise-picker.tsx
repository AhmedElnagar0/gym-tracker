import Ionicons from '@expo/vector-icons/Ionicons';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, SectionList, StyleSheet, Switch, Text, TextInput, View } from 'react-native';

import { db } from '@/db/client';
import type { Exercise } from '@/db/schema';
import type { MuscleGroup } from '@/domain/constants';
import { buildCatalogue, muscleGroupList } from '@/domain/grouping';
import { photoMap } from '@/domain/photos';
import { useColors } from '@/hooks/use-colors';
import { catalogueQuery } from '@/repo/exercises';
import { fontSize, spacing, TAP_TARGET } from '@/theme';

import { ExerciseRow } from './exercise-row';
import { Button } from './ui/button';
import { dismissKeyboardOnScroll } from './ui/keyboard';
import { Notice } from './ui/notice';
import { Segmented } from './ui/segmented';

// Finding an exercise: to open it (Exercises tab) or to add it (to a workout or to a
// split day). Two ways in:
// "By muscle" lists the muscle groups, and tapping one opens a screen with just its
// exercises; "All exercises" is the full grouped list with search.

type Mode = 'muscle' | 'all';
const MODES = [
  { value: 'muscle', label: 'By muscle' },
  { value: 'all', label: 'All exercises' },
] as const;

const emptyBody = (canAdd: boolean) => (canAdd ? 'Add one with “New exercise”.' : 'Add some on the Exercises tab.');

/**
 * The screen's body: the switch plus whichever list is selected. With `onNew` there is a
 * "New exercise" button; with `canShowArchived` the full list can include archived ones.
 */
export function ExercisePicker({
  onPick,
  onOpenMuscle,
  onNew,
  canShowArchived = false,
}: {
  onPick: (exercise: Exercise) => void;
  onOpenMuscle: (muscle: MuscleGroup) => void;
  onNew?: () => void;
  canShowArchived?: boolean;
}) {
  const c = useColors();
  const [mode, setMode] = useState<Mode>('muscle');
  return (
    <View style={[styles.flex, { backgroundColor: c.background }]}>
      <View style={styles.switch}>
        <Segmented options={MODES} value={mode} onChange={setMode} />
        {onNew ? <Button title="New exercise" onPress={onNew} /> : null}
      </View>
      {mode === 'muscle' ? (
        <MuscleGroupList onOpen={onOpenMuscle} canAdd={onNew !== undefined} />
      ) : (
        <AllExercisesList onPick={onPick} canAdd={onNew !== undefined} canShowArchived={canShowArchived} />
      )}
    </View>
  );
}

/** Just the main muscle groups that have exercises, with how many each has. */
function MuscleGroupList({ onOpen, canAdd }: { onOpen: (muscle: MuscleGroup) => void; canAdd: boolean }) {
  const c = useColors();
  const { data, updatedAt, error } = useLiveQuery(catalogueQuery(db));
  const groups = useMemo(() => muscleGroupList(data), [data]);
  return (
    <FlatList
      data={updatedAt ? groups : []}
      keyExtractor={(g) => g.muscle}
      contentContainerStyle={styles.list}
      ListEmptyComponent={
        error ? (
          <Notice title="Couldn’t load exercises" body={error.message} />
        ) : updatedAt ? (
          <Notice title="No exercises" body={emptyBody(canAdd)} />
        ) : undefined
      }
      renderItem={({ item }) => (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${item.title}, ${item.count} exercises`}
          onPress={() => onOpen(item.muscle)}
          style={({ pressed }) => [styles.muscleRow, { backgroundColor: pressed ? c.border : c.surface }]}>
          <Text style={[styles.muscleTitle, { color: c.text }]}>{item.title}</Text>
          <Text style={[styles.muscleCount, { color: c.textMuted }]}>{item.count}</Text>
          <Ionicons name="chevron-forward" size={20} color={c.textMuted} />
        </Pressable>
      )}
    />
  );
}

/** One muscle group's exercises: compound then isolation, variants under their parent. */
export function MuscleExercisesList({
  muscle,
  onPick,
  onNew,
}: {
  muscle: MuscleGroup;
  onPick: (exercise: Exercise) => void;
  onNew?: () => void;
}) {
  const c = useColors();
  const { data, updatedAt } = useLiveQuery(catalogueQuery(db));
  const rows = useMemo(
    () => buildCatalogue(data.filter((e) => e.muscleGroup === muscle))[0]?.data ?? [],
    [data, muscle],
  );
  const photos = useMemo(() => photoMap(data), [data]);
  return (
    <FlatList
      style={{ backgroundColor: c.background }}
      data={updatedAt ? rows : []}
      keyExtractor={(row) => row.key}
      contentInsetAdjustmentBehavior="automatic"
      ListHeaderComponent={
        onNew ? (
          <View style={styles.header}>
            <Button title="New exercise" onPress={onNew} />
          </View>
        ) : undefined
      }
      ListEmptyComponent={
        updatedAt ? (
          <View style={styles.empty}>
            <Notice title="No exercises here" body={emptyBody(onNew !== undefined)} />
          </View>
        ) : undefined
      }
      renderItem={({ item }) =>
        item.kind === 'mechanic' ? (
          <Text style={[styles.mechanic, { color: c.textMuted }]}>{item.title}</Text>
        ) : (
          <ExerciseRow
            exercise={item.exercise}
            isVariant={item.isVariant}
            photoFile={photos.get(item.exercise.id)}
            onPress={() => onPick(item.exercise)}
          />
        )
      }
    />
  );
}

/** Every exercise under its muscle group, with search. Archived ones only on request. */
function AllExercisesList({
  onPick,
  canAdd,
  canShowArchived,
}: {
  onPick: (exercise: Exercise) => void;
  canAdd: boolean;
  canShowArchived: boolean;
}) {
  const c = useColors();
  const [query, setQuery] = useState('');
  const [showArchived, setShowArchived] = useState(false);
  const { data, updatedAt, error } = useLiveQuery(catalogueQuery(db));
  const sections = useMemo(
    () => buildCatalogue(data, { query, includeArchived: showArchived }),
    [data, query, showArchived],
  );
  const photos = useMemo(() => photoMap(data), [data]);

  return (
    <SectionList
      style={{ backgroundColor: c.background }}
      sections={updatedAt ? sections : []}
      keyExtractor={(row) => row.key}
      {...dismissKeyboardOnScroll}
      ListHeaderComponent={
        <View style={styles.header}>
          <TextInput
            style={[styles.search, { color: c.text, backgroundColor: c.surface }]}
            value={query}
            onChangeText={setQuery}
            placeholder="Search exercises"
            placeholderTextColor={c.textMuted}
            clearButtonMode="while-editing"
            autoCorrect={false}
            returnKeyType="search"
          />
          {canShowArchived ? (
            <View style={styles.archivedRow}>
              <Text style={[styles.archivedLabel, { color: c.text }]}>Show archived</Text>
              <Switch accessibilityLabel="Show archived" value={showArchived} onValueChange={setShowArchived} />
            </View>
          ) : null}
          {error ? <Notice title="Couldn’t load exercises" body={error.message} /> : null}
          {updatedAt && sections.length === 0 ? (
            <Notice title={query ? 'No matches' : 'No exercises'} body={emptyBody(canAdd)} />
          ) : null}
        </View>
      }
      renderSectionHeader={({ section }) => (
        <Text style={[styles.section, { color: c.text, backgroundColor: c.background }]}>{section.title}</Text>
      )}
      renderItem={({ item }) =>
        item.kind === 'mechanic' ? (
          <Text style={[styles.mechanic, { color: c.textMuted }]}>{item.title}</Text>
        ) : (
          <ExerciseRow
            exercise={item.exercise}
            isVariant={item.isVariant}
            photoFile={photos.get(item.exercise.id)}
            onPress={() => onPick(item.exercise)}
          />
        )
      }
    />
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  switch: { paddingHorizontal: spacing.md, paddingTop: spacing.md, gap: spacing.md },
  empty: { paddingHorizontal: spacing.md },
  archivedRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  archivedLabel: { fontSize: fontSize.body },
  list: { padding: spacing.md, gap: spacing.sm },
  muscleRow: {
    minHeight: TAP_TARGET + 8,
    borderRadius: 12,
    paddingHorizontal: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  muscleTitle: { flex: 1, fontSize: fontSize.large, fontWeight: '700' },
  muscleCount: { fontSize: fontSize.body, fontVariant: ['tabular-nums'] },
  header: { padding: spacing.md, gap: spacing.md },
  search: { minHeight: TAP_TARGET - 8, borderRadius: 12, paddingHorizontal: spacing.md, fontSize: fontSize.body },
  section: { fontSize: fontSize.large, fontWeight: '700', paddingHorizontal: spacing.md, paddingTop: spacing.md },
  mechanic: {
    fontSize: fontSize.small,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
  },
});
