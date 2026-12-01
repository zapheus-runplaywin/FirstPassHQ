import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useLeaveScreen } from '@/components/list-detail';
import { Screen } from '@/components/screen';
import { StatusLine } from '@/components/status-line';
import { ChoiceRow, StepHeader, SummaryRow } from '@/components/step-flow';
import { ThemedText } from '@/components/themed-text';
import { Button, Card, ErrorText, TextField } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { formatDate, parseDate } from '@/lib/age';
import { useAuth } from '@/lib/auth';
import { clubToday } from '@/lib/club-time';
import { useSafeguardingContacts } from '@/lib/concerns';
import { rolesLabel } from '@/lib/labels';
import { tellMemberChanged } from '@/lib/member-changes';
import { matchPickable } from '@/lib/people-picker';
import { formatPhone } from '@/lib/phone';
import { rolesOf } from '@/lib/roles';
import { screeningNoticeLabels } from '@/lib/safety';
import { supabase } from '@/lib/supabase';
import type { Profile, ScreeningNoticeKind } from '@/lib/types';
import {
  mustTellGoverningBody,
  noticeEffect,
  noticeEffectText,
  noticeHelp,
  noticeProblem,
} from '@/lib/wwcc-check';

const kinds = Object.keys(screeningNoticeLabels) as ScreeningNoticeKind[];

/** How many people to offer while searching. */
const MATCHES = 6;

type Person = Pick<Profile, 'id' | 'full_name' | 'email' | 'role' | 'extra_roles' | 'stood_down_at'>;

const PERSON_COLUMNS = 'id, full_name, email, role, extra_roles, stood_down_at';

type Step = 'who' | 'kind' | 'when' | 'confirm';

const stepTitles: Record<Step, string> = {
  who: 'Who it’s about',
  kind: 'What the notice says',
  when: 'When it arrived',
  confirm: 'Confirm',
};

const nameOf = (p: Person) => p.full_name || p.email || 'Unnamed member';

/**
 * An admin records a notice the Working with Children Screening Unit sent
 * about a member, in steps: who it's about, what it says, when it arrived and
 * what the club did, then a last look at what recording it will do. A notice
 * that bars them from child-related work stands them down the moment it is
 * recorded, and the last screen then asks for the day the governing body was
 * told. Opened from the Club tab (the notice arrives first, so the steps
 * start by finding the member) or from a member's Checks tab (who it's about
 * is already known). Nobody records a notice about themselves.
 */
export default function ScreeningNoticeScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { session } = useAuth();
  const leave = useLeaveScreen('/admin');
  const contacts = useSafeguardingContacts();
  const steps: Step[] = id ? ['kind', 'when', 'confirm'] : ['who', 'kind', 'when', 'confirm'];
  const [people, setPeople] = useState<Person[] | null>(null);
  const [member, setMember] = useState<Person | null>(null);
  const [search, setSearch] = useState('');
  const [step, setStep] = useState(0);
  const [kind, setKind] = useState<ScreeningNoticeKind | null>(null);
  const [received, setReceived] = useState(() => formatDate(clubToday()));
  const [action, setAction] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Once recorded: the notice, and whether it stood them down.
  const [recorded, setRecorded] = useState<{ noticeId: string | null; stoodDown: boolean } | null>(
    null,
  );
  const [toldOn, setToldOn] = useState(() => formatDate(clubToday()));
  const [told, setTold] = useState(false);

  useEffect(() => {
    (async () => {
      if (id) {
        const { data } = await supabase.from('profiles').select(PERSON_COLUMNS).eq('id', id).single();
        setMember((data as Person | null) ?? null);
        setPeople([]);
        return;
      }
      const { data } = await supabase
        .from('profiles')
        .select(PERSON_COLUMNS)
        .eq('status', 'approved')
        .order('full_name');
      setPeople((data as Person[] | null) ?? []);
    })();
  }, [id]);

  if (people === null) return <Screen>{null}</Screen>;

  if (id && !member) {
    return (
      <Screen>
        <ErrorText>Member not found. They may have been deleted.</ErrorText>
        <Button title="Back" variant="secondary" onPress={leave} />
      </Screen>
    );
  }

  if (id && id === session?.user.id) {
    return (
      <Screen>
        <ThemedText type="small" themeColor="textSecondary">
          You can’t record a notice about yourself. Give it to another admin to record.
        </ThemedText>
        <Button title="Back" variant="secondary" onPress={leave} />
      </Screen>
    );
  }

  const name = member ? nameOf(member) : '';
  const current = steps[step];
  const body = contacts?.governing_body_name?.trim() || 'the governing body';

  if (recorded && member && kind) {
    const tell = mustTellGoverningBody(kind) && !told;
    return (
      <Screen>
        <ThemedText type="smallBold">{name}</ThemedText>
        <StatusLine
          text={
            recorded.stoodDown
              ? `Notice recorded. ${name} is stood down.`
              : 'Notice recorded. It’s kept on their record.'
          }
          tone="done"
        />
        {told ? <StatusLine text={`Recorded: ${body} told on ${toldOn}.`} tone="done" /> : null}
        {tell ? (
          <>
            <ThemedText type="subtitle" accessibilityRole="header" style={styles.title}>
              Next: tell the governing body
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              Tell {body} in writing that the club has this notice and what it did. Then record
              the day you told them. Until you do, it stays on your to-do list.
            </ThemedText>
            {contacts?.governing_body_phone || contacts?.governing_body_url ? (
              <ThemedText type="small" themeColor="textSecondary">
                {`${contacts.governing_body_name?.trim() || 'Governing body'}: `}
                {[
                  contacts.governing_body_phone ? formatPhone(contacts.governing_body_phone) : '',
                  contacts.governing_body_url,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </ThemedText>
            ) : null}
            <TextField
              label="Date you told them"
              value={toldOn}
              onChangeText={setToldOn}
              placeholder="DD/MM/YYYY"
              keyboardType="numbers-and-punctuation"
              maxLength={10}
            />
            <ErrorText>{error}</ErrorText>
            <Button title="Governing body told" onPress={reported} busy={busy} />
            <Button title="I’ll do this later" variant="secondary" onPress={leave} disabled={busy} />
          </>
        ) : (
          <Button title="Done" onPress={leave} />
        )}
      </Screen>
    );
  }

  function back() {
    setError(null);
    setStep((s) => Math.max(0, s - 1));
  }

  function next() {
    const problem =
      current === 'who' && !member
        ? 'Choose who the notice is about.'
        : current === 'kind' && !kind
          ? 'Choose what kind of notice it is.'
          : current === 'when'
            ? noticeProblem(received, action)
            : null;
    setError(problem);
    if (!problem) setStep((s) => s + 1);
  }

  async function record() {
    if (!member || !kind) return;
    const receivedOn = parseDate(received);
    const stoodDown = noticeEffect(kind, member) === 'stand-down';
    setBusy(true);
    setError(null);
    const { data, error: rpcError } = await supabase.rpc('admin_record_screening_notice', {
      p_profile_id: member.id,
      p_kind: kind,
      p_received_on: receivedOn,
      p_action: action.trim(),
    });
    setBusy(false);
    if (rpcError) {
      setError(rpcError.message);
      return;
    }
    // Their page, if it's open underneath, shows the stand-down.
    if (stoodDown) tellMemberChanged(member.id, { stood_down_at: new Date().toISOString() });
    setRecorded({ noticeId: typeof data === 'string' ? data : null, stoodDown });
  }

  async function reported() {
    const on = parseDate(toldOn);
    if (!on) {
      setError('Enter the date you told them as DD/MM/YYYY.');
      return;
    }
    if (!recorded?.noticeId) {
      setError('Record the date on their page, under Screening Unit notices.');
      return;
    }
    setBusy(true);
    setError(null);
    const { error: rpcError } = await supabase.rpc('admin_screening_notice_reported', {
      p_notice_id: recorded.noticeId,
      p_told_on: on,
    });
    setBusy(false);
    if (rpcError) {
      setError(rpcError.message);
      return;
    }
    setTold(true);
  }

  const matches = matchPickable(
    people
      .filter((p) => p.id !== session?.user.id)
      .map((p) => ({ ...p, name: nameOf(p) })),
    search,
    MATCHES,
  );
  const effect = member && kind ? noticeEffect(kind, member) : null;

  return (
    <Screen>
      {member && current !== 'who' ? <ThemedText type="smallBold">{name}</ThemedText> : null}
      <StepHeader step={step + 1} of={steps.length} title={stepTitles[current]} />

      {current === 'who' ? (
        <>
          <ThemedText type="small" themeColor="textSecondary">
            Find the member the Screening Unit’s notice names. Check the name and date of birth on
            the notice against their record before you go on.
          </ThemedText>
          <TextField
            label="Search members"
            value={search}
            onChangeText={setSearch}
            placeholder="Name or email"
            autoCapitalize="none"
            autoCorrect={false}
          />
          <View accessibilityRole="radiogroup" style={styles.rows}>
            {member && !matches.some((p) => p.id === member.id) ? (
              <ChoiceRow title={name} detail={rolesLabel(rolesOf(member))} selected onPress={() => {}} />
            ) : null}
            {matches.map((p) => (
              <ChoiceRow
                key={p.id}
                title={p.name}
                detail={rolesLabel(rolesOf(p))}
                selected={member?.id === p.id}
                onPress={() => setMember(p)}
              />
            ))}
          </View>
          {search.trim() && matches.length === 0 ? (
            <ThemedText type="small" themeColor="textSecondary">
              {`Nobody matches “${search.trim()}”. A notice can only be recorded about an approved member.`}
            </ThemedText>
          ) : null}
        </>
      ) : null}

      {current === 'kind' && member ? (
        <>
          <ThemedText type="small" themeColor="textSecondary">
            Choose the kind the notice says it is. Every kind but Other notice stops them working
            with children.
          </ThemedText>
          <View accessibilityRole="radiogroup" style={styles.rows}>
            {kinds.map((k) => (
              <ChoiceRow
                key={k}
                title={screeningNoticeLabels[k]}
                detail={`${noticeHelp[k]}${effectNote(noticeEffect(k, member))}`}
                selected={kind === k}
                onPress={() => setKind(k)}
              />
            ))}
          </View>
          <Card style={styles.rows}>
            <ThemedText type="small" themeColor="textSecondary">
              A letter saying their card was issued or renewed isn’t recorded here. Check their
              card with it instead.
            </ThemedText>
            <Button
              title="Check their card instead"
              variant="secondary"
              onPress={() =>
                router.replace({
                  pathname: '/admin/wwcc-check',
                  params: { id: member.id, method: 'unit_letter' },
                })
              }
            />
          </Card>
        </>
      ) : null}

      {current === 'when' ? (
        <>
          <TextField
            label="Date it arrived"
            value={received}
            onChangeText={setReceived}
            placeholder="DD/MM/YYYY"
            keyboardType="numbers-and-punctuation"
            maxLength={10}
          />
          <TextField
            label="What the club did"
            value={action}
            onChangeText={setAction}
            placeholder={
              effect === 'record'
                ? 'For example, filed the letter and told the WWC Registration Officer'
                : 'For example, removed from coaching the same day'
            }
            multiline
            maxLength={1000}
          />
          <ThemedText type="small" themeColor="textSecondary">
            Kept on their record and in the Working With Children Checks report, with your name.
          </ThemedText>
        </>
      ) : null}

      {current === 'confirm' && member && kind ? (
        <>
          <Card style={styles.rows}>
            <SummaryRow label="About" value={name} />
            <SummaryRow label="Notice" value={screeningNoticeLabels[kind]} />
            <SummaryRow label="Arrived" value={formatDate(parseDate(received))} />
            <SummaryRow label="What the club did" value={action.trim()} />
          </Card>
          <StatusLine
            text={noticeEffectText(kind, member, name)}
            tone={effect === 'stand-down' ? 'attention' : 'quiet'}
          />
          {mustTellGoverningBody(kind) ? (
            <ThemedText type="small" themeColor="textSecondary">
              After this, tell {body} in writing and record the day you did.
            </ThemedText>
          ) : null}
        </>
      ) : null}

      <ErrorText>{error}</ErrorText>
      {current === 'confirm' ? (
        <Button
          title={effect === 'stand-down' ? 'Record notice and stand down' : 'Record notice'}
          variant={effect === 'stand-down' ? 'danger' : 'primary'}
          onPress={record}
          busy={busy}
        />
      ) : (
        <Button title="Next" onPress={next} />
      )}
      {step > 0 ? <Button title="Back" variant="secondary" onPress={back} disabled={busy} /> : null}
    </Screen>
  );
}

/** What choosing a kind does to this member, after what the kind means. */
function effectNote(effect: ReturnType<typeof noticeEffect>): string {
  if (effect === 'stand-down') return ' Stands them down straight away.';
  if (effect === 'already') return ' They’re already stood down.';
  return '';
}

const styles = StyleSheet.create({
  rows: { gap: Spacing.two },
  title: { fontSize: 24, lineHeight: 32 },
});
