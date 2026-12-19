import { StyleSheet } from 'react-native';

import { CardGrid, Columns } from '@/components/columns';
import { HomeCardView, SECTION_CARDS } from '@/components/home/cards';
import { ClubHub } from '@/components/home/club-hub';
import { TabHeader } from '@/components/home/tab-header';
import { ReadinessTiles, TeamPeople } from '@/components/home/team-hub';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useAuth } from '@/lib/auth';
import { useHome } from '@/lib/home';
import { HUB_TITLES, type HomeCard, type HubName } from '@/lib/home-layout';
import { rolesOf } from '@/lib/roles';
import { readinessTiles, staffKind } from '@/lib/team-hub';
import { useClubAreas } from '@/lib/use-club-areas';

/** What each hub leads with, before its other cards. */
const LEADS: Record<HubName, HomeCard[]> = {
  // How the athletes are going comes first (the readiness tiles), then the
  // tools for looking after them, then each squad or team and its people.
  team: [],
  // Your children first, one card each.
  family: ['children'],
  club: [],
};

/** What each hub ends with, after its other cards. */
const LAST: Record<HubName, HomeCard[]> = {
  team: [],
  // Adding another child is rare once a child is linked.
  family: ['guardianOf'],
  club: [],
};

const EMPTY: Record<HubName, string> = {
  team: 'Nothing for your squads and teams yet.',
  family: 'Nothing for your family yet.',
  club: 'Nothing for the club yet.',
};

/**
 * A hub: a tab named for what the member looks after. Team for athletes,
 * coaches, managers and physios; Family for parents and guardians; Club for
 * the committee and admins. Someone with more than one has a button for each
 * in the tab bar. Every card here opens a screen that has its own rule for who may
 * open it (src/lib/route-access.ts).
 *
 * Club groups what it holds into areas (src/components/home/club-hub.tsx).
 * Team leads with readiness tiles for coaches, managers and physios and ends
 * with each squad or team's people (src/components/home/team-hub.tsx).
 */
export function HubScreen({ hub }: { hub: HubName }) {
  const home = useHome();
  const { profile, memberships } = useAuth();
  const areas = useClubAreas();
  const inAreas = hub === 'club';
  const isTeam = hub === 'team';
  const cards = inAreas ? [] : home.cards(hub);
  // A parent with no child linked yet starts with adding one.
  const nothingToLead = !LEADS[hub].some((card) => cards.includes(card));
  const leads = (nothingToLead ? [...LEADS[hub], ...LAST[hub]] : LEADS[hub]).filter((card) =>
    cards.includes(card),
  );
  const last = LAST[hub].filter((card) => cards.includes(card) && !leads.includes(card));
  const rest = cards.filter((card) => !leads.includes(card) && !last.includes(card));
  // Team: check-ins, attendance and injuries as tiles that lead with their
  // number, for the people who look after a squad or team. An athlete's own
  // injuries are an ordinary card, like their attendance and community hours.
  const kind = staffKind(profile ? rolesOf(profile) : [], memberships);
  const readiness = isTeam && kind ? readinessTiles(rest, kind) : [];
  const tiles = rest.filter(
    (card) => !SECTION_CARDS.includes(card) && !readiness.includes(card),
  );
  const sections = rest.filter((card) => SECTION_CARDS.includes(card));
  const tools = (
    <>
      <ReadinessTiles cards={readiness} />
      {tiles.length > 0 ? (
        <CardGrid gap={Spacing.two}>
          {tiles.map((card) => (
            <HomeCardView key={card} card={card} />
          ))}
        </CardGrid>
      ) : null}
    </>
  );
  const people = sections.map((card) =>
    // In Team, a squad or team shows its people too.
    isTeam && card === 'groups' ? <TeamPeople key={card} /> : <HomeCardView key={card} card={card} />,
  );

  return (
    <Screen
      tab
      wide
      refreshing={home.refreshing}
      onRefresh={home.onRefresh}
      header={<TabHeader title={HUB_TITLES[hub]} />}>
      {inAreas ? <ClubHub areas={areas} /> : null}
      {leads.map((card) => (
        <HomeCardView key={card} card={card} />
      ))}
      {isTeam && people.length > 0 && (readiness.length > 0 || tiles.length > 0) ? (
        // On a wide tablet the tools sit beside the people, so neither is below the fold.
        <Columns gap={Spacing.three} first={tools} second={people} />
      ) : (
        <>
          {tools}
          {people}
        </>
      )}
      {last.map((card) => (
        <HomeCardView key={card} card={card} />
      ))}
      {cards.length === 0 && (!inAreas || areas.length === 0) ? (
        <ThemedText type="small" themeColor="textSecondary" style={styles.empty}>
          {EMPTY[hub]}
        </ThemedText>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  empty: {
    textAlign: 'center',
    paddingVertical: Spacing.four,
  },
});
