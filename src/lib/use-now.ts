import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';

/**
 * The time, refreshed whenever the tab is looked at again (coming back to it,
 * or back to the app), so what's next moves on once a session is over: "Next
 * up" on Today and each child's card in Family.
 */
export function useNow() {
  const [now, setNow] = useState(() => new Date());
  useFocusEffect(
    useCallback(() => {
      setNow(new Date());
    }, []),
  );
  useEffect(() => {
    const listener = AppState.addEventListener('change', (state) => {
      if (state === 'active') setNow(new Date());
    });
    return () => listener.remove();
  }, []);
  return now;
}
