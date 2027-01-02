/**
 * adminMenuItems: the admin's menu, sorted alphabetically by title (Matt, 19
 * November 2026: "there are so many"), as "Everything, A to Z" lists it. The
 * screen test (src/__tests__/administration-by-feature.test.tsx) checks each
 * tile shows and opens; these check the order, the live Members line and the
 * switches. The Club tab's areas are in club-areas.test.ts.
 */
import * as fc from "fast-check";

import { adminMenuItems } from "@/lib/admin-menu";
import type { FeatureKey, Features } from "@/lib/club";

// Every switch in FEATURES (src/lib/club.tsx); the type check fails if one is missing.
const KEYS = Object.keys({
  messages: true,
  chatGroups: true,
  pictureEmojiUnder18: true,
  calendar: true,
  teamEvents: true,
  checkIns: true,
  trainingLoad: true,
  injuries: true,
  attendance: true,
  sessionPlans: true,
  surveys: true,
  captainPolls: true,
  awards: true,
  milestones: true,
  fitnessTests: true,
  clubRecords: true,
  liveStreams: true,
  goals: true,
  dailyStreaks: true,
  rehabExercises: true,
  gameDayCard: true,
  celebrations: true,
  integrity: true,
  kpis: true,
  communityHours: true,
  tours: true,
  playingUp: true,
  registers: true,
  selectionAssessments: true,
} satisfies Record<FeatureKey, true>) as FeatureKey[];

const allFeatures = (on: boolean) =>
  Object.fromEntries(KEYS.map((k) => [k, on])) as Features;

const titles = (features: Features, squads = true) =>
  adminMenuItems({
    features,
    squads,
    membersDetail: "No requests waiting",
  }).map((i) => i.title);

describe("adminMenuItems", () => {
  it("lists every item alphabetically with every feature on", () => {
    expect(titles(allFeatures(true))).toEqual([
      "Absence reasons",
      "AI connector",
      "Awards",
      "Calendars",
      "Chat groups",
      "Club brand",
      "Club captains",
      "Club features",
      "Club options",
      "Club password",
      "Code of conduct",
      "Fixtures",
      "Games",
      "Integrity training courses",
      "Invite members",
      "Members",
      "Record keeping",
      "Reports",
      "Safeguarding",
      "Screening Unit notice",
      "Season KPI reviews",
      "Seasons",
      "Selection rounds and criteria",
      "Set up your club",
      "Squads and teams",
    ]);
  });

  it("lists the always-on items alphabetically with every feature off", () => {
    expect(titles(allFeatures(false))).toEqual([
      "AI connector",
      "Club brand",
      "Club features",
      "Club options",
      "Club password",
      "Code of conduct",
      "Games",
      "Invite members",
      "Members",
      "Record keeping",
      "Reports",
      "Safeguarding",
      "Screening Unit notice",
      "Seasons",
      "Set up your club",
      "Squads and teams",
    ]);
  });

  it("shows Chat groups with Messages on, even while chat groups are off, to turn them on there", () => {
    const item = (chatGroups: boolean, messages = true) =>
      adminMenuItems({
        features: { ...allFeatures(false), messages, chatGroups },
        squads: true,
        membersDetail: "",
      }).find((i) => i.title === "Chat groups");
    expect(item(false)).toMatchObject({
      href: "/admin/chat-groups",
      detail: "Turn on chat groups, and reactions in them",
    });
    expect(item(true)?.detail).toBe(
      "Set up chat groups for roles, squads and teams, or named people, and reactions",
    );
    expect(item(true, false)).toBeUndefined();
  });

  it("sorts Teams by its own name in a club without squads", () => {
    const list = titles(allFeatures(false), false);
    expect(list).not.toContain("Squads and teams");
    expect(list.at(-1)).toBe("Teams");
    expect(list.indexOf("Teams")).toBeGreaterThan(list.indexOf("Seasons"));
  });

  // Every switch on its own and every switch off on its own, then 2,000 mixes
  // fast-check draws from a fixed seed. This used to walk every 37th of all
  // 2^26 mixes, which doubled with each new switch and took 26 minutes of CI
  // on 19 December 2026; the list is sorted in one place, so a sample proves
  // the same rule.
  it("keeps any combination of switches in alphabetical order, with no title twice", async () => {
    const ordered = (features: Features, squads: boolean) => {
      const list = titles(features, squads);
      const sorted = [...list].sort((a, b) =>
        a.localeCompare(b, "en", { sensitivity: "base" }),
      );
      return (
        JSON.stringify(list) === JSON.stringify(sorted) &&
        new Set(list).size === list.length
      );
    };
    for (const key of KEYS) {
      for (const squads of [true, false]) {
        expect(ordered({ ...allFeatures(false), [key]: true }, squads)).toBe(
          true,
        );
        expect(ordered({ ...allFeatures(true), [key]: false }, squads)).toBe(
          true,
        );
      }
    }
    const mix = fc.record(
      Object.fromEntries(KEYS.map((k) => [k, fc.boolean()])) as Record<
        FeatureKey,
        fc.Arbitrary<boolean>
      >,
    );
    await fc.assert(
      fc.property(mix, fc.boolean(), (features, squads) =>
        ordered(features as Features, squads),
      ),
      { seed: 20261219, numRuns: 2000 },
    );
  });

  it("gives Members the live requests line it was handed", () => {
    const items = adminMenuItems({
      features: allFeatures(true),
      squads: true,
      membersDetail: "3 requests waiting for approval",
    });
    expect(items.find((i) => i.title === "Members")).toMatchObject({
      title: "Members",
      detail: "3 requests waiting for approval",
      href: "/admin",
      icon: "users",
      short: "members",
    });
  });

  it("gives every item an icon, a short name and words to find it by", () => {
    // The type check keeps each icon to one the app has (IconName).
    const items = adminMenuItems({
      features: allFeatures(true),
      squads: true,
      membersDetail: "",
    });
    for (const item of items) {
      expect(item.icon.length).toBeGreaterThan(0);
      expect(item.short.length).toBeGreaterThan(0);
      expect(Array.isArray(item.keywords)).toBe(true);
    }
    // A short name is how the item reads inside a sentence, and no two are the same.
    expect(new Set(items.map((i) => i.short)).size).toBe(items.length);
  });

  it("names nothing the same as a card the Club tab shows beside it", () => {
    // Integrity training and Selection assessments are cards there too.
    const list = titles(allFeatures(true));
    expect(list).not.toContain("Integrity training");
    expect(list).not.toContain("Selections");
  });

  it("gives every item its own screen", () => {
    const items = adminMenuItems({
      features: allFeatures(true),
      squads: true,
      membersDetail: "",
    });
    expect(new Set(items.map((i) => i.href)).size).toBe(items.length);
  });

  it("splits the club’s settings into four pages that every club has, whatever is switched on", () => {
    for (const features of [allFeatures(true), allFeatures(false)]) {
      const items = adminMenuItems({
        features,
        squads: false,
        membersDetail: "",
      });
      const pages = Object.fromEntries(items.map((i) => [i.title, i.href]));
      expect(pages).toMatchObject({
        "Club brand": "/admin/club/brand",
        "Club features": "/admin/club/features",
        "Club options": "/admin/club/options",
        "Record keeping": "/admin/club/records",
      });
      expect(items.map((i) => i.title)).not.toContain("Club settings");
    }
  });

  it("shows Fixtures while any of calendar, awards or goals is on", () => {
    for (const key of ["calendar", "awards", "goals"] as const) {
      expect(titles({ ...allFeatures(false), [key]: true })).toContain(
        "Fixtures",
      );
    }
    expect(titles(allFeatures(false))).not.toContain("Fixtures");
  });
});
