import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { FieldRow } from '@/components/columns';
import { DateField } from '@/components/date-field';
import { useLeaveScreen } from '@/components/list-detail';
import { Screen } from '@/components/screen';
import { StatusLine } from '@/components/status-line';
import { ChoiceRow, StepHeader, SummaryRow } from '@/components/step-flow';
import { ThemedText } from '@/components/themed-text';
import { Button, Card, ChipGroup, ErrorText, TextField } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { formatDate, isMinor } from '@/lib/age';
import { PROFILE_COLUMNS, useAuth } from '@/lib/auth';
import { roleLabels } from '@/lib/labels';
import { tellMemberChanged, tellScreeningChanged } from '@/lib/member-changes';
import { hasRole } from '@/lib/roles';
import { exemptionStatus, wwccStatus } from '@/lib/safety';
import {
  changesAnything,
  currentScreening,
  parentVolunteerHint,
  screeningButton,
  screeningChanges,
  screeningChoiceHelp,
  screeningChoiceLabels,
  screeningChoices,
  screeningOutcome,
  screeningProblem,
  screeningSteps,
  screeningStepTitle,
  type ScreeningChoice,
  type ScreeningNow,
} from '@/lib/screening-choice';
import { supabase } from '@/lib/supabase';
import type { AppRole, Profile, VolunteerExemption } from '@/lib/types';

type Person = Pick<
  Profile,
  'id' | 'full_name' | 'email' | 'role' | 'extra_roles' | 'date_of_birth' | 'under_17'
>;

/** How many athletes a search for a helper's child shows. */
const CHILD_MATCHES = 6;

/** The roles a page passed along, when an admin has changed them there and not saved yet. */
function givenRoles(value: string | undefined): AppRole[] | null {
  if (!value) return null;
  const roles = value.split(',').filter((r) => r in roleLabels) as AppRole[];
  return roles.length > 0 ? roles : null;
}

/**
 * An admin chooses which Working With Children Check rule applies to a
 * member, in short steps: the rule (a card, a lodged application, one of the
 * volunteer exemptions, or exempt with a reason; only the ones that can
 * apply to them, each saying what it means), what that rule needs, then
 * everything read back with what happens next. Nothing is recorded until the
 * last step. Opened from the member's Checks tab. Nobody chooses their own.
 */
export default function ScreeningScreen() {
  const { id, roles: rolesParam } = useLocalSearchParams<{ id: string; roles?: string }>();
  const { session } = useAuth();
  const leave = useLeaveScreen('/admin');
  // undefined while loading, null when there's nobody with that id.
  const [member, setMember] = useState<Profile | null | undefined>(undefined);
  const [open, setOpen] = useState<VolunteerExemption | null>(null);
  const [linked, setLinked] = useState<Person[]>([]);
  const [athletes, setAthletes] = useState<Person[]>([]);
  const [step, setStep] = useState(0);
  const [choice, setChoice] = useState<ScreeningChoice | null>(null);
  const [childId, setChildId] = useState<string | null>(null);
  const [childSearch, setChildSearch] = useState('');
  const [from, setFrom] = useState<string | null>(null);
  const [eventName, setEventName] = useState('');
  const [organiser, setOrganiser] = useState('');
  const [reason, setReason] = useState('');
  const [done, setDone] = useState<{ text: string; checkCard: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const [profileResult, linksResult, peopleResult, exemptionsResult] = await Promise.all([
        supabase.from('profiles').select(PROFILE_COLUMNS).eq('id', id).single(),
        supabase.from('guardianships').select('guardian_id, athlete_id').eq('guardian_id', id),
        supabase
          .from('profiles')
          .select('id, full_name, email, role, extra_roles, date_of_birth, under_17')
          .eq('status', 'approved')
          .order('full_name'),
        supabase.rpc('admin_volunteer_exemptions'),
      ]);
      const profile = (profileResult.data as Profile | null) ?? null;
      const theirs =
        ((exemptionsResult.data as VolunteerExemption[] | null) ?? []).find(
          (e) => e.profile_id === id && !e.ended_at,
        ) ?? null;
      const people = (peopleResult.data as Person[] | null) ?? [];
      const childIds = ((linksResult.data as { athlete_id: string }[] | null) ?? []).map(
        (l) => l.athlete_id,
      );
      setOpen(theirs);
      setLinked(people.filter((p) => childIds.includes(p.id)));
      setAthletes(people.filter((p) => hasRole(p, 'athlete') && isMinor(p.date_of_birth, p.under_17)));
      if (profile) {
        setChildId(theirs?.child_id ?? null);
        setFrom(theirs?.starts_on ?? null);
        setEventName(theirs?.event_name ?? '');
        setOrganiser(theirs?.organiser ?? '');
        setReason(profile.wwcc_exempt_reason ?? '');
        setChoice(
          theirs || profile.wwcc_exempt_reason
            ? currentScreening({ reason: profile.wwcc_exempt_reason, exemption: theirs })
            : null,
        );
      }
      setMember(profile);
    })();
  }, [id]);

  if (member === undefined) return <Screen>{null}</Screen>;
  if (member === null) {
    return (
      <Screen>
        <ErrorText>Member not found. They may have been deleted.</ErrorText>
        <Button title="Back" variant="secondary" onPress={leave} />
      </Screen>
    );
  }

  const name = member.full_name || member.email || 'This member';
  const who = <ThemedText type="smallBold">{name}</ThemedText>;

  if (id === session?.user.id) {
    return (
      <Screen>
        {who}
        <ThemedText type="small" themeColor="textSecondary">
          Nobody chooses their own. Another admin records how you’re screened.
        </ThemedText>
        <Button title="Back" variant="secondary" onPress={leave} />
      </Screen>
    );
  }

  if (done) {
    return (
      <Screen>
        {who}
        <StatusLine text={done.text} tone="done" />
        {done.checkCard ? (
          <Button
            title="Check their card"
            onPress={() => router.replace({ pathname: '/admin/wwcc-check', params: { id } })}
          />
        ) : null}
        <Button title="Done" variant={done.checkCard ? 'secondary' : 'primary'} onPress={leave} />
      </Screen>
    );
  }

  const roles = givenRoles(rolesParam) ?? [member.role, ...(member.extra_roles ?? [])];
  const helper = roles.includes('volunteer');
  const children = helper ? athletes : linked;
  const card = wwccStatus(member).kind;
  const facts = {
    roles,
    minor: isMinor(member.date_of_birth, member.under_17),
    hasChild: children.length > 0,
    cardCurrent: card === 'current' || card === 'expiring',
  };
  const now: ScreeningNow = { reason: member.wwcc_exempt_reason, exemption: open };
  const choices = screeningChoices(facts);
  // What their record shows may no longer be on offer, such as a parent whose child was unlinked.
  if (choice && !choices.includes(choice)) choices.push(choice);
  const hint = parentVolunteerHint(facts);
  const steps = screeningSteps(choice);
  const current = steps[Math.min(step, steps.length - 1)];
  const answers = { choice, childId, from, eventName, organiser, reason };
  const changes = screeningChanges(answers, now);
  const childName = (child: string | null) => {
    const person = [...linked, ...athletes].find((p) => p.id === child);
    return person?.full_name || person?.email || open?.child_name || 'Their child';
  };
  const query = childSearch.trim().toLowerCase();
  const childMatches = helper
    ? athletes
        .filter(
          (p) =>
            p.id === childId ||
            (query.length > 0 && [p.full_name, p.email].some((v) => v?.toLowerCase().includes(query))),
        )
        .slice(0, CHILD_MATCHES)
    : linked;

  function back() {
    setError(null);
    setStep((s) => Math.max(0, s - 1));
  }

  function next() {
    const problem = screeningProblem(current, answers);
    setError(problem);
    if (!problem) setStep((s) => s + 1);
  }

  async function record() {
    if (!choice) return;
    const goToCard = choice === 'card';
    if (!changesAnything(changes)) {
      if (goToCard) router.replace({ pathname: '/admin/wwcc-check', params: { id } });
      else leave();
      return;
    }
    setBusy(true);
    setError(null);
    const fail = (message: string) => {
      setBusy(false);
      setError(message);
    };
    // A reason is cleared or written first, so nobody is left with neither.
    if (changes.reason !== null) {
      const { error: rpcError } = await supabase.rpc('admin_set_wwcc_exemption', {
        p_profile_id: id,
        p_reason: changes.reason,
      });
      if (rpcError) return fail(rpcError.message);
      tellMemberChanged(id, {
        wwcc_exempt_reason: changes.reason || null,
        wwcc_exempted_by: changes.reason ? (session?.user.id ?? null) : null,
        wwcc_exempted_at: changes.reason ? new Date().toISOString() : null,
      });
    }
    if (changes.setExemption) {
      const { error: rpcError } = await supabase.rpc('admin_set_volunteer_exemption', {
        p_profile_id: id,
        p_basis: changes.setExemption.basis,
        p_child_id: changes.setExemption.childId,
        p_starts_on: changes.setExemption.startsOn,
        p_event_name: changes.setExemption.eventName,
        p_organiser: changes.setExemption.organiser,
      });
      if (rpcError) return fail(rpcError.message);
      tellScreeningChanged(id);
    }
    if (changes.endExemption !== null) {
      const { error: rpcError } = await supabase.rpc('admin_end_volunteer_exemption', {
        p_profile_id: id,
        p_note: changes.endExemption,
      });
      if (rpcError) return fail(rpcError.message);
      tellScreeningChanged(id);
    }
    setBusy(false);
    setDone({
      text:
        choice === 'card'
          ? 'Recorded: they need a card. Check it now, or later from their Checks tab.'
          : choice === 'application'
            ? 'Recorded. Next, on their Checks tab, record the application under Check applied for.'
            : choice === 'reason'
              ? 'Exemption recorded, with your name and today’s date.'
              : 'Exemption recorded. It starts once they accept the declaration in the app.',
      checkCard: goToCard,
    });
  }

  return (
    <Screen>
      {who}
      <StepHeader step={step + 1} of={steps.length} title={screeningStepTitle(current, choice)} />

      {current === 'which' ? (
        <>
          <ThemedText type="small" themeColor="textSecondary">
            {open
              ? `Now: ${exemptionStatus(open).label}.`
              : member.wwcc_exempt_reason
                ? `Now: exempt, with a reason (${member.wwcc_exempt_reason}).`
                : 'Choose the one that applies to them. Only what can apply to someone in their roles is listed.'}{' '}
            Being supervised by someone with a check doesn’t count.
          </ThemedText>
          <View accessibilityRole="radiogroup" style={styles.rows}>
            {choices.map((c) => (
              <ChoiceRow
                key={c}
                title={screeningChoiceLabels[c]}
                detail={screeningChoiceHelp[c]}
                selected={choice === c}
                onPress={() => setChoice(c)}
              />
            ))}
          </View>
          {hint ? (
            <ThemedText type="small" themeColor="textSecondary">
              {hint}
            </ThemedText>
          ) : null}
        </>
      ) : null}

      {current === 'details' && choice === 'parent_volunteer' ? (
        <>
          <ThemedText type="small" themeColor="textSecondary">
            Choose the child they volunteer for: an approved athlete under 18 in the club. The
            exemption ends by itself when that child turns 18 or leaves.
          </ThemedText>
          {helper ? (
            <TextField
              label="Their child at the club"
              value={childSearch}
              onChangeText={setChildSearch}
              placeholder="Search the club's athletes under 18 by name"
              autoCapitalize="none"
            />
          ) : null}
          <ChipGroup
            label={helper ? undefined : 'Their child at the club'}
            options={childMatches.map((p) => ({ value: p.id, label: childName(p.id) }))}
            selected={childId ? [childId] : []}
            onToggle={(c) => setChildId(c === childId ? null : c)}
          />
        </>
      ) : null}

      {current === 'details' && (choice === 'short_term_visitor' || choice === 'national_event') ? (
        <>
          <ThemedText type="small" themeColor="textSecondary">
            {choice === 'short_term_visitor'
              ? 'Only for someone who doesn’t normally live in WA. It covers the two weeks from the day they arrived in WA, and ends by itself.'
              : 'Only for someone who doesn’t normally live in WA, and only for child-related work at an event or tour run by a recognised body with children from more than one state, territory or country. It covers 30 days in a row from the first day, and ends by itself.'}
          </ThemedText>
          <DateField
            label={choice === 'short_term_visitor' ? 'Day they arrived in WA' : 'First day of the event or tour'}
            value={from}
            onChange={setFrom}
          />
          {choice === 'national_event' ? (
            <>
              <FieldRow>
                <TextField
                  label="Event or tour"
                  value={eventName}
                  onChangeText={setEventName}
                  placeholder="For example, the national championships"
                  maxLength={200}
                />
                <TextField
                  label="Organised by"
                  value={organiser}
                  onChangeText={setOrganiser}
                  placeholder="The national or state body running it"
                  maxLength={200}
                />
              </FieldRow>
            </>
          ) : null}
          <ThemedText type="small" themeColor="textSecondary">
            A person can use one of these two exemptions once in any 12 months, anywhere in WA, so
            the app refuses a second one within 12 months and they confirm they haven’t used one
            elsewhere.
          </ThemedText>
        </>
      ) : null}

      {current === 'details' && choice === 'reason' ? (
        <>
          <ThemedText type="small" themeColor="textSecondary">
            Only for a committee member, admin or statistician whose role never puts them with
            children. The reason is kept with your name and the date, and shows in the Working With
            Children Checks report.
          </ThemedText>
          <TextField
            label="Why they don’t need a check"
            value={reason}
            onChangeText={setReason}
            placeholder="For example, treasurer only, never at training or games"
            multiline
            maxLength={500}
          />
        </>
      ) : null}

      {current === 'confirm' && choice ? (
        <>
          <Card style={styles.rows}>
            <SummaryRow label="Screened by" value={screeningChoiceLabels[choice]} />
            {choice === 'parent_volunteer' ? (
              <SummaryRow label="Their child" value={childName(childId)} />
            ) : null}
            {choice === 'short_term_visitor' ? (
              <SummaryRow label="Arrived in WA" value={formatDate(from)} />
            ) : null}
            {choice === 'national_event' ? (
              <>
                <SummaryRow label="First day" value={formatDate(from)} />
                <SummaryRow label="Event or tour" value={eventName.trim()} />
                <SummaryRow label="Organised by" value={organiser.trim()} />
              </>
            ) : null}
            {choice === 'reason' ? <SummaryRow label="Reason" value={reason.trim()} /> : null}
          </Card>
          <ThemedText type="small" themeColor="textSecondary">
            {changesAnything(changes) || choice === 'card' || choice === 'application'
              ? screeningOutcome(choice, roles, now)
              : 'This is what their record already says, so nothing changes.'}
          </ThemedText>
        </>
      ) : null}

      <ErrorText>{error}</ErrorText>
      {current === 'confirm' && choice ? (
        <Button title={screeningButton(choice, changes)} onPress={record} busy={busy} />
      ) : (
        <Button title="Next" onPress={next} disabled={busy} />
      )}
      {step > 0 ? <Button title="Back" variant="secondary" onPress={back} disabled={busy} /> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  rows: { gap: Spacing.two },
});
