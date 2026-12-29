import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Notice } from '@/components/ui/notice';
import { Screen } from '@/components/ui/screen';
import { db } from '@/db/client';
import { splitDays, splits } from '@/db/schema';
import { plural } from '@/domain/format';
import { useColors } from '@/hooks/use-colors';
import { useDbQuery } from '@/hooks/use-db-query';
import { listSplits } from '@/repo/splits';
import { routes } from '@/routes';
import { fontSize, spacing, TAP_TARGET } from '@/theme';

export default function SplitsScreen() {
  const c = useColors();
  const all = useDbQuery(() => listSplits(db), [splits, splitDays]);

  return (
    <Screen>
      <Button title="New split" onPress={() => router.push(routes.newSplit())} />
      {all.length === 0 ? (
        <Notice title="No splits yet" body="Start from a premade split, such as Push / Pull / Legs, or build your own." />
      ) : null}
      {all.map(({ split, days }) => (
        <Pressable
          key={split.id}
          accessibilityRole="button"
          onPress={() => router.push(routes.split(split.id))}
          style={({ pressed }) => [
            styles.card,
            { backgroundColor: pressed ? c.border : c.surface, borderColor: split.isActive ? c.accent : 'transparent' },
          ]}>
          <View style={styles.text}>
            <Text style={[styles.name, { color: c.text }]}>{split.name}</Text>
            {split.isActive ? <Text style={[styles.active, { color: c.accent }]}>Active: Today follows this split</Text> : null}
            <Text style={[styles.meta, { color: c.textMuted }]}>
              {plural(days.length, 'day')} · {split.scheduleMode === 'rotation' ? 'in rotation' : 'by weekday'}
            </Text>
            {days.length > 0 ? (
              <Text style={[styles.meta, { color: c.textMuted }]} numberOfLines={2}>
                {days.map((d) => d.day.name).join(', ')}
              </Text>
            ) : null}
          </View>
          <Ionicons name="chevron-forward" size={20} color={c.textMuted} />
        </Pressable>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: {
    minHeight: TAP_TARGET + 16,
    borderRadius: 12,
    borderWidth: 2,
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  text: { flex: 1, gap: 2 },
  name: { fontSize: fontSize.large, fontWeight: '700' },
  active: { fontSize: fontSize.small, fontWeight: '700' },
  meta: { fontSize: fontSize.body },
});
