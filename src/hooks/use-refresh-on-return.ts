import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';

/**
 * Runs `callback` when the screen is shown again or the app comes back to the foreground,
 * for content that depends on today's date ("Rest day", "3 days ago"), which changes
 * without any change in the database. `callback` must be stable (useCallback).
 */
export function useOnReturn(callback: () => void): void {
  useFocusEffect(callback);
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') callback();
    });
    return () => subscription.remove();
  }, [callback]);
}

/** Re-renders the screen on return. */
export function useRefreshOnReturn(): void {
  const [, setVersion] = useState(0);
  useOnReturn(useCallback(() => setVersion((v) => v + 1), []));
}
