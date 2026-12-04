import { useAuth } from '@/lib/auth';
import { useFeature } from '@/lib/club';
import { eventGroups, type HqCalendarChoice } from '@/lib/team-events';
import { useHqCalendarChoices } from '@/lib/use-events';
import { teamLabel, useTeamList } from '@/lib/use-teams';
import type { Team } from '@/lib/types';

/** Where an event can go: a squad or team, or a calendar kept in the app. */
export type EventTarget = {
  key: string;
  teamId: string | null;
  calendarId: string | null;
  label: string;
  /** True when it is sent to an admin as a suggestion. */
  suggest: boolean;
};

export const teamTargetKey = (id: string) => `team:${id}`;
export const calendarTargetKey = (id: string) => `calendar:${id}`;

/**
 * The squads, teams and calendars kept in the app the signed-in member may
 * add an event to: the squads and teams they coach or manage (every one, for
 * admins) while squad and team events are on, and the calendars kept in the
 * app (admins add; coaches, managers and committee members suggest).
 */
export function useEventTargets(): {
  targets: EventTarget[];
  teams: Team[];
  loaded: boolean;
} {
  const { teams, loaded } = useTeamList();
  const { memberships, isAdmin } = useAuth();
  const teamEventsOn = useFeature('teamEvents');
  const { choices, loaded: choicesLoaded } = useHqCalendarChoices();
  const targets: EventTarget[] = [
    ...(teamEventsOn ? eventGroups(teams, memberships, isAdmin) : []).map((g) => ({
      key: teamTargetKey(g.id),
      teamId: g.id,
      calendarId: null,
      label: teamLabel(g, teams),
      suggest: false,
    })),
    ...choices.map((c: HqCalendarChoice) => ({
      key: calendarTargetKey(c.id),
      teamId: null,
      calendarId: c.id,
      label: c.name,
      suggest: c.suggest,
    })),
  ];
  return { targets, teams, loaded: loaded && choicesLoaded };
}
