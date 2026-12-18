import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';

import { FocusAnchor } from '@/components/focus-anchor';
import {
  ScreenTitle,
  useLeaveScreen,
  useListChanged,
  useScreenParams,
} from '@/components/list-detail';
import { GuardianHistory } from '@/components/guardian-history';
import { JoinRequestSummary, type JoinAnswer, type JoinPlaceChoice } from '@/components/join-request';
import { Fold, MemberHeader, MemberPane, NeedsAttention } from '@/components/member-tabs';
import { MilestoneDetailsLink } from '@/components/milestones';
import { NoAppChildAdmin } from '@/components/no-app-child';
import { Screen } from '@/components/screen';
import { ScreeningNotices } from '@/components/screening-notices';
import { StandDownSection } from '@/components/stand-down';
import { WwccApplicationSection } from '@/components/wwcc-application';
import { WwccCard, WwccCheckRecord } from '@/components/wwcc-card';
import { SendOwnCheck } from '@/components/home/banners';
import { StatusLine } from '@/components/status-line';
import { ThemedText } from '@/components/themed-text';
import {
  Button,
  Card,
  ChipGroup,
  ConfirmDelete,
  ErrorText,
  PressableCard,
  TextField,
} from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatDate, isMinor, isUnder13, parseDate } from '@/lib/age';
import {
  correctionCrossing,
  correctionLine,
  correctionWarning,
  type DobCorrection,
  needsVerifyingAgain,
  parentAccountWarning,
} from '@/lib/date-of-birth-corrections';
import { PROFILE_COLUMNS, useAuth } from '@/lib/auth';
import { unlocksChild } from '@/lib/guardian-links';
import {
  askedLine,
  canApproveHere,
  firstNameOf,
  JOIN_SUMMARY_ACTION,
  joinChecks,
  opensOnJoinSummary,
} from '@/lib/join-request';
import { useSquads } from '@/lib/club';
import {
  canHoldTitle,
  coachTitleLabels,
  isTeamRole,
  rejectionReasonLabels,
  roleLabels,
  rolesLabel,
  selectionLabels,
  staffTitle,
  teamRoleLabels,
} from '@/lib/labels';
import {
  memberAttention,
  memberLead,
  pausedNotice,
  shownTabs,
  tabForSection,
  tabToShow,
  type MemberTab,
} from '@/lib/member-tabs';
import { useMemberChanged, useScreeningChanged } from '@/lib/member-changes';
import { hasScreeningChoice } from '@/lib/screening-choice';
import {
  isMemberTodoKind,
  memberTodoCopy,
  memberTodoDone,
} from '@/lib/member-todos';
import { logRecordView } from '@/lib/record-access';
import { ageOn, localDay } from '@/lib/reports';
import { hasRole, roleCombinationProblem, toggleHeldRole, withMainRole } from '@/lib/roles';
import {
  canBeExempt,
  exemptionStatus,
  standDownRoles,
  pausedRoles,
  safetyIssues,
  verificationMethodLabels,
  volunteerExemptionLabels,
  volunteerScreeningLabels,
  wwcSources,
  wwccRoles,
  wwccStatus,
} from '@/lib/safety';
import { supabase } from '@/lib/supabase';
import type {
  AppRole,
  CoachTitle,
  MemberStatus,
  Profile,
  RejectionReason,
  TeamRole,
  TeamSelection,
  VerificationMethod,
  VolunteerExemption,
  WwccApplication,
} from '@/lib/types';
import { leaveOtherGroups, teamsAfterSquadPhase } from '@/lib/team-placements';
import { newestGroups, teamLabel, topGroups, useTeams } from '@/lib/use-teams';

const allRoles = Object.keys(roleLabels) as AppRole[];
const coachTitles = Object.keys(coachTitleLabels) as CoachTitle[];
const selections = Object.keys(selectionLabels) as TeamSelection[];
const rejectionReasons = Object.keys(rejectionReasonLabels) as RejectionReason[];

/**
 * A squad or team the member is in: the role they're in it as, their coach
 * title, or how an athlete was selected.
 */
type Placement = {
  team_role: TeamRole;
  coach_title: CoachTitle | null;
  selection: TeamSelection | null;
};

/** Squads and teams the member is in, keyed by id. */
type Placements = Record<string, Placement>;

type Person = {
  id: string;
  full_name: string | null;
  email: string | null;
  role: AppRole;
  extra_roles: AppRole[];
  verified_at: string | null;
  date_of_birth: string | null;
  under_17: boolean;
};

/** A parent or guardian and a child: linked, or asked to be with the child's code. */
type Pair = { guardian_id: string; athlete_id: string };

/** Someone on either side of a link or request, whatever their status. */
type LinkPerson = Person & { status: MemberStatus };

/** How many guardians to offer while searching. */
const GUARDIAN_MATCHES = 6;

const MEMBER_NOT_FOUND = 'Member not found.';

export default function MemberScreen() {
  const params = useScreenParams<{ id: string; todo?: string }>();
  const { id } = params;
  // Back to the member list, which then shows what changed.
  const leave = useLeaveScreen();
  const listChanged = useListChanged();
  // Opened from a home screen to-do: say what it needs, and show that part first.
  const todo = isMemberTodoKind(params.todo) ? params.todo : null;
  const section = todo ? memberTodoCopy[todo].section : null;
  const { session, refresh, committeeChecksFrom, statisticianChecksFrom } = useAuth();
  const teams = useTeams();
  const usesSquads = useSquads();
  const [member, setMember] = useState<Profile | null>(null);
  const [role, setRole] = useState<AppRole>('guest');
  const [extraRoles, setExtraRoles] = useState<AppRole[]>([]);
  const [selection, setSelection] = useState<Placements>({});
  const [under18, setUnder18] = useState(false);
  // null until the admin types: the field then shows the saved date, or for an
  // athlete with none, the date they entered at Join (see declaredDob below).
  const [typedDateOfBirth, setDateOfBirth] = useState<string | null>(null);
  // A temporary helper's task and dates.
  const [task, setTask] = useState('');
  const [volunteerFrom, setVolunteerFrom] = useState('');
  const [volunteerUntil, setVolunteerUntil] = useState('');
  const [acknowledgedAt, setAcknowledgedAt] = useState<string | null>(null);
  const [exemptions, setExemptions] = useState<VolunteerExemption[]>([]);
  const [title, setTitle] = useState('');
  const [headPhysio, setHeadPhysio] = useState(false);
  const [guardianIds, setGuardianIds] = useState<string[]>([]);
  const [savedGuardianIds, setSavedGuardianIds] = useState<string[]>([]);
  const [guardianReason, setGuardianReason] = useState('');
  const [guardianOf, setGuardianOf] = useState<string[]>([]);
  // Link codes entered by or for this member, the people on both sides, and
  // each child's current squads and teams.
  const [requests, setRequests] = useState<Pair[]>([]);
  const [linkPeople, setLinkPeople] = useState<LinkPerson[]>([]);
  const [childGroups, setChildGroups] = useState<Record<string, string[]>>({});
  const [linking, setLinking] = useState<string | null>(null);
  const [linkError, setLinkError] = useState<string | null>(null);
  const [reloads, setReloads] = useState(0);
  // Checking their card or recording a notice happens on a screen of its own, on top of
  // this one. What it records shows here at once; a stand-down takes their squads and
  // teams away too, so the page loads again.
  useMemberChanged(id, (changes) => {
    if ('stood_down_at' in changes) setReloads((n) => n + 1);
    else setMember((current) => current && { ...current, ...changes });
    listChanged();
  });
  // Their volunteer exemption was recorded, changed or ended in the steps: read them again.
  useScreeningChanged(id, async () => {
    const { data } = await supabase.rpc('admin_volunteer_exemptions');
    setExemptions(((data as VolunteerExemption[] | null) ?? []).filter((e) => e.profile_id === id));
    listChanged();
  });
  const [people, setPeople] = useState<Person[]>([]);
  const [guardianSearch, setGuardianSearch] = useState('');
  const [reason, setReason] = useState<RejectionReason | null>(null);
  const [code, setCode] = useState('');
  const [verifyMethod, setVerifyMethod] = useState<VerificationMethod | null>(null);
  const [verifyNote, setVerifyNote] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const [saving, setSaving] = useState<MemberStatus | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dobRecord, setDobRecord] = useState<DobRecord | null>(null);
  // An admin's own date of birth, typed on their own page.
  const [ownDob, setOwnDob] = useState('');
  const [ownDobError, setOwnDobError] = useState<string | null>(null);
  const [savingOwnDob, setSavingOwnDob] = useState(false);
  // Corrections to a younger date than they said, newest first.
  const [corrections, setCorrections] = useState<DobCorrection[]>([]);
  // A parent or guardian's email, for a child who gave none.
  const [guardianEmail, setGuardianEmail] = useState('');
  // A join request opens on its summary; the full record is one tap away.
  const [fullRecord, setFullRecord] = useState(false);
  const [declining, setDeclining] = useState(false);
  // They already have places in this season's squads and teams.
  const [hasPlaces, setHasPlaces] = useState(false);
  // The squads and teams they are in now, as saved.
  const [savedPlaces, setSavedPlaces] = useState<string[]>([]);
  // The coach title a join request's summary gives every group a coach is placed in.
  const [newCoachTitle, setNewCoachTitle] = useState<CoachTitle>('head_coach');
  // The full record is in tabs. A to-do opens the tab its part is on.
  const [tab, setTab] = useState<MemberTab>(() => tabForSection(section));
  // Their open check application: undefined until its section has asked for it.
  const [application, setApplication] = useState<WwccApplication | null | undefined>(undefined);
  // Whether the club lets an admin also be an athlete (Club options).
  const [adminsCanBeAthletes, setAdminsCanBeAthletes] = useState(false);

  useEffect(() => {
    supabase
      .rpc('admins_can_be_athletes')
      .then(({ data }) => setAdminsCanBeAthletes(data === true));
  }, []);

  useEffect(() => {
    (async () => {
      const [
        profileResult,
        teamsResult,
        linksResult,
        peopleResult,
        exemptionsResult,
        dobResult,
        requestsResult,
        correctionsResult,
      ] = await Promise.all([
        supabase.from('profiles').select(PROFILE_COLUMNS).eq('id', id).single(),
        supabase
          .from('team_members')
          .select('team_id, team_role, coach_title, selection, team:teams!inner (archived)')
          .eq('profile_id', id)
          // Past seasons are history; only this season's groups are edited here.
          .eq('team.archived', false)
          // A temporary place (a tour) isn't edited here: it ends by itself (TOUR-9).
          .is('temporary_place_id', null),
        supabase
          .from('guardianships')
          .select('guardian_id, athlete_id')
          .or(`guardian_id.eq.${id},athlete_id.eq.${id}`),
        supabase
          .from('profiles')
          .select('id, full_name, email, role, extra_roles, verified_at, date_of_birth, under_17')
          .eq('status', 'approved')
          .order('full_name'),
        supabase.rpc('admin_volunteer_exemptions'),
        supabase.rpc('admin_date_of_birth_record', { p_profile_id: id }).maybeSingle(),
        supabase
          .from('guardian_link_requests')
          .select('guardian_id, athlete_id')
          .or(`guardian_id.eq.${id},athlete_id.eq.${id}`),
        supabase.rpc('admin_date_of_birth_corrections', { p_profile_id: id }),
      ]);
      const profile = profileResult.data as Profile | null;
      if (!profile) {
        setError(MEMBER_NOT_FOUND);
        return;
      }
      setMember(profile);
      logRecordView(id, 'member_record');
      setUnder18(profile.under_17);
      setDateOfBirth(null);
      setDobRecord((dobResult.data as DobRecord | null) ?? null);
      setCorrections((correctionsResult.data as DobCorrection[] | null) ?? []);
      setGuardianEmail(profile.guardian_email ?? '');
      const theirs = ((exemptionsResult.data as VolunteerExemption[] | null) ?? []).filter(
        (e) => e.profile_id === id,
      );
      setExemptions(theirs);
      setTask(profile.volunteer_task ?? '');
      setVolunteerFrom(formatDate(profile.volunteer_from));
      setVolunteerUntil(formatDate(profile.volunteer_until));
      // When they last accepted the club's policies.
      supabase
        .from('policy_acknowledgements')
        .select('acknowledged_at')
        .eq('profile_id', id)
        .order('acknowledged_at', { ascending: false })
        .limit(1)
        .maybeSingle()
        .then(({ data }) => setAcknowledgedAt(data?.acknowledged_at ?? null));
      setTitle(profile.title ?? '');
      setHeadPhysio(profile.head_physio);
      setReason(profile.rejection_reason);
      const links = linksResult.data ?? [];
      const linked = links.filter((l) => l.athlete_id === id).map((l) => l.guardian_id);
      setGuardianIds(linked);
      setSavedGuardianIds(linked);
      // Start the guardian search from the email the child gave at Join.
      if (!links.some((l) => l.athlete_id === id)) setGuardianSearch(profile.guardian_email ?? '');
      setGuardianOf(links.filter((l) => l.guardian_id === id).map((l) => l.athlete_id));
      setPeople((peopleResult.data as Person[] | null) ?? []);
      const asked = (requestsResult.data as Pair[] | null) ?? [];
      setRequests(asked);
      // Who is on the other side, even before they're approved, and where
      // each child plays.
      const pairs = [...links, ...asked];
      const others = [...new Set(pairs.flatMap((p) => [p.guardian_id, p.athlete_id]))].filter(
        (other) => other !== id,
      );
      const children = [...new Set(pairs.map((p) => p.athlete_id))];
      const [othersResult, groupsResult] = await Promise.all([
        others.length > 0
          ? supabase
              .from('profiles')
              .select(
                'id, full_name, email, status, role, extra_roles, verified_at, date_of_birth, under_17',
              )
              .in('id', others)
          : { data: [] },
        children.length > 0
          ? supabase
              .from('team_members')
              .select('profile_id, team_id')
              .eq('team_role', 'athlete')
              .in('profile_id', children)
          : { data: [] },
      ]);
      setLinkPeople((othersResult.data as LinkPerson[] | null) ?? []);
      const groupsOf: Record<string, string[]> = {};
      for (const row of (groupsResult.data as { profile_id: string; team_id: string }[] | null) ??
        []) {
        groupsOf[row.profile_id] = [...(groupsOf[row.profile_id] ?? []), row.team_id];
      }
      setChildGroups(groupsOf);

      const existing = teamsResult.data ?? [];
      setHasPlaces(existing.length > 0);
      setSavedPlaces(existing.map((t) => t.team_id));
      if (profile.status === 'approved' || existing.length > 0) {
        setRole(profile.role);
        setExtraRoles(profile.extra_roles ?? []);
        setSelection(
          Object.fromEntries(
            existing.map((t) => [
              t.team_id,
              { team_role: t.team_role, coach_title: t.coach_title, selection: t.selection },
            ]),
          ),
        );
      } else {
        // Start from what they asked for.
        const requested = profile.requested_role ?? 'guest';
        setRole(requested);
        if (profile.requested_team_id && isTeamRole(requested)) {
          setSelection({
            [profile.requested_team_id]: {
              team_role: requested,
              coach_title: requested === 'coach' ? 'head_coach' : null,
              selection: null,
            },
          });
        }
      }
    })();
  }, [id, reloads]);

  // Every role they'll hold, main role first, and the ones that put them in squads and teams.
  const roles = [role, ...extraRoles.filter((r) => r !== role)];
  const teamRolesHeld = roles.filter(isTeamRole);
  const inTeams = teamRolesHeld.length > 0;
  const isAthlete = roles.includes('athlete');
  const isGuardian = roles.includes('guardian');
  // A guest needs no check, but can record one to be named Child Safety
  // Officer or Complaints Manager (Matt, 21 November 2026).
  const isGuest = roles.includes('guest');
  // The two roles that can't be approved without a date of birth an admin has
  // checked: an athlete, to know whether they're a child, and a guest, who
  // must be an adult.
  const hasDateOfBirth = isAthlete || isGuest;

  // An athlete or guest with no checked date of birth yet: the field starts
  // from the date they entered at Join, for the admin to check against PlayHQ
  // or ID. Only for them, the roles whose field shows, so no unchecked date
  // is ever saved for anyone else.
  const declaredDob = !member?.date_of_birth ? (member?.declared_date_of_birth ?? null) : null;
  // An admin's own date is recorded in its own step (saveOwnDob), never by Save changes.
  const isSelf = id === session?.user.id;
  const dateOfBirth =
    typedDateOfBirth ??
    formatDate(member?.date_of_birth ?? (hasDateOfBirth && !isSelf ? declaredDob : null));
  const isPhysio = roles.includes('physio');
  const dob = parseDate(dateOfBirth);
  // The card on their record. It changes only in the steps that check it (admin/wwcc-check.tsx).
  const savedCard = member ? wwccStatus(member).kind : 'missing';
  const savedCardCurrent = savedCard === 'current' || savedCard === 'expiring';
  const minor = isMinor(dob, under18);
  const hasGuardians = isAthlete && minor;
  const isVolunteer = roles.includes('volunteer');
  const needsWwcc =
    isGuest ||
    roles.some((r) => wwccRoles.includes(r)) ||
    isVolunteer ||
    roles.includes('committee') ||
    roles.includes('admin') ||
    roles.includes('statistician');
  // Only a committee member, admin or statistician with no coach, manager or physio role can be excused.
  const exemptable = canBeExempt(roles);
  // Which rule applies is chosen in steps of its own (admin/screening.tsx), not typed here.
  const isExempt = exemptable && !!member?.wwcc_exempt_reason;
  // Coaches, managers, physios, statisticians and temporary helpers can be screened by an exemption instead.
  const canVolunteer =
    isVolunteer || roles.some((r) => wwccRoles.includes(r) || r === 'statistician');
  const openExemption = exemptions.find((e) => !e.ended_at);
  const volunteerBasis = canVolunteer ? (openExemption?.basis ?? null) : null;
  const comboProblem = roleCombinationProblem(roles, dob, under18, adminsCanBeAthletes);
  // An account corrected to a child's date of birth becomes a parent or
  // guardian account only once it's verified again (the database refuses too).
  const becomesParentAccount =
    isGuardian &&
    !(member?.status === 'approved' && hasRole(member, 'guardian')) &&
    needsVerifyingAgain(corrections);
  // A new date younger than they said or had, across 13 or 18: locked and flagged.
  const claimedDob = member?.date_of_birth ?? member?.declared_date_of_birth ?? null;
  const crossing =
    dob && dob !== member?.date_of_birth && !member?.no_sign_in
      ? correctionCrossing(claimedDob, dob)
      : null;
  // A child with no parent linked: the admin is asked for a parent's email.
  const asksGuardianEmail = hasGuardians && guardianIds.length === 0 && !member?.no_sign_in;
  // A parent who is also an admin leaves their child's guardians to another admin.
  const myChild = !!session && savedGuardianIds.includes(session.user.id);
  const guardiansChanged =
    hasGuardians &&
    [...guardianIds].sort().join() !== [...savedGuardianIds].sort().join();

  /** A placement in a group as one of their roles. */
  function placementFor(teamId: string, teamRole: TeamRole, current?: Placement): Placement {
    const isTeam = teams.find((t) => t.id === teamId)?.kind === 'team';
    return {
      team_role: teamRole,
      coach_title: teamRole === 'coach' ? (current?.coach_title ?? newCoachTitle) : null,
      selection: teamRole === 'athlete' && isTeam ? (current?.selection ?? 'touring') : null,
    };
  }

  /** Keeps every placement in a role they still hold, after their roles change. */
  function fitPlacements(held: TeamRole[]) {
    setSelection((current) =>
      Object.fromEntries(
        Object.entries(current).map(([teamId, placement]) => [
          teamId,
          held.includes(placement.team_role)
            ? placement
            : placementFor(teamId, held[0] ?? placement.team_role, placement),
        ]),
      ),
    );
  }

  /** Sets their role in a squad or team, and in the squad's teams with it. */
  function setTeamRole(teamId: string, teamRole: TeamRole) {
    setSelection((current) => {
      let next = { ...current, [teamId]: placementFor(teamId, teamRole, current[teamId]) };
      for (const t of teams) {
        if (t.squad_id === teamId && t.id in next) {
          next[t.id] = placementFor(t.id, teamRole, next[t.id]);
        }
      }
      // Becoming an athlete here takes them out of the season's other squad or team.
      next = leaveOtherGroups(next, teams, teamId);
      for (const t of teams) {
        if (t.squad_id === teamId && t.id in next) next = leaveOtherGroups(next, teams, t.id);
      }
      return next;
    });
  }

  function toggleTeam(teamId: string) {
    setSelection((current) => {
      const next = { ...current };
      if (teamId in next) {
        delete next[teamId];
        // Leaving a squad also takes them out of its teams.
        for (const t of teams) {
          if (t.squad_id === teamId) delete next[t.id];
        }
      } else {
        // A team takes the role they have in its squad.
        const squadId = teams.find((t) => t.id === teamId)?.squad_id;
        const teamRole = (squadId && next[squadId]?.team_role) || teamRolesHeld[0];
        next[teamId] = placementFor(teamId, teamRole);
        // An athlete is in one squad and one team a season: picking another moves them.
        return leaveOtherGroups(next, teams, teamId);
      }
      return next;
    });
  }

  // The role a join request's summary places them in a team as: an athlete,
  // coach, manager or physio (a parent follows their child instead).
  const summaryTeamRole = teamRolesHeld.find((r) => r !== 'guardian');

  /**
   * From a join request's summary, once its squad phase is complete: places
   * them in a team and its squad together, since team members come from the
   * team's squad. Choosing it again takes them out of the team, not the squad.
   */
  function toggleTeamWithSquad(teamId: string) {
    setSelection((current) => {
      if (teamId in current) {
        const next = { ...current };
        delete next[teamId];
        return next;
      }
      const squadId = teams.find((t) => t.id === teamId)?.squad_id;
      const teamRole = (squadId && current[squadId]?.team_role) || summaryTeamRole;
      if (!squadId || !teamRole) return current;
      let next = { ...current };
      if (!(squadId in next)) {
        next[squadId] = placementFor(squadId, teamRole);
        next = leaveOtherGroups(next, teams, squadId);
      }
      next[teamId] = placementFor(teamId, teamRole, current[teamId]);
      // An athlete is in one squad and one team a season: picking another moves them.
      return leaveOtherGroups(next, teams, teamId);
    });
  }

  /** Sets every role they hold, main role first, and keeps their places in step. */
  function setHeldRoles(next: AppRole[]) {
    setRole(next[0]);
    setExtraRoles(next.slice(1));
    fitPlacements(next.filter(isTeamRole));
  }

  function toggleRole(r: AppRole) {
    setHeldRoles(toggleHeldRole(roles, r));
  }

  function chooseMainRole(r: AppRole) {
    setHeldRoles(withMainRole(roles, r));
  }

  async function verify() {
    setVerifying(true);
    setVerifyError(null);
    const { error: rpcError } = await supabase.rpc('admin_verify_member', {
      p_profile_id: id,
      p_code: code,
    });
    setVerifying(false);
    if (rpcError) {
      setVerifyError(rpcError.message);
      return;
    }
    setCode('');
    setMember(
      (current) =>
        current && {
          ...current,
          verified_at: new Date().toISOString(),
          verification_method: 'code',
          verification_note: null,
        },
    );
    setCorrections((current) => current.map((c) => ({ ...c, needs_verifying: false })));
    listChanged();
  }

  async function recordVerification() {
    if (!verifyMethod) {
      setVerifyError('Choose how you checked who they are.');
      return;
    }
    if (!verifyNote.trim()) {
      setVerifyError('Write what you checked.');
      return;
    }
    setVerifying(true);
    setVerifyError(null);
    const { error: rpcError } = await supabase.rpc('admin_record_verification', {
      p_profile_id: id,
      p_method: verifyMethod,
      p_note: verifyNote,
    });
    setVerifying(false);
    if (rpcError) {
      setVerifyError(rpcError.message);
      return;
    }
    setMember(
      (current) =>
        current && {
          ...current,
          verified_at: new Date().toISOString(),
          verification_method: verifyMethod,
          verification_note: verifyNote.trim(),
        },
    );
    setCorrections((current) => current.map((c) => ({ ...c, needs_verifying: false })));
    listChanged();
  }

  /** Refuses a save before anything is sent, and opens the tab holding what to fix. */
  /**
   * An admin records their own date of birth, 18 or over, when no other admin
   * has recorded one; every other admin is told (Matt, 18 December 2026).
   */
  async function saveOwnDob() {
    const day = parseDate(ownDob);
    if (!day) {
      setOwnDobError('Enter your date of birth as DD/MM/YYYY.');
      return;
    }
    if (isMinor(day, false)) {
      setOwnDobError('A date of birth under 18 is recorded by another admin.');
      return;
    }
    setSavingOwnDob(true);
    setOwnDobError(null);
    const { error: dobError } = await supabase.rpc('admin_set_my_date_of_birth', {
      p_date_of_birth: day,
    });
    setSavingOwnDob(false);
    if (dobError) {
      setOwnDobError(dobError.message);
      return;
    }
    setMember((m) => (m ? { ...m, date_of_birth: day } : m));
    setDobRecord({ recorded_by_name: 'you', recorded_at: new Date().toISOString() });
    await refresh();
  }

  function refuse(message: string, at: MemberTab) {
    setError(message);
    setTab(at);
  }

  async function save(status: MemberStatus) {
    // The member sees why they were turned down or lost access, so it's never left blank.
    if (status === 'rejected' && !reason) {
      refuse(
        member?.status === 'approved'
          ? 'Choose a reason before removing access.'
          : 'Choose a reason before turning this request down.',
        'overview',
      );
      return;
    }
    if (dob === undefined) {
      refuse('Enter the date of birth as DD/MM/YYYY.', 'checks');
      return;
    }
    // An athlete or guest is approved only on a date of birth an admin has
    // checked (CS-2). The field is under Checks, so take the admin there rather
    // than send a save the database refuses, such as another admin adding the
    // athlete role to an admin who joined without one.
    if (status === 'approved' && dob === null && hasDateOfBirth) {
      refuse(missingDobMessage(isAthlete, isSelf), 'checks');
      return;
    }
    if (comboProblem && status === 'approved') {
      refuse(comboProblem, 'roles');
      return;
    }
    if (status === 'approved' && becomesParentAccount) {
      refuse(parentAccountWarning, 'checks');
      return;
    }
    const firstDay = parseDate(volunteerFrom);
    const lastDay = parseDate(volunteerUntil);
    if (isVolunteer && (firstDay === undefined || lastDay === undefined)) {
      refuse('Enter their first and last day as DD/MM/YYYY.', 'roles');
      return;
    }
    setSaving(status);
    setError(null);
    // Saved first, because the member rules below depend on them. Admins
    // don't change their own here: their card goes to another admin, and
    // their date of birth is recorded in its own step (saveOwnDob).
    const { error: detailsError } =
      isSelf
        ? { error: null }
        : await supabase.rpc('admin_set_member_details', {
            p_profile_id: id,
            p_date_of_birth: dob,
            // Their card as it is on their record: only the steps that check it change it.
            p_wwcc_number: member?.wwcc_number ?? '',
            p_wwcc_expires_on: member?.wwcc_expires_on ?? null,
          });
    if (detailsError) {
      setSaving(null);
      setError(detailsError.message);
      return;
    }
    // After the date, because only a member under 18 has a parent's email.
    if (asksGuardianEmail && guardianEmail.trim() !== (member?.guardian_email ?? '')) {
      const { error: emailError } = await supabase.rpc('admin_set_guardian_email', {
        p_profile_id: id,
        p_email: guardianEmail,
      });
      if (emailError) {
        setSaving(null);
        setError(emailError.message);
        return;
      }
    }
    // An exemption with a reason ends when they take a role that can't be exempt.
    if (member?.wwcc_exempt_reason && !exemptable) {
      const { error: exemptError } = await supabase.rpc('admin_set_wwcc_exemption', {
        p_profile_id: id,
        p_reason: '',
      });
      if (exemptError) {
        setSaving(null);
        setError(exemptError.message);
        return;
      }
    }
    // And a volunteer exemption ends when they leave the roles it's for.
    const exemptionError = await endUnneededExemption();
    if (exemptionError) {
      setSaving(null);
      setError(exemptionError);
      return;
    }
    // And a new volunteer needs their task and dates.
    if (
      isVolunteer &&
      (task.trim() !== (member?.volunteer_task ?? '') ||
        firstDay !== (member?.volunteer_from ?? null) ||
        lastDay !== (member?.volunteer_until ?? null))
    ) {
      const { error: volunteerError } = await supabase.rpc('admin_set_volunteer_details', {
        p_profile_id: id,
        p_task: task,
        p_from: firstDay,
        p_until: lastDay,
      });
      if (volunteerError) {
        setSaving(null);
        setError(volunteerError.message);
        return;
      }
    }
    const { error: rpcError } = await supabase.rpc('admin_save_member', {
      p_profile_id: id,
      p_role: role,
      p_status: status,
      p_teams: inTeams
        ? Object.entries(selection).map(([team_id, placement]) => ({ team_id, ...placement }))
        : [],
      p_rejection_reason: status === 'rejected' ? reason : null,
      p_under_17: hasGuardians,
      p_guardian_ids: hasGuardians ? guardianIds : [],
      p_extra_roles: extraRoles.filter((r) => r !== role),
      p_guardian_reason: guardiansChanged ? guardianReason : null,
    });
    if (rpcError) {
      setSaving(null);
      setError(rpcError.message);
      return;
    }
    // After the role, because only committee members and admins have a title.
    if (status === 'approved' && canHoldTitle(roles) && title.trim() !== (member?.title ?? '')) {
      const { error: titleError } = await supabase.rpc('admin_set_member_title', {
        p_profile_id: id,
        p_title: title,
      });
      if (titleError) {
        setSaving(null);
        setError(titleError.message);
        return;
      }
    }
    // Also after the role, because only physios can be Head Physio.
    const nextHeadPhysio = isPhysio && headPhysio;
    if (status === 'approved' && nextHeadPhysio !== member?.head_physio) {
      const { error: headError } = await supabase.rpc('admin_set_head_physio', {
        p_profile_id: id,
        p_on: nextHeadPhysio,
      });
      if (headError) {
        setSaving(null);
        setError(headError.message);
        return;
      }
    }
    setSaving(null);
    if (isSelf) await refresh();
    leave();
  }

  /** Ends their volunteer exemption once they hold no role it's for. Returns an error message. */
  async function endUnneededExemption(): Promise<string | null> {
    if (!openExemption || canVolunteer) return null;
    const { error: endError } = await supabase.rpc('admin_end_volunteer_exemption', {
      p_profile_id: id,
      p_note: 'No longer in a role that needs one',
    });
    return endError?.message ?? null;
  }

  /** Links a parent to the child whose code they entered, or turns the request down. */
  async function answerRequest(pair: Pair, link: boolean) {
    setLinking(`${pair.guardian_id}:${pair.athlete_id}:${link}`);
    setLinkError(null);
    const { error: rpcError } = await supabase.rpc(
      link ? 'admin_accept_guardian_link' : 'admin_decline_guardian_link',
      { p_guardian_id: pair.guardian_id, p_athlete_id: pair.athlete_id },
    );
    setLinking(null);
    if (rpcError) {
      setLinkError(rpcError.message);
      return;
    }
    setReloads((n) => n + 1);
    listChanged();
  }

  async function deleteMember() {
    setDeleting(true);
    setError(null);
    const { error: rpcError } = await supabase.rpc('admin_delete_member', { p_profile_id: id });
    setDeleting(false);
    if (rpcError) {
      setError(rpcError.message);
      return;
    }
    leave();
  }

  if (!member) {
    return (
      <Screen>
        <ErrorText>
          {error === MEMBER_NOT_FOUND && todo
            ? 'This member isn’t in the club any more, so there’s nothing left to do here.'
            : error}
        </ErrorText>
      </Screen>
    );
  }

  const requestedTeam = teams.find((t) => t.id === member.requested_team_id);
  const nameOf = (personId: string) => {
    const person = people.find((p) => p.id === personId);
    return person?.full_name || person?.email || 'Unnamed member';
  };
  const personOf = (personId: string): LinkPerson | undefined =>
    personId === member.id
      ? member
      : (linkPeople.find((p) => p.id === personId) ??
        (() => {
          const person = people.find((p) => p.id === personId);
          return person && { ...person, status: 'approved' as const };
        })());
  const linkName = (personId: string) => {
    const person = personOf(personId);
    return person?.full_name || person?.email || 'Unnamed member';
  };
  // A child's name with what tells them apart: date of birth, squads and teams.
  const childLabel = (childId: string) => {
    const child = personOf(childId);
    const groups = (childGroups[childId] ?? [])
      .map((teamId) => teams.find((t) => t.id === teamId))
      .filter((t) => !!t)
      .map((t) => teamLabel(t, teams));
    return [
      linkName(childId),
      child?.date_of_birth
        ? `born ${formatDate(child.date_of_birth)} (${ageOn(child.date_of_birth)})`
        : null,
      groups.length > 0 ? groups.join(', ') : `no ${usesSquads ? 'squad' : 'team'} yet`,
    ]
      .filter(Boolean)
      .join(' · ');
  };
  // An approved athlete under 18 with no approved, verified parent linked:
  // their app is locked (public.is_locked_child).
  const locked =
    member.status === 'approved' &&
    hasRole(member, 'athlete') &&
    isMinor(member.date_of_birth, member.under_17) &&
    !savedGuardianIds.some((g) => unlocksChild(personOf(g)));
  const todoDone =
    todo &&
    memberTodoDone(todo, member, {
      hasVerifiedGuardian: savedGuardianIds.some((g) => unlocksChild(personOf(g))),
    });
  // A join request opens as one decision: the checks, what Approve will give
  // them, then Approve. It saves exactly as the full record below does.
  const canSummarise = opensOnJoinSummary(member, {
    isSelf,
    hasPlaces,
    forAnotherSection: !!section && section !== 'approve',
  });
  const onSummary = canSummarise && !fullRecord;
  // What the to-do that opened the page needs, shown just above that part.
  const todoCard = todo ? (
    <Card testID="todo-banner">
      <ThemedText type="smallBold">{todoDone ? 'Done' : 'To do'}</ThemedText>
      <StatusLine
        text={todoDone ?? (onSummary ? JOIN_SUMMARY_ACTION : memberTodoCopy[todo].action)}
        tone={todoDone ? 'quiet' : 'attention'}
      />
    </Card>
  ) : null;
  const requestsForChild = requests.filter((r) => r.athlete_id === id);
  const requestsByParent = requests.filter((r) => r.guardian_id === id);
  const search = guardianSearch.trim().toLowerCase();
  const isVerified = (personId: string) => !!people.find((p) => p.id === personId)?.verified_at;
  const guardianMatches = people
    .filter(
      (p) =>
        hasRole(p, 'guardian') &&
        p.id !== id &&
        !guardianIds.includes(p.id) &&
        [p.full_name, p.email].some((v) => v?.toLowerCase().includes(search)),
    )
    .slice(0, GUARDIAN_MATCHES);
  const anyGuardians = people.some((p) => hasRole(p, 'guardian') && p.id !== id);
  // A temporary helper can't be linked as a guardian, so the admin names their
  // child from the club's athletes under 18 instead.
  const selectedIds = Object.keys(selection);
  // Squads, and teams without one (every team, for a club without squads).
  const groups = topGroups(teams);
  // Teams are named from a squad, so only offer teams in squads they are in.
  const availableTeams = teams.filter((t) => t.squad_id && t.squad_id in selection);

  const groupTitle = staffTitle(
    teams
      .filter((t) => t.id in selection)
      .map((t) => ({ ...selection[t.id], team: t })),
  );

  if (onSummary) {
    const checks = joinChecks({
      member,
      roles,
      dob,
      parents: guardianIds.map((g) => ({ name: linkName(g), unlocks: unlocksChild(personOf(g)) })),
      codeEnteredBy: requestsForChild.map((r) => linkName(r.guardian_id)),
      children: [...new Set([...requestsByParent.map((r) => r.athlete_id), ...guardianOf])].map(
        (c) => ({ name: linkName(c), approved: personOf(c)?.status === 'approved' }),
      ),
      comboProblem,
      hasOpenExemption: !!openExemption,
    });
    const places = teams
      .filter((t) => t.id in selection)
      .map((t) => {
        const coachTitle = selection[t.id].coach_title;
        return `${teamLabel(t, teams)}${coachTitle ? ` (${coachTitleLabels[coachTitle]})` : ''}`;
      });
    const answers: JoinAnswer[] = [
      { label: roles.length > 1 ? 'Roles' : 'Role', value: rolesLabel(roles) },
      // Where they'll be placed. A parent is rarely in a squad, so theirs shows only if they are.
      ...(places.length > 0 || roles.some((r) => isTeamRole(r) && r !== 'guardian')
        ? [
            {
              label:
                places.length > 1
                  ? usesSquads
                    ? 'Squads and teams'
                    : 'Teams'
                  : usesSquads
                    ? 'Squad'
                    : 'Team',
              value:
                places.length > 0
                  ? places.join(', ')
                  : summaryTeamRole && newestGroups(teams).length > 0
                    ? 'None yet: choose one below'
                    : 'None yet: choose one in the full record',
            },
          ]
        : []),
      ...(member.preferred_name ? [{ label: 'Preferred name', value: member.preferred_name }] : []),
      { label: 'Sign-in email', value: member.email || '—' },
      { label: 'PlayHQ email', value: member.playhq_email || 'Not given' },
    ];
    // Once a squad phase is complete, new members can go straight into a team.
    // A coach, manager or physio can join a team whatever the phase (Matt, 8 December 2026).
    const staffJoining = !!summaryTeamRole && summaryTeamRole !== 'athlete';
    const afterSquadPhase =
      summaryTeamRole && usesSquads
        ? teamsAfterSquadPhase(teams, selectedIds, staffJoining)
        : [];
    const first = firstNameOf(member);
    const squadOf = (t: { squad_id: string | null }) => teams.find((s) => s.id === t.squad_id);
    // A squad's name beside each team only when the teams come from more than one.
    const severalSquads = new Set(afterSquadPhase.map((t) => t.squad_id)).size > 1;
    const inSquad = teams.find((t) => t.kind === 'squad' && t.id in selection);
    const teamChoice =
      afterSquadPhase.length > 0
        ? {
            label: 'Team to join',
            options: afterSquadPhase.map((t) => ({
              value: t.id,
              label: severalSquads
                ? `${teamLabel(t, teams)} (${squadOf(t)?.name ?? ''})`
                : teamLabel(t, teams),
            })),
            selected: selectedIds,
            onToggle: toggleTeamWithSquad,
            hint: [
              staffJoining
                ? `Place ${first || 'them'} in a team now if you know it. They join its squad with it.`
                : `The squad phase is complete, so you can place ${first || 'them'} in a team now. They join its squad with it.`,
              summaryTeamRole === 'athlete'
                ? 'An athlete is in one team: choosing another moves them.'
                : 'Choose every team they’ll be in.',
              inSquad && !afterSquadPhase.some((t) => t.id in selection)
                ? `Leave it, and they join ${teamLabel(inSquad, teams)} only.`
                : null,
            ]
              .filter(Boolean)
              .join(' '),
          }
        : null;
    // A coach's title, Head or Assistant Coach, for every group they're placed in
    // (Matt, 8 December 2026). A different title in each is set in the full record.
    const coachedIds = selectedIds.filter((t) => selection[t].team_role === 'coach');
    const coachTitlesNow = [...new Set(coachedIds.map((t) => selection[t].coach_title))];
    const coachTitleChoice: JoinPlaceChoice | null =
      coachedIds.length > 0
        ? {
            label: 'Coach title',
            options: coachTitles.map((c) => ({ value: c, label: coachTitleLabels[c] })),
            selected:
              coachTitlesNow.length === 1 && coachTitlesNow[0] ? [coachTitlesNow[0]] : [],
            onToggle: (title) => {
              const chosen = title as CoachTitle;
              setNewCoachTitle(chosen);
              setSelection((current) =>
                Object.fromEntries(
                  Object.entries(current).map(([teamId, placement]) => [
                    teamId,
                    placement.team_role === 'coach'
                      ? { ...placement, coach_title: chosen }
                      : placement,
                  ]),
                ),
              );
            },
            hint:
              coachTitlesNow.length > 1
                ? 'They have a different title in each. Choose one for all of them, or keep them as they are.'
                : coachedIds.length > 1
                  ? 'Their title in every squad and team you place them in. A different one in each? Use the full record.'
                  : null,
          }
        : null;
    // The squad (or team, without squads) they asked for, which the admin can correct.
    const joinable = newestGroups(teams);
    const placeChoices = summaryTeamRole
      ? [
          ...(joinable.length > 0
            ? [
                {
                  label: usesSquads ? 'Squad to join' : 'Team to join',
                  options: joinable.map((t) => ({ value: t.id, label: teamLabel(t, teams) })),
                  selected: selectedIds,
                  onToggle: toggleTeam,
                  hint:
                    summaryTeamRole === 'athlete'
                      ? `Not the ${usesSquads ? 'squad' : 'team'} they asked for? Choose the right one.`
                      : `Not the ${usesSquads ? 'squad' : 'team'} they asked for? Choose the right one, or several.`,
                },
              ]
            : []),
          ...(teamChoice ? [teamChoice] : []),
          ...(coachTitleChoice ? [coachTitleChoice] : []),
        ]
      : [];
    // Its own key, so the full record opens at its top, not where the summary was scrolled to.
    return (
      <Screen key="summary">
        <ScreenTitle title={member.full_name || member.email || 'Member'} />
        {todoCard}
        <JoinRequestSummary
          asked={askedLine(member, requestedTeam ? teamLabel(requestedTeam, teams) : null)}
          askedOn={member.join_requested_at ? localDay(member.join_requested_at) : null}
          firstName={firstNameOf(member)}
          checks={checks}
          answers={answers}
          placeChoices={placeChoices}
          canApprove={canApproveHere(checks)}
          verify={
            member.verified_at
              ? null
              : { code, onCode: setCode, onCheck: verify, busy: verifying, error: verifyError }
          }
          reason={reason}
          onReason={setReason}
          declining={declining}
          onDecline={() => {
            // The first tap shows the reasons; with one chosen, the next turns it down.
            if (!declining) {
              setDeclining(true);
              setError(null);
              return;
            }
            save('rejected');
          }}
          onApprove={() => save('approved')}
          onFullRecord={() => {
            setError(null);
            setFullRecord(true);
          }}
          saving={saving === 'approved' || saving === 'rejected' ? saving : null}
          error={error}
        />
      </Screen>
    );
  }

  // What each tab holds for this member. A tab with nothing in it isn't offered.
  const isApproved = member.status === 'approved';
  const showVerify =
    ((!isApproved || isGuardian) && !member.verified_at) ||
    (isGuardian && needsVerifyingAgain(corrections));
  const showNotices =
    isApproved && !isSelf && (!!member.stood_down_at || hasRole(member, ...standDownRoles, 'guardian'));
  const showStandDown =
    isApproved && !isSelf && (!!member.stood_down_at || hasRole(member, ...standDownRoles));
  // Someone with no current card who could be working on a lodged application.
  const showApplication =
    needsWwcc && !isExempt && !volunteerBasis && !isVolunteer && !minor && !savedCardCurrent;
  const showNoAppChild = (isGuardian || member.requested_role === 'guardian') && !member.no_sign_in;
  const showGuardianOf = isGuardian && isApproved;
  const showChildCodes = isGuardian && requestsByParent.length > 0;
  const showRecordViews = isApproved && isMinor(member.date_of_birth, member.under_17);
  const showGuardianHistory = hasGuardians || showGuardianOf;
  const endedExemptions = exemptions.filter((e) => e.ended_at);
  const tabs = shownTabs({
    checks: isSelf || showVerify || hasDateOfBirth || needsWwcc || showNotices || showStandDown,
    family: hasGuardians || showNoAppChild || showGuardianOf || showChildCodes,
    history: showRecordViews || showGuardianHistory || endedExemptions.length > 0,
  });
  const current = tabToShow(tab, tabs);

  // Above the tabs, on every one of them: who they are, and whether their roles are paused.
  const inGroups = teams.filter((t) => savedPlaces.includes(t.id));
  const inTeamsNow = inGroups.filter((t) => t.kind === 'team');
  const lead = memberLead({
    member,
    places: (inTeamsNow.length > 0 ? inTeamsNow : inGroups).map((t) => teamLabel(t, teams)),
    asked: askedLine(member, requestedTeam ? teamLabel(requestedTeam, teams) : null),
    reason: member.rejection_reason ? rejectionReasonLabels[member.rejection_reason] : null,
  });
  // Their open application is only known once its section has asked for it.
  const attentionReady = !showApplication || application !== undefined;
  const notice = pausedNotice({
    approved: isApproved,
    stoodDownOn: member.stood_down_at ? localDay(member.stood_down_at) : null,
    paused: attentionReady
      ? pausedRoles(
          member,
          !!openExemption?.valid,
          committeeChecksFrom,
          application?.status === 'in_force',
          statisticianChecksFrom,
        )
      : [],
  });
  // The same lines the member list shows under their name, each with its tab.
  const attention = memberAttention({
    member,
    roles,
    issues: safetyIssues(
      member,
      savedGuardianIds.some((g) => unlocksChild(personOf(g))),
      openExemption,
      application,
    ),
    comboProblem,
    hasOpenExemption: !!openExemption,
    parentCodes: requestsForChild.length,
    childCodes: requestsByParent.length,
  });

  return (
    <Screen
      key="record"
      header={
        <MemberHeader
          lead={lead}
          notice={notice}
          onNotice={tabs.includes('checks') ? () => setTab('checks') : undefined}
          tabs={tabs}
          tab={current}
          onTab={setTab}
        />
      }>
      <ScreenTitle title={member.full_name || member.email || 'Member'} />

      {canSummarise ? (
        <Button
          title="Back to the request’s summary"
          variant="secondary"
          onPress={() => {
            setError(null);
            setFullRecord(false);
          }}
        />
      ) : null}

      <MemberPane tab="overview" current={current}>
        {section === 'approve' ? todoCard : null}

        {attentionReady ? (
          <NeedsAttention items={attention} tabs={tabs} onOpen={setTab} />
        ) : null}

        <Card>
          <Detail label="Preferred name" value={member.preferred_name} />
          <Detail
            label="Sign-in email"
            value={
              member.no_sign_in
                ? 'None. A child who won’t use the app: their parent or guardian does everything for them'
                : member.email
            }
          />
          <Detail label="PlayHQ email" value={member.playhq_email} />
          <Detail
            label="Verified"
            value={
              member.verified_at
                ? `Yes, ${new Date(member.verified_at).toLocaleDateString()}${
                    member.verification_method
                      ? `, ${verificationMethodLabels[member.verification_method].toLowerCase()}`
                      : ''
                  }`
                : 'Not yet'
            }
          />
          {member.verified_at && member.verification_note ? (
            <Detail label="What was checked" value={member.verification_note} />
          ) : null}
          {member.declared_date_of_birth ? (
            <Detail
              label="Date of birth they gave"
              value={`${formatDate(member.declared_date_of_birth)} (${ageOn(member.declared_date_of_birth)})`}
            />
          ) : null}
          <Detail label="Guardian email they gave" value={member.guardian_email} />
          {member.status !== 'approved' ? (
            <>
              <Detail
                label="Asked to join as"
                value={member.requested_role ? roleLabels[member.requested_role] : null}
              />
              <Detail
                label={usesSquads ? 'Asked for squad' : 'Asked for team'}
                value={requestedTeam?.name}
              />
            </>
          ) : null}
        </Card>
      </MemberPane>

      <MemberPane tab="roles" current={current}>
        {isSelf ? (
          // Another admin adds or removes an admin's own roles (Matt, 1 December 2026).
          <>
            <Detail label="Roles you hold" value={rolesLabel(roles)} />
            <ThemedText type="small" themeColor="textSecondary">
              Another admin adds or removes your roles. You can still choose which one shows first.
            </ThemedText>
          </>
        ) : (
          <>
            {/* One list to tick, so adding a role never takes one away (Matt, 29 November 2026). */}
            <ChipGroup
              label="Roles they hold"
              options={allRoles.map((r) => ({ value: r, label: roleLabels[r] }))}
              selected={roles}
              onToggle={toggleRole}
            />
            {becomesParentAccount ? (
              <StatusLine tone="attention" text={parentAccountWarning} />
            ) : null}
            {hasDateOfBirth && dob === null ? (
              <>
                <StatusLine tone="attention" text={missingDobMessage(isAthlete, false)} />
                <Button
                  title="Add their date of birth"
                  variant="secondary"
                  onPress={() => setTab('checks')}
                />
              </>
            ) : null}
            {comboProblem ? (
              <ErrorText>{comboProblem}</ErrorText>
            ) : (
              <ThemedText type="small" themeColor="textSecondary">
                Tick every role they hold, such as Committee and Coach for a committee member who
                also coaches, or Coach and Guardian for a coach who is also a parent.
              </ThemedText>
            )}
          </>
        )}

        {roles.length > 1 ? (
          <View style={styles.group}>
            <ChipGroup
              label="Main role"
              options={roles.map((r) => ({ value: r, label: roleLabels[r] }))}
              selected={[role]}
              onToggle={chooseMainRole}
            />
            <ThemedText type="small" themeColor="textSecondary">
              Shown first beside their name, and picks the tab the app opens on for them.
            </ThemedText>
          </View>
        ) : null}

        {isVolunteer ? (
          <View style={styles.group}>
            <ThemedText type="smallBold">Temporary helper</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              Someone helping for a day or a short time, paid or unpaid, and not necessarily a club
              member. The app only onboards them: they get no club features or messages. You can
              approve them once they’ve accepted the club’s policies and a check, or an exemption
              they’ve accepted, covers every day they’ll help. Their time ends by itself after their
              last day.
            </ThemedText>
            <TextField
              label="What they’ll help with"
              value={task}
              onChangeText={setTask}
              maxLength={200}
              multiline
            />
            <TextField
              label="First day"
              value={volunteerFrom}
              onChangeText={setVolunteerFrom}
              placeholder="DD/MM/YYYY"
              keyboardType="numbers-and-punctuation"
              maxLength={10}
            />
            <TextField
              label="Last day"
              value={volunteerUntil}
              onChangeText={setVolunteerUntil}
              placeholder="DD/MM/YYYY"
              keyboardType="numbers-and-punctuation"
              maxLength={10}
            />
            {member.volunteer_screening ? (
              <Detail label="They said" value={volunteerScreeningLabels[member.volunteer_screening]} />
            ) : null}
            {member.declared_wwcc_number ? (
              <Detail label="Card number they gave" value={member.declared_wwcc_number} />
            ) : null}
            <Detail
              label="Club policies"
              value={acknowledgedAt ? `Accepted ${localDay(acknowledgedAt)}` : 'Not accepted yet'}
            />
          </View>
        ) : null}

        {canHoldTitle(roles) ? (
          <TextField
            label="Title"
            value={title}
            onChangeText={setTitle}
            placeholder="President, Secretary, Treasurer…"
            autoCapitalize="words"
            maxLength={40}
          />
        ) : null}

        <FocusAnchor active={section === 'physio'}>{todoCard}</FocusAnchor>

        {isPhysio ? (
          <View style={styles.group}>
            <ChipGroup
              label="Physio title"
              options={[
                { value: 'physio', label: 'Physio' },
                { value: 'head', label: 'Head Physio' },
              ]}
              selected={[headPhysio ? 'head' : 'physio']}
              onToggle={(choice) => setHeadPhysio(choice === 'head')}
            />
            <ThemedText type="small" themeColor="textSecondary">
              {headPhysio
                ? 'Looks after every athlete, whether or not they are in a squad or team.'
                : `Looks after the athletes in the ${usesSquads ? 'squads and teams' : 'teams'} you place them in below. In none, they look after nobody until you place them or make them Head Physio.`}
            </ThemedText>
          </View>
        ) : null}

        {inTeams ? (
          <ChipGroup
            label={
              usesSquads
                ? groups.some((t) => t.kind === 'team')
                  ? 'Squads and teams'
                  : 'Squads'
                : groups.some((t) => t.kind === 'squad')
                  ? 'Teams and squads'
                  : 'Teams'
            }
            options={groups.map((t) => ({ value: t.id, label: teamLabel(t, teams) }))}
            selected={selectedIds}
            onToggle={toggleTeam}
          />
        ) : null}

        {inTeams && availableTeams.length > 0 ? (
          <ChipGroup
            label="Teams"
            options={availableTeams.map((t) => ({ value: t.id, label: teamLabel(t, teams) }))}
            selected={selectedIds}
            onToggle={toggleTeam}
          />
        ) : null}

        {teamRolesHeld.length > 1
          ? groups
              .filter((t) => t.id in selection)
              .map((t) => (
                <ChipGroup
                  key={t.id}
                  label={`Role in ${teamLabel(t, teams)}`}
                  options={teamRolesHeld.map((r) => ({ value: r, label: teamRoleLabels[r] }))}
                  selected={[selection[t.id].team_role]}
                  onToggle={(teamRole) => setTeamRole(t.id, teamRole)}
                />
              ))
          : null}

        {teamRolesHeld.includes('coach')
          ? teams
              .filter((t) => t.id in selection && selection[t.id].team_role === 'coach')
              .map((t) => (
                <ChipGroup
                  key={t.id}
                  label={`Head or assistant coach in ${teamLabel(t, teams)}`}
                  options={coachTitles.map((c) => ({ value: c, label: coachTitleLabels[c] }))}
                  selected={selection[t.id].coach_title ? [selection[t.id].coach_title!] : []}
                  onToggle={(title) =>
                    setSelection((current) => ({
                      ...current,
                      [t.id]: { ...current[t.id], coach_title: title },
                    }))
                  }
                />
              ))
          : null}

        {groupTitle ? (
          <ThemedText type="small" themeColor="textSecondary">
            Their title in the app: {groupTitle}. It comes from the teams they coach or manage, or
            their squad until they’re in a team.
          </ThemedText>
        ) : null}

        {isAthlete
          ? teams
              .filter(
                (t) =>
                  t.kind === 'team' && t.id in selection && selection[t.id].team_role === 'athlete',
              )
              .map((t) => (
                <ChipGroup
                  key={t.id}
                  label={`Selected in ${teamLabel(t, teams)} as`}
                  options={selections.map((s) => ({ value: s, label: selectionLabels[s] }))}
                  selected={selection[t.id].selection ? [selection[t.id].selection!] : []}
                  onToggle={(choice) =>
                    setSelection((current) => ({
                      ...current,
                      [t.id]: { ...current[t.id], selection: choice },
                    }))
                  }
                />
              ))
          : null}

        {member.status === 'approved' && !isVolunteer ? (
          <MilestoneDetailsLink memberId={member.id} />
        ) : null}
      </MemberPane>

      {tabs.includes('checks') ? (
        <MemberPane tab="checks" current={current}>
          {showVerify ? (
            <View style={styles.group}>
              <ThemedText type="smallBold">Verify who they are</ThemedText>
              {becomesParentAccount ? (
                <StatusLine tone="attention" text={parentAccountWarning} />
              ) : null}
              <ThemedText type="small" themeColor="textSecondary">
                {isGuardian
                  ? 'Parents and guardians must be verified before you approve them or link them to a child. '
                  : ''}
                Ask them to open the app and read you their 6-digit code, in person or over a channel
                you already trust. Or, if their PlayHQ email matches the parent or member on the PlayHQ
                registration, or you’ve seen photo ID, record what you checked.
              </ThemedText>
              <ChipGroup
                label="How you checked"
                options={(['playhq', 'id_sighted'] as const).map((m) => ({
                  value: m,
                  label: verificationMethodLabels[m],
                }))}
                selected={verifyMethod ? [verifyMethod] : []}
                onToggle={(m) => setVerifyMethod(m === verifyMethod ? null : m)}
              />
              {verifyMethod ? (
                <>
                  <TextField
                    label="What you checked"
                    value={verifyNote}
                    onChangeText={setVerifyNote}
                    placeholder={
                      verifyMethod === 'playhq'
                        ? 'For example, listed as Sam’s parent in PlayHQ with this email'
                        : 'For example, driver’s licence, name and photo match'
                    }
                    multiline
                    maxLength={500}
                  />
                  <Button
                    title="Record check"
                    variant="secondary"
                    onPress={recordVerification}
                    busy={verifying}
                  />
                </>
              ) : null}
              <TextField
                label="Their code"
                value={code}
                onChangeText={setCode}
                placeholder="123 456"
                keyboardType="number-pad"
                maxLength={7}
              />
              <ErrorText>{verifyError}</ErrorText>
              <Button title="Check code" variant="secondary" onPress={verify} busy={verifying} />
            </View>
          ) : null}

          <FocusAnchor active={section === 'date-of-birth'}>{todoCard}</FocusAnchor>

          {isSelf ? (
            <View style={styles.group}>
              {member.date_of_birth ? (
                <>
                  <Detail label="Your date of birth" value={formatDate(member.date_of_birth)} />
                  <ThemedText type="small" themeColor="textSecondary">
                    {dobRecord?.recorded_by_name
                      ? `Recorded by ${dobRecord.recorded_by_name}. `
                      : ''}
                    If it’s wrong, ask another admin to correct it.
                  </ThemedText>
                </>
              ) : (
                <>
                  <TextField
                    label="Your date of birth"
                    value={ownDob}
                    onChangeText={setOwnDob}
                    placeholder="DD/MM/YYYY"
                    keyboardType="numbers-and-punctuation"
                    maxLength={10}
                  />
                  <ThemedText type="small" themeColor="textSecondary">
                    Needed before another admin can make you an athlete. Every other admin is told,
                    so they can check it against PlayHQ or ID.
                  </ThemedText>
                  <ErrorText>{ownDobError}</ErrorText>
                  <Button
                    title="Save my date of birth"
                    variant="secondary"
                    onPress={saveOwnDob}
                    busy={savingOwnDob}
                  />
                </>
              )}
            </View>
          ) : null}

          {hasDateOfBirth && !isSelf ? (
            <View style={styles.group}>
              <TextField
                label="Date of birth"
                value={dateOfBirth}
                onChangeText={setDateOfBirth}
                placeholder="DD/MM/YYYY"
                keyboardType="numbers-and-punctuation"
                maxLength={10}
              />
              {dob && declaredDob && dob === declaredDob ? (
                <ThemedText type="small" themeColor="textSecondary">
                  The date they entered when they asked to join. Check it against PlayHQ or ID before
                  you save.
                </ThemedText>
              ) : null}
              {dob ? (
                <ThemedText type="small" themeColor="textSecondary">
                  {!minor
                    ? '18 or over.'
                    : isAthlete && isUnder13(dob) && !member.no_sign_in
                      ? 'Under 13. FirstPass HQ is for members aged 13 and over, so their app stays locked until they turn 13, whoever is linked.'
                      : isAthlete
                        ? 'Under 18, so their app stays locked until a verified parent or guardian is linked.'
                        : 'Under 18. Guests must be 18 or over: approve them as an athlete with a parent or guardian linked instead.'}
                </ThemedText>
              ) : dob === null ? (
                <ThemedText type="small" themeColor="textSecondary">
                  Check their date of birth against PlayHQ or ID and add it before you approve them.
                </ThemedText>
              ) : null}
              {dob && member.declared_date_of_birth && dob !== member.declared_date_of_birth ? (
                <ThemedText type="small" themeColor="textSecondary">
                  Not the date they gave ({formatDate(member.declared_date_of_birth)}).
                </ThemedText>
              ) : null}
              {dob === null && member.declared_date_of_birth ? (
                <Button
                  title={`Use the date they entered: ${formatDate(member.declared_date_of_birth)}`}
                  variant="secondary"
                  onPress={() => setDateOfBirth(formatDate(member.declared_date_of_birth))}
                />
              ) : null}
              {crossing && claimedDob ? (
                <StatusLine
                  tone="attention"
                  text={correctionWarning(crossing, claimedDob, member.status === 'approved')}
                />
              ) : null}
              {asksGuardianEmail && (crossing || member.status === 'approved') ? (
                <TextField
                  label="Parent or guardian’s email"
                  value={guardianEmail}
                  onChangeText={setGuardianEmail}
                  placeholder="So you can reach them"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  maxLength={254}
                />
              ) : null}
              {corrections.map((c) => (
                <StatusLine key={c.corrected_at} tone="attention" text={correctionLine(c)} />
              ))}
              {dobRecord?.recorded_at && dob === member.date_of_birth ? (
                <ThemedText type="small" themeColor="textSecondary">
                  Recorded by {dobRecord.recorded_by_name ?? 'an admin'} on{' '}
                  {new Date(dobRecord.recorded_at).toLocaleDateString()}.
                </ThemedText>
              ) : null}
            </View>
          ) : null}

          <FocusAnchor active={section === 'wwcc'}>{todoCard}</FocusAnchor>

          {needsWwcc ? (
            <View style={styles.group}>
              <ThemedText type="smallBold">Working With Children Check</ThemedText>
              {isGuest ? (
                <ThemedText type="small" themeColor="textSecondary">
                  Guests don’t need a check. Record one only if they’ll be a Child Safety Officer or
                  Complaints Manager: nobody can be named to those posts without a current check.
                </ThemedText>
              ) : null}
              <Fold title={isGuest ? 'The rules at the source' : 'Who needs a check, and the rules'}>
              {isGuest ? null : (
              <ThemedText type="small" themeColor="textSecondary">
                Coaches, managers, physios, statisticians, temporary helpers, committee members and
                admins need a current check. Temporary helpers and new admins need it before you
                approve them. Anyone else can be approved without one and is treated as missing a
                card: a coach, manager or physio can’t act in that role, committee and statistician
                roles pause from the club’s checks dates, and they’re asked to add their card. In WA, a parent volunteering at their
                child’s club and a volunteer under 18 are exempt instead. So is someone who doesn’t
                normally live in WA, for two weeks after they arrive or up to 30 days at a national
                event or tour, once in any 12 months. Choose it under Which rule applies?, and they accept a declaration in
                the app before their role starts. You can exempt a committee member, admin or
                statistician with a reason, such as a statistician who only records opens games. Someone who has applied for a check can work while it’s assessed once you record
                the application below. Being supervised by someone with a check doesn’t count.
              </ThemedText>
              )}
              <WwcSources />
              </Fold>
              {openExemption && volunteerBasis ? (
                <StatusLine
                  tone={exemptionStatus(openExemption).problem ? 'attention' : 'quiet'}
                  text={
                    `${exemptionStatus(openExemption).label}. Recorded by ` +
                    `${openExemption.set_by_name ?? 'a former admin'} on ${localDay(openExemption.set_at)}` +
                    (openExemption.declared_at
                      ? `; declaration accepted ${localDay(openExemption.declared_at)}.`
                      : '.')
                  }
                />
              ) : null}
              {exemptable && isSelf && !isExempt ? (
                <ThemedText type="small" themeColor="textSecondary">
                  Another admin needs to exempt you.
                </ThemedText>
              ) : null}
              {isExempt ? (
                <StatusLine
                  tone="quiet"
                  text={
                    `Exempt, with a reason: ${member.wwcc_exempt_reason}. Exempted by ` +
                    `${member.wwcc_exempted_by ? nameOf(member.wwcc_exempted_by) : 'a former admin'}` +
                    (member.wwcc_exempted_at ? ` on ${localDay(member.wwcc_exempted_at)}.` : '.')
                  }
                />
              ) : volunteerBasis ? null : isSelf ? (
                // Nobody records or checks their own card: they send it to another admin.
                <>
                  <Detail label="Card number" value={member.wwcc_number} />
                  <Detail label="Expires" value={formatDate(member.wwcc_expires_on)} />
                  <ThemedText type="small" themeColor="textSecondary">
                    Another admin records and checks your card. Send them your new or renewed card
                    from here.
                  </ThemedText>
                  <SendOwnCheck roleWaits={false} />
                  {savedCardCurrent ? (
                    <>
                      <WwccCheckRecord member={member} validatorName={nameOf} />
                      <ThemedText type="small" themeColor="textSecondary">
                        Another admin needs to check your card.
                      </ThemedText>
                    </>
                  ) : null}
                </>
              ) : (
                <WwccCard member={member} validatorName={nameOf} optional={isGuest} />
              )}
              {hasScreeningChoice(roles) && !isSelf ? (
                <>
                  <Button
                    title={isExempt || volunteerBasis ? 'Change which rule applies' : 'Which rule applies?'}
                    variant="secondary"
                    onPress={() =>
                      router.push({
                        pathname: '/admin/screening',
                        params: { id: member.id, roles: roles.join(',') },
                      })
                    }
                  />
                  <ThemedText type="small" themeColor="textSecondary">
                    Not everyone needs a card. Short steps show what can apply to them: a card, a
                    lodged application, a volunteer exemption or exempt with a reason.
                  </ThemedText>
                </>
              ) : null}
              {showApplication ? (
                <WwccApplicationSection
                  memberId={member.id}
                  isSelf={isSelf}
                  onChange={setApplication}
                />
              ) : null}
            </View>
          ) : null}

          <FocusAnchor active={section === 'notices'}>{todoCard}</FocusAnchor>

          {showNotices ? (
            <ScreeningNotices memberId={member.id} />
          ) : null}

          {showStandDown ? (
            <StandDownSection
              memberId={member.id}
              memberName={member.full_name || member.email || 'this member'}
              onChange={leave}
            />
          ) : null}
        </MemberPane>
      ) : null}

      {tabs.includes('family') ? (
        <MemberPane tab="family" current={current}>
          <FocusAnchor active={section === 'guardians'}>{todoCard}</FocusAnchor>

          {hasGuardians ? (
            <View style={styles.group}>
              <ThemedText type="smallBold">Parents and guardians</ThemedText>
              {locked ? (
                <StatusLine
                  tone="attention"
                  text="Locked: no verified parent or guardian is linked, so their app shows only a link code to share with one. Approve the parent who enters it, or link one here."
                />
              ) : null}
              {requestsForChild.map((r) => (
                <LinkRequest
                  key={r.guardian_id}
                  title={`${linkName(r.guardian_id)} entered their code`}
                  parent={personOf(r.guardian_id)}
                  busy={linking}
                  pair={r}
                  onAnswer={answerRequest}
                  mine={!!session && r.guardian_id === session.user.id}
                />
              ))}
              {requestsForChild.length > 0 ? <ErrorText>{linkError}</ErrorText> : null}
              {myChild ? (
                <ThemedText type="small" themeColor="textSecondary">
                  {guardianIds.map(nameOf).join(', ')}. You’re one of their guardians, so another admin
                  needs to change who their guardians are.
                </ThemedText>
              ) : guardianIds.length > 0 ? (
                <ChipGroup
                  options={guardianIds.map((g) => ({ value: g, label: `${nameOf(g)}  ✕` }))}
                  selected={guardianIds}
                  onToggle={(g) => setGuardianIds((current) => current.filter((x) => x !== g))}
                />
              ) : (
                <ThemedText type="small" themeColor="textSecondary">
                  No guardians linked yet.
                </ThemedText>
              )}
              {myChild ? null : anyGuardians ? (
                <>
                  <TextField
                    label="Add a guardian"
                    value={guardianSearch}
                    onChangeText={setGuardianSearch}
                    placeholder="Search by name or email"
                    autoCapitalize="none"
                  />
                  <ChipGroup
                    options={guardianMatches.map((p) => ({
                      value: p.id,
                      // The email tells apart two parents with the same name.
                      label: `${nameOf(p.id)}${p.email && p.full_name ? ` · ${p.email}` : ''}${p.verified_at ? '' : ' (not verified)'}`,
                    }))}
                    selected={[]}
                    onToggle={(g) => {
                      if (!isVerified(g)) {
                        setError(
                          `Verify ${nameOf(g)} first, with their code in person or against PlayHQ, from their own page.`,
                        );
                        return;
                      }
                      setError(null);
                      setGuardianIds((current) => [...current, g]);
                      setGuardianSearch('');
                    }}
                  />
                </>
              ) : (
                <ThemedText type="small" themeColor="textSecondary">
                  No approved guardians yet. Parents and guardians register in the app first, then you
                  approve them with the Guardian role.
                </ThemedText>
              )}
              {guardiansChanged ? (
                <>
                  <TextField
                    label="Reason for the change (optional)"
                    value={guardianReason}
                    onChangeText={setGuardianReason}
                    placeholder="For example, parenting order seen 12/10/2026"
                    multiline
                    maxLength={500}
                  />
                  <ThemedText type="small" themeColor="textSecondary">
                    Only admins see the reason. When you save, the child’s guardians, and the child if
                    they’re 13 or over, get a message saying who was linked or unlinked and by whom.
                  </ThemedText>
                </>
              ) : null}
            </View>
          ) : null}

          {showNoAppChild ? (
            <NoAppChildAdmin
              guardianId={id}
              guardianName={member.full_name || 'this parent'}
              canAdd={
                !!member.verified_at &&
                !isSelf &&
                (member.status === 'approved'
                  ? hasRole(member, 'guardian')
                  : member.status === 'pending' &&
                    !!member.join_requested_at &&
                    member.requested_role === 'guardian')
              }
              onAdded={() => {
                setReloads((n) => n + 1);
                refresh();
                listChanged();
              }}
            />
          ) : null}

          {showGuardianOf ? (
            <Card>
              <ThemedText type="smallBold">Guardian of</ThemedText>
              {guardianOf.length > 0 ? (
                guardianOf.map((c) => (
                  <ThemedText key={c} type="small" themeColor="textSecondary">
                    {childLabel(c)}
                  </ThemedText>
                ))
              ) : (
                <ThemedText type="small" themeColor="textSecondary">
                  No children yet. They enter their child’s link code, or you link them from the
                  child’s page, or add a child who won’t use the app above.
                </ThemedText>
              )}
            </Card>
          ) : null}

          {showChildCodes ? (
            <View style={styles.group}>
              <ThemedText type="smallBold">Children whose code they entered</ThemedText>
              {requestsByParent.map((r) => (
                <LinkRequest
                  key={r.athlete_id}
                  title={childLabel(r.athlete_id)}
                  parent={member}
                  busy={linking}
                  pair={r}
                  onAnswer={answerRequest}
                  mine={isSelf}
                />
              ))}
              <ErrorText>{linkError}</ErrorText>
            </View>
          ) : null}
        </MemberPane>
      ) : null}

      {tabs.includes('history') ? (
        <MemberPane tab="history" current={current}>
          {showRecordViews ? (
            <PressableCard
              onPress={() =>
                router.push({ pathname: '/records/[id]', params: { id, name: member.full_name ?? '' } })
              }>
              <ThemedText type="smallBold">Who has viewed their records</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                Everyone who opened their injuries, check-ins, game goals, season KPIs or member record, apart from
                them and their parents and guardians.
              </ThemedText>
            </PressableCard>
          ) : null}

          {showGuardianHistory ? (
            <GuardianHistory memberId={id} whenEmpty="No parent or guardian has been linked or unlinked." />
          ) : null}

          {endedExemptions.length > 0 ? (
            <View style={styles.group}>
              <ThemedText type="smallBold">Earlier exemptions</ThemedText>
              {endedExemptions.map((e) => (
                <ThemedText key={e.id} type="small" themeColor="textSecondary">
                  Earlier: {volunteerExemptionLabels[e.basis]}
                  {e.child_name ? ` for ${e.child_name}` : ''}
                  {e.event_name ? ` for ${e.event_name}` : ''}
                  {e.starts_on && e.ends_on
                    ? `, ${formatDate(e.starts_on)} to ${formatDate(e.ends_on)}`
                    : ''}
                  , recorded {localDay(e.set_at)}
                  {e.declared_at ? `, declared ${localDay(e.declared_at)}` : ''}, ended{' '}
                  {localDay(e.ended_at!)} by {e.ended_by_name ?? 'a former admin'}
                  {e.end_note ? ` (${e.end_note})` : ''}
                </ThemedText>
              ))}
            </View>
          ) : null}
        </MemberPane>
      ) : null}

      <ErrorText>{error}</ErrorText>

      {/* On every tab: Save saves what is on all of them. */}
      <View style={styles.actions}>
        {member.status === 'approved' ? (
          <Button title="Save changes" onPress={() => save('approved')} busy={saving === 'approved'} />
        ) : (
          <>
            <Button title="Approve" onPress={() => save('approved')} busy={saving === 'approved'} />
            {member.status === 'pending' && isVolunteer ? (
              // A volunteer accepts their exemption before they can be approved.
              <Button
                title="Save for now"
                variant="secondary"
                onPress={() => save('pending')}
                busy={saving === 'pending'}
              />
            ) : null}
          </>
        )}
      </View>

      {!isSelf || member.status !== 'approved' ? (
        <MemberPane tab="overview" part="end" current={current}>
          {!isSelf ? (
            <ChipGroup
              label={
                member.status === 'approved' ? 'Reason if removing access' : 'Reason if not approving'
              }
              options={rejectionReasons.map((r) => ({ value: r, label: rejectionReasonLabels[r] }))}
              selected={reason ? [reason] : []}
              onToggle={(r) => setReason(r === reason ? null : r)}
            />
          ) : null}

          {member.status === 'approved' ? (
            !isSelf ? (
              <Button
                title="Remove access"
                variant="secondary"
                onPress={() => save('rejected')}
                busy={saving === 'rejected'}
              />
            ) : null
          ) : (
            <Button
              title={member.status === 'pending' ? "Don't approve" : 'Save reason'}
              variant="secondary"
              onPress={() => save('rejected')}
              busy={saving === 'rejected'}
            />
          )}

          <FocusAnchor active={section === 'delete'}>{todoCard}</FocusAnchor>

          {!isSelf ? (
            <ConfirmDelete
              title="Delete member"
              warning={`This permanently deletes ${member.full_name || member.email || 'this member'}: their account, squad and team places, guardian links and message receipts. Messages they sent stay, and their injury records are kept for the club’s period for cleared injuries. It can’t be undone.${member.status === 'approved' ? ' To only stop them using the app, use Remove access instead.' : ''}`}
              confirmTitle="Delete permanently"
              onConfirm={deleteMember}
              busy={deleting}
            />
          ) : null}
        </MemberPane>
      ) : null}
    </Screen>
  );
}

/** The WA rules on checks and exemptions, to read at the source. */
function WwcSources() {
  const theme = useTheme();
  return (
    <View style={styles.sources}>
      <ThemedText type="small" themeColor="textSecondary">
        Read the rules at the source:
      </ThemedText>
      {wwcSources.map((source) => (
        <Pressable
          key={source.url}
          accessibilityRole="link"
          onPress={() => Linking.openURL(source.url)}>
          <ThemedText type="small" style={{ color: theme.tint }}>
            {source.label}
          </ThemedText>
        </Pressable>
      ))}
    </View>
  );
}

/** Who recorded a member's checked date of birth, and when. */
/**
 * Why an athlete or guest can't be saved yet: no checked date of birth (CS-2).
 * An admin's own is recorded by another admin (ACC-3).
 */
function missingDobMessage(isAthlete: boolean, isSelf: boolean): string {
  if (isSelf) return 'Add your date of birth under Checks before you can be an athlete.';
  return isAthlete
    ? 'Add their date of birth under Checks, checked against PlayHQ or ID, before they can be an athlete.'
    : 'Add their date of birth under Checks, checked against PlayHQ or ID, before they can be a guest.';
}

type DobRecord = { recorded_by_name: string | null; recorded_at: string | null };

/**
 * A parent or guardian who entered a child's link code. An approved, verified
 * parent is linked here; one waiting for approval is linked by approving them.
 */
function LinkRequest({
  title,
  parent,
  pair,
  busy,
  mine,
  onAnswer,
}: {
  title: string;
  parent: LinkPerson | undefined;
  pair: Pair;
  busy: string | null;
  /** The admin is the parent: another admin decides. */
  mine: boolean;
  onAnswer: (pair: Pair, link: boolean) => void;
}) {
  const key = `${pair.guardian_id}:${pair.athlete_id}`;
  const canLink = unlocksChild(parent);
  const next = mine
    ? 'You entered this code, so another admin decides.'
    : canLink
      ? 'Check they’re this child’s parent or guardian, then link them.'
      : parent?.status === 'pending'
        ? 'Verify them and approve them as a parent or guardian, and they’re linked to this child.'
        : parent?.status === 'approved' && !parent.verified_at
          ? 'Verify who they are first, from their page.'
          : 'They can’t be linked until they’re an approved parent or guardian.';
  return (
    <Card>
      <ThemedText type="small">{title}</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        {next}
      </ThemedText>
      {mine ? null : (
        <View style={styles.group}>
          {canLink ? (
            <Button
              title="Link them"
              variant="secondary"
              onPress={() => onAnswer(pair, true)}
              busy={busy === `${key}:true`}
            />
          ) : null}
          <Button
            title="Not their parent"
            variant="secondary"
            onPress={() => onAnswer(pair, false)}
            busy={busy === `${key}:false`}
          />
        </View>
      )}
    </Card>
  );
}

function Detail({ label, value }: { label: string; value: string | null | undefined }) {
  return (
    <View style={styles.detail}>
      <ThemedText type="small" themeColor="textSecondary">
        {label}
      </ThemedText>
      <ThemedText type="small">{value || '—'}</ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  actions: {
    gap: Spacing.three,
  },
  group: {
    gap: Spacing.two,
  },
  sources: {
    gap: Spacing.one,
  },
  detail: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: Spacing.three,
  },
});
