import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { FieldRow } from '@/components/columns';
import { DateField } from '@/components/date-field';
import { PolicyLinks } from '@/components/policy-links';
import { Screen } from '@/components/screen';
import { ChoiceRow, StepHeader, SummaryRow } from '@/components/step-flow';
import { ThemedText } from '@/components/themed-text';
import { Button, Card, ChipGroup, ErrorText, TextField } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatDate, parseDate, under13Message } from '@/lib/age';
import { looksLikeSetupCode } from '@/lib/first-admin';
import { useAuth } from '@/lib/auth';
import { useSquads } from '@/lib/club';
import {
  firstJoinProblem,
  isChildAthlete,
  joinRoleHelp,
  joinsAGroup,
  joinStepProblem,
  joinSteps,
  joinStepTitle,
  type JoinAnswers,
} from '@/lib/join-steps';
import { requestableRoles, roleLabels } from '@/lib/labels';
import { isHiddenAppleEmail, nameFromSignIn } from '@/lib/sign-in';
import { supabase } from '@/lib/supabase';
import { volunteerScreeningLabels } from '@/lib/safety';
import type { AppRole, VolunteerScreening } from '@/lib/types';
import { newestGroups, useTeams } from '@/lib/use-teams';

export default function JoinScreen() {
  const { session, profile, refresh } = useAuth();
  const groups = newestGroups(useTeams());
  const word = useSquads() ? 'squad' : 'team';
  // Apple gives a name only on the first sign-in, and the app saves it to the
  // sign-in's own details (signInWithApple), after the profile was made.
  const [fullName, setFullName] = useState(
    profile?.full_name || nameFromSignIn(session?.user.user_metadata) || '',
  );
  const [playhqEmail, setPlayhqEmail] = useState(profile?.playhq_email ?? '');
  const [role, setRole] = useState<AppRole | null>(profile?.requested_role ?? null);
  const [teamId, setTeamId] = useState<string | null>(profile?.requested_team_id ?? null);
  const [dateOfBirth, setDateOfBirth] = useState(formatDate(profile?.declared_date_of_birth));
  const [guardianEmail, setGuardianEmail] = useState(profile?.guardian_email ?? '');
  const [task, setTask] = useState(profile?.volunteer_task ?? '');
  const [from, setFrom] = useState(profile?.volunteer_from ?? null);
  const [until, setUntil] = useState(profile?.volunteer_until ?? null);
  const [screening, setScreening] = useState<VolunteerScreening | null>(
    profile?.volunteer_screening ?? null,
  );
  const [cardNumber, setCardNumber] = useState(profile?.declared_wwcc_number ?? '');
  const [childCode, setChildCode] = useState('');
  // A parent whose child won't use the app asks the club to add the child.
  const [noApp, setNoApp] = useState(false);
  const [childName, setChildName] = useState('');
  const [childDob, setChildDob] = useState('');
  const [childTeamId, setChildTeamId] = useState<string | null>(null);
  const [password, setPassword] = useState('');
  const [needsPassword, setNeedsPassword] = useState(false);
  // A new club with no admin yet, and a setup code waiting to be used: the
  // person setting the club up becomes its first admin here.
  const [setupOpen, setSetupOpen] = useState(false);
  const [setupCode, setSetupCode] = useState('');
  const [settingUp, setSettingUp] = useState(false);
  const [setupError, setSetupError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Turned away for being under 13: the form stays, so a parent who typed
  // their child's date can correct it, and a child can delete the sign-in.
  const [tooYoung, setTooYoung] = useState(false);
  const theme = useTheme();

  // The request is asked for in short steps; which ones depends on the role.
  const [step, setStep] = useState(0);
  const steps = joinSteps(role);
  const current = steps[Math.min(step, steps.length - 1)];

  // Parents and guardians follow their children into squads and teams.
  const showTeams = joinsAGroup(role);
  const dob = parseDate(dateOfBirth);
  const guardian = role === 'guardian';
  // A child athlete needs a parent or guardian linked before the app opens for
  // them. Under 13 they can't join at all, so they aren't asked for a parent.
  const child = isChildAthlete(role, dateOfBirth);
  const volunteer = role === 'volunteer';
  // Apple's "Hide My Email" signs in with a relay address an admin can't
  // match to PlayHQ. Apple's guidelines say not to then insist on a personal
  // email, so the PlayHQ email stays optional and the form says how it helps.
  const hiddenEmail = isHiddenAppleEmail(session?.user.email);
  const answers: JoinAnswers = {
    fullName,
    dateOfBirth,
    role,
    guardianEmail,
    noApp,
    childName,
    childDob,
    childCode,
    task,
    from,
    until,
    screening,
    cardNumber,
    playhqEmail,
    needsPassword,
    password,
  };

  useEffect(() => {
    supabase.rpc('join_password_required').then(({ data }) => setNeedsPassword(data === true));
    supabase.rpc('first_admin_setup_open').then(({ data }) => setSetupOpen(data === true));
  }, []);

  async function becomeFirstAdmin() {
    if (!fullName.trim()) {
      setSetupError('Please enter your name above first.');
      return;
    }
    if (!looksLikeSetupCode(setupCode)) {
      setSetupError('Enter the 12-character setup code from FirstPass, such as 7KQ4-MD2P-XY9Z.');
      return;
    }
    setSettingUp(true);
    setSetupError(null);
    // A wrong code comes back as a message, not an error, so the database
    // can keep count of wrong tries.
    const { data: refused, error: rpcError } = await supabase.rpc('claim_first_admin', {
      p_code: setupCode,
      p_full_name: fullName,
    });
    setSettingUp(false);
    if (rpcError || refused) {
      setSetupError(rpcError?.message ?? String(refused));
      return;
    }
    await refresh();
    // The club's first admin starts at the list of what a new club needs.
    router.replace('/admin/setup');
  }

  /** Shows what a step still needs: someone under 13 gets the message with Delete account. */
  function showProblem(problem: string | null) {
    setTooYoung(problem === under13Message);
    setError(problem === under13Message ? null : problem);
  }

  function next() {
    const problem = joinStepProblem(current, answers);
    showProblem(problem);
    if (!problem) setStep(step + 1);
  }

  function back() {
    showProblem(null);
    setStep(Math.max(0, step - 1));
  }

  async function submit() {
    // Each step checked itself on the way here; an edited request may still
    // have something missing, so go back to the step that needs it.
    const missing = firstJoinProblem(answers);
    if (missing) {
      setStep(steps.indexOf(missing.step));
      showProblem(missing.problem);
      return;
    }
    setSaving(true);
    setError(null);
    setTooYoung(false);
    // A wrong club password comes back as a message, not an error, so the
    // database can keep count of wrong tries.
    const { data: refused, error: rpcError } = await supabase.rpc('submit_join_request', {
      p_full_name: fullName,
      p_playhq_email: playhqEmail,
      p_requested_role: role,
      p_requested_team_id: showTeams ? teamId : null,
      p_join_password: needsPassword ? password : null,
      p_date_of_birth: dob,
      p_guardian_email: child ? guardianEmail : null,
    });
    if (refused === under13Message) {
      setSaving(false);
      // Back to the date of birth, so a parent who typed their child's can correct it.
      setStep(0);
      setTooYoung(true);
      return;
    }
    if (rpcError || refused) {
      setSaving(false);
      setError(rpcError?.message ?? String(refused));
      return;
    }
    if (volunteer) {
      const { error: detailsError } = await supabase.rpc('set_my_volunteer_details', {
        p_task: task,
        p_from: from,
        p_until: until,
        p_screening: screening,
        p_card_number: screening === 'card' ? cardNumber : null,
      });
      if (detailsError) {
        setSaving(false);
        await refresh();
        setError(detailsError.message);
        return;
      }
    }
    if (guardian && noApp) {
      const { error: childError } = await supabase.rpc('request_no_app_child', {
        p_full_name: childName,
        p_date_of_birth: parseDate(childDob),
        p_team_id: childTeamId,
      });
      if (childError) {
        setSaving(false);
        await refresh();
        setError(
          `Your request is sent, but your child wasn’t: ${childError.message} You can add them from the next screen.`,
        );
        return;
      }
    }
    if (guardian && !noApp && childCode.trim()) {
      // A wrong code comes back as a message: the request is sent, so they
      // can try the code again from Home.
      const { data: codeRefused, error: codeError } = await supabase.rpc('enter_child_code', {
        p_code: childCode,
      });
      if (codeError || codeRefused) {
        setSaving(false);
        await refresh();
        setError(
          `Your request is sent, but the code didn’t work: ${codeError?.message ?? String(codeRefused)} You can enter it again from the next screen.`,
        );
        return;
      }
    }
    setSaving(false);
    await refresh();
    router.back();
  }

  const groupName = (id: string | null) => groups.find((t) => t.id === id)?.name;

  return (
    <Screen>
      <StepHeader
        step={steps.indexOf(current) + 1}
        of={steps.length}
        title={joinStepTitle(current, role, word)}
      />

      {current === 'you' ? (
        <>
          <FieldRow>
            <TextField
              label="Your name"
              value={fullName}
              onChangeText={setFullName}
              autoComplete="name"
              textContentType="name"
            />
            <TextField
              label="Date of birth"
              value={dateOfBirth}
              onChangeText={(text) => {
                setDateOfBirth(text);
                setTooYoung(false);
              }}
              placeholder="DD/MM/YYYY"
              keyboardType="numbers-and-punctuation"
              maxLength={10}
            />
          </FieldRow>
          <ThemedText type="small" themeColor="textSecondary">
            A club admin checks your date of birth against PlayHQ or ID. It decides whether the club’s rules for
            under 18s apply to you.
          </ThemedText>
          {setupOpen ? (
            <Card>
              <ThemedText type="cardTitle">Setting up this club?</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                This club has no admin yet. If FirstPass gave you a setup code, enter your name
                above and the code here to become the club’s first admin. The code works once.
                Everyone else taps Next and asks to join.
              </ThemedText>
              <TextField
                label="Setup code"
                value={setupCode}
                onChangeText={setSetupCode}
                placeholder="7KQ4-MD2P-XY9Z"
                autoCapitalize="characters"
                autoCorrect={false}
                autoComplete="off"
                maxLength={20}
              />
              <ErrorText>{setupError}</ErrorText>
              <Button
                title="Become the club’s admin"
                variant="secondary"
                onPress={becomeFirstAdmin}
                busy={settingUp}
              />
            </Card>
          ) : null}
        </>
      ) : null}

      {current === 'role' ? (
        <>
          <ThemedText type="small" themeColor="textSecondary">
            Choose the one that best describes you. A club admin can add other roles later.
          </ThemedText>
          <View accessibilityRole="radiogroup" style={styles.choices}>
            {requestableRoles.map((r) => (
              <ChoiceRow
                key={r}
                title={roleLabels[r]}
                detail={joinRoleHelp[r]}
                selected={role === r}
                onPress={() => setRole(r)}
              />
            ))}
          </View>
        </>
      ) : null}

      {current === 'details' && showTeams ? (
        <>
          <ChipGroup
            label={word === 'squad' ? 'Squad' : 'Team'}
            options={groups.map((t) => ({ value: t.id, label: t.name }))}
            selected={teamId ? [teamId] : []}
            onToggle={(id) => setTeamId(id === teamId ? null : id)}
          />
          <ThemedText type="small" themeColor="textSecondary">
            Choose the {word} you’re in this season. Not sure yet? Leave it, and a club admin
            places you.
          </ThemedText>
        </>
      ) : null}

      {current === 'details' && child ? (
        <>
          <TextField
            label="Parent or guardian’s email"
            value={guardianEmail}
            onChangeText={setGuardianEmail}
            placeholder="The email they’ll sign in with"
            autoCapitalize="none"
            autoComplete="off"
            keyboardType="email-address"
          />
          <ThemedText type="small" themeColor="textSecondary">
            You’re under 18, so a parent or guardian needs to join the club in the app too. Once
            you’ve sent your request you’ll see a link code to share with them. The app stays
            locked until a club admin links them to you.
          </ThemedText>
        </>
      ) : null}

      {current === 'details' && volunteer ? (
        <>
          <ThemedText type="small" themeColor="textSecondary">
            The app is only used to onboard you, so the club can check you’re cleared to work with
            children and keep a record. You won’t see the club’s squads, calendar or messages.
          </ThemedText>
          <TextField
            label="What you’ll help with"
            value={task}
            onChangeText={setTask}
            placeholder="For example, bench helper at the State carnival"
            maxLength={200}
            multiline
          />
          <FieldRow>
            <DateField label="First day" value={from} onChange={setFrom} />
            <DateField
              label="Last day"
              value={until}
              onChange={setUntil}
              earliest={from ?? undefined}
            />
          </FieldRow>
          <ChipGroup
            label="Working With Children Check"
            options={volunteerScreenings.map((v) => ({
              value: v,
              label: volunteerScreeningLabels[v],
            }))}
            selected={screening ? [screening] : []}
            onToggle={setScreening}
          />
          {screening === 'card' ? (
            <TextField
              label="Card number"
              value={cardNumber}
              onChangeText={setCardNumber}
              autoCapitalize="characters"
              maxLength={30}
            />
          ) : null}
          <ThemedText type="small" themeColor="textSecondary">
            {screening ? volunteerScreeningHelp[screening] : ''}
          </ThemedText>
        </>
      ) : null}

      {current === 'details' && guardian ? (
        <>
          <ChipGroup
            label="Will your child use the app?"
            options={[
              { value: 'yes', label: 'Yes, they’ll ask to join' },
              { value: 'no', label: 'No, they won’t use the app' },
            ]}
            selected={[noApp ? 'no' : 'yes']}
            onToggle={(value) => setNoApp(value === 'no')}
          />
          {noApp ? (
            <>
              <ThemedText type="small" themeColor="textSecondary">
                The club can add your child under 18 without a sign-in of their own, if they have
                no phone or won’t use the app. You then do everything for them. A club admin
                checks these details against PlayHQ and adds them.
              </ThemedText>
              <FieldRow>
                <TextField
                  label="Child’s name"
                  value={childName}
                  onChangeText={setChildName}
                  maxLength={80}
                />
                <TextField
                  label="Child’s date of birth"
                  value={childDob}
                  onChangeText={setChildDob}
                  placeholder="DD/MM/YYYY"
                  keyboardType="numbers-and-punctuation"
                  maxLength={10}
                />
              </FieldRow>
              <ChipGroup
                label={word === 'squad' ? 'Their squad' : 'Their team'}
                options={groups.map((t) => ({ value: t.id, label: t.name }))}
                selected={childTeamId ? [childTeamId] : []}
                onToggle={(id) => setChildTeamId(id === childTeamId ? null : id)}
              />
            </>
          ) : (
            <>
              <TextField
                label="Your child’s link code"
                value={childCode}
                onChangeText={setChildCode}
                placeholder="7KQ-4MD"
                autoCapitalize="characters"
                autoCorrect={false}
                autoComplete="off"
                maxLength={9}
              />
              <ThemedText type="small" themeColor="textSecondary">
                Your child under 18 sees this code in their app when they ask to join. If they
                haven’t yet, leave it blank and enter it later. A club admin checks who you are
                and links you to the child whose code you enter, and you’ll follow them into their{' '}
                {word}s.
              </ThemedText>
            </>
          )}
        </>
      ) : null}

      {current === 'club' ? (
        <>
          <TextField
            label="PlayHQ email"
            value={playhqEmail}
            onChangeText={setPlayhqEmail}
            placeholder={
              guardian
                ? 'Email used to register with PlayHQ'
                : hiddenEmail
                  ? 'Optional'
                  : (session?.user.email ?? 'Only if different to your sign-in email')
            }
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            textContentType="emailAddress"
          />
          <ThemedText type="small" themeColor="textSecondary">
            {guardian
              ? 'Parents and guardians: enter the email you used to register your athlete with PlayHQ, so we can confirm who you are.'
              : hiddenEmail
                ? 'Optional. You hid your email with Apple, so the club can’t see the email you registered with PlayHQ. Adding it helps a club admin confirm who you are; without it they use your name and date of birth.'
                : 'Only needed if you registered with PlayHQ using a different email to the one you signed in with. Otherwise leave it and tap Next.'}
          </ThemedText>
          {needsPassword ? (
            <TextField
              label="Club password"
              value={password}
              onChangeText={setPassword}
              placeholder="Ask a club admin for it"
              autoCapitalize="none"
              autoCorrect={false}
              secureTextEntry
            />
          ) : null}
        </>
      ) : null}

      {current === 'send' ? (
        <>
          <Card style={styles.summary}>
            <SummaryRow label="Name" value={fullName.trim()} />
            <SummaryRow label="Date of birth" value={formatDate(dob)} />
            <SummaryRow label="Role" value={role ? roleLabels[role] : ''} />
            {showTeams ? (
              <SummaryRow
                label={word === 'squad' ? 'Squad' : 'Team'}
                value={groupName(teamId) ?? 'Not chosen'}
              />
            ) : null}
            {child ? <SummaryRow label="Parent or guardian" value={guardianEmail.trim()} /> : null}
            {guardian && noApp ? (
              <SummaryRow
                label="Child to add"
                value={[childName.trim(), groupName(childTeamId)].filter(Boolean).join(', ')}
              />
            ) : null}
            {guardian && !noApp ? (
              <SummaryRow
                label="Child’s link code"
                value={childCode.trim() || 'Not entered yet'}
              />
            ) : null}
            {volunteer ? (
              <>
                <SummaryRow label="Helping with" value={task.trim()} />
                <SummaryRow label="Days" value={`${formatDate(from)} to ${formatDate(until)}`} />
                <SummaryRow
                  label="Check"
                  value={screening ? volunteerScreeningLabels[screening] : ''}
                />
              </>
            ) : null}
            {playhqEmail.trim() ? (
              <SummaryRow label="PlayHQ email" value={playhqEmail.trim()} />
            ) : null}
          </Card>
          <ThemedText type="small" themeColor="textSecondary">
            A club admin checks your request before you’re let in. You can change it while you
            wait.
          </ThemedText>
          {role === 'athlete' ? (
            <ThemedText type="small" themeColor="textSecondary">
              If you’re under 18: the club keeps your name, date of birth, check-ins, injuries,
              game goals, attendance and the messages sent to you. Your parents or guardians see
              them. Your coaches see your check-ins and injuries once a parent or guardian agrees.
            </ThemedText>
          ) : null}
          <PolicyLinks intro="By joining you agree to the club’s policies:" />
        </>
      ) : null}

      <ErrorText>{error}</ErrorText>
      {tooYoung ? (
        <>
          <ErrorText>{under13Message}</ErrorText>
          <Pressable accessibilityRole="link" onPress={() => router.push('/delete-account')}>
            <ThemedText type="small" style={{ color: theme.tint }}>
              Not joining? Delete account
            </ThemedText>
          </Pressable>
        </>
      ) : null}
      {current === 'send' ? (
        <Button title="Send request" onPress={submit} busy={saving} />
      ) : (
        <Button title="Next" onPress={next} />
      )}
      {step > 0 ? (
        <Button title="Back" variant="secondary" onPress={back} disabled={saving} />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  choices: { gap: Spacing.two },
  summary: { gap: Spacing.two },
});

const volunteerScreenings: VolunteerScreening[] = [
  'card',
  'visitor',
  'national_event',
  'parent',
  'under_18',
  'none',
];

/** What happens next for each answer. */
const volunteerScreeningHelp: Record<VolunteerScreening, string> = {
  card: 'A club admin checks your card online before you help.',
  visitor:
    'If you don’t normally live in WA, you don’t need a WA check for the first two weeks after you arrive, once in any 12 months. A club admin records the day you arrived and you accept a declaration.',
  national_event:
    'If you don’t normally live in WA, you don’t need a WA check for up to 30 days at a national event or tour, once in any 12 months. A club admin records the event and you accept a declaration.',
  parent:
    'A parent volunteering at their own child’s club doesn’t need a check. A club admin links you to your child and you accept a declaration.',
  under_18:
    'Volunteers under 18 don’t need a check. You’ll accept a declaration in the app.',
  none: 'You’ll need a WA Working With Children Check before you help. Apply at workingwithchildren.wa.gov.au and tell a club admin the card number and expiry date when it arrives.',
};
