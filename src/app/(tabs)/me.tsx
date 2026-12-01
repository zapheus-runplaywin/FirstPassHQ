import { router } from 'expo-router';
import { Linking, Pressable, StyleSheet, View } from 'react-native';

import { CardGrid } from '@/components/columns';
import { HomeCardView, SECTION_CARDS } from '@/components/home/cards';
import { FeatureCard } from '@/components/home/feature-card';
import { SectionTitle, TabHeader } from '@/components/home/tab-header';
import { SafeguardingContactsCard } from '@/components/safeguarding';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { Card } from '@/components/ui';
import { BrandFonts, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { isMinor } from '@/lib/age';
import { useAuth } from '@/lib/auth';
import { useClubChoice } from '@/lib/club-choice';
import { guideLinks } from '@/lib/guides';
import { useHome } from '@/lib/home';
import { rolesOf } from '@/lib/roles';

/**
 * Me, the last tab: the member's own records, their tasks, who to talk to
 * about a child's safety, the user guide for each of their roles, and their
 * account. Anything of theirs that has no hub to live in lands here too, so
 * nothing they could reach before is lost.
 */
export default function MeScreen() {
  const home = useHome();
  const { profile, session, signOut, paused } = useAuth();
  const { switchClub, club } = useClubChoice();
  // Paused roles count: a coach waiting on a check still reads the coaches' guide.
  const guides = profile
    ? guideLinks(club?.code, [...rolesOf(profile), ...(paused?.roles ?? [])])
    : [];
  // The tip about AI assistants is for adults: most assistants are for people
  // 18 and over, and the app doesn't send a child to another service.
  const adult = !!profile && !isMinor(profile.date_of_birth, profile.under_17);
  const theme = useTheme();
  const cards = home.cards('me');
  const tiles = cards.filter((card) => !SECTION_CARDS.includes(card));
  const sections = cards.filter((card) => SECTION_CARDS.includes(card));
  const tasks = home.personalTasks.length;

  return (
    <Screen
      tab
      wide
      showVersion
      refreshing={home.refreshing}
      onRefresh={home.onRefresh}
      header={<TabHeader title="Me" />}>
      <View style={styles.who}>
        <ThemedText style={styles.name} numberOfLines={2}>
          {profile?.full_name || profile?.preferred_name || session?.user.email || home.name}
        </ThemedText>
        {home.roles ? (
          <ThemedText type="small" themeColor="textSecondary">
            {home.roles}
          </ThemedText>
        ) : null}
      </View>

      <CardGrid gap={Spacing.two}>
        <FeatureCard
          icon="user"
          title="Your details"
          detail="Your name, contact details and notifications"
          onPress={() => router.push('/my-details')}
        />
        {tiles.map((card) => (
          <HomeCardView key={card} card={card} />
        ))}
        <FeatureCard
          icon="check-circle"
          title="Your tasks"
          detail={tasks > 0 ? `${tasks} to do` : 'Your own list of things to remember'}
          onPress={() => router.push('/tasks')}
        />
      </CardGrid>

      {sections.map((card) => (
        <HomeCardView key={card} card={card} />
      ))}

      <View style={styles.section}>
        <SectionTitle>Safety</SectionTitle>
        <FeatureCard
          icon="shield"
          title="Raise a concern"
          detail="Worried about a child, or something someone said or did? Tell the club safely. If a child is in danger now, call 000."
          onPress={() => router.push('/concern/new')}
        />
        <SafeguardingContactsCard />
      </View>

      {guides.length > 0 ? (
        <View style={styles.section}>
          <SectionTitle>Help</SectionTitle>
          <CardGrid gap={Spacing.two}>
            {guides.map((guide) => (
              <FeatureCard
                key={guide.role}
                icon="book-open"
                title={guide.title}
                detail="Made for reading on your phone. Opens in your browser, with a version to print."
                onPress={() => {
                  Linking.openURL(guide.url).catch(() => {});
                }}
              />
            ))}
          </CardGrid>
          {adult ? (
            <Card>
              <ThemedText type="smallBold">Ask an AI assistant</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                Rather ask than read? Give the AI-ready version of your guide to an AI assistant
                you use, and ask it how to do something in the app. Keep real names and details
                out of your questions.
              </ThemedText>
              {guides.map((guide) => (
                <Pressable
                  key={guide.role}
                  accessibilityRole="link"
                  accessibilityLabel={`${guide.title}, AI-ready version. Opens in your browser`}
                  onPress={() => {
                    Linking.openURL(guide.textUrl).catch(() => {});
                  }}
                  style={styles.textLink}>
                  <ThemedText type="small" style={{ color: theme.tint }}>
                    Get the AI-ready guide for {guide.readers}
                  </ThemedText>
                </Pressable>
              ))}
            </Card>
          ) : null}
        </View>
      ) : null}

      <View style={styles.section}>
        <SectionTitle>Account</SectionTitle>
        <CardGrid gap={Spacing.two}>
          {/* Delete account lives inside My account, away from Switch club and
              Sign out, so it can't be tapped for one of them. */}
          <FeatureCard
            icon="settings"
            title="My account"
            detail="How you sign in, and deleting your account"
            onPress={() => router.push('/my-account')}
          />
          <FeatureCard icon="repeat" title="Switch club" onPress={switchClub} />
          <FeatureCard icon="log-out" title="Sign out" onPress={signOut} />
        </CardGrid>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  who: {
    gap: Spacing.half,
  },
  name: {
    fontFamily: BrandFonts.extraBold,
    fontSize: 22,
    lineHeight: 28,
  },
  section: {
    gap: Spacing.two,
  },
  // Tall enough to tap.
  textLink: {
    minHeight: 44,
    justifyContent: 'center',
  },
});
