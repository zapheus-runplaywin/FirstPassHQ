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

/**
 * The solid circle of block colour the first version offered. The app no
 * longer offers it (Matt, 17 December 2026: "Rather than have a solid icon,
 * instead have the ability to invert the colours"); a group that has one is
 * drawn as the group icon, inverted.
 */
export const SOLID = 'solid';

/**
 * How a group's circle looks: icon and colour null is the default group icon.
 * `inverted` fills the circle with the colour and cuts the icon out of it; a
 * club whose database doesn't know it leaves it out.
 */
export type GroupLook = { icon: string | null; colour: string | null; inverted?: boolean };

export const DEFAULT_LOOK: GroupLook = { icon: null, colour: null, inverted: false };

const ICONS = new Set<string>(GROUP_ICON_CHOICES.map((c) => c.key));

/**
 * What to draw for a group: its icon (the default group icon for none, or one
 * this version doesn't know), its colour as a hex string when it has one this
 * version knows, and whether it is inverted: filled with the colour (the
 * text colour when it has none) with the icon cut out of it. The old solid
 * circle is drawn as the group icon inverted.
 */
export function groupCircle(look: GroupLook | undefined): {
  icon: IconName;
  hex: string | null;
  inverted: boolean;
} {
  const colour = look?.colour;
  const hex = colour && colour in CalendarColors ? CalendarColors[colour as CalendarColor].hex : null;
  const solid = look?.icon === SOLID;
  const inverted = !!look?.inverted || (solid && !!hex);
  const icon = look?.icon && ICONS.has(look.icon) ? (look.icon as IconName) : 'users';
  return { icon, hex, inverted };
}

/** Whether the chooser shows Invert colours on: as the circle is drawn. */
export function isInverted(look: GroupLook): boolean {
  return groupCircle(look).inverted;
}

/** The looks of the member's groups, by group, from `my_chat_group_icons`. */
export function groupLooks(data: unknown): Map<string, GroupLook> {
  const rows =
    (data as { group_id: string; icon: string | null; colour: string | null; inverted?: boolean | null }[] | null) ?? [];
  return new Map(
    rows.map((r) => [r.group_id, { icon: r.icon ?? null, colour: r.colour ?? null, inverted: !!r.inverted }]),
  );
}

/** The look after an admin taps an icon. An old solid circle stays inverted. */
export function withIcon(look: GroupLook, icon: string | null): GroupLook {
  return { icon, colour: look.colour, inverted: isInverted(look) };
}

/** The look after an admin taps a colour. An old solid circle stays inverted. */
export function withColour(look: GroupLook, colour: string | null): GroupLook {
  return { icon: look.icon === SOLID ? null : look.icon, colour, inverted: isInverted(look) };
}

/** The look after an admin switches Invert colours on or off. */
export function withInverted(look: GroupLook, inverted: boolean): GroupLook {
  return { icon: look.icon === SOLID ? null : look.icon, colour: look.colour, inverted };
}

/**
 * The calls that save an admin's change, in order: the icon and colour when
 * either changed, and Invert colours when it changed.
 */
export function lookSaves(
  groupId: string,
  before: GroupLook,
  next: GroupLook,
): { fn: string; args: Record<string, unknown> }[] {
  const calls: { fn: string; args: Record<string, unknown> }[] = [];
  if (before.icon !== next.icon || before.colour !== next.colour) {
    calls.push({
      fn: 'admin_set_chat_group_icon',
      args: { p_group_id: groupId, p_icon: next.icon, p_colour: next.colour },
    });
  }
  if (!!before.inverted !== !!next.inverted) {
    calls.push({
      fn: 'admin_set_chat_group_inverted',
      args: { p_group_id: groupId, p_inverted: !!next.inverted },
    });
  }
  return calls;
}
