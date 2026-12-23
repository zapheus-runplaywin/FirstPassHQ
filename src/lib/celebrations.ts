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

import { clubToday } from '@/lib/club-time';
import { supabase } from '@/lib/supabase';

export type Celebration = {
  key: string;
  kind: 'birthday' | 'christmas' | 'newYear';
  /** What the picture says, for a screen reader and the dot under it. */
  greeting: string;
  /** Under the picture: who it's for. */
  title: string;
  note: string;
};

/** A child whose birthday is today, as `public.my_childrens_birthdays` gives them. */
export type ChildBirthday = { athlete_id: string; first_name: string };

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

/**
 * Today's celebrations in the order they show: the member's own birthday,
 * their children's, then Christmas Day or New Year's Day. Nothing shows in the
 * days before, New Year's Eve included (Matt).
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
  const greatDay = firstName ? `Have a great day, ${firstName}` : 'Have a great day';
  const fromClub = `From everyone at ${clubName}`;
  const cards: Celebration[] = [];

  if (isBirthday(dateOfBirth, today)) {
    cards.push({
      key: 'birthday',
      kind: 'birthday',
      greeting: 'Happy birthday',
      title: greatDay,
      note: fromClub,
    });
  }
  for (const child of children) {
    cards.push({
      key: `birthday-${child.athlete_id}`,
      kind: 'birthday',
      greeting: 'Happy birthday',
      title: `It’s ${child.first_name}’s birthday`,
      note: fromClub,
    });
  }

  if (month === 12 && day === 25) {
    cards.push({
      key: 'christmas',
      kind: 'christmas',
      greeting: 'Merry Christmas',
      title: greatDay,
      note: fromClub,
    });
  } else if (month === 1 && day === 1) {
    cards.push({
      key: 'new-year',
      kind: 'newYear',
      greeting: 'Happy New Year',
      title: firstName ? `Here’s to a great ${year}, ${firstName}` : `Here’s to a great ${year}`,
      note: fromClub,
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
