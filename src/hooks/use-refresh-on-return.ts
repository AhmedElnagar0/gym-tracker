import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';

/**
 * Re-renders the screen when it is shown again or the app comes back to the foreground,
 * for content that depends on today's date ("Rest day", "3 days ago"), which changes
 * without any change in the database.
 */
export function useRefreshOnReturn(): void {
  const [, setVersion] = useState(0);
  const refresh = useCallback(() => setVersion((v) => v + 1), []);
  useFocusEffect(refresh);
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh();
    });
    return () => subscription.remove();
  }, [refresh]);
}
