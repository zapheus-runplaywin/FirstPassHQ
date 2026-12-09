# Messages and chat groups

**Rule prefix:** MSG

## Intent

Messages are how a club tells its people things: one-way messages from coaches, managers, captains, the committee and admins to the groups they lead, with read receipts so the sender knows who has seen them. Matt wants Messages good enough to be a standalone app (26 November 2026), laid out like a mail app.

For members under 18 there are no replies and no direct messages (CS-17). The few ways a child can answer or post (questions with set answers, chat groups, whole squad and team groups, blocking, reactions) were each assessed and agreed by Matt in `docs/security/privacy-and-social-media-assessment-2026-10-13.md`, section 2, and are held to the limits below. Every message and post a child receives or writes is copied to their parents (CS-16).

Nothing is ever deleted from Messages: members archive. Admins don't read members' messages (ACC-4); a concern reaches them only through SG-9.

## Rules

### MSG-1 Who can message whom
Coaches and managers message the squads and teams they lead; captains message their team (#64), and club captains, under 18s included, the whole club; the committee and admins message the whole club (#44); physios get role messages, and club messages only when the club turns that on (ACC-9). Messages go one way: athletes and parents have no New message button and can't reply. Someone a message didn't go to can't read it.
- Decided: Matt, 7 to 8 October 2026 (#24, #44, #48, #64); under-18 club captains keep messaging the whole club, 5 December 2026 (rules review, mismatch 2: "Keep whole club", an exception in CS-17)
- Code: `db:send_group_message`, `db:can_message_group`, `src/lib/messages.ts`
- Tests: `supabase/tests/messages-and-injuries.sql::coach messages their team`, `supabase/tests/messages-and-injuries.sql::admin messages the whole club`, `supabase/tests/messages-and-injuries.sql::cannot read it`, `supabase/tests/guardian-views.sql::Jordan messages the team as captain`, `e2e/specs/coach-message.spec.ts::an athlete has no New message button, and /messages/new sends them Home`, `e2e/specs/parent.spec.ts::a guardian who opens /messages/new is sent Home`, `src/__tests__/message-new-screen.test.tsx`
- Guide: [Sending messages](../user-guide.md#sending-messages)
- Manual: `messages`, `sending-messages`

### MSG-2 Read receipts
The sender sees how many a message went to and who has read it. Opening a message marks it read and keeps the first read time; "Mark as unread" puts it back in the unread count without losing that first read time (what the sender sees). Members can't change their copies directly.
- Decided: Matt, 7 October 2026 (#24); unread and Mark all read 20 November 2026 (#261)
- Code: `db:mark_message_read`, `db:mark_message_unread`, `db:mark_all_messages_read`, `db:message_receipts`
- Tests: `supabase/tests/messages-and-injuries.sql::coach sees their message went to 3 and 2 read it`, `supabase/tests/message-read-controls.sql::Mark as unread keeps the first read time`, `supabase/tests/message-read-controls.sql::no policy lets members change their copies directly`, `e2e/specs/coach-message.spec.ts::a coach messages their squad, and sees who has read it`
- Guide: [Messages](../user-guide.md#messages)
- Manual: `messages`

### MSG-3 Archive, never delete
Members archive messages they received, and senders archive messages they sent (#362); nothing is deleted. An archived message keeps its read count, answers and receipts, and comes back to the Inbox if marked unread. Messages are kept for the keep periods in REC-1.
- Decided: Matt, 21 November 2026 (#268: archive only, no delete); senders 1 December 2026 (#362)
- Code: `db:archive_message`, `db:archive_sent_message`, `db:move_message_to_inbox`, `db:my_archived_sent_messages`
- Tests: `supabase/tests/message-archive-and-access.sql::nothing was archived directly`, `supabase/tests/message-archive-and-access.sql::Mark as unread brings an archived message back to the inbox`, `supabase/tests/sender-message-archive.sql::Archived keeps its read count`, `supabase/tests/sender-message-archive.sql::no message changed or went`
- Guide: [Messages](../user-guide.md#messages)
- Manual: `messages`

### MSG-4 A question with set answers
A message may ask one question with two to four answers the sender sets (each up to 30 characters). Each member picks one, once, with no free text, and nobody can answer an answer. A parent or guardian can answer for their child under 18; the first answer stands, whoever gives it, and can't be changed, and the parent sees who gave it and when. Only the sender, the group's coaches and managers (captains count as coaches here) and the member's own parents see who answered what; admins don't (#268). The sender can share the totals with everyone it went to. The sender, or the group's coaches and managers, close it.
- Decided: Matt, 20 November 2026, assessment section 2 "Questions on messages" (#258: "auditable for guardians"); admins no longer see names 21 November 2026 (#268)
- Code: `db:send_group_question`, `db:answer_message_question`, `db:sees_message_answers`, `db:close_message_question`, `src/lib/message-questions.ts`
- Tests: `supabase/tests/message-questions.sql::one answer is not enough`, `supabase/tests/message-questions.sql::five answers is too many`, `supabase/tests/message-questions.sql::an answer must be one of the choices`, `supabase/tests/message-questions.sql::Kai cannot answer twice`, `supabase/tests/message-questions.sql::Kai cannot answer for Jordan`, `supabase/tests/message-questions.sql::no policy lets members write answers to the table`, `src/lib/__tests__/message-questions.test.ts`
- Guide: [Asking a question](../user-guide.md#asking-a-question)
- Manual: `message-questions`

### MSG-5 One Inbox, laid out like mail
Messages is one Inbox holding messages, chat groups and Sent, with search, filters, day headings and drafts. Swipe for More and Archive; pin and mute chat groups (a muted group still delivers its posts, unread, without a notification). On a tablet the open message sits beside the list.
- Decided: Matt, 26 November 2026 (#310); one Inbox 1 December 2026 (#360)
- Code: `src/lib/inbox.ts`, `src/lib/inbox-rows.ts`, `src/lib/message-list.ts`, `db:set_chat_group_muted`, `db:set_chat_group_pinned`
- Tests: `supabase/tests/chat-group-inbox.sql::the post still reaches Emery, unread`, `supabase/tests/chat-group-inbox.sql::Emery muted the group: not told`, `src/lib/__tests__/inbox.test.ts`, `src/lib/__tests__/inbox-rows.test.ts`, `src/lib/__tests__/message-list.test.ts`, `src/__tests__/messages-screens.test.tsx`
- Guide: [Messages](../user-guide.md#messages)
- Manual: `messages`

### MSG-6 A captain under 18 is told their parents get a copy
A captain under 18 who messages their team, or posts in a group, is told that their parents or guardians get a copy.
- Decided: Matt, 17 October 2026 (#141); chat groups #294
- Code: `src/app/messages/new.tsx`
- Tests: `src/__tests__/message-new-screen.test.tsx::a captain under 18 is told their parents or guardians get a copy`, `src/__tests__/chat-groups-screens.test.tsx::lets an under-18 captain post in their team’s group, telling them their parents see everything posted`
- Guide: [Captains](../user-guide.md#captains)
- Manual: `captains`

### MSG-7 Chat groups are off until an admin turns them on
Chat groups are off by default, and off whenever Messages is off. When on, each current squad and team gets its automatic staff groups (coaches and managers, coaches and physios, a team's coaches and captains, all managers), made once, and a whole squad or team group where an admin turns one on (MSG-14); admins also make groups of their own and of club roles and posts. Members with a lapsed check, and stood-down coaches, are in no groups.
- Decided: Matt, 24 November 2026 (#294, #298, #299); whole squad and team groups 5 December 2026 (MSG-14)
- Code: `db:chat_groups_on`, `db:ensure_automatic_chat_groups`, `db:admin_save_chat_group`, `src/lib/chat-groups.ts`
- Tests: `supabase/tests/chat-groups.sql::switched off, Casey has no groups`, `supabase/tests/chat-groups.sql::with Messages off, chat groups are off too`, `supabase/tests/chat-groups.sql::automatic groups are made once`, `supabase/tests/chat-groups.sql::staff: coaches and the manager, not Drew (lapsed check)`, `supabase/tests/chat-groups.sql::the stood-down coach has no groups`, `src/lib/__tests__/chat-groups.test.ts`, `src/__tests__/chat-groups-screens.test.tsx`
- Guide: [Chat groups](../user-guide.md#chat-groups)
- Manual: `chat-groups`, `chat-groups-admin`

### MSG-8 Under 18s post only in their own coach-led team group
A member under 18 posts only in an automatic group of their own squad or team, a whole squad or team group included, while one of its coaches is in it (a stood-down coach doesn't count). In groups admins set up, under 18s read only, an admin making such a group is warned, and while a member under 18 is in it nobody posts unless a coach (with a current check) or an admin is in it too. Every post in a group with a child reaches the child's parents: as a copy in their inbox naming the child, or, where they are in a whole squad or team group (MSG-14), in the group itself, once.
- Decided: Matt, 5 December 2026, assessment section 2 "Whole squad and team groups" (whole squad and team groups count as the child's own automatic groups; parents in one read it there); admin groups with a member under 18 need a coach or admin in them before anyone posts, 5 December 2026 (rules review, mismatch 1: "Need a coach or admin in it"); the note under a child's box says their parents "see everything posted here", true whether parents read in the group or get copies, 5 December 2026 (rules review, mismatch 7: "Change to 'see everything'")
- Superseded: every post copied to the child's parents in their inbox, naming the child (Matt, 24 November 2026, assessment section 2 "Chat groups", #294), replaced 5 December 2026 for parents who are in a whole squad or team group
- Code: `db:chat_can_post`, `db:chat_group_coach_led`, `db:chat_group_has_minor`, `db:chat_admin_group_unled`, `db:post_to_chat_group`
- Tests: `supabase/tests/chat-groups.sql::Jordan can post in their own team`, `supabase/tests/chat-groups.sql::Jordan gets it, and both parents get a copy`, `supabase/tests/chat-groups.sql::with the coach stood down, Jordan can`, `supabase/tests/chat-groups.sql::Jordan reads only in an admin`, `supabase/tests/chat-groups.sql::with no coach or admin in it, Kai can''t post`, `supabase/tests/chat-groups.sql::with Casey the coach added, Kai posts`, `supabase/tests/whole-squad-team-chat-groups.sql::Jordan, under 18, can post while a coach is in it`, `supabase/tests/whole-squad-team-chat-groups.sql::no parent gets a second copy in their inbox`, `supabase/tests/whole-squad-team-chat-groups.sql::Logan gets a copy in their inbox naming Jordan`, `src/__tests__/chat-groups-screens.test.tsx::gives an under-18 no box where they read only`
- Guide: [Chat groups](../user-guide.md#chat-groups)
- Manual: `chat-groups`, `safe-messaging`

### MSG-9 A child with no verified parent has their groups hidden
While a child has no verified parent or guardian, their groups are hidden from them (posts still reach them, hidden for now). A newly linked parent gets a copy of every group post the child was sent or wrote, naming the child, and the groups come back.
- Decided: Matt, 24 November 2026 (#294)
- Code: `db:chat_minor_unguarded`, `db:chat_copies_for_new_guardian`
- Tests: `supabase/tests/chat-groups.sql::but the groups are hidden from Jordan`, `supabase/tests/chat-groups.sql::Pat gets a copy of every group post Jordan was sent or wrote, naming Jordan`, `supabase/tests/chat-groups.sql::with Pat linked, Jordan sees the group again`
- Guide: [Chat groups](../user-guide.md#chat-groups)
- Manual: `chat-groups`

### MSG-10 Coaches hide posts
A group's coaches can hide any post: it's gone for the rest of the group, but its author, the coaches and the author's parents still see it, marked hidden, and the text is kept.
- Decided: Matt, 24 November 2026 (#295)
- Code: `db:remove_chat_post`, `db:chat_can_remove`, `db:chat_post_hidden_from_me`
- Tests: `supabase/tests/chat-groups.sql::a hidden post is gone for the rest of the group`, `supabase/tests/chat-groups.sql::the coach who hid it still sees it, text and who hid it`, `supabase/tests/chat-groups.sql::Jordan, its author, still sees it, marked hidden`
- Guide: [Chat groups](../user-guide.md#chat-groups)
- Manual: `chat-groups`

### MSG-11 Blocking in chat groups
Any member in a group can block another member of it; it is one way (the blocked person isn't told and still sees the blocker). A member under 18 can block anyone; an adult can't block a member under 18. A block never hides a parent's copy. Every block goes to admins and the safeguarding officers to follow up (SG-13).
- Decided: Matt, 25 November 2026 (#301); confirmed for whole squad and team groups, where an adult athlete still can't block a teammate under 18, 5 December 2026 (rules review, mismatch 3: "Keep: adults can't block kids")
- Code: `db:block_chat_member`, `db:unblock_chat_member`, `db:chat_post_blocked_for_me`, `src/lib/chat-blocks.ts`
- Tests: `supabase/tests/chat-blocks.sql::Emery no longer sees Casey`, `supabase/tests/chat-blocks.sql::it is one way: Casey still sees Emery`, `supabase/tests/chat-blocks.sql::Jordan, under 18, blocks Casey, an adult`, `supabase/tests/chat-blocks.sql::Logan still gets their copy of Casey`, `supabase/tests/chat-blocks.sql::Casey, an adult, can`, `src/lib/__tests__/chat-blocks.test.ts`, `src/__tests__/chat-blocks-screens.test.tsx::is offered to a member under 18 too`
- Guide: [Chat groups](../user-guide.md#chat-groups)
- Manual: `chat-blocking`

### MSG-12 Reactions in chat groups
Reactions are seven set emoji, plus the club's own chosen by an admin from a set list: one per member per post, no text, no notifications. They are off until an admin turns on Reactions. "Leave out groups with under 18s" is on by default, and then no group with a member under 18 in it has reactions from anyone (parents and guardians don't count as under 18). Where an admin lets them in, a member under 18 reacts only where they may post, sees counts but never who reacted, and their parents see the child's reactions on their copy. A hidden post has no reactions. Neither switch is pilot-only.
- Decided: Matt, 1 December 2026, assessment section 2 "Reactions in chat groups" (#348); switches saved as they change (#356)
- Code: `db:set_chat_reaction`, `db:chat_reactions_allowed`, `db:chat_reactions_on`, `db:chat_post_reactions`, `src/lib/chat-reactions.ts`
- Tests: `supabase/tests/chat-reactions.sql::with the switch never set, reactions are off`, `supabase/tests/chat-reactions.sql::one reaction each: the thumbs up became a clap`, `supabase/tests/chat-reactions.sql::Casey: off in the captains group, Jordan is under 18`, `supabase/tests/chat-reactions.sql::a group with a parent but no child: reactions on`, `supabase/tests/chat-reactions.sql::Jordan sees only their own reaction by name, never who else`, `src/lib/__tests__/chat-reactions.test.ts`, `src/__tests__/chat-reactions-screens.test.tsx::lets a member under 18 who reads only see the counts but not react`, `src/__tests__/admin-club-settings.test.tsx::saves reactions on, still left out of groups with under 18s`
- Guide: [Chat groups](../user-guide.md#chat-groups)
- Manual: `chat-reactions`

### MSG-13 A stood-down member loses role messages, not family ones
A stood-down coach no longer reads messages sent to them as a coach, but still reads club messages and messages that reach them as a parent or athlete.
- Decided: Matt, 18 October 2026 (#149, #150)
- Code: `db:is_message_recipient`, `db:reached_me_outside_paused_roles`
- Tests: `supabase/tests/stand-down-messages.sql::stood-down Casey no longer reads the coaches message`, `supabase/tests/stand-down-messages.sql::stood-down Casey still reads the club message`, `supabase/tests/stand-down-messages.sql::Jordan still reads the Sample Squad message`
- Guide: [Messages](../user-guide.md#messages)
- Manual: `messages`

### MSG-14 Whole squad and team groups
An admin turns on a chat group for everyone in one squad or team, one at a time, in Club setup › Chat groups › Squad and team groups; they all start off. It holds the squad's or team's athletes, its coaches, managers and physios with a current check, and, unless the admin leaves them out, the verified parents and guardians of its athletes under 18. Turning on a group with members under 18 warns first (how many, whether a coach is in it, whether parents are in it) and needs a second tap; turning off a group whose members have unread posts warns first with how many. Parents and guardians read only, except a verified parent of an athlete with no account of their own, who is always in it and posts in it (in this group only) and reacts for that child, named "Pat for Sam", only while a coach is in it. A parent acts only while the child is under 18 and has no account of their own; from the child's 18th birthday, or once the child has an account, the parent stays in the group but reads only. Under 18s follow MSG-8 to MSG-12. Turning a group off hides it from everyone and stops posts; every post is kept and comes back when it is turned on again. Admins don't read it unless they're in it.
- Decided: Matt, 5 December 2026 ("Let's add a feature in Chat Groups to turn on a chat group per team and per squad. Put it in a submenu under Chat Groups. Each squad and team can be turned on and off by admin, with a warning if there are unread messages. Ensure groups with under 18s get a warning when turned on also, and include their guardian in the chat if enabled."; parents: "Read only unless their child doesn't have an account, then they are acting on behalf of"), assessment section 2 "Whole squad and team groups"; acting stops at 18, 5 December 2026 (rules review, mismatch 4: "Stop at 18"), and stops once the child has an account ("Also a parent stops acting if the child creates an account"); parents are in a whole group by default and read the other children's posts there, 5 December 2026 (rules review, mismatch 5: "Yes, parents in by default"); a parent acts for a no-account child only in whole squad and team groups, not the coaches and captains group, 5 December 2026 (rules review, mismatch 6: "Only in whole groups")
- Code: `db:admin_team_chat_groups`, `db:admin_set_team_chat_group`, `db:chat_group_reader_only`, `db:chat_group_acts_for`, `db:chat_group_in_own_role`, `src/app/admin/chat-groups/teams.tsx`, `src/lib/chat-groups.ts`
- Tests: `supabase/tests/whole-squad-team-chat-groups.sql::Casey the coach can''t turn a group on`, `supabase/tests/whole-squad-team-chat-groups.sql::squad: coaches, manager, physio, athletes and Jordan''s parent Logan; not Drew (lapsed)`, `supabase/tests/whole-squad-team-chat-groups.sql::Logan reads only in the squad group`, `supabase/tests/whole-squad-team-chat-groups.sql::named as acting for Sam`, `supabase/tests/whole-squad-team-chat-groups.sql::and Logan can''t post for Sam`, `supabase/tests/whole-squad-team-chat-groups.sql::and can''t post for Sam once Sam is 18`, `supabase/tests/whole-squad-team-chat-groups.sql::once Sam has an account, Logan reads only`, `supabase/tests/whole-squad-team-chat-groups.sql::Kai no longer has it`, `supabase/tests/whole-squad-team-chat-groups.sql::turned on again, Kai reads the earlier posts`, `src/__tests__/team-chat-groups-screen.test.tsx::warns before turning on a group with under 18s, and turns it on only when confirmed`, `src/__tests__/team-chat-groups-screen.test.tsx::warns before turning off a group whose members have unread posts`, `src/lib/__tests__/chat-groups.test.ts`
- Guide: [Chat groups for admins](../user-guide.md#chat-groups-for-admins)
- Manual: `chat-groups`, `chat-groups-admin`

### MSG-15 Who is in a group an admin sets up
An admin's group takes in what they choose, in five parts. **Club roles** (Admins, Committee, Statisticians) and **Club posts** (Child Safety Officer, Complaints Manager, WWC Registration Officer, Head Physio) always mean the whole club's. **Squad and team roles** (Coaches, Managers, Physios, Athletes, Guardians) mean, with squads or teams chosen, only those in them (guardians: the verified parents and guardians of their athletes); with none chosen, everyone in the club with the role. Squads or teams chosen with no squad and team role take in everyone placed in them (athletes, coaches, managers, physios). With Coaches chosen, **Which coaches** narrows them to head coaches or assistant coaches; with no squad or team chosen, that is everyone holding the title in a current squad or team. **People** named are added on top. Coaches and managers count only while they hold a current check and aren't stood down (MSG-7). The screen says in words who that is, and how many.
- Decided: Matt, 8 December 2026 ("When adding a group for coaches and managers with admin and also adding a team filter, only the team filter seemed to work and I got all athletes in the group too"; "Coaches, managers, athletes and guardians as well as physios should be filtered by the team if selected. Or squad. (Squad or Team roles) Admin, committee and the titled roles sit outside teams and squads. Across club. (Club roles)"; "If not filtered by a squad or team; athletes, managers, Coaches, and guardians would be all within the club."; "We should be able to filter coaches further into head and assistant coaches. Ie create a group for head coaches with admin.")
- Superseded: Matt, 24 November 2026 (#299): club roles, posts, squads and teams all added together, so a role chosen under Club roles meant everyone in the club with it whatever squads or teams were chosen, and roles in squads were chosen separately under "Only these roles in them".
- Code: `db:chat_group_people`, `db:chat_group_draft`, `db:admin_chat_group_preview`, `db:admin_save_chat_group`, `db:admin_chat_groups`, `src/app/admin/chat-groups/edit.tsx`, `src/lib/chat-groups.ts`
- Tests: `supabase/tests/chat-groups.sql::admins, coaches and managers with a squad: its coaches and manager and the admins, no athletes or physio`, `supabase/tests/chat-groups.sql::Jordan, an athlete in the squad, isn''t in it`, `supabase/tests/chat-groups.sql::coaches with the team: only its coach, not Morgan from the squad`, `supabase/tests/chat-groups.sql::coaches across the club, with no squad or team: every coach, not Drew (lapsed check)`, `supabase/tests/chat-groups.sql::guardians with the team: only its athletes'' verified parents (Jordan''s three)`, `supabase/tests/chat-groups.sql::guardians with no squad or team: every parent in the club`, `supabase/tests/chat-groups.sql::statisticians and committee stay club-wide and leave the team whole`, `supabase/tests/chat-groups.sql::admins only with the squad: everyone in it, and the admins`, `supabase/tests/chat-groups.sql::head coaches and admins: Casey and the admins, not the assistant coaches`, `supabase/tests/chat-groups.sql::assistant coaches with the squad: Morgan, not Drew (lapsed check)`, `supabase/tests/chat-groups.sql::titles are dropped without Coaches`, `supabase/tests/chat-groups.sql::an app not yet updated saving it keeps its titles`, `src/lib/__tests__/chat-groups.test.ts::narrows squads and teams by squad roles, and keeps other roles club-wide`, `src/__tests__/chat-groups-screens.test.tsx::sets up a group of head coaches with the admins`
- Guide: [Chat groups for admins](../user-guide.md#chat-groups-for-admins)
- Manual: `chat-groups-admin`

### MSG-16 Admins delete their groups for good, posts kept
An admin can delete a group an admin set up (never an automatic or whole squad or team group). The first tap warns that it's permanent with no undo; **Delete for good** deletes it. The group then disappears for everyone, admins' list included, and can never be opened, changed or brought back; its name can be used again. Its posts are messages and are kept like every message (MSG-3) for the keep periods (REC-1), for message access requests and concerns; members' own copies go with the group, and a parent's copy of their child's post stays in their inbox. Who deleted it and when is kept.
- Decided: Matt, 8 December 2026 ("Allow Admins to delete groups, but warn that this is perm without an undo."; chose "Group gone, posts kept in records" over erasing the posts)
- Code: `db:admin_delete_chat_group`, `db:chat_group_deleted_stays`, `db:my_chat_groups`, `db:chat_group_posts`, `db:is_message_recipient`, `src/app/admin/chat-groups/edit.tsx`
- Tests: `supabase/tests/chat-groups.sql::a coach can''t delete a group`, `supabase/tests/chat-groups.sql::automatic groups can''t be deleted`, `supabase/tests/chat-groups.sql::gone from the admins'' list`, `supabase/tests/chat-groups.sql::there''s no undo: it can''t be opened again`, `supabase/tests/chat-groups.sql::nor changed directly`, `supabase/tests/chat-groups.sql::gone from Casey''s groups`, `supabase/tests/chat-groups.sql::Casey reads none of its posts`, `supabase/tests/chat-groups.sql::Jordan''s own copy is gone with the group`, `supabase/tests/chat-groups.sql::Jordan''s parent keeps their copy`, `supabase/tests/chat-groups.sql::the post is kept in the records, with who got it`, `src/__tests__/chat-groups-screens.test.tsx::deletes a group only after warning it is for good`
- Guide: [Chat groups for admins](../user-guide.md#chat-groups-for-admins)
- Manual: `chat-groups-admin`

### MSG-17 Files and photos in chat groups
Files and photos are off until an admin turns on **Files and photos** in Club setup › Chat groups, and need chat groups on. A member who may post in a group adds up to four photos or files to a post: photos (made smaller on the phone first, longest side 1,600 pixels, JPEG), PDF, Word, Excel, PowerPoint, text or CSV, never video or audio, each up to 10 MB, checked by the app, the storage bucket and the database. Words are optional; a post without them says what was sent ("Sent a photo"). Tapping a photo opens it full screen (pinch to zoom, Save); tapping a file saves it (the share sheet on a phone, a download on the web). A file reaches exactly who its post reaches (parents' copies included) through links that last minutes, from a private store; a post a coach hides takes its files with it (MSG-10). **Groups with under 18s** starts at **Leave out**: no files or photos in any group with a member under 18, from anyone. An admin can choose **Adults send** (members under 18, and a parent posting for a child with no account, see them but can't send any) or **Under 18s send too** (only where they may post, MSG-8). Parents and guardians don't count as under 18. Switching either off hides files already sent and deletes none. A safeguarding officer with approved message access (SG-9) sees the photos of the posts it covers full screen and reads PDFs in the app, with no Save. Files go with their post's text at the end of its keep period (REC-1), and files nobody posted are removed after a day, by the daily removal run.
- Decided: Matt, 9 December 2026 ("Add a toggled feature to allow files and images in the chat feature. To save space can we reduce the file size on the images and have a file limit for the feature of up to 10mb. Call out any performance issue risks. Also allow the admin to Limit under 18s"; "When clicking on an image open it larger/fullscreen"; "Allow docs and images to be downloaded"), assessment section 2 "Files and photos in chat groups"
- Code: `db:post_chat_files`, `db:chat_post_files`, `db:chat_group_file_status`, `db:chat_files_can_send`, `db:chat_files_in_group`, `db:chat_file_visible`, `db:chat_file_open_access`, `db:accessed_message_files`, `db:admin_set_chat_files`, `db:chat_files_settings`, `db:expired_chat_files`, `db:mark_removed_chat_files`, `src/lib/chat-files.ts`, `src/components/messages/chat-files.tsx`, `src/components/chat-group-settings.tsx::ChatFileSettings`, `supabase/functions/purge-expired-injuries/purge.ts::expired_chat_files`
- Tests: `supabase/tests/chat-files.sql::with the switch never set, files are off`, `supabase/tests/chat-files.sql::Casey, a coach, can''t turn files on`, `supabase/tests/chat-files.sql::Emery, in the group, sees both`, `supabase/tests/chat-files.sql::Kai, not in the staff group, is given none`, `supabase/tests/chat-files.sql::a file over 10 MB is refused`, `supabase/tests/chat-files.sql::a video is refused`, `supabase/tests/chat-files.sql::five files are too many`, `supabase/tests/chat-files.sql::Casey: off in the captains group, Jordan is 14`, `supabase/tests/chat-files.sql::Jordan posts there but can''t add files`, `supabase/tests/chat-files.sql::Logan, Jordan''s parent, sees it on their copy`, `supabase/tests/chat-files.sql::Logan, posting for Sam (no account), posts but can''t add files`, `supabase/tests/chat-files.sql::Jordan can send in their own team''s captains group`, `supabase/tests/chat-files.sql::Jordan no longer opens it`, `supabase/tests/chat-files.sql::nothing was deleted`, `supabase/tests/chat-files.sql::approved, Emery is given the files of Jordan''s post`, `supabase/tests/chat-files.sql::the run lists the removed post''s files and the old unposted one`, `src/lib/__tests__/chat-files.test.ts`, `src/__tests__/chat-files-screens.test.tsx`, `src/__tests__/admin-club-settings.test.tsx::lets the admin limit under 18s: adults send, or under 18s send too`, `supabase/functions/purge-expired-injuries/__tests__/purge.test.ts::does not mark chat files removed after a failed removal`
- Guide: [Chat groups](../user-guide.md#chat-groups), [Chat groups for admins](../user-guide.md#chat-groups-for-admins)
- Manual: `chat-groups`, `chat-groups-admin`
