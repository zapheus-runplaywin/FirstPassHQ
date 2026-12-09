import * as Clipboard from 'expo-clipboard';
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Screen } from '@/components/screen';
import { SettingSwitch } from '@/components/setting-switch';
import { ThemedText } from '@/components/themed-text';
import { Button, Card, ErrorText } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import {
  CONNECTOR_CAN,
  CONNECTOR_NEVER,
  connectorAddress,
  switchLine,
  describeUse,
  dayOf,
  type ConnectorState,
} from '@/lib/ai-connector';
import { useClubChoice } from '@/lib/club-choice';
import { supabase } from '@/lib/supabase';

/** How many uses show before "Show all". */
const FIRST_USES = 8;

/**
 * Club setup > AI connector: turn on the connector that lets an admin's AI
 * assistant, such as Claude, read the club and approve adults' join requests,
 * copy its address, and see every use (docs/specs/ai-connector.md).
 */
export default function AiConnectorScreen() {
  const { club } = useClubChoice();
  const [state, setState] = useState<ConnectorState | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const address = club ? connectorAddress(club.supabaseUrl) : '';

  const show = useCallback(({ data, error: rpcError }: { data: unknown; error: { message: string } | null }) => {
    if (rpcError) setError(rpcError.message);
    else setState(data as ConnectorState);
  }, []);

  useEffect(() => {
    let current = true;
    supabase.rpc('admin_ai_connector').then((answer) => {
      if (current) show(answer);
    });
    return () => {
      current = false;
    };
  }, [show]);

  async function turn(on: boolean) {
    setSaving(true);
    setError(null);
    const { error: rpcError } = await supabase.rpc('admin_set_ai_connector', { p_on: on });
    setSaving(false);
    if (rpcError) {
      setError(rpcError.message);
      return;
    }
    show(await supabase.rpc('admin_ai_connector'));
  }

  const uses = state?.uses ?? [];
  const shown = showAll ? uses : uses.slice(0, FIRST_USES);

  return (
    <Screen>
      <ThemedText type="small" themeColor="textSecondary">
        Admins can connect an AI assistant, such as Claude, to FirstPass HQ. It signs in as you, with
        your own account, and asks the club’s questions for you. Committee members with a current
        check can connect one for the reports, from Reports.
      </ThemedText>

      <Card>
        <View style={styles.row}>
          <View style={styles.text}>
            <ThemedText type="smallBold">AI connector</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {state ? switchLine(state) : ' '}
            </ThemedText>
          </View>
          <SettingSwitch
            label="AI connector"
            value={state?.on ?? false}
            disabled={!state || saving}
            onValueChange={turn}
          />
        </View>
        {state && !state.ready ? (
          <ThemedText type="small" themeColor="textSecondary">
            Not ready in this club yet: assistants are refused until FirstPass finishes setting it
            up.
          </ThemedText>
        ) : null}
        <ErrorText>{error}</ErrorText>
      </Card>

      <Card>
        <ThemedText type="smallBold">What an assistant can do</ThemedText>
        {CONNECTOR_CAN.map((line) => (
          <ThemedText key={line} type="small">
            • {line}
          </ThemedText>
        ))}
        <ThemedText type="small" themeColor="textSecondary">
          {CONNECTOR_NEVER} Turning it off stops every assistant at once.
        </ThemedText>
      </Card>

      {state?.on ? (
        <Card>
          <ThemedText type="smallBold">Connect your assistant</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            In Claude, open Settings › Connectors › Add custom connector and paste this address. Sign
            in with your FirstPass HQ account and approve it.
          </ThemedText>
          <ThemedText type="small" selectable accessibilityLabel="Connector address">
            {address}
          </ThemedText>
          <Button
            title={copied ? 'Address copied' : 'Copy address'}
            variant="secondary"
            onPress={() => Clipboard.setStringAsync(address).then(() => setCopied(true))}
          />
        </Card>
      ) : null}

      <Card>
        <ThemedText type="smallBold">Every use</ThemedText>
        {state && uses.length === 0 ? (
          <ThemedText type="small" themeColor="textSecondary">
            No assistant has used it yet.
          </ThemedText>
        ) : null}
        {shown.map((use, i) => (
          <View key={`${use.at}-${i}`} style={styles.use}>
            <ThemedText type="small">{describeUse(use)}</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {dayOf(use.at)}
            </ThemedText>
          </View>
        ))}
        {!showAll && uses.length > FIRST_USES ? (
          <Button
            title={`Show all ${uses.length}`}
            variant="secondary"
            onPress={() => setShowAll(true)}
          />
        ) : null}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  text: { flex: 1, gap: Spacing.half },
  use: { gap: Spacing.half },
});
