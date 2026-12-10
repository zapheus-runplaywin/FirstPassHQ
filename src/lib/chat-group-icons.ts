import type { IconName } from '@/components/icon';
import { CalendarColors, type CalendarColor } from '@/constants/calendar-colors';

/**
 * The icon and colour an admin can give a chat group, in place of the default
 * group icon (Matt, 10 December 2026; docs/specs/messages-and-chat.md, MSG-19).
 * Set lists only, never a photo or an upload, and they belong to the group,
 * not to a member. The database checks the same lists
 * (20261210200000_chat_group_icons.sql).
 */
export const GROUP_ICON_CHOICES = [
  { key: 'star', label: 'Star' },
  { key: 'award', label: 'Award' },
  { key: 'flag', label: 'Flag' },
  { key: 'target', label: 'Target' },
  { key: 'heart', label: 'Heart' },
  { key: 'shield', label: 'Shield' },
  { key: 'activity', label: 'Pulse' },
  { key: 'calendar', label: 'Calendar' },
  { key: 'clipboard', label: 'Clipboard' },
  { key: 'briefcase', label: 'Briefcase' },
  { key: 'bell', label: 'Bell' },
  { key: 'home', label: 'Home' },
  { key: 'smile', label: 'Smile' },
  { key: 'trending-up', label: 'Trending up' },
  { key: 'book-open', label: 'Book' },
  { key: 'camera', label: 'Camera' },
  { key: 'video', label: 'Video' },
  { key: 'phone', label: 'Phone' },
  { key: 'mail', label: 'Envelope' },
  { key: 'radio', label: 'Radio' },
  { key: 'grid', label: 'Grid' },
  { key: 'play', label: 'Play' },
  { key: 'map-pin', label: 'Map pin' },
] as const satisfies readonly { key: IconName; label: string }[];

/** A solid circle of block colour, with nothing in it. */
export const SOLID = 'solid';

/** The colour a solid circle takes when an admin picks it before any colour. */
export const FIRST_COLOUR: CalendarColor = 'blue';

/** How a group's circle looks: both null is the default group icon. */
export type GroupLook = { icon: string | null; colour: string | null };

export const DEFAULT_LOOK: GroupLook = { icon: null, colour: null };

const ICONS = new Set<string>(GROUP_ICON_CHOICES.map((c) => c.key));

/**
 * What to draw for a group: its icon (the default group icon for none, or one
 * this version doesn't know), its colour as a hex string when it has one this
 * version knows, and whether it is a solid circle. A solid circle with no
 * colour it knows falls back to the default icon.
 */
export function groupCircle(look: GroupLook | undefined): {
  icon: IconName;
  hex: string | null;
  solid: boolean;
} {
  const colour = look?.colour;
  const hex = colour && colour in CalendarColors ? CalendarColors[colour as CalendarColor].hex : null;
  const solid = look?.icon === SOLID && !!hex;
  const icon = look?.icon && ICONS.has(look.icon) ? (look.icon as IconName) : 'users';
  return { icon, hex, solid };
}

/** The looks of the member's groups, by group, from `my_chat_group_icons`. */
export function groupLooks(data: unknown): Map<string, GroupLook> {
  const rows = (data as { group_id: string; icon: string | null; colour: string | null }[] | null) ?? [];
  return new Map(rows.map((r) => [r.group_id, { icon: r.icon ?? null, colour: r.colour ?? null }]));
}

/**
 * The look after an admin taps an icon: a solid circle takes a first colour
 * when it has none.
 */
export function withIcon(look: GroupLook, icon: string | null): GroupLook {
  return { icon, colour: icon === SOLID ? (look.colour ?? FIRST_COLOUR) : look.colour };
}

/** The look after an admin taps a colour: a solid circle with no colour goes back to the default icon. */
export function withColour(look: GroupLook, colour: string | null): GroupLook {
  return { icon: look.icon === SOLID && !colour ? null : look.icon, colour };
}
