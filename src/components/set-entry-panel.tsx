import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { SET_TYPES, type Equipment, type SetType } from '@/domain/constants';
import { hasMicroPins, loadLabel, MICRO_PINS_KG } from '@/domain/conventions';
import { formatSet, type SetNumbers } from '@/domain/format';
import { type KeypadKey, keypadNumber, pressKey, REPS_RULES, WEIGHT_RULES } from '@/domain/keypad';
import { describePlan, type NextTimePlan, sameAsLastTimeHint } from '@/domain/progression';
import { RPE_CHOICES, SET_TYPE_LABELS, type SetDraft, type SetErrors } from '@/domain/set-input';
import { useColors } from '@/hooks/use-colors';
import type { Result } from '@/repo/result';
import { fontSize, spacing } from '@/theme';

import { NumberPad } from './number-pad';
import { Button } from './ui/button';
import { ChoiceChips } from './ui/choice-chips';

type Field = 'weight' | 'reps';

/**
 * Weight / reps entry with the large number pad, plus set type and optional RPE.
 * `onSave` writes to the database; on success a new-set panel resets for the next set
 * (keeping the weight), while an edit panel closes. Reps may be left empty: the weight is
 * saved and the set doesn't count as done until it has reps.
 */
export function SetEntryPanel({
  title,
  equipment,
  initial,
  lastTime,
  plan,
  saveLabel,
  onSave,
  onClose,
  onDelete,
}: {
  title: string;
  equipment: Equipment;
  initial: SetDraft;
  /** The same set last session, shown for comparison (never copied in). */
  lastTime?: SetNumbers;
  /** What was planned at the end of last session. */
  plan: NextTimePlan;
  saveLabel: string;
  onSave: (draft: SetDraft) => Result<unknown, SetErrors>;
  onClose: () => void;
  onDelete?: () => void;
}) {
  const c = useColors();
  // One state object, always updated from its previous value: keys can arrive faster than
  // the screen redraws, and each must see what the one before it did.
  const [{ draft, field, selected, errors }, setState] = useState<{
    draft: SetDraft;
    field: Field;
    /** A selected value is replaced by the next key instead of being added to. */
    selected: boolean;
    errors: SetErrors;
  }>(() => ({
    draft: initial,
    // Start on reps when the weight is already filled in (carried over from the last set).
    field: initial.weight === '' ? 'weight' : 'reps',
    selected: true,
    errors: {},
  }));
  const change = (changes: Partial<SetDraft>) => setState((s) => ({ ...s, draft: { ...s.draft, ...changes } }));

  const press = (key: KeypadKey) =>
    setState((s) => {
      const rules = s.field === 'weight' ? WEIGHT_RULES : REPS_RULES;
      const value = pressKey(s.draft[s.field], s.selected, key, rules);
      return {
        ...s,
        draft: { ...s.draft, [s.field]: value },
        selected: false,
        errors: { ...s.errors, [s.field]: undefined },
      };
    });

  // Tapping a field selects its value; tapping it again deselects, to correct a digit instead.
  const tapField = (name: Field) =>
    setState((s) => ({ ...s, field: name, selected: name === s.field ? !s.selected : true }));

  const save = () => {
    const result = onSave(draft);
    if (!result.ok) {
      const fields = result.fields ?? {};
      const wrong: Field | null = fields.weight ? 'weight' : fields.reps ? 'reps' : null;
      setState((s) => ({ ...s, errors: fields, ...(wrong ? { field: wrong, selected: true } : {}) }));
    }
  };

  const pins = hasMicroPins(equipment);

  const fieldBox = (name: Field, label: string, unit: string, besidePins = false) => {
    const active = field === name;
    const error = errors[name];
    const highlighted = active && selected && draft[name] !== '';
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${draft[name] || 'empty'}`}
        accessibilityState={{ selected: active }}
        // On touch, not on release: a release can come after the first digit is already typed,
        // and would select that digit so that the next one replaces it.
        onPressIn={() => tapField(name)}
        style={[
          styles.box,
          besidePins && styles.besidePins,
          { backgroundColor: c.surface, borderColor: error ? c.danger : active ? c.accent : c.border },
        ]}>
        <Text style={[styles.boxLabel, { color: c.textMuted }]}>{label}</Text>
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          style={[
            styles.boxValue,
            { color: highlighted ? '#FFFFFF' : draft[name] ? c.text : c.textMuted },
            highlighted && { backgroundColor: c.accent },
          ]}>
          {draft[name] || '–'}
        </Text>
        <Text style={[styles.boxUnit, { color: error ? c.danger : c.textMuted }]} numberOfLines={2}>
          {error ?? unit}
        </Text>
      </Pressable>
    );
  };

  const hint = sameAsLastTimeHint(plan, lastTime, {
    weightKg: keypadNumber(draft.weight),
    microKg: draft.microKg,
    reps: keypadNumber(draft.reps),
  });
  const planText = describePlan(plan);

  return (
    <View style={[styles.panel, { backgroundColor: c.background, borderTopColor: c.border }]}>
      <View style={styles.titleRow}>
        <Text style={[styles.title, { color: c.text }]}>{title}</Text>
        <Text style={[styles.lastTime, { color: c.textMuted }]}>
          {lastTime ? `Last time ${formatSet(lastTime)}` : 'Not done last time'}
          {planText ? ` · planned ${planText}` : ''}
        </Text>
      </View>
      <View style={styles.boxes}>
        <View style={styles.boxWrap}>
          {fieldBox('weight', 'Weight', loadLabel(equipment), pins)}
          {pins ? <MicroPins value={draft.microKg ?? 0} onChange={(microKg) => change({ microKg })} /> : null}
        </View>
        <View style={styles.boxWrap}>
          {fieldBox('reps', 'Reps', draft.reps === '' ? 'empty = not done yet' : 'reps')}
        </View>
      </View>
      {hint ? <Text style={[styles.hint, { color: c.accent }]}>⚠︎ {hint}</Text> : null}

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
        <ChoiceChips
          choices={SET_TYPES.map((value) => ({ value, label: SET_TYPE_LABELS[value] }))}
          value={draft.setType}
          onChange={(setType: SetType) => change({ setType })}
        />
      </ScrollView>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
        <ChoiceChips
          choices={[{ value: 'none', label: 'No RPE' }, ...RPE_CHOICES.map((r) => ({ value: String(r), label: `RPE ${r}` }))]}
          value={draft.rpe === null ? 'none' : String(draft.rpe)}
          onChange={(v) => change({ rpe: v === 'none' ? null : Number(v) })}
        />
      </ScrollView>

      <NumberPad onKey={press} allowDecimal={field === 'weight'} />

      <View style={styles.actions}>
        <View style={styles.action}>
          <Button title={saveLabel} onPress={save} />
        </View>
        <View style={styles.action}>
          <Button title={onDelete ? 'Delete' : 'Done'} variant={onDelete ? 'danger' : 'secondary'} onPress={onDelete ?? onClose} />
        </View>
      </View>
      {onDelete ? (
        <Pressable accessibilityRole="button" onPress={onClose} style={styles.cancel}>
          <Text style={[styles.cancelText, { color: c.accent }]}>Cancel</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

/** Buttons for a micro pin on the stack, at the side of the weight box. Tap the active one to remove it. */
function MicroPins({ value, onChange }: { value: number; onChange: (kg: number) => void }) {
  const c = useColors();
  return (
    <View style={styles.pins}>
      {MICRO_PINS_KG.filter((kg) => kg > 0).map((kg) => {
        const active = kg === value;
        return (
          <Pressable
            key={kg}
            accessibilityRole="button"
            accessibilityLabel={`Micro pin, plus ${kg} kg`}
            accessibilityState={{ selected: active }}
            hitSlop={{ right: spacing.sm }}
            onPress={() => onChange(active ? 0 : kg)}
            style={[styles.pin, { backgroundColor: active ? c.accent : c.background, borderColor: active ? c.accent : c.border }]}>
            <Text style={[styles.pinLabel, { color: active ? '#FFFFFF' : c.text }]}>+{kg}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { borderTopWidth: 1, padding: spacing.md, gap: spacing.sm },
  titleRow: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: spacing.sm },
  title: { fontSize: fontSize.body, fontWeight: '700' },
  lastTime: { flexShrink: 1, textAlign: 'right', fontSize: fontSize.small, fontVariant: ['tabular-nums'] },
  hint: { fontSize: fontSize.body, fontWeight: '600' },
  boxes: { flexDirection: 'row', gap: spacing.sm },
  boxWrap: { flex: 1 },
  besidePins: { paddingRight: 60 },
  pins: { position: 'absolute', top: 6, bottom: 6, right: 6, width: 50, gap: spacing.xs },
  pin: { flex: 1, borderWidth: 1, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  pinLabel: { fontSize: fontSize.body, fontWeight: '700' },
  box: { flex: 1, borderWidth: 2, borderRadius: 12, padding: spacing.sm, minHeight: 92 },
  boxLabel: { fontSize: fontSize.small, fontWeight: '600', textTransform: 'uppercase' },
  boxValue: {
    alignSelf: 'flex-start',
    borderRadius: 6,
    overflow: 'hidden',
    paddingHorizontal: spacing.xs,
    marginLeft: -spacing.xs,
    fontSize: 34,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  boxUnit: { fontSize: fontSize.small },
  chipsRow: { paddingRight: spacing.md },
  actions: { flexDirection: 'row', gap: spacing.sm },
  action: { flex: 1 },
  cancel: { alignItems: 'center', paddingVertical: spacing.sm },
  cancelText: { fontSize: fontSize.body, fontWeight: '600' },
});
