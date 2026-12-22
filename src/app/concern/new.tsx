import { useFocusEffect, useLocalSearchParams, usePreventRemove } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { PeoplePicker } from '@/components/people-picker';
import { Screen } from '@/components/screen';
import { DangerNow, ReportedMessage } from '@/components/safeguarding';
import { StepHeader } from '@/components/step-flow';
import { ThemedText } from '@/components/themed-text';
import { Button, ButtonRow, Card, ChipGroup, ErrorText, TextField } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { parseDate } from '@/lib/age';
import {
  concernStatusLabels,
  type ConcernPerson,
  involvesChildLabels,
  MAX_ABOUT,
  useSafeguardingContacts,
} from '@/lib/concerns';
import { type PickablePerson, withoutPerson, withPerson } from '@/lib/people-picker';
import { localDay } from '@/lib/reports';
import { supabase } from '@/lib/supabase';
import type { InvolvesChild, Message, MyConcern } from '@/lib/types';

const involvesOptions = Object.keys(involvesChildLabels) as InvolvesChild[];

/** One question at a time: only what happened has to be filled in (SG-4). */
const STEPS = [
  { title: 'What happened?', next: 'Next: who it’s about' },
  { title: 'Who and when?', next: 'Next: your name' },
  { title: 'Show your name?', next: '' },
];

/** What the phone's own back button or swipe asks for. */
const BACK_ACTIONS = ['GO_BACK', 'POP'];

/**
 * Anyone signed in, guests and people waiting for approval included, tells
 * the club about something that worries them, in three short steps. 000 is at
 * the top of every step with everyone else to call one tap under it, and the
 * concerns they've raised before are listed with where each is up to.
 */
export default function RaiseConcernScreen() {
  // Where they came from, for example a message or an injury, and the
  // message they're reporting, which the concern keeps a copy of.
  const { context, message: messageId } = useLocalSearchParams<{ context?: string; message?: string }>();
  const [message, setMessage] = useState<Pick<Message, 'sender_name' | 'created_at' | 'body'> | null>(null);
  const contacts = useSafeguardingContacts();
  const [contactsOpen, setContactsOpen] = useState(false);
  const [step, setStep] = useState(0);
  const [leaving, setLeaving] = useState(false);
  const [body, setBody] = useState('');
  const [aboutText, setAboutText] = useState('');
  const [about, setAbout] = useState<PickablePerson[]>([]);
  const [people, setPeople] = useState<ConcernPerson[]>([]);
  const [happened, setHappened] = useState('');
  const [involves, setInvolves] = useState<InvolvesChild>('unsure');
  const [anonymous, setAnonymous] = useState(false);
  const [contactOk, setContactOk] = useState(true);
  const [contactDetails, setContactDetails] = useState('');
  const [mine, setMine] = useState<MyConcern[]>([]);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const [peopleResult, mineResult, messageResult] = await Promise.all([
      supabase.rpc('concern_people'),
      supabase.rpc('my_concerns'),
      messageId
        ? supabase.from('messages').select('sender_name, created_at, body').eq('id', messageId).maybeSingle()
        : Promise.resolve({ data: null }),
    ]);
    setPeople((peopleResult.data as ConcernPerson[] | null) ?? []);
    setMine((mineResult.data as MyConcern[] | null) ?? []);
    setMessage((messageResult.data as Pick<Message, 'sender_name' | 'created_at' | 'body'> | null) ?? null);
  }, [messageId]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  // Going back from a later step goes to the step before, so nobody loses what
  // they've written. Anything else that closes the screen still does.
  usePreventRemove(step > 0 && !sent && !leaving, ({ data, repeat }) => {
    if (BACK_ACTIONS.includes(data.action.type)) {
      back();
      return;
    }
    setLeaving(true);
    repeat();
  });

  async function send() {
    const happenedOn = parseDate(happened);
    if (!body.trim()) {
      setError('Say what happened.');
      return;
    }
    if (happenedOn === undefined) {
      setError('Enter the date as DD/MM/YYYY, or leave it blank.');
      return;
    }
    setBusy(true);
    setError(null);
    const { error: rpcError } = await supabase.rpc('raise_concern', {
      p_body: body,
      p_about_text: aboutText,
      p_about_member_ids: about.map((p) => p.id),
      p_happened_on: happenedOn,
      p_involves_child: involves,
      p_contact_ok: !anonymous && contactOk,
      p_contact_details: contactDetails,
      p_anonymous: anonymous,
      p_context: context ?? null,
      p_message_id: messageId ?? null,
    });
    setBusy(false);
    if (rpcError) {
      setError(rpcError.message);
      return;
    }
    setSent(true);
    setBody('');
    setAboutText('');
    setAbout([]);
    setHappened('');
    setContactDetails('');
    load();
  }

  /** Checks what this step asks for, then goes on. */
  function next() {
    if (step === 0 && !body.trim()) {
      setError('Say what happened.');
      return;
    }
    if (step === 1 && parseDate(happened) === undefined) {
      setError('Enter the date as DD/MM/YYYY, or leave it blank.');
      return;
    }
    setError(null);
    setStep(step + 1);
  }

  function back() {
    setError(null);
    setStep(step - 1);
  }

  const footer = sent ? undefined : (
    <>
      <ErrorText>{error}</ErrorText>
      <ButtonRow>
        {step > 0 ? (
          <Button title="Back" variant="secondary" onPress={back} disabled={busy} />
        ) : null}
        {step < STEPS.length - 1 ? (
          <Button title={STEPS[step].next} onPress={next} />
        ) : (
          <Button title="Send to the club" onPress={send} busy={busy} />
        )}
      </ButtonRow>
    </>
  );

  return (
    // A new step starts at its top, whatever the last one was scrolled to.
    <Screen key={sent ? 'sent' : step} footer={footer}>
      <DangerNow
        contacts={contacts}
        open={contactsOpen}
        onToggle={() => setContactsOpen((open) => !open)}
      />

      {sent ? (
        <Card>
          <ThemedText type="cardTitle">Thank you for telling us</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            The club’s Child Safety Officers, Complaints Managers and admins can see it now. You
            can see where it’s up to below. If a child is in danger, call 000.
          </ThemedText>
        </Card>
      ) : (
        <StepHeader step={step + 1} of={STEPS.length} title={STEPS[step].title} />
      )}

      {!sent && step === 0 ? (
        <View style={styles.group}>
          {message ? (
            <>
              <ReportedMessage
                title="The message you’re reporting"
                senderName={message.sender_name}
                sentAt={message.created_at}
                body={message.body}
              />
              <ThemedText type="small" themeColor="textSecondary">
                A copy of this message is kept with your concern, so the people who look into it
                can read it even if the message is later removed.
              </ThemedText>
            </>
          ) : context ? (
            <ThemedText type="small" themeColor="textSecondary">
              About: {context}
            </ThemedText>
          ) : null}
          <TextField
            label="In your own words"
            value={body}
            onChangeText={setBody}
            placeholder="What you saw, heard or were told"
            multiline
            maxLength={5000}
          />
          <ThemedText type="small" themeColor="textSecondary">
            Anything that worries you: how a child is being treated, something someone said or did,
            or a message that didn’t feel right. You don’t need to be sure. The club’s Child Safety
            Officers, Complaints Managers and admins see it, but not anyone it’s about.
          </ThemedText>
          <ChipGroup
            label="Is a child’s safety involved?"
            options={involvesOptions.map((v) => ({ value: v, label: involvesChildLabels[v] }))}
            selected={[involves]}
            onToggle={setInvolves}
          />
        </View>
      ) : null}

      {!sent && step === 1 ? (
        <View style={styles.group}>
          <ThemedText type="small" themeColor="textSecondary">
            Leave blank anything you don’t know.
          </ThemedText>
          <PeoplePicker
            label="Who is it about? (optional)"
            hint="Search the club’s coaches, managers, physios, committee and admins. You can name more than one."
            people={people}
            selected={about}
            onAdd={(p) => setAbout((list) => withPerson(list, p))}
            onRemove={(p) => setAbout((list) => withoutPerson(list, p.id))}
            max={MAX_ABOUT}
            searchLabel="Search by name"
            noneChosen="Nobody named yet."
          />
          <TextField
            label="Anyone else, in your words (optional)"
            value={aboutText}
            onChangeText={setAboutText}
            placeholder="A name or a description, if they’re not in the search"
            maxLength={300}
          />
          <TextField
            label="When did it happen? (optional)"
            value={happened}
            onChangeText={setHappened}
            placeholder="DD/MM/YYYY"
            keyboardType="numbers-and-punctuation"
            maxLength={10}
          />
        </View>
      ) : null}

      {!sent && step === 2 ? (
        <View style={styles.group}>
          <ChipGroup
            options={[
              { value: 'show', label: 'Show my name' },
              { value: 'hide', label: 'Don’t show my name' },
            ]}
            selected={[anonymous ? 'hide' : 'show']}
            onToggle={(v) => setAnonymous(v === 'hide')}
          />
          {anonymous ? (
            <ThemedText type="small" themeColor="textSecondary">
              The people who look into it won’t see who you are, so they can’t ask you more. The app
              still keeps it with your account, so you can see where it’s up to.
            </ThemedText>
          ) : (
            <>
              <ChipGroup
                label="Can they contact you about it?"
                options={[
                  { value: 'yes', label: 'Yes' },
                  { value: 'no', label: 'No' },
                ]}
                selected={[contactOk ? 'yes' : 'no']}
                onToggle={(v) => setContactOk(v === 'yes')}
              />
              {contactOk ? (
                <TextField
                  label="Best way to reach you (optional)"
                  value={contactDetails}
                  onChangeText={setContactDetails}
                  placeholder="Phone number, or a good time to call"
                  maxLength={300}
                />
              ) : null}
            </>
          )}
        </View>
      ) : null}

      {(sent || step === 0) && mine.length > 0 ? (
        <View style={styles.group}>
          <ThemedText type="section">Concerns you’ve raised</ThemedText>
          {mine.map((c) => (
            <Card key={c.id}>
              <ThemedText type="small">
                {c.reference ? `${c.reference} · ` : ''}
                {localDay(c.created_at)}
                {c.about_text ? ` · ${c.about_text}` : ''}
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {concernStatusLabels[c.status]}
                {c.anonymous ? ' · your name not shown' : ''}
              </ThemedText>
            </Card>
          ))}
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  group: { gap: Spacing.two },
});
