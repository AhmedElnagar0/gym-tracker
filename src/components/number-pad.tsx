import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useRef, useState } from 'react';
import { type GestureResponderEvent, type LayoutRectangle, StyleSheet, Text, View } from 'react-native';

import { KEYPAD_ROWS, type KeypadKey, keyAt } from '@/domain/keypad';
import { useColors } from '@/hooks/use-colors';
import { spacing } from '@/theme';

const LONG_PRESS_MS = 500;

/**
 * Large on-screen number pad. Hold ⌫ to clear.
 *
 * The pad is one touch surface, not twelve buttons. Buttons share a single "pressed" lock in
 * React Native, so with fast typing (the next key touched before the last finger is lifted)
 * their presses get lost or arrive late. Here every finger that lands types exactly one key,
 * at once, and lifting a finger never types anything. Gaps between keys belong to the nearest key.
 */
export function NumberPad({ onKey, allowDecimal }: { onKey: (key: KeypadKey) => void; allowDecimal: boolean }) {
  const c = useColors();
  const size = useRef<LayoutRectangle | null>(null);
  // The key under each finger now on the pad, by touch id. Only for highlighting.
  const [down, setDown] = useState<Record<string, KeypadKey>>({});
  const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const stopHold = () => {
    if (holdTimer.current) clearTimeout(holdTimer.current);
    holdTimer.current = null;
  };
  useEffect(() => stopHold, []);

  const touchStart = (e: GestureResponderEvent) => {
    if (!size.current) return;
    stopHold();
    // Two fingers landing together arrive as one event.
    for (const touch of e.nativeEvent.changedTouches) {
      const key = keyAt(touch.locationX, touch.locationY, size.current);
      if (key === '.' && !allowDecimal) continue;
      onKey(key);
      setDown((d) => ({ ...d, [touch.identifier]: key }));
      if (key === 'backspace') holdTimer.current = setTimeout(() => onKey('clear'), LONG_PRESS_MS);
    }
  };

  const touchEnd = (e: GestureResponderEvent) => {
    stopHold();
    const lifted = Array.from(e.nativeEvent.changedTouches, (touch) => String(touch.identifier));
    const none = e.nativeEvent.touches.length === 0;
    setDown((d) => (none ? {} : Object.fromEntries(Object.entries(d).filter(([id]) => !lifted.includes(id)))));
  };

  const pressed = Object.values(down);

  return (
    <View
      // The pad itself receives every touch, so positions are measured from its corner.
      pointerEvents="box-only"
      collapsable={false}
      onLayout={(e) => {
        size.current = e.nativeEvent.layout;
      }}
      onTouchStart={touchStart}
      onTouchEnd={touchEnd}
      onTouchCancel={touchEnd}
      style={styles.pad}>
      {KEYPAD_ROWS.map((row, i) => (
        <View key={i} style={styles.row}>
          {row.map((key) => {
            const disabled = key === '.' && !allowDecimal;
            return (
              <View
                key={key}
                accessible
                accessibilityRole="button"
                accessibilityLabel={key === 'backspace' ? 'Delete' : key === '.' ? 'Decimal point' : key}
                accessibilityState={{ disabled }}
                // VoiceOver's double tap; it sends no touches when this is set.
                onAccessibilityTap={() => {
                  if (!disabled) onKey(key);
                }}
                style={[
                  styles.key,
                  { backgroundColor: pressed.includes(key) ? c.border : c.surface, opacity: disabled ? 0.3 : 1 },
                ]}>
                {key === 'backspace' ? (
                  <Ionicons name="backspace-outline" size={28} color={c.text} />
                ) : (
                  <Text style={[styles.label, { color: c.text }]}>{key}</Text>
                )}
              </View>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  pad: { gap: spacing.sm },
  row: { flexDirection: 'row', gap: spacing.sm },
  key: { flex: 1, height: 60, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  label: { fontSize: 28, fontWeight: '500' },
});
