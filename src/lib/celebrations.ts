/**
 * The celebration cards on Today (UI-21): Christmas, New Year and birthdays,
 * drawn like the game day card and swiped through with it when there is more
 * than one. Every day here is the club's own day (src/lib/club-time.ts).
 *
 * A birthday shows only to the member whose it is, and a child's to their own
 * verified parents and guardians, on the day. Nobody else is told whose
 * birthday it is, and no card says how old anyone is.
 */
import { useEffect, useState } from 'react';

import { clubClock, clubToday } from '@/lib/club-time';
import { countdownMinutes } from '@/lib/game-day';
import { supabase } from '@/lib/supabase';

export type Celebration = {
  key: string;
  kind: 'birthday' | 'christmas' | 'newYear';
  /** Small, above the title, such as "Christmas". */
  eyebrow: string;
  title: string;
  /** Large, such as "3 days", while counting down. Null on the day itself. */
  countdown: string | null;
  /** Under the title, or beside the countdown. */
  note: string;
};

/** A child whose birthday is today, as `public.my_childrens_birthdays` gives them. */
export type ChildBirthday = { athlete_id: string; first_name: string };

/** The Christmas card counts down from this day in December. */
export const CHRISTMAS_FROM = 18;
/** The New Year card takes over from Christmas on this day in December. */
export const NEW_YEAR_FROM = 26;

/**
 * Whether today is someone's birthday. Someone born on 29 February has it on
 * 1 March in other years, as everywhere else (src/lib/age.ts and the database).
 */
export function isBirthday(dateOfBirth: string | null | undefined, today: string): boolean {
  if (!dateOfBirth) return false;
  const born = dateOfBirth.slice(5, 10);
  const day = today.slice(5);
  if (born === '02-29' && day === '03-01') return !isLeapYear(Number(today.slice(0, 4)));
  return born === day;
}

function isLeapYear(year: number) {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

const days = (count: number) => (count === 1 ? '1 day' : `${count} days`);

/** How long until midnight at the club, such as "3h 15m". */
function untilMidnight(now: Date) {
  const [hour, minute] = clubClock(now).split(':').map(Number);
  return countdownMinutes(24 * 60 - (hour * 60 + minute));
}

/**
 * Today's celebrations in the order they show: the member's own birthday,
 * their children's, then Christmas (18 to 25 December) or New Year
 * (26 December to 1 January).
 */
export function celebrationsOn({
  now,
  firstName,
  dateOfBirth,
  children,
  clubName,
}: {
  now: Date;
  firstName: string;
  dateOfBirth: string | null | undefined;
  children: ChildBirthday[];
  clubName: string;
}): Celebration[] {
  const today = clubToday(now);
  const [year, month, day] = today.split('-').map(Number);
  const named = (greeting: string) => (firstName ? `${greeting}, ${firstName}` : greeting);
  const cards: Celebration[] = [];

  if (isBirthday(dateOfBirth, today)) {
    cards.push({
      key: 'birthday',
      kind: 'birthday',
      eyebrow: 'Your birthday',
      title: named('Happy birthday'),
      countdown: null,
      note: `Have a great day, from everyone at ${clubName}`,
    });
  }
  for (const child of children) {
    cards.push({
      key: `birthday-${child.athlete_id}`,
      kind: 'birthday',
      eyebrow: 'Birthday',
      title: `Happy birthday to ${child.first_name}`,
      countdown: null,
      note: `Have a great day, from everyone at ${clubName}`,
    });
  }

  if (month === 12 && day >= CHRISTMAS_FROM && day < 25) {
    cards.push({
      key: 'christmas',
      kind: 'christmas',
      eyebrow: 'Christmas',
      title: 'Christmas is coming',
      countdown: days(25 - day),
      note: 'to Christmas Day',
    });
  } else if (month === 12 && day === 25) {
    cards.push({
      key: 'christmas',
      kind: 'christmas',
      eyebrow: 'Christmas Day',
      title: named('Merry Christmas'),
      countdown: null,
      note: `From everyone at ${clubName}`,
    });
  } else if (month === 12 && day >= NEW_YEAR_FROM) {
    cards.push({
      key: 'new-year',
      kind: 'newYear',
      eyebrow: day === 31 ? 'New Year’s Eve' : 'New Year',
      title: `${year + 1} is nearly here`,
      countdown: day === 31 ? untilMidnight(now) : days(32 - day),
      note: day === 31 ? 'to midnight' : 'to New Year’s Day',
    });
  } else if (month === 1 && day === 1) {
    cards.push({
      key: 'new-year',
      kind: 'newYear',
      eyebrow: 'New Year’s Day',
      title: named('Happy New Year'),
      countdown: null,
      note: `Here’s to a great ${year}, from everyone at ${clubName}`,
    });
  }
  return cards;
}

/**
 * The member's children whose birthday is today, asked once for each club
 * day. The database gives a verified parent or guardian the first name only,
 * never the date. Null until it has answered; nobody when it can't be asked
 * (a club whose database is from before these cards).
 */
export function useChildrensBirthdays(enabled: boolean, today: string): ChildBirthday[] | null {
  const [loaded, setLoaded] = useState<{ day: string; children: ChildBirthday[] } | null>(null);
  useEffect(() => {
    if (!enabled) return;
    let live = true;
    const done = (children: ChildBirthday[]) => {
      if (live) setLoaded({ day: today, children });
    };
    supabase.rpc('my_childrens_birthdays').then(
      ({ data, error }) => done(error ? [] : ((data as ChildBirthday[] | null) ?? [])),
      () => done([]),
    );
    return () => {
      live = false;
    };
  }, [enabled, today]);
  if (!enabled) return NOBODY;
  return loaded?.day === today ? loaded.children : null;
}

const NOBODY: ChildBirthday[] = [];
