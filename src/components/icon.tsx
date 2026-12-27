import { StyleSheet, Text, View, type StyleProp, type TextStyle } from 'react-native';

import { useTheme } from '@/hooks/use-theme';

/**
 * The app's icons: the Feather set (MIT, assets/fonts/Feather-LICENSE.txt),
 * shipped as one font file with the app's own code. No icon package is
 * installed, so an icon can go out in an over-the-air update.
 *
 * Only the icons the app uses are named here. To add one, look its code up at
 * feathericons.com (the font's glyph map) and add a line.
 */
const GLYPHS = {
  activity: 61696,
  'alert-circle': 61698,
  'alert-triangle': 61700,
  archive: 61707,
  'arrow-down': 61708,
  'arrow-up': 61716,
  award: 61721,
  'bar-chart-2': 61723,
  bell: 61726,
  'bell-off': 61727,
  'book-open': 61731,
  briefcase: 61734,
  calendar: 61735,
  camera: 61736,
  check: 61739,
  'check-circle': 61740,
  'check-square': 61741,
  'chevron-down': 61742,
  'chevron-left': 61743,
  'chevron-right': 61744,
  'chevron-up': 61745,
  clipboard: 61752,
  clock: 61753,
  'credit-card': 61777,
  download: 61787,
  'edit-2': 61792,
  'edit-3': 61793,
  eye: 61795,
  'eye-off': 61796,
  file: 61801,
  'file-text': 61804,
  filter: 61806,
  flag: 61807,
  folder: 61808,
  grid: 61821,
  heart: 61825,
  'help-circle': 61826,
  home: 61828,
  image: 61829,
  inbox: 61830,
  info: 61831,
  list: 61841,
  lock: 61843,
  'log-out': 61845,
  mail: 61846,
  map: 61847,
  'map-pin': 61848,
  'message-square': 61854,
  'more-horizontal': 61864,
  paperclip: 61873,
  phone: 61878,
  play: 61886,
  plus: 61888,
  'plus-circle': 61889,
  radio: 61894,
  repeat: 61897,
  search: 61904,
  send: 61905,
  settings: 61907,
  shield: 61910,
  slash: 61919,
  sliders: 61920,
  smile: 61922,
  square: 61924,
  star: 61925,
  sun: 61927,
  target: 61933,
  'toggle-right': 61939,
  'trash-2': 61942,
  'trending-up': 61945,
  user: 61957,
  'user-check': 61958,
  'user-plus': 61960,
  users: 61962,
  video: 61963,
  x: 61974,
  'x-circle': 61975,
} as const;

export type IconName = keyof typeof GLYPHS;

/** The font family the icons are drawn in, loaded in the root layout. */
export const ICON_FONT_FAMILY = 'Feather';

/** For the root layout's `useFonts`, beside Montserrat. */
export const iconFonts = {
  // A relative path: Jest maps "@/" to src/, and the fonts live outside it.
  [ICON_FONT_FAMILY]: require('../../assets/fonts/Feather.ttf'),
};

export const ICON_NAMES = Object.keys(GLYPHS) as IconName[];

/**
 * Where the extra copies of a heavy icon sit, as a share of its size: eight
 * around a ring, so every line grows the same on all sides.
 */
const HEAVY_RING = Array.from({ length: 8 }, (_, i) => {
  const angle = (i * Math.PI) / 4;
  return { x: Math.cos(angle), y: Math.sin(angle) };
});

/**
 * How far a heavy icon's copies sit from the middle, as a share of its size.
 * Feather's lines are 2 of its 24 units (about 0.083 of the size); this adds
 * about 0.07, so the lines come out a little under twice as thick.
 */
export const HEAVY_SPREAD = 0.035;

/**
 * One icon. It is decoration: screen readers skip it, so whatever it sits in
 * needs its own words or label.
 *
 * `heavy` draws its lines thicker (Matt, 17 December 2026: "make the icon
 * line weights heavier", for chat group circles). The font has one weight,
 * so the glyph is drawn again eight times around a small ring, which
 * thickens every line evenly and still works over the air.
 */
export function Icon({
  name,
  size = 20,
  color,
  style,
  heavy = false,
}: {
  name: IconName;
  size?: number;
  /** Defaults to the club's text colour. */
  color?: string;
  style?: StyleProp<TextStyle>;
  /** Thicker lines. */
  heavy?: boolean;
}) {
  const theme = useTheme();
  const glyph = String.fromCodePoint(GLYPHS[name]);
  const look = [
    styles.icon,
    { fontSize: size, lineHeight: size, width: size, height: size, color: color ?? theme.text },
  ];
  if (!heavy) {
    return (
      <Text
        accessible={false}
        accessibilityElementsHidden
        importantForAccessibility="no"
        aria-hidden
        allowFontScaling={false}
        selectable={false}
        style={[...look, style]}>
        {glyph}
      </Text>
    );
  }
  const spread = size * HEAVY_SPREAD;
  return (
    <View
      testID="icon-heavy"
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      aria-hidden
      pointerEvents="none"
      style={[{ width: size, height: size }, style]}>
      {[{ x: 0, y: 0 }, ...HEAVY_RING].map((at, i) => (
        <Text
          key={i}
          allowFontScaling={false}
          selectable={false}
          style={[
            ...look,
            styles.layer,
            { transform: [{ translateX: at.x * spread }, { translateY: at.y * spread }] },
          ]}>
          {glyph}
        </Text>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  icon: {
    fontFamily: ICON_FONT_FAMILY,
    fontWeight: 'normal',
    fontStyle: 'normal',
    textAlign: 'center',
  },
  layer: {
    position: 'absolute',
    left: 0,
    top: 0,
  },
});
