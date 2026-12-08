/**
 * The FirstPass HQ connector for AI assistants, admin pilot
 * (docs/specs/ai-connector.md). An admin turns it on under Club setup, copies
 * the connector's address into Claude or another assistant, and every admin
 * sees each use. The database decides everything (`agent_*` functions and the
 * fence for an assistant's sign-in); this only names things for the screen.
 */
import { formatDate } from '@/lib/age';
import { clubDay } from '@/lib/club-time';

/** A time as the club's day, DD/MM/YYYY. */
export const dayOf = (iso: string) => formatDate(clubDay(iso));

/** What admin_ai_connector gives the screen. */
export type ConnectorState = {
  on: boolean;
  changed_by_name: string | null;
  changed_at: string | null;
  /** Whether the database's fence for an assistant's sign-in is in place. */
  ready: boolean;
  uses: ConnectorUse[];
};

export type ConnectorUse = { at: string; member_name: string; tool: string; rows: number };

/** The address an admin pastes into their assistant: the club project's hq-mcp function. */
export function connectorAddress(supabaseUrl: string) {
  return `${supabaseUrl.replace(/\/+$/, '')}/functions/v1/hq-mcp`;
}

/** The connector's tools, and the switch, as members read them in the use list. */
const TOOL_WORDS: Record<string, string> = {
  club_overview: 'looked at the club overview',
  join_requests: 'looked at join requests',
  members: 'looked at members',
  screening_checks: 'looked at checks to sort out',
  squads_and_teams: 'looked at squads and teams',
  upcoming_events: 'looked at upcoming events',
  approve_join_request: 'approved a join request',
  'turned on': 'turned the connector on',
  'turned off': 'turned the connector off',
};

/** One line of the use list, such as "Alex Admin's assistant looked at members (12)". */
export function describeUse(use: ConnectorUse) {
  const words = TOOL_WORDS[use.tool] ?? `used ${use.tool}`;
  if (use.tool === 'turned on' || use.tool === 'turned off') return `${use.member_name} ${words}`;
  const count =
    use.tool === 'approve_join_request' || use.tool === 'club_overview' ? '' : ` (${use.rows})`;
  return `${use.member_name}’s assistant ${words}${count}`;
}

/** The line under the switch: who turned it on or off, and when. */
export function switchLine(state: Pick<ConnectorState, 'on' | 'changed_by_name' | 'changed_at'>) {
  if (!state.changed_at) return 'Off. No admin has turned it on yet.';
  const by = state.changed_by_name ?? 'An admin';
  return `${state.on ? 'On' : 'Off'}. ${by} turned it ${state.on ? 'on' : 'off'} on ${dayOf(state.changed_at)}.`;
}

/** What the connector lets an admin's assistant do, for the screen and the guide. */
export const CONNECTOR_CAN = [
  'Read the club overview, join requests, adult members, checks to sort out, squads and teams, and upcoming events.',
  'Approve an adult’s join request as they asked, once it matches the club’s PlayHQ export. Requests for admin, committee or parent stay in FirstPass HQ.',
];

export const CONNECTOR_NEVER =
  'It never sees a child’s name or details (under 18s are only counted), injuries, medical details, concerns, messages, check-ins, selections or files, and it can’t change anything else.';
