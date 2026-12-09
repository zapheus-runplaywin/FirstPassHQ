import * as Clipboard from 'expo-clipboard';
import { useEffect, useState } from 'react';

import { ThemedText } from '@/components/themed-text';
import { Button, Card } from '@/components/ui';
import { CONNECTOR_REPORTS_CAN, connectorAddress, type ConnectorAccess } from '@/lib/ai-connector';
import { useClubChoice } from '@/lib/club-choice';
import { supabase } from '@/lib/supabase';

/**
 * On Reports, for a committee member with a current check: the connector's
 * address, so their AI assistant can read the reports they read here
 * (docs/specs/ai-connector.md, AI-10). Shown only while an admin has the
 * connector on; admins connect from Club setup › AI connector instead.
 */
export function AiReportsCard() {
  const { club } = useClubChoice();
  const [access, setAccess] = useState<ConnectorAccess | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let current = true;
    supabase.rpc('ai_connector_access').then(({ data, error }) => {
      if (current && !error) setAccess(data as ConnectorAccess);
    });
    return () => {
      current = false;
    };
  }, []);

  if (!club || access?.tools !== 'reports' || !access.on) return null;
  const address = connectorAddress(club.supabaseUrl);
  return (
    <Card>
      <ThemedText type="smallBold">Ask an AI assistant</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        {CONNECTOR_REPORTS_CAN}
      </ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        In Claude, open Settings › Connectors › Add custom connector and paste this address. Sign in
        with your FirstPass HQ account and approve it.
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
  );
}
