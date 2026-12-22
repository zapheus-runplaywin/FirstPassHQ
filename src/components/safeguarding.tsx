import { router } from 'expo-router';
import { Linking, Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { Button, Card } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { contactNames, EMERGENCY_NUMBER, helplines, useSafeguardingContacts } from '@/lib/concerns';
import { namesLine } from '@/lib/people-picker';
import { formatDateTime } from '@/lib/format';
import { formatPhone, telLink } from '@/lib/phone';
import type { SafeguardingContacts } from '@/lib/types';
import { useTheme } from '@/hooks/use-theme';

/** 000 has its own line or button above these. */
const otherHelplines = helplines.filter((h) => h.phone !== EMERGENCY_NUMBER);

/**
 * Who to talk to about a child's safety, with everything open: 000 first,
 * then the club's contacts, the governing body and the helplines. In Me it
 * ends with Raise a concern (`onRaise`).
 */
export function SafeguardingContactsCard({ onRaise }: { onRaise?: () => void }) {
  const contacts = useSafeguardingContacts();
  const theme = useTheme();
  return (
    <Card>
      <Pressable
        accessibilityRole="link"
        accessibilityLabel="If a child is in danger now, call 000."
        onPress={() => Linking.openURL(telLink(EMERGENCY_NUMBER))}
        style={styles.call}>
        <ThemedText type="cardTitle" style={styles.dangerWords}>
          If a child is in danger now, call
        </ThemedText>
        <ThemedText type="cardTitle" style={{ color: theme.tint }}>
          {EMERGENCY_NUMBER}
        </ThemedText>
      </Pressable>
      <ContactList contacts={contacts} services={otherHelplines} />
      {onRaise ? (
        <Pressable
          accessibilityRole="button"
          accessibilityHint="Tell the club safely about a worry"
          onPress={onRaise}
          style={[styles.raise, { borderTopColor: theme.backgroundSelected }]}>
          <ThemedText type="smallBold" style={[styles.dangerWords, { color: theme.tint }]}>
            Raise a concern with the club
          </ThemedText>
          <Icon name="chevron-right" size={18} color={theme.textSecondary} />
        </Pressable>
      ) : null}
    </Card>
  );
}

/**
 * The same contacts at the top of Raise a concern: a button that calls 000,
 * always open, and everyone else to call one tap under it, so the form a
 * worried person came for is on the first screen (SG-4).
 */
export function DangerNow({
  contacts,
  open,
  onToggle,
}: {
  contacts: SafeguardingContacts | null;
  open: boolean;
  onToggle: () => void;
}) {
  const theme = useTheme();
  return (
    <View style={styles.rows}>
      <Card style={[styles.danger, { borderColor: theme.outline }]}>
        <View style={styles.dangerWords}>
          <ThemedText type="cardTitle">Is a child in danger now?</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Call 000 first
          </ThemedText>
        </View>
        <Button title="Call 000" onPress={() => Linking.openURL(telLink(EMERGENCY_NUMBER))} />
      </Card>
      <Card style={styles.foldCard}>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: open }}
          onPress={onToggle}
          style={styles.fold}>
          <ThemedText type="smallBold" style={styles.dangerWords}>
            Helplines and club contacts
          </ThemedText>
          <Icon
            name={open ? 'chevron-up' : 'chevron-down'}
            size={20}
            color={theme.textSecondary}
          />
        </Pressable>
        {open ? (
          <ContactList
            contacts={contacts}
            services={otherHelplines}
          />
        ) : null}
      </Card>
    </View>
  );
}

/**
 * The club's Child Safety Officers and Complaints Managers, the governing
 * body, and services anyone can call. Phone numbers and links open when tapped.
 */
function ContactList({
  contacts,
  services,
}: {
  contacts: SafeguardingContacts | null;
  services: typeof helplines;
}) {
  const theme = useTheme();
  const link = (label: string, url: string) => (
    <Pressable accessibilityRole="link" hitSlop={10} onPress={() => Linking.openURL(url)}>
      <ThemedText type="small" style={{ color: theme.tint }}>
        {label}
      </ThemedText>
    </Pressable>
  );
  const phone = (number: string) => link(number, telLink(number));
  const officers = contactNames(contacts, 'officers');
  const managers = contactNames(contacts, 'managers');

  return (
      <View style={styles.rows}>
        {officers.length > 0 ? (
          <ThemedText type="small">
            {officers.length === 1 ? 'Child Safety Officer' : 'Child Safety Officers'}:{' '}
            {namesLine(officers)}
          </ThemedText>
        ) : null}
        {managers.length > 0 ? (
          <ThemedText type="small">
            {managers.length === 1 ? 'Complaints Manager' : 'Complaints Managers'}:{' '}
            {namesLine(managers)}
          </ThemedText>
        ) : null}
        {contacts?.governing_body_name ? (
          <View style={styles.service}>
            <View style={styles.dangerWords}>
              <ThemedText type="small">{contacts.governing_body_name}</ThemedText>
              {contacts.governing_body_url
                ? link('Complaints form', contacts.governing_body_url)
                : null}
            </View>
            {contacts.governing_body_phone
              ? phone(formatPhone(contacts.governing_body_phone))
              : null}
          </View>
        ) : null}
        {services.map((h) => (
          <View key={h.name} style={styles.service}>
            <View style={styles.dangerWords}>
              <ThemedText type="small">{h.name}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {h.detail}
              </ThemedText>
            </View>
            {phone(h.phone)}
          </View>
        ))}
        {contacts?.policy_url ? link('The club’s safeguarding policy', contacts.policy_url) : null}
      </View>
  );
}

/**
 * A link to raise a concern, with where it came from (for example a message)
 * kept with the concern.
 */
export function RaiseConcernLink({
  context,
  label,
  messageId,
  onOpen,
}: {
  context?: string;
  label?: string;
  /** The message being reported, so the concern keeps a copy of it. */
  messageId?: string;
  /** Called as the concern form opens, such as to close the sheet the link is on. */
  onOpen?: () => void;
}) {
  const theme = useTheme();
  const params: Record<string, string> = {};
  if (context) params.context = context;
  if (messageId) params.message = messageId;
  return (
    <Pressable
      accessibilityRole="link"
      onPress={() => {
        onOpen?.();
        router.push({ pathname: '/concern/new', params });
      }}
      style={styles.link}>
      <ThemedText type="small" style={{ color: theme.tint }}>
        {label ?? 'Worried about something? Raise a concern'}
      </ThemedText>
    </Pressable>
  );
}

/**
 * A reported message as the concern keeps it: who sent it, when, and exactly
 * what it said.
 */
export function ReportedMessage({
  title = 'Reported message',
  senderName,
  sentAt,
  body,
}: {
  title?: string;
  senderName: string | null | undefined;
  sentAt: string | null | undefined;
  body: string;
}) {
  const theme = useTheme();
  return (
    <Card testID="reported-message">
      <ThemedText type="cardTitle">{title}</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        From {senderName ?? 'a former member'}
        {sentAt ? `, ${formatDateTime(new Date(sentAt))}` : ''}
      </ThemedText>
      <View style={[styles.quote, { borderLeftColor: theme.textSecondary }]}>
        <ThemedText type="small" selectable>
          {body}
        </ThemedText>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  quote: { borderLeftWidth: 3, paddingLeft: Spacing.two },
  link: { paddingVertical: Spacing.two },
  rows: { gap: Spacing.two },
  call: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    minHeight: 44,
  },
  service: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    minHeight: 44,
  },
  raise: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    minHeight: 48,
    borderTopWidth: 1,
    paddingTop: Spacing.two,
  },
  danger: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, borderWidth: 1 },
  dangerWords: { flex: 1 },
  foldCard: { paddingVertical: Spacing.two },
  fold: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, minHeight: 44 },
});
