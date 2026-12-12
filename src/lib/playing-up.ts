import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { useAuth } from '@/lib/auth';
import { useClub } from '@/lib/club';
import { formatShortDay } from '@/lib/format';
import { supabase } from '@/lib/supabase';
import type { Todo } from '@/lib/todos';

/**
 * Playing up for PlayHQ games (docs/specs/playing-up.md, PLAY-*): what each
 * competition is for, the moves it allows, bringing an athlete in for one
 * game, the athlete's own head coach releasing them, and games played.
 */

export type CompetitionKind = 'main' | 'preseason' | 'tour' | 'other';

export const COMPETITION_KINDS: { value: CompetitionKind; label: string }[] = [
  { value: 'main', label: 'Main' },
  { value: 'preseason', label: 'Preseason' },
  { value: 'tour', label: 'Tour' },
  { value: 'other', label: 'Other' },
];

/** "Main competition", "Preseason", "Tour: Nationals" or "Other". */
export function competitionKindLabel(kind: CompetitionKind | null | undefined, tourName?: string | null) {
  if (kind === 'main') return 'Main competition';
  if (kind === 'preseason') return 'Preseason';
  if (kind === 'tour') return tourName ? `Tour: ${tourName}` : 'Tour';
  return 'Other';
}

export type PlayUpMove = {
  id: string;
  from_team_id: string;
  from_name: string;
  to_team_id: string;
  to_name: string;
  max_games: number | null;
};

export type Competition = {
  id: string;
  name: string;
  season: number;
  kind: CompetitionKind;
  tour_id: string | null;
  ask_first: boolean;
  tours: { id: string; name: string }[];
  others: { id: string; name: string; kind: CompetitionKind; moves: number }[];
  teams: { id: string; name: string }[];
  moves: PlayUpMove[];
  athletes: {
    profile_id: string;
    name: string;
    to_team_id: string;
    to_name: string;
    played: number;
    to_confirm: number;
    max_games: number | null;
  }[];
  to_confirm: {
    id: string;
    fixture_id: string;
    name: string;
    team_name: string;
    opponent: string | null;
    starts_at: string;
    round_name: string | null;
  }[];
};

export type PlayUpChoice = {
  id: string;
  name: string;
  from_team_id: string;
  from_name: string;
  played: number;
  max_games: number | null;
};

export type PlayUpState = 'asked' | 'in' | 'declined';

export type GamePlayUps = {
  fixture: {
    id: string;
    team_id: string;
    team_name: string;
    opponent: string | null;
    round_name: string | null;
    starts_at: string;
    venue: string | null;
    court: string | null;
  };
  competition: { id: string; name: string } | null;
  can_bring_in: boolean;
  is_admin: boolean;
  ask_first: boolean;
  has_moves: boolean;
  play_ups: {
    id: string;
    profile_id: string;
    name: string;
    from_name: string | null;
    state: PlayUpState;
    played: boolean | null;
    games_played: number;
    max_games: number | null;
    can_answer: boolean;
    escalated: boolean;
  }[];
};

export type PlayUpsHome = {
  to_answer: { id: string; fixture_id: string; name: string; team_name: string; starts_at: string; escalated: boolean }[];
  told: { id: string; fixture_id: string; name: string; team_name: string; starts_at: string }[];
  to_confirm: { competition_id: string; name: string; count: number }[];
};

/** "Played up 2 of 4", or "Played up 2" with no limit. */
export function playedUpLabel(played: number, max: number | null) {
  return max ? `Played up ${played} of ${max}` : `Played up ${played}`;
}

/**
 * The warning for bringing someone in once more, or null: at the limit the
 * next game would be one over it, and the competition may need them to move
 * up (PLAY-4). HQ warns and never blocks.
 */
export function limitWarning(name: string, played: number, max: number | null): string | null {
  if (!max || played < max) return null;
  return `${name} has played up ${played} of ${max}. Another game may mean the competition needs them to move up for good.`;
}

/** What an athlete brought in shows: asked, released, declined, and played. */
export function playUpStatus(p: { state: PlayUpState; played: boolean | null; escalated?: boolean }) {
  if (p.state === 'asked') return p.escalated ? 'Asked, now with the admins' : 'Asked, waiting for their head coach';
  if (p.state === 'declined') return 'Their head coach said no';
  if (p.played === true) return 'Played';
  if (p.played === false) return 'Didn’t play';
  return 'Brought in';
}

/** Whether the club has Playing up on and the member is approved. */
export function usePlayingUpOn() {
  const { profile } = useAuth();
  const { features } = useClub();
  return !!features.playingUp && profile?.status === 'approved';
}

async function attempt(call: PromiseLike<{ error: { message: string } | null }>) {
  const { error } = await call;
  return error ? error.message : null;
}

export async function fetchCompetition(id: string): Promise<Competition | null> {
  const { data, error } = await supabase.rpc('admin_competition', { p_id: id });
  if (error) throw error;
  return (data as Competition | null) ?? null;
}

export function setCompetition(id: string, kind: CompetitionKind, tourId: string | null) {
  return attempt(supabase.rpc('admin_set_competition', { p_id: id, p_kind: kind, p_tour_id: tourId }));
}

export function savePlayUpMove(competitionId: string, fromTeamId: string, toTeamId: string, maxGames: number | null) {
  return attempt(
    supabase.rpc('admin_save_play_up_move', {
      p_competition_id: competitionId,
      p_from_team_id: fromTeamId,
      p_to_team_id: toTeamId,
      p_max_games: maxGames,
    }),
  );
}

export function deletePlayUpMove(id: string) {
  return attempt(supabase.rpc('admin_delete_play_up_move', { p_id: id }));
}

export function copyPlayUpMoves(fromId: string, toId: string) {
  return attempt(
    supabase.rpc('admin_copy_play_up_moves', { p_from_competition_id: fromId, p_to_competition_id: toId }),
  );
}

export function setAskFirst(on: boolean) {
  return attempt(supabase.rpc('admin_set_play_up_ask_first', { p_on: on }));
}

export async function fetchGamePlayUps(fixtureId: string): Promise<GamePlayUps | null> {
  const { data, error } = await supabase.rpc('game_play_ups', { p_fixture_id: fixtureId });
  if (error) throw error;
  return (data as GamePlayUps | null) ?? null;
}

export async function fetchPlayUpChoices(fixtureId: string): Promise<PlayUpChoice[]> {
  const { data, error } = await supabase.rpc('play_up_choices', { p_fixture_id: fixtureId });
  if (error) throw error;
  return (data as PlayUpChoice[] | null) ?? [];
}

export function bringInForGame(fixtureId: string, profileId: string) {
  return attempt(supabase.rpc('bring_in_for_game', { p_fixture_id: fixtureId, p_profile_id: profileId }));
}

export function answerPlayUp(id: string, release: boolean) {
  return attempt(supabase.rpc('answer_play_up', { p_play_up_id: id, p_release: release }));
}

export function cancelPlayUp(id: string) {
  return attempt(supabase.rpc('cancel_play_up', { p_play_up_id: id }));
}

export function setPlayUpPlayed(id: string, played: boolean | null) {
  return attempt(supabase.rpc('admin_set_play_up_played', { p_play_up_id: id, p_played: played }));
}

/**
 * Asks PlayHQ who played for our side in a game and marks the athletes
 * brought in. Returns how many were marked, or an error to show. An empty
 * lineup marks nobody: PlayHQ doesn't have it, so an admin marks them.
 */
export async function checkPlayhqLineup(fixtureId: string): Promise<{ marked: number } | { error: string }> {
  const { data, error } = await supabase.functions.invoke('playhq', { body: { playUpFixtureId: fixtureId } });
  if (error) return { error: 'Couldn’t reach PlayHQ' };
  const names = (data as { names?: unknown } | null)?.names;
  const list = Array.isArray(names) ? names.filter((n): n is string => typeof n === 'string') : [];
  if (list.length === 0) return { marked: 0 };
  const marked = await supabase.rpc('admin_play_ups_from_playhq', { p_fixture_id: fixtureId, p_names: list });
  if (marked.error) return { error: marked.error.message };
  return { marked: (marked.data as number | null) ?? 0 };
}

/** The member's playing-up to-dos, loaded each time the screen shows. */
export function usePlayUpsHome() {
  const on = usePlayingUpOn();
  const [home, setHome] = useState<PlayUpsHome | null>(null);
  const load = useCallback(async () => {
    if (!on) return;
    const { data } = await supabase.rpc('play_ups_home');
    setHome((data as PlayUpsHome | null) ?? null);
  }, [on]);
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );
  return { playUps: on ? home : null, reloadPlayUps: load };
}

/** Today's to-dos: asks to answer, athletes playing up, games to confirm. */
export function playUpTodos(home: PlayUpsHome | null | undefined): Todo[] {
  if (!home) return [];
  const game = (id: string) => ({ pathname: '/playing-up/[id]' as const, params: { id } });
  const todos: Todo[] = [];
  for (const ask of home.to_answer) {
    todos.push({
      key: `play-up-ask-${ask.id}`,
      title: `Release ${ask.name} to play up?`,
      detail: `${ask.team_name}, ${formatShortDay(new Date(ask.starts_at))}${ask.escalated ? '. Their head coach hasn’t answered' : ''}`,
      href: game(ask.fixture_id),
    });
  }
  for (const told of home.told) {
    todos.push({
      key: `play-up-told-${told.id}`,
      title: `${told.name} plays up for ${told.team_name}`,
      detail: formatShortDay(new Date(told.starts_at)),
      href: game(told.fixture_id),
    });
  }
  for (const comp of home.to_confirm) {
    todos.push({
      key: `play-up-confirm-${comp.competition_id}`,
      title: `Confirm ${comp.count} ${comp.count === 1 ? 'game' : 'games'} played up`,
      detail: comp.name,
      href: { pathname: '/admin/competition', params: { id: comp.competition_id } },
    });
  }
  return todos;
}

// ---------------------------------------------------------------------------
// The playing up report (PLAY-7): admins and committee members with a current
// check, in Reports.
// ---------------------------------------------------------------------------

export type PlayUpReportLine = {
  id: string;
  fixture_id: string;
  game_day: string;
  opponent: string | null;
  competition: string | null;
  team: string;
  from_team: string | null;
  athlete_id: string;
  athlete: string;
  /** An ask to the athlete's own head coach; otherwise brought in without one. */
  asked: boolean;
  asked_by: string;
  asked_at: string;
  escalates_at: string | null;
  answer: 'released' | 'declined' | null;
  answered_by: string | null;
  answered_at: string | null;
  answered_by_admin: boolean;
  went_to_admins: boolean;
  ended: 'taken_back' | 'taken_off' | null;
  ended_by: string | null;
  ended_at: string | null;
  played: boolean | null;
};

export async function fetchPlayUpReport(season: number): Promise<PlayUpReportLine[]> {
  const { data, error } = await supabase.rpc('play_up_report', { p_season: season });
  if (error) throw error;
  return (data as PlayUpReportLine[] | null) ?? [];
}

export async function fetchPlayUpReportSeasons(): Promise<number[]> {
  const { data, error } = await supabase.rpc('play_up_report_seasons');
  if (error) throw error;
  return (data as number[] | null) ?? [];
}
