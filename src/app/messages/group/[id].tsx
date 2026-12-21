import * as DocumentPicker from "expo-document-picker";
import * as ImagePicker from "expo-image-picker";
import { router, Stack, useFocusEffect } from "expo-router";
import {
  type Ref,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import {
  ActivityIndicator,
  FlatList,
  Keyboard,
  Platform,
  Pressable,
  StyleSheet,
  TextInput,
  useWindowDimensions,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  GROUP_PILL_ROOM,
  GroupPill,
  PillAction,
  PillDivider,
} from "@/components/messages/group-pill";
import { EmptyState, Monogram } from "@/components/messages/parts";
import { RaiseConcernLink } from "@/components/safeguarding";
import {
  ScreenTitle,
  useLeaveScreen,
  useListChanged,
  useOwnBar,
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
import { Icon, type IconName } from "@/components/icon";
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
import { DEFAULT_LOOK, type GroupLook } from "@/lib/chat-group-icons";
import {
  loadOneGroup,
  saveGroupLook,
  unlessSame,
} from "@/lib/chat-group-load";
import {
  forgetGroup,
  recallGroup,
  rememberGroup,
} from "@/lib/chat-group-cache";
import { LookChooser } from "@/components/messages/look-chooser";
import { hasRole } from "@/lib/roles";
import { useChatReactionsOn } from "@/lib/club";
import { formatPastDay, formatSentAt } from "@/lib/format";
import { sameDay } from "@/lib/message-list";
import { usePictureEmojis } from "@/lib/picture-emoji";
import { supabase } from "@/lib/supabase";

const MAX_LENGTH = 4000;
/** How often an open group looks for new posts. */
const REFRESH_MS = 15000;
/** How long after an admin's last tap on a look the Inbox beside it reloads. */
const LOOK_SETTLE_MS = 1500;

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
  const { width: windowWidth } = useWindowDimensions();
  const { profile } = useAuth();
  const myId = profile?.id;
  const under18 = !!profile && isMinor(profile.date_of_birth, profile.under_17);
  // What the Inbox or an earlier visit already knows, shown at the tap while
  // the database is asked (MSG-24; Matt, 21 December 2026: "Opening a group
  // chat can take 0.5-2 seconds … 2 seconds is too much").
  const [seen] = useState(() => recallGroup(myId, id));
  const [group, setGroup] = useState<ChatGroup | null | undefined>(
    seen?.group,
  );
  // The last load failed (no connection, or the sign-in was being renewed).
  const [loadFailed, setLoadFailed] = useState(false);
  // The pill is this screen's bar; beside the Inbox the pane leaves its own out.
  const { beside, close } = useOwnBar(!!group);
  // Newest first: the list is drawn upside down so it starts at the newest.
  const [posts, setPosts] = useState<ChatPost[]>(seen?.posts ?? []);
  const [olderLeft, setOlderLeft] = useState(false);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [members, setMembers] = useState<ChatGroupMember[]>(
    seen?.members ?? [],
  );
  // The box to write in keeps its own words, so typing redraws only the box.
  const writeBox = useRef<WriteBoxHandle>(null);
  // Trying again after a load failed.
  const [retrying, setRetrying] = useState(false);
  const [posting, setPosting] = useState(false);
  const [hiding, setHiding] = useState(false);
  // Whether the member muted this group's notifications, once known.
  const [muted, setMuted] = useState<boolean | null>(seen?.muted ?? null);
  const [muting, setMuting] = useState(false);
  // The icon and colour an admin gave the group, and an admin's chooser for them.
  const [look, setLook] = useState<GroupLook>(seen?.look ?? DEFAULT_LOOK);
  const [choosingLook, setChoosingLook] = useState(false);
  // Beside the Inbox, a change of look reloads it once the taps stop, not at
  // every tap (MSG-22); leaving the group reloads it straight away.
  const lookChanged = useRef<ReturnType<typeof setTimeout> | null>(null);
  const listChangedNow = useRef(listChanged);
  useEffect(() => {
    listChangedNow.current = listChanged;
  }, [listChanged]);
  useEffect(
    () => () => {
      if (lookChanged.current) {
        clearTimeout(lookChanged.current);
        listChangedNow.current();
      }
    },
    [],
  );
  const isAdmin = !!profile && hasRole(profile, "admin");
  const [error, setError] = useState<string | null>(null);
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const listRef = useRef<FlatList<ChatPost>>(null);
  const firstLoad = useRef(true);
  const reactionsOn = useChatReactionsOn();
  const [reactionStatus, setReactionStatus] = useState<ReactionStatus | null>(
    reactionsOn ? (seen?.reactionStatus ?? null) : null,
  );
  const [reactions, setReactions] = useState<
    ReadonlyMap<string, PostReactions>
  >((reactionsOn && seen?.reactions) || new Map());
  /** The club's own reaction, such as a lightning bolt, when an admin chose one. */
  const [clubReaction, setClubReaction] = useState<ClubReaction>(
    seen?.clubReaction ?? null,
  );
  // Senders' emoji pictures, in place of their initials (UI-13).
  const pictures = usePictureEmojis(posts.map((post) => post.sender_id));
  /** The post whose reaction bar is open. */
  const [pickerFor, setPickerFor] = useState<string | null>(null);
  // Every post on screen, for the reactions to load with them.
  const postIds = useRef<Set<string>>(
    new Set((seen?.posts ?? []).map((p) => p.id)),
  );
  // Files and photos: whether they work here, the ones on the posts shown,
  // those chosen for the next post, and the photo open full screen.
  const [fileStatus, setFileStatus] = useState<ChatFileStatus | null>(
    seen?.fileStatus ?? null,
  );
  const [files, setFiles] = useState<ReadonlyMap<string, ChatFile[]>>(
    seen?.files ?? new Map(),
  );
  const [pending, setPending] = useState<PendingFile[]>([]);
  const [attaching, setAttaching] = useState(false);
  const [preparing, setPreparing] = useState(false);
  const [progress, setProgress] = useState<string | null>(null);
  const [viewing, setViewing] = useState<ChatFile | null>(null);
  // The pill at the top, opened out into the group's details.
  const [aboutOpen, setAboutOpen] = useState(false);
  // The first post this member hadn't read as the group opened, for the New line.
  const [newFrom, setNewFrom] = useState<string | null>(null);
  // Words on their way: shown at once, greyed, until the database has them.
  const [sending, setSending] = useState<string | null>(null);
  // Scrolled well away from the newest post, so a way back to it shows.
  const [away, setAway] = useState(false);
  const allFiles = [...files.values()].flat();
  const links = useChatFileLinks(allFiles);
  const { profile: me } = useAuth();

  // The files on the posts on screen, when files show in this group.
  // Whether files show is asked when the group opens, not at every refresh.
  const fileStatusRef = useRef<ChatFileStatus | null>(null);
  const askFileStatus = useCallback(async () => {
    const { data: status } = await supabase.rpc("chat_group_file_status", {
      p_group_id: id,
    });
    const known = (status as ChatFileStatus | null) ?? "off";
    fileStatusRef.current = known;
    setFileStatus(known);
  }, [id]);
  const loadFiles = useCallback(
    async (ids: string[], askStatus = true) => {
      if (askStatus || fileStatusRef.current === null) await askFileStatus();
      const known = fileStatusRef.current;
      if (known === "off" || known === "under_18") {
        setFiles((shown) => unlessSame(shown, new Map()));
        return;
      }
      const found = await loadChatFiles(ids);
      setFiles((shown) => unlessSame(shown, found));
    },
    [askFileStatus],
  );

  // The counts under the posts on screen, when reactions show in this group.
  // Whether reactions work here, and the club's own, are asked when the
  // group opens, not at every refresh.
  const reactionAsked = useRef<{
    status: ReactionStatus;
    club: ClubReaction;
  } | null>(null);
  const askReactionStatus = useCallback(async () => {
    if (!reactionsOn) return;
    const [{ data: status }, { data: club }] = await Promise.all([
      supabase.rpc("chat_group_reaction_status", { p_group_id: id }),
      supabase.rpc("chat_club_reaction"),
    ]);
    reactionAsked.current = {
      status: (status as ReactionStatus | null) ?? "off",
      club: (club as ClubReaction | undefined) ?? null,
    };
    setReactionStatus(reactionAsked.current.status);
    setClubReaction(reactionAsked.current.club);
  }, [id, reactionsOn]);
  const loadReactions = useCallback(
    async (ids: string[], askStatus = true) => {
      if (!reactionsOn) {
        reactionAsked.current = null;
        setReactionStatus(null);
        setReactions((shown) => unlessSame(shown, new Map()));
        return;
      }
      if (askStatus || reactionAsked.current === null)
        await askReactionStatus();
      if (reactionAsked.current === null) return;
      const { status: known, club: clubEmoji } = reactionAsked.current;
      if (known !== "on" && known !== "read_only") {
        setReactions((shown) => unlessSame(shown, new Map()));
        return;
      }
      const { data } = await supabase.rpc("chat_group_reactions", {
        p_group_id: id,
        p_message_ids: ids,
      });
      const found = reactionsByPost(
        (data as ReactionCountRow[] | null) ?? [],
        clubEmoji,
      );
      setReactions((shown) => unlessSame(shown, found));
    },
    [id, reactionsOn, askReactionStatus],
  );

  // The group, its members and its latest posts, joined with any older posts
  // already loaded. Opening the group (full) also asks who is in it and
  // whether reactions and files work here; the refresh every 15 seconds, and
  // the reload after the member posts, ask only for the group and its posts,
  // and change nothing on screen unless something new came.
  //
  // Every question that doesn't need another's answer goes at once, so the
  // group opens in two trips to the database and a post shows in one or two,
  // not one trip after another (MSG-23; Matt, 20 December 2026: "After
  // posting a group chat things really slowed down").
  //
  // The group shows as soon as it and its posts are in: who is in it, and
  // whether reactions and files work here, fill in as they come rather than
  // holding the group back until the slowest answer (MSG-24).
  const load = useCallback(
    async (full: boolean = true) => {
      // Empty for members under 18, who don't see who else is in a group.
      const membersAsked = full
        ? Promise.resolve(
            supabase.rpc("chat_group_members", { p_group_id: id }),
          ).then(({ data, error }) => {
            // One that failed keeps who was showing.
            if (!error)
              setMembers((shown) =>
                unlessSame(shown, (data as ChatGroupMember[] | null) ?? []),
              );
          })
        : null;
      // Whether reactions and files work here, asked beside the group
      // rather than after it.
      const statusesAsked = full
        ? Promise.all([askReactionStatus(), askFileStatus()])
        : null;
      const [one, postsResult] = await Promise.all([
        loadOneGroup(id),
        supabase.rpc("chat_group_posts", { p_group_id: id }),
      ]);
      // A call that failed says nothing about the group: keep what is showing
      // and let the next refresh try again. Only an answer without the group in
      // it means the member can no longer see it. (A refresh that failed once
      // used to blank an open group as "This group isn't available".)
      if (one.failed || postsResult.error) {
        setLoadFailed(true);
        return;
      }
      setLoadFailed(false);
      const found = one.group;
      const latest = (postsResult.data as ChatPost[] | null) ?? [];
      setGroup((shown) => unlessSame(shown, found));
      setLook((shown) => unlessSame(shown, one.look));
      // Someone else's post came: the member's own just sent is read already.
      let arrived = false;
      for (const p of latest) {
        if (!postIds.current.has(p.id) && p.sender_id !== myId) arrived = true;
        postIds.current.add(p.id);
      }
      setPosts((shown) => unlessSame(shown, mergePosts(shown, latest)));
      if (firstLoad.current) {
        firstLoad.current = false;
        setOlderLeft(latest.length >= POSTS_PAGE);
        // The newest posts are the unread ones; the oldest of them starts the New line.
        const unread = found?.unread_count ?? 0;
        const newest = mergePosts([], latest);
        if (unread > 0 && unread < newest.length)
          setNewFrom(newest[unread - 1].id);
      }
      // Marked read as it opens, and again only when something new came,
      // alongside the posts' reactions and files rather than after them.
      const markRead =
        !!found && (full || arrived || found.unread_count > 0);
      const ids = [...postIds.current];
      await Promise.all([
        Promise.resolve(statusesAsked).then(() =>
          Promise.all([loadReactions(ids, false), loadFiles(ids, false)]),
        ),
        membersAsked,
        markRead
          ? Promise.resolve(
              supabase.rpc("mark_chat_group_read", { p_group_id: id }),
            ).then(() => {
              // Beside the Inbox, the group's unread count there clears too.
              if (found && found.unread_count > 0) listChanged();
            })
          : null,
      ]);
    },
    [
      id,
      myId,
      askReactionStatus,
      askFileStatus,
      loadReactions,
      loadFiles,
      listChanged,
    ],
  );

  // What this visit learnt, for the next time the group opens (MSG-24).
  useEffect(() => {
    if (group === null) forgetGroup(id);
    if (!group) return;
    rememberGroup(myId, id, {
      group,
      look,
      posts,
      members,
      files,
      ...(muted === null ? {} : { muted }),
      ...(reactionStatus === null
        ? {}
        : { reactionStatus, clubReaction, reactions }),
      ...(fileStatus === null ? {} : { fileStatus }),
    });
  }, [
    myId,
    id,
    group,
    look,
    posts,
    members,
    files,
    muted,
    reactionStatus,
    clubReaction,
    reactions,
    fileStatus,
  ]);

  async function retry() {
    setRetrying(true);
    await load();
    setRetrying(false);
  }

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
      const timer = setInterval(() => load(false), REFRESH_MS);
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
    // Whether reactions and files work here was asked as the group opened.
    await Promise.all([
      loadReactions([...postIds.current], false),
      loadFiles([...postIds.current], false),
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
    const body = writeBox.current?.text() ?? "";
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
      // The words show at once, greyed, and the box empties for the next ones.
      const words = body;
      setSending(words.trim());
      writeBox.current?.set("");
      listRef.current?.scrollToOffset({ offset: 0, animated: true });
      const { error: postError } = await supabase.rpc("post_to_chat_group", {
        p_group_id: id,
        p_body: words,
      });
      if (postError) {
        setPosting(false);
        setSending(null);
        writeBox.current?.set(words);
        setError(postError.message);
        return;
      }
    }
    writeBox.current?.set("");
    // Only the posts changed: who is in the group, and whether reactions and
    // files work here, are as they were (MSG-23).
    await load(false);
    setSending(null);
    setPosting(false);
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

  // An admin's choice shows at once, and goes back if it didn't save.
  async function saveLook(next: GroupLook) {
    const before = look;
    setLook(next);
    setError(null);
    const lookError = await saveGroupLook(id, before, next);
    if (lookError) {
      setLook(before);
      setError(lookError.message);
      return;
    }
    if (lookChanged.current) clearTimeout(lookChanged.current);
    lookChanged.current = setTimeout(() => {
      lookChanged.current = null;
      listChangedNow.current();
    }, LOOK_SETTLE_MS);
  }

  if (group === undefined && loadFailed) {
    return (
      <Screen>
        <ThemedText type="small" themeColor="textSecondary">
          This group didn’t load. Check your connection.
        </ThemedText>
        <Button
          title={retrying ? "Trying again…" : "Try again"}
          onPress={retry}
          disabled={retrying}
        />
      </Screen>
    );
  }
  if (group === undefined) {
    // The pill takes the bar's place, so there is no bar to flash by while it loads.
    return beside ? null : (
      <ThemedView style={styles.container}>
        <Stack.Screen options={{ headerShown: false }} />
      </ThemedView>
    );
  }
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
    const firstNew = p.id === newFrom;
    // A run of posts from one person, close together on one day, names them
    // and gives the time once.
    const named =
      !p.mine &&
      (newDay ||
        firstNew ||
        before.sender_id !== p.sender_id ||
        !p.sender_id ||
        !sameRun(before.created_at, p.created_at));
    // No reactions on a post a coach hid, or one whose text the keep period removed.
    const reactable = canReact && !hidden && !p.body_removed;
    const counts = hidden || p.body_removed ? undefined : reactions.get(p.id);
    const picking = pickerFor === p.id && reactable;
    const postFiles = files.get(p.id);
    const sentAt = formatSentAt(new Date(p.created_at));
    const words =
      showPostText(postFiles) || p.body_removed ? (
        <ThemedText
          themeColor={hidden || p.body_removed ? "textSecondary" : undefined}
          style={[styles.words, p.body_removed ? styles.italic : undefined]}
          selectable
        >
          {p.body}
        </ThemedText>
      ) : null;
    const tiles =
      postFiles?.length && !p.body_removed ? (
        <ChatFileTiles
          files={postFiles}
          links={links}
          maxWidth={260}
          align={p.mine ? "end" : "start"}
          onOpenPhoto={setViewing}
          onError={setError}
        />
      ) : null;
    const hiddenNote = hidden ? (
      <View style={styles.hiddenNote}>
        <Icon name="eye-off" size={12} color={theme.textSecondary} />
        <ThemedText
          type="small"
          themeColor="textSecondary"
          style={[styles.meta, styles.grow]}
        >
          {hiddenLine(p.removed_by_name)}
        </ThemedText>
      </View>
    ) : null;
    const press = (swiped?: () => boolean) => ({
      accessibilityRole: "button" as const,
      onPress: () => {
        if (swiped?.()) return;
        if (pickerFor) {
          setPickerFor(null);
          return;
        }
        setAboutOpen(false);
        router.push({ pathname: "/messages/[id]", params: { id: p.id } });
      },
      onLongPress: reactable
        ? () => setPickerFor(picking ? null : p.id)
        : undefined,
      accessibilityHint: reactable ? "Press and hold to react" : undefined,
      accessibilityActions: reactable
        ? [{ name: "longpress", label: "React" }]
        : undefined,
      onAccessibilityAction: reactable
        ? () => setPickerFor(picking ? null : p.id)
        : undefined,
    });
    const picker = picking ? (
      <View
        accessibilityLabel="Reactions"
        style={[
          styles.picker,
          // It floats over the posts under this one, so nothing jumps. Under
          // the newest post there is nothing to float over, so it takes its
          // own line there.
          { maxWidth: Math.min(340, windowWidth - 2 * Spacing.three) },
          index > 0
            ? [styles.floating, p.mine ? styles.floatRight : styles.floatLeft]
            : p.mine
              ? undefined
              : styles.underInitials,
          {
            backgroundColor: theme.backgroundElement,
            borderColor: theme.backgroundSelected,
          },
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
    ) : null;
    const chips = counts?.length ? (
      <View
        testID={`reactions-${p.id}`}
        style={[styles.chips, p.mine ? styles.mineChips : undefined]}
      >
        {counts.map((r) => (
          <Pressable
            key={r.key}
            accessibilityRole={reactable ? "button" : "text"}
            accessibilityLabel={chipLabel(r)}
            disabled={!reactable}
            hitSlop={6}
            onPress={() => react(p.id, r.key)}
            style={[
              styles.chip,
              {
                // Your own reaction is picked out by its edge and fill, in the
                // text colour: never the club's (UI-4).
                // Filled, so a chip reads where it sits over the bubble's edge.
                backgroundColor: r.mine
                  ? theme.backgroundElement
                  : theme.background,
                borderColor: r.mine ? theme.text : theme.backgroundSelected,
              },
            ]}
          >
            <View style={styles.chipInner}>
              <ReactionGlyph
                reactionKey={r.key}
                emoji={r.emoji}
                style={styles.chipEmoji}
              />
              <ThemedText type="small" style={styles.chipCount}>
                {r.count}
              </ThemedText>
            </View>
          </Pressable>
        ))}
      </View>
    ) : null;

    // Your own post: one soft bubble on the right, with when it went and who
    // has read it underneath.
    const mine = (swiped?: () => boolean) => (
      <View style={[styles.mineRow, picking ? styles.raised : undefined]}>
        <Pressable
          {...press(swiped)}
          style={({ pressed }) => [
            styles.minePost,
            hidden ? styles.hidden : undefined,
            pressed ? styles.pressed : undefined,
          ]}
        >
          {/* A photo or file stands on its own, above the words. */}
          {tiles}
          {words || hiddenNote ? (
            <View
              style={[
                styles.bubble,
                { backgroundColor: theme.backgroundSelected },
              ]}
            >
              {words}
              {hiddenNote}
            </View>
          ) : null}
        </Pressable>
        {/* No time or read count here: opening the post shows both (Matt,
            10 December 2026). The day separators say when. */}
        {chips}
        {picker}
      </View>
    );
    // Someone else's: plain words beside their emoji picture or initials,
    // with their name and the time on one line. Never a photo, and the
    // circle opens nothing (CS-17, UI-13).
    const theirs = (swiped?: () => boolean) => (
      <View
        style={[
          styles.theirRow,
          named ? styles.namedRow : undefined,
          picking ? styles.raised : undefined,
        ]}
      >
        <View style={styles.gutter}>
          {named ? (
            <View style={hidden ? styles.hidden : undefined}>
              <Monogram
                name={p.sender_name}
                emoji={p.sender_id ? pictures.get(p.sender_id) : undefined}
                size={28}
                onPage
              />
            </View>
          ) : null}
        </View>
        <View style={styles.theirBody}>
          <Pressable
            {...press(swiped)}
            style={({ pressed }) => [
              styles.theirPost,
              hidden ? styles.hidden : undefined,
              pressed ? { backgroundColor: theme.backgroundElement } : null,
            ]}
          >
            {named ? (
              <View style={styles.nameLine}>
                <ThemedText
                  type="smallBold"
                  themeColor={hidden ? "textSecondary" : undefined}
                  numberOfLines={1}
                  style={styles.name}
                >
                  {p.sender_name}
                </ThemedText>
                <ThemedText
                  type="small"
                  themeColor="textSecondary"
                  style={styles.meta}
                >
                  {sentAt}
                </ThemedText>
              </View>
            ) : null}
            {words}
            {tiles}
            {hiddenNote}
          </Pressable>
          {chips}
          {picker}
        </View>
      </View>
    );
    const row = p.mine ? mine : theirs;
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
    if (!newDay && !firstNew) return post;
    return (
      <View>
        {newDay ? (
          <ThemedText
            type="small"
            themeColor="textSecondary"
            accessibilityRole="header"
            style={styles.day}
          >
            {formatPastDay(new Date(p.created_at))}
          </ThemedText>
        ) : null}
        {firstNew ? (
          // Where the posts this member hadn't read start, as the group opened.
          <View style={styles.newLine} accessibilityRole="header">
            <View
              style={[
                styles.newRule,
                { backgroundColor: theme.backgroundSelected },
              ]}
            />
            <ThemedText type="smallBold" style={styles.meta}>
              New
            </ThemedText>
            <View
              style={[
                styles.newRule,
                { backgroundColor: theme.backgroundSelected },
              ]}
            />
          </View>
        ) : null}
        {post}
      </View>
    );
  }

  // Said under the box to write in, or at the foot for someone who reads only.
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
      {beside ? null : <Stack.Screen options={{ headerShown: false }} />}
      <SafeAreaView
        edges={[
          ...(beside ? [] : (["top"] as const)),
          ...(keyboardHeight > 0 ? [] : (["bottom"] as const)),
          "left",
          "right",
        ]}
        // The box to write in rides on the keyboard, on both platforms, as in
        // Screen (src/components/screen.tsx).
        style={[
          styles.safeArea,
          keyboardHeight > 0 ? { paddingBottom: keyboardHeight } : null,
        ]}
      >
        <View style={styles.grow}>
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
            onScroll={(event) =>
              setAway(event.nativeEvent.contentOffset.y > AWAY_FROM_NEWEST)
            }
            scrollEventThrottle={100}
            // In an upside-down list the header sits at the foot, under the newest post.
            ListHeaderComponent={
              sending !== null ? (
                <View style={styles.mineRow}>
                  <View
                    style={[
                      styles.bubble,
                      styles.sending,
                      styles.sendingWidth,
                      { backgroundColor: theme.backgroundSelected },
                    ]}
                  >
                    <ThemedText style={styles.words}>{sending}</ThemedText>
                  </View>
                  <ThemedText
                    type="small"
                    themeColor="textSecondary"
                    style={styles.meta}
                  >
                    Sending…
                  </ThemedText>
                </View>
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
          {away ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Go to the newest post"
              onPress={() =>
                listRef.current?.scrollToOffset({ offset: 0, animated: true })
              }
              style={({ pressed }) => [
                styles.toNewest,
                {
                  backgroundColor: theme.backgroundElement,
                  borderColor: theme.backgroundSelected,
                  opacity: pressed ? 0.6 : 1,
                },
              ]}
            >
              <Icon name="arrow-down" size={20} color={theme.text} />
            </Pressable>
          ) : null}
          <GroupPill
            name={group.name}
            summary={
              members.length
                ? peopleCount(members.length)
                : "Mute it, archive it, or report a post"
            }
            look={look}
            open={aboutOpen}
            onToggle={() => setAboutOpen((open) => !open)}
            onBack={beside ? undefined : leave}
            onClose={close}
          >
            {members.map((m) => (
              <View key={m.profile_id} style={styles.member}>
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
            {members.length ? <PillDivider /> : null}
            {muted === null ? null : (
              <PillAction
                icon={muted ? "bell" : "bell-off"}
                title={muted ? "Unmute notifications" : "Mute notifications"}
                text={
                  muted
                    ? "Muted: no notifications for this group. New posts still show in your Inbox."
                    : "Muting stops this group’s notifications for you alone. It stays in your Inbox."
                }
                busy={muting}
                onPress={toggleMuted}
              />
            )}
            <PillAction
              icon={group.hidden ? "inbox" : "archive"}
              title={group.hidden ? "Move to inbox" : "Archive this group"}
              text={
                group.hidden
                  ? "Archived: new posts still reach you, already marked read."
                  : "Archiving moves it to Archived. New posts still reach you, already marked read."
              }
              busy={hiding}
              onPress={toggleHidden}
            />
            <PillAction
              icon="slash"
              title="Blocked people"
              text="To block someone, open one of their posts. You stop seeing their posts in your groups."
              link
              onPress={() => {
                setAboutOpen(false);
                router.push("/messages/blocked");
              }}
            />
            {isAdmin ? (
              <PillAction
                icon="edit-2"
                title="Icon and colour"
                text="Admins choose how this group’s circle looks for everyone in it."
                onPress={() => setChoosingLook((open) => !open)}
              />
            ) : null}
            {isAdmin && choosingLook ? (
              <LookChooser look={look} onChange={saveLook} />
            ) : null}
            <PillDivider />
            <RaiseConcernLink
              label="Worried about a post? Open it and report it, or raise a concern"
              onOpen={() => setAboutOpen(false)}
            />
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
          </GroupPill>
        </View>

        <View style={styles.foot}>
          <ErrorText>{error}</ErrorText>
          {canPost ? (
            // One box to write in: what is waiting to go, the words, then the
            // plus for photos and files and the arrow that sends.
            <View
              style={[
                styles.box,
                {
                  backgroundColor: theme.backgroundElement,
                  borderColor: theme.backgroundSelected,
                },
              ]}
            >
              <PendingFiles
                files={pending}
                busy={posting}
                onRemove={(key) =>
                  setPending((current) => current.filter((f) => f.key !== key))
                }
              />
              {attaching ? (
                <View
                  style={styles.attachMenu}
                  accessibilityLabel="Add to post"
                >
                  <AttachChoice
                    icon="image"
                    title="Photos"
                    onPress={pickPhotos}
                  />
                  {Platform.OS === "web" ? null : (
                    <AttachChoice
                      icon="camera"
                      title="Camera"
                      onPress={takePhoto}
                    />
                  )}
                  <AttachChoice
                    icon="file-text"
                    title="File"
                    onPress={pickFiles}
                  />
                </View>
              ) : null}
              {preparing || progress ? (
                <ThemedText type="small" themeColor="textSecondary">
                  {progress ?? "Making photos smaller…"}
                </ThemedText>
              ) : null}
              <WriteBox
                ref={writeBox}
                pendingCount={pending.length}
                posting={posting}
                preparing={preparing}
                onPost={post}
                leading={
                  canAttach ? (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Add a photo or file"
                      accessibilityState={{ expanded: attaching }}
                      disabled={
                        posting || preparing || filesLeft(pending.length) === 0
                      }
                      onPress={() => setAttaching((open) => !open)}
                      style={({ pressed }) => [
                        styles.roundButton,
                        {
                          borderWidth: 1,
                          borderColor: theme.backgroundSelected,
                          opacity:
                            pressed || filesLeft(pending.length) === 0
                              ? 0.5
                              : 1,
                        },
                      ]}
                    >
                      <Icon
                        name={attaching ? "x" : "plus"}
                        size={20}
                        color={theme.text}
                      />
                    </Pressable>
                  ) : null
                }
              />
            </View>
          ) : null}
          {footNote ? (
            <ThemedText
              type="small"
              themeColor="textSecondary"
              style={styles.footNote}
            >
              {footNote}
            </ThemedText>
          ) : null}
        </View>
      </SafeAreaView>
      <PhotoViewer
        file={viewing}
        link={viewing ? links.get(viewing.path) : undefined}
        onClose={() => setViewing(null)}
      />
    </ThemedView>
  );
}

/** What the box to write in lets the screen do: read its words, or set them. */
type WriteBoxHandle = { text: () => string; set: (words: string) => void };

/**
 * The words being written and the arrow that sends them, in one row after
 * the plus (Matt, 10 December 2026: one row that grows only as the words
 * do). It keeps its own words, so typing redraws only this row and not every
 * post above it.
 */
function WriteBox({
  ref,
  leading,
  pendingCount,
  posting,
  preparing,
  onPost,
}: {
  ref: Ref<WriteBoxHandle>;
  leading: React.ReactNode;
  pendingCount: number;
  posting: boolean;
  preparing: boolean;
  onPost: () => void;
}) {
  const theme = useTheme();
  const [body, setBody] = useState("");
  const words = useRef("");
  useImperativeHandle(
    ref,
    () => ({
      text: () => words.current,
      set: (next: string) => {
        words.current = next;
        setBody(next);
      },
    }),
    [],
  );
  const somethingToSend = body.trim().length > 0 || pendingCount > 0;
  return (
    <>
      {body.length > MAX_LENGTH - 200 ? (
        <ThemedText type="small" themeColor="textSecondary">
          {MAX_LENGTH - body.length} characters left
        </ThemedText>
      ) : null}
      <View style={styles.boxRow} testID="write-row">
        {leading}
        <TextInput
          accessibilityLabel="Post to the group"
          value={body}
          onChangeText={(next) => {
            words.current = next;
            setBody(next);
          }}
          placeholder={
            pendingCount ? "Add a message (optional)" : "Write a message"
          }
          placeholderTextColor={theme.textSecondary}
          multiline
          rows={1}
          maxLength={MAX_LENGTH}
          style={[styles.input, { color: theme.text }]}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Post"
          disabled={posting || preparing}
          onPress={onPost}
          style={({ pressed }) => [
            styles.roundButton,
            {
              // The arrow lights up once there is something to send.
              backgroundColor: somethingToSend
                ? theme.accent
                : theme.backgroundSelected,
              opacity: posting || pressed ? 0.7 : 1,
            },
          ]}
        >
          {posting ? (
            <ActivityIndicator color={theme.onAccent} />
          ) : (
            <Icon
              name="arrow-up"
              size={20}
              color={somethingToSend ? theme.onAccent : theme.textSecondary}
            />
          )}
        </Pressable>
      </View>
    </>
  );
}

/** One of the plus button's choices: a small pill inside the box to write in. */
function AttachChoice({
  icon,
  title,
  onPress,
}: {
  icon: IconName;
  title: string;
  onPress: () => void;
}) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.attachChoice,
        {
          borderColor: theme.backgroundSelected,
          backgroundColor: pressed
            ? theme.backgroundSelected
            : theme.background,
        },
      ]}
    >
      <Icon name={icon} size={16} color={theme.text} />
      <ThemedText type="smallBold">{title}</ThemedText>
    </Pressable>
  );
}

/** How far from the newest post, in points, before the way back to it shows. */
const AWAY_FROM_NEWEST = 400;
/** Posts from one person this close together share one name and time. */
const RUN_MINUTES = 10;

function sameRun(before: string, after: string) {
  return (
    new Date(after).getTime() - new Date(before).getTime() < RUN_MINUTES * 60000
  );
}

/** How wide a line of a post gets, so it stays easy to read on a tablet. */
const POST_WIDTH = 560;
/**
 * The conversation and the box to write in keep to one column down the middle
 * of a wide screen, as in a chat app on a tablet (UI-7).
 */
const READING_WIDTH = 640;
/** How far the reaction chips ride up over the member's own bubble. */
const CHIP_OVERLAP = 12;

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
  list: {
    flexGrow: 1,
    width: "100%",
    maxWidth: READING_WIDTH,
    alignSelf: "center",
    paddingHorizontal: Spacing.three,
    // Upside down: this is the foot, above the box to write in...
    paddingTop: Spacing.two,
    // ...and this the top, where the oldest post clears the pill.
    paddingBottom: GROUP_PILL_ROOM + Spacing.two,
  },
  mineRow: {
    alignItems: "flex-end",
    gap: 3,
    marginTop: Spacing.three,
  },
  minePost: {
    maxWidth: "84%",
    alignItems: "flex-end",
    gap: Spacing.one,
  },
  pressed: {
    opacity: 0.7,
  },
  raised: {
    zIndex: 5,
  },
  floating: {
    position: "absolute",
    top: "100%",
    marginTop: Spacing.one,
    zIndex: 5,
  },
  // From under the initials, so all eight fit on one line on a phone.
  floatLeft: {
    left: -(28 + Spacing.two),
  },
  floatRight: {
    right: 0,
  },
  underInitials: {
    marginLeft: -(28 + Spacing.two),
  },
  bubble: {
    maxWidth: "100%",
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 9,
    gap: 2,
  },
  sending: {
    opacity: 0.6,
  },
  sendingWidth: {
    maxWidth: "84%",
  },
  theirRow: {
    flexDirection: "row",
    gap: Spacing.two,
    marginTop: 2,
  },
  namedRow: {
    marginTop: Spacing.three,
  },
  gutter: {
    width: 28,
    paddingTop: 5,
  },
  theirBody: {
    flex: 1,
    minWidth: 0,
    maxWidth: POST_WIDTH,
    alignItems: "flex-start",
    gap: Spacing.one,
  },
  theirPost: {
    alignSelf: "stretch",
    borderRadius: 10,
    paddingHorizontal: Spacing.one,
    paddingVertical: 2,
    gap: 1,
  },
  nameLine: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: Spacing.two,
  },
  name: {
    flexShrink: 1,
  },
  words: {
    fontSize: 15,
    lineHeight: 22,
  },
  italic: {
    fontStyle: "italic",
  },
  hiddenNote: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: Spacing.one,
    paddingTop: 2,
  },
  picker: {
    flexDirection: "row",
    flexWrap: "wrap",
    borderRadius: 24,
    borderWidth: 1,
    padding: Spacing.half,
    gap: Spacing.half,
    boxShadow: "0 6px 18px rgba(0, 0, 0, 0.3)",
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
    gap: 6,
    paddingLeft: Spacing.one,
  },
  // On the member's own post the chips sit over the bubble's bottom edge,
  // in from its corner, so a reaction adds almost no height (Matt, 10
  // December 2026).
  mineChips: {
    justifyContent: "flex-end",
    paddingLeft: 0,
    paddingRight: 10,
    marginTop: -CHIP_OVERLAP,
    zIndex: 1,
  },
  chipInner: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.one,
  },
  chipEmoji: {
    fontSize: 14,
    lineHeight: 20,
  },
  chipCount: {
    fontSize: 12,
    lineHeight: 18,
  },
  chip: {
    minHeight: 26,
    borderRadius: 13,
    borderWidth: 1,
    paddingHorizontal: Spacing.two,
    justifyContent: "center",
  },
  hidden: {
    opacity: 0.55,
  },
  meta: {
    fontSize: 12,
    lineHeight: 16,
  },
  older: {
    textAlign: "center",
    paddingVertical: Spacing.two,
  },
  day: {
    textAlign: "center",
    fontSize: 12,
    lineHeight: 16,
    paddingTop: Spacing.three,
  },
  newLine: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.two,
    paddingTop: Spacing.three,
  },
  newRule: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
  },
  toNewest: {
    position: "absolute",
    right: Spacing.three,
    bottom: Spacing.two,
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    boxShadow: "0 4px 14px rgba(0, 0, 0, 0.25)",
  },
  member: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.two,
  },
  foot: {
    width: "100%",
    maxWidth: READING_WIDTH,
    alignSelf: "center",
    paddingHorizontal: 12,
    paddingTop: Spacing.one,
    paddingBottom: Spacing.two,
    gap: 6,
  },
  // The box to write in: one rounded box that floats over the foot of the posts.
  box: {
    borderWidth: 1,
    borderRadius: 26,
    paddingHorizontal: 6,
    paddingVertical: 5,
    gap: Spacing.two,
    boxShadow: "0 2px 12px rgba(0, 0, 0, 0.2)",
  },
  input: {
    flex: 1,
    minWidth: 0,
    minHeight: 24,
    maxHeight: 132,
    padding: 0,
    // Level with the round buttons while it is one line.
    marginVertical: 9,
    marginHorizontal: Spacing.two,
    fontFamily: BrandFonts.regular,
    fontSize: 16,
    lineHeight: 22,
    // In a browser the box's own edge shows where the words go.
    ...Platform.select({ web: { outlineStyle: "none" } as object }),
  },
  boxRow: {
    flexDirection: "row",
    // The buttons stay at the foot as the words grow.
    alignItems: "flex-end",
    gap: Spacing.one,
  },
  roundButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  footNote: {
    textAlign: "center",
    fontSize: 11,
    lineHeight: 15,
    paddingHorizontal: Spacing.two,
  },
  grow: {
    flex: 1,
  },
  attachMenu: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.two,
    paddingHorizontal: 6,
    paddingTop: 6,
  },
  attachChoice: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    minHeight: 40,
    borderRadius: 20,
    borderWidth: 1,
    paddingHorizontal: 14,
  },
});
