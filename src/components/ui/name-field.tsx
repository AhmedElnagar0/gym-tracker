import { useState } from 'react';
import { StyleSheet, TextInput } from 'react-native';

import { NAME_MAX_LENGTH } from '@/domain/validation';
import { useColors } from '@/hooks/use-colors';
import type { Result } from '@/repo/result';
import { fontSize, spacing, TAP_TARGET } from '@/theme';

import { Field } from './field';

/**
 * A name that is saved as it's typed. A name that can't be saved (blank) shows why, and
 * leaving the field puts the last saved name back.
 */
export function NameField({ label, saved, onSave }: { label: string; saved: string; onSave: (name: string) => Result }) {
  const c = useColors();
  const [text, setText] = useState(saved);
  const [error, setError] = useState<string>();

  const change = (value: string) => {
    setText(value);
    const result = onSave(value);
    setError(result.ok ? undefined : result.error);
  };

  return (
    <Field label={label} error={error}>
      <TextInput
        accessibilityLabel={label}
        style={[styles.input, { color: c.text, backgroundColor: c.surface, borderColor: c.border }]}
        value={text}
        onChangeText={change}
        onBlur={() => {
          setText(saved);
          setError(undefined);
        }}
        maxLength={NAME_MAX_LENGTH}
        autoCapitalize="words"
        returnKeyType="done"
        selectTextOnFocus
      />
    </Field>
  );
}

const styles = StyleSheet.create({
  input: { minHeight: TAP_TARGET, borderWidth: 1, borderRadius: 12, paddingHorizontal: spacing.md, fontSize: fontSize.body },
});
