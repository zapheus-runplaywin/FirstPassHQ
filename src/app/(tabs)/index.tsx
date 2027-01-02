import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';

import { CheckInSheet } from '@/components/check-in-sheet';
import { Columns } from '@/components/columns';
import { WaitingForGuardian } from '@/components/guardian-link';
import {
  AdminChildInjuriesClosed,
  CommitteeCheckDue,
  JoinStatus,
  PausedRoles,
  StatisticianCheckDue,
  StudioOnly,
  VerificationCode,
} from '@/components/home/banners';
import { HomeCardView } from '@/components/home/cards';
import { CelebrationCard } from '@/components/home/celebration-card';
import { GameDayCard, useGameDayCard } from '@/components/home/game-day-card';
import { TabHeader } from '@/components/home/tab-header';
import {
  AwayCard,
  CHECK_IN_SAVED_MS,
  CheckInSaved,
  ClubAndDate,
  Greeting,
  LaterEvents,
  NeedsYou,
  NextUp,
  SafeguardingPanel,
} from '@/components/home/today';
import { HomeHeader } from '@/components/home-header';
import { SafeguardingContactsCard } from '@/components/safeguarding';
import { Screen } from '@/components/screen';
import { SwipeCards, type SwipeCard } from '@/components/swipe-cards';
import { ThemedText } from '@/components/themed-text';
import { PressableCard } from '@/components/ui';
import { VolunteerOnboarding } from '@/components/volunteer-onboarding';
import { Spacing } from '@/constants/theme';
import { COLUMNS_MIN_WIDTH, useWideLayout } from '@/hooks/use-layout';
import { useTheme } from '@/hooks/use-theme';
import { isMinor } from '@/lib/age';
import { useAuth } from '@/lib/auth';
import { celebrationsOn, useChildrensBirthdays } from '@/lib/celebrations';
import { useClub } from '@/lib/club';
import { useClubChoice } from '@/lib/club-choice';
import { clubToday } from '@/lib/club-time';
import { guideLinks } from '@/lib/guides';
import { useHome, type SingleScreen } from '@/lib/home';
import { sessionActions } from '@/lib/session';
import { useSessionBasics } from '@/lib/use-session-actions';
import type { HomeCard } from '@/lib/home-layout';
import { firstNameOf } from '@/lib/join-request';
import { hasRole } from '@/lib/roles';
import { awayEvents, splitSafeguarding, upcoming } from '@/lib/today';
import type { CalendarEvent } from '@/lib/calendar';
import { arriveBy, gameDayOf } from '@/lib/game-day';
import { useNow } from '@/lib/use-now';

/**
 * Today, the first tab: where the member needs to be next and what needs
 * them, then a clear finish. People with one job to do (waiting for approval,
 * a child waiting for a parent, temporary helpers, Studio on its own) get that
 * one screen here instead, with no tab bar.
 */
export default function TodayScreen() {
  const home = useHome();
  return home.single ? <OneScreen which={home.single} /> : <Today />;
}

/** The cards that come before everything else on Today. */
const LEADS: HomeCard[] = ['verification'];

/** Today shows this card as the safeguarding panel, with the safeguarding to-dos in it. */
const AS_PANEL: HomeCard = 'concerns';

/**
 * The daily check-in over Today: the to-do opens it as a sheet, and once it
 * has saved, Today says so for a few seconds with the way to change it.
 */
function useCheckInSheet() {
  const [open, setOpen] = useState(false);
  // When the sheet last saved, while Today is still saying so.
  const [savedAt, setSavedAt] = useState<number | null>(null);
  useEffect(() => {
    if (savedAt === null) return;
    const timer = setTimeout(() => setSavedAt(null), CHECK_IN_SAVED_MS);
    return () => clearTimeout(timer);
  }, [savedAt]);
  // Leaving Today ends it: the check-in is changed from its own page after that.
  useFocusEffect(useCallback(() => () => setSavedAt(null), []));
  return { open, setOpen, saved: savedAt !== null, setSavedAt };
}

function Today() {
  const home = useHome();
  const club = useClub();
  const now = useNow();
  const { profile } = useAuth();
  const checkIn = useCheckInSheet();
  const { reloadMyCheckIn } = home;
  function openCheckIn() {
    // In case it was done or changed on another phone since Today last loaded.
    reloadMyCheckIn();
    checkIn.setOpen(true);
  }
  // A tablet on its side: the calendar on the left, what needs you on the right.
  const sideBySide = useWideLayout(COLUMNS_MIN_WIDTH);
  const { next, alongside, later, laterTitle } = upcoming(home.events ?? [], now);
  // Take attendance is one tap from Today for whoever takes the register.
  // Can't make it, the plan and check-ins are on the session's own page.
  const { approved, ...basics } = useSessionBasics();
  const shortcuts = (event: CalendarEvent | null) =>
    event && approved
      ? sessionActions(event, {
          ...basics,
          now,
          children: [],
          plans: [],
          checkIns: [],
        }).filter((a) => a.kind === 'attendance')
      : [];

  // On the day of one of the member's games, the game day card leads Today
  // (GAME-9); Next up stays under it only for something else coming first.
  const gameDays = club.features.calendar && club.features.gameDayCard;
  const game = gameDays && home.events !== null ? gameDayOf(home.events, now) : null;
  const gameDay = useGameDayCard(game?.fixtureId ?? null, game?.phase === 'over');
  const gameCard =
    game && gameDay.card ? (
      <GameDayCard
        game={game}
        card={gameDay.card}
        playhq={gameDay.playhq}
        now={now}
        arriveBy={arriveBy(game.event, home.events ?? [])}
        actions={game.phase === 'over' ? [] : shortcuts(game.event)}
      />
    ) : null;

  // Christmas, New Year and birthdays (UI-21), after the game day card and
  // swiped through with it. They wait until the game day card and the
  // children's birthdays are known, so a card never slides in before the one
  // being read.
  const celebrating = club.features.celebrations && approved;
  const childrensBirthdays = useChildrensBirthdays(
    celebrating && hasRole(profile, 'guardian'),
    clubToday(now),
  );
  const gameKnown = !gameDays || (home.events !== null && (!game || gameDay.card !== undefined));
  const celebrations =
    celebrating && gameKnown && childrensBirthdays !== null
      ? celebrationsOn({
          now,
          firstName: profile ? firstNameOf(profile) : '',
          dateOfBirth: profile?.date_of_birth ?? profile?.declared_date_of_birth,
          children: childrensBirthdays,
          clubName: club.name,
        })
      : [];
  const bigDays: SwipeCard[] = [
    ...(gameCard ? [{ key: 'game-day', name: 'Game day', card: gameCard }] : []),
    ...celebrations.map((c) => ({
      key: c.key,
      // A child's birthday says whose, so two aren't both "Happy birthday".
      name: c.key.startsWith('birthday-') ? c.title : c.greeting,
      card: <CelebrationCard celebration={c} tall={!!gameCard} />,
    })),
  ];
  const bigDayCards = <SwipeCards testID="big-days" cards={bigDays} />;

  // Holidays and tours, in a small card of their own above Next up (CAL-12).
  const away = home.events !== null ? awayEvents(home.events, now) : [];
  const nextUp =
    club.features.calendar && home.events !== null ? (
      <>
        <AwayCard events={away} now={now} />
        {bigDayCards}
        {gameCard && (!next || next.id === game?.event.id) ? null : (
          <NextUp event={next} alongside={alongside} now={now} actions={shortcuts(next)} />
        )}
      </>
    ) : (
      bigDayCards
    );
  const laterEvents =
    club.features.calendar && home.events !== null && next ? (
      <LaterEvents
        title={laterTitle}
        events={later}
        now={now}
        onOpenCalendar={() => router.navigate('/calendar')}
      />
    ) : null;
  const cards = home.cards('today').filter((card) => card !== AS_PANEL);
  // Safeguarding work leads the day in its own panel, for the people the
  // concerns register is open to; everything else stays under Needs you.
  const registerOpen = home.cards('today').includes(AS_PANEL);
  const { safeguarding, rest } = splitSafeguarding(home.todos);
  const showPanel = registerOpen || safeguarding.length > 0;
  // The work of these weeks (a selection round that is running) sits with what needs you.
  const needsYou = (
    <>
      {cards
        .filter((card) => !LEADS.includes(card))
        .map((card) => (
          <HomeCardView key={card} card={card} />
        ))}
      <NeedsYou
        todos={rest}
        otherWork={safeguarding.length > 0}
        personalTasks={home.personalTasks}
        onToggleTask={home.setTaskDone}
        dailyActions={home.dailyActions}
        onToggleAction={home.setActionDone}
        onSkipAction={home.setActionSkipped}
        onCheckIn={openCheckIn}
        now={now}
      />
      {checkIn.saved ? <CheckInSaved onChange={openCheckIn} /> : null}
    </>
  );

  return (
    <Screen
      tab
      wide
      refreshing={home.refreshing}
      onRefresh={home.onRefresh}
      header={
        <TabHeader>
          <ClubAndDate logo={club.logo} clubName={club.name} now={now} />
        </TabHeader>
      }>
      <Greeting name={home.name} roles={home.roles} titles={home.titles} />

      <PausedRoles />
      <CommitteeCheckDue />
      <StatisticianCheckDue />
      <AdminChildInjuriesClosed />

      {/* A parent's code to confirm who they are, and safeguarding work, lead the day. */}
      {cards
        .filter((card) => LEADS.includes(card))
        .map((card) => (
          <HomeCardView key={card} card={card} />
        ))}
      {showPanel ? (
        <SafeguardingPanel
          todos={safeguarding}
          counts={registerOpen ? home.concernCounts : null}
          opensRegister={registerOpen}
        />
      ) : null}

      {sideBySide ? (
        <Columns
          firstFlex={2}
          secondFlex={3}
          first={
            <>
              {nextUp}
              {laterEvents}
            </>
          }
          second={needsYou}
        />
      ) : (
        <>
          {nextUp}
          {needsYou}
          {laterEvents}
        </>
      )}

      {checkIn.open ? (
        <CheckInSheet
          existing={home.myCheckIn ?? null}
          minor={!!profile && isMinor(profile.date_of_birth, profile.under_17)}
          onSaved={async () => {
            await reloadMyCheckIn();
            checkIn.setSavedAt(Date.now());
          }}
          onClose={() => checkIn.setOpen(false)}
        />
      ) : null}
    </Screen>
  );
}

/** The one screen for someone with one job to do, as it has always been. */
function OneScreen({ which }: { which: SingleScreen }) {
  const theme = useTheme();
  const home = useHome();
  const club = useClub();
  const { profile, paused, waitingForGuardian, signOut } = useAuth();
  const { switchClub } = useClubChoice();
  // A temporary helper and a child waiting for their parent are members with a
  // role and a guide for it, and no Me to find it in.
  const guide =
    profile && (which === 'helper' || which === 'locked')
      ? guideLinks([profile.role])[0]
      : null;

  return (
    <Screen withTopInset refreshing={home.refreshing} onRefresh={home.onRefresh} showVersion wide>
      <HomeHeader
        name={home.name}
        roles={home.roles}
        titles={home.titles}
        logo={club.logo}
        clubName={club.name}
      />

      {which === 'helper' ? (
        <VolunteerOnboarding verificationCode={<VerificationCode />} />
      ) : which === 'locked' ? (
        // Approved, but locked until a verified parent or guardian is linked.
        <>
          <WaitingForGuardian />
          <ThemedText type="small" themeColor="textSecondary">
            If anything worries you, these people can help:
          </ThemedText>
          <SafeguardingContactsCard />
        </>
      ) : which === 'join' ? (
        <JoinStatus />
      ) : (
        <StudioOnly paused={!!paused?.roles.includes('studio')} />
      )}

      <PressableCard onPress={() => router.push('/concern/new')}>
        <ThemedText type="cardTitle">Raise a concern</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          Worried about a child, or something someone said or did? Tell the club safely. If a child
          is in danger now, call 000.
        </ThemedText>
      </PressableCard>

      <View style={styles.footer}>
        {waitingForGuardian ? null : (
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push('/my-details')}
            style={styles.footerLink}>
            <ThemedText type="small" style={{ color: theme.tint }}>
              Your details
            </ThemedText>
          </Pressable>
        )}
        {guide ? (
          <Pressable
            accessibilityRole="link"
            accessibilityLabel={`${guide.title}. Opens in your browser`}
            onPress={() => {
              Linking.openURL(guide.url).catch(() => {});
            }}
            style={styles.footerLink}>
            <ThemedText type="small" style={{ color: theme.tint }}>
              User guide
            </ThemedText>
          </Pressable>
        ) : null}
        <Pressable accessibilityRole="button" onPress={signOut} style={styles.footerLink}>
          <ThemedText type="small" style={{ color: theme.tint }}>
            Sign out
          </ThemedText>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={switchClub} style={styles.footerLink}>
          <ThemedText type="small" style={{ color: theme.tint }}>
            Switch club
          </ThemedText>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push('/delete-account')}
          style={styles.footerLink}>
          <ThemedText type="small" themeColor="textSecondary">
            Delete account
          </ThemedText>
        </Pressable>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  footer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    columnGap: Spacing.three,
  },
  footerLink: {
    paddingVertical: Spacing.two,
  },
});
