# Privacy and social media assessments

13 October 2026 · child safety audit finding 17

These are two decisions about the app, written down with their reasons
because either could change. They draw on the legal research of 12 October
2026 (`child-safety-legal-research-2026-10-12.md`, section 6). They aren't
legal advice: where a section says to get advice, the club should.

Review both assessments every year, when a new club joins, and before any
change listed under "What would change this".

## 1. Does the Privacy Act 1988 (Cth) bind the club?

**Decision: probably not today, for a club like West Coast Thunder. The app
is built to the Act's standards anyway.**

### Reasons

- An incorporated or unincorporated association is an "organisation" under
  the Act. It is exempt as a small business operator when its annual turnover
  is $3 million or less, unless it provides a health service, trades in
  personal information, is a Commonwealth contractor or opts in (OAIC,
  "Rights and responsibilities").
- A community netball club's turnover is far below $3 million. It doesn't
  trade in personal information or contract to the Commonwealth.
- **The open question is health information.** The app keeps injuries,
  physio updates, return-to-play clearances and medical letters. A club whose
  physio records treatment may be a "health service provider" for those
  records. If it is, the Act binds the club for that information whatever its
  turnover. **Get legal advice on this**, and assume the Act applies to injury
  records until the advice says otherwise.
- The *Privacy and Other Legislation Amendment Act 2024* did not remove the
  small business exemption. The government has agreed in principle to remove
  it, but no bill had been introduced as at 12 October 2026. The statutory
  tort for serious invasions of privacy (from 10 June 2025) applies to every
  club regardless of turnover.
- The *Privacy (Children's Online Privacy) Code 2026* must be registered by
  10 December 2026. It binds only entities the Act already covers, so the
  small business exemption still applies. The app already meets its main
  standards:
  - a checked date of birth for every athlete;
  - a verified parent or guardian, and their consent, before anyone outside
    the family sees a child's check-ins or injuries;
  - only the information the club needs;
  - a parent can see who opened their child's records;
  - old records are removed on a schedule the club sets;
  - a member can delete their account.

### What the app does regardless

The app treats every club as if the Act and the Code applied, so a club that
crosses the line, or a change in the law, doesn't need a rebuild. The privacy
policy template (`docs/policies/privacy-policy.md`) says what is kept, who
sees it and for how long.

### Questions on messages (reassessed 20 November 2026)

Matt asked for a way to answer a question in a message without opening up
chat ("If we don't support real use cases the teams will use other chat
platforms which are less safe anyway"). Built in
`20261120300000_message_questions.sql`:

- A message may ask one question with 2 to 4 answers the sender sets (such
  as Yes / No / Not sure). Members tap one, once; it can't be changed, and
  there is no box to type in and no answer to an answer.
- Names are seen only by whoever sent it and the squad or team's coaches and
  managers. Captains who ask are treated like coaches (Matt). Admins saw them
  too until `20261121100000_message_archive_and_access.sql`, which stopped
  admins reading messages they didn't send (Matt, 21 November 2026).
  Other members see nothing, or only the totals if the sender shares them.
- A parent or guardian can answer for their child under 18, and always sees
  the question, their child's answer, who gave it and when.

**Still not an age-restricted social media platform.** The answers are
structured replies to a club notice, like the quick polls the app already
has: they go back to the sender's side, never to other members, so they add
no interaction between users. Every child's answer to an adult is seen by
the child's parents and by the club, which meets netball's two-deep rule for
electronic communication. No new kind of personal information is collected.

**What would reopen this:** written answers, names shown to other members, or
any way to answer an answer.

### The AI connector for admins (assessed 8 December 2026)

Matt asked for an MCP connector so an admin's own AI assistant, such as
Claude, can work with the club ("start with an MCP which only supports the
admin role", 8 December 2026). Built in `20261208400000_ai_connector.sql`
and the `hq-mcp` edge function (`docs/specs/ai-connector.md`):

- **The admin's own sign-in, never a key.** The assistant signs in through
  the club's Supabase sign-in as the admin, so every rule that applies to the
  admin applies to it. Its token names the assistant (`client_id`), and the
  database then refuses everything but the connector's own `agent_`
  functions, by any route, with a second lock on every table and the file
  store. Matt: "Can the token be the user token not an app token? There by
  leaving rules in place?"
- **Admins only, and off until an admin turns it on.** Checked on every
  call: a stood-down admin's assistant is refused at once.
- **Children are only counted** (Matt's choice, 8 December 2026). No name,
  date of birth, parent, request or other detail of a member under 18 goes
  to an assistant, by checked or declared date of birth. Messages, chat
  posts, concerns, injuries, documents, medical details, check-ins,
  selections and record views go to no assistant for anyone.
- **Approvals of adults only, checked against PlayHQ** (Matt, "Also approve
  adults" and "New members need to be validated properly"). An assistant
  can approve an adult asking for a non-governance role, as they asked, only
  when the date of birth in the club's PlayHQ export matches the one they
  gave; it is recorded as verified by the admin, through an AI assistant.
- **Every use is logged** for every admin to see: whose assistant, which
  question, when and how many rows.

**What goes to the assistant's provider.** Whatever the assistant reads is
sent to the company that runs it (for Claude, Anthropic) as part of the
admin's conversation: adult members' names, roles, squads and teams, join
requests with the email the person signed in with, their PlayHQ email and
the date of birth they gave, check status and expiry dates (never a card
number), and the club's upcoming events. This is a disclosure the admin
chooses to make, of adults' information the admin can already see, for the
club's own administration. The club's privacy policy should say that
admins may use AI assistants to help run the club, and the admin should use
an account whose provider does not train on their conversations (for
Claude, check the privacy settings of the account, or use a Team or
Enterprise plan). Children's information never goes, which keeps the
assessment's line on children unchanged.

**Not social media.** Nothing here is seen by members; it is an admin's
tool, like the reports.

**What would reopen this:** any role other than admin, any child's
information, messages or health information reaching an assistant, an
assistant writing anything other than an adult's approval, or a service
key or shared account for the connector.

#### Reports, and committee members (reassessed 9 December 2026)

Matt asked for reporting through the connector "as an admin or committee
member" (9 December 2026), the first role other than admin, so this was
looked at again. Built in `20261209100000_ai_connector_reports.sql`
(`docs/specs/ai-connector.md`, AI-3 and AI-10):

- **Only those who already read the reports.** A committee member's
  assistant is answered only while they read the club's reports in the app
  (REG-6: a current check, not exempt with a reason, not in the grace
  period, not stood down), checked on every call, and only on the report
  tools: no members list, join requests, approvals or other questions.
- **Five reports, worked out as the app's are, with less in them.** Working
  With Children Checks (totals and the adults to sort out, never a card
  number), Attendance (counts only, nobody named), Integrity training (the
  adults not done), Medical details checks (counts only, for everyone, never
  the details or who: it sits next to health information) and Under 18s
  (counts only, admins only). Award results, Injuries, Session plans and
  Season KPIs are not offered: award standings name children, and injuries
  never go to an assistant.
- **Children are still only counted**, in every report.
- **Every report read is logged** with whose assistant it was, for every
  admin.

**What goes to the provider** is a subset of what section above lists for
admins: adults' names, roles and check status, and counts. The same advice
on the assistant's account applies to committee members.

**Still not social media**: the reports are a governance tool, read only.

**What would reopen this now:** any role other than admin and checked
committee, a report that names a child or reaches health information,
messages or concerns, or a committee member's assistant reaching anything
but the reports.

### Test results in a selection round, and keeping athletes after a cut (assessed 27 December 2026)

Matt asked for a selection round to show fitness results from its own days to its selectors, and for a
round to keep the athletes who were in it after a squad is cut. Neither is social:

- A round's selectors, each with a current check, see one athlete at a time, checked results from the
  round's days only. An under 18 has no lift there, nobody has a body weight or a ratio, and nothing is
  ranked or compared. A selector never sees their own child's. Looking at an under 18's is in their record
  views, which their parents read.
- The athlete, their parents and their coaches see what they saw before. No auditor, admin, manager or
  committee member gains anything.
- An athlete who leaves a squad stays in the rounds they were in for the same selectors and auditors, so
  they can be told properly how they went, and so can their parents. They are in no later round.
- Being cut could hurt a young person. The app sends no notification about it, and tells the head coach
  when proposing, and the admin before confirming, that someone should have talked to each athlete first.

### What would change this

- Advice that the club is a health service provider (the Act then applies to
  injury records at least).
- The small business exemption being removed or narrowed.
- A club with turnover over $3 million, or one that opts in.
- The app being run for clubs by an operator that is itself bound by the Act
  (the operator, and the Children's Online Privacy Code, would then apply).

## 2. Is the app an "age-restricted social media platform"?

**Decision: no. The app is a club administration tool, and it must stay
that way for members under 18.**

### The law

The *Online Safety Amendment (Social Media Minimum Age) Act 2024* has applied
since 10 December 2025. Providers of age-restricted social media platforms
must take reasonable steps to stop under-16s holding accounts. A service is
caught when a significant purpose is online social interaction between users,
users can link to or interact with each other, and users can post material.
There is no size threshold.

The *Online Safety (Age-Restricted Social Media Platforms) Rules 2025* exclude
services whose sole or primary purpose is messaging, online gaming, product
or service information, professional networking, education or health.

### Reasons

The app's primary purpose is running a club: membership, squads and teams,
fixtures and calendars, attendance, injuries and clearances, integrity
training, awards, and safeguarding records. What members can post is narrow
and tied to that purpose:

| Feature | What members can post | Why it isn't social interaction |
| --- | --- | --- |
| Messages | Coaches, managers, the committee, admins and captains send notices to squads, teams, roles or the club, and may ask one question with 2 to 4 answers they set | One way: no replies, no written answers, no direct messages, no threads. A question takes one tap from the answers the sender set, once; only the sender's side (the sender and the group's coaches and managers) and the member's own parents see who answered what. Nobody else reads a message they weren't sent; the Child Safety Officer or Complaints Manager can read one member's messages for an open concern only when an admin who isn't involved approves it, for 24 hours, with every message opened logged. Parents get a copy of every message to or from a child and can answer for their child. |
| Chat groups (off unless an admin switches them on) | Adults in a group post back and forth. With Reactions on, members react to a post with one of seven set emoji or the club's own; groups with a child in them have none unless an admin chooses otherwise. With Files and photos on, members add up to four photos or files to a post; groups with a child in them have none unless an admin chooses otherwise. A member under 18 posts only in an automatic group of their own squad or team (its coaches and captains, coaches and managers, or coaches and physios) while one of its coaches is in it; in groups admins set up, they read only | Each group is a fixed set of people the club chose by role, squad or team, not people members find or follow. Every post a child can see or write is copied to the child's parents, and the group's coaches can hide any post from the rest of the group (the text is kept for safeguarding). Members can't make groups, invite anyone, message one person, or see who is in a group while under 18. A reaction is a count on a post inside the group: it reaches nobody outside it, and a child never sees who reacted. A photo or file reaches exactly who its post reaches, parents included. See "Chat groups", "Reactions in chat groups" and "Files and photos in chat groups" below. |
| Daily check-ins | An athlete's scores and an optional note | Seen only by the athlete, their parents and their coaches (with a parent's consent for under 18s). Never shown to other athletes. |
| Game goals and reflections | An athlete's own goals and how the game went; coaches comment | Coaching between an athlete and their coaches, read by parents. Other athletes don't see them. |
| Team goals | Coaches set goals for a game; athletes and coaches in the team comment | Inside one coach-led team, about one game, read by parents. Coaches can remove any comment. No likes, sharing or following. |
| Injuries | Athletes, parents, physios and coaches record an injury and its clearance | Health records, shown only to the people who look after the athlete. |
| Raise a concern | Anyone reports a worry | Goes only to the club's safeguarding contacts. |

There are no profiles to browse, no profile pictures, no feeds, no likes
outside a chat group's own posts, no following or friends, no public posts and no way to find or contact a member
outside your own squads and teams. That places the app with the services the
Rules exclude (messaging, education, health), alongside services eSafety
lists as not currently age-restricted, such as Messenger, WhatsApp and Google
Classroom. It doesn't belong with social media.

Messages laid out as a mail app (26 November 2026): the circle beside each
sender holds the initials of their name, worked out by the app. It is not a
picture, a member can't set or change it, and tapping it opens nothing, so it
is neither a profile picture nor a profile. The search box over a list sifts
only the messages already in that member's own inbox; nothing typed in it is
sent, and it finds no members and no messages they couldn't already open.

### The design rule that follows

For members under 18, the app must never have:

- replies to messages (written answers of any kind), or direct messages
  between members. Picking one of the answers the sender set on a question
  is allowed: see "Questions on messages" in section 1. Posting in a
  coach-led chat group of their own squad or team is allowed: see "Chat
  groups" below;
- feeds, timelines or stories;
- profile pictures, or profiles members can browse (one exception: an
  emoji from the club's set list in place of their initials, only where the
  club has switched it on for under 18s: see "Emoji pictures" below);
- following, friends or contacts lists;
- likes, reactions or sharing, except reactions on posts in a chat group
  they may post in, as set out in "Reactions in chat groups" below, and only
  where the club has switched them on for groups with under 18s; and photos
  and files on posts in a chat group, as set out in "Files and photos in
  chat groups" below, only where the club has let them into groups with
  under 18s;
- posts visible outside a member's own squads and teams (one exception: a
  child's approved milestones, with a parent's yes, by first name and last
  initial, on the club's milestones wall: see "The milestones wall" below).

Any comment feature must sit inside a coach-led squad or team, be about a
coaching item, be readable by parents and guardians, and be removable by
coaches. This rule is also in `AGENTS.md`, so every change to the app is
checked against it.

### Chat groups (reassessed 24 November 2026)

Matt asked for chat groups that admins set up for roles, squads and teams
and named people, and automatic groups for each squad's and team's coaches
and managers, each team's coaches and captains, each squad's and team's
coaches and physios (with any Head Physio), and all managers. Captains can be
under 18, so he was asked how children take part, and chose that under 18s
can write too (24 November 2026), which reopened this assessment before the
feature was built. Built in `20261124600000_chat_groups.sql`, behind the
**Chat groups** switch, off by default:

- **Where a child can write.** Only in an automatic group of their own squad
  or team, and only while one of its coaches (cleared, not stood down) is in
  it. That is the "comment feature inside a coach-led squad or team" the
  design rule already allows. In groups admins set up, which can span the
  club, a child reads only.
- **Two-deep.** Every post in a group with a child in it, the child's own
  posts included, is copied to each of the child's verified parents and
  guardians, in their own inbox, naming the child. A child is never in a
  conversation that only one adult sees. A child with no verified parent
  or guardian linked has their groups hidden and can't post until one is
  (Matt, 24 November 2026); posts still reach them meanwhile, and a parent
  or guardian linked later gets a copy of every group post the child was
  sent or wrote.
- **Coaches can hide posts.** The group's coaches (in an admin's group, its
  coaches and admins) can hide any post with a swipe, and show it again. A
  hidden post goes from everyone else in the group and from their parents'
  copies; only its author, the group's coaches and the author's own parents
  still see it, greyed out with who hid it (Matt, 24 November 2026). The text
  is kept, so the Child Safety Officer or Complaints Manager can still read it
  under an approved request, and a concern can still report it.
- **No contact outside the club's structure.** Members can't make groups,
  add anyone, message one person, follow anyone or see a member list while
  under 18. Who is in a group is worked out from squads, teams, captaincies
  and roles the club sets, and a child leaves when they leave the team.
- **Everything else messages do still applies.** Posts are messages: never
  deleted by members, kept for the club's keep period (7 years when a child
  is involved, by default), covered by legal hold, and admins don't read
  groups they aren't in.

- **Blocking (added 25 November 2026, Matt: "Just add the blocking
  feature ... Ensure admin and safeguarding get alerted").** A member can
  block the author of a post in their groups, so that person's posts stop
  showing to them (`20261125400000_chat_blocks.sql`). It is a safety
  control, not a social feature: it only takes away what one member sees,
  adds no way to find or contact anyone, and deletes nothing. A child can
  block anyone; an adult can't block a child, so what a child writes stays
  in front of the adults in their group. A block never hides a parent's
  copy of a post to or from their child. Every block goes to the admins, the
  Child Safety Officer and the Complaints Manager (never to either member)
  as a to-do until one of them records a follow-up, because a child blocking
  an adult can be the first sign something is wrong.

### Reactions in chat groups (reassessed 1 December 2026)

Matt asked (1 December 2026) for reactions on chat group posts, with an
admin switch to turn them on and off and a second switch that leaves them
out of any chat with a minor in it, adding that guardians don't count as a
minor. Reactions on posts a child can see are "likes" under the design rule
above, so this section reassesses it before the feature is built. Built in
`20261201200000_chat_reactions.sql`:

- **Two switches, both safe by default.** **Reactions** starts off. **Leave
  out groups with under 18s** starts on: then a group with a member under 18
  in it has no reactions at all, from anyone, and a child never meets them.
  A parent or guardian is an adult and never makes a group count as one with
  a child in it. Neither switch can be set for pilot teams only, so a pilot
  can never let reactions into children's groups for some teams by mistake.
- **A fixed set, no text.** Seven set reactions (thumbs up, thumbs down,
  heart, laugh, wow, clap, fire), and one of the club's own that an admin
  picks from a set list of sport and mascot emoji (Matt, 1 December 2026: "a
  lightning bolt" for Thunder), one per member per post. Nobody can add an
  emoji the club hasn't vetted.
  Thumbs down (Matt's ask, same day) is a quick "no" to a plan; in a group
  with a child it shows only where an admin let reactions in, and a child
  still never sees who gave it. Nothing typed, no pictures, nothing
  forwarded or shared, no notifications, no unread counts, so reactions add
  no way to contact or chase anyone.
- **Where a club lets children in.** A child reacts only where they may post:
  an automatic group of their own squad or team while one of its coaches is
  in it, with a verified parent or guardian linked. In groups admins set up
  they see counts and can't react.
- **No popularity measure for children.** A child sees counts and their own
  reaction, never who reacted, just as they don't see who is in a group.
  Reactions are not added up anywhere outside the post: no totals, rankings
  or "most liked".
- **Two-deep.** A child's parents and guardians see the child's own
  reactions when they open their copy of the post, whatever any block says.
- **Coaches stay in charge.** A post a coach hides loses its reactions with
  it, and nobody can react to it. A block hides the blocked member's
  reactions from the blocker too.
- **Kept like the post.** Reactions are kept with the post and go with it, or
  with the member's account. Switching reactions off hides them without
  deleting any.

**Why it stays inside the rule.** A reaction is an acknowledgement inside a
coach-led conversation the club set up, like the one-tap answer to a
question on a message: it reaches nobody outside the group, builds no
profile, feed or following, and gives a child no measure of how popular
they are. By default it doesn't reach children at all.

**What would reopen this:** reactions in groups that aren't coach-led for a
child, showing a child who reacted, totals or rankings of reactions, custom
or typed reactions, reactions on messages outside chat groups, or
notifications for reactions.

**Still not an age-restricted social media platform.** The purpose of the
app is unchanged: a club administration tool. Chat groups are a messaging
feature, a kind of service the Rules exclude, between people the club has
already put together to run a team. They add no way to find, link to or
follow other users, no profiles, no feeds and no likes, and nothing a child
writes is seen outside their own squad or team and their own parents. The
nearest services eSafety lists, such as WhatsApp and Messenger, are not
age-restricted, and HQ is narrower than either. The club should still
re-run eSafety's self-assessment tool when it next reviews this document.

**Child safety rules this keeps.** Netball's two-deep rule for electronic
communication (parents copied on every post), coach-led spaces, and the
club's ability to look into a concern (posts kept, hidden posts named).

**What would reopen this:** under 18s writing in groups that aren't coach-led
or that span squads and teams, groups members can create or join themselves,
a member list or profiles shown to under 18s, posts reaching people outside
the group, removing a post's text for good, or one-to-one chat.

### Whole squad and team groups (reassessed 5 December 2026)

Matt asked (5 December 2026): "Let's add a feature in Chat Groups to turn on
a chat group per team and per squad. Put it in a submenu under Chat Groups.
Each squad and team can be turned on and off by admin, with a warning if
there are unread messages. Ensure groups with under 18s get a warning when
turned on also, and include their guardian in the chat if enabled." Asked
whether parents in the group could post, he answered: "Read only unless
their child doesn't have an account, then they are acting on behalf of. I
expect this is likely for children under 15 as many do not have phones."

Until now children met only adults in chat groups: their team's coaches and
captains group, or an admin's group where they read only. Matt had said on
1 December 2026 that HQ "is not designed for athlete to athlete
conversations". This feature changes that on purpose, for one squad or team
at a time, so this section reassesses it before it is built. Built in
`20261205100000_whole_squad_team_chat_groups.sql`:

- **Off until an admin turns it on, one squad or team at a time**, under
  Club setup > Chat groups > Squad and team groups, and only while Chat
  groups is on. Turning on a group with a member under 18 in it warns the
  admin first (how many, that athletes will talk to each other, whether a
  coach is in it, whether parents are in it) and needs a second tap.
- **Inside the child's own squad or team.** The group holds only the
  athletes, coaches, managers and physios placed in that squad or team, and
  the parents of its under 18s. Nobody can add anyone, and a child leaves
  when they leave the squad or team. It never spans squads or teams.
- **Coach-led, as before.** A child posts only while one of its coaches
  (cleared, not stood down) is in it, and only with a verified parent or
  guardian linked; otherwise they read only, or their groups stay hidden.
  The coaches hide posts with a swipe; blocking works as in other groups
  (an adult can't block a child); reactions stay out of groups with under
  18s unless an admin chooses otherwise.
- **Two-deep, more directly.** The verified parents and guardians of its
  under 18s are in the group, reading every post as it happens, unless the
  admin leaves them out; then each still gets a copy of every post in their
  inbox, naming the child, as in other groups. Either way every post a child
  sends or receives is in front of their parents. Parents see the posts of
  other members of their child's squad or team, the same people their child
  trains with; they don't see who else is in a group beyond the adults'
  member list, and children never see the member list.
- **Parents read only, unless they act for their child.** A parent or
  guardian is in the group because of their child, not to talk to other
  people's children, so they can't post or react. The one exception Matt
  set is a child with no account of their own (`profiles.no_sign_in`, often
  a younger child with no phone): a verified parent of such a child posts
  and reacts for them, named "Pat Smith for Sam", only while a coach is in
  the group, exactly where the child could have written, and only until
  the child turns 18 or has an account (rules review decisions, below). An adult writing for a child is no new kind of contact: it
  is the child's own voice in the team's coach-led group, with the parent
  named and every other parent reading.
- **Turning a group off** hides it from everyone and stops posts, after a
  warning to the admin if members have unread posts. Nothing is deleted:
  posts stay messages, kept for the keep periods, open to an approved
  message access request and to concerns, and they come back if the group
  is turned on again.

**Why it stays inside the rule.** A whole squad or team group is the
"comment feature inside a coach-led squad or team, readable by parents and
guardians, removable by coaches" the design rule allows. It reaches nobody
outside the squad or team and its families, builds no profile, feed or
following, and adds no way to find or contact anyone the club didn't put
together. It is a messaging feature between a team the club runs.

**What would reopen this:** children posting in a whole group with no coach
in it, parents posting for their own sake, groups that span squads or teams
or that members join or create themselves, a member list shown to children,
or direct messages between athletes.

### Rules review decisions (5 December 2026)

Matt went through the mismatches found in a review of every messages and
chat rule and decided each:

- **Admin groups with children need a coach or admin.** While a member
  under 18 is in a group an admin set up, nobody posts in it unless a coach
  with a current check or an admin is in it too
  (`20261205200000_chat_rules_review_decisions.sql`). Before, any adult in
  such a group (another squad's parent, an adult athlete) could post where
  children read with no coach present.
- **A club captain under 18 keeps messaging the whole club.** It is one-way
  (nobody replies), the captain's parents get a copy, and the club chose the
  captain. This is a recorded exception to "nothing visible outside their own
  squads and teams".
- **Adults still can't block a member under 18**, including an adult
  athlete and a teammate under 18 in a whole squad or team group: what a
  child writes stays in front of the adults in the group, and coaches hide
  posts and reports reach the Child Safety Officer.
- **A parent stops acting for a no-account child at 18**, and once the
  child has an account of their own. From then the parent stays in the
  group but reads only: an adult speaks for themselves, and a child with
  their own account writes under the child rules above.
- **Parents are in whole groups by default and read the other children's
  posts there.** They are the parents of the same squad or team, it keeps
  every adult who cares for those children able to see what is said to and
  by them, and the admin can still leave parents out of any group.
- **A parent acts for a no-account child only in whole squad and team
  groups**, never the coaches and captains group, which is for leadership
  talk between coaches and captains.
- **A child is told their parents "see everything posted here"**, which is
  true in every kind of group, whether parents read in the group or get
  copies in their inbox.

### Files and photos in chat groups (assessed 9 December 2026)

Matt asked (9 December 2026) for photos and files in chat groups, switched
on by an admin, with photos made smaller to save space, a 10 MB limit, a tap
to see a photo full screen, a way to download files and photos, and an
admin option to limit under 18s. A photo a child sends or receives is the
most sensitive thing a chat can carry (a picture of a child, or a picture a
child takes), so this section assesses it before it is built. Built in
`20261209300000_chat_files.sql`:

- **Two settings, both safe by default.** **Files and photos** starts off.
  **Groups with under 18s** starts at **Leave out**: then a group with a
  member under 18 in it has no files or photos at all, from anyone, and a
  child never meets them. The admin can instead choose **Adults send**
  (adults send them there; a member under 18 sees them but can't send any,
  and nor can a parent posting for a child with no account, who posts as the
  child) or **Under 18s send too** (a child sends them only where they may
  post). A parent or guardian is an adult and never makes a group count as
  one with a child in it. The settings live outside the club's features, so
  a save on another settings page can't change them, and can't be set for
  pilot teams only.
- **Inside the group only.** A photo or file is part of a post: it reaches
  exactly who the post reaches, through signed links made only for those
  people (an hour on screen, a minute for a download), from a private store.
  Nobody outside the group sees it, and admins don't unless they're in the
  group.
- **No location, no unsafe files** (Matt asked about the cyber risks, 9
  December 2026, and whether to share cloud links instead; uploads kept with
  these checks). Every photo is redrawn on the phone as a new JPEG holding
  only its pixels, so where and when it was taken, and the phone it came
  from, never leave the phone; a photo that can't be redrawn isn't sent.
  Documents are PDFs, Office files in the current formats (which can't hold
  macros) and plain text; older Office files, web pages, SVG pictures,
  programs and archives are refused. The app checks each file's first bytes
  match its kind, and the database checks its kind and that its name ends in
  that kind's extension, so a file only ever opens as what it says it is. A
  PDF or Office file can still carry a harmful link or exploit a flaw in the
  reader, as one sent by email can, which is why files stay inside the
  group's own members. Cloud links (Dropbox, Google Drive, OneDrive, iCloud)
  were weighed and not chosen: a link can be opened by anyone it is passed
  to, can lead anywhere, outlives the club's keep periods, and its owner can
  change or remove what's behind it after parents and safeguarding officers
  have looked.
- **Two-deep.** A child's parents and guardians get every post in a group
  with their child, with its photos and files, as with text: whatever the
  child sends or is sent, a parent can see.
- **Coaches stay in charge.** A post a coach hides takes its photos and
  files with it; only its author, the coaches and the author's parents still
  see them, for safeguarding.
- **Looked into like any message.** A safeguarding officer with approved
  access to a member's messages sees the photos of the posts it covers, full
  screen, and reads PDFs in the app, but can't save them; each opening is
  logged as for the text.
- **No video, no audio, nothing large.** Photos, PDFs and Office or text
  files only, up to 10 MB each and four to a post. Photos are shrunk on the
  phone before they leave it.
- **Kept like the post.** Files go with the post's text when the club's keep
  period removes it (the daily removal run deletes them from storage), and
  switching files off hides them without deleting any.

**Saving.** Members can save a photo or file to their phone (Matt: "Allow
docs and images to be downloaded"). Once saved it is outside the club's
control, as a screenshot already is. This is why, by default, nothing
reaches a group with a child in it, and why a club that lets children see
or send photos is told that parents see every one and coaches can hide any.

**Why it stays inside the rule.** A file or photo is part of a post in a
coach-led conversation the club set up; it builds no feed, profile,
following or gallery, and nothing is shared outside the group by the app.
By default it doesn't reach children at all.

**What would reopen this:** video or audio, files in direct or one-to-one
chat, photos shown outside the group (a gallery, a feed, a profile picture),
a child sending files where they can't post text, parents losing their copy
of a child's photo, or removing a hidden photo for good before the keep
period.

### The milestones wall (assessed 11 December 2026, redone the same day)

Matt asked (11 December 2026) for a club milestones wall: 50 and 100 games,
years of service and the like, an admin approving each one, children only
with a guardian's consent. He chose all sixteen recommendations on the
design (https://claude.ai/artifact/W6YXamkBZLvUaC2iojUDEC). A list of
members' achievements could look like a feed, so this section assesses it.
Built in `20261211700000_celebrate_consent.sql` and
`20261211710000_milestones.sql`, changed by
`20261212100000_milestones_whole_club.sql` (spec `docs/specs/milestones.md`).

**What changed.** As first built, a child's milestone stayed inside their
own squads and teams, and a member under 18 saw only their own squads'
newest five. Matt then asked "Why are milestones so locked down for under
18s? These are just games records ... It's just a list", and chose "Whole
club, parent's yes kept" on a decision card. He also removed debuts ("Debuts
can be removed then"), the milestone juniors would have reached most. This
section is redone for that:

- **Off by default, and approved one by one.** Milestones starts off. Nothing
  shows until an admin approves it; members post nothing.
- **A parent's yes, a first name and last initial.** A child's milestone
  shows only while a verified parent or guardian has said yes, which they
  can take back at any time (it then disappears at once). It shows as
  "Jordan S.", never with their surname, photo, date of birth, team
  history or anything that leads to them.
- **The club's own members only.** The wall is seen by approved members with
  a role, and never by guests, temporary helpers, Studio-only accounts,
  AI assistants or anyone outside the club. It is not public and has no
  link to share.
- **One list for everyone.** A member under 18 sees the same wall as an
  adult: approved milestones of adults, and of other children whose parents
  said yes.
- **Nothing social.** No likes, reactions, comments, replies, sharing,
  photos, profiles or notifications. A milestone can't be tapped through to
  anyone, and nothing on the wall opens a way to contact the child.
- **Debuts gone.** For a child HQ suggests only games (every 50) and years
  (every 5), so a child appears only for a real club milestone, or one an
  admin adds by hand. Club records and goals reached are suggested for
  adults only (next section).

**Why it stays inside the rule.** The design rule exists to stop the app
becoming a place where children interact with, or are exposed to, people
outside their own coach-led squads and teams. The wall is a noticeboard the
club curates, like a newsletter, a club-rooms honour board or a presentation
night announcement, which clubs already publish about juniors with a
parent's permission. It carries a first name, an initial and an
achievement, to people who are already members of the same club, and
nothing on it can be answered or followed to the child. That is a smaller
exposure than the club's own team sheets on PlayHQ, which name every
player in full. It is a named exception to "posts visible outside a
member's own squads and teams", agreed by Matt, and does not make the app's
purpose social interaction (the reason the social media minimum age would
apply).

**What remains, and why it is accepted.** Adults in the club who are not
checked (for example other parents) can see that a named child reached a
milestone. That is what a club honour board already shows, the child is
named only by first name and initial, and only with a parent's yes. A child
sees other children's milestones by the same rule.

**What would reopen this:** members posting their own milestones, likes,
comments or photos on the wall, notifications about milestones, a child's
milestone shown without a parent's yes, with their surname or a picture,
the wall shown to anyone outside the club's approved members, debuts or any
other automatic suggestion juniors reach often, or any link from a
milestone to the child. Tests and personal bests (part 2a) are private to
the athlete, their parents and their coaches and rank nobody; open club
records (part 2b) are assessed in the next section.

### Open club records (assessed 12 December 2026)

Matt chose open club records at open level as part 2b of the milestones
design ("Records are open level not age based", "Just club records at open
level", "Go with all sixteen", 11 December 2026), and said "Part 2b, go" on
12 December 2026. Built in `20261212500000_club_records.sql` (spec
`docs/specs/fitness-tests.md`, FIT-10 to FIT-13, and
`docs/specs/milestones.md`, MILE-8). A records list names people and
compares results, so this section checks it against the design rule.

- **Children are never on it and never see it.** Only a result from a day
  the athlete was 18 or over counts, so nobody under 18 holds a record, and
  a junior's result doesn't count later either. A member under 18 can't open
  the records, and the wall leaves record milestones out for them. A
  child's tests stay private (FIT-6) and are never compared (FIT-8).
- **One holder for each test, no leaderboard.** The screen shows one record
  for each test (a lift has the heaviest and the most for body weight),
  never a second place, a ranking or anyone else's result.
- **Off by default, the club's own adults only.** The switch starts off and
  needs Tests and records on. Approved members 18 or over with a role see
  the records; guests, temporary helpers, Studio-only accounts and AI
  assistants never do.
- **Little about the holder.** The first letter of their name and their
  surname, the result and the year: no body weight (the body-weight record
  shows its ratio and reps, not the weight lifted, so the body weight can't
  be worked out), no photo, nothing that opens a way to contact them. Only
  a result a coach saw counts.
- **Kept like an honour board.** A record keeps its holder's name when the
  result or their account goes, as a club-rooms board does, until someone
  beats it.
- **On the wall only for adults.** A new record, and an adult's coach-set
  goal reached, are suggested to an admin as a milestone, approved one by
  one like any other; never a child's.

**Why it stays inside the rule.** The rule is about children. This feature
leaves them out entirely, as holders and as viewers, and has nothing to
like, answer or follow. For adults it is an honour board.

**What would reopen this:** a member under 18 on the records or able to see
them, age-group records, more than one name for a record (a top ten or
leaderboard), a body weight shown, or likes, comments or notifications on
records.

### Emoji pictures (assessed 17 December 2026)

Matt asked (17 December 2026) to "Allow generic emojis for members to use as
a profile pic", and chose "Everyone, admin switch for kids": adults always,
members under 18 only once an admin turns it on. An emoji beside a child's
name is a kind of profile picture under the design rule above, so this
section assesses it before it is built. Built in
`20261217300000_picture_emoji.sql` (spec `docs/specs/app-design.md`, UI-13).

- **Off for children by default.** **Emoji pictures for under 18s** (Club
  features) starts off. Until an admin turns it on, a member under 18 can't
  pick one and none shows for them. Parents and guardians are adults.
  Turning it off hides every child's emoji at once and deletes none.
- **A fixed set, never a likeness.** 104 emoji the same for every club:
  animals, sport, nature and a few things. No faces, people, hands, flags or
  skin tones, no photos, no uploads and nothing typed, so a picture says
  nothing about what a child looks like, where they are or who they are.
  The database refuses anything off the list.
- **Only where the name already is.** It shows in the circle before the
  member's own name on Today and Me, and in place of the initials beside a
  sender's name in Messages and chat groups, to people who already get that
  message. It adds no list of members, no search and no new way to reach
  anyone.
- **Nothing to open or like.** Tapping someone's picture does nothing: no
  profile, no follow, no reaction, no count, no notification.
- **The child's own choice, and easy to take back.** Only the member sets
  their own, and anyone can take theirs away at any time, switch on or off.

**Why it stays inside the rule.** The rule keeps out profile pictures
because a photo shows who a child is and a profile invites browsing and
contact. A generic emoji from a vetted list does neither: it is a
decoration on the initials circle the app already shows, seen only by
people who already get the child's messages, and by default it doesn't
reach children at all.

**How it looks, and 64 more (assessed again 19 December 2026).** Matt
asked (19 December 2026) for the emoji to show "bigger without the circle",
for a circle with the member's initials (first and last name) by default,
"Can we add some more emojis?" and "Add some transport ones and more nature
to get it over 100". Built in `20261219100000_more_picture_emoji.sql`: 64
more (animals, sport, nature, transport and a few things, none a face,
person, hand, flag or skin tone), 104 in all. Vehicles are generic and carry
no words, numbers or places. Drawing the emoji bigger with no circle, and initials
in the default circle, changes how it looks, not who sees it. This stays
inside the rule.

**What would reopen this:** photos or uploaded pictures, emoji outside the
set list (faces, people, skin tones, flags), anything typed, a picture that
opens a profile, a list or search of members by picture, or a picture shown
to people who don't already get the member's messages.

### Sharing selection feedback, and its notification (assessed 27 December 2026)

Matt asked for the two ways a head coach tells an athlete how they went (written feedback, and parts
of the coach's own signed summary) to be one screen, and for the athlete to be told when there is
something to read. This doesn't bring the app closer to social media:

- It goes one way, from the head coach to one athlete. Nobody can reply, react, comment or pass it on.
- For an athlete under 18, their verified parents are told and can read it at the same moment. An
  athlete locked out until a parent is verified isn't told, and nothing is ever shared with a child
  that their parents can't read.
- The notification can show on a locked phone, so it says only "There's something new in
  Selections": no name, no round, nothing about being chosen or not. It waits for 7 am at night.
- Hearing about selection from a phone could hurt a young person. The app therefore reminds the head
  coach to talk to the athlete first, every time, and never sends an outcome itself.
- Other selectors' words, internal notes, scores and rankings are never shown. Every sharing and
  taking back is kept for the round's auditors.

### What would change this

Any feature that breaks the design rule reopens this assessment before it
is built, not after. Also: eSafety guidance or the Rules changing, or the
app's primary purpose changing (for example, public highlights or a fan
page). If the question reopens, use eSafety's self-assessment tool and
record the result here.
