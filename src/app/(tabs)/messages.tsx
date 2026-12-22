import { router, useFocusEffect } from "expo-router";
import {
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";

import MessageScreen from "@/app/messages/[id]";
import ChatGroupScreen from "@/app/messages/group/[id]";
import { TabHeader } from "@/components/home/tab-header";
import { Icon } from "@/components/icon";
import { ListDetail, useListDetail } from "@/components/list-detail";
import {
  COMPOSE_BUTTON_ROOM,
  ComposeButton,
  CountBadge,
  EmptyState,
  FilterChip,
  ListHeading,
  Monogram,
  ReadBar,
  SearchField,
} from "@/components/messages/parts";
import { RowMenu, type RowMenuItem } from "@/components/messages/row-menu";
import { Screen } from "@/components/screen";
import { SwipeRow, type SwipeRowAction } from "@/components/swipe-row";
import { StatusLine } from "@/components/status-line";
import { ThemedText } from "@/components/themed-text";
import { Button } from "@/components/ui";
import { BrandFonts, Spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";
import { useAuth } from "@/lib/auth";
import { rememberGroups } from "@/lib/chat-group-cache";
import {
  type ChatGroup,
  lastPostLine,
  useChatGroupsOn,
} from "@/lib/chat-groups";
import { formatSentAt } from "@/lib/format";
import { useReloadUnread } from "@/lib/home";
import {
  filterRows,
  isPinned,
  type InboxKind,
  type InboxRow,
  inboxRows,
  inboxUnread,
  rowKind,
  rowNeedsAnswer,
  rowTitle,
  rowUnread,
} from "@/lib/inbox-rows";
import {
  daySections,
  guardianCopyShort,
  type InboxFilter,
  MESSAGES_PAGE,
  isHqNotification,
  messageTag,
} from "@/lib/message-list";
import { questionTag, questionTagTone } from "@/lib/message-questions";
import {
  audienceLabel,
  MESSAGE_COLUMNS,
  RECIPIENT_COLUMNS,
  useCanSendMessages,
} from "@/lib/messages";
import {
  archivedCopy,
  archivedSent,
  isArchived,
  isUnread,
  markedAllRead,
  type MessageBox,
  messageBoxes,
  moveBetween,
  movedToInbox,
  moveSent,
  sentMovedToInbox,
} from "@/lib/inbox";
import { usePictureEmojis } from "@/lib/picture-emoji";
import { supabase } from "@/lib/supabase";
import {
  groupCircle,
  groupLooks,
  type GroupLook,
} from "@/lib/chat-group-icons";
import { oneAtATime } from "@/lib/one-at-a-time";
import { hasRole } from "@/lib/roles";
import type { InboxMessage, SentMessage } from "@/lib/types";

/**
 * Messages, laid out as a chat app: a search box with the way to Archived
 * beside it (and back to the Inbox, with its unread count), one line of quick
 * filters, and the member's messages, chat groups and the messages they sent
 * together as plain rows under day headings, newest first, with pinned groups
 * at the top (Matt, 1 December
 * 2026: "Do the group messages need to be outside of the inbox?", then
 * "2 and 3 are also good ideas"). A New button floats at the foot for those
 * who can send.
 *
 * Each row swipes left to show More and Archive, as in WhatsApp and Mail
 * (Matt: "Rather than long press use the swipe convention like WhatsApp").
 * More marks it read or unread, and pins or mutes a group. What the member
 * sent swipes to Archive alone, which tidies it into their own Archived
 * (Matt, 1 December 2026: "Allow author to archive"); everyone who got it
 * keeps their copy.
 *
 * Messages are still one way. Nobody gets a reply box, a way to message one
 * person, or a picture: the circle beside a sender holds their initials and
 * opens nothing (AGENTS.md, "No social media features for children"). A
 * group has its own box to write in, under the rules for chat groups. Search
 * and the filters only sift what is already on the member's phone.
 */
/** How long after a load fails the Inbox quietly tries once more. */
const RETRY_MS = 4000;

export default function MessagesScreen() {
  const { session, profile } = useAuth();
  // Admins set up groups from Club setup; New offers it here too.
  const isAdmin = !!profile && hasRole(profile, "admin");
  const canSend = useCanSendMessages();
  const groupsOn = useChatGroupsOn();
  const theme = useTheme();
  const [box, setBox] = useState<MessageBox>("inbox");
  const [groups, setGroups] = useState<ChatGroup[] | null>(null);
  const [muted, setMuted] = useState<ReadonlySet<string>>(new Set());
  // Pinned groups' ids, first pinned first.
  const [pinned, setPinned] = useState<string[]>([]);
  // The icon and colour an admin gave a group, by group.
  const [looks, setLooks] = useState<ReadonlyMap<string, GroupLook>>(new Map());
  // Why a pin or a mute didn't save, shown over the list.
  const [notice, setNotice] = useState<string | null>(null);
  const [inbox, setInbox] = useState<InboxMessage[] | null>(null);
  const [archived, setArchived] = useState<InboxMessage[] | null>(null);
  const [sent, setSent] = useState<SentMessage[] | null>(null);
  // What the member sent and archived, in their Archived.
  const [sentArchived, setSentArchived] = useState<SentMessage[] | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  // The last load failed (no connection, a slow club database, or the sign-in
  // being renewed). What was showing stays; nothing is called empty.
  const [loadFailed, setLoadFailed] = useState(false);
  // What is typed in the search box. It starts again in each box.
  const [query, setQuery] = useState("");
  // How many messages each list has asked for, and whether there are older ones.
  const [inboxLimit, setInboxLimit] = useState(MESSAGES_PAGE);
  const [archivedLimit, setArchivedLimit] = useState(MESSAGES_PAGE);
  const [older, setOlder] = useState({ inbox: false, archived: false });
  // The message or group just archived, so it can be put back straight away.
  const [justArchived, setJustArchived] = useState<InboxRow | null>(null);
  // The row whose More menu is open, or the New menu.
  const [menu, setMenu] = useState<InboxRow | "new" | null>(null);
  const userId = session?.user.id;
  // Each group's row, look and mute, so a group opens at the tap (MSG-24).
  useEffect(() => {
    if (groups) rememberGroups(userId, groups, looks, muted);
  }, [userId, groups, looks, muted]);
  // The Messages tab's count, which a message read beside the list changes.
  const reloadUnread = useReloadUnread();

  const loadNow = useCallback(async () => {
    if (!userId) return;
    // Posts in the member's own chat groups show as their group's row. A
    // parent's copy of a post to their child is a message of its own.
    const copies = () =>
      supabase
        .from("message_recipients")
        .select(`${RECIPIENT_COLUMNS}, message:messages (${MESSAGE_COLUMNS})`)
        .eq("profile_id", userId)
        .is("chat_group_id", null);
    const [
      inboxResult,
      archivedResult,
      sentResult,
      sentArchivedResult,
      groupsResult,
      mutedResult,
      pinnedResult,
      looksResult,
    ] = await Promise.all([
      copies()
        .is("archived_at", null)
        .order("created_at", { ascending: false })
        .limit(inboxLimit),
      copies()
        .not("archived_at", "is", null)
        .order("created_at", { ascending: false })
        .limit(archivedLimit),
      canSend
        ? supabase.rpc("my_sent_messages")
        : Promise.resolve({ data: [] }),
      canSend
        ? supabase.rpc("my_archived_sent_messages", { p_limit: archivedLimit })
        : Promise.resolve({ data: [] }),
      groupsOn ? supabase.rpc("my_chat_groups") : Promise.resolve({ data: [] }),
      groupsOn
        ? supabase.rpc("my_muted_chat_groups")
        : Promise.resolve({ data: [] }),
      groupsOn
        ? supabase.rpc("my_pinned_chat_groups")
        : Promise.resolve({ data: [] }),
      groupsOn
        ? supabase.rpc("my_chat_group_icons")
        : Promise.resolve({ data: [] }),
    ]);
    // A call that failed says nothing about what the member has: keep what
    // is showing and say so. Only an answer can empty the Inbox. (A load that
    // failed used to show "Your inbox is empty" over a member's groups.)
    const failed = [
      inboxResult,
      archivedResult,
      sentResult,
      sentArchivedResult,
      groupsResult,
    ].some((result) => !!(result as { error?: unknown }).error);
    if (failed) {
      setLoadFailed(true);
      return false;
    }
    setLoadFailed(false);
    const rows = (data: unknown) => (data as InboxMessage[] | null) ?? [];
    const sentRows = (data: unknown) => (data as SentMessage[] | null) ?? [];
    // A message the member can no longer read (for example a club message to a
    // physio after the club setting was turned off) comes back without its body.
    const readable = (data: unknown) => rows(data).filter((r) => r.message);
    setInbox(readable(inboxResult.data).filter((r) => !isArchived(r)));
    setArchived(readable(archivedResult.data).filter(isArchived));
    // A full page means there may be older messages still to ask for.
    setOlder({
      inbox: rows(inboxResult.data).length >= inboxLimit,
      archived:
        rows(archivedResult.data).length >= archivedLimit ||
        sentRows(sentArchivedResult.data).length >= archivedLimit,
    });
    setSent(sentRows(sentResult.data));
    setSentArchived(sentRows(sentArchivedResult.data));
    setGroups((groupsResult.data as ChatGroup[] | null) ?? []);
    const ids = (data: unknown) =>
      ((data as { group_id: string }[] | null) ?? []).map((m) => m.group_id);
    // Mutes, pins and looks that didn't load stay as they were.
    const ok = (result: unknown) => !(result as { error?: unknown }).error;
    if (ok(mutedResult)) setMuted(new Set(ids(mutedResult.data)));
    if (ok(pinnedResult)) setPinned(ids(pinnedResult.data));
    // Missing on a club not yet updated: every group keeps the default icon.
    if (ok(looksResult)) setLooks(groupLooks(looksResult.data));
    return true;
  }, [userId, canSend, groupsOn, inboxLimit, archivedLimit]);
  // One load at a time: asks while one runs share one more after it (MSG-22).
  const load = useMemo(() => oneAtATime(loadNow), [loadNow]);

  useFocusEffect(
    useCallback(() => {
      let timer: ReturnType<typeof setTimeout> | undefined;
      // One quiet second try, a few seconds on, before asking the member.
      load().then((loaded) => {
        if (loaded === false) timer = setTimeout(load, RETRY_MS);
      });
      return () => clearTimeout(timer);
    }, [load]),
  );

  const changeGroup = (
    groupId: string,
    change: (group: ChatGroup) => ChatGroup,
  ) =>
    setGroups(
      (all) => all?.map((g) => (g.id === groupId ? change(g) : g)) ?? all,
    );
  const changeCopy = (
    messageId: string,
    change: (copy: InboxMessage) => InboxMessage,
  ) =>
    setInbox(
      (all) =>
        all?.map((c) => (c.message.id === messageId ? change(c) : c)) ?? all,
    );

  // Clears every unread mark in the member's own inbox, messages and groups.
  // Senders' read receipts don't change: these weren't opened.
  async function markAllRead() {
    setInbox((rows) => (rows ? markedAllRead(rows) : rows));
    setGroups((all) => all?.map((g) => ({ ...g, unread_count: 0 })) ?? all);
    await supabase.rpc("mark_inbox_read");
    await load();
    reloadUnread();
  }

  // Moves the member's own copy to Archived. Nothing is deleted, and nobody
  // else's copy changes.
  async function archive(row: InboxRow) {
    if (row.type === "group") {
      changeGroup(row.group.id, (g) => ({
        ...g,
        hidden: true,
        unread_count: 0,
      }));
      setJustArchived(row);
      // An archived group's posts still arrive, already marked read.
      await supabase.rpc("set_chat_group_hidden", {
        p_group_id: row.group.id,
        p_hidden: true,
      });
      reloadUnread();
      return;
    }
    // What the member sent moves to their own Archived. Everyone who got it
    // keeps their copy, and the sender still sees the answers and who read it.
    if (row.type === "sent") {
      if (!sent || !sentArchived) return;
      const moved = moveSent(sent, sentArchived, row.sent.id, (m) =>
        archivedSent(m),
      );
      setSent(moved.from);
      setSentArchived(moved.to);
      setJustArchived(row);
      await supabase.rpc("archive_sent_message", { p_message_id: row.sent.id });
      return;
    }
    if (!inbox || !archived) return;
    const messageId = row.copy.message.id;
    const moved = moveBetween(inbox, archived, messageId, (c) =>
      archivedCopy(c),
    );
    setInbox(moved.from);
    setArchived(moved.to);
    setJustArchived(row);
    await supabase.rpc("archive_message", { p_message_id: messageId });
    reloadUnread();
  }

  async function moveToInbox(row: InboxRow) {
    setJustArchived(null);
    if (row.type === "group") {
      changeGroup(row.group.id, (g) => ({ ...g, hidden: false }));
      await supabase.rpc("set_chat_group_hidden", {
        p_group_id: row.group.id,
        p_hidden: false,
      });
      return;
    }
    if (row.type === "sent") {
      if (!sent || !sentArchived) return;
      const moved = moveSent(sentArchived, sent, row.sent.id, sentMovedToInbox);
      setSentArchived(moved.from);
      setSent(moved.to);
      await supabase.rpc("move_sent_message_to_inbox", {
        p_message_id: row.sent.id,
      });
      return;
    }
    if (!inbox || !archived) return;
    const messageId = row.copy.message.id;
    const moved = moveBetween(archived, inbox, messageId, movedToInbox);
    setArchived(moved.from);
    setInbox(moved.to);
    await supabase.rpc("move_message_to_inbox", { p_message_id: messageId });
  }

  // Read or unread in the member's own list only: nobody's receipt changes.
  async function setRead(row: InboxRow, read: boolean) {
    if (row.type === "group") {
      changeGroup(row.group.id, (g) => ({
        ...g,
        unread_count: read ? 0 : Math.max(1, g.unread_count),
      }));
      await supabase.rpc("set_chat_group_inbox_read", {
        p_group_id: row.group.id,
        p_read: read,
      });
    } else if (row.type === "message") {
      changeCopy(row.copy.message.id, (c) => ({ ...c, unread: !read }));
      await supabase.rpc("set_message_inbox_read", {
        p_message_id: row.copy.message.id,
        p_read: read,
      });
    }
    await load();
    reloadUnread();
  }

  // Mutes a group's notifications for the member alone. It stays in the Inbox.
  async function setGroupMuted(groupId: string, mute: boolean) {
    setNotice(null);
    const was = muted;
    const next = new Set(muted);
    if (mute) next.add(groupId);
    else next.delete(groupId);
    setMuted(next);
    const { error } = await supabase.rpc("set_chat_group_muted", {
      p_group_id: groupId,
      p_muted: mute,
    });
    if (error) {
      setMuted(was);
      setNotice(error.message);
    }
  }

  // Pins a group to the top of the member's own Inbox, or unpins it.
  async function setGroupPinned(groupId: string, pin: boolean) {
    setNotice(null);
    const was = pinned;
    setPinned(
      pin
        ? [...pinned.filter((id) => id !== groupId), groupId]
        : pinned.filter((id) => id !== groupId),
    );
    const { error } = await supabase.rpc("set_chat_group_pinned", {
      p_group_id: groupId,
      p_pinned: pin,
    });
    if (error) {
      setPinned(was);
      setNotice(error.message);
    }
  }

  async function onRefresh() {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  // On a tablet a message or a chat group opens beside the list; otherwise
  // on its own screen. Both screens sit behind the same guard as this list
  // (src/app/_layout.tsx), and groups only show here while they're on.
  const detail = useListDetail<Chosen>(({ id, kind }) =>
    kind === "group"
      ? router.push({ pathname: "/messages/group/[id]", params: { id } })
      : router.push({ pathname: "/messages/[id]", params: { id } }),
  );
  const chosenId = detail.chosen?.id ?? null;
  const open = (row: InboxRow) => detail.open(chosenFor(row));

  const canMakeGroups = isAdmin && groupsOn;
  const composing = canSend || canMakeGroups;
  const newMessage = () => router.push("/messages/new");
  const newGroup = () => router.push("/admin/chat-groups/edit");

  const allGroups = groups ?? [];
  const inboxList =
    inbox === null || groups === null || sent === null
      ? null
      : inboxRows(
          inbox,
          allGroups.filter((g) => !g.hidden),
          { muted, pinned, sent },
        );
  const archivedList =
    archived === null || groups === null || sentArchived === null
      ? null
      : inboxRows(
          archived,
          allGroups.filter((g) => g.hidden),
          { muted, sent: sentArchived },
        );

  // The senders' emoji pictures, shown in place of their initials (UI-13).
  const pictures = usePictureEmojis(
    [...(inbox ?? []), ...(archived ?? [])].map((copy) => copy.message.sender_id),
  );

  // What More offers on a row.
  function menuItems(row: InboxRow): RowMenuItem[] {
    const unread = rowUnread(row) > 0;
    const items: RowMenuItem[] = [
      unread
        ? {
            label: "Mark as read",
            icon: "check",
            onPress: () => setRead(row, true),
          }
        : {
            label: "Mark as unread",
            icon: "mail",
            onPress: () => setRead(row, false),
          },
    ];
    if (row.type === "group") {
      items.push(
        row.pinned
          ? {
              label: "Unpin",
              icon: "map-pin",
              onPress: () => setGroupPinned(row.group.id, false),
            }
          : {
              label: "Pin to the top",
              icon: "map-pin",
              onPress: () => setGroupPinned(row.group.id, true),
            },
        row.muted
          ? {
              label: "Unmute notifications",
              icon: "bell",
              onPress: () => setGroupMuted(row.group.id, false),
            }
          : {
              label: "Mute notifications",
              icon: "bell-off",
              onPress: () => setGroupMuted(row.group.id, true),
            },
      );
    }
    items.push({
      label: row.type === "group" ? "Open group" : "Open message",
      icon: row.type === "group" ? "users" : "mail",
      onPress: () => open(row),
    });
    return items;
  }

  const list = (
    <Screen
      tab
      gap={Spacing.three}
      header={<TabHeader title="Messages" />}
      refreshing={refreshing}
      onRefresh={onRefresh}
      floating={
        composing ? (
          canSend && canMakeGroups ? (
            <ComposeButton
              title="New"
              icon="plus"
              onPress={() => setMenu("new")}
            />
          ) : canSend ? (
            <ComposeButton title="New message" onPress={newMessage} />
          ) : (
            <ComposeButton title="New group" icon="plus" onPress={newGroup} />
          )
        ) : undefined
      }
    >
      <View style={styles.row}>
        {/* Nothing to search in an empty box, so the way to the other one stands alone. */}
        {(box === "inbox" ? inboxList : archivedList)?.length ? (
          <View style={styles.searchBox}>
            <SearchField
              label={
                box === "inbox" ? "Search messages" : "Search archived messages"
              }
              // The whole label doesn't fit beside the Inbox button on a phone.
              placeholder={box === "inbox" ? undefined : "Search archived"}
              value={query}
              onChangeText={setQuery}
            />
          </View>
        ) : (
          <View style={styles.grow} />
        )}
        {messageBoxes(inboxUnread(inbox ?? [], allGroups))
          .filter((other) => other.value !== box)
          .map((other) => (
            <BoxButton
              key={other.value}
              to={other}
              onPress={() => {
                setBox(other.value);
                setQuery("");
                setJustArchived(null);
              }}
            />
          ))}
      </View>

      {justArchived && box === "inbox" ? (
        <View
          style={[styles.undo, { backgroundColor: theme.backgroundElement }]}
        >
          <Icon name="archive" size={16} color={theme.textSecondary} />
          <ThemedText type="small" style={styles.grow}>
            Moved to Archived
          </ThemedText>
          <Pressable
            accessibilityRole="button"
            onPress={() => moveToInbox(justArchived)}
            hitSlop={8}
          >
            <ThemedText type="smallBold" style={{ color: theme.tint }}>
              Undo
            </ThemedText>
          </Pressable>
        </View>
      ) : null}

      {notice ? (
        <View
          style={[styles.undo, { backgroundColor: theme.backgroundElement }]}
        >
          <Icon name="info" size={16} color={theme.textSecondary} />
          <ThemedText type="small" style={styles.grow}>
            {notice}
          </ThemedText>
          <Pressable
            accessibilityRole="button"
            onPress={() => setNotice(null)}
            hitSlop={8}
          >
            <ThemedText type="smallBold" style={{ color: theme.tint }}>
              OK
            </ThemedText>
          </Pressable>
        </View>
      ) : null}

      {loadFailed ? (
        <View
          style={[styles.undo, { backgroundColor: theme.backgroundElement }]}
        >
          <Icon name="info" size={16} color={theme.textSecondary} />
          <ThemedText type="small" style={styles.grow}>
            {inboxList === null
              ? "Your messages didn’t load. Check your connection."
              : "Couldn’t check for new messages. Showing what loaded before."}
          </ThemedText>
          <Pressable accessibilityRole="button" onPress={load} hitSlop={8}>
            <ThemedText type="smallBold" style={{ color: theme.tint }}>
              Try again
            </ThemedText>
          </Pressable>
        </View>
      ) : null}

      {box === "inbox" ? (
        <Inbox
          rows={inboxList}
          query={query}
          onQuery={setQuery}
          onMarkAllRead={markAllRead}
          onArchive={archive}
          onMore={setMenu}
          hasOlder={older.inbox}
          onOlder={() => setInboxLimit((limit) => limit + MESSAGES_PAGE)}
          chosenId={chosenId}
          looks={looks}
          pictures={pictures}
          onOpen={open}
        />
      ) : (
        <Archived
          rows={archivedList}
          query={query}
          onQuery={setQuery}
          onMoveToInbox={moveToInbox}
          hasOlder={older.archived}
          onOlder={() => setArchivedLimit((limit) => limit + MESSAGES_PAGE)}
          chosenId={chosenId}
          looks={looks}
          pictures={pictures}
          onOpen={open}
        />
      )}
      {/* Room for New to float over, so it never covers the last row. */}
      {composing ? <View style={styles.composeRoom} /> : null}
      {menu === "new" ? (
        <RowMenu
          title="New"
          items={[
            { label: "New message", icon: "edit-3", onPress: newMessage },
            { label: "New group", icon: "users", onPress: newGroup },
          ]}
          onClose={() => setMenu(null)}
        />
      ) : menu ? (
        <RowMenu
          title={rowTitle(menu)}
          items={menuItems(menu)}
          onClose={() => setMenu(null)}
        />
      ) : null}
    </Screen>
  );
  return (
    <ListDetail
      tab
      chosen={detail.chosen}
      detail={
        detail.chosen?.kind === "group" ? (
          <ChatGroupScreen />
        ) : (
          <MessageScreen />
        )
      }
      title={detail.chosen?.kind === "group" ? "Group" : "Message"}
      hint={
        groupsOn
          ? "Choose a message or group to read it here."
          : "Choose a message to read it here."
      }
      onLeave={() => {
        detail.close();
        load();
        reloadUnread();
      }}
      onChanged={() => {
        load();
        reloadUnread();
      }}
    >
      {list}
    </ListDetail>
  );
}

/** What is open beside the list: a message (received or sent) or a chat group. */
type Chosen = { id: string; kind: "message" | "group" };

/** The item a row opens. */
function chosenFor(row: InboxRow): Chosen {
  if (row.type === "group") return { id: row.group.id, kind: "group" };
  return {
    id: row.type === "sent" ? row.sent.id : row.copy.message.id,
    kind: "message",
  };
}

/**
 * How a list opens a row: `chosenId` is the message or group open beside the
 * list, if one is (ids are unique across both).
 */
type Opening = { chosenId: string | null; onOpen: (row: InboxRow) => void };

/** The icon and colour an admin gave each chat group, by group. */
type Looks = {
  looks: ReadonlyMap<string, GroupLook>;
  /** Senders' emoji pictures by member id (src/lib/picture-emoji.ts). */
  pictures: ReadonlyMap<string, string>;
};

/** The search box over a list, and what is typed in it. */
type Searching = { query: string; onQuery: (text: string) => void };

/** Older messages than the ones loaded, and how to ask for them. */
type Paging = { hasOlder: boolean; onOlder: () => void };

/** What a search that finds nothing says, with a way back to the whole list. */
function NothingFound({ query, onQuery }: Searching) {
  return (
    <EmptyState
      icon="search"
      title="Nothing found"
      text={`Nothing here matches “${query.trim()}”. Search looks at who sent a message, who it went to, what it says, and group names.`}
    >
      <Button
        title="Clear search"
        variant="secondary"
        onPress={() => onQuery("")}
      />
    </EmptyState>
  );
}

function OlderMessages({ hasOlder, onOlder }: Paging) {
  if (!hasOlder) return null;
  return (
    <Button title="Show older messages" variant="secondary" onPress={onOlder} />
  );
}

/** A quiet line at the foot of a list, such as how to archive by swiping. */
function FootNote({ children }: { children: string }) {
  return (
    <ThemedText type="small" themeColor="textSecondary" style={styles.footNote}>
      {children}
    </ThemedText>
  );
}

/** The kinds of row a member can sift the Inbox by. Tapping a chosen one again shows everything. */
const KINDS: { value: InboxKind; label: string; hint: string }[] = [
  { value: "groups", label: "Groups", hint: "Shows only chat groups" },
  { value: "messages", label: "Messages", hint: "Shows only messages you got" },
  { value: "sent", label: "Sent", hint: "Shows only messages you sent" },
];

/** What an empty chip says. */
const NOTHING: Record<InboxKind, string> = {
  all: "Nothing here.",
  messages: "No messages here.",
  groups: "No groups here.",
  sent: "Nothing sent yet. Messages you send show here, with how many people have read each one.",
};

function Inbox({
  rows,
  query,
  onQuery,
  onMarkAllRead,
  onArchive,
  onMore,
  hasOlder,
  onOlder,
  chosenId,
  looks,
  pictures,
  onOpen,
}: {
  rows: InboxRow[] | null;
  onMarkAllRead: () => void;
  onArchive: (row: InboxRow) => void;
  onMore: (row: InboxRow) => void;
} & Opening &
  Looks &
  Searching &
  Paging) {
  const theme = useTheme();
  const [kind, setKind] = useState<InboxKind>("all");
  const [chosenFilter, setFilter] = useState<InboxFilter>("all");
  if (rows === null) return null;
  if (rows.length === 0) {
    return (
      <EmptyState
        icon="inbox"
        title="Your inbox is empty"
        text="Messages from your coaches, managers, captains and the club arrive here, with your chat groups and what you send. Ones you archive are in Archived."
      />
    );
  }
  // The chips show only for the kinds the member has, and only when there's more than one.
  const kinds = KINDS.filter((k) =>
    rows.some((row) => rowKind(row) === k.value),
  );
  const chips = kinds.length > 1 ? kinds : [];
  const shownKind: InboxKind = chips.some((k) => k.value === kind)
    ? kind
    : "all";
  const ofKind = filterRows(rows, shownKind, "all");
  const unreadCount = ofKind.filter((r) => rowUnread(r) > 0).length;
  const toAnswerCount = ofKind.filter(rowNeedsAnswer).length;
  // A filter with nothing left to show (the last unread message was read) lets go.
  const filter: InboxFilter =
    (chosenFilter === "unread" && unreadCount === 0) ||
    (chosenFilter === "toAnswer" && toAnswerCount === 0)
      ? "all"
      : chosenFilter;
  const toggle = (next: InboxFilter) =>
    setFilter(filter === next ? "all" : next);
  const shown = filterRows(rows, shownKind, filter, query);
  const markAllRead =
    unreadCount > 0 ? (
      <Pressable
        accessibilityRole="button"
        onPress={onMarkAllRead}
        hitSlop={8}
        // At the end of the line, with or without a heading before it.
        style={styles.atEnd}
      >
        <ThemedText type="smallBold" style={{ color: theme.tint }}>
          Mark all read
        </ThemedText>
      </Pressable>
    ) : null;
  const parts = sections(shown);
  return (
    <View style={styles.list}>
      {/* One line of filters, which slides sideways when it runs out of room. */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filterLine}
        contentContainerStyle={styles.filters}
      >
        {unreadCount === 0 && toAnswerCount === 0 ? (
          <StatusLine text="All read" tone="done" inline />
        ) : null}
        {unreadCount > 0 ? (
          <FilterChip
            label={`${unreadCount} unread`}
            selected={filter === "unread"}
            onPress={() => toggle("unread")}
            hint="Shows only what you haven’t read"
          />
        ) : null}
        {toAnswerCount > 0 ? (
          <FilterChip
            label={`${toAnswerCount} to answer`}
            selected={filter === "toAnswer"}
            onPress={() => toggle("toAnswer")}
            hint="Shows only messages with a question you haven’t answered"
          />
        ) : null}
        {chips.map((k) => (
          <FilterChip
            key={k.value}
            label={k.label}
            selected={shownKind === k.value}
            onPress={() => setKind(shownKind === k.value ? "all" : k.value)}
            hint={k.hint}
          />
        ))}
      </ScrollView>
      {shown.length === 0 ? (
        <>
          {markAllRead ? <View style={styles.headingRow}>{markAllRead}</View> : null}
          {query.trim() ? (
            <NothingFound query={query} onQuery={onQuery} />
          ) : (
            <ThemedText type="small" themeColor="textSecondary">
              {NOTHING[shownKind]}
            </ThemedText>
          )}
        </>
      ) : (
        parts.map((section, at) => (
          <View key={section.title}>
            {/* Mark all read sits on the first heading's line, out of the way of the filters. */}
            {section.title || (at === 0 && markAllRead) ? (
              <View style={styles.headingRow}>
                {section.title ? (
                  <ListHeading>{section.title}</ListHeading>
                ) : null}
                {at === 0 ? markAllRead : null}
              </View>
            ) : null}
            {section.items.map((row, i) => (
              <InboxRowView
                key={row.key}
                row={row}
                look={
                  row.type === "group" ? looks.get(row.group.id) : undefined
                }
                pictures={pictures}
                last={i === section.items.length - 1}
                actions={
                  // What the member sent can be archived; read and unread don't apply to it.
                  row.type === "sent"
                    ? [
                        {
                          label: "Archive",
                          icon: "archive",
                          tone: "archive",
                          onPress: () => onArchive(row),
                        },
                      ]
                    : [
                        {
                          label: "More",
                          icon: "more-horizontal",
                          tone: "more",
                          onPress: () => onMore(row),
                        },
                        {
                          label: "Archive",
                          icon: "archive",
                          tone: "archive",
                          onPress: () => onArchive(row),
                        },
                      ]
                }
                chosenId={chosenId}
                onOpen={onOpen}
              />
            ))}
          </View>
        ))
      )}
      <OlderMessages hasOlder={hasOlder} onOlder={onOlder} />
      <FootNote>
        {shownKind === "sent"
          ? "Swipe left to archive, or further to archive at once. Everyone who got it keeps their copy."
          : "Swipe left for More and Archive, or further to archive at once."}
      </FootNote>
    </View>
  );
}

/** Pinned groups under their own heading, then the rest under day headings. */
function sections(rows: InboxRow[]) {
  const pinnedRows = rows.filter(isPinned);
  const rest = daySections(
    rows.filter((row) => !isPinned(row)),
    (row) => row.at ?? "",
  );
  if (!pinnedRows.length) return rest;
  // With pinned groups above, the rest always gets a heading, so the two parts read apart.
  const named =
    rest.length === 1 && !rest[0].title
      ? [{ ...rest[0], title: "Everything else" }]
      : rest;
  return [
    { title: "Pinned", items: pinnedRows },
    ...named.filter((s) => s.items.length),
  ];
}

function Archived({
  rows,
  query,
  onQuery,
  onMoveToInbox,
  hasOlder,
  onOlder,
  chosenId,
  looks,
  pictures,
  onOpen,
}: {
  rows: InboxRow[] | null;
  onMoveToInbox: (row: InboxRow) => void;
} & Opening &
  Looks &
  Searching &
  Paging) {
  if (rows === null) return null;
  if (rows.length === 0) {
    return (
      <EmptyState
        icon="archive"
        title="Nothing archived"
        text="Swipe a message or a group to the left in your inbox to archive it. Archiving tidies it away; nothing is deleted."
      />
    );
  }
  const shown = filterRows(rows, "all", "all", query);
  return (
    <View style={styles.list}>
      {shown.length === 0 ? (
        <NothingFound query={query} onQuery={onQuery} />
      ) : (
        <View>
          <View style={styles.headingRow}>
            <ListHeading>Archived</ListHeading>
          </View>
          {shown.map((row, i) => (
            <InboxRowView
              key={row.key}
              row={row}
              look={row.type === "group" ? looks.get(row.group.id) : undefined}
              pictures={pictures}
              last={i === shown.length - 1}
              actions={[
                {
                  label: "Move to inbox",
                  icon: "inbox",
                  tone: "archive",
                  onPress: () => onMoveToInbox(row),
                },
              ]}
              chosenId={chosenId}
              onOpen={onOpen}
            />
          ))}
        </View>
      )}
      <OlderMessages hasOlder={hasOlder} onOlder={onOlder} />
      <FootNote>
        Swipe left to move a message or group back to your inbox. An archived
        group’s new posts still reach you, already marked read. Messages you
        sent and archived still show their answers and who read them.
      </FootNote>
    </View>
  );
}

/** The way to the other box, beside the search box: Archived from the Inbox, and back. */
function BoxButton({
  to,
  onPress,
}: {
  to: { value: MessageBox; label: string; count?: number };
  onPress: () => void;
}) {
  const theme = useTheme();
  const count = to.count ?? 0;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={count > 0 ? `${to.label}, ${count} unread` : to.label}
      onPress={onPress}
      style={({ pressed }) => [
        styles.boxButton,
        {
          backgroundColor: pressed
            ? theme.backgroundSelected
            : theme.background,
          borderColor: theme.outline,
        },
      ]}
    >
      <Icon
        name={to.value === "archived" ? "archive" : "inbox"}
        size={16}
        color={theme.text}
      />
      <ThemedText type="smallBold" numberOfLines={1}>
        {to.label}
      </ThemedText>
      {count > 0 ? (
        <View style={[styles.boxCount, { backgroundColor: theme.accent }]}>
          <ThemedText
            allowFontScaling={false}
            style={[styles.boxCountText, { color: theme.onAccent }]}
          >
            {count > 99 ? "99+" : count}
          </ThemedText>
        </View>
      ) : null}
    </Pressable>
  );
}

/** One row of the Inbox or Archived: a message or a group, that swipes to show its buttons. */
function InboxRowView({
  row,
  look,
  pictures,
  actions,
  last,
  chosenId,
  onOpen,
}: {
  row: InboxRow;
  /** A group's icon and colour, when an admin gave it one. */
  look?: GroupLook;
  /** Senders' emoji pictures by member id. */
  pictures: ReadonlyMap<string, string>;
  actions: SwipeRowAction[];
  /** The last row under its heading, which has no line under it. */
  last: boolean;
} & Opening) {
  return (
    // A little wider than the page's edge, so the row's contents line up with the headings.
    <View style={styles.bleed}>
      <SwipeRow actions={actions}>
        {(swallowTap) => {
          const press = () => {
            if (!swallowTap()) onOpen(row);
          };
          const rowActions = actions.map((a) => ({
            label: a.label,
            onPress: a.onPress,
          }));
          return row.type === "group" ? (
            <GroupRow
              group={row.group}
              look={look}
              muted={row.muted}
              pinned={row.pinned}
              actions={rowActions}
              last={last}
              selected={
                chosenId === null ? undefined : row.group.id === chosenId
              }
              onPress={press}
            />
          ) : row.type === "message" ? (
            <MessageRow
              copy={row.copy}
              picture={
                row.copy.message.sender_id
                  ? pictures.get(row.copy.message.sender_id)
                  : undefined
              }
              actions={rowActions}
              last={last}
              chosenId={chosenId}
              onPress={press}
            />
          ) : (
            <SentRow
              message={row.sent}
              actions={rowActions}
              last={last}
              selected={
                chosenId === null ? undefined : row.sent.id === chosenId
              }
              onPress={press}
            />
          );
        }}
      </SwipeRow>
    </View>
  );
}

/** How wide the circle at the start of a row is, and the gap after it. */
const CIRCLE = 40;
const CIRCLE_GAP = 12;

/**
 * A row of the list: flat on the page, with a hairline under it from where
 * its words start, and the same actions menu a card gave screen readers. It
 * fills in while pressed, and while it is the one open beside the list.
 */
function FlatRow({
  onPress,
  actions,
  selected,
  hint,
  last,
  children,
}: {
  onPress: () => void;
  actions: { label: string; onPress: () => void }[];
  /** Whether the row is open beside the list; undefined when nothing is open there. */
  selected?: boolean;
  /** What kind of row it is, where its words don't say. */
  hint?: string;
  last: boolean;
  children: ReactNode;
}) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint={hint}
      accessibilityActions={actions.map((a) => ({
        name: a.label,
        label: a.label,
      }))}
      onAccessibilityAction={(e) =>
        actions.find((a) => a.label === e.nativeEvent.actionName)?.onPress()
      }
      onPress={onPress}
      // Said only where a row can be the chosen one, so other rows read as plain buttons.
      {...(selected === undefined
        ? {}
        : { accessibilityState: { selected }, "aria-selected": selected })}
      style={({ pressed }) => [
        styles.flatRow,
        {
          // Its own colour, so the buttons behind it show only as it slides away.
          backgroundColor:
            pressed || selected ? theme.backgroundElement : theme.background,
        },
      ]}
    >
      {selected ? (
        <View
          testID="chosen-edge"
          style={[styles.chosenEdge, { backgroundColor: theme.accent }]}
        />
      ) : null}
      {children}
      {last || selected ? null : (
        <View
          style={[styles.hairline, { backgroundColor: theme.backgroundSelected }]}
        />
      )}
    </Pressable>
  );
}

/** A small word in an outline beside a name, such as Broadcast, HQ notification or Sent. */
function Tag({
  children,
  label,
  testID,
}: {
  children: string;
  /** What screen readers say, when it is more than the word. */
  label?: string;
  testID?: string;
}) {
  const theme = useTheme();
  return (
    <View
      accessible
      accessibilityLabel={label ?? children}
      testID={testID}
      style={[styles.tag, { borderColor: theme.backgroundSelected }]}
    >
      <ThemedText
        allowFontScaling={false}
        themeColor="textSecondary"
        style={styles.tagText}
      >
        {children}
      </ThemedText>
    </View>
  );
}

function MessageRow({
  copy,
  picture,
  actions,
  last,
  chosenId,
  onPress,
}: {
  copy: InboxMessage;
  /** The sender's emoji picture, if they picked one. */
  picture?: string;
  actions: { label: string; onPress: () => void }[];
  last: boolean;
  chosenId: string | null;
  onPress: () => void;
}) {
  const theme = useTheme();
  const { message, read_at, unread, for_children, for_child_names, answer } =
    copy;
  const isNew = isUnread({ read_at, unread });
  const tag = messageTag(message);
  const fromHq = isHqNotification(message);
  const copyLine = guardianCopyShort(
    message.sender_id,
    for_children,
    for_child_names,
  );
  return (
    <FlatRow
      onPress={onPress}
      actions={actions}
      last={last}
      selected={chosenId === null ? undefined : message.id === chosenId}
    >
      <View style={styles.rowLine}>
        {/* A message with no sender, or one HQ sent by itself, is from the club. */}
        <Monogram
          name={message.sender_name}
          emoji={picture}
          icon={message.sender_name && !fromHq ? undefined : "home"}
          size={CIRCLE}
          onPage
        />
        <View style={styles.rowText}>
          {/* Said first to a screen reader; drawn at the end of the lines under the name. */}
          {isNew ? (
            <View
              style={[styles.unreadDot, { backgroundColor: theme.accent }]}
              accessibilityLabel="Unread"
            />
          ) : null}
          <View style={styles.row}>
            {/* Unread reads in bold; once read, the sender steps back. */}
            <ThemedText
              type={isNew ? "smallBold" : "small"}
              style={styles.name}
              numberOfLines={1}
            >
              {message.sender_name ?? "Club"}
            </ThemedText>
            {/* A message outside a group goes one way: no replies or reactions (Matt, 1 December 2026).
                Only what a person sent is a Broadcast; what HQ sends by itself is an HQ notification (Matt, 13 December 2026). */}
            <Tag label={tag.label} testID={tag.testID}>
              {tag.word}
            </Tag>
            <View style={styles.grow} />
            <ThemedText
              type={isNew ? "smallBold" : "small"}
              themeColor={isNew ? undefined : "textSecondary"}
              numberOfLines={1}
              style={styles.when}
            >
              {formatSentAt(new Date(message.created_at))}
            </ThemedText>
          </View>
          <View style={styles.preview}>
            <ThemedText
              type="small"
              numberOfLines={2}
              themeColor={
                message.removed_at || !isNew ? "textSecondary" : undefined
              }
              style={[styles.grow, isNew ? styles.dotRoom : undefined]}
            >
              <ThemedText type="small" themeColor="textSecondary">
                To{" "}
                {audienceLabel(
                  message.audience,
                  message.audience_role,
                  message.audience_label,
                )}
              </ThemedText>
              {": "}
              <ThemedText
                type="small"
                themeColor={
                  message.removed_at || !isNew ? "textSecondary" : undefined
                }
              >
                {message.removed_at
                  ? `Hidden by ${message.removed_by_name ?? "a coach"}: `
                  : ""}
                {message.body}
              </ThemedText>
            </ThemedText>
          </View>
          {copyLine ? (
            <ThemedText
              type="small"
              themeColor="textSecondary"
              numberOfLines={2}
            >
              {copyLine}
            </ThemedText>
          ) : null}
          {message.answer_options ? (
            <StatusLine
              text={questionTag(for_children, answer ?? null)}
              tone={questionTagTone(for_children, answer ?? null)}
            />
          ) : null}
        </View>
      </View>
    </FlatRow>
  );
}

/** A message the member sent: who it went to, what it said, and how many have read it. */
function SentRow({
  message,
  actions,
  last,
  selected,
  onPress,
}: {
  message: SentMessage;
  actions: { label: string; onPress: () => void }[];
  last: boolean;
  selected: boolean | undefined;
  onPress: () => void;
}) {
  const allRead =
    message.recipient_count > 0 &&
    message.read_count >= message.recipient_count;
  return (
    <FlatRow
      onPress={onPress}
      actions={actions}
      last={last}
      selected={selected}
    >
      <View style={styles.rowLine}>
        <Monogram icon="send" size={CIRCLE} onPage />
        <View style={styles.rowText}>
          <View style={styles.row}>
            <ThemedText type="smallBold" style={styles.name} numberOfLines={1}>
              To{" "}
              {audienceLabel(
                message.audience,
                message.audience_role,
                message.audience_label,
              )}
            </ThemedText>
            <Tag>Sent</Tag>
            <View style={styles.grow} />
            <ThemedText
              type="small"
              themeColor="textSecondary"
              numberOfLines={1}
              style={styles.when}
            >
              {formatSentAt(new Date(message.created_at))}
            </ThemedText>
          </View>
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={2}>
            {message.body}
          </ThemedText>
          <View style={styles.readLine}>
            <ReadBar
              read={message.read_count}
              of={message.recipient_count}
              onPage
            />
            <StatusLine
              text={`Read by ${message.read_count} of ${message.recipient_count}`}
              tone={allRead ? "done" : "quiet"}
            />
          </View>
        </View>
      </View>
    </FlatRow>
  );
}

/** A chat group's row: its name, its latest post, its unread count, and whether it's muted. */
function GroupRow({
  group,
  look,
  muted,
  pinned,
  actions,
  last,
  selected,
  onPress,
}: {
  group: ChatGroup;
  /** The icon and colour an admin gave the group. */
  look?: GroupLook;
  muted: boolean;
  pinned: boolean;
  actions: { label: string; onPress: () => void }[];
  last: boolean;
  /** Whether the group is open beside the list; undefined when nothing is open there. */
  selected?: boolean;
  onPress: () => void;
}) {
  const theme = useTheme();
  const isNew = group.unread_count > 0;
  const circle = groupCircle(look);
  return (
    <FlatRow
      onPress={onPress}
      actions={actions}
      last={last}
      selected={selected}
      // The circle's icon says it is a group; this says so to a screen reader.
      hint="Chat group"
    >
      <View style={styles.rowLine}>
        <Monogram
          icon={circle.icon}
          colour={circle.hex}
          inverted={circle.inverted}
          heavy
          size={CIRCLE}
          onPage
        />
        <View style={styles.rowText}>
          <View style={styles.row}>
            <ThemedText
              type={isNew ? "smallBold" : "small"}
              style={[styles.name, styles.grow]}
              numberOfLines={1}
            >
              {group.name}
            </ThemedText>
            {pinned ? (
              <View accessible accessibilityLabel="Pinned" testID="pinned">
                <Icon name="map-pin" size={14} color={theme.textSecondary} />
              </View>
            ) : null}
            {muted ? (
              <View accessible accessibilityLabel="Muted" testID="muted">
                <Icon name="bell-off" size={14} color={theme.textSecondary} />
              </View>
            ) : null}
            {group.last_post_at ? (
              <ThemedText
                type={isNew ? "smallBold" : "small"}
                themeColor={isNew ? undefined : "textSecondary"}
                style={styles.when}
              >
                {formatSentAt(new Date(group.last_post_at))}
              </ThemedText>
            ) : null}
          </View>
          <View style={styles.preview}>
            <ThemedText
              type="small"
              themeColor={isNew ? undefined : "textSecondary"}
              numberOfLines={2}
              style={styles.grow}
            >
              {lastPostLine(group)}
            </ThemedText>
            <CountBadge
              count={group.unread_count}
              label={`${group.unread_count} unread`}
              quiet={muted}
            />
          </View>
          {group.can_post ? null : (
            <View style={styles.readOnly}>
              <Icon name="lock" size={12} color={theme.textSecondary} />
              <ThemedText type="small" themeColor="textSecondary">
                Read only
              </ThemedText>
            </View>
          )}
        </View>
      </View>
    </FlatRow>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: Spacing.two,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.two,
  },
  // It gives way to the button beside it, however much is typed.
  searchBox: {
    flex: 1,
    minWidth: 0,
  },
  boxButton: {
    borderWidth: 1,
    flexShrink: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    height: 44,
    borderRadius: 12,
    paddingHorizontal: 12,
  },
  boxCount: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    paddingHorizontal: 5,
    alignItems: "center",
    justifyContent: "center",
  },
  boxCountText: {
    fontFamily: BrandFonts.bold,
    fontSize: 12,
    lineHeight: 16,
  },
  filterLine: {
    flexGrow: 0,
  },
  filters: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.two,
    minHeight: 32,
  },
  headingRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    gap: Spacing.two,
    minHeight: 28,
    paddingBottom: Spacing.one,
  },
  atEnd: {
    marginLeft: "auto",
  },
  bleed: {
    marginHorizontal: -Spacing.two,
  },
  flatRow: {
    borderRadius: 12,
    paddingHorizontal: Spacing.two,
    paddingVertical: 12,
  },
  hairline: {
    position: "absolute",
    left: Spacing.two + CIRCLE + CIRCLE_GAP,
    right: 0,
    bottom: 0,
    height: StyleSheet.hairlineWidth,
  },
  chosenEdge: {
    position: "absolute",
    left: 0,
    top: 10,
    bottom: 10,
    width: 3,
    borderRadius: 2,
  },
  rowLine: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: CIRCLE_GAP,
  },
  rowText: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  name: {
    flexShrink: 1,
    minWidth: 0,
    fontSize: 15,
  },
  // The time keeps its one line; a long name gives way to it.
  when: {
    flexShrink: 0,
    fontSize: 12,
    lineHeight: 20,
  },
  preview: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: Spacing.two,
  },
  readLine: {
    gap: Spacing.one,
    marginTop: Spacing.one,
  },
  readOnly: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.one,
  },
  tag: {
    flexShrink: 0,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 6,
    height: 18,
    justifyContent: "center",
  },
  tagText: {
    fontFamily: BrandFonts.bold,
    fontSize: 10,
    lineHeight: 14,
  },
  grow: {
    flex: 1,
  },
  undo: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.two,
    padding: Spacing.three,
    borderRadius: 12,
  },
  unreadDot: {
    position: "absolute",
    right: 0,
    // Level with the first line under the name.
    top: 27,
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  dotRoom: {
    paddingRight: 10 + Spacing.two,
  },
  footNote: {
    textAlign: "center",
    paddingTop: Spacing.two,
  },
  composeRoom: {
    height: COMPOSE_BUTTON_ROOM - Spacing.three,
  },
});
