import { usePathname } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { useEffect } from 'react';
import { Platform, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon, type IconName } from '@/components/icon';
import { BrandFonts } from '@/constants/theme';
import { useWideLayout } from '@/hooks/use-layout';
import { useTheme } from '@/hooks/use-theme';
import { useClub } from '@/lib/club';
import { clubWaitingTotal } from '@/lib/club-areas';
import { HomeProvider, useHome } from '@/lib/home';
import {
  HUB_TITLES,
  HUBS,
  TAB_LABEL_REACH,
  tabLabelSize,
  tabsFor,
  type HubName,
} from '@/lib/home-layout';
import { useRouteAccess } from '@/lib/route-access';
import { useClubAreas } from '@/lib/use-club-areas';

/**
 * The tab bar: Today, Calendar, Messages and a button for each of the
 * member's hubs (Team, Family, Club). Me has no button: the member's name on
 * Today opens it. Which tabs a member has is src/lib/home-layout.ts; what they
 * share is loaded once here (src/lib/home.tsx).
 *
 * Every other screen opens over the tabs from the root stack
 * (src/app/_layout.tsx) with a back button, so the bar never has to guess
 * which tab a deeper screen belongs to.
 */
export default function TabsLayout() {
  return (
    <HomeProvider>
      <TabBar />
    </HomeProvider>
  );
}

const HUB_ICONS: Record<HubName, IconName> = {
  team: 'users',
  family: 'heart',
  club: 'briefcase',
};

/** Where a tab the member doesn't have sends them (ACC-6). */
const TODAY = { name: 'index' };

/** The bar's height on a phone, before the space the phone keeps at the bottom. */
const TAB_BAR_HEIGHT = 60;

function tabIcon(name: IconName) {
  function TabIcon({ color, size }: { color: unknown; size: number }) {
    return <Icon name={name} size={size} color={typeof color === 'string' ? color : undefined} />;
  }
  return TabIcon;
}

function TabBar() {
  const theme = useTheme();
  const { features } = useClub();
  const can = useRouteAccess();
  const { single, hubs, getsMessages, unreadCount, reloadUnread, activityNew } = useHome();
  // On a tablet the bar becomes a rail down the left, so the screen keeps its height.
  const wide = useWideLayout();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();

  // The unread count follows the member from tab to tab.
  useEffect(() => {
    reloadUnread();
  }, [pathname, reloadUnread]);

  const tabs = tabsFor({
    single: !!single,
    calendar: features.calendar && can.open,
    messages: features.messages && can.readMessages,
    hubs,
  });
  // Labels shrink only where the longest wouldn't fit whole, such as six
  // buttons on the narrowest phones.
  const labelSize = wide ? 11 : tabLabelSize(tabs.length, width);
  // Me is a route of the bar with no button, so VoiceOver's "2 of 5" counts
  // the buttons that show rather than every route.
  const spoken = (name: (typeof tabs)[number], title: string) =>
    Platform.OS === 'ios'
      ? `${title}, tab, ${tabs.indexOf(name) + 1} of ${tabs.length}`
      : undefined;
  const childChanges = Object.values(activityNew).reduce((sum, n) => sum + n, 0);
  // Work waiting in the Club tab's areas, such as requests to join.
  const clubWaiting = clubWaitingTotal(useClubAreas());
  const badgeStyle = {
    backgroundColor: theme.accent,
    color: theme.onAccent,
    fontFamily: BrandFonts.bold,
  };

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: theme.tint,
        tabBarInactiveTintColor: theme.textSecondary,
        tabBarPosition: wide ? 'left' : 'bottom',
        tabBarVariant: wide ? 'material' : 'uikit',
        tabBarLabelPosition: 'below-icon',
        tabBarLabelStyle: {
          fontFamily: BrandFonts.bold,
          fontSize: labelSize,
          lineHeight: 14,
          // A label may use most of its button's own padding, so six fit the narrowest phone.
          ...(wide
            ? null
            : {
                marginHorizontal: -TAB_LABEL_REACH,
                maxWidth: width / Math.max(tabs.length, 1) - 2 * (5 - TAB_LABEL_REACH),
              }),
        },
        tabBarBadgeStyle: badgeStyle,
        // People with one job to do keep one screen and no bar.
        tabBarStyle: single
          ? { display: 'none' }
          : {
              backgroundColor: theme.background,
              borderTopColor: theme.backgroundSelected,
              borderRightColor: theme.backgroundSelected,
              // Room for the icon and a Montserrat label, clear of the home indicator.
              ...(wide ? null : { height: TAB_BAR_HEIGHT + insets.bottom, paddingTop: 6 }),
            },
        sceneStyle: { backgroundColor: theme.background },
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Today',
          tabBarIcon: tabIcon('home'),
          tabBarAccessibilityLabel: spoken('index', 'Today'),
        }}
      />
      <Tabs.Protected redirectTo={TODAY} guard={tabs.includes('calendar')}>
        <Tabs.Screen
          name="calendar"
          options={{
            title: 'Calendar',
            tabBarIcon: tabIcon('calendar'),
            tabBarAccessibilityLabel: spoken('calendar', 'Calendar'),
          }}
        />
      </Tabs.Protected>
      <Tabs.Protected redirectTo={TODAY} guard={tabs.includes('messages')}>
        <Tabs.Screen
          name="messages"
          options={{
            title: 'Messages',
            tabBarAccessibilityLabel: spoken('messages', 'Messages'),
            tabBarIcon: tabIcon('message-square'),
            tabBarBadge: getsMessages && unreadCount > 0 ? unreadCount : undefined,
          }}
        />
      </Tabs.Protected>
      {HUBS.map((name) => (
        <Tabs.Protected key={name} redirectTo={TODAY} guard={hubs.includes(name)}>
          <Tabs.Screen
            name={name}
            options={{
              title: HUB_TITLES[name],
              tabBarAccessibilityLabel: spoken(name, HUB_TITLES[name]),
              tabBarIcon: tabIcon(HUB_ICONS[name]),
              tabBarBadge:
                name === 'family' && childChanges > 0
                  ? childChanges
                  : name === 'club' && clubWaiting > 0
                    ? clubWaiting
                    : undefined,
            }}
          />
        </Tabs.Protected>
      ))}
      {/* Me has no button: the member's name on Today opens it. */}
      <Tabs.Protected redirectTo={TODAY} guard={!single}>
        <Tabs.Screen name="me" options={{ title: 'Me & Help', tabBarItemStyle: { display: 'none' } }} />
      </Tabs.Protected>
    </Tabs>
  );
}
