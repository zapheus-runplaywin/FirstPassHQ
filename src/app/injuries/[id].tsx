import * as DocumentPicker from 'expo-document-picker';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, Switch, View } from 'react-native';

import { FileName } from '@/components/file-name';
import { ClearanceProgress } from '@/components/clearance-progress';
import { useListChanged, useScreenParams } from '@/components/list-detail';
import { DateField } from '@/components/date-field';
import { PhysioSeenFields } from '@/components/injury-fields';
import { StatusPill } from '@/components/injury-card';
import { RehabCard } from '@/components/rehab-card';
import { RaiseConcernLink } from '@/components/safeguarding';
import { Screen } from '@/components/screen';
import { StatusLine } from '@/components/status-line';
import { ThemedText } from '@/components/themed-text';
import { Button, Card, ChipGroup, ErrorText, TextField } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useAuth } from '@/lib/auth';
import { awaitsAcceptance, physioStarted, wasSentBack } from '@/lib/clearance-steps';
import { formatDateTime } from '@/lib/format';
import {
  acknowledgementText,
  clearanceOpen,
  DOCUMENT_TYPES,
  type DocumentRule,
  formatDateString,
  injuryAuthor,
  acceptedForRecord,
  injuryUpdateTitle,
  type PhotoShows,
  physioSeenArgs,
  physioSeenFrom,
  physioSeenProblem,
  physioSeenText,
  returnQuickPicks,
  shareInjuryDocument,
  uploadInjuryDocument,
} from '@/lib/injuries';
import { loadInjuryRehab, useRehabOn, type InjuryRehab } from '@/lib/rehab';
import { logRecordView } from '@/lib/record-access';
import { hasRole } from '@/lib/roles';
import { supabase } from '@/lib/supabase';
import type { Injury, InjuryDocumentEvent, InjuryUpdate } from '@/lib/types';

const UPDATE_COLUMNS =
  'id, author_name, author_role, kind, notes, restrictions, expected_return, concussion, doctor_clearance, automatic, document_path, document_name, document_removed_at, created_at';

/** What the member is doing on this screen, if anything. */
type Action =
  | 'update'
  | 'clearance'
  | 'endorse'
  | 'accept'
  | 'send_back'
  | 'acknowledge'
  | 'physio_seen'
  | 'sign_off';

export default function InjuryScreen() {
  const { id } = useScreenParams<{ id: string }>();
  // Beside the list on a tablet, the list shows what changed here.
  const listChanged = useListChanged();
  const { profile } = useAuth();
  const [injury, setInjury] = useState<Injury | null | undefined>(undefined);
  const [updates, setUpdates] = useState<InjuryUpdate[]>([]);
  const [action, setAction] = useState<Action | null>(null);
  const [canShare, setCanShare] = useState(false);
  const [log, setLog] = useState<InjuryDocumentEvent[] | null>(null);
  const rehabOn = useRehabOn();
  const [rehab, setRehab] = useState<InjuryRehab | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const [injuryResult, updatesResult, shareResult, logResult, rehabResult] = await Promise.all([
      supabase.rpc('visible_injuries', {
        p_include_cleared: true,
        p_injury_id: id,
      }),
      supabase
        .from('injury_updates')
        .select(UPDATE_COLUMNS)
        .eq('injury_id', id)
        .order('created_at', { ascending: false }),
      supabase.rpc('can_share_injury', { p_injury_id: id }),
      // Only the athlete, their guardians and admins see who opened documents.
      supabase.rpc('injury_document_log', { p_injury_id: id }),
      // Null for anyone who may not see the exercises, such as a coach.
      rehabOn ? loadInjuryRehab(id) : null,
    ]);
    const shown = ((injuryResult.data as Injury[] | null) ?? [])[0] ?? null;
    setInjury(shown);
    if (shown) logRecordView(shown.athlete_id, 'injury', shown.id);
    // Opening an injury a coach, manager or physio logged clears the family's to-do.
    if (shown?.logged_by_role && shown.can_report) {
      supabase.rpc('mark_logged_injury_seen', { p_injury_id: shown.id });
    }
    setUpdates((updatesResult.data as InjuryUpdate[] | null) ?? []);
    setRehab(rehabResult?.rehab ?? null);
    setCanShare(shareResult.data === true);
    setLog(logResult.error ? null : ((logResult.data as InjuryDocumentEvent[] | null) ?? []));
  }, [id, rehabOn]);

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

  async function done() {
    setAction(null);
    await load();
    listChanged();
  }

  if (injury === undefined) return null;
  if (injury === null) {
    return (
      <Screen>
        <ThemedText type="small" themeColor="textSecondary">
          This injury isn’t available.
        </ThemedText>
      </Screen>
    );
  }

  const isCommittee =
    profile?.status === 'approved' && hasRole(profile, 'committee', 'admin');
  const acknowledged = acknowledgementText(injury, formatDateTime);
  const hasDocuments = updates.some((u) => u.document_path && !u.document_removed_at);

  return (
    <Screen refreshing={refreshing} onRefresh={onRefresh}>
      <View style={styles.header}>
        <ThemedText type="subtitle" accessibilityRole="header">{injury.body_area}</ThemedText>
        <View style={styles.row}>
          <ThemedText themeColor="textSecondary" style={styles.grow} numberOfLines={1}>
            {injury.athlete_name ?? 'Unnamed athlete'}
          </ThemedText>
          <StatusPill status={injury.status} />
        </View>
      </View>

      {injury.concussion ? (
        <Card>
          <ThemedText type="cardTitle">Possible concussion</ThemedText>
          <ThemedText type="small">
            If in doubt, sit them out. They need to see a doctor, and they can’t train or play
            until they’re cleared. Clearance needs a doctor’s clearance and only a physio can
            endorse it.
          </ThemedText>
        </Card>
      ) : null}

      <Card>
        <Detail label="Injured" value={formatDateString(injury.injured_on)} />
        {injury.earliest_clearance ? (
          <Detail label="Clearance from" value={formatDateString(injury.earliest_clearance)} />
        ) : null}
        <Detail label="Restrictions" value={injury.restrictions ?? 'None'} />
        <Detail
          label="Expected back"
          value={injury.expected_return ? formatDateString(injury.expected_return) : 'Not sure yet'}
        />
        {injury.seen_physio != null ? (
          <Detail label="Seen a physio" value={physioSeenText(injury)} />
        ) : null}
        {acknowledged ? <Detail label="Physio" value={acknowledged} /> : null}
        {injury.can_report && !action ? (
          <TextLink title="Change who they’ve seen" onPress={() => setAction('physio_seen')} />
        ) : null}
      </Card>

      {rehab ? <RehabCard rehab={rehab} /> : null}

      {action ? (
        <ActionForm
          injury={injury}
          action={action}
          onDone={done}
          onCancel={() => setAction(null)}
        />
      ) : (
        <>
          <ClearanceProgress
            injury={{
              ...injury,
              physio_started: physioStarted(injury.status, updates),
              can_sign_off: writesAsPhysio(injury),
            }}
            sentBack={wasSentBack(injury.status, updates)}
          />
          {injury.can_acknowledge ? (
            <Button title="Confirm injury" onPress={() => setAction('acknowledge')} />
          ) : null}
          <GovernanceChecks injury={injury} />
          <Actions
            injury={injury}
            isCommittee={isCommittee}
            onChoose={setAction}
            onLookedOver={done}
          />
        </>
      )}

      <View style={styles.section}>
        <ThemedText type="section">History</ThemedText>
        {updates.map((update) => (
          <UpdateCard
            key={update.id}
            update={update}
            forRecord={acceptedForRecord(update, updates)}
            canShare={canShare}
            log={
              log && update.document_path
                ? log.filter((e) => e.document_path === update.document_path)
                : null
            }
          />
        ))}
        {hasDocuments ? (
          <ThemedText type="small" themeColor="textSecondary">
            {canShare && injury.can_review_automatic
              ? 'HQ accepted this clearance and it is waiting for the committee to look it over, so you can Share its documents to keep them in the club’s records. Each share is recorded and shown to the athlete, their guardians and admins.'
              : canShare
                ? 'This clearance is waiting for the committee, so you can Share its documents to keep them in the club’s records. Each share is recorded and shown to the athlete, their guardians and admins.'
                : 'Documents open in the app only. Every view and share is recorded and shown to the athlete, their guardians and admins.'}
          </ThemedText>
        ) : null}
      </View>

      <RaiseConcernLink
        context={`${injury.athlete_name ?? 'An athlete'}’s ${injury.body_area.toLowerCase()} injury`}
      />
    </Screen>
  );
}

function TextLink({ title, onPress }: { title: string; onPress: () => void }) {
  const theme = useTheme();
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={styles.link}>
      <ThemedText type="smallBold" style={{ color: theme.tint }}>
        {title}
      </ThemedText>
    </Pressable>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.detail}>
      <ThemedText type="small" themeColor="textSecondary" style={styles.detailLabel}>
        {label}
      </ThemedText>
      <ThemedText type="small" style={styles.grow}>
        {value}
      </ThemedText>
    </View>
  );
}

/**
 * One of the athlete's physios (who adds updates but doesn't report for the
 * athlete) signs off clearance while the injury is open, without it being
 * asked for; a committee member still accepts it (Matt, 5 December 2026).
 */
function canSignOff(injury: Injury) {
  return injury.status === 'injured' && writesAsPhysio(injury);
}

/**
 * The member is one of the athlete's physios (they add updates but don't
 * report for the athlete): their sign-off or endorsement clears the athlete
 * to play at once.
 */
function writesAsPhysio(injury: Injury) {
  return !!injury.can_update && !injury.can_report;
}

/** The buttons for whatever the member can do next; the steps above them say whose turn it is. */
function Actions({
  injury,
  isCommittee,
  onChoose,
  onLookedOver,
}: {
  injury: Injury;
  isCommittee: boolean;
  onChoose: (action: Action) => void;
  /** After the member has looked over HQ's automatic acceptance. */
  onLookedOver: () => void;
}) {
  // HQ accepted a physio's clearance after governance checks: a committee
  // member looks it over, or sends it back (Matt, 8 December 2026).
  if (injury.can_review_automatic) {
    return <LookOver injury={injury} onChoose={onChoose} onLookedOver={onLookedOver} />;
  }
  // The athlete, a guardian or one of the athlete's physios adds updates; only
  // the athlete or a guardian asks for clearance, and one of the athlete's
  // physios can sign it off without it being asked for.
  const canUpdate = injury.can_update ?? injury.can_report;
  if ((canUpdate || injury.can_report) && injury.status === 'injured') {
    return (
      <View style={styles.actions}>
        {canUpdate ? (
          <Button title="Add physio update" onPress={() => onChoose('update')} />
        ) : null}
        {injury.can_report ? (
          <Button
            title="Ask for clearance"
            variant="secondary"
            onPress={() => onChoose('clearance')}
          />
        ) : null}
        {canSignOff(injury) ? (
          <Button
            title="Clear to play"
            variant="secondary"
            onPress={() => onChoose('sign_off')}
          />
        ) : null}
      </View>
    );
  }
  if (injury.waiting_for_me && injury.status === 'clearance_requested') {
    return (
      <View style={styles.actions}>
        <Button
          title={writesAsPhysio(injury) ? 'Clear to play' : 'Endorse clearance'}
          onPress={() => onChoose('endorse')}
        />
        <Button title="Send back" variant="secondary" onPress={() => onChoose('send_back')} />
      </View>
    );
  }
  if (injury.waiting_for_me && (injury.status === 'coach_endorsed' || awaitsAcceptance(injury))) {
    return (
      <View style={styles.actions}>
        <Button title="Accept clearance" onPress={() => onChoose('accept')} />
        <Button title="Send back" variant="secondary" onPress={() => onChoose('send_back')} />
      </View>
    );
  }
  // The committee can also send back a request a coach hasn't looked at yet,
  // but not their own or their own child's (`can_report`), as the database
  // never asks them to sign those off.
  if (isCommittee && !injury.can_report && injury.status === 'clearance_requested') {
    return (
      <View style={styles.actions}>
        <Button title="Send back" variant="secondary" onPress={() => onChoose('send_back')} />
      </View>
    );
  }
  // Everyone else reads whose turn it is in the steps above.
  return null;
}

/** Looking over a clearance HQ accepted: fine as it is, or send it back. */
function LookOver({
  injury,
  onChoose,
  onLookedOver,
}: {
  injury: Injury;
  onChoose: (action: Action) => void;
  onLookedOver: () => void;
}) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function lookedOver() {
    setSaving(true);
    setError(null);
    const { error: failed } = await supabase.rpc('review_automatic_acceptance', {
      p_injury_id: injury.id,
    });
    setSaving(false);
    if (failed) {
      setError(failed.message);
      return;
    }
    onLookedOver();
  }
  return (
    <View style={styles.actions}>
      <Button title="Looked over" onPress={lookedOver} busy={saving} />
      <Button title="Send back" variant="secondary" onPress={() => onChoose('send_back')} />
      {error ? <ErrorText>{error}</ErrorText> : null}
      <ThemedText type="small" themeColor="textSecondary">
        Sending it back makes them injured again, with your reason in the history.
      </ThemedText>
    </View>
  );
}

/**
 * The governance checks HQ ran on a physio's clearance, for the committee and
 * admins who see them: what passed, and why it was left with the committee
 * when one didn't (Matt, 8 December 2026).
 */
function GovernanceChecks({ injury }: { injury: Injury }) {
  const checks = injury.governance_checks;
  if (!checks?.length) return null;
  const reviewed = injury.automatic_reviewed_at
    ? `Looked over by ${injury.automatic_reviewed_by_name ?? 'a committee member'}, ${formatDateTime(new Date(injury.automatic_reviewed_at))}.`
    : null;
  return (
    <Card>
      <ThemedText type="cardTitle">Governance checks</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        {injury.governance_passed
          ? 'Every check passed, so HQ accepted this clearance for the record.'
          : 'A check didn’t pass, so HQ left this clearance with the committee to accept.'}
      </ThemedText>
      {checks.map((check) => (
        <StatusLine
          key={check.key}
          text={check.detail}
          tone={check.passed ? 'done' : 'attention'}
        />
      ))}
      {reviewed ? (
        <ThemedText type="small" themeColor="textSecondary">
          {reviewed}
        </ThemedText>
      ) : null}
    </Card>
  );
}

const actionText: Record<
  Action,
  { title: string; notesLabel: string; placeholder: string; submit: string }
> = {
  update: {
    title: 'Physio update',
    notesLabel: 'What did the physio say?',
    placeholder: 'Progress, treatment and what to do next',
    submit: 'Save update',
  },
  clearance: {
    title: 'Ask for clearance',
    notesLabel: 'Notes (optional)',
    placeholder: 'Anything the coach or committee should know',
    submit: 'Ask for clearance',
  },
  endorse: {
    title: 'Endorse clearance',
    notesLabel: 'Notes (optional)',
    placeholder: 'For example, trained fully on Tuesday',
    submit: 'Endorse',
  },
  accept: {
    title: 'Accept clearance',
    notesLabel: 'Notes (optional)',
    placeholder: 'Anything to record with the clearance',
    submit: 'Accept and clear to play',
  },
  send_back: {
    title: 'Send back',
    notesLabel: 'Why is it being sent back?',
    placeholder: 'For example, the letter needs the physio’s signature',
    submit: 'Send back',
  },
  acknowledge: {
    title: 'Confirm the injury',
    notesLabel: 'Your assessment (optional)',
    placeholder: 'For example, seen at training: mild sprain, no swelling',
    submit: 'Confirm',
  },
  sign_off: {
    title: 'Clear to play',
    notesLabel: 'Your assessment',
    placeholder: 'For example, full strength and pain-free at training',
    submit: 'Clear to play',
  },
  physio_seen: {
    title: 'Who they’ve seen',
    notesLabel: '',
    placeholder: '',
    submit: 'Save',
  },
};

function ActionForm({
  injury,
  action,
  onDone,
  onCancel,
}: {
  injury: Injury;
  action: Action;
  onDone: () => void;
  onCancel: () => void;
}) {
  // A physio writing their own update (they add updates but don't report for
  // the athlete) reads it in their own words, not as if relaying a physio.
  const byPhysio = (action === 'update' || action === 'sign_off') && !injury.can_report;
  const text =
    action === 'update' && byPhysio
      ? physioUpdateText
      : action === 'accept' && awaitsAcceptance(injury)
        ? acceptForRecordText
        : action === 'endorse' && writesAsPhysio(injury)
          ? physioEndorseText
          : actionText[action];
  const [notes, setNotes] = useState('');
  const [restrictions, setRestrictions] = useState(injury.restrictions ?? '');
  const [expectedReturn, setExpectedReturn] = useState(injury.expected_return);
  const [attachment, setAttachment] = useState<DocumentPicker.DocumentPickerAsset | null>(null);
  const [rule, setRule] = useState<DocumentRule>('letter');
  const [shows, setShows] = useState<PhotoShows>('letter');
  const [confirmed, setConfirmed] = useState(false);
  const [concussion, setConcussion] = useState(!!injury.concussion);
  const [fromDoctor, setFromDoctor] = useState(false);
  const [physioSeen, setPhysioSeen] = useState(() => physioSeenFrom(injury));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const allowsDocument = action === 'update' || action === 'clearance' || action === 'sign_off';
  const isPhoto = !!attachment && attachment.mimeType !== 'application/pdf';
  // Anyone who adds updates can mark a possible concussion; only a physio
  // (who adds updates but doesn't report for the athlete) can rule one out.
  const showConcussion = action === 'update' && (!injury.concussion || !injury.can_report);
  const concussionClearance =
    (action === 'clearance' || action === 'sign_off') && !!injury.concussion;

  useEffect(() => {
    if (!allowsDocument) return;
    supabase
      .rpc('injury_document_rule', { p_athlete_id: injury.athlete_id })
      .then(({ data }) => setRule((data as DocumentRule | null) ?? 'letter'));
  }, [allowsDocument, injury.athlete_id]);

  async function pickDocument() {
    const result = await DocumentPicker.getDocumentAsync({
      type: DOCUMENT_TYPES,
      copyToCacheDirectory: true,
    });
    if (!result.canceled) {
      setAttachment(result.assets[0]);
      setShows('letter');
      setConfirmed(false);
      setError(null);
    }
  }

  async function submit() {
    const seenProblem = action === 'physio_seen' ? physioSeenProblem(physioSeen) : null;
    if (seenProblem) {
      setError(seenProblem);
      return;
    }
    if ((action === 'update' || action === 'send_back') && !notes.trim()) {
      setError(
        action === 'update'
          ? byPhysio
            ? 'Write your update.'
            : 'Write what the physio said.'
          : 'Say why it’s being sent back.',
      );
      return;
    }
    if (action === 'sign_off' && !notes.trim()) {
      setError('Write your assessment.');
      return;
    }
    if (action === 'sign_off' && !clearanceOpen(injury, new Date())) {
      setError(
        `After a concussion, they can be cleared from ${formatDateString(injury.earliest_clearance!)}.`,
      );
      return;
    }
    if (action === 'sign_off' && concussionClearance && !attachment) {
      setError('Attach the doctor’s clearance.');
      return;
    }
    if (action === 'update' && !expectedReturn) {
      setError('Choose when they’re expected back.');
      return;
    }
    if (action === 'clearance' && !clearanceOpen(injury, new Date())) {
      setError(
        `After a concussion, clearance can be asked for from ${formatDateString(injury.earliest_clearance!)}.`,
      );
      return;
    }
    if (action === 'clearance' && !attachment) {
      setError(
        concussionClearance
          ? 'Attach the doctor’s clearance.'
          : 'Attach proof of clearance, such as a letter from the physio.',
      );
      return;
    }
    if (concussionClearance && !fromDoctor) {
      setError('After a concussion, confirm the clearance is from a doctor.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const path = attachment
        ? await uploadInjuryDocument(injury, attachment, rule, confirmed ? shows : null)
        : null;
      const { error: rpcError } = await rpc(path);
      if (rpcError) throw new Error(rpcError.message);
      onDone();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong. Try again.');
    } finally {
      setSaving(false);
    }
  }

  function rpc(path: string | null) {
    const p_injury_id = injury.id;
    switch (action) {
      case 'update':
        return supabase.rpc('add_injury_update', {
          p_injury_id,
          p_notes: notes,
          p_restrictions: restrictions,
          p_expected_return: expectedReturn,
          p_document_path: path,
          p_document_name: attachment?.name ?? null,
          // Only sent when it changes, so an update doesn't repeat it.
          p_concussion: concussion === !!injury.concussion ? null : concussion,
        });
      case 'clearance':
        return supabase.rpc('request_clearance', {
          p_injury_id,
          p_notes: notes,
          p_document_path: path,
          p_document_name: attachment?.name ?? null,
          p_doctor_clearance: concussionClearance && fromDoctor,
        });
      case 'sign_off':
        return supabase.rpc('physio_sign_off_clearance', {
          p_injury_id,
          p_notes: notes,
          p_document_path: path,
          p_document_name: attachment?.name ?? null,
          p_doctor_clearance: concussionClearance && fromDoctor,
        });
      case 'endorse':
        return supabase.rpc('endorse_clearance', {
          p_injury_id,
          p_notes: notes,
        });
      case 'accept':
        return supabase.rpc('accept_clearance', {
          p_injury_id,
          p_notes: notes,
        });
      case 'send_back':
        return supabase.rpc('send_back_clearance', {
          p_injury_id,
          p_notes: notes,
        });
      case 'acknowledge':
        return supabase.rpc('acknowledge_injury', {
          p_injury_id,
          p_notes: notes,
          p_expected_return: expectedReturn,
        });
      case 'physio_seen':
        return supabase.rpc('update_injury_physio_seen', {
          p_injury_id,
          ...physioSeenArgs(physioSeen),
        });
    }
  }

  return (
    <View style={styles.form}>
      <ThemedText type="section">{text.title}</ThemedText>
      {action === 'physio_seen' ? (
        <PhysioSeenFields value={physioSeen} onChange={setPhysioSeen} />
      ) : (
        <TextField
          label={text.notesLabel}
          value={notes}
          onChangeText={setNotes}
          placeholder={text.placeholder}
          multiline
          maxLength={4000}
        />
      )}
      {action === 'sign_off' ? (
        <ThemedText type="small" themeColor="textSecondary">
          Clears them to play straight away, without the athlete asking, so their coaches see them
          as cleared at once, registers included. Attach your report or letter: HQ then checks it
          and accepts it for the record, or leaves it with the committee if a check fails (never
          after a concussion). Your assessment goes in the history, which everyone who sees this
          injury reads.
        </ThemedText>
      ) : null}
      {action === 'acknowledge' ? (
        <ThemedText type="small" themeColor="textSecondary">
          Confirms the injury from your own assessment, such as at training. You don’t need to
          have seen a report. Your assessment and when they’re expected back go in the history,
          which everyone who sees this injury reads.
        </ThemedText>
      ) : null}
      {action === 'acknowledge' ? (
        <DateField
          label="Expected back"
          value={expectedReturn}
          onChange={setExpectedReturn}
          quickPicks={returnQuickPicks}
          emptyLabel="Not sure yet"
          clearLabel="Not sure yet"
        />
      ) : null}
      {action === 'update' ? (
        <>
          <TextField
            label="Restrictions"
            value={restrictions}
            onChangeText={setRestrictions}
            placeholder="Leave empty if there are none"
            maxLength={1000}
          />
          <DateField
            label="Expected back"
            value={expectedReturn}
            onChange={setExpectedReturn}
            quickPicks={returnQuickPicks}
          />
        </>
      ) : null}
      {showConcussion ? (
        <ToggleRow
          label={
            injury.concussion
              ? 'Still a possible concussion. Turn off only if a doctor has ruled it out.'
              : 'Possible concussion: a knock to the head, face or neck, or any sign of concussion'
          }
          accessibilityLabel="Possible concussion"
          value={concussion}
          onChange={setConcussion}
        />
      ) : null}
      {concussionClearance ? (
        <ToggleRow
          label="This is a doctor’s clearance to return to training and play."
          accessibilityLabel="This is a doctor’s clearance"
          value={fromDoctor}
          onChange={setFromDoctor}
        />
      ) : null}
      {allowsDocument ? (
        <View style={styles.document}>
          <ThemedText type="smallBold">
            {concussionClearance
              ? 'Doctor’s clearance'
              : action === 'clearance'
                ? 'Proof of clearance'
                : byPhysio
                  ? 'My report (optional)'
                  : 'Physio report (optional)'}
          </ThemedText>
          {attachment ? (
            <FileName name={attachment.name} />
          ) : (
            <ThemedText type="small" themeColor="textSecondary">
              {byPhysio && !concussionClearance ? physioDocumentHint : documentHint[rule]} Up to 10 MB. It can’t be removed once it’s sent.
            </ThemedText>
          )}
          <Button
            title={attachment ? 'Choose a different file' : 'Attach a file'}
            variant="secondary"
            onPress={pickDocument}
          />
          {isPhoto && rule !== 'photos' ? (
            <PhotoDeclaration
              athleteName={injury.athlete_name ?? 'my child'}
              byPhysio={byPhysio}
              canShowInjury={rule === 'consent'}
              shows={shows}
              onShows={(value) => {
                setShows(value);
                setConfirmed(false);
              }}
              confirmed={confirmed}
              onConfirm={setConfirmed}
            />
          ) : null}
        </View>
      ) : null}
      {action === 'accept' ? (
        <ThemedText type="small" themeColor="textSecondary">
          This clears the athlete to train and play. Check the proof in the history below first.
        </ThemedText>
      ) : null}
      <ErrorText>{error}</ErrorText>
      <Button title={text.submit} onPress={submit} busy={saving} />
      <Button title="Cancel" variant="secondary" onPress={onCancel} disabled={saving} />
    </View>
  );
}

function ToggleRow({
  label,
  accessibilityLabel,
  value,
  onChange,
}: {
  label: string;
  accessibilityLabel: string;
  value: boolean;
  onChange: (value: boolean) => void;
}) {
  const theme = useTheme();
  return (
    <Card style={styles.consent}>
      <ThemedText type="small" style={styles.grow}>
        {label}
      </ThemedText>
      <Switch
        accessibilityLabel={accessibilityLabel}
        value={value}
        onValueChange={onChange}
        trackColor={{ true: theme.accent, false: theme.backgroundSelected }}
        thumbColor={theme.text}
        {...(Platform.OS === 'web' ? { activeThumbColor: theme.onAccent } : {})}
      />
    </Card>
  );
}

/** A physio endorsing a clearance the athlete asked for, which clears them. */
const physioEndorseText = {
  title: 'Clear to play',
  notesLabel: 'Your assessment (optional)',
  placeholder: 'For example, full strength and pain-free at training',
  submit: 'Clear to play',
};

/** Accepting a physio's clearance: the athlete is already cleared to play. */
const acceptForRecordText = {
  title: 'Accept for the record',
  notesLabel: 'Notes (optional)',
  placeholder: 'Anything to record with the clearance',
  submit: 'Accept',
};

/** The physio's own update: their words and their report, not a relay. */
const physioUpdateText = {
  title: 'Physio update',
  notesLabel: 'Your update',
  placeholder: 'Your assessment, treatment and what to do next',
  submit: 'Save update',
};

const physioDocumentHint = 'A PDF or a photo of your report, not of the injury.';

const documentHint: Record<DocumentRule, string> = {
  photos: 'A PDF or photo.',
  letter: 'A PDF or a photo of the physio’s or doctor’s letter or report, not of the injury.',
  consent:
    'A PDF or a photo of the letter or report. A photo of the injury only if you consent to the club keeping it.',
};

/**
 * For an athlete under 18: what the photo shows, confirmed before it's sent.
 * A photo of the injury itself is only offered to a verified guardian, when
 * the club allows it, and needs their consent.
 */
function PhotoDeclaration({
  athleteName,
  byPhysio,
  canShowInjury,
  shows,
  onShows,
  confirmed,
  onConfirm,
}: {
  athleteName: string;
  byPhysio?: boolean;
  canShowInjury: boolean;
  shows: PhotoShows;
  onShows: (value: PhotoShows) => void;
  confirmed: boolean;
  onConfirm: (value: boolean) => void;
}) {
  const theme = useTheme();
  return (
    <View style={styles.document}>
      {canShowInjury ? (
        <ChipGroup
          label="The photo shows"
          options={[
            { value: 'letter', label: 'The letter or report' },
            { value: 'injury', label: 'The injury' },
          ]}
          selected={[shows]}
          onToggle={(value) => onShows(value)}
        />
      ) : null}
      <Card style={styles.consent}>
        <ThemedText type="small" style={styles.grow}>
          {shows === 'injury'
            ? `I’m ${athleteName}’s parent or guardian. I consent to the club keeping this photo with their injury record, where their coaches, physios, the committee members cleared to work with children and admins can view it in the app. Every view is recorded.`
            : byPhysio
              ? 'This is a photo of my report, not of the injury.'
              : 'This is a photo of the physio’s or doctor’s letter or report, not of the injury.'}
        </ThemedText>
        <Switch
          accessibilityLabel={
            shows === 'injury'
              ? 'I consent to the club keeping this photo'
              : 'This is a photo of the letter or report'
          }
          value={confirmed}
          onValueChange={onConfirm}
          trackColor={{ true: theme.accent, false: theme.backgroundSelected }}
          thumbColor={theme.text}
          {...(Platform.OS === 'web' ? { activeThumbColor: theme.onAccent } : {})}
        />
      </Card>
    </View>
  );
}

const eventLabels: Record<InjuryDocumentEvent['kind'], string> = {
  viewed: 'Viewed by',
  shared: 'Shared by',
  consented: 'Photo consent from',
  letter_declared: 'Confirmed as a photo of the letter by',
};

/**
 * One entry in the history. The committee member accepting a clearance can
 * also share its documents, to keep them in the club's records.
 */
function UpdateCard({
  update,
  forRecord,
  canShare,
  log,
}: {
  update: InjuryUpdate;
  /** A committee member's acceptance of a physio's clearance, for the record. */
  forRecord: boolean;
  canShare: boolean;
  log: InjuryDocumentEvent[] | null;
}) {
  const theme = useTheme();
  const [error, setError] = useState<string | null>(null);
  const [opening, setOpening] = useState(false);

  function view() {
    if (!update.document_path) return;
    router.push({
      pathname: '/injuries/document',
      params: {
        path: update.document_path,
        name: update.document_name ?? 'Document',
      },
    });
  }

  async function share() {
    if (!update.document_path) return;
    setOpening(true);
    setError(null);
    try {
      await shareInjuryDocument(update.document_path, update.document_name);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'That document couldn’t be opened.');
    } finally {
      setOpening(false);
    }
  }

  return (
    <Card>
      <View style={styles.row}>
        {update.kind === 'cleared' ? (
          <StatusLine text={injuryUpdateTitle(update, forRecord)} tone="done" bold style={styles.grow} />
        ) : (
          <ThemedText type="cardTitle" style={styles.grow}>
            {injuryUpdateTitle(update, forRecord)}
          </ThemedText>
        )}
        <ThemedText type="small" themeColor="textSecondary">
          {injuryAuthor(update)}
        </ThemedText>
      </View>
      <ThemedText type="small" themeColor="textSecondary">
        {formatDateTime(new Date(update.created_at))}
      </ThemedText>
      {update.notes ? (
        <ThemedText type="small" selectable>
          {update.notes}
        </ThemedText>
      ) : null}
      {update.doctor_clearance ? (
        <ThemedText type="small" themeColor="textSecondary">
          Confirmed as a doctor’s clearance.
        </ThemedText>
      ) : null}
      {update.kind === 'physio_acknowledged' && update.expected_return ? (
        <ThemedText type="small" themeColor="textSecondary">
          Expected back: {formatDateString(update.expected_return)}
        </ThemedText>
      ) : null}
      {update.kind === 'physio_update' ? (
        <ThemedText type="small" themeColor="textSecondary">
          Restrictions: {update.restrictions ?? 'None'} · Expected back:{' '}
          {update.expected_return ? formatDateString(update.expected_return) : 'Not sure yet'}
        </ThemedText>
      ) : null}
      {update.document_path ? (
        <View style={styles.document}>
          <FileName name={update.document_name ?? 'Document'} />
          {update.document_removed_at ? (
            <ThemedText type="small" themeColor="textSecondary">
              Removed {formatDateTime(new Date(update.document_removed_at))}, after the club’s keep
              period. The record of it stays.
            </ThemedText>
          ) : (
            <View style={styles.links}>
              <Pressable accessibilityRole="button" onPress={view} style={styles.link}>
                <ThemedText type="smallBold" style={{ color: theme.tint }}>
                  View
                </ThemedText>
              </Pressable>
              {canShare ? (
                <Pressable
                  accessibilityRole="button"
                  onPress={share}
                  disabled={opening}
                  style={styles.link}>
                  <ThemedText type="smallBold" style={{ color: theme.tint }}>
                    {opening ? 'Opening…' : 'Share'}
                  </ThemedText>
                </Pressable>
              ) : null}
            </View>
          )}
          <ErrorText>{error}</ErrorText>
          {log ? (
            <View>
              {log.length === 0 ? (
                <ThemedText type="small" themeColor="textSecondary">
                  Nobody has opened it yet.
                </ThemedText>
              ) : (
                log.map((e, i) => (
                  <ThemedText key={i} type="small" themeColor="textSecondary">
                    {eventLabels[e.kind]} {e.viewer_name ?? 'a former member'}
                    {e.viewer_role ? ` (${e.viewer_role.toLowerCase()})` : ''} ·{' '}
                    {formatDateTime(new Date(e.created_at))}
                  </ThemedText>
                ))
              )}
            </View>
          ) : null}
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  header: {
    gap: Spacing.one,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  grow: {
    flex: 1,
  },
  detail: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  detailLabel: {
    width: 110,
  },
  actions: {
    gap: Spacing.two,
  },
  form: {
    gap: Spacing.three,
  },
  document: {
    gap: Spacing.two,
    marginTop: Spacing.one,
  },
  section: {
    gap: Spacing.two,
  },
  links: {
    flexDirection: 'row',
    gap: Spacing.four,
  },
  link: {
    paddingVertical: Spacing.one,
  },
  consent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
});
