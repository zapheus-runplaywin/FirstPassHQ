/**
 * Reading an open chat group quickly (Matt, 10 December 2026: "The
 * performance of the app seems to have dropped"; "moving into a conversation
 * is slow and sometimes is blank or has a 'failed to load' message").
 *
 * The open group used to read the member's whole list of groups, and the
 * icons of all of them, every 15 seconds to find one group. `my_chat_group`
 * (20261211200000_faster_chat_groups.sql) answers for the one group with its
 * icon and colour. A club whose database isn't updated yet doesn't have it,
 * so the screen falls back to the old way there.
 */
import {
  DEFAULT_LOOK,
  groupLooks,
  lookSaves,
  type GroupLook,
} from "@/lib/chat-group-icons";
import type { AdminChatGroup, ChatGroup } from "@/lib/chat-groups";
import { supabase } from "@/lib/supabase";

/** One group as `my_chat_group` gives it: the list's row, with its look. */
type GroupRow = ChatGroup & {
  icon: string | null;
  colour: string | null;
  inverted?: boolean | null;
};

export type OneGroup = {
  /** The group, or null when the member can't see it (or it's gone). */
  group: ChatGroup | null;
  look: GroupLook;
  /** The call failed: this says nothing about the group, so keep what shows. */
  failed: boolean;
};

/** The database has no such function: a club not yet updated. */
export function isMissingFunction(
  error: { code?: string; message?: string } | null,
): boolean {
  return (
    !!error &&
    (error.code === "PGRST202" ||
      error.code === "42883" ||
      /could not find the function/i.test(error.message ?? ""))
  );
}

/** One of the signed-in member's chat groups, with its icon and colour. */
export async function loadOneGroup(id: string): Promise<OneGroup> {
  const { data, error } = await supabase.rpc("my_chat_group", {
    p_group_id: id,
  });
  if (!error) {
    const row = ((data as GroupRow[] | null) ?? [])[0];
    if (!row) return { group: null, look: DEFAULT_LOOK, failed: false };
    const { icon, colour, inverted, ...group } = row;
    return {
      group,
      look: { icon: icon ?? null, colour: colour ?? null, inverted: !!inverted },
      failed: false,
    };
  }
  if (!isMissingFunction(error))
    return { group: null, look: DEFAULT_LOOK, failed: true };

  // A club not yet updated: the whole list and the icons, as before.
  const [groupsResult, looksResult] = await Promise.all([
    supabase.rpc("my_chat_groups"),
    supabase.rpc("my_chat_group_icons"),
  ]);
  if (groupsResult.error)
    return { group: null, look: DEFAULT_LOOK, failed: true };
  const group =
    ((groupsResult.data as ChatGroup[] | null) ?? []).find(
      (g) => g.id === id,
    ) ?? null;
  const look = looksResult.error
    ? DEFAULT_LOOK
    : (groupLooks(looksResult.data).get(id) ?? DEFAULT_LOOK);
  return { group, look, failed: false };
}

/**
 * The value to keep: the one already showing when nothing in it changed, so
 * a refresh that finds nothing new doesn't redraw every post.
 */
export function unlessSame<T>(shown: T, next: T): T {
  return sameValue(shown, next) ? shown : next;
}

function sameValue(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (a instanceof Map && b instanceof Map) {
    if (a.size !== b.size) return false;
    for (const [k, v] of a)
      if (!b.has(k) || !sameValue(v, b.get(k))) return false;
    return true;
  }
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((v, i) => sameValue(v, b[i]));
  }
  if (a && b && typeof a === "object" && typeof b === "object") {
    if (
      a instanceof Map ||
      b instanceof Map ||
      Array.isArray(a) ||
      Array.isArray(b)
    )
      return false;
    const ka = Object.keys(a);
    const kb = Object.keys(b);
    return (
      ka.length === kb.length &&
      ka.every((k) =>
        sameValue(
          (a as Record<string, unknown>)[k],
          (b as Record<string, unknown>)[k],
        ),
      )
    );
  }
  return false;
}

/** One group admins set up, as `admin_chat_group` gives it, with its look. */
type AdminGroupRow = AdminChatGroup & {
  icon: string | null;
  colour: string | null;
  inverted?: boolean | null;
};

/**
 * One group admins set up, for the admin's page of it, with its icon and
 * colour (Matt, 18 December 2026; MSG-22). The page used to read every such
 * group, each with its people counted, and every group's look, to show one.
 * A club whose database isn't updated yet doesn't have `admin_chat_group`, so
 * the page falls back to the old way there.
 */
export async function loadAdminGroup(
  id: string,
): Promise<{ group: AdminChatGroup | null; look: GroupLook }> {
  const { data, error } = await supabase.rpc("admin_chat_group", { p_id: id });
  if (!error || !isMissingFunction(error)) {
    const row = ((data as AdminGroupRow[] | null) ?? [])[0];
    if (!row) return { group: null, look: DEFAULT_LOOK };
    const { icon, colour, inverted, ...group } = row;
    return {
      group,
      look: { icon: icon ?? null, colour: colour ?? null, inverted: !!inverted },
    };
  }
  const [groupsResult, looksResult] = await Promise.all([
    supabase.rpc("admin_chat_groups"),
    supabase.rpc("my_chat_group_icons"),
  ]);
  const group =
    ((groupsResult.data as AdminChatGroup[] | null) ?? []).find(
      (g) => g.id === id,
    ) ?? null;
  return {
    group,
    look: groupLooks(looksResult.data).get(id) ?? DEFAULT_LOOK,
  };
}

/**
 * Saves an admin's change to a group's look: the icon and colour, and
 * Invert colours, each only when it changed. The first error, or null.
 */
export async function saveGroupLook(
  groupId: string,
  before: GroupLook,
  next: GroupLook,
): Promise<{ message: string } | null> {
  for (const call of lookSaves(groupId, before, next)) {
    const { error } = await supabase.rpc(call.fn, call.args);
    if (error) return error;
  }
  return null;
}
