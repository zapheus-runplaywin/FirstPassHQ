import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { PolicyLinks } from '@/components/policy-links';
import { Screen } from '@/components/screen';
import { SwitchRow } from '@/components/switch-row';
import { ThemedText } from '@/components/themed-text';
import { Button, ErrorText, PressableCard, TextField } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { isMinor } from '@/lib/age';
import { useAuth } from '@/lib/auth';
import { firstName } from '@/lib/home-labels';
import { canHoldTitle, staffTitle } from '@/lib/labels';
import { useMyMilestonesOff } from '@/lib/milestones';
import { useRouteAccess } from '@/lib/route-access';
import { supabase } from '@/lib/supabase';
import { hasRole, rolesOf } from '@/lib/roles';
import { wwccStatus } from '@/lib/safety';
import { isGuest, submissionStatusText } from '@/lib/wwcc-submissions';

export default function MyDetailsScreen() {
  const { profile, memberships, refresh, wwccSubmission, paused } = useAuth();
  const can = useRouteAccess();
  const [preferredName, setPreferredName] = useState(profile?.preferred_name ?? '');
  const [title, setTitle] = useState(profile?.title ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const hasTitle = profile?.status === 'approved' && canHoldTitle(rolesOf(profile));
  const groupTitle = profile?.status === 'approved' ? staffTitle(memberships) : '';
  const coaches = memberships.some((m) => m.team_role === 'coach');
  const isAthlete =
    profile?.status === 'approved' &&
    (hasRole(profile, 'athlete') || memberships.some((m) => m.team_role === 'athlete'));

  async function save() {
    setSaving(true);
    setError(null);
    const { error: rpcError } = await supabase.rpc('save_my_details', {
      p_preferred_name: preferredName,
      p_title: hasTitle ? title : null,
    });
    setSaving(false);
    if (rpcError) {
      setError(rpcError.message);
      return;
    }
    await refresh();
    router.back();
  }

  return (
    <Screen>
      <TextField
        label="Preferred name"
        value={preferredName}
        onChangeText={setPreferredName}
        placeholder={profile?.full_name ?? undefined}
        autoComplete="name-given"
        textContentType="nickname"
        maxLength={40}
      />
      <ThemedText type="small" themeColor="textSecondary">
        What you like to be called. The app greets you by it. Leave it blank to use your first
        name{profile?.full_name ? `, ${firstName(profile.full_name)}` : ''}.
      </ThemedText>

      {hasTitle ? (
        <>
          <TextField
            label="Title"
            value={title}
            onChangeText={setTitle}
            placeholder="President, Secretary, Treasurer…"
            autoCapitalize="words"
            maxLength={40}
          />
          <ThemedText type="small" themeColor="textSecondary">
            Your position at the club, shown with your role. Leave it blank if you don’t hold
            one.
          </ThemedText>
        </>
      ) : null}

      {groupTitle ? (
        <View style={styles.groupTitle}>
          <ThemedText type="smallBold">{hasTitle ? 'Team title' : 'Title'}</ThemedText>
          <ThemedText>{groupTitle}</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Set by the app from the teams you coach or manage, or your squad if you’re not in a
            team yet.{coaches ? ' A club admin can change whether you’re a head or assistant coach.' : ''}
          </ThemedText>
        </View>
      ) : null}

      <ErrorText>{error}</ErrorText>
      <Button title="Save" onPress={save} busy={saving} />

      {isAthlete && profile ? (
        <PressableCard
          onPress={() => router.push({ pathname: '/medical/[id]', params: { id: profile.id } })}>
          <ThemedText type="cardTitle">Medical and emergency details</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Emergency contacts, allergies, conditions, medications and an action plan for your
            coaches, managers and physios
          </ThemedText>
        </PressableCard>
      ) : null}
      {profile?.status === 'approved' && isGuest(profile, paused?.roles) ? (
        <PressableCard onPress={() => router.push('/wwcc')}>
          <ThemedText type="cardTitle">Working With Children Check (optional)</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {wwccSubmission
              ? submissionStatusText(wwccSubmission, true)
              : ['current', 'expiring'].includes(wwccStatus(profile).kind)
                ? `Card ${profile.wwcc_number} recorded. Tap to send in a new one.`
                : 'Guests don’t need one. If you have a card, add it here: the club needs a current check before it can name you Child Safety Officer or Complaints Manager.'}
          </ThemedText>
        </PressableCard>
      ) : null}
      {profile?.status === 'approved' && can.milestones && !isMinor(profile.date_of_birth, profile.under_17) ? (
        <MilestonesChoice />
      ) : null}
      <PolicyLinks intro="The club’s policies:" />
    </Screen>
  );
}

/**
 * Whether an adult is on the club's milestones wall. A child's place on it is
 * their parent's choice, in Consent. Saves as soon as it changes.
 */
function MilestonesChoice() {
  const { off, save } = useMyMilestonesOff();
  const [error, setError] = useState<string | null>(null);
  return (
    <View style={styles.section}>
      <ThemedText type="section">Milestones</ThemedText>
      <SwitchRow
        title="On the milestones wall"
        detail="Your milestones, such as 50 games or 10 years with the club, show on the club’s wall once an admin approves them. Turn this off to leave the wall: nothing of yours is suggested or shown."
        value={off === null ? null : !off}
        onChange={(next) => {
          setError(null);
          save(!next).catch((e) => setError(e instanceof Error ? e.message : 'Couldn’t save that. Try again.'));
        }}
      />
      <ErrorText>{error}</ErrorText>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: Spacing.two,
    marginTop: Spacing.four,
  },
  groupTitle: {
    gap: Spacing.half,
  },
});
