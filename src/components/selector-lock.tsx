import { useState } from 'react';
import { StyleSheet } from 'react-native';

import { PinField } from '@/components/pin-field';
import { Screen } from '@/components/screen';
import { TabletLogOut } from '@/components/tablet-log-out';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Button, ErrorText } from '@/components/ui';
import { choosePin, pinProblem, unlockTablet, type SelectorTablet } from '@/lib/selector-tablet';

/** Covers a club tablet in selector mode until its guest enters their PIN, or first chooses one. */
export function SelectorLock({ tablet }: { tablet: SelectorTablet }) {
  const [pin, setPin] = useState('');
  const [again, setAgain] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const choosing = tablet.status === 'setup';

  async function go() {
    const problem = choosing ? pinProblem(pin, again) : null;
    if (problem) {
      setError(problem);
      return;
    }
    setBusy(true);
    setError(null);
    const wrong = choosing ? await choosePin(pin) : await unlockTablet(pin);
    setBusy(false);
    setPin('');
    setAgain('');
    setError(wrong);
  }

  return (
    <ThemedView style={styles.cover} accessibilityViewIsModal>
      <Screen withTopInset>
        <ThemedText type="subtitle" accessibilityRole="header">
          {choosing ? 'Choose your PIN' : 'Enter your PIN'}
        </ThemedText>
        <ThemedText type="smallBold">Selector mode for {tablet.selectorName}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {choosing
            ? 'Four numbers only you know. You sign your summaries with it, and enter it when this screen has locked. Nobody at the club can see it.'
            : 'The screen locks when nobody has used it for ten minutes or the app is left. What you were writing is still there.'}
        </ThemedText>
        <PinField label="PIN" value={pin} onChange={setPin} />
        {choosing ? <PinField label="PIN again" value={again} onChange={setAgain} /> : null}
        <ErrorText>{error}</ErrorText>
        <Button
          title={choosing ? 'Use this PIN' : 'Open'}
          onPress={go}
          busy={busy}
          disabled={pin.length < 4 || (choosing && again.length < 4)}
        />
        {choosing ? (
          <ThemedText type="small" themeColor="textSecondary">
            Not {tablet.selectorName}? Log out and give the tablet back.
          </ThemedText>
        ) : (
          <ThemedText type="small" themeColor="textSecondary">
            Forgotten it? Log out, and ask an admin to start selector mode again. What was saved is kept.
          </ThemedText>
        )}
        <TabletLogOut />
      </Screen>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  cover: { ...StyleSheet.absoluteFill },
});
