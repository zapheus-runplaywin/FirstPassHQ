/**
 * Playing up (docs/specs/playing-up.md): an admin's competition screen
 * (src/app/admin/competition.tsx) and one game's play-ups
 * (src/app/playing-up/[id].tsx).
 *
 * The database decides who may do each (supabase/tests/playing-up.sql). These
 * hold the screens to what it returns and to the calls they make.
 */
import { fireEvent, screen } from "expo-router/testing-library";

import CompetitionScreen from "@/app/admin/competition";
import GamePlayUpsScreen from "@/app/playing-up/[id]";
import type { Competition, GamePlayUps, PlayUpChoice } from "@/lib/playing-up";

import { clearCalls, onlyRpcCall } from "./helpers/calls";
import { openScreen, resetClub, setClubFeatures, settle, type PersonaName } from "./helpers/harness";

jest.mock("@/lib/club", () => jest.requireActual("./helpers/harness").clubModuleMock());
jest.mock("@/lib/club-choice", () => jest.requireActual("./helpers/harness").clubChoiceModuleMock());
jest.mock("@/constants/club", () => jest.requireActual("./helpers/harness").constantsClubMock());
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
  setClubFeatures({ playingUp: true, tours: true });
  clearCalls();
});

const press = async (text: string | RegExp, index = 0) => {
  await fireEvent.press(screen.getAllByText(text)[index]);
  await settle(6);
};

const SCREENS = { "admin/competition": CompetitionScreen, "playing-up/[id]": GamePlayUpsScreen };

const COMPETITION: Competition = {
  id: "comp1",
  name: "Winter League",
  season: 2026,
  kind: "other",
  tour_id: null,
  ask_first: false,
  tours: [{ id: "tour", name: "Nationals" }],
  others: [{ id: "comp2", name: "Preseason Cup", kind: "preseason", moves: 2 }],
  teams: [
    { id: "open", name: "Open" },
    { id: "u20", name: "20 & Under" },
  ],
  moves: [],
  athletes: [{ profile_id: "holly", name: "Holly Reid", to_team_id: "open", to_name: "Open", played: 4, to_confirm: 1, max_games: 4 }],
  to_confirm: [
    { id: "pu1", fixture_id: "f1", name: "Holly Reid", team_name: "Open", opponent: "Wildcats", starts_at: "2026-10-10T06:00:00Z", round_name: "Round 6" },
  ],
};

async function openCompetition(data: Competition = COMPETITION) {
  await openScreen("admin", SCREENS, "/admin/competition?id=comp1", {}, {
    rpcs: {
      admin_competition: data,
      admin_set_competition: null,
      admin_save_play_up_move: "move",
      admin_copy_play_up_moves: 2,
      admin_set_play_up_ask_first: null,
      admin_set_play_up_played: null,
    },
  });
  await settle(6);
}

describe("an admin's competition", () => {
  it("sets what a competition is for", async () => {
    await openCompetition();
    await press("Main");
    expect(onlyRpcCall("admin_set_competition")).toEqual({ p_id: "comp1", p_kind: "main", p_tour_id: null });
    clearCalls();
    await press("Tour");
    await press("Nationals");
    expect(onlyRpcCall("admin_set_competition")).toEqual({ p_id: "comp1", p_kind: "tour", p_tour_id: "tour" });
  });

  it("adds a move with a limit", async () => {
    await openCompetition();
    await press(/^Moves \(/);
    await press("Copy 2 moves from Preseason Cup");
    expect(onlyRpcCall("admin_copy_play_up_moves")).toEqual({ p_from_competition_id: "comp2", p_to_competition_id: "comp1" });
    clearCalls();
    await press("20 & Under", 0);
    await press("Open", 1);
    await fireEvent.changeText(screen.getByPlaceholderText("Empty for no limit"), "4");
    await press("Save move");
    expect(onlyRpcCall("admin_save_play_up_move")).toEqual({
      p_competition_id: "comp1", p_from_team_id: "u20", p_to_team_id: "open", p_max_games: 4,
    });
  });

  it("marks a game played up and warns at the limit", async () => {
    await openCompetition();
    await press(/^Games/);
    expect(screen.getByText(/Played up 4 of 4/)).toBeTruthy();
    expect(screen.getByText(/^Holly Reid has played up 4 of 4/)).toBeTruthy();
    await press("Didn’t play");
    expect(onlyRpcCall("admin_set_play_up_played")).toEqual({ p_play_up_id: "pu1", p_played: false });
  });

  it("has no moves or games while Playing up is off", async () => {
    setClubFeatures({ playingUp: false, tours: true });
    await openCompetition();
    expect(screen.queryByText(/^Moves \(/)).toBeNull();
    expect(screen.queryByText("Ask before bringing in")).toBeNull();
  });
});

function game(extra: Partial<GamePlayUps> = {}): GamePlayUps {
  return {
    fixture: { id: "f1", team_id: "open", team_name: "Open", opponent: "Wildcats", round_name: "Round 6", starts_at: "2026-10-24T06:00:00Z", venue: "Arena", court: "Court 2" },
    competition: { id: "comp1", name: "Winter League" },
    can_bring_in: true,
    is_admin: false,
    ask_first: false,
    has_moves: true,
    play_ups: [],
    ...extra,
  };
}

const CHOICES: PlayUpChoice[] = [
  { id: "holly", name: "Holly Reid", from_team_id: "u20", from_name: "20 & Under", played: 4, max_games: 4 },
  { id: "isla", name: "Isla Grant", from_team_id: "u20", from_name: "20 & Under", played: 0, max_games: 4 },
];

async function openGame(who: PersonaName, data: GamePlayUps) {
  await openScreen(who, SCREENS, "/playing-up/f1", {}, {
    rpcs: { game_play_ups: data, play_up_choices: CHOICES, bring_in_for_game: "pu", answer_play_up: null, cancel_play_up: null },
  });
  await settle(6);
}

describe("a game's playing up", () => {
  it("brings an athlete in for a game, warning at the limit", async () => {
    await openGame("coach", game());
    expect(screen.getByText("From 20 & Under")).toBeTruthy();
    expect(screen.getByText(/^Holly Reid has played up 4 of 4/)).toBeTruthy();
    await press("Bring in", 1);
    expect(onlyRpcCall("bring_in_for_game")).toEqual({ p_fixture_id: "f1", p_profile_id: "isla" });
  });

  it("asks the athlete's head coach when the club asks first", async () => {
    await openGame("coach", game({ ask_first: true }));
    expect(screen.getAllByText("Ask their head coach")).toHaveLength(2);
  });

  it("lets the athlete's own head coach release or keep them", async () => {
    await openGame("coach", game({
      can_bring_in: false,
      play_ups: [{ id: "pu", profile_id: "holly", name: "Holly Reid", from_name: "20 & Under", state: "asked", played: null, games_played: 1, max_games: 4, can_answer: true, escalated: false }],
    }));
    expect(screen.getByText("Asked, waiting for their head coach")).toBeTruthy();
    expect(screen.queryByText("Bring in for this game")).toBeNull();
    await press("Release");
    expect(onlyRpcCall("answer_play_up")).toEqual({ p_play_up_id: "pu", p_release: true });
  });

  it("says so when the competition lists no moves into the team", async () => {
    await openGame("admin", game({ has_moves: false, is_admin: true }));
    expect(screen.getByText(/lists no moves into Open/)).toBeTruthy();
  });
});
