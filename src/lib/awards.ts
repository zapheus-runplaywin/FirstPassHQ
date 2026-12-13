import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { useAuth } from '@/lib/auth';
import { clubDay } from '@/lib/club-time';
import { formatDateTime } from '@/lib/format';
import { formatDateString, parseDateString, toDateString } from '@/lib/injuries';
import { supabase } from '@/lib/supabase';
import type {
  Award,
  AwardNominationSlot,
  AwardNominees,
  AwardSlot,
  AwardVoterRole,
} from '@/lib/types';

export const AWARD_COLUMNS =
  'id, season, name, description, opens_at, closes_at, club_wide, per_group, voter_roles, nominees, points, by_match, match_vote_hours, preseason_weight, preseason_closes_at, annual, copied_from, nominee_min_age, nominee_max_age, nominee_age_on, nominations_close_at, nominations_each, score_max, award_groups (team_id), award_candidates (id, name)';

export const voterRoleOptions: { value: AwardVoterRole; label: string }[] = [
  { value: 'athlete', label: 'Athletes' },
  { value: 'coach', label: 'Coaches' },
  { value: 'manager', label: 'Managers' },
  { value: 'committee', label: 'Committee' },
  { value: 'admin', label: 'Admins' },
  { value: 'member', label: 'Every member' },
];

export const nomineeOptions: { value: AwardNominees; label: string }[] = [
  { value: 'athletes', label: 'Athletes' },
  { value: 'coaches', label: 'Coaches' },
  { value: 'members', label: 'Any member' },
  { value: 'listed', label: 'Names I list' },
];

export const ballotOptions = [
  { value: '1', label: 'One vote' },
  { value: '3,2,1', label: '3-2-1 votes' },
  { value: '5,4,3,2,1', label: '5-4-3-2-1 votes' },
];

/** The ballot choice for a score card, only offered with a winner for each squad or team. */
export const SCORE_CARD = 'score';

export const scoreMaxOptions = [
  { value: '10', label: '0 to 10' },
  { value: '5', label: '0 to 5' },
];

export const nominationsEachOptions = [
  { value: '1', label: 'One person' },
  { value: '2', label: 'Up to 2' },
  { value: '3', label: 'Up to 3' },
];

/** "3-2-1 votes", "One vote", or "Score card, 0 to 10". */
export function ballotLabel(points: number[], scoreMax?: number | null) {
  if (scoreMax) return `Score card, 0 to ${scoreMax}`;
  return points.length === 1 ? 'One vote' : `${points.join('-')} votes`;
}

/** "Nominate 1 person", "Nominate up to 3 people". */
export function nominateLabel(each: number) {
  return each === 1 ? 'Nominate 1 person' : `Nominate up to ${each} people`;
}

/** Whether nominations are still open. */
export function nominationsOpen(award: Pick<Award, 'nominations_close_at'>) {
  return (
    award.nominations_close_at !== null && new Date(award.nominations_close_at).getTime() > Date.now()
  );
}

/**
 * A score card's totals for one nominee: the total of every score, how many
 * scores and the average, as "16 points · 2 scores · average 8".
 */
export function scoreLine(total: number, scores: number) {
  const average = scores > 0 ? Math.round((total / scores) * 10) / 10 : 0;
  return `${total} ${total === 1 ? 'point' : 'points'} · ${scores} ${scores === 1 ? 'score' : 'scores'} · average ${average}`;
}

/** Who votes and for whom, in a line. */
export function awardSummary(award: Award, groupNames: string[]) {
  const voters = award.voter_roles.includes('member')
    ? 'Every member'
    : award.voter_roles
        .map((r) => voterRoleOptions.find((o) => o.value === r)?.label ?? r)
        .join(', ');
  const where = award.club_wide
    ? 'across the club'
    : `in ${groupNames.join(', ') || 'no groups yet'}`;
  const nominees = {
    athletes: 'athletes',
    coaches: 'coaches',
    members: 'any member',
    listed: 'listed names',
  }[award.nominees];
  const parts = [
    `${voters} ${where} ${award.nominations_close_at ? 'nominate and vote' : 'vote'} for ${nominees}`,
    ballotLabel(award.points, award.score_max),
  ];
  if (award.nominations_close_at)
    parts.push(
      `${award.nominations_each === 1 ? 'one nomination' : `up to ${award.nominations_each} nominations`} each`,
    );
  if ((award.nominee_min_age || award.nominee_max_age) && award.nominees !== 'listed')
    parts.push(ageLimitLabel(award));
  if (award.per_group) parts.push('a winner for each');
  if (award.by_match) parts.push('after every match');
  if (award.preseason_weight > 0) parts.push(`preseason ${award.preseason_weight}%`);
  return parts.join(' · ');
}

/** "nominees aged 16 to 20 on Fri, 1 Jan 2027", or "under 21 on the day voting closes". */
export function ageLimitLabel(
  award: Pick<Award, 'nominee_min_age' | 'nominee_max_age' | 'nominee_age_on'>,
) {
  const { nominee_min_age: min, nominee_max_age: max } = award;
  const ages =
    min && max ? `aged ${min} to ${max - 1}` : min ? `aged ${min} or over` : `under ${max}`;
  return `nominees ${ages} on ${
    award.nominee_age_on ? formatDateString(award.nominee_age_on) : 'the day voting closes'
  }`;
}

/** What a vote is for: "Coach MVP · Open A · Round 3 v Rockets". */
export function slotTitle(slot: Pick<AwardSlot, 'team_name' | 'fixture_label' | 'preseason'>) {
  return [slot.team_name, slot.preseason ? 'Preseason' : slot.fixture_label]
    .filter(Boolean)
    .join(' · ');
}

export function closesLabel(closesAt: string) {
  const date = new Date(closesAt);
  return `${date.getTime() < Date.now() ? 'Closed' : 'Closes'} ${formatDateTime(date)}`;
}

/** "Nominations close Mon, ..." or "Nominations closed ...". */
export function nominationsCloseLabel(closesAt: string) {
  return `Nominations ${closesLabel(closesAt).replace(/^C/, 'c').replace(/^closes/, 'close')}`;
}

/** Whether voting has an opening time still to come. */
export function notYetOpen(opensAt: string | null) {
  return opensAt !== null && new Date(opensAt).getTime() > Date.now();
}

/**
 * When an award's voting runs, for admins: "Opens Mon, 1 Dec, 12:00 am ·
 * Closes ..." before it opens, otherwise just when it closes (or closed).
 */
export function votingLabel(award: Pick<Award, 'opens_at' | 'closes_at'>) {
  const closes = closesLabel(award.closes_at);
  if (!notYetOpen(award.opens_at)) return closes;
  return `Opens ${formatDateTime(new Date(award.opens_at as string))} · ${closes}`;
}

/** Whether voting has closed, so full results can be shown. */
export function isClosed(closesAt: string) {
  return new Date(closesAt).getTime() <= Date.now();
}

/** The end of a "2026-10-07" day, local time, as an ISO string. */
export function endOfDay(day: string) {
  const date = parseDateString(day);
  date.setHours(23, 59, 0, 0);
  return date.toISOString();
}

/** The start of a "2026-10-07" day, local time, as an ISO string. */
export function startOfDay(day: string) {
  const date = parseDateString(day);
  date.setHours(0, 0, 0, 0);
  return date.toISOString();
}

/** The day after a "2026-10-07" day. */
export function nextDay(day: string) {
  const date = parseDateString(day);
  date.setDate(date.getDate() + 1);
  return toDateString(date);
}

/** The local day of an ISO time, as "2026-10-07". */
export function dayOf(iso: string) {
  return clubDay(iso);
}

/** Score card top scores, by award, added to the votes that have one. */
export function withScoreMax(slots: AwardSlot[], awards: { id: string; score_max: number | null }[]) {
  return slots.map((s) => ({
    ...s,
    score_max: awards.find((a) => a.id === s.award_id)?.score_max ?? null,
  }));
}

/** The votes and nominations open to the signed-in member right now. */
export function useAwardSlots() {
  const { profile } = useAuth();
  const approved = profile?.status === 'approved';
  const [awardSlots, setAwardSlots] = useState<AwardSlot[]>([]);
  const [nominationSlots, setNominationSlots] = useState<AwardNominationSlot[]>([]);

  const reloadAwardSlots = useCallback(async () => {
    if (!approved) return;
    const [votes, nominations] = await Promise.all([
      supabase.rpc('award_slots'),
      supabase.rpc('award_nomination_slots'),
    ]);
    const slots = (votes.data as AwardSlot[] | null) ?? [];
    const ids = [...new Set(slots.map((s) => s.award_id))];
    const { data } =
      ids.length > 0
        ? await supabase.from('awards').select('id, score_max').in('id', ids)
        : { data: [] };
    setAwardSlots(withScoreMax(slots, (data as { id: string; score_max: number | null }[]) ?? []));
    setNominationSlots((nominations.data as AwardNominationSlot[] | null) ?? []);
  }, [approved]);

  useFocusEffect(
    useCallback(() => {
      reloadAwardSlots();
    }, [reloadAwardSlots]),
  );

  return { awardSlots, nominationSlots, reloadAwardSlots };
}
