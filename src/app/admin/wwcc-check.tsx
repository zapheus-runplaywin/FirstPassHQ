import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';

import { FieldRow } from '@/components/columns';
import { useLeaveScreen } from '@/components/list-detail';
import { Screen } from '@/components/screen';
import { StatusLine } from '@/components/status-line';
import { ChoiceRow, StepHeader, SummaryRow } from '@/components/step-flow';
import { ThemedText } from '@/components/themed-text';
import { Button, Card, ErrorText, TextField } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatDate, parseDate } from '@/lib/age';
import { PROFILE_COLUMNS, useAuth } from '@/lib/auth';
import { useClub } from '@/lib/club';
import { tellMemberChanged } from '@/lib/member-changes';
import { localDay } from '@/lib/reports';
import { wwccStatus, wwccValidationLabels } from '@/lib/safety';
import { supabase } from '@/lib/supabase';
import type { Profile, WwccSubmission, WwccValidationMethod } from '@/lib/types';
import {
  cardProblem,
  CHECK_STEPS,
  checkMethodHelp,
  checkProblem,
  checkStart,
  checkStepTitles,
  sameCard,
  SCREENING_UNIT_SERVICES_URL,
  type CheckStart,
} from '@/lib/wwcc-check';

const methods = Object.keys(wwccValidationLabels) as WwccValidationMethod[];

const isMethod = (value: unknown): value is WwccValidationMethod =>
  typeof value === 'string' && (methods as string[]).includes(value);

/**
 * An admin checks a member's Working With Children Check in four steps: the
 * card, checking it with the Screening Unit, registering them with the Screening Unit,
 * and confirming. Nothing is recorded until the last step, which saves the
 * card and the check together with who did it and when. A card the member
 * sent in is accepted the same way, or sent back with a note. Opened from the
 * member's Checks tab, for a new member, a renewed card or the yearly check.
 * Nobody checks their own card.
 */
export default function WwccCheckScreen() {
  const { id, method: givenMethod } = useLocalSearchParams<{ id: string; method?: string }>();
  const club = useClub();
  const { session } = useAuth();
  // Opened from the checks report by a WWC Registration Officer who isn't an
  // admin, it goes back there; otherwise to the member list.
  const [fromReport, setFromReport] = useState(false);
  const leave = useLeaveScreen(fromReport ? '/admin/reports/wwcc' : '/admin');
  // undefined while loading, null when there's nobody with that id.
  const [member, setMember] = useState<Profile | null | undefined>(undefined);
  const [submission, setSubmission] = useState<WwccSubmission | null>(null);
  const [step, setStep] = useState(0);
  const [returning, setReturning] = useState(false);
  const [done, setDone] = useState<{ text: string; tone: 'done' | 'attention' } | null>(null);
  const [number, setNumber] = useState('');
  const [expires, setExpires] = useState('');
  const [cardName, setCardName] = useState('');
  const [method, setMethod] = useState<WwccValidationMethod | null>(
    isMethod(givenMethod) ? givenMethod : null,
  );
  const [linked, setLinked] = useState<boolean | null>(null);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const [profileResult, sentResult] = await Promise.all([
        supabase.from('profiles').select(PROFILE_COLUMNS).eq('id', id).single(),
        supabase.rpc('admin_wwcc_submissions'),
      ]);
      let profile = (profileResult.data as Profile | null) ?? null;
      if (!profile) {
        // A WWC Registration Officer who isn't an admin can't open member pages,
        // and reads them as the checks report does (public.checks_report_members).
        const reported = await supabase.rpc('checks_report_members').eq('id', id).maybeSingle();
        profile = (reported.data as Profile | null) ?? null;
        setFromReport(true);
      }
      const sent =
        ((sentResult.data as WwccSubmission[] | null) ?? []).find((s) => s.profile_id === id) ??
        null;
      setSubmission(sent);
      if (profile) {
        setNumber(sent?.card_number ?? profile.wwcc_number ?? profile.declared_wwcc_number ?? '');
        setExpires(formatDate(sent?.expires_on ?? profile.wwcc_expires_on));
        setCardName(sent?.card_name ?? profile.wwcc_card_name ?? profile.full_name ?? '');
        // A card holder already registered with the Screening Unit stays registered while it's the same card.
        if (!sent && profile.wwcc_unit_linked_at) setLinked(true);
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
          Nobody checks their own card. Send yours in from Today, and another admin checks it.
        </ThemedText>
        <Button title="Back" variant="secondary" onPress={leave} />
      </Screen>
    );
  }

  if (done) {
    return (
      <Screen>
        {who}
        <StatusLine text={done.text} tone={done.tone} />
        <Button title="Done" onPress={leave} />
      </Screen>
    );
  }

  const start: CheckStart = checkStart(member, submission);
  const expiresOn = parseDate(expires) ?? null;
  const unchanged = !submission && sameCard(number, expiresOn, member);
  const current = CHECK_STEPS[step];

  function back() {
    setError(null);
    setStep((s) => Math.max(0, s - 1));
  }

  function next() {
    const problem =
      current === 'card'
        ? cardProblem(number, expires, member ?? { wwcc_number: null, wwcc_expires_on: null })
        : current === 'check'
          ? checkProblem(cardName, method)
          : current === 'register' && linked === null
            ? 'Choose whether they’re registered with the Screening Unit.'
            : null;
    setError(problem);
    if (!problem) setStep((s) => s + 1);
  }

  /** Saves a card typed here. Returns the database's refusal, or null. */
  async function saveCard(): Promise<string | null> {
    if (unchanged) return null;
    // Only the card: admins and the WWC Registration Officer alike (public.set_wwcc_card).
    const { error: rpcError } = await supabase.rpc('set_wwcc_card', {
      p_profile_id: id,
      p_wwcc_number: number.trim().toUpperCase(),
      p_wwcc_expires_on: expiresOn,
    });
    return rpcError?.message ?? null;
  }

  async function record() {
    if (!method || linked === null) return;
    setBusy(true);
    setError(null);
    const now = new Date().toISOString();
    const checked: Partial<Profile> = {
      wwcc_card_name: cardName.trim(),
      wwcc_validated_at: now,
      wwcc_validated_by: session?.user.id ?? null,
      wwcc_validation_method: method,
    };
    if (submission) {
      const { error: rpcError } = await supabase.rpc('admin_accept_wwcc_submission', {
        p_submission_id: submission.id,
        p_card_name: cardName,
        p_method: method,
        p_unit_linked: linked,
      });
      setBusy(false);
      if (rpcError) {
        setError(rpcError.message);
        return;
      }
      tellMemberChanged(id, {
        ...checked,
        wwcc_number: submission.card_number,
        wwcc_expires_on: submission.expires_on,
        wwcc_unit_linked_at: linked ? now : null,
      });
      setDone({
        text: 'Card accepted and check recorded. Their roles that needed it start again now.',
        tone: 'done',
      });
      return;
    }
    const refused = await saveCard();
    if (refused) {
      setBusy(false);
      setError(refused);
      return;
    }
    const card = { wwcc_number: number.trim().toUpperCase(), wwcc_expires_on: expiresOn };
    const { error: rpcError } = await supabase.rpc('admin_validate_wwcc', {
      p_profile_id: id,
      p_card_name: cardName,
      p_method: method,
      p_unit_linked: linked,
    });
    setBusy(false);
    if (rpcError) {
      // The card itself is saved by now; a new card starts unchecked.
      if (!unchanged) tellMemberChanged(id, { ...card, ...UNCHECKED });
      setError(rpcError.message);
      return;
    }
    tellMemberChanged(id, {
      ...checked,
      ...card,
      wwcc_unit_linked_at: linked ? ((unchanged && member?.wwcc_unit_linked_at) || now) : null,
    });
    setDone({
      text: linked
        ? 'Check recorded. Check the card again within a year, and when it’s renewed.'
        : `Check recorded. Still to do: register them with the Screening Unit, under ${club.name} or its association. It stays on your to-do list until then.`,
      tone: linked ? 'done' : 'attention',
    });
  }

  /** Saves the card without a check, for an admin who can't check it yet. */
  async function saveForLater() {
    const problem = cardProblem(number, expires, member ?? { wwcc_number: null, wwcc_expires_on: null });
    if (problem) {
      setError(problem);
      return;
    }
    setBusy(true);
    setError(null);
    const refused = await saveCard();
    setBusy(false);
    if (refused) {
      setError(refused);
      return;
    }
    tellMemberChanged(id, {
      wwcc_number: number.trim().toUpperCase(),
      wwcc_expires_on: expiresOn,
      ...UNCHECKED,
    });
    setDone({
      text: 'Card saved, not checked yet. It stays on your to-do list until you’ve checked it.',
      tone: 'attention',
    });
  }

  async function sendBack() {
    if (!submission) return;
    setBusy(true);
    setError(null);
    const { error: rpcError } = await supabase.rpc('admin_return_wwcc_submission', {
      p_submission_id: submission.id,
      p_note: note,
    });
    setBusy(false);
    if (rpcError) {
      setError(rpcError.message);
      return;
    }
    setDone({ text: 'Sent back. They’ll see your note and a to-do to send it again.', tone: 'done' });
  }

  if (returning && submission) {
    return (
      <Screen>
        {who}
        <ThemedText type="subtitle" accessibilityRole="header" style={styles.title}>
          Send the card back
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          Nothing is recorded. They see your note with a to-do to send the card again.
        </ThemedText>
        <TextField
          label="What they need to fix"
          value={note}
          onChangeText={setNote}
          placeholder="For example, the Screening Unit shows a different expiry date"
          multiline
          maxLength={500}
        />
        <ErrorText>{error}</ErrorText>
        <Button title="Send it back" onPress={sendBack} busy={busy} />
        <Button
          title="Cancel"
          variant="secondary"
          onPress={() => {
            setError(null);
            setReturning(false);
          }}
        />
      </Screen>
    );
  }

  const sendBackButton = submission ? (
    <Button
      title="Something’s wrong: send it back"
      variant="secondary"
      onPress={() => {
        setError(null);
        setReturning(true);
      }}
    />
  ) : null;

  return (
    <Screen>
      {who}
      <StepHeader step={step + 1} of={CHECK_STEPS.length} title={checkStepTitles[current]} />

      {current === 'card' && submission ? (
        <>
          <ThemedText type="small" themeColor="textSecondary">
            They sent this card in on {localDay(submission.submitted_at)}. It doesn’t count until
            you’ve checked it.
          </ThemedText>
          <Card style={styles.rows}>
            <SummaryRow label="Card number" value={submission.card_number} />
            <SummaryRow label="Expires" value={formatDate(submission.expires_on)} />
            <SummaryRow label="Name on the card" value={submission.card_name} />
          </Card>
          <ThemedText type="small" themeColor="textSecondary">
            You can’t change what they sent. If the number or the expiry is wrong, send it back
            and they send it again.
          </ThemedText>
        </>
      ) : null}

      {current === 'card' && !submission ? (
        <>
          <ThemedText type="small" themeColor="textSecondary">
            {cardIntro(start, member)}
          </ThemedText>
          <FieldRow>
            <TextField
              label="Card number"
              value={number}
              onChangeText={setNumber}
              placeholder="As on the card"
              autoCapitalize="characters"
              autoCorrect={false}
              maxLength={30}
            />
            <TextField
              label="Expires"
              value={expires}
              onChangeText={setExpires}
              placeholder="DD/MM/YYYY"
              keyboardType="numbers-and-punctuation"
              maxLength={10}
            />
          </FieldRow>
          <ThemedText type="small" themeColor="textSecondary">
            A card lasts three years from the day it was issued.
          </ThemedText>
        </>
      ) : null}

      {current === 'check' ? (
        <>
          <ThemedText type="small" themeColor="textSecondary">
            Make sure the card is theirs and still counts: the name, card number and expiry match,
            and it hasn’t been cancelled or suspended. Then choose how you checked.
          </ThemedText>
          <View accessibilityRole="radiogroup" style={styles.rows}>
            {methods.map((m) => (
              <ChoiceRow
                key={m}
                title={wwccValidationLabels[m]}
                detail={checkMethodHelp[m]}
                selected={method === m}
                onPress={() => setMethod(m)}
              />
            ))}
          </View>
          <ServicesLink />
          <TextField
            label="Name on the card"
            value={cardName}
            onChangeText={setCardName}
            autoCapitalize="words"
            maxLength={120}
          />
          <ThemedText type="small" themeColor="textSecondary">
            As the card or the website shows it, even if the app has a different name for them.
          </ThemedText>
        </>
      ) : null}

      {current === 'register' ? (
        <>
          <ThemedText type="small" themeColor="textSecondary">
            Tell the Working with Children Screening Unit, the state government department that
            issues the checks, that {name} does child-related work connected with {club.name}. Use
            Register card holders on its website, signed in as the club or as its association:
            either is fine. You’re registering them with the Screening Unit, not with the club or
            the association. A renewed card is registered again.
          </ThemedText>
          <ServicesLink />
          <View accessibilityRole="radiogroup" style={styles.rows}>
            <ChoiceRow
              title="Registered"
              detail={`The Screening Unit has them registered under ${club.name} or its association, and says if their card stops counting.`}
              selected={linked === true}
              onPress={() => setLinked(true)}
            />
            <ChoiceRow
              title="Not yet"
              detail="Record the check now. Registering them stays on your to-do list."
              selected={linked === false}
              onPress={() => setLinked(false)}
            />
          </View>
        </>
      ) : null}

      {current === 'confirm' ? (
        <>
          <Card style={styles.rows}>
            <SummaryRow label="Card number" value={number.trim().toUpperCase()} />
            <SummaryRow label="Expires" value={formatDate(expiresOn)} />
            <SummaryRow label="Name on the card" value={cardName.trim()} />
            <SummaryRow label="Checked" value={method ? wwccValidationLabels[method] : ''} />
            <SummaryRow label="Registered with the Screening Unit" value={linked ? 'Yes' : 'Not yet'} />
          </Card>
          <ThemedText type="small" themeColor="textSecondary">
            {submission
              ? 'Recording this accepts the card they sent in and saves your check, with your name and today’s date. Roles of theirs that were paused for want of a check start again.'
              : 'Recording this saves the card and your check, with your name and today’s date.'}
          </ThemedText>
        </>
      ) : null}

      <ErrorText>{error}</ErrorText>
      {current === 'confirm' ? (
        <Button title="Record check" onPress={record} busy={busy} />
      ) : (
        <Button title="Next" onPress={next} disabled={busy} />
      )}
      {step > 0 ? <Button title="Back" variant="secondary" onPress={back} disabled={busy} /> : null}
      {current === 'card' || current === 'check' ? sendBackButton : null}
      {current === 'check' && !submission && !unchanged ? (
        <Button
          title="Save the card, check it later"
          variant="secondary"
          onPress={saveForLater}
          busy={busy}
        />
      ) : null}
    </Screen>
  );
}

/** A new or changed card hasn't been checked or registered. */
const UNCHECKED: Partial<Profile> = {
  wwcc_validated_at: null,
  wwcc_validated_by: null,
  wwcc_validation_method: null,
  wwcc_unit_linked_at: null,
};

/** What the first step asks for, by where their card is up to. */
function cardIntro(start: CheckStart, member: Profile): string {
  if (start === 'first') {
    return member.declared_wwcc_number
      ? 'They gave this card number when they asked to join. Ask for the card, or a photo of it, and enter it as it’s printed.'
      : 'Ask them for their card, or a photo of it, and enter it as it’s printed.';
  }
  if (start === 'renew') {
    return `${wwccStatus(member).label}. Enter the number and expiry of their renewed card.`;
  }
  return 'This is the card on their record. If it has been renewed, change the number and expiry to the new card’s.';
}

/** Opens the Screening Unit's online services, where a card is checked and registered. */
function ServicesLink() {
  const theme = useTheme();
  return (
    <Pressable accessibilityRole="link" onPress={() => Linking.openURL(SCREENING_UNIT_SERVICES_URL)}>
      <ThemedText type="small" style={{ color: theme.tint }}>
        Open the Screening Unit’s online services
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  rows: { gap: Spacing.two },
  title: { fontSize: 24, lineHeight: 32 },
});
