import { useState } from 'react';

import { ThemedText } from '@/components/themed-text';
import { Button, ButtonRow } from '@/components/ui';
import { logOutTablet } from '@/lib/selector-tablet';

/** The only way out of selector mode, asked twice because anything not saved goes with it. */
export function TabletLogOut() {
  const [sure, setSure] = useState(false);
  const [busy, setBusy] = useState(false);

  if (!sure) return <Button title="Log out" variant="secondary" onPress={() => setSure(true)} />;
  return (
    <>
      <ThemedText type="small">
        Log out of selector mode on this tablet? What you saved is kept. Anything you were still
        writing isn’t. An admin has to start selector mode to come back.
      </ThemedText>
      <ButtonRow>
        <Button title="Stay" variant="secondary" onPress={() => setSure(false)} disabled={busy} />
        <Button
          title="Yes, log out"
          busy={busy}
          onPress={() => {
            setBusy(true);
            logOutTablet();
          }}
        />
      </ButtonRow>
    </>
  );
}
