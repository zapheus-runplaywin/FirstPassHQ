import * as DocumentPicker from "expo-document-picker";
import * as ImagePicker from "expo-image-picker";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Keyboard,
  Platform,
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { FormSection } from "@/components/form-section";
import { EmptyState } from "@/components/messages/parts";
import { RaiseConcernLink } from "@/components/safeguarding";
import {
  ScreenTitle,
  useLeaveScreen,
  useListChanged,
  useScreenParams,
} from "@/components/list-detail";
import { Screen } from "@/components/screen";
import { SwipeAction } from "@/components/swipe-action";
import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import { Button, ErrorText } from "@/components/ui";
import { BrandFonts, MaxContentWidth, Spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";
import { isMinor } from "@/lib/age";
import { useAuth } from "@/lib/auth";
import {
  type ChatGroup,
  type ChatGroupMember,
  type ChatPost,
  hiddenLine,
  mergePosts,
  peopleCount,
  postingNote,
  POSTS_PAGE,
  ALONE_NOTE,
  readOnlyNote,
  UNDER_18_POSTING_NOTE,
} from "@/lib/chat-groups";
import { ReactionGlyph } from "@/components/messages/reaction-glyph";
import {
  ChatFileTiles,
  PendingFiles,
  PhotoViewer,
  useChatFileLinks,
} from "@/components/messages/chat-files";
import { Icon } from "@/components/icon";
import {
  type ChatFile,
  type ChatFileStatus,
  DOCUMENT_PICKER_TYPES,
  fileStatusNote,
  filesLeft,
  loadChatFiles,
  MAX_CHAT_FILES,
  type PendingFile,
  pendingFromDocument,
  pendingFromPhoto,
  sendChatFiles,
  showPostText,
  prepareChatFile,
} from "@/lib/chat-files";
import {
  chipLabel,
  type ClubReaction,
  HOW_TO_REACT,
  myReaction,
  nextReaction,
  type PostReactions,
  reactionChoices,
  type ReactionCountRow,
  type ReactionKey,
  reactionsByPost,
  reactionStatusNote,
  type ReactionStatus,
  withMyReaction,
} from "@/lib/chat-reactions";
import { useChatReactionsOn } from "@/lib/club";
import { formatPastDay, formatSentAt } from "@/lib/format";
import { sameDay } from "@/lib/message-list";
import { supabase } from "@/lib/supabase";

const MAX_LENGTH = 4000;
/** How often an open group looks for new posts. */
const REFRESH_MS = 15000;

/**
 * One chat group, laid out like a messaging app: it opens at the newest post
 * with the box to write in at the foot, and older posts load as the member
 * scrolls up. Only those who can post get the box (adults in it, and
 * under-18s in their own squad's or team's groups while a coach is in them).
 * Posts sit under the day they were sent, and a run of posts from one person
 * names them once. Opening it marks its posts read. Tapping a post opens it on its own, with
 * its read receipts for its sender and a way to report it. The group's
 * coaches swipe a post to hide it from everyone but its author, the coaches
 * and the author's parents (greyed out for them), or to show it again; its
 * text is kept for safeguarding.
 *
 * With reactions on, a member presses and holds a post to react with one of
 * seven emoji (or the club's own), and the counts sit under each post; tapping a count adds or
 * takes away that reaction. The database says where they work
 * (chat_group_reaction_status): not in a group with a member under 18 unless
 * the club allows it, and members under 18 only where they may post.
 *
 * With files on (MSG-17), a member who may send them adds up to four photos
 * or files to a post with the paperclip; photos are shrunk on the phone
 * first. Tapping a photo opens it full screen, and tapping a file saves it.
 * chat_group_file_status says where they work: not in a group with a member
 * under 18 unless the club allows it.
 */
export default function ChatGroupScreen() {
  // On a tablet the group opens beside the Inbox, told which one by the list.
  const { id } = useScreenParams<{ id: string }>();
  const leave = useLeaveScreen("/messages");
  const listChanged = useListChanged();
  const theme = useTheme();
  const { profile } = useAuth();
  const under18 = !!profile && isMinor(profile.date_of_birth, profile.under_17);
  const [group, setGroup] = useState<ChatGroup | null | undefined>(undefined);
  // Newest first: the list is drawn upside down so it starts at the newest.
  const [posts, setPosts] = useState<ChatPost[]>([]);
  const [olderLeft, setOlderLeft] = useState(false);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [members, setMembers] = useState<ChatGroupMember[]>([]);
  const [body, setBody] = useState("");
  const [posting, setPosting] = useState(false);
  const [hiding, setHiding] = useState(false);
  // Whether the member muted this group's notifications, once known.
  const [muted, setMuted] = useState<boolean | null>(null);
  const [muting, setMuting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const listRef = useRef<FlatList<ChatPost>>(null);
  const firstLoad = useRef(true);
  const reactionsOn = useChatReactionsOn();
  const [reactionStatus, setReactionStatus] = useState<ReactionStatus | null>(
    null,
  );
  const [reactions, setReactions] = useState<Map<string, PostReactions>>(
    new Map(),
  );
  /** The club's own reaction, such as a lightning bolt, when an admin chose one. */
  const [clubReaction, setClubReaction] = useState<ClubReaction>(null);
  /** The post whose reaction bar is open. */
  const [pickerFor, setPickerFor] = useState<string | null>(null);
  // Every post on screen, for the reactions to load with them.
  const postIds = useRef<Set<string>>(new Set());
  // Files and photos: whether they work here, the ones on the posts shown,
  // those chosen for the next post, and the photo open full screen.
  const [fileStatus, setFileStatus] = useState<ChatFileStatus | null>(null);
  const [files, setFiles] = useState<Map<string, ChatFile[]>>(new Map());
  const [pending, setPending] = useState<PendingFile[]>([]);
  const [attaching, setAttaching] = useState(false);
  const [preparing, setPreparing] = useState(false);
  const [progress, setProgress] = useState<string | null>(null);
  const [viewing, setViewing] = useState<ChatFile | null>(null);
  const allFiles = [...files.values()].flat();
  const links = useChatFileLinks(allFiles);
  const { profile: me } = useAuth();

  // The files on the posts on screen, when files show in this group.
  const loadFiles = useCallback(
    async (ids: string[]) => {
      const { data: status } = await supabase.rpc("chat_group_file_status", {
        p_group_id: id,
      });
      const known = (status as ChatFileStatus | null) ?? "off";
      setFileStatus(known);
      if (known === "off" || known === "under_18") {
        setFiles(new Map());
        return;
      }
      setFiles(await loadChatFiles(ids));
    },
    [id],
  );

  // The counts under the posts on screen, when reactions show in this group.
  const loadReactions = useCallback(
    async (ids: string[]) => {
      if (!reactionsOn) {
        setReactionStatus(null);
        setReactions(new Map());
        return;
      }
      const [{ data: status }, { data: club }] = await Promise.all([
        supabase.rpc("chat_group_reaction_status", { p_group_id: id }),
        supabase.rpc("chat_club_reaction"),
      ]);
      const known = (status as ReactionStatus | null) ?? "off";
      const clubEmoji = (club as ClubReaction | undefined) ?? null;
      setReactionStatus(known);
      setClubReaction(clubEmoji);
      if (known !== "on" && known !== "read_only") {
        setReactions(new Map());
        return;
      }
      const { data } = await supabase.rpc("chat_group_reactions", {
        p_group_id: id,
        p_message_ids: ids,
      });
      setReactions(
        reactionsByPost((data as ReactionCountRow[] | null) ?? [], clubEmoji),
      );
    },
    [id, reactionsOn],
  );

  // The group, its members and its latest posts, joined with any older posts
  // already loaded.
  const load = useCallback(async () => {
    const [groupsResult, postsResult, membersResult] = await Promise.all([
      supabase.rpc("my_chat_groups"),
      supabase.rpc("chat_group_posts", { p_group_id: id }),
      // Empty for members under 18, who don't see who else is in a group.
      supabase.rpc("chat_group_members", { p_group_id: id }),
    ]);
    const found = ((groupsResult.data as ChatGroup[] | null) ?? []).find(
      (g) => g.id === id,
    );
    const latest = (postsResult.data as ChatPost[] | null) ?? [];
    setGroup(found ?? null);
    setPosts((shown) => mergePosts(shown, latest));
    for (const p of latest) postIds.current.add(p.id);
    await Promise.all([
      loadReactions([...postIds.current]),
      loadFiles([...postIds.current]),
    ]);
    if (firstLoad.current) {
      firstLoad.current = false;
      setOlderLeft(latest.length >= POSTS_PAGE);
    }
    setMembers((membersResult.data as ChatGroupMember[] | null) ?? []);
    if (found) {
      await supabase.rpc("mark_chat_group_read", { p_group_id: id });
      // Beside the Inbox, the group's unread count there clears too.
      if (found.unread_count > 0) listChanged();
    }
  }, [id, loadReactions, loadFiles, listChanged]);

  // Muting is the member's own choice and changes only here or in the Inbox,
  // so it is read once rather than with every refresh.
  useEffect(() => {
    supabase.rpc("my_muted_chat_groups").then(({ data }) => {
      setMuted(
        ((data as { group_id: string }[] | null) ?? []).some(
          (m) => m.group_id === id,
        ),
      );
    });
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      load();
      const timer = setInterval(load, REFRESH_MS);
      return () => clearInterval(timer);
    }, [load]),
  );

  async function loadOlder() {
    const oldest = posts[posts.length - 1];
    if (!olderLeft || loadingOlder || !oldest) return;
    setLoadingOlder(true);
    const { data } = await supabase.rpc("chat_group_posts", {
      p_group_id: id,
      p_before: oldest.created_at,
    });
    const page = (data as ChatPost[] | null) ?? [];
    setPosts((shown) => mergePosts(shown, page));
    for (const p of page) postIds.current.add(p.id);
    await Promise.all([
      loadReactions([...postIds.current]),
      loadFiles([...postIds.current]),
    ]);
    setOlderLeft(page.length >= POSTS_PAGE);
    setLoadingOlder(false);
  }

  // The box to write in sits on the keyboard.
  useEffect(() => {
    const ios = Platform.OS === "ios";
    const shown = Keyboard.addListener(
      ios ? "keyboardWillShow" : "keyboardDidShow",
      (event) => setKeyboardHeight(event.endCoordinates.height),
    );
    const hidden = Keyboard.addListener(
      ios ? "keyboardWillHide" : "keyboardDidHide",
      () => setKeyboardHeight(0),
    );
    return () => {
      shown.remove();
      hidden.remove();
    };
  }, []);

  async function post() {
    if (!body.trim() && pending.length === 0) {
      setError("Write a message first.");
      return;
    }
    setPosting(true);
    setError(null);
    if (pending.length > 0) {
      try {
        await sendChatFiles(id, me?.id ?? "", body, pending, (done, total) =>
          setProgress(total > 1 ? `Sending ${done} of ${total}…` : null),
        );
      } catch (e) {
        setPosting(false);
        setProgress(null);
        setError((e as Error).message);
        return;
      }
      setPending([]);
      setProgress(null);
    } else {
      const { error: postError } = await supabase.rpc("post_to_chat_group", {
        p_group_id: id,
        p_body: body,
      });
      if (postError) {
        setPosting(false);
        setError(postError.message);
        return;
      }
    }
    setPosting(false);
    setBody("");
    await load();
    listRef.current?.scrollToOffset({ offset: 0, animated: true });
  }

  // Adds chosen photos or files, up to four a post: photos are shrunk and
  // redrawn (their location left behind), and every file's kind is checked.
  async function addFiles(chosen: PendingFile[]) {
    setAttaching(false);
    if (chosen.length === 0) return;
    setPreparing(true);
    const room = filesLeft(pending.length);
    const ready = await Promise.all(chosen.slice(0, room).map(prepareChatFile));
    setPreparing(false);
    const problems = ready.map((r) => r.problem).filter(Boolean);
    setPending((current) => [
      ...current,
      ...ready.flatMap((r) => (r.file ? [r.file] : [])),
    ]);
    if (problems.length) setError(problems[0]);
    else if (chosen.length > room)
      setError(`A post can have up to ${MAX_CHAT_FILES} photos or files.`);
    else setError(null);
  }

  async function pickPhotos() {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsMultipleSelection: true,
      selectionLimit: Math.max(filesLeft(pending.length), 1),
      // Shrunk again after, but this keeps the copy on the phone small.
      quality: 0.8,
      exif: false,
    });
    if (!result.canceled) await addFiles(result.assets.map(pendingFromPhoto));
    else setAttaching(false);
  }

  async function takePhoto() {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      setAttaching(false);
      setError("Allow the camera in your phone’s settings to take a photo.");
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ["images"],
      quality: 0.8,
      exif: false,
    });
    if (!result.canceled) await addFiles(result.assets.map(pendingFromPhoto));
    else setAttaching(false);
  }

  async function pickFiles() {
    const result = await DocumentPicker.getDocumentAsync({
      type: DOCUMENT_PICKER_TYPES,
      multiple: true,
      copyToCacheDirectory: true,
    });
    if (!result.canceled)
      await addFiles(result.assets.map(pendingFromDocument));
    else setAttaching(false);
  }

  async function setPostHidden(messageId: string, hide: boolean) {
    const { error: hideError } = await supabase.rpc(
      hide ? "remove_chat_post" : "show_chat_post",
      {
        p_message_id: messageId,
      },
    );
    if (hideError) {
      setError(hideError.message);
      return;
    }
    await load();
  }

  // Reacts, swaps the reaction or (the same one again) takes it away. The
  // count moves at once, and comes back from the database to be sure.
  async function react(messageId: string, picked: ReactionKey) {
    setPickerFor(null);
    const current = myReaction(reactions.get(messageId));
    const next = nextReaction(current, picked);
    setReactions((shown) =>
      new Map(shown).set(
        messageId,
        withMyReaction(shown.get(messageId), next, clubReaction),
      ),
    );
    const { error: reactError } = await supabase.rpc("set_chat_reaction", {
      p_message_id: messageId,
      p_reaction: next,
    });
    if (reactError) setError(reactError.message);
    await loadReactions([...postIds.current]);
  }

  async function toggleHidden() {
    if (!group) return;
    setHiding(true);
    await supabase.rpc("set_chat_group_hidden", {
      p_group_id: id,
      p_hidden: !group.hidden,
    });
    setHiding(false);
    if (!group.hidden) {
      leave();
      return;
    }
    await load();
    listChanged();
  }

  async function toggleMuted() {
    setMuting(true);
    const next = !muted;
    const { error: muteError } = await supabase.rpc("set_chat_group_muted", {
      p_group_id: id,
      p_muted: next,
    });
    setMuting(false);
    if (muteError) setError(muteError.message);
    else {
      setMuted(next);
      listChanged();
    }
  }

  if (group === undefined) return null;
  if (group === null) {
    return (
      <Screen>
        <ThemedText type="small" themeColor="textSecondary">
          This group isn’t available.
        </ThemedText>
      </Screen>
    );
  }

  const note = readOnlyNote(group.read_only_reason);
  // A group an admin set up shows before anyone else is in it; posting waits
  // until someone is.
  const alone = group.member_count < 2;
  const canPost = group.can_post && !alone;
  const canReact = reactionStatus === "on" && !alone;
  const reactionNote = reactionStatusNote(reactionStatus);
  const canAttach = canPost && fileStatus === "send";
  const fileNote = canPost ? fileStatusNote(fileStatus) : null;

  function renderPost({ item: p, index }: { item: ChatPost; index: number }) {
    // A post a coach hid: only its author, the group's coaches and the
    // author's parents still get it, greyed out.
    const hidden = !!p.removed_by_name;
    // The list is newest first, so the post before this one in time is the next in it.
    const before = posts[index + 1];
    const newDay = !before || !sameDay(before.created_at, p.created_at);
    // A run of posts from one person on one day names them once.
    const named =
      !p.mine && (newDay || before.sender_id !== p.sender_id || !p.sender_id);
    // No reactions on a post a coach hid, or one whose text the keep period removed.
    const reactable = canReact && !hidden && !p.body_removed;
    const counts = hidden || p.body_removed ? undefined : reactions.get(p.id);
    const picking = pickerFor === p.id && reactable;
    const postFiles = files.get(p.id);
    const row = (swiped?: () => boolean) => (
      <View style={[styles.postRow, p.mine ? styles.mineRow : undefined]}>
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            if (swiped?.()) return;
            if (pickerFor) {
              setPickerFor(null);
              return;
            }
            router.push({ pathname: "/messages/[id]", params: { id: p.id } });
          }}
          onLongPress={
            reactable ? () => setPickerFor(picking ? null : p.id) : undefined
          }
          accessibilityHint={reactable ? "Press and hold to react" : undefined}
          accessibilityActions={
            reactable ? [{ name: "longpress", label: "React" }] : undefined
          }
          onAccessibilityAction={
            reactable ? () => setPickerFor(picking ? null : p.id) : undefined
          }
          style={({ pressed }) => [
            styles.bubble,
            p.mine ? styles.mineBubble : styles.theirBubble,
            hidden ? styles.hidden : undefined,
            {
              backgroundColor: pressed
                ? theme.backgroundSelected
                : p.mine
                  ? theme.backgroundSelected
                  : theme.backgroundElement,
            },
          ]}
        >
          {named ? (
            <ThemedText
              type="smallBold"
              style={hidden ? undefined : { color: theme.tint }}
              themeColor={hidden ? "textSecondary" : undefined}
              numberOfLines={1}
            >
              {p.sender_name}
            </ThemedText>
          ) : null}
          {showPostText(postFiles) || p.body_removed ? (
            <ThemedText
              type="small"
              themeColor={hidden || p.body_removed ? "textSecondary" : undefined}
              style={p.body_removed ? styles.italic : undefined}
              selectable
            >
              {p.body}
            </ThemedText>
          ) : null}
          {postFiles?.length && !p.body_removed ? (
            <ChatFileTiles
              files={postFiles}
              links={links}
              onOpenPhoto={setViewing}
              onError={setError}
            />
          ) : null}
          {hidden ? (
            <ThemedText
              type="small"
              themeColor="textSecondary"
              style={[styles.meta, styles.italic]}
            >
              {hiddenLine(p.removed_by_name)}
            </ThemedText>
          ) : null}
          <ThemedText
            type="small"
            themeColor="textSecondary"
            style={styles.meta}
          >
            {formatSentAt(new Date(p.created_at))}
            {p.mine && p.recipient_count
              ? ` · Read by ${p.read_count ?? 0} of ${p.recipient_count}`
              : ""}
          </ThemedText>
        </Pressable>
        {picking ? (
          <View
            accessibilityLabel="Reactions"
            style={[
              styles.picker,
              { backgroundColor: theme.backgroundElement },
            ]}
          >
            {reactionChoices(clubReaction).map((r) => {
              const chosen = myReaction(counts) === r.key;
              return (
                <Pressable
                  key={r.key}
                  accessibilityRole="button"
                  accessibilityLabel={`React with ${r.label}`}
                  accessibilityState={{ selected: chosen }}
                  onPress={() => react(p.id, r.key)}
                  style={({ pressed }) => [
                    styles.pick,
                    chosen || pressed
                      ? { backgroundColor: theme.backgroundSelected }
                      : null,
                  ]}
                >
                  <ReactionGlyph
                    reactionKey={r.key}
                    emoji={r.emoji}
                    style={styles.pickEmoji}
                  />
                </Pressable>
              );
            })}
          </View>
        ) : null}
        {counts?.length ? (
          <View style={[styles.chips, p.mine ? styles.mineChips : undefined]}>
            {counts.map((r) => (
              <Pressable
                key={r.key}
                accessibilityRole={reactable ? "button" : "text"}
                accessibilityLabel={chipLabel(r)}
                disabled={!reactable}
                onPress={() => react(p.id, r.key)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: theme.backgroundElement,
                    borderColor: r.mine
                      ? theme.accent
                      : theme.backgroundElement,
                  },
                ]}
              >
                <View style={styles.chipInner}>
                  <ReactionGlyph
                    reactionKey={r.key}
                    emoji={r.emoji}
                    style={styles.chipEmoji}
                  />
                  <ThemedText type="small">{r.count}</ThemedText>
                </View>
              </Pressable>
            ))}
          </View>
        ) : null}
      </View>
    );
    // The group's coaches swipe a post to hide it, or a hidden one to show it again.
    const post = group?.can_remove ? (
      <SwipeAction
        label={hidden ? "Show" : "Hide"}
        onAction={() => setPostHidden(p.id, !hidden)}
      >
        {(swiped) => row(swiped)}
      </SwipeAction>
    ) : (
      row()
    );
    if (!newDay) return post;
    return (
      <View style={styles.dayGroup}>
        <ThemedText
          type="small"
          themeColor="textSecondary"
          accessibilityRole="header"
          style={styles.day}
        >
          {formatPastDay(new Date(p.created_at))}
        </ThemedText>
        {post}
      </View>
    );
  }

  // In an upside-down list the header sits at the foot, under the newest post.
  const footNote = alone
    ? ALONE_NOTE
    : canPost
      ? under18
        ? UNDER_18_POSTING_NOTE
        : postingNote(members.some((m) => m.under_18))
      : note;

  return (
    <ThemedView style={styles.container}>
      <ScreenTitle title={group.name} />
      <SafeAreaView
        edges={
          keyboardHeight > 0 ? ["left", "right"] : ["bottom", "left", "right"]
        }
        // The box to write in rides on the keyboard, on both platforms, as in
        // Screen (src/components/screen.tsx).
        style={[
          styles.safeArea,
          keyboardHeight > 0 ? { paddingBottom: keyboardHeight } : null,
        ]}
      >
        <View
          style={[
            styles.details,
            { borderBottomColor: theme.backgroundElement },
          ]}
        >
          <FormSection
            title="About this group"
            summary={
              members.length
                ? peopleCount(members.length)
                : "Mute it, archive it, or report a post"
            }
          >
            {members.map((m) => (
              <View key={m.profile_id} style={styles.row}>
                <ThemedText type="small" style={styles.grow} numberOfLines={1}>
                  {m.full_name ?? "Unnamed member"}
                  {m.under_18 ? " (under 18)" : ""}
                </ThemedText>
                {m.detail ? (
                  <ThemedText
                    type="small"
                    themeColor="textSecondary"
                    numberOfLines={1}
                  >
                    {m.detail}
                  </ThemedText>
                ) : null}
              </View>
            ))}
            {muted === null ? null : (
              <>
                <Button
                  title={muted ? "Unmute notifications" : "Mute notifications"}
                  variant="secondary"
                  busy={muting}
                  onPress={toggleMuted}
                />
                <ThemedText type="small" themeColor="textSecondary">
                  {muted
                    ? "Muted: no notifications for this group. New posts still show in your Inbox."
                    : "Muting stops this group’s notifications for you alone. It stays in your Inbox."}
                </ThemedText>
              </>
            )}
            <Button
              title={group.hidden ? "Move to inbox" : "Archive this group"}
              variant="secondary"
              busy={hiding}
              onPress={toggleHidden}
            />
            <ThemedText type="small" themeColor="textSecondary">
              {group.hidden
                ? "Archived: new posts still reach you, already marked read."
                : "Archiving moves it to Archived. New posts still reach you, already marked read."}
            </ThemedText>
            {fileNote ? (
              <ThemedText type="small" themeColor="textSecondary">
                {fileNote}
              </ThemedText>
            ) : null}
            {canReact || reactionNote ? (
              <ThemedText type="small" themeColor="textSecondary">
                {canReact ? HOW_TO_REACT : reactionNote}
              </ThemedText>
            ) : null}
            <RaiseConcernLink label="Worried about a post? Open it and report it, or raise a concern" />
            <Button
              title="Blocked people"
              variant="secondary"
              onPress={() => router.push("/messages/blocked")}
            />
            <ThemedText type="small" themeColor="textSecondary">
              To block someone, open one of their posts. You stop seeing their
              posts in your groups.
            </ThemedText>
          </FormSection>
        </View>

        <FlatList
          ref={listRef}
          testID="chat-posts"
          style={styles.grow}
          contentContainerStyle={styles.list}
          data={posts}
          inverted
          keyExtractor={(p) => p.id}
          renderItem={renderPost}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
          onEndReached={loadOlder}
          onEndReachedThreshold={0.3}
          ListHeaderComponent={
            footNote ? (
              <ThemedText
                type="small"
                themeColor="textSecondary"
                style={styles.footNote}
              >
                {footNote}
              </ThemedText>
            ) : undefined
          }
          ListFooterComponent={
            loadingOlder ? (
              <ActivityIndicator style={styles.older} />
            ) : posts.length && !olderLeft ? (
              <ThemedText
                type="small"
                themeColor="textSecondary"
                style={styles.older}
              >
                Start of the group
              </ThemedText>
            ) : undefined
          }
          ListEmptyComponent={
            // The list turns this View the right way up; EmptyState takes no style itself.
            <View>
              <EmptyState
                icon="message-square"
                title="No posts yet"
                text={
                  canPost
                    ? "Start the conversation below."
                    : "Posts in this group will show here."
                }
              />
            </View>
          }
        />

        {canPost ? (
          <View
            style={[
              styles.composer,
              { borderTopColor: theme.backgroundElement },
            ]}
          >
            <ErrorText>{error}</ErrorText>
            <PendingFiles
              files={pending}
              busy={posting}
              onRemove={(key) =>
                setPending((current) => current.filter((f) => f.key !== key))
              }
            />
            {attaching ? (
              <View style={styles.attachMenu} accessibilityLabel="Add to post">
                <Button title="Photos" variant="secondary" onPress={pickPhotos} />
                {Platform.OS === "web" ? null : (
                  <Button title="Camera" variant="secondary" onPress={takePhoto} />
                )}
                <Button title="File" variant="secondary" onPress={pickFiles} />
              </View>
            ) : null}
            {preparing || progress ? (
              <ThemedText type="small" themeColor="textSecondary">
                {progress ?? "Making photos smaller…"}
              </ThemedText>
            ) : null}
            <View style={styles.row}>
              {canAttach ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Add a photo or file"
                  accessibilityState={{ expanded: attaching }}
                  disabled={
                    posting || preparing || filesLeft(pending.length) === 0
                  }
                  onPress={() => setAttaching((open) => !open)}
                  style={({ pressed }) => [
                    styles.attach,
                    {
                      opacity:
                        pressed || filesLeft(pending.length) === 0 ? 0.5 : 1,
                    },
                  ]}
                >
                  <Icon name="paperclip" size={22} color={theme.tint} />
                </Pressable>
              ) : null}
              <TextInput
                accessibilityLabel="Post to the group"
                value={body}
                onChangeText={setBody}
                placeholder={pending.length ? "Add a message (optional)" : "Write a message"}
                placeholderTextColor={theme.textSecondary}
                multiline
                rows={1}
                maxLength={MAX_LENGTH}
                style={[
                  styles.input,
                  {
                    backgroundColor: theme.backgroundElement,
                    color: theme.text,
                  },
                ]}
              />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Post"
                disabled={posting || preparing}
                onPress={post}
                style={({ pressed }) => [
                  styles.send,
                  {
                    backgroundColor: theme.accent,
                    opacity: posting || pressed ? 0.7 : 1,
                  },
                ]}
              >
                {posting ? (
                  <ActivityIndicator color={theme.onAccent} />
                ) : (
                  <ThemedText
                    type="smallBold"
                    style={{ color: theme.onAccent }}
                  >
                    Post
                  </ThemedText>
                )}
              </Pressable>
            </View>
            {body.length > MAX_LENGTH - 200 ? (
              <ThemedText type="small" themeColor="textSecondary">
                {MAX_LENGTH - body.length} characters left
              </ThemedText>
            ) : null}
          </View>
        ) : null}
      </SafeAreaView>
      <PhotoViewer
        file={viewing}
        link={viewing ? links.get(viewing.path) : undefined}
        onClose={() => setViewing(null)}
      />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
  },
  safeArea: {
    flex: 1,
    width: "100%",
    maxWidth: MaxContentWidth,
  },
  details: {
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  list: {
    flexGrow: 1,
    gap: Spacing.two,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
  },
  postRow: {
    alignItems: "flex-start",
    gap: Spacing.one,
  },
  mineRow: {
    alignItems: "flex-end",
  },
  bubble: {
    maxWidth: "85%",
    borderRadius: 16,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    gap: 2,
  },
  italic: {
    fontStyle: "italic",
  },
  picker: {
    flexDirection: "row",
    flexWrap: "wrap",
    maxWidth: "100%",
    borderRadius: 22,
    padding: Spacing.half,
    gap: Spacing.half,
  },
  pick: {
    width: 38,
    height: 44,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
  },
  pickEmoji: {
    fontSize: 22,
    lineHeight: 28,
  },
  chips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.one,
    maxWidth: "85%",
  },
  mineChips: {
    justifyContent: "flex-end",
  },
  chipInner: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.one,
  },
  chipEmoji: {
    fontSize: 16,
    lineHeight: 22,
  },
  chip: {
    minHeight: 32,
    borderRadius: 16,
    borderWidth: 1.5,
    paddingHorizontal: Spacing.two,
    justifyContent: "center",
  },
  hidden: {
    opacity: 0.55,
  },
  meta: {
    fontSize: 12,
  },
  footNote: {
    textAlign: "center",
    paddingTop: Spacing.two,
  },
  older: {
    textAlign: "center",
    paddingVertical: Spacing.two,
  },
  dayGroup: {
    gap: Spacing.two,
  },
  day: {
    textAlign: "center",
    fontSize: 12,
    lineHeight: 16,
    paddingTop: Spacing.two,
  },
  // The corner nearest the edge is squared off, as a speech bubble's tail.
  mineBubble: {
    borderBottomRightRadius: 4,
  },
  theirBubble: {
    borderBottomLeftRadius: 4,
  },
  composer: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.two,
    gap: Spacing.one,
  },
  input: {
    flex: 1,
    minHeight: 44,
    maxHeight: 132,
    borderRadius: 22,
    paddingHorizontal: Spacing.three,
    paddingTop: 11,
    paddingBottom: 11,
    fontFamily: BrandFonts.regular,
    fontSize: 16,
  },
  send: {
    height: 44,
    minWidth: 64,
    borderRadius: 22,
    paddingHorizontal: Spacing.three,
    alignItems: "center",
    justifyContent: "center",
  },
  row: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: Spacing.two,
  },
  grow: {
    flex: 1,
  },
  attach: {
    width: 40,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  attachMenu: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.two,
  },
});
