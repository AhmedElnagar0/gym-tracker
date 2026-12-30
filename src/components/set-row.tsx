import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { formatSet, formatWeight, type SetNumbers } from '@/domain/format';
import { isSetDone, SET_TYPE_LABELS } from '@/domain/set-input';
import { useColors } from '@/hooks/use-colors';
import type { LoggedSet } from '@/repo/workout-exercises';
import { fontSize, spacing, TAP_TARGET } from '@/theme';

type LastTime = SetNumbers | undefined;

/** One logged set: "1   60 × 8   RPE 8   Warm-up", with last time's set beneath. Tap to edit.
 * A set without reps yet ("60 × –") is dashed, like the ones still to do. */
export function SetRow({
  number,
  set,
  lastTime,
  selected,
  onPress,
}: {
  number: number;
  set: LoggedSet;
  lastTime: LastTime;
  selected: boolean;
  onPress: () => void;
}) {
  const c = useColors();
  const isDone = isSetDone(set);
  const tags = [isDone ? null : 'Not done', set.rpe !== null ? `RPE ${formatWeight(set.rpe)}` : null, set.setType !== 'working' ? SET_TYPE_LABELS[set.setType] : null]
    .filter(Boolean)
    .join(' · ');
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Set ${number}: ${formatSet(set)}${isDone ? '' : ', not done yet'}. Tap to edit.`}
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        !isDone && styles.pending,
        { backgroundColor: selected || pressed ? c.surface : c.background, borderColor: selected ? c.accent : c.border },
      ]}>
      <Text style={[styles.number, { color: c.textMuted }]}>{number}</Text>
      <View style={styles.values}>
        <Text style={[styles.value, { color: isDone ? c.text : c.textMuted }]}>{formatSet(set)}</Text>
        {lastTime ? (
          <Text style={[styles.last, { color: c.textMuted }]}>last time {formatSet(lastTime)}</Text>
        ) : null}
      </View>
      <Text style={[styles.tags, { color: c.textMuted }]} numberOfLines={1}>
        {tags}
      </Text>
      <Ionicons name="create-outline" size={20} color={c.textMuted} />
    </Pressable>
  );
}

/** A set planned or done last time but not logged yet, with last time's numbers if any. Tap to log it. */
export function PendingSetRow({ number, lastTime, onPress }: { number: number; lastTime: LastTime; onPress: () => void }) {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Set ${number}, not logged yet.${lastTime ? ` Last time ${formatSet(lastTime)}.` : ''} Tap to log.`}
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        styles.pending,
        { backgroundColor: pressed ? c.surface : c.background, borderColor: c.border },
      ]}>
      <Text style={[styles.number, { color: c.textMuted }]}>{number}</Text>
      <View style={[styles.values, styles.grow]}>
        <Text style={[styles.value, { color: c.textMuted }]}>–</Text>
        {lastTime ? (
          <Text style={[styles.last, { color: c.textMuted }]}>last time {formatSet(lastTime)}</Text>
        ) : null}
      </View>
      <Ionicons name="add-circle-outline" size={22} color={c.accent} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: TAP_TARGET,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: 12,
    borderWidth: 1,
  },
  pending: { borderStyle: 'dashed' },
  number: { width: 24, fontSize: fontSize.body, fontVariant: ['tabular-nums'] },
  values: { gap: 2 },
  grow: { flex: 1 },
  value: { fontSize: fontSize.large, fontWeight: '700', fontVariant: ['tabular-nums'] },
  last: { fontSize: fontSize.small, fontVariant: ['tabular-nums'] },
  tags: { flex: 1, textAlign: 'right', fontSize: fontSize.small },
});
