import { router, Stack } from 'expo-router';
import { useState } from 'react';
import { Alert, StyleSheet, Text, TextInput, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { Screen } from '@/components/ui/screen';
import { db } from '@/db/client';
import { SPLIT_TEMPLATES, type SplitTemplate } from '@/domain/split-templates';
import { NAME_MAX_LENGTH } from '@/domain/validation';
import { useColors } from '@/hooks/use-colors';
import { createSplit, createSplitFromTemplate } from '@/repo/splits';
import { routes } from '@/routes';
import { fontSize, spacing, TAP_TARGET } from '@/theme';

/** Start a split from a premade one (copied, so it can be edited freely) or from blank. */
export default function NewSplitScreen() {
  const c = useColors();
  const [name, setName] = useState('');
  const [error, setError] = useState<string>();

  const startFromTemplate = (template: SplitTemplate) => {
    const result = createSplitFromTemplate(db, template);
    if (!result.ok) {
      Alert.alert('Not created', result.error);
      return;
    }
    router.replace(routes.split(result.value.id));
    if (result.value.skipped.length > 0) {
      Alert.alert('Some exercises were left out', `You deleted or archived: ${result.value.skipped.join(', ')}.`);
    }
  };

  const createBlank = () => {
    const result = createSplit(db, name);
    if (result.ok) router.replace(routes.split(result.value));
    else setError(result.error);
  };

  return (
    <Screen>
      <Stack.Screen options={{ title: 'New split' }} />
      <Text style={[styles.heading, { color: c.textMuted }]}>Premade</Text>
      {SPLIT_TEMPLATES.map((t) => (
        <View key={t.key} style={[styles.card, { backgroundColor: c.surface }]}>
          <Text style={[styles.name, { color: c.text }]}>{t.name}</Text>
          <Text style={[styles.body, { color: c.textMuted }]}>{t.description}</Text>
          <Text style={[styles.body, { color: c.textMuted }]}>{t.days.map((d) => d.name).join(', ')}</Text>
          <Button title={`Use ${t.name}`} onPress={() => startFromTemplate(t)} />
        </View>
      ))}

      <Text style={[styles.heading, { color: c.textMuted }]}>Your own</Text>
      <Field label="Name" error={error}>
        <TextInput
          accessibilityLabel="Name"
          style={[styles.input, { color: c.text, backgroundColor: c.surface, borderColor: c.border }]}
          value={name}
          onChangeText={(t) => {
            setName(t);
            setError(undefined);
          }}
          placeholder="e.g. My 3-day split"
          placeholderTextColor={c.textMuted}
          maxLength={NAME_MAX_LENGTH}
          autoCapitalize="words"
          returnKeyType="done"
          onSubmitEditing={createBlank}
        />
      </Field>
      <Button title="Create blank split" variant="secondary" onPress={createBlank} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  heading: { fontSize: fontSize.small, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5 },
  card: { borderRadius: 12, padding: spacing.md, gap: spacing.sm },
  name: { fontSize: fontSize.large, fontWeight: '700' },
  body: { fontSize: fontSize.body },
  input: { minHeight: TAP_TARGET, borderWidth: 1, borderRadius: 12, paddingHorizontal: spacing.md, fontSize: fontSize.body },
});
