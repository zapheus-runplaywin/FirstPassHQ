import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Columns } from '@/components/columns';
import { HomeCardView, SECTION_CARDS } from '@/components/home/cards';
import { FeatureCard } from '@/components/home/feature-card';
import { BackToToday, SectionTitle, TabHeader } from '@/components/home/tab-header';
import { RowGroup } from '@/components/row-group';
import { SafeguardingContactsCard } from '@/components/safeguarding';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { BrandFonts, Spacing } from '@/constants/theme';
import { useAuth } from '@/lib/auth';
import { useFeature } from '@/lib/club';
import { useClubChoice } from '@/lib/club-choice';
import { guideLinks } from '@/lib/guides';
import { useHome } from '@/lib/home';
import { canPickPictureEmoji } from '@/lib/picture-emoji';
import { rolesOf } from '@/lib/roles';

/**
 * Me & Help, opened from the member's name on Today (it has no button in the
 * tab bar since 17 December 2026). Their picture, name and roles are on Today
 * only, so the two screens don't look alike (Matt, 30 December 2026). It has
 * the member's own records and tasks, who to talk to about a child's safety,
 * then Help and their account, each a plain row so all of it fits on one or two
 * screens, with Safety standing out from them (UI-24). Anything of theirs that
 * has no hub to live in lands here too, so nothing they could reach before is
 * lost.
 */
export default function MeScreen() {
  const home = useHome();
  const { profile, signOut, paused } = useAuth();
  const { switchClub } = useClubChoice();
  // Paused roles count: a coach waiting on a check still reads the coaches' guide.
  const hasGuides =
    !!profile && guideLinks([...rolesOf(profile), ...(paused?.roles ?? [])]).length > 0;
  const cards = home.cards('me');
  const tiles = cards.filter((card) => !SECTION_CARDS.includes(card));
  const sections = cards.filter((card) => SECTION_CARDS.includes(card));
  const tasks = home.personalTasks.length;
  const canPick = canPickPictureEmoji(profile, useFeature('pictureEmojiUnder18'));

  return (
    <Screen
      tab
      wide
      showVersion
      refreshing={home.refreshing}
      onRefresh={home.onRefresh}
      header={
        <TabHeader>
          <BackToToday />
        </TabHeader>
      }>
      <ThemedText style={styles.title} accessibilityRole="header">
        Me & Help
      </ThemedText>
      {/* On a tablet on its side, what's yours is beside who to call and your account. */}
      <Columns
        first={
          <>
            <RowGroup>
              <FeatureCard
                icon="user"
                title="Your details"
                onPress={() => router.push('/my-details')}
              />
              <FeatureCard icon="bell" title="Notifications" onPress={() => router.push('/notifications')} />
              {/* Under 18s only once the club turns on their switch (UI-13). */}
              {canPick ? (
                <FeatureCard
                  icon="smile"
                  title="Your picture"
                  onPress={() => router.push('/my-picture')}
                />
              ) : null}
              {tiles.map((card) => (
                <HomeCardView key={card} card={card} />
              ))}
              <FeatureCard
                icon="check-circle"
                title="Your tasks"
                detail={tasks > 0 ? `${tasks} to do` : 'None to do'}
                onPress={() => router.push('/tasks')}
              />
            </RowGroup>

            {sections.map((card) => (
              <HomeCardView key={card} card={card} />
            ))}
          </>
        }
        second={
          <>
            {/* A heading and a card of its own, so nobody has to look for it (Matt, 23 December 2026). */}
            <View style={styles.section}>
              <SectionTitle>Safety</SectionTitle>
              <FeatureCard
                icon="shield"
                title="Raise a concern with the club"
                detail="Worried about a child, or something someone said or did? Tell the club safely."
                onPress={() => router.push('/concern/new')}
              />
              <SafeguardingContactsCard />
            </View>

            <RowGroup>
              {hasGuides ? (
                <FeatureCard
                  icon="help-circle"
                  title="Help"
                  detail="Videos and guides"
                  onPress={() => router.push('/help')}
                />
              ) : null}
              {/* Delete account lives inside My account, away from Switch club and
            Sign out, so it can't be tapped for one of them. */}
              <FeatureCard
                icon="settings"
                title="My account"
                onPress={() => router.push('/my-account')}
              />
              <FeatureCard icon="repeat" title="Switch club" onPress={switchClub} />
              <FeatureCard icon="log-out" title="Sign out" opens={false} onPress={signOut} />
            </RowGroup>
          </>
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: Spacing.two,
  },
  title: {
    fontFamily: BrandFonts.extraBold,
    fontSize: 26,
    lineHeight: 32,
  },
});
