/**
 * Who is going on a tour (docs/specs/tours.md, TOUR-9 to TOUR-12): the
 * roster's Going tab (src/app/tours/roster.tsx), bringing an athlete in
 * (bring-in.tsx), Not touring, and the admin's tour options and touring
 * squads (edit.tsx).
 *
 * The database decides who may bring anyone in or mark anyone Not touring
 * (supabase/tests/temporary-team-places.sql). These hold the screens to what
 * it returns: the buttons show only where the roster says the member may.
 */
import { fireEvent, screen } from "expo-router/testing-library";

import BringInScreen from "@/app/tours/bring-in";
import TourEditScreen from "@/app/tours/edit";
import TourRosterScreen from "@/app/tours/roster";
import type { BringInChoice, TourRoster } from "@/lib/tours";

import { clearCalls, onlyRpcCall, rpcNames } from "./helpers/calls";
import {
  openScreen,
  resetClub,
  setClubFeatures,
  settle,
  TEAM,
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
  useTodoNotifications: jest.fn(() => ({ on: true, permission: "granted", save: jest.fn() })),
  useMessageNotifications: jest.fn(() => ({ settings: { messages: true, chat: true }, save: jest.fn() })),
  openNotificationSettings: jest.fn(),
  unregisterForPush: jest.fn(async () => {}),
}));
jest.mock("@react-native-async-storage/async-storage", () =>
  jest.requireActual("@react-native-async-storage/async-storage/jest/async-storage-mock"),
);
jest.mock("@/global.css", () => ({}));

jest.setTimeout(20000);

beforeEach(() => {
  resetClub();
  setClubFeatures({ tours: true });
  clearCalls();
});

const press = async (text: string | RegExp, index = 0) => {
  await fireEvent.press(screen.getAllByText(text)[index]);
  await settle(6);
};

const SCREENS = {
  "tours/roster": TourRosterScreen,
  "tours/bring-in": BringInScreen,
  "tours/edit": TourEditScreen,
};

function roster(extra: Partial<TourRoster> = {}): TourRoster {
  return {
    tour: { id: "tour", name: "AIS v Diamonds", starts_on: "2026-10-17", ends_on: "2026-10-19", bring_in: true },
    team: { id: "team", name: "Open", kind: "team" },
    can_run: false,
    can_skip: false,
    can_bring_in: false,
    can_mark_touring: false,
    is_admin: false,
    me: "athlete",
    my_children: [],
    people: [
      { id: "athlete", name: "Sam Athlete", role: "athlete" },
      { id: "manager", name: "Max Manager", role: "manager" },
      { id: "riley", name: "Riley Reserve", role: "athlete", brought_in: true },
    ],
    not_touring: [],
    tasks: [],
    days: [],
    ...extra,
  };
}

const CHOICES: BringInChoice[] = [
  { id: "riley", name: "Riley Reserve", group: "Open A", in_squad: true, is_minor: false },
  { id: "sky", name: "Sky Outside", group: "21 & Under", in_squad: false, is_minor: false },
];

async function openGoing(who: PersonaName, data: TourRoster) {
  await openScreen(who, SCREENS, "/tours/roster?tour=tour&team=team", {}, {
    rpcs: {
      tour_roster: data,
      tour_bring_in_choices: CHOICES,
      bring_in_for_tour: "place",
      take_off_tour: null,
      set_not_touring: null,
      set_tour_elevated: null,
    },
  });
  await settle(6);
  await press(/^Going \(/);
}

describe("the Going tab", () => {
  it("shows athletes who is going, with no buttons", async () => {
    await openGoing("athlete", roster());
    expect(screen.getByText("Going (3)")).toBeTruthy();
    expect(screen.getByText("Sam Athlete (you)")).toBeTruthy();
    expect(screen.getByText("Brought in")).toBeTruthy();
    expect(screen.queryByText("Bring in athletes")).toBeNull();
    expect(screen.queryByText("Not touring")).toBeNull();
    expect(screen.queryByText("Take off the tour")).toBeNull();
  });

  it("lets the head coach bring an athlete in, squad first", async () => {
    await openGoing("coach", roster({ me: "coach", can_bring_in: true }));
    await press("Take off the tour");
    expect(onlyRpcCall("take_off_tour")).toEqual({ p_tour_id: "tour", p_team_id: "team", p_profile_id: "riley" });
    clearCalls();
    await press("Bring in athletes");
    expect(screen).toHavePathname("/tours/bring-in");
    const headings = ["From the squad", "Riley Reserve", "Outside the squad", "Sky Outside"];
    for (const text of headings) expect(screen.getByText(text)).toBeTruthy();
    await press("Riley Reserve");
    expect(onlyRpcCall("bring_in_for_tour")).toEqual({ p_tour_id: "tour", p_team_id: "team", p_profile_id: "riley" });
  });

  it("lets a manager mark an athlete Not touring and put them back", async () => {
    await openGoing("manager", roster({
      me: "manager",
      can_mark_touring: true,
      not_touring: [{ id: "jordan", name: "Jordan Junior" }],
    }));
    // Only the team's own athletes: not the manager, not someone brought in.
    expect(screen.getAllByText("Not touring")).toHaveLength(2);
    await press("Not touring", 0);
    expect(onlyRpcCall("set_not_touring")).toEqual({
      p_tour_id: "tour", p_team_id: "team", p_profile_id: "athlete", p_not_touring: true,
    });
    clearCalls();
    await press("Put back");
    expect(onlyRpcCall("set_not_touring")).toEqual({
      p_tour_id: "tour", p_team_id: "team", p_profile_id: "jordan", p_not_touring: false,
    });
    expect(screen.queryByText("Bring in athletes")).toBeNull();
  });

  it("lets the head coach take a training partner on the tour and leave one at home", async () => {
    await openGoing("coach", roster({
      me: "coach",
      can_elevate: true,
      people: [
        { id: "athlete", name: "Sam Athlete", role: "athlete" },
        { id: "toni", name: "Toni Partner", role: "athlete", elevated: true },
      ],
      training_partners: [{ id: "ash", name: "Ash Partner" }],
    }));
    expect(screen.getByText("Training partner")).toBeTruthy();
    expect(screen.getByText("Training partners")).toBeTruthy();
    // An elevated training partner is left at home, not marked Not touring.
    expect(screen.queryByText("Not touring")).toBeNull();
    await press("Take on tour");
    expect(onlyRpcCall("set_tour_elevated")).toEqual({
      p_tour_id: "tour", p_team_id: "team", p_profile_id: "ash", p_elevated: true,
    });
    clearCalls();
    await press("Leave at home");
    expect(onlyRpcCall("set_tour_elevated")).toEqual({
      p_tour_id: "tour", p_team_id: "team", p_profile_id: "toni", p_elevated: false,
    });
  });

  it("gives a manager no way to elevate training partners", async () => {
    await openGoing("manager", roster({
      me: "manager",
      can_mark_touring: true,
      can_elevate: false,
      people: [{ id: "toni", name: "Toni Partner", role: "athlete", elevated: true }],
      training_partners: [],
    }));
    expect(screen.getByText("Training partner")).toBeTruthy();
    expect(screen.queryByText("Take on tour")).toBeNull();
    expect(screen.queryByText("Leave at home")).toBeNull();
    expect(screen.queryByText("Training partners")).toBeNull();
  });
});

describe("setting up a tour", () => {
  const SQUAD = { ...TEAM, id: "squad-open", name: "Open Squad", kind: "squad" as const, sort_order: 0 };

  async function openEdit() {
    await openScreen("admin", SCREENS, "/tours/edit", { teams: [SQUAD, TEAM] }, { rpcs: { admin_save_tour: "tour" } });
    await settle(6);
    await fireEvent.changeText(screen.getByPlaceholderText("Such as Nationals"), "AIS v Diamonds");
  }

  it("lets an admin pick a touring squad", async () => {
    await openEdit();
    expect(screen.getByText("Touring squads")).toBeTruthy();
    await press("Open Squad");
    // A squad alone has nobody brought in, so the option isn't offered.
    expect(screen.queryByText("Bring in athletes")).toBeNull();
  });

  it("lets an admin turn on Bring in athletes with the days either side", async () => {
    await openEdit();
    await press("Open A");
    expect(screen.queryByText("Also from outside the squad")).toBeNull();
    await fireEvent(screen.getByLabelText("Bring in athletes"), "valueChange", true);
    await settle(2);
    expect(screen.getByText("Also from outside the squad")).toBeTruthy();
    expect(screen.getByDisplayValue("2")).toBeTruthy();
    expect(screen.getByDisplayValue("1")).toBeTruthy();
    expect(rpcNames()).not.toContain("admin_save_tour");
  });
});
