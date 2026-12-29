import { useEffect, useRef, type ReactNode } from 'react';
import { AppState, Keyboard, StyleSheet, View } from 'react-native';

import { SelectorLock } from '@/components/selector-lock';
import { IDLE_MS, checkTablet, lockTablet, useSelectorTablet } from '@/lib/selector-tablet';

/** The longest a timer can wait before it is set again: selector mode runs for hours. */
const CHECK_MS = 60 * 1000;

/**
 * Around the whole app. On a member's own device it does nothing. In selector
 * mode it locks the screen when the app is left or nobody has touched it for
 * ten minutes, logs out when the time is up, and shows the PIN over the
 * screens, which stay as they were underneath so nothing typed is lost.
 */
export function SelectorTabletFrame({ children }: { children: ReactNode }) {
  const { tablet } = useSelectorTablet();
  const touched = useRef(0);
  const on = !!tablet;
  const shut = on && tablet.status !== 'open';
  const endsAt = tablet?.endsAt ?? null;

  useEffect(() => {
    if (!on) return;
    touched.current = Date.now();
    const leaving = AppState.addEventListener('change', (state) => {
      if (state === 'background') lockTablet();
    });
    const typing = Keyboard.addListener('keyboardDidShow', () => {
      touched.current = Date.now();
    });
    const clock = setInterval(() => {
      if (endsAt && Date.now() >= new Date(endsAt).getTime()) checkTablet();
      else if (Date.now() - touched.current >= IDLE_MS) lockTablet();
    }, CHECK_MS);
    return () => {
      leaving.remove();
      typing.remove();
      clearInterval(clock);
    };
  }, [on, endsAt]);

  useEffect(() => {
    if (shut) Keyboard.dismiss();
    else touched.current = Date.now();
  }, [shut]);

  return (
    <View style={styles.fill}>
      <View
        style={styles.fill}
        pointerEvents={shut ? 'none' : 'auto'}
        accessibilityElementsHidden={shut}
        importantForAccessibility={shut ? 'no-hide-descendants' : 'auto'}
        aria-hidden={shut || undefined}
        onStartShouldSetResponderCapture={() => {
          touched.current = Date.now();
          return false;
        }}>
        {children}
      </View>
      {shut ? <SelectorLock tablet={tablet} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
});
