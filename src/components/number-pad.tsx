import Ionicons from '@expo/vector-icons/Ionicons';
import { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { KeypadKey } from '@/domain/keypad';
import { useColors } from '@/hooks/use-colors';
import { spacing } from '@/theme';

const ROWS: KeypadKey[][] = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['.', '0', 'backspace'],
];

/** Large on-screen number pad. Long-press ⌫ to clear. */
export function NumberPad({ onKey, allowDecimal }: { onKey: (key: KeypadKey) => void; allowDecimal: boolean }) {
  return (
    <View style={styles.pad}>
      {ROWS.map((row, i) => (
        <View key={i} style={styles.row}>
          {row.map((key) => (
            <PadKey key={key} name={key} disabled={key === '.' && !allowDecimal} onKey={onKey} />
          ))}
        </View>
      ))}
    </View>
  );
}

/**
 * One key. It acts as soon as it is touched. An ordinary press doesn't work for fast typing:
 * only one button can be pressed at a time, so a key touched before the previous finger is
 * lifted would be ignored. `onPress` remains for VoiceOver and mice, which send no touches.
 */
function PadKey({ name, disabled, onKey }: { name: KeypadKey; disabled: boolean; onKey: (key: KeypadKey) => void }) {
  const c = useColors();
  const [down, setDown] = useState(false);
  const touched = useRef(false);

  const touchEnd = () => {
    setDown(false);
    // After the onPress that this same touch may cause.
    setTimeout(() => {
      touched.current = false;
    }, 0);
  };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={name === 'backspace' ? 'Delete' : name === '.' ? 'Decimal point' : name}
      disabled={disabled}
      onTouchStart={() => {
        if (disabled) return;
        touched.current = true;
        setDown(true);
        onKey(name);
      }}
      onTouchEnd={touchEnd}
      onTouchCancel={touchEnd}
      onPress={() => {
        if (!touched.current) onKey(name);
      }}
      onLongPress={name === 'backspace' ? () => onKey('clear') : undefined}
      style={[styles.key, { backgroundColor: down ? c.border : c.surface, opacity: disabled ? 0.3 : 1 }]}>
      {name === 'backspace' ? (
        <Ionicons name="backspace-outline" size={28} color={c.text} />
      ) : (
        <Text style={[styles.label, { color: c.text }]}>{name}</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pad: { gap: spacing.sm },
  row: { flexDirection: 'row', gap: spacing.sm },
  key: { flex: 1, height: 60, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  label: { fontSize: 28, fontWeight: '500' },
});
