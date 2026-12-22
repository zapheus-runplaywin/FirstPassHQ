import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { FormSection } from '@/components/form-section';
import { Icon, type IconName } from '@/components/icon';
import { useLeaveScreen, useListChanged, useScreenParams } from '@/components/list-detail';
import { Monogram, ReadBar } from '@/components/messages/parts';
import { RaiseConcernLink } from '@/components/safeguarding';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { Button, Card, ConfirmDelete, ErrorText } from '@/components/ui';
import { MessageQuestionCard } from '@/components/message-question';
import { BrandFonts, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useAuth } from '@/lib/auth';
import { blockWarning, canOfferBlock } from '@/lib/chat-blocks';
import { ReactionGlyph } from '@/components/messages/reaction-glyph';
import { ChatFileTiles, PhotoViewer, useChatFileLinks } from '@/components/messages/chat-files';
import { type ChatFile, loadChatFiles, showPostText } from '@/lib/chat-files';
import { type ClubReaction, reactionPeopleLines, type ReactionPerson } from '@/lib/chat-reactions';
import { useChatReactionsOn, useClub } from '@/lib/club';
import { formatDateTime, formatSentAt } from '@/lib/format';
import {
  audienceLabel,
  guardianCopyLabel,
  MESSAGE_COLUMNS,
  RECIPIENT_COLUMNS,
} from '@/lib/messages';
import { hiddenNote } from '@/lib/inbox';
import { isHqNotification } from '@/lib/message-list';
import { peopleCount } from '@/lib/chat-groups';
import { usePictureEmojis } from '@/lib/picture-emoji';
import { supabase } from '@/lib/supabase';
import type { InboxMessage, Message, MessageReceipt } from '@/lib/types';

export default function MessageScreen() {
  const { id } = useScreenParams<{ id: string }>();
  // Back to the list, which then shows the message where it now belongs.
  const leave = useLeaveScreen('/messages');
  const listChanged = useListChanged();
  const { session } = useAuth();
  const [message, setMessage] = useState<Message | null | undefined>(undefined);
  const [receipts, setReceipts] = useState<MessageReceipt[] | null>(null);
  const [copy, setCopy] = useState<Omit<InboxMessage, 'message'> | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [markingUnread, setMarkingUnread] = useState(false);
  const [moving, setMoving] = useState(false);
  // For a message the member sent: whether it is in their own Archived.
  const [sentArchived, setSentArchived] = useState<boolean | null>(null);
  // Whether the member blocks this post's author in chat groups, once known.
  const [blocked, setBlocked] = useState<boolean | null>(null);
  const [blocking, setBlocking] = useState(false);
  const [blockError, setBlockError] = useState<string | null>(null);
  const { features } = useClub();
  const reactionsOn = useChatReactionsOn();
  // Who reacted to a group post, as this member may see it: everyone for an
  // adult in the group, only their own for a member under 18, and their own
  // children's on a parent's copy.
  const [reactedBy, setReactedBy] = useState<ReactionPerson[]>([]);
  const [clubReaction, setClubReaction] = useState<ClubReaction>(null);
  // A group post's photos and files, where files show in its group (MSG-17).
  const [files, setFiles] = useState<ChatFile[]>([]);
  const [viewing, setViewing] = useState<ChatFile | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const links = useChatFileLinks(files);
  // The sender's emoji picture, in place of their initials (UI-13).
  const pictures = usePictureEmojis([message?.sender_id]);
  // The "opened" mark, so "Mark as unread" can't land before it.
  const markedRead = useRef<PromiseLike<unknown>>(Promise.resolve());

  const load = useCallback(async () => {
    const [{ data }, own] = await Promise.all([
      supabase.from('messages').select(MESSAGE_COLUMNS).eq('id', id).maybeSingle(),
      supabase
        .from('message_recipients')
        .select(RECIPIENT_COLUMNS)
        .eq('message_id', id)
        .eq('profile_id', session?.user.id ?? '')
        .maybeSingle(),
    ]);
    const loaded = (data as Message | null) ?? null;
    const ownCopy = (own.data as Omit<InboxMessage, 'message'> | null) ?? null;
    setMessage(loaded);
    setCopy(ownCopy);
    if (!loaded) return;
    if (
      features.chatGroups &&
      canOfferBlock({
        isChatPost: loaded.audience === 'chat',
        inMyGroup: !!ownCopy?.chat_group_id,
        senderId: loaded.sender_id,
        myId: session?.user.id,
      })
    ) {
      const { data: isBlocked } = await supabase.rpc('chat_member_blocked', {
        p_profile_id: loaded.sender_id,
      });
      setBlocked(!!isBlocked);
    } else {
      setBlocked(null);
    }
    if (features.chatGroups && loaded.audience === 'chat') {
      setFiles((await loadChatFiles([loaded.id])).get(loaded.id) ?? []);
    } else {
      setFiles([]);
    }
    if (reactionsOn && loaded.audience === 'chat') {
      const [{ data: people }, { data: club }] = await Promise.all([
        supabase.rpc('chat_post_reactions', { p_message_id: id }),
        supabase.rpc('chat_club_reaction'),
      ]);
      setClubReaction((club as ClubReaction | undefined) ?? null);
      setReactedBy((people as ReactionPerson[] | null) ?? []);
    } else {
      setReactedBy([]);
    }
    // Opening a message marks it read. Does nothing for its sender.
    // Beside the list, the list then drops the message's unread dot.
    markedRead.current = supabase
      .rpc('mark_message_read', { p_message_id: id })
      .then(() => listChanged());
    // Read receipts are for the sender only.
    if (loaded.sender_id === session?.user.id) {
      const [{ data: rows }, { data: archivedNow }] = await Promise.all([
        supabase.rpc('message_receipts', { p_message_id: id }),
        loaded.audience === 'chat'
          ? Promise.resolve({ data: null })
          : supabase.rpc('sent_message_archived', { p_message_id: id }),
      ]);
      setReceipts((rows as MessageReceipt[] | null) ?? []);
      setSentArchived(loaded.audience === 'chat' ? null : !!archivedNow);
    } else {
      setSentArchived(null);
    }
  }, [id, session, features.chatGroups, reactionsOn, listChanged]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  // Puts the message back as unread in the member's own inbox, for later. The
  // sender's receipt still shows it was read.
  async function markUnread() {
    setMarkingUnread(true);
    await markedRead.current;
    await supabase.rpc('mark_message_unread', { p_message_id: id });
    setMarkingUnread(false);
    leave();
  }

  // Archives the member's own copy, or moves it back to the inbox. Nothing is
  // deleted, and nobody else's copy changes.
  async function toggleArchived() {
    if (!copy) return;
    setMoving(true);
    await markedRead.current;
    await supabase.rpc(copy.archived_at ? 'move_message_to_inbox' : 'archive_message', {
      p_message_id: id,
    });
    setMoving(false);
    leave();
  }

  // Archives a message the member sent, or moves it back to their Inbox.
  // Only the sender's own Inbox changes: everyone who got it keeps their copy,
  // and the answers and who read it still show here.
  async function toggleSentArchived() {
    setMoving(true);
    await supabase.rpc(sentArchived ? 'move_sent_message_to_inbox' : 'archive_sent_message', {
      p_message_id: id,
    });
    setMoving(false);
    leave();
  }

  // Blocks or unblocks the post's author in the member's chat groups. Admins
  // and the safeguarding officers are told about a block.
  async function setAuthorBlocked(block: boolean) {
    if (!message?.sender_id) return;
    setBlocking(true);
    setBlockError(null);
    const { error } = block
      ? await supabase.rpc('block_chat_member', { p_message_id: message.id })
      : await supabase.rpc('unblock_chat_member', { p_profile_id: message.sender_id });
    setBlocking(false);
    if (error) {
      setBlockError(error.message);
      return;
    }
    setBlocked(block);
  }

  async function onRefresh() {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  if (message === undefined) return null;
  const copyLabel = copy
    ? guardianCopyLabel(message?.sender_id ?? null, copy.for_children, copy.for_child_names)
    : null;
  if (message === null) {
    return (
      <Screen>
        <ThemedText type="small" themeColor="textSecondary">
          This message isn’t available.
        </ThemedText>
      </Screen>
    );
  }

  return (
    <Screen refreshing={refreshing} onRefresh={onRefresh}>
      <View style={styles.header}>
        {/* Their emoji picture or initials, never a photo; the circle opens nothing. */}
        <Monogram
          name={message.sender_name}
          emoji={message.sender_id ? pictures.get(message.sender_id) : undefined}
          icon={message.sender_name && !isHqNotification(message) ? undefined : 'home'}
          size={40}
          onPage
        />
        <View style={styles.headerText}>
          <ThemedText style={styles.sender}>{message.sender_name ?? 'Club'}</ThemedText>
          {/* What HQ sends by itself is never called a broadcast (Matt, 13 December 2026). */}
          {isHqNotification(message) ? (
            <ThemedText type="small" themeColor="textSecondary" testID="hq-notification-line">
              HQ notification, sent automatically
            </ThemedText>
          ) : null}
          <ThemedText type="small" themeColor="textSecondary">
            To {audienceLabel(message.audience, message.audience_role, message.audience_label)}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {formatDateTime(new Date(message.created_at))}
          </ThemedText>
          {copyLabel ? (
            <ThemedText type="small" themeColor="textSecondary">
              {copyLabel}
            </ThemedText>
          ) : null}
        </View>
        {/* What the member does with their own copy, as two icons at the top.
            A post in one of the member's chat groups is read in its group. */}
        {copy && !copy.chat_group_id ? (
          <View style={styles.actions}>
            <IconAction icon="mail" title="Mark as unread" busy={markingUnread} onPress={markUnread} />
            <IconAction
              icon={copy.archived_at ? 'inbox' : 'archive'}
              title={copy.archived_at ? 'Move to inbox' : 'Archive'}
              busy={moving}
              onPress={toggleArchived}
            />
          </View>
        ) : null}
        {/* What the member sent, and has no copy of: archived from their own Inbox. */}
        {!copy && sentArchived !== null ? (
          <View style={styles.actions}>
            <IconAction
              icon={sentArchived ? 'inbox' : 'archive'}
              title={sentArchived ? 'Move to inbox' : 'Archive'}
              busy={moving}
              onPress={toggleSentArchived}
            />
          </View>
        ) : null}
      </View>

      {/* The words sit on the page itself, as they do in a chat group. */}
      <View style={[styles.body, message.removed_at ? styles.hidden : undefined]}>
        {showPostText(files) ? (
          <ThemedText
            selectable
            themeColor={message.removed_at ? 'textSecondary' : undefined}
            style={styles.words}>
            {message.body}
          </ThemedText>
        ) : null}
        {files.length ? (
          <ChatFileTiles files={files} links={links} maxWidth={300} onOpenPhoto={setViewing} onError={setFileError} />
        ) : null}
        <ErrorText>{fileError}</ErrorText>
        {message.removed_at ? (
          <ThemedText type="small" themeColor="textSecondary">
            {hiddenNote(message)}
          </ThemedText>
        ) : null}
      </View>

      {message.answer_options ? <MessageQuestionCard messageId={message.id} /> : null}

      {reactedBy.length ? <ReactedBy people={reactedBy} club={clubReaction} /> : null}
      {receipts ? <Receipts receipts={receipts} /> : null}
      {blocked !== null ? (
        <View style={styles.buttons}>
          <ErrorText>{blockError}</ErrorText>
          {blocked ? (
            <>
              <ThemedText type="small" themeColor="textSecondary">
                You’ve blocked {message.sender_name ?? 'this member'}: their posts don’t show in your
                groups.
              </ThemedText>
              <Button
                title={`Unblock ${message.sender_name ?? 'this member'}`}
                variant="secondary"
                busy={blocking}
                onPress={() => setAuthorBlocked(false)}
              />
            </>
          ) : (
            <ConfirmDelete
              title={`Block ${message.sender_name ?? 'this member'}`}
              warning={blockWarning(message.sender_name ?? 'this member')}
              confirmTitle="Block"
              busy={blocking}
              onConfirm={() => setAuthorBlocked(true)}
            />
          )}
        </View>
      ) : null}
      <RaiseConcernLink
        context={`Message from ${message.sender_name ?? 'the club'}, ${formatDateTime(new Date(message.created_at))}`}
        label="Report this message"
        messageId={message.id}
      />
      <PhotoViewer file={viewing} link={viewing ? links.get(viewing.path) : undefined} onClose={() => setViewing(null)} />
    </Screen>
  );
}

/** One of the things a member does with their own copy: a round icon at the top of the message. */
function IconAction({
  icon,
  title,
  busy,
  onPress,
}: {
  icon: IconName;
  /** What it does, said to screen readers and shown when a pointer rests on it. */
  title: string;
  busy: boolean;
  onPress: () => void;
}) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      aria-label={title}
      disabled={busy}
      hitSlop={4}
      onPress={onPress}
      style={({ pressed }) => [
        styles.action,
        { backgroundColor: theme.backgroundElement, opacity: pressed ? 0.7 : 1 },
      ]}>
      {busy ? <ActivityIndicator color={theme.text} /> : <Icon name={icon} size={18} />}
    </Pressable>
  );
}

/** Who reacted to a group post, folded away under a count. */
function ReactedBy({ people, club }: { people: ReactionPerson[]; club: ClubReaction }) {
  const lines = reactionPeopleLines(people, club);
  if (!lines.length) return null;
  return (
    <FormSection title="Reactions" summary={peopleCount(lines.length)}>
      {lines.map((line, i) => (
        <View key={`${i}-${line.who}`} style={styles.receipt}>
          <ThemedText type="small" style={styles.grow} numberOfLines={1}>
            {line.who}
          </ThemedText>
          <ReactionGlyph reactionKey={line.key} emoji={line.emoji} />
        </View>
      ))}
    </FormSection>
  );
}

/**
 * Who has read a message, for its sender only. Whoever hasn't read it leads,
 * by name: they are the ones to follow up. Who has read it, and when, opens
 * when the sender asks for it, so the page stays short.
 */
function Receipts({ receipts }: { receipts: MessageReceipt[] }) {
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  const read = receipts.filter((r) => r.read_at);
  const notRead = receipts.filter((r) => !r.read_at);
  return (
    <Card style={styles.receipts}>
      <ThemedText type="cardTitle">
        Read by {read.length} of {receipts.length}
      </ThemedText>
      <ReadBar read={read.length} of={receipts.length} />
      {notRead.length > 0 ? (
        <ThemedText type="small">
          <ThemedText type="smallBold">Not read yet</ThemedText>
          {': '}
          <ThemedText type="small" themeColor="textSecondary">
            {notRead.map((receipt) => receipt.full_name ?? 'Unnamed member').join(', ')}
          </ThemedText>
        </ThemedText>
      ) : null}
      {read.length > 0 ? (
        <>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Who has read it, and when"
            accessibilityState={{ expanded: open }}
            onPress={() => setOpen((o) => !o)}
            hitSlop={6}
            style={styles.receipt}>
            <ThemedText type="smallBold" style={[styles.grow, { color: theme.tint }]}>
              Who has read it, and when
            </ThemedText>
            <Icon name={open ? 'chevron-up' : 'chevron-down'} size={16} color={theme.tint} />
          </Pressable>
          {open
            ? read.map((receipt) => (
                <View key={receipt.profile_id} style={styles.receipt}>
                  <ThemedText type="small" style={styles.grow} numberOfLines={1}>
                    {receipt.full_name ?? 'Unnamed member'}
                  </ThemedText>
                  <ThemedText type="small" themeColor="positive">
                    ✓ Read {formatSentAt(new Date(receipt.read_at as string))}
                  </ThemedText>
                </View>
              ))
            : null}
        </>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  hidden: {
    opacity: 0.6,
  },
  body: {
    gap: Spacing.two,
  },
  words: {
    fontSize: 17,
    lineHeight: 26,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  headerText: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  sender: {
    fontFamily: BrandFonts.bold,
    fontSize: 18,
    lineHeight: 24,
  },
  actions: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  action: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttons: {
    gap: Spacing.two,
  },
  receipts: {
    gap: Spacing.two,
  },
  receipt: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingVertical: 2,
  },
  grow: {
    flex: 1,
  },
});
