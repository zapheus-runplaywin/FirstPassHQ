/**
 * Tours: rosters and tasks for touring teams (docs/specs/tours.md). An admin
 * sets up a tour and its touring teams; each team's managers add tasks and
 * give each day of them to someone in the team; the person accepts it, marks
 * it done, or hands it back. The database decides who may do what; these
 * helpers only shape what it returns.
 */
import { parseTime } from "@/lib/clock";
import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";

import { useAuth } from "@/lib/auth";
import { useClub } from "@/lib/club";
import { addDays } from "@/lib/format";
import { parseDateString, toDateString } from "@/lib/injuries";
import { supabase } from "@/lib/supabase";
import type { CalendarEvent } from "@/lib/calendar";
import type { Todo } from "@/lib/todos";

export type TourTeam = {
  id: string;
  name: string;
  can_run: boolean;
  kind?: "team" | "squad";
};

export type Tour = {
  id: string;
  name: string;
  season: number;
  starts_on: string;
  ends_on: string;
  teams: TourTeam[] | null;
  /** Whether a team's head coach can bring athletes in (TOUR-10). */
  bring_in?: boolean;
  bring_in_outside?: boolean;
  place_days_before?: number;
  place_days_after?: number;
};

export type TourTask = {
  id: string;
  title: string;
  repeats: "once" | "daily";
  on_day: string | null;
  at_time: string | null;
};

export type TourTaskDay = {
  id: string;
  task_id: string;
  day: string;
  assignee_id: string | null;
  assignee_name: string | null;
  accepted: boolean;
  done: boolean;
  skipped: boolean;
  handed_back: boolean;
};

export type TourPerson = {
  id: string;
  name: string;
  role: string;
  /** Brought in for the tour from outside the team (TOUR-10). */
  brought_in?: boolean;
  /** One of the team's training partners, elevated for this tour (TOUR-13). */
  elevated?: boolean;
};

export type TourRoster = {
  tour: {
    id: string;
    name: string;
    starts_on: string;
    ends_on: string;
    bring_in?: boolean;
    bring_in_outside?: boolean;
  };
  team: { id: string; name: string; kind?: "team" | "squad" };
  can_run: boolean;
  can_skip: boolean;
  /** An admin or the team's head coach, on a tour that allows it (TOUR-10). */
  can_bring_in?: boolean;
  /** An admin, the team's head coach or its managers (TOUR-11). */
  can_mark_touring?: boolean;
  /** The team's athletes marked Not touring, for whoever marks it. */
  not_touring?: { id: string; name: string }[];
  /** An admin or the team's head coach, who elevate training partners (TOUR-13). */
  can_elevate?: boolean;
  /** The team's training partners left off the tour, for whoever elevates them. */
  training_partners?: { id: string; name: string }[];
  is_admin: boolean;
  me: string;
  my_children: string[];
  people: TourPerson[];
  tasks: TourTask[];
  days: TourTaskDay[];
};

export type ToursHome = {
  to_accept: {
    profile_id: string;
    full_name: string | null;
    relation: "self" | "guardian";
    tour_id: string;
    team_id: string;
    count: number;
  }[];
  today: {
    day_id: string;
    profile_id: string;
    full_name: string | null;
    relation: "self" | "guardian";
    title: string;
    at_time: string | null;
    tour_id: string;
    team_id: string;
  }[];
  handed_back: { tour_id: string; team_id: string; count: number }[];
  has_tours: boolean;
};

/** Where one day of a task is up to. */
export type DayState =
  | "skipped"
  | "done"
  | "accepted"
  | "waiting"
  | "handed_back"
  | "open";

export function dayState(day: TourTaskDay): DayState {
  if (day.skipped) return "skipped";
  if (day.done) return "done";
  if (day.assignee_id && day.accepted) return "accepted";
  if (day.assignee_id) return "waiting";
  if (day.handed_back) return "handed_back";
  return "open";
}

/** What a day's state says beside it on the roster. */
export function dayStateLabel(day: TourTaskDay): string {
  switch (dayState(day)) {
    case "skipped":
      return "Skipped";
    case "done":
      return "Done";
    case "accepted":
      return "Accepted";
    case "waiting":
      return "Not accepted yet";
    case "handed_back":
      return "Handed back";
    default:
      return "Nobody yet";
  }
}

/** Every day of a tour, first to last, as "2026-12-12" dates. */
export function tourDays(startsOn: string, endsOn: string): string[] {
  const days: string[] = [];
  let date = parseDateString(startsOn);
  const last = parseDateString(endsOn);
  while (date <= last && days.length < 31) {
    days.push(toDateString(date));
    date = addDays(date, 1);
  }
  return days;
}

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

/** "Sat 12 Dec" for a "2026-12-12" date, the same on every phone. */
export function shortDay(day: string): string {
  const date = parseDateString(day);
  return `${WEEKDAYS[date.getDay()]} ${date.getDate()} ${MONTHS[date.getMonth()]}`;
}

/** "12 to 14 Dec", "30 Dec to 2 Jan" or "12 Dec" for a tour's days. */
export function tourDates(startsOn: string, endsOn: string): string {
  const fmt = (d: string, month: boolean) => {
    const date = parseDateString(d);
    return month
      ? `${date.getDate()} ${MONTHS[date.getMonth()]}`
      : `${date.getDate()}`;
  };
  if (startsOn === endsOn) return fmt(startsOn, true);
  const sameMonth = startsOn.slice(0, 7) === endsOn.slice(0, 7);
  return `${fmt(startsOn, !sameMonth)} to ${fmt(endsOn, true)}`;
}

/** The day a roster opens on: today during the tour, else its first day. */
export function openingDay(
  roster: Pick<TourRoster, "tour">,
  today: string,
): string {
  const { starts_on, ends_on } = roster.tour;
  if (today < starts_on || today > ends_on) return starts_on;
  return today;
}

/** One day's tasks in the roster's order, each with its row for that day. */
export function tasksOn(
  roster: TourRoster,
  day: string,
): { task: TourTask; day: TourTaskDay }[] {
  const rows: { task: TourTask; day: TourTaskDay }[] = [];
  for (const task of roster.tasks) {
    const row = roster.days.find((d) => d.task_id === task.id && d.day === day);
    if (row) rows.push({ task, day: row });
  }
  return rows;
}

/** The days the member, or their child, has, soonest first, skipped ones left out. */
export function myDays(
  roster: TourRoster,
): { task: TourTask; day: TourTaskDay }[] {
  const ids = new Set([roster.me, ...roster.my_children]);
  const rows: { task: TourTask; day: TourTaskDay }[] = [];
  for (const day of roster.days) {
    if (!day.assignee_id || !ids.has(day.assignee_id) || day.skipped) continue;
    const task = roster.tasks.find((t) => t.id === day.task_id);
    if (task) rows.push({ task, day });
  }
  return rows.sort(
    (a, b) =>
      a.day.day.localeCompare(b.day.day) ||
      (a.task.at_time ?? "99").localeCompare(b.task.at_time ?? "99"),
  );
}

/** The member's days grouped under each date, in order. */
export function byDate<T extends { day: TourTaskDay }>(
  rows: T[],
): { date: string; rows: T[] }[] {
  const groups: { date: string; rows: T[] }[] = [];
  for (const row of rows) {
    const last = groups.at(-1);
    if (last?.date === row.day.day) last.rows.push(row);
    else groups.push({ date: row.day.day, rows: [row] });
  }
  return groups;
}

/**
 * Where the member's own jobs are up to, such as "1 accepted, 9 to accept". A
 * parent, who accepts nothing for their child, reads how many jobs there are.
 */
export function mineLine(
  roster: Pick<TourRoster, "me">,
  mine: { day: TourTaskDay }[],
): string {
  const left = mine.filter((m) => !m.day.done);
  const own = left.filter((m) => m.day.assignee_id === roster.me);
  if (left.length === 0) return "All done";
  if (own.length === 0)
    return left.length === 1 ? "1 job to do" : `${left.length} jobs to do`;
  const accepted = own.filter((m) => m.day.accepted).length;
  const waiting = own.length - accepted;
  return [
    accepted ? `${accepted} accepted` : null,
    waiting ? `${waiting} to accept` : null,
  ]
    .filter(Boolean)
    .join(", ");
}

/** How a day's task is shared: "2 of 3 days given out" for the task list. */
export function givenOutLine(roster: TourRoster, taskId: string): string {
  const days = roster.days.filter((d) => d.task_id === taskId && !d.skipped);
  const given = days.filter((d) => d.assignee_id).length;
  if (days.length === 1)
    return given ? `${days[0].assignee_name ?? "Given out"}` : "Not given out";
  return `${given} of ${days.length} days given out`;
}

/** Who has the most days of a team's tour tasks, so share-outs can stay even. */
export function countsByPerson(roster: TourRoster): Map<string, number> {
  const counts = new Map<string, number>();
  for (const d of roster.days) {
    if (!d.assignee_id || d.skipped) continue;
    counts.set(d.assignee_id, (counts.get(d.assignee_id) ?? 0) + 1);
  }
  return counts;
}

/**
 * Tour to-dos. The titles match the notifications the database sends
 * (member_todos), which never say what the task is.
 */
export function toursTodos(home: ToursHome | null | undefined): Todo[] {
  if (!home) return [];
  const todos: Todo[] = [];
  const roster = (tour: string, team: string) => ({
    pathname: "/tours/roster" as const,
    params: { tour, team },
  });
  for (const item of home.to_accept) {
    const tasks = item.count === 1 ? "tour task" : "tour tasks";
    todos.push({
      key: `tour-accept-${item.profile_id}-${item.tour_id}`,
      title:
        item.relation === "self"
          ? `Accept ${item.count} ${tasks}`
          : `${item.full_name ?? "Your child"} has ${item.count} ${tasks} to accept`,
      detail: "Your team manager gave out tour tasks",
      href: roster(item.tour_id, item.team_id),
    });
  }
  const todayBy = new Map<string, ToursHome["today"]>();
  for (const item of home.today) {
    todayBy.set(item.profile_id, [
      ...(todayBy.get(item.profile_id) ?? []),
      item,
    ]);
  }
  for (const [profileId, items] of todayBy) {
    const first = items[0];
    const n = items.length;
    todos.push({
      key: `tour-today-${profileId}`,
      title:
        first.relation === "self"
          ? n === 1
            ? "You have a tour task today"
            : `You have ${n} tour tasks today`
          : `${first.full_name ?? "Your child"} ${n === 1 ? "has a tour task today" : `has ${n} tour tasks today`}`,
      detail: "Mark it done when it’s done",
      href: roster(first.tour_id, first.team_id),
    });
  }
  for (const item of home.handed_back) {
    todos.push({
      key: `tour-handed-back-${item.tour_id}-${item.team_id}`,
      title: `Give out ${item.count} ${item.count === 1 ? "tour task" : "tour tasks"} again`,
      detail: "Someone handed a task back",
      href: roster(item.tour_id, item.team_id),
    });
  }
  return todos;
}

/** What the Tours card says: tasks waiting first, else today's, else the roster. */
export function toursCardLine(home: ToursHome | null | undefined): string {
  if (!home) return "";
  const toAccept = home.to_accept
    .filter((t) => t.relation === "self")
    .reduce((n, t) => n + t.count, 0);
  if (toAccept > 0)
    return `${toAccept} ${toAccept === 1 ? "task" : "tasks"} to accept`;
  const today = home.today.filter((t) => t.relation === "self").length;
  if (today > 0) return `${today} ${today === 1 ? "task" : "tasks"} today`;
  const back = home.handed_back.reduce((n, t) => n + t.count, 0);
  if (back > 0) return `${back} handed back`;
  return "Rosters and tasks";
}

/** Whether the club has Tours on and the member is approved. */
export function useToursOn() {
  const { profile } = useAuth();
  const { features } = useClub();
  return features.tours && profile?.status === "approved";
}

/** The member's tour to-dos and whether they have a tour, loaded each time the screen shows. */
export function useToursHome() {
  const on = useToursOn();
  const [home, setHome] = useState<ToursHome | null | undefined>(undefined);
  const load = useCallback(async () => {
    if (!on) return;
    const { data } = await supabase.rpc("tours_home");
    setHome((data as ToursHome | null) ?? null);
  }, [on]);
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );
  return { tours: on ? home : null, reloadTours: load };
}

export async function fetchTours(): Promise<Tour[]> {
  const { data, error } = await supabase.rpc("tour_list");
  if (error) throw error;
  return (data as Tour[] | null) ?? [];
}

export async function fetchRoster(
  tourId: string,
  teamId: string,
): Promise<TourRoster | null> {
  const { data, error } = await supabase.rpc("tour_roster", {
    p_tour_id: tourId,
    p_team_id: teamId,
  });
  if (error) throw error;
  return (data as TourRoster | null) ?? null;
}

/** Runs a save and gives back its error message, or null when it worked. */
async function attempt(
  call: PromiseLike<{ error: { message: string } | null }>,
) {
  const { error } = await call;
  return error ? error.message : null;
}

export function saveTour(tour: {
  id: string | null;
  name: string;
  startsOn: string;
  endsOn: string;
  teamIds: string[];
  bringIn: boolean;
  bringInOutside: boolean;
  daysBefore: number | null;
  daysAfter: number | null;
}) {
  return attempt(
    supabase.rpc("admin_save_tour", {
      p_id: tour.id,
      p_name: tour.name,
      p_starts_on: tour.startsOn,
      p_ends_on: tour.endsOn,
      p_team_ids: tour.teamIds,
      p_bring_in: tour.bringIn,
      p_days_before: tour.daysBefore,
      p_days_after: tour.daysAfter,
      p_bring_in_outside: tour.bringInOutside,
    }),
  );
}

export function deleteTour(id: string) {
  return attempt(supabase.rpc("admin_delete_tour", { p_id: id }));
}

export function saveTourTask(task: {
  tourId: string;
  teamId: string;
  id: string | null;
  title: string;
  repeats: "once" | "daily";
  onDay: string | null;
  atTime: string | null;
}) {
  return attempt(
    supabase.rpc("save_tour_task", {
      p_tour_id: task.tourId,
      p_team_id: task.teamId,
      p_id: task.id,
      p_title: task.title,
      p_repeats: task.repeats,
      p_on_day: task.repeats === "once" ? task.onDay : null,
      p_at_time: task.atTime,
    }),
  );
}

export function addMeals(tourId: string, teamId: string) {
  return attempt(
    supabase.rpc("add_tour_meals", { p_tour_id: tourId, p_team_id: teamId }),
  );
}

export function deleteTourTask(id: string) {
  return attempt(supabase.rpc("delete_tour_task", { p_id: id }));
}

export function assignDay(dayId: string, assigneeId: string | null) {
  return attempt(
    supabase.rpc("assign_tour_task_day", {
      p_day_id: dayId,
      p_assignee_id: assigneeId,
    }),
  );
}

export function shareOut(taskId: string, people: string[]) {
  return attempt(
    supabase.rpc("share_out_tour_task", {
      p_task_id: taskId,
      p_people: people,
    }),
  );
}

export function skipDay(dayId: string, skip: boolean) {
  return attempt(
    supabase.rpc("skip_tour_task_day", { p_day_id: dayId, p_skip: skip }),
  );
}

export type DayAction = "accept" | "hand_back" | "done" | "undone";

export function dayAction(dayId: string, action: DayAction) {
  return attempt(
    supabase.rpc("tour_task_day_action", { p_day_id: dayId, p_action: action }),
  );
}

/** A time typed as "7:30 pm", "7:30", "0730" or "07:30" as "19:30" or "07:30", or null when it isn't one. */
export function parseTourTime(text: string): string | null | undefined {
  const t = text.trim();
  if (!t) return null;
  const m = /^(\d{1,2}):?(\d{2})$/.exec(t);
  // As the rest of the app reads times: "7:30 pm", "6pm".
  if (!m) return parseTime(t) ?? undefined;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h > 23 || min > 59) return undefined;
  return `${String(h).padStart(2, "0")}:${m[2]}`;
}

/** The calendar every tour is shown in (TOUR-8). */
export const TOUR_CALENDAR = "tours";
const TOUR_EVENT_PREFIX = "tour:";

/** The tour behind a calendar event, or null for any other event. */
export function tourIdOf(event: Pick<CalendarEvent, "tour">) {
  return event.tour?.id ?? null;
}

/**
 * Each tour the member can see, put on their calendar as one all-day event
 * from its first day to its last (TOUR-8). The database hands over only the
 * tours, and the touring teams, the member may see, so nobody else's shows.
 * A tour with one team the member can see takes that team's colour. Its
 * teams go in `tour`, not `teamIds`, so it offers no session shortcuts.
 */
export function tourEvents(
  tours: Tour[],
  teamColour: (teamId: string) => string | undefined,
  clubColour: string,
): CalendarEvent[] {
  return tours.map((tour) => {
    const teams = tour.teams ?? [];
    const names = teams.map((t) => t.name);
    return {
      id: `${TOUR_EVENT_PREFIX}${tour.id}`,
      title: tour.name,
      start: parseDateString(tour.starts_on),
      end: addDays(parseDateString(tour.ends_on), 1),
      allDay: true,
      location: null,
      description: names.length > 0 ? `Touring: ${names.join(", ")}.` : null,
      calendarId: TOUR_CALENDAR,
      calendarName: "Tours",
      clubWide: false,
      color:
        (teams.length === 1 ? teamColour(teams[0].id) : undefined) ??
        clubColour,
      tour: { id: tour.id, teamIds: teams.map((t) => t.id) },
    };
  });
}

/**
 * Where a tour on the calendar opens: its roster when the member sees one
 * touring team, otherwise the list of tours.
 */
export function tourEventLink(event: Pick<CalendarEvent, "tour">) {
  if (!event.tour) return null;
  const teams = event.tour.teamIds;
  return teams.length === 1
    ? {
        pathname: "/tours/roster" as const,
        params: { tour: event.tour.id, team: teams[0] },
      }
    : { pathname: "/tours" as const, params: {} };
}

/** Someone a team's head coach can bring in for a tour (TOUR-10). */
/** A game of a PlayHQ competition linked to the tour (PLAY-1). */
export type TourGame = {
  id: string;
  opponent: string | null;
  round_name: string | null;
  starts_at: string;
  time_tbc: boolean;
  venue: string | null;
  court: string | null;
};

/** The touring team's games from competitions linked to the tour; none if it can't be read. */
export async function fetchTourGames(
  tourId: string,
  teamId: string,
): Promise<TourGame[]> {
  const { data, error } = await supabase.rpc("tour_games", {
    p_tour_id: tourId,
    p_team_id: teamId,
  });
  if (error) return [];
  return (data as TourGame[] | null) ?? [];
}

export type BringInChoice = {
  id: string;
  name: string;
  group: string;
  in_squad: boolean;
  is_minor: boolean;
};

export async function fetchBringInChoices(
  tourId: string,
  teamId: string,
): Promise<BringInChoice[]> {
  const { data, error } = await supabase.rpc("tour_bring_in_choices", {
    p_tour_id: tourId,
    p_team_id: teamId,
  });
  if (error) throw error;
  return (data as BringInChoice[] | null) ?? [];
}

export function bringIn(tourId: string, teamId: string, profileId: string) {
  return attempt(
    supabase.rpc("bring_in_for_tour", {
      p_tour_id: tourId,
      p_team_id: teamId,
      p_profile_id: profileId,
    }),
  );
}

export function takeOffTour(tourId: string, teamId: string, profileId: string) {
  return attempt(
    supabase.rpc("take_off_tour", {
      p_tour_id: tourId,
      p_team_id: teamId,
      p_profile_id: profileId,
    }),
  );
}

export function setNotTouring(
  tourId: string,
  teamId: string,
  profileId: string,
  notTouring: boolean,
) {
  return attempt(
    supabase.rpc("set_not_touring", {
      p_tour_id: tourId,
      p_team_id: teamId,
      p_profile_id: profileId,
      p_not_touring: notTouring,
    }),
  );
}

/**
 * Takes one of the team's training partners on the tour, or leaves them at
 * home again (TOUR-13). Leaving them at home hands back their tasks not done.
 */
export function setTourElevated(
  tourId: string,
  teamId: string,
  profileId: string,
  elevated: boolean,
) {
  return attempt(
    supabase.rpc("set_tour_elevated", {
      p_tour_id: tourId,
      p_team_id: teamId,
      p_profile_id: profileId,
      p_elevated: elevated,
    }),
  );
}

/**
 * Who is going on the tour, for the Going tab: the team's own people first,
 * by role (managers, coaches, physios, then athletes), then those brought in.
 */
export function goingList(roster: Pick<TourRoster, "people">) {
  const order: Record<string, number> = {
    manager: 0,
    coach: 1,
    physio: 2,
    athlete: 3,
  };
  return [...roster.people].sort(
    (a, b) =>
      Number(!!a.brought_in) - Number(!!b.brought_in) ||
      (order[a.role] ?? 4) - (order[b.role] ?? 4) ||
      a.name.localeCompare(b.name),
  );
}

/**
 * "Athlete", "Coach", "Brought in", "Training partner" and so on, for a
 * person on the Going tab.
 */
export function goingLabel(person: TourPerson) {
  if (person.brought_in) return "Brought in";
  if (person.elevated) return "Training partner";
  return person.role.charAt(0).toUpperCase() + person.role.slice(1);
}
