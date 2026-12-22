import {
  createContext,
  use,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  Keyboard,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
  type ScrollViewInstance,
} from 'react-native';
import { useFocusEffect, useIsFocused } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppVersion } from '@/components/app-version';
import { ThemedView } from '@/components/themed-view';
import { MaxContentWidth, MaxWideContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/** A tab screen's safe edges: the tab bar looks after the bottom. */
const TAB_EDGES = ['top', 'left', 'right'] as const;

/** Space left above a focused field when it is scrolled into view. */
const FOCUS_MARGIN = 96;

const RevealFocusedInput = createContext<() => void>(() => {});
const ScrollToY = createContext<(y: number) => void>(() => {});
const LastDrag = createContext<() => number>(() => 0);

/** Scrolls the screen so the field being typed in sits above the keyboard. */
export function useRevealFocusedInput() {
  return use(RevealFocusedInput);
}

/**
 * Scrolls the screen to a position within its content. Only ever in answer to
 * something the person just did (UI-12, no snatching).
 */
export function useScrollToY() {
  return use(ScrollToY);
}

/**
 * When the person last started scrolling the screen themselves (a time from
 * `Date.now()`, 0 if never), so anything that scrolls for them can stop once
 * they take over (UI-12).
 */
export function useLastDrag() {
  return use(LastDrag);
}

export function Screen({
  children,
  refreshing,
  onRefresh,
  withTopInset = false,
  gap = Spacing.four,
  stickyHeaderIndices,
  showVersion = false,
  wide = false,
  tab = false,
  header,
  floating,
  footer,
}: {
  children: ReactNode;
  refreshing?: boolean;
  onRefresh?: () => void;
  /** Set on screens without a navigation header. */
  withTopInset?: boolean;
  /** Space between the screen's children. */
  gap?: number;
  /** Children (by position) that stay pinned to the top while scrolling past them. */
  stickyHeaderIndices?: number[];
  /** Shows the app's version and build in small print at the foot (src/components/app-version.tsx). */
  showVersion?: boolean;
  /**
   * Lets the screen use a tablet's width, for screens laid out with Columns or
   * CardGrid (src/components/columns.tsx). Other screens stay MaxContentWidth.
   */
  wide?: boolean;
  /**
   * Set on the screens inside the tab bar (src/app/(tabs)). They have no
   * navigation header, so they keep clear of the status bar themselves; the
   * tab bar already keeps clear of the bottom of the phone; and the version,
   * where one shows, goes to the end of what scrolls, so it doesn't sit on top
   * of the tab bar.
   */
  tab?: boolean;
  /** Stays at the top while the rest scrolls, such as a tab's title bar. */
  header?: ReactNode;
  /**
   * Floats over the foot of the screen, at the right, while the rest scrolls
   * under it: the New message button in Messages. It steps aside for the
   * keyboard. Leave room for it at the end of what scrolls.
   */
  floating?: ReactNode;
  /**
   * Stays under what scrolls, always in reach: a long form's main button, with
   * any error above it. While the keyboard is up there's no room for it, so it
   * goes to the end of what scrolls and can still be reached.
   */
  footer?: ReactNode;
}) {
  const theme = useTheme();
  const scrollRef = useRef<ScrollViewInstance>(null);
  // Screens stay mounted underneath the one on top, and keyboard events reach
  // every one of them. Only the screen being looked at reacts, or a hidden
  // screen can be scrolled out of place by typing on another one.
  const isFocused = useIsFocused();
  // Where the screen is scrolled to and how much there is to scroll, so a
  // screen left scrolled past the end of its content can be put right.
  const scrollY = useRef(0);
  const contentHeight = useRef(0);
  const viewportHeight = useRef(0);
  const dragging = useRef(false);
  const lastDrag = useRef(0);
  const lastDragAt = useCallback(() => lastDrag.current, []);
  // Room under the content for the keyboard to cover. This is added as padding
  // on both platforms rather than letting iOS adjust the scroll insets itself:
  // those insets are native state that could be left behind when a screen lost
  // focus with the keyboard up, so content could be scrolled away into empty
  // space. Padding is part of the layout, so it always comes off again.
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  const revealFocusedInput = useCallback(() => {
    const input = TextInput.State.currentlyFocusedInput();
    const content = scrollRef.current?.getInnerViewRef();
    if (!input || !content) return;
    input.measureLayout(content, (_x, y) => {
      scrollRef.current?.scrollTo({ y: Math.max(0, y - FOCUS_MARGIN), animated: true });
    });
  }, []);

  // When the content is shorter than where the screen is scrolled to (it shrank,
  // or the keyboard room came off), iOS leaves the screen showing empty space.
  // Scroll back so the end of the content is in view.
  const keepContentInView = useCallback(() => {
    if (dragging.current) return;
    const maxY = Math.max(0, contentHeight.current - viewportHeight.current);
    if (scrollY.current > maxY + 1) {
      scrollY.current = maxY;
      scrollRef.current?.scrollTo({ y: maxY, animated: false });
    }
  }, []);

  useEffect(() => {
    if (!isFocused) return;
    // iOS announces the keyboard before it moves, so the room is ready as it
    // slides up. Android only says once it is up.
    const ios = Platform.OS === 'ios';
    const shown = Keyboard.addListener(ios ? 'keyboardWillShow' : 'keyboardDidShow', (event) => {
      setKeyboardHeight(event.endCoordinates.height);
      // Wait a frame for the extra room to be laid out.
      requestAnimationFrame(revealFocusedInput);
    });
    const hidden = Keyboard.addListener(ios ? 'keyboardWillHide' : 'keyboardDidHide', () =>
      setKeyboardHeight(0),
    );
    return () => {
      shown.remove();
      hidden.remove();
      setKeyboardHeight(0);
    };
  }, [isFocused, revealFocusedInput]);

  // Coming back to a screen that shrank while away puts its content back in view.
  useFocusEffect(keepContentInView);

  const scrollToY = useCallback(
    (y: number) => scrollRef.current?.scrollTo({ y: Math.max(0, y), animated: true }),
    [],
  );

  return (
    <ScrollToY value={scrollToY}>
      <LastDrag value={lastDragAt}>
        <RevealFocusedInput value={revealFocusedInput}>
          <ThemedView style={styles.container}>
            <SafeAreaView
              style={[styles.safeArea, wide && styles.wide]}
              edges={tab ? TAB_EDGES : withTopInset ? undefined : ['bottom', 'left', 'right']}>
              {header ? <View style={styles.header}>{header}</View> : null}
              <ScrollView
                ref={scrollRef}
                contentContainerStyle={[
                  styles.content,
                  { gap },
                  keyboardHeight > 0 && { paddingBottom: keyboardHeight + Spacing.four },
                ]}
                stickyHeaderIndices={stickyHeaderIndices}
                keyboardShouldPersistTaps="handled"
                keyboardDismissMode="interactive"
                scrollEventThrottle={16}
                onScroll={(event) => {
                  scrollY.current = event.nativeEvent.contentOffset.y;
                }}
                onScrollBeginDrag={() => {
                  dragging.current = true;
                  lastDrag.current = Date.now();
                }}
                onScrollEndDrag={() => {
                  dragging.current = false;
                }}
                onMomentumScrollEnd={keepContentInView}
                onContentSizeChange={(_width, height) => {
                  contentHeight.current = height;
                  keepContentInView();
                }}
                onLayout={(event) => {
                  viewportHeight.current = event.nativeEvent.layout.height;
                  keepContentInView();
                }}
                refreshControl={
                  onRefresh ? (
                    <RefreshControl refreshing={refreshing ?? false} onRefresh={onRefresh} />
                  ) : undefined
                }>
                {children}
                {footer && keyboardHeight > 0 ? <View style={styles.footerRow}>{footer}</View> : null}
                {tab && showVersion ? <AppVersion /> : null}
              </ScrollView>
              {/*
                No FirstPass logo inside the app: the app icon and the opening
                screen carry the brand (Matt, 26 November 2026). The version
                stays at the foot of the few screens that show it, and steps
                aside for the keyboard.
              */}
              {footer && keyboardHeight === 0 ? (
                <View
                  testID="screen-footer"
                  style={[
                    styles.footer,
                    styles.footerRow,
                    { borderTopColor: theme.backgroundSelected },
                  ]}>
                  {footer}
                </View>
              ) : null}
              {showVersion && !tab && keyboardHeight === 0 ? (
                <View style={styles.version}>
                  <AppVersion />
                </View>
              ) : null}
              {floating && keyboardHeight === 0 ? (
                // Only the button takes touches; the list under the rest still scrolls.
                <View style={styles.floating} pointerEvents="box-none">
                  {floating}
                </View>
              ) : null}
            </SafeAreaView>
          </ThemedView>
        </RevealFocusedInput>
      </LastDrag>
    </ScrollToY>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
  },
  safeArea: {
    flex: 1,
    width: '100%',
    maxWidth: MaxContentWidth,
  },
  wide: {
    maxWidth: MaxWideContentWidth,
  },
  header: {
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.three,
    paddingBottom: Spacing.two,
  },
  content: {
    padding: Spacing.four,
  },
  footer: {
    borderTopWidth: 1,
    paddingHorizontal: Spacing.four,
    paddingVertical: 12,
  },
  footerRow: {
    gap: Spacing.two,
  },
  version: {
    paddingVertical: Spacing.two,
  },
  floating: {
    position: 'absolute',
    right: Spacing.four,
    bottom: Spacing.three,
  },
});
