/**
 * Tours (docs/specs/tours.md): the roster helpers and the tour to-dos. The
 * database decides who sees and does what (supabase/tests/tours.sql); these
 * hold how the app lays out what it returns.
 */
import { temporaryLabel } from "@/lib/labels";
import {
  byDate,
  mineLine,
  countsByPerson,
  goingLabel,
  goingList,
  dayState,
  dayStateLabel,
  givenOutLine,
  myDays,
  openingDay,
  parseTourTime,
  tasksOn,
  toursCardLine,
  toursTodos,
  tourDates,
  tourDays,
  tourEventLink,
  tourEvents,
  tourIdOf,
  type Tour,
  type ToursHome,
  type TourRoster,
  type TourTaskDay,
} from "@/lib/tours";

jest.mock("@/lib/supabase", () => ({ supabase: { rpc: jest.fn() } }));
jest.mock("@/lib/auth", () => ({ useAuth: jest.fn() }));
jest.mock("@/lib/club", () => ({ useClub: jest.fn() }));

function day(extra: Partial<TourTaskDay> = {}): TourTaskDay {
  return {
    id: "d1",
    task_id: "t1",
    day: "2026-10-17",
    assignee_id: null,
    assignee_name: null,
    accepted: false,
    done: false,
    skipped: false,
    handed_back: false,
    ...extra,
  };
}

function roster(extra: Partial<TourRoster> = {}): TourRoster {
  return {
    tour: {
      id: "tour",
      name: "Diamonds weekend",
      starts_on: "2026-10-17",
      ends_on: "2026-10-19",
    },
    team: { id: "team", name: "Open A" },
    can_run: false,
    can_skip: false,
    is_admin: false,
    me: "kai",
    my_children: [],
    people: [],
    tasks: [
      {
        id: "bag",
        title: "Collect the team bag",
        repeats: "once",
        on_day: "2026-10-17",
        at_time: "09:30",
      },
      {
        id: "ice",
        title: "Pick up ice",
        repeats: "daily",
        on_day: null,
        at_time: null,
      },
    ],
    days: [
      day({
        id: "bag-1",
        task_id: "bag",
        day: "2026-10-17",
        assignee_id: "kai",
        assignee_name: "Kai Senior",
      }),
      day({
        id: "ice-1",
        task_id: "ice",
        day: "2026-10-17",
        assignee_id: "jordan",
        assignee_name: "Jordan Junior",
      }),
      day({
        id: "ice-2",
        task_id: "ice",
        day: "2026-10-18",
        assignee_id: "kai",
        assignee_name: "Kai Senior",
        accepted: true,
      }),
      day({
        id: "ice-3",
        task_id: "ice",
        day: "2026-10-19",
        skipped: true,
        assignee_id: "kai",
      }),
    ],
    ...extra,
  };
}

function home(extra: Partial<ToursHome> = {}): ToursHome {
  return {
    to_accept: [],
    today: [],
    handed_back: [],
    has_tours: true,
    ...extra,
  };
}

describe("where a day of a task is up to", () => {
  it.each([
    [
      day({ skipped: true, assignee_id: "kai", accepted: true }),
      "skipped",
      "Skipped",
    ],
    [day({ done: true, assignee_id: "kai" }), "done", "Done"],
    [day({ assignee_id: "kai", accepted: true }), "accepted", "Accepted"],
    [day({ assignee_id: "kai" }), "waiting", "Not accepted yet"],
    [day({ handed_back: true }), "handed_back", "Handed back"],
    [day(), "open", "Nobody yet"],
  ])("%#: %s", (row, state, label) => {
    expect(dayState(row)).toBe(state);
    expect(dayStateLabel(row)).toBe(label);
  });
});

describe("the tour’s days", () => {
  it("lists every day, first to last", () => {
    expect(tourDays("2026-10-30", "2026-11-02")).toEqual([
      "2026-10-30",
      "2026-10-31",
      "2026-11-01",
      "2026-11-02",
    ]);
    expect(tourDays("2026-10-17", "2026-10-17")).toEqual(["2026-10-17"]);
  });

  it("never lists more than 31 days", () => {
    expect(tourDays("2026-01-01", "2026-12-31")).toHaveLength(31);
  });

  it("says the dates briefly", () => {
    expect(tourDates("2026-10-17", "2026-10-19")).toBe("17 to 19 Oct");
    expect(tourDates("2026-10-30", "2026-11-02")).toBe("30 Oct to 2 Nov");
    expect(tourDates("2026-10-17", "2026-10-17")).toBe("17 Oct");
  });

  it("opens on today during the tour, else on its first day", () => {
    expect(openingDay(roster(), "2026-10-18")).toBe("2026-10-18");
    expect(openingDay(roster(), "2026-10-01")).toBe("2026-10-17");
    expect(openingDay(roster(), "2026-11-01")).toBe("2026-10-17");
  });
});

describe("the roster", () => {
  it("lists one day’s tasks in the tasks’ order", () => {
    expect(tasksOn(roster(), "2026-10-17").map((r) => r.day.id)).toEqual([
      "bag-1",
      "ice-1",
    ]);
    expect(tasksOn(roster(), "2026-10-18").map((r) => r.day.id)).toEqual([
      "ice-2",
    ]);
  });

  it("lists the member’s own days, soonest first, leaving out skipped ones", () => {
    expect(myDays(roster()).map((r) => r.day.id)).toEqual(["bag-1", "ice-2"]);
  });

  it("lists a parent’s child’s days as theirs", () => {
    expect(
      myDays(roster({ me: "logan", my_children: ["jordan"] })).map(
        (r) => r.day.id,
      ),
    ).toEqual(["ice-1"]);
  });

  it("says how much of a task is given out, skipped days left out", () => {
    expect(givenOutLine(roster(), "ice")).toBe("2 of 2 days given out");
    expect(givenOutLine(roster(), "bag")).toBe("Kai Senior");
    expect(
      givenOutLine(roster({ days: [day({ task_id: "bag" })] }), "bag"),
    ).toBe("Not given out");
  });

  it("counts each person’s days, skipped ones left out, so share-outs stay even", () => {
    const counts = countsByPerson(roster());
    expect(counts.get("kai")).toBe(2);
    expect(counts.get("jordan")).toBe(1);
  });
});

describe("times", () => {
  it.each([
    ["7:30", "07:30"],
    ["0730", "07:30"],
    ["19:05", "19:05"],
    ["7:05 pm", "19:05"],
    ["7.30am", "07:30"],
    ["", null],
    ["  ", null],
  ])("reads %p as %p", (text, time) => {
    expect(parseTourTime(text)).toBe(time);
  });

  it.each(["24:00", "7:60", "13pm", "soon"])("refuses %p", (text) => {
    expect(parseTourTime(text)).toBeUndefined();
  });
});

describe("tour to-dos", () => {
  it("has none with nothing waiting, or the feature off", () => {
    expect(toursTodos(null)).toEqual([]);
    expect(toursTodos(home())).toEqual([]);
  });

  it("asks the member to accept their tasks, opening the roster", () => {
    expect(
      toursTodos(
        home({
          to_accept: [
            {
              profile_id: "kai",
              full_name: "Kai Senior",
              relation: "self",
              tour_id: "tour",
              team_id: "team",
              count: 2,
            },
          ],
        }),
      ),
    ).toEqual([
      {
        key: "tour-accept-kai-tour",
        title: "Accept 2 tour tasks",
        detail: "Your team manager gave out tour tasks",
        href: {
          pathname: "/tours/roster",
          params: { tour: "tour", team: "team" },
        },
      },
    ]);
  });

  it("tells a parent their child has tasks to accept, by name", () => {
    const [todo] = toursTodos(
      home({
        to_accept: [
          {
            profile_id: "jordan",
            full_name: "Jordan Junior",
            relation: "guardian",
            tour_id: "tour",
            team_id: "team",
            count: 1,
          },
        ],
      }),
    );
    expect(todo.title).toBe("Jordan Junior has 1 tour task to accept");
  });

  it("gives one to-do for today’s tasks, never saying what they are", () => {
    const today = (id: string, title: string) => ({
      day_id: id,
      profile_id: "kai",
      full_name: "Kai Senior",
      relation: "self" as const,
      title,
      at_time: null,
      tour_id: "tour",
      team_id: "team",
    });
    const todos = toursTodos(
      home({ today: [today("a", "Pick up ice"), today("b", "Dinner prep")] }),
    );
    expect(todos).toHaveLength(1);
    expect(todos[0].title).toBe("You have 2 tour tasks today");
    expect(JSON.stringify(todos)).not.toMatch(/ice|Dinner/);
  });

  it("tells a parent about their child’s task today", () => {
    const [todo] = toursTodos(
      home({
        today: [
          {
            day_id: "a",
            profile_id: "jordan",
            full_name: "Jordan Junior",
            relation: "guardian",
            title: "Pick up ice",
            at_time: null,
            tour_id: "tour",
            team_id: "team",
          },
        ],
      }),
    );
    expect(todo.title).toBe("Jordan Junior has a tour task today");
  });

  it("asks the manager to give out handed-back tasks again", () => {
    const [todo] = toursTodos(
      home({ handed_back: [{ tour_id: "tour", team_id: "team", count: 1 }] }),
    );
    expect(todo).toEqual({
      key: "tour-handed-back-tour-team",
      title: "Give out 1 tour task again",
      detail: "Someone handed a task back",
      href: {
        pathname: "/tours/roster",
        params: { tour: "tour", team: "team" },
      },
    });
  });
});

describe("the Tours card", () => {
  it("leads with tasks to accept, then today’s, then handed back, else the roster", () => {
    const accept = {
      profile_id: "kai",
      full_name: null,
      relation: "self" as const,
      tour_id: "t",
      team_id: "g",
      count: 3,
    };
    expect(toursCardLine(home({ to_accept: [accept] }))).toBe(
      "3 tasks to accept",
    );
    expect(
      toursCardLine(
        home({
          today: [
            {
              day_id: "a",
              profile_id: "kai",
              full_name: null,
              relation: "self",
              title: "x",
              at_time: null,
              tour_id: "t",
              team_id: "g",
            },
          ],
        }),
      ),
    ).toBe("1 task today");
    expect(
      toursCardLine(
        home({ handed_back: [{ tour_id: "t", team_id: "g", count: 2 }] }),
      ),
    ).toBe("2 handed back");
    expect(toursCardLine(home())).toBe("Rosters and tasks");
    expect(toursCardLine(null)).toBe("");
  });
});

describe("tours on the calendar (TOUR-8)", () => {
  const nationals: Tour = {
    id: "tour1",
    name: "Nationals",
    season: 2026,
    starts_on: "2026-10-12",
    ends_on: "2026-10-21",
    teams: [{ id: "open", name: "Open Men", can_run: false }],
  };
  const colour = (id: string) => (id === "open" ? "#123456" : undefined);

  it("puts each tour on the calendar across all its days", () => {
    const [event] = tourEvents([nationals], colour, "#000000");
    expect(event.title).toBe("Nationals");
    expect(event.allDay).toBe(true);
    expect(event.start).toEqual(new Date(2026, 9, 12));
    // All-day events end at the start of the day after the last.
    expect(event.end).toEqual(new Date(2026, 9, 22));
    expect(event.description).toBe("Touring: Open Men.");
    expect(event.calendarName).toBe("Tours");
    expect(tourIdOf(event)).toBe("tour1");
    // No session shortcuts: the teams are kept apart from teamIds.
    expect(event.teamIds).toBeUndefined();
    expect(event.clubWide).toBe(false);
    expect(tourIdOf({})).toBeNull();
  });

  it("takes the team's colour only when one team is in view", () => {
    const both: Tour = {
      ...nationals,
      teams: [
        { id: "open", name: "Open Men", can_run: false },
        { id: "u20", name: "20 & Under", can_run: false },
      ],
    };
    const [one, two] = tourEvents([nationals, both], colour, "#000000");
    expect(one.color).toBe("#123456");
    expect(two.color).toBe("#000000");
    expect(two.description).toBe("Touring: Open Men, 20 & Under.");
    const [none] = tourEvents(
      [{ ...nationals, teams: [{ id: "x", name: "X", can_run: false }] }],
      colour,
      "#000000",
    );
    expect(none.color).toBe("#000000");
  });

  it("opens the roster for one team, the list for more", () => {
    const [one] = tourEvents([nationals], colour, "#000000");
    expect(tourEventLink(one)).toEqual({
      pathname: "/tours/roster",
      params: { tour: "tour1", team: "open" },
    });
    const [two] = tourEvents(
      [
        {
          ...nationals,
          teams: [
            ...nationals.teams!,
            { id: "u20", name: "20 & Under", can_run: false },
          ],
        },
      ],
      colour,
      "#000000",
    );
    expect(tourEventLink(two)).toEqual({ pathname: "/tours", params: {} });
    expect(tourEventLink({})).toBeNull();
  });
});

describe("temporary places (TOUR-9)", () => {
  it("labels a temporary place with its last day", () => {
    expect(temporaryLabel("2027-03-14")).toBe("Temporary until 14 Mar");
    expect(temporaryLabel("2026-12-01")).toBe("Temporary until 1 Dec");
  });

  it("lists the team's own people by role, then those brought in", () => {
    const people = [
      { id: "r", name: "Riley", role: "athlete", brought_in: true },
      { id: "s", name: "Sam", role: "athlete" },
      { id: "m", name: "Max", role: "manager" },
    ];
    expect(goingList({ people }).map((p) => p.id)).toEqual(["m", "s", "r"]);
    expect(people.map(goingLabel)).toEqual([
      "Brought in",
      "Athlete",
      "Manager",
    ]);
  });
  it("labels a training partner elevated for the tour (TOUR-13)", () => {
    expect(
      goingLabel({ id: "t", name: "Toni", role: "athlete", elevated: true }),
    ).toBe("Training partner");
    expect(goingLabel({ id: "s", name: "Sam", role: "athlete" })).toBe(
      "Athlete",
    );
  });
});

describe("the member's own jobs", () => {
  const job = (extra: Parameters<typeof day>[0]) => ({ day: day(extra) });

  it("groups them under each date, in order", () => {
    const rows = [
      job({ id: "a", day: "2026-12-12" }),
      job({ id: "b", day: "2026-12-12" }),
      job({ id: "c", day: "2026-12-13" }),
    ];
    expect(
      byDate(rows).map((g) => [g.date, g.rows.map((r) => r.day.id)]),
    ).toEqual([
      ["2026-12-12", ["a", "b"]],
      ["2026-12-13", ["c"]],
    ]);
  });

  const mine = { assignee_id: "kai" };
  it.each([
    [[job(mine), job({ ...mine, accepted: true })], "1 accepted, 1 to accept"],
    [[job(mine)], "1 to accept"],
    [[job({ ...mine, accepted: true, done: true })], "All done"],
    // A parent's list: their child's jobs, which they never accept.
    [[job({ assignee_id: "jordan" })], "1 job to do"],
  ])("says where they are up to (%#)", (rows, line) => {
    expect(mineLine({ me: "kai" }, rows)).toBe(line);
  });
});
