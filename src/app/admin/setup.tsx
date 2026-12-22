import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Icon } from '@/components/icon';
import { Screen } from '@/components/screen';
import { StatusLine } from '@/components/status-line';
import { ThemedText } from '@/components/themed-text';
import { PressableCard } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useClub, useSquads } from '@/lib/club';
import { clubSetupSteps, setupProgress, type SetupFacts } from '@/lib/club-setup';
import { hasRole } from '@/lib/roles';
import { supabase } from '@/lib/supabase';
import type { Profile, SafeguardingContacts } from '@/lib/types';

type Member = Pick<Profile, 'id' | 'role' | 'extra_roles' | 'status'>;

/** What the list can't read from the club's settings, asked each time the screen shows. */
type Loaded = Pick<
  SetupFacts,
  | 'hasPassword'
  | 'hasSeasonStart'
  | 'groups'
  | 'hasChildSafetyOfficer'
  | 'hasComplaintsManager'
  | 'hasGoverningBody'
  | 'admins'
  | 'others'
>;

/**
 * Set up your club: what a new club needs, in the order it's best done, for
 * its first admin (and any admin later). Each step says what it is and why,
 * shows whether the club has done it, and opens the screen that does it. The
 * ticks come from what the club already holds, read again whenever the
 * screen shows, so coming back from a step shows it done.
 */
export default function ClubSetupScreen() {
  const theme = useTheme();
  const club = useClub();
  const squads = useSquads();
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const { reload } = club;
  const load = useCallback(async () => {
    const [passwordResult, seasonStartResult, groupsResult, contactsResult, membersResult] = await Promise.all([
      supabase.rpc('join_password_required'),
      supabase.rpc('club_season_start_chosen'),
      supabase.from('teams').select('id').eq('archived', false),
      supabase.rpc('safeguarding_contacts').maybeSingle(),
      supabase.from('profiles').select('id, role, extra_roles, status').in('status', ['approved', 'pending']),
      reload(),
    ]);
    const contacts = (contactsResult.data as SafeguardingContacts | null) ?? null;
    const members = (membersResult.data as Member[] | null) ?? [];
    const admins = members.filter((m) => m.status === 'approved' && hasRole(m, 'admin')).length;
    setLoaded({
      hasPassword: passwordResult.data === true,
      hasSeasonStart: seasonStartResult.data === true,
      groups: ((groupsResult.data as { id: string }[] | null) ?? []).length,
      hasChildSafetyOfficer: !!contacts?.child_safety_officer_id,
      hasComplaintsManager: !!contacts?.complaints_manager_id,
      hasGoverningBody: !!contacts?.governing_body_name?.trim(),
      admins,
      others: members.length - admins,
    });
  }, [reload]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  async function onRefresh() {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  if (!loaded) return <Screen>{null}</Screen>;

  const steps = clubSetupSteps(
    {
      ...loaded,
      hasName: !!club.profile?.club_name?.trim(),
      hasLogo: club.hasLogo,
      hasTimeZone: !!club.profile?.timezone,
      settingsSaved: !!club.profile?.updated_at,
    },
    squads,
  );
  const { done, total, next } = setupProgress(steps);

  return (
    <Screen refreshing={refreshing} onRefresh={onRefresh}>
      <ThemedText type="small" themeColor="textSecondary">
        What a new club needs, in the order it’s best done. Tap a step to do it; it’s ticked here
        once the club has it. Any order works, and all of it can be changed later.
      </ThemedText>
      <StatusLine
        bold
        tone={next ? 'quiet' : 'done'}
        text={next ? `${done} of ${total} done` : `All ${total} done: the club is set up`}
      />
      <View style={styles.steps}>
        {steps.map((step, i) => (
          <PressableCard key={step.key} onPress={() => router.push(step.href)}>
            <View style={styles.row}>
              <View style={styles.grow}>
                <View style={styles.heading}>
                  <ThemedText type="cardTitle" style={styles.grow}>{`${i + 1}. ${step.title}`}</ThemedText>
                  {step.missing ? null : (
                    <View testID={`setup-${step.key}`}>
                      <StatusLine
                        inline
                        tone={step.done ? 'done' : step === next ? 'attention' : 'quiet'}
                        text={step.done ? 'Done' : step === next ? 'Next' : 'To do'}
                      />
                    </View>
                  )}
                </View>
                {step.missing ? (
                  <View testID={`setup-${step.key}`}>
                    <StatusLine tone="attention" text={step.missing} />
                  </View>
                ) : null}
                {/* Why it matters, for the step to do next: the list stays short enough to see whole. */}
                {step === next ? (
                  <ThemedText type="small" themeColor="textSecondary">
                    {step.detail}
                  </ThemedText>
                ) : null}
              </View>
              <Icon name="chevron-right" size={18} color={theme.textSecondary} />
            </View>
          </PressableCard>
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  steps: { gap: Spacing.two },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  heading: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  grow: { flex: 1, gap: Spacing.one },
});
