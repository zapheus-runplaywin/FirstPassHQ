/**
 * Tours (docs/specs/tours.md): the list (src/app/tours/index.tsx), a team's
 * roster (roster.tsx), a manager's task (task.tsx) and one day of it
 * (day.tsx), and an admin's tour (edit.tsx).
 *
 * The database decides who sees and does what (`tour_roster` and the
 * functions behind it, supabase/tests/tours.sql). These hold the screens to
 * what it returns: the person with a task accepts it, marks it done or hands
 * it back; only a manager who runs the roster gets the Tasks tab, Add meals
 * and the day screen; everyone else reads.
 */
import { fireEvent, screen } from "expo-router/testing-library";
import { Text } from "react-native";

import TourDayScreen from "@/app/tours/day";
import TourEditScreen from "@/app/tours/edit";
import ToursScreen from "@/app/tours/index";
import TourRosterScreen from "@/app/tours/roster";
import TourTaskScreen from "@/app/tours/task";
import type { Tour, TourRoster, TourTaskDay } from "@/lib/tours";

import {
  clearCalls,
  fieldLabelled,
  onlyRpcCall,
  rpcCalls,
  rpcNames,
} from "./helpers/calls";
import {
  openScreen,
  resetClub,
  setClubFeatures,
  settle,
  type PersonaName,
} from "./helpers/harness";

jest.mock("@/lib/club", () =>
  jest.requireActual("./helpers/harness").clubModuleMock(),
);
jest.mock("@/lib/club-choice", () =>
  jest.requireActual("./helpers/harness").clubChoiceModuleMock(),
);
jest.mock("@/constants/club", () =>
  jest.requireActual("./helpers/harness").constantsClubMock(),
);
jest.mock("@/lib/push", () => ({
  usePushNotifications: jest.fn(),
  useTodoNotifications: jest.fn(() => ({
    on: true,
    permission: "granted",
    save: jest.fn(),
  })),
  useMessageNotifications: jest.fn(() => ({
    settings: { messages: true, chat: true },
    save: jest.fn(),
  })),
  openNotificationSettings: jest.fn(),
  unregisterForPush: jest.fn(async () => {}),
}));
jest.mock("@react-native-async-storage/async-storage", () =>
  jest.requireActual(
    "@react-native-async-storage/async-storage/jest/async-storage-mock",
  ),
);
jest.mock("@/global.css", () => ({}));

jest.setTimeout(20000);

beforeEach(() => {
  resetClub();
  setClubFeatures({ tours: true });
  clearCalls();
});

const placeholder = (route: string) =>
  function Shown() {
    return <Text>{`screen:${route}`}</Text>;
  };

const press = async (text: string | RegExp, index = 0) => {
  await fireEvent.press(screen.getAllByText(text)[index]);
  await settle(6);
};

/** A tap on something named for a screen reader: a job's row, or its tick. */
const pressLabelled = async (label: string | RegExp) => {
  await fireEvent.press(screen.getByLabelText(label));
  await settle(6);
};

const WRITES = [
  "admin_save_tour",
  "admin_delete_tour",
  "save_tour_task",
  "add_tour_meals",
  "delete_tour_task",
  "assign_tour_task_day",
  "share_out_tour_task",
  "skip_tour_task_day",
  "tour_task_day_action",
];
const writes = () => rpcNames().filter((n) => WRITES.includes(n));

function day(extra: Partial<TourTaskDay> = {}): TourTaskDay {
  return {
    id: "ice-1",
    task_id: "ice",
    day: "2026-10-18",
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
    me: "athlete",
    my_children: [],
    people: [
      { id: "athlete", name: "Sam Athlete", role: "athlete" },
      { id: "manager", name: "Max Manager", role: "manager" },
    ],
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
        assignee_id: "manager",
        assignee_name: "Max Manager",
      }),
      day({ id: "ice-0", day: "2026-10-17" }),
      day({
        id: "ice-1",
        assignee_id: "athlete",
        assignee_name: "Sam Athlete",
      }),
      day({ id: "ice-2", day: "2026-10-19", skipped: true }),
    ],
    ...extra,
  };
}

const SCREENS = {
  "tours/index": ToursScreen,
  "tours/roster": TourRosterScreen,
  "tours/task": TourTaskScreen,
  "tours/day": TourDayScreen,
  "tours/edit": TourEditScreen,
};

async function openRoster(
  who: PersonaName,
  data: TourRoster | null,
  rpcErrors: Record<string, string> = {},
) {
  await openScreen(
    who,
    SCREENS,
    "/tours/roster?tour=tour&team=team",
    {},
    {
      rpcs: {
        tour_roster: data,
        tour_task_day_action: null,
        add_tour_meals: 6,
        tours_home: null,
      },
      rpcErrors,
    },
  );
}

describe("the roster for the person with a task", () => {
  it("leads with their own tasks, and they accept one", async () => {
    await openRoster("athlete", roster());
    expect(onlyRpcCall("tour_roster")).toEqual({
      p_tour_id: "tour",
      p_team_id: "team",
    });
    expect(screen.getByText("Mine (1)")).toBeTruthy();
    expect(screen.getByText("1 to accept")).toBeTruthy();
    expect(screen.getByText(/Sun 18 Oct$/)).toBeTruthy();
    expect(screen.getByText("Pick up ice")).toBeTruthy();
    expect(screen.getByText("Any time · Not accepted yet")).toBeTruthy();
    // The tick on the row, with nothing to open first.
    await pressLabelled("Accept Pick up ice, Sun 18 Oct");
    expect(onlyRpcCall("tour_task_day_action")).toEqual({
      p_day_id: "ice-1",
      p_action: "accept",
    });
  });

  it("hands one back with no text", async () => {
    await openRoster("athlete", roster());
    expect(screen.queryByText("Can’t do it")).toBeNull();
    await pressLabelled(/^Pick up ice, Sun 18 Oct/);
    await press("Can’t do it");
    expect(onlyRpcCall("tour_task_day_action")).toEqual({
      p_day_id: "ice-1",
      p_action: "hand_back",
    });
  });

  it("marks an accepted one done", async () => {
    await openRoster(
      "athlete",
      roster({
        days: [
          day({
            assignee_id: "athlete",
            assignee_name: "Sam Athlete",
            accepted: true,
          }),
        ],
      }),
    );
    expect(screen.getByText("1 accepted")).toBeTruthy();
    expect(screen.queryByLabelText(/^Accept /)).toBeNull();
    await pressLabelled(/^Pick up ice, Sun 18 Oct/);
    expect(screen.queryByText("Accept")).toBeNull();
    await press("Done");
    expect(onlyRpcCall("tour_task_day_action")).toEqual({
      p_day_id: "ice-1",
      p_action: "done",
    });
  });

  it("gets no Tasks tab and no way to give out or skip", async () => {
    await openRoster("athlete", roster());
    expect(screen.queryByText(/^Tasks/)).toBeNull();
    await press("By day");
    expect(screen.getByText("Sun 18 Oct")).toBeTruthy();
    expect(screen.queryByText("Skip this day")).toBeNull();
    expect(screen.getByText("Any time · You · Not accepted yet")).toBeTruthy();
    // Theirs opens its buttons, never the manager's day screen.
    await pressLabelled(/^Pick up ice, Sun 18 Oct/);
    expect(screen.getByText("Can’t do it")).toBeTruthy();
    expect(screen.queryByText("Change this day")).toBeNull();
    // Anyone else's is a row to read.
    await press("Sat 17 Oct");
    expect(screen.getByText("Collect the team bag")).toBeTruthy();
    expect(
      screen.getByText("9:30 am · Max Manager · Not accepted yet"),
    ).toBeTruthy();
    expect(screen.queryByLabelText(/Collect the team bag/)).toBeNull();
  });

  it("accepts all their waiting tasks in one tap, and gets Done only once accepted", async () => {
    await openRoster(
      "athlete",
      roster({
        days: [
          day({
            id: "a",
            assignee_id: "athlete",
            assignee_name: "Sam Athlete",
          }),
          day({
            id: "b",
            day: "2026-10-19",
            assignee_id: "athlete",
            assignee_name: "Sam Athlete",
          }),
        ],
      }),
    );
    expect(screen.getByText("2 to accept")).toBeTruthy();
    await pressLabelled(/^Pick up ice, Sun 18 Oct/);
    expect(screen.queryByText("Done")).toBeNull();
    await press("Accept all 2");
    expect(rpcCalls("tour_task_day_action")).toEqual([
      { p_day_id: "a", p_action: "accept" },
      { p_day_id: "b", p_action: "accept" },
    ]);
  });

  it("folds tasks already done away", async () => {
    await openRoster(
      "athlete",
      roster({
        days: [
          day({
            id: "a",
            assignee_id: "athlete",
            assignee_name: "Sam Athlete",
            accepted: true,
          }),
          day({
            id: "b",
            day: "2026-10-17",
            assignee_id: "athlete",
            assignee_name: "Sam Athlete",
            accepted: true,
            done: true,
          }),
        ],
      }),
    );
    expect(screen.queryByLabelText(/^Pick up ice, Sat 17 Oct/)).toBeNull();
    await press("Done (1)");
    await pressLabelled(/^Pick up ice, Sat 17 Oct/);
    await press("Not done after all");
    expect(onlyRpcCall("tour_task_day_action")).toEqual({
      p_day_id: "b",
      p_action: "undone",
    });
  });

  it("shows the database’s refusal", async () => {
    await openRoster("athlete", roster(), {
      tour_task_day_action: "That day is skipped: nobody needs to do it.",
    });
    await pressLabelled("Accept Pick up ice, Sun 18 Oct");
    expect(
      screen.getByText("That day is skipped: nobody needs to do it."),
    ).toBeTruthy();
  });
});

describe("the roster for a parent", () => {
  it("shows their child’s task as theirs, with no buttons to act for them", async () => {
    await openRoster(
      "guardian",
      roster({ me: "guardian", my_children: ["athlete"] }),
    );
    expect(screen.getByText("1 job to do")).toBeTruthy();
    expect(
      screen.getByText(
        "Any time · Sam Athlete (your child) · Not accepted yet",
      ),
    ).toBeTruthy();
    // Nothing to tick, and nothing to open.
    expect(screen.queryByLabelText(/Pick up ice/)).toBeNull();
    expect(screen.queryByText("Accept")).toBeNull();
    expect(screen.queryByText("Can’t do it")).toBeNull();
    expect(writes()).toEqual([]);
  });
});

describe("the roster for the team’s manager", () => {
  it("has the Tasks tab, with Add meals", async () => {
    await openRoster(
      "manager",
      roster({ me: "manager", can_run: true, can_skip: true }),
    );
    await press("Tasks (2)");
    expect(screen.getByText("Daily · 1 of 2 days given out")).toBeTruthy();
    await press("Add meals");
    expect(onlyRpcCall("add_tour_meals")).toEqual({
      p_tour_id: "tour",
      p_team_id: "team",
    });
  });

  it("opens a day to give it out", async () => {
    await openRoster(
      "manager",
      roster({ me: "manager", can_run: true, can_skip: true }),
    );
    await press("By day");
    await press("Sat 17 Oct");
    await pressLabelled(/^Pick up ice, Sat 17 Oct, Any time · Nobody yet/);
    expect(screen.getByText("Give it to")).toBeTruthy();
  });

  it("acts on their own job, and still gets to its day to give it to someone else", async () => {
    await openRoster(
      "manager",
      roster({ me: "manager", can_run: true, can_skip: true }),
    );
    await pressLabelled(/^Collect the team bag, Sat 17 Oct, 9:30 am/);
    expect(screen.getByText("Can’t do it")).toBeTruthy();
    await press("Change this day");
    expect(screen.getByText("Give it to someone else")).toBeTruthy();
  });

  it("marks a job handed back as needing someone", async () => {
    await openRoster(
      "manager",
      roster({
        me: "manager",
        can_run: true,
        days: [day({ handed_back: true })],
      }),
    );
    await press("By day");
    await press("Sun 18 Oct");
    expect(screen.getByTestId("status-attention")).toBeTruthy();
    expect(screen.getByText("Handed back")).toBeTruthy();
  });

  it("shows a task's time as am or pm to change", async () => {
    await openScreen(
      "manager",
      SCREENS,
      "/tours/task?tour=tour&team=team&id=bag",
      {},
      { rpcs: { tour_roster: roster({ me: "manager", can_run: true }) } },
    );
    expect(fieldLabelled("Time (optional)").props.value).toBe("9:30 am");
  });

  it("gives a day to someone, and skips another", async () => {
    await openScreen(
      "manager",
      SCREENS,
      "/tours/day?tour=tour&team=team&id=ice-0",
      {},
      {
        rpcs: {
          tour_roster: roster({ me: "manager", can_run: true, can_skip: true }),
          assign_tour_task_day: null,
          skip_tour_task_day: null,
        },
      },
    );
    await press("Sam Athlete (1)");
    expect(onlyRpcCall("assign_tour_task_day")).toEqual({
      p_day_id: "ice-0",
      p_assignee_id: "athlete",
    });
    clearCalls();
    await openScreen(
      "manager",
      SCREENS,
      "/tours/day?tour=tour&team=team&id=ice-0",
      {},
      {
        rpcs: {
          tour_roster: roster({ me: "manager", can_run: true, can_skip: true }),
          skip_tour_task_day: null,
        },
      },
    );
    await press("Skip this day");
    expect(onlyRpcCall("skip_tour_task_day")).toEqual({
      p_day_id: "ice-0",
      p_skip: true,
    });
  });

  it("adds a one-off task with a time", async () => {
    await openScreen(
      "manager",
      SCREENS,
      "/tours/task?tour=tour&team=team",
      {},
      {
        rpcs: {
          tour_roster: roster({ me: "manager", can_run: true }),
          save_tour_task: "new",
        },
      },
    );
    await fireEvent.changeText(fieldLabelled("Task"), "Collect ice");
    await fireEvent.changeText(fieldLabelled("Time (optional)"), "7:30");
    await press("Sun 18 Oct");
    await press("Add task");
    expect(onlyRpcCall("save_tour_task")).toEqual({
      p_tour_id: "tour",
      p_team_id: "team",
      p_id: null,
      p_title: "Collect ice",
      p_repeats: "once",
      p_on_day: "2026-10-18",
      p_at_time: "07:30",
    });
  });

  it("refuses a time it can’t read, saving nothing", async () => {
    await openScreen(
      "manager",
      SCREENS,
      "/tours/task?tour=tour&team=team",
      {},
      {
        rpcs: { tour_roster: roster({ me: "manager", can_run: true }) },
      },
    );
    await fireEvent.changeText(fieldLabelled("Task"), "Collect ice");
    await fireEvent.changeText(fieldLabelled("Time (optional)"), "soon");
    await press("Add task");
    expect(
      screen.getByText(
        "Give the time as hours and minutes, such as 7:30 am, or leave it empty.",
      ),
    ).toBeTruthy();
    expect(writes()).toEqual([]);
  });

  it("shares a daily task out to the people chosen", async () => {
    await openScreen(
      "manager",
      SCREENS,
      "/tours/task?tour=tour&team=team&id=ice",
      {},
      {
        rpcs: {
          tour_roster: roster({ me: "manager", can_run: true }),
          share_out_tour_task: 1,
        },
      },
    );
    await press("Sam Athlete (1)");
    await press("Max Manager (1)");
    await press("Share out");
    expect(onlyRpcCall("share_out_tour_task")).toEqual({
      p_task_id: "ice",
      p_people: ["athlete", "manager"],
    });
  });
});

describe("the list of tours", () => {
  const tour = (extra: Partial<Tour> = {}): Tour => ({
    id: "tour",
    name: "Nationals",
    season: 2026,
    starts_on: "2026-10-20",
    ends_on: "2026-10-29",
    teams: [{ id: "team", name: "Open A", can_run: false }],
    ...extra,
  });

  it("lists the member’s team, opening its roster, with no setup", async () => {
    await openScreen(
      "athlete",
      { ...SCREENS, "tours/roster": placeholder("roster") },
      "/tours",
      {},
      { rpcs: { tour_list: [tour()] } },
    );
    expect(screen.getByText("Nationals")).toBeTruthy();
    expect(screen.getByText("20 to 29 Oct")).toBeTruthy();
    expect(screen.queryByText("Set up a tour")).toBeNull();
    expect(screen.queryByText("Edit tour")).toBeNull();
    await press("Open A");
    expect(screen.getByText("screen:roster")).toBeTruthy();
  });

  it("folds finished tours under Earlier", async () => {
    await openScreen(
      "athlete",
      SCREENS,
      "/tours",
      {},
      {
        rpcs: {
          tour_list: [
            tour({
              name: "Last year",
              starts_on: "2026-01-02",
              ends_on: "2026-01-04",
            }),
          ],
        },
      },
    );
    expect(screen.queryByText("Last year")).toBeNull();
    await press("Earlier tours (1)");
    expect(screen.getByText("Last year")).toBeTruthy();
  });

  it("lets an admin set up and edit a tour", async () => {
    await openScreen(
      "admin",
      SCREENS,
      "/tours",
      {},
      { rpcs: { tour_list: [tour()] } },
    );
    expect(screen.getByText("Set up a tour")).toBeTruthy();
    expect(screen.getByText("Edit tour")).toBeTruthy();
  });
});
