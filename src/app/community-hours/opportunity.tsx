import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Screen } from '@/components/screen';
import { StatusLine } from '@/components/status-line';
import { ThemedText } from '@/components/themed-text';
import { Button, Card, ConfirmDelete, ErrorText } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import {
  answerSignup,
  cancelOpportunity,
  fetchOpportunities,
  hoursLine,
  personState,
  placesLine,
  runByLine,
  signUpForOpportunity,
  signUpTitle,
  whenLine,
  withdrawFromOpportunity,
  type Opportunity,
  type OpportunityPerson,
} from '@/lib/community-opportunities';

/**
 * One opportunity: when, where, the hours it gives and how many places are
 * left, then the one thing the member can do for themselves or each child:
 * sign up, say yes or no, or withdraw. Nobody here sees who else signed up;
 * the committee, admins and the named club adult open that from a button.
 */
export default function OpportunityScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [opportunity, setOpportunity] = useState<Opportunity | null | undefined>(undefined);
  const [canPost, setCanPost] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const data = await fetchOpportunities();
      setCanPost(!!data?.can_post);
      setOpportunity(data?.opportunities.find((o) => o.id === id) ?? null);
    } catch {
      setOpportunity(null);
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  if (opportunity === undefined) return <Screen>{null}</Screen>;
  if (opportunity === null) {
    return (
      <Screen>
        <ThemedText type="small" themeColor="textSecondary">
          This opportunity isn’t here any more.
        </ThemedText>
      </Screen>
    );
  }

  const o = opportunity;
  const runBy = runByLine(o);

  async function onRefresh() {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  async function cancel() {
    setBusy(true);
    setError(null);
    const failure = await cancelOpportunity(o.id);
    setBusy(false);
    if (failure) setError(failure);
    await load();
  }

  return (
    <Screen refreshing={refreshing} onRefresh={onRefresh}>
      <Card>
        <ThemedText type="subtitle">{o.title}</ThemedText>
        {o.cancelled ? <StatusLine text="Cancelled" tone="attention" bold /> : null}
        <ThemedText type="small">{whenLine(o)}</ThemedText>
        <ThemedText type="small">{o.place}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {hoursLine(o)}, logged for you once the committee confirms you came
        </ThemedText>
        {o.cancelled || o.ended ? null : (
          <ThemedText type="small" themeColor="textSecondary">
            {placesLine(o)}
          </ThemedText>
        )}
        {o.details ? <ThemedText type="small">{o.details}</ThemedText> : null}
        {runBy ? (
          <ThemedText type="small" themeColor="textSecondary">
            {runBy}.{o.takes_minors ? '' : ' For athletes 18 and over.'}
          </ThemedText>
        ) : null}
      </Card>

      {o.people.map((person) => (
        <PersonActions
          key={person.profile_id}
          opportunity={o}
          person={person}
          several={o.people.length > 1}
          onChanged={load}
        />
      ))}

      {o.sees_names ? (
        <Button
          title={o.to_confirm > 0 ? `Confirm who came (${o.to_confirm})` : 'Who signed up'}
          variant={o.to_confirm > 0 ? 'primary' : 'secondary'}
          onPress={() => router.push({ pathname: '/community-hours/signups', params: { id: o.id } })}
        />
      ) : null}
      {canPost && !o.cancelled && !o.started ? (
        <Button
          title="Change"
          variant="secondary"
          onPress={() => router.push({ pathname: '/community-hours/post', params: { id: o.id } })}
        />
      ) : null}
      {canPost && !o.cancelled && !o.ended ? (
        <ConfirmDelete
          title="Cancel this opportunity"
          warning="Everyone signed up sees it as cancelled, and nobody is given hours for it. This can’t be undone."
          confirmTitle="Cancel the opportunity"
          onConfirm={cancel}
          busy={busy}
        />
      ) : null}
      <ErrorText>{error}</ErrorText>
    </Screen>
  );
}

/** Where one person stands, and the one thing that can be done for them. */
function PersonActions({
  opportunity: o,
  person,
  several,
  onChanged,
}: {
  opportunity: Opportunity;
  person: OpportunityPerson;
  several: boolean;
  onChanged: () => Promise<void>;
}) {
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const state = personState(o, person);
  const own = person.relation === 'self';

  async function run(name: string, action: () => Promise<string | null>) {
    setBusy(name);
    setError(null);
    const failure = await action();
    setBusy(null);
    if (failure) setError(failure);
    await onChanged();
  }

  if (!state.text && !state.action) return null;

  return (
    <View style={styles.person}>
      {state.text ? <StatusLine text={state.text} tone={state.tone} bold={state.tone !== 'quiet'} /> : null}
      {state.action === 'sign-up' ? (
        <>
          <Button
            title={signUpTitle(person, several)}
            busy={busy === 'sign-up'}
            onPress={() => run('sign-up', () => signUpForOpportunity(o.id, person.profile_id))}
          />
          {own && person.is_child ? (
            <ThemedText type="small" themeColor="textSecondary">
              A parent or guardian says yes before you have a place.
            </ThemedText>
          ) : null}
        </>
      ) : null}
      {state.action === 'answer' && person.signup_id ? (
        <>
          <Button
            title="Say yes"
            busy={busy === 'yes'}
            onPress={() => run('yes', () => answerSignup(person.signup_id!, true))}
          />
          <Button
            title="Say no"
            variant="secondary"
            busy={busy === 'no'}
            onPress={() => run('no', () => answerSignup(person.signup_id!, false))}
          />
        </>
      ) : null}
      {state.action === 'withdraw' && person.signup_id ? (
        <ConfirmDelete
          title={own ? 'Withdraw' : `Withdraw ${person.full_name}`}
          warning={
            person.status === 'confirmed'
              ? 'The place goes back for someone else. You can sign up again while there’s room.'
              : 'The sign-up is taken back. You can ask again while there’s room.'
          }
          confirmTitle="Withdraw the sign-up"
          onConfirm={() => run('withdraw', () => withdrawFromOpportunity(person.signup_id!))}
          busy={busy === 'withdraw'}
        />
      ) : null}
      <ErrorText>{error}</ErrorText>
    </View>
  );
}

const styles = StyleSheet.create({
  person: {
    gap: Spacing.two,
  },
});
