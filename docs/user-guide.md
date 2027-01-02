# FirstPass HQ: user guide

This guide explains what the club's FirstPass HQ app does and how to use it, role by role, and how
statisticians and coaches use FirstPass Vantage and FirstPass Vision on game day (section 14).
Every screen shown is from the apps themselves, in FirstPass HQ's own colours, filled with made-up
sample people from a made-up club, Bayside Netball Club. Your own club's app has your club's name,
logo and colours.

**Printing:** open this file in any Markdown viewer (GitHub, VS Code, Typora) and print to PDF.
Each role starts on a new page when the viewer supports page breaks.

<!-- Maintainers: this guide must match the app. See "Keeping this guide up to date" at the end. -->

**Child safety comes first.** Anyone signed in can **Raise a concern** from the top of every tab, and the
club's Child Safety Officer and Complaints Manager act on it. If a child is in danger now, call
000. [Section 12](#12-child-safety-and-safeguarding) explains every protection the app gives
children, for parents, committees, boards and the sport's governing body.

## Contents

1. [Roles at a glance](#1-roles-at-a-glance)
2. [Getting started](#2-getting-started)
3. [Things everyone can do](#3-things-everyone-can-do)
4. [Athletes](#4-athletes)
5. [Parents and guardians](#5-parents-and-guardians)
6. [Coaches](#6-coaches)
7. [Managers](#7-managers)
8. [Committee](#8-committee)
9. [Physios, statisticians, guests and temporary helpers](#9-physios-statisticians-guests-and-temporary-helpers)
10. [Admins](#10-admins)
11. [Who can see what](#11-who-can-see-what)
12. [Child safety and safeguarding](#12-child-safety-and-safeguarding)
13. [Your club's data](#13-your-clubs-data)
14. [Game day: FirstPass Vantage and Vision](#14-game-day-firstpass-vantage-and-vision)
15. [Not in the app yet](#15-not-in-the-app-yet)
16. [Keeping this guide up to date](#16-keeping-this-guide-up-to-date)

## 1. Roles at a glance

Everyone in the app has a main **club role**, and some people have **other roles** as well, such as
a coach who is also a parent. Coaches, managers, physios, athletes and guardians also belong to one or more
**squads** or **teams** for the current season. Someone with more than one role can do everything
each of their roles can.

| Role          | Who it's for                                                                                         |
| ------------- | ---------------------------------------------------------------------------------------------------- |
| **Athlete**   | Registered players aged 13 and over (nobody under 13 signs in to the app this year). Some are club captains, or captains or vice captains of a team. They see their own attendance and can report an absence, and, if the club uses tests, their own test goals and personal bests, and from 18 the club's records if the club keeps them. An athlete under 18 can't use the app until a verified parent or guardian is linked to them: until then they see only a link code to share with one (see [Ask to join the club](#ask-to-join-the-club)). A child with no phone, or who won't use the app, can be added by an admin with no sign-in of their own, at any age under 18, and their parent or guardian does everything for them (see [A child who won't use the app](#a-child-who-wont-use-the-app)). |
| **Guardian**  | Parents and guardians of athletes under 18. They ask to be linked to their child by entering the link code from their child's app, or ask the club to add a child who won't use the app (later children from **Add another child** in the Family tab), and follow their children into and out of their squads and teams. They see their child's attendance and can report an absence for them, their child's test goals and personal bests if the club uses tests, and see what has changed around their child. If the club asks, they accept the club's code of conduct for their child each season. |
| **Coach**     | Head coaches and assistant coaches. Both have the same permissions, except that a head coach sets Season KPIs for the group's assistant coaches; otherwise the title only shows who is who. If the club uses tests, coaches record their athletes' results and set their goals. If the club uses [Playing up](#playing-up), a team's head coach brings athletes up from a lower team for a game. The app gives each coach a title from their team, or their squad until they're in a team, such as "Head Coach, Open A". Need a current Working With Children Check; the role pauses while it's missing or expired, and they add the card from Today for an admin to check (see [Sending in your own check](#sending-in-your-own-check)). An admin can approve them before a card is recorded, with the role paused until it is. Someone who has applied for one, new or a renewal, can work while it's assessed (see [Checks applied for](#checks-applied-for)). A parent volunteering at their child's club, a volunteer under 18, or a short-term visitor or national event helper from outside WA has an exemption instead (see [Volunteer exemptions](#volunteer-exemptions)). |
| **Manager**   | Squad and team managers. The app gives each manager a title from their team, or their squad until they're in a team, such as "Manager, 17 & Under". On a tour, a touring team's managers run its roster of jobs (see [Running a tour roster](#running-a-tour-roster)). Need a current Working With Children Check; the role pauses while it's missing or expired, and they add the card from Today for an admin to check (see [Sending in your own check](#sending-in-your-own-check)). An admin can approve them before a card is recorded, with the role paused until it is. Someone who has applied for one, new or a renewal, can work while it's assessed (see [Checks applied for](#checks-applied-for)). A parent volunteering at their child's club, a volunteer under 18, or a short-term visitor or national event helper from outside WA has an exemption instead (see [Volunteer exemptions](#volunteer-exemptions)). |
| **Committee** | Club committee members. Each can add a title, such as President or Secretary, shown with their role. Only committee members and admins can add their own title. Need a current Working With Children Check, or an application being assessed, unless an admin exempts them with a reason (not if they also coach, manage or physio); the role pauses if a recorded check expires or was recorded without an expiry date, and they add the renewed card from Today for an admin to check. Committee members approved without a check keep the role without one only until the club's **committee checks date**, and are asked for their card. Those with a current check, an application in force or a volunteer exemption also read most of the club's governance reports, and can ask their own AI assistant for four of them once an admin turns on the [AI connector](#ai-connector). |
| **Physio**    | The club's physiotherapists. A physio can be placed in squads or teams to look after their athletes, and one can be the **Head Physio**, who looks after every athlete. They confirm new injuries for those athletes from their own assessment, with a prognosis, and add their own updates. Need a current Working With Children Check; the role pauses while it's expired, and they add the renewed card from Today for an admin to check (see [Sending in your own check](#sending-in-your-own-check)). Someone who has applied for one, new or a renewal, can work while it's assessed (see [Checks applied for](#checks-applied-for)). A parent volunteering at their child's club, a volunteer under 18, or a short-term visitor or national event helper from outside WA has an exemption instead (see [Volunteer exemptions](#volunteer-exemptions)). |
| **Guest**     | Anyone else the club lets in, such as partners and sponsors. Guests must be 18 or over. They see the club calendar and any calendar an admin shares with guests, keep their own tasks and can raise a concern. They aren't in squads or teams, get no messages, don't vote, don't see the club's milestones or club records and aren't asked for a Working With Children Check or the code of conduct. A guest can add a check if they have one, which is optional, and a guest with a current check can be named Child Safety Officer or Complaints Manager. |
| **Statistician** | The people who record live game stats on a tablet in FirstPass Vantage, which coaches watch live in FirstPass Vision. Statisticians see every game the club records; a game's coaches and managers see their own squad's or team's, and a squad's coaches and managers also see the games of its teams. Any member can hold it alongside another role, such as a manager or an athlete who isn't playing. Need a current Working With Children Check, an application being assessed, or a volunteer exemption such as a parent at their child's games, unless an admin exempts them with a reason, such as only recording opens games; the role pauses if a recorded check expires. Statisticians approved without a check keep the role without one only until the club's **statistician checks date**, and are asked for their card. The role pauses while a member is stood down. |
| **Studio** | The people who run the club's live streams in FirstPass Studio, which shows the club's live game stats on screen. Studio signs in to the club with this person's own Google account and reads only the stats the club records for its PlayHQ games, live and finished, and the line-ups for them; it can't change anything. Someone whose only role is Studio, such as a streamer from outside the club, isn't a club member: they see none of the club's features, members or messages. A member can also hold it alongside their own roles. No Working With Children Check is needed, because a Studio operator isn't with the team and never sees contact details, injuries or anything else sensitive. The role pauses while a member is stood down (see [Studio](#studio)). |
| **Temporary helper** | Someone helping for a day or a short time, such as at a carnival, clinic or tournament, paid or unpaid. Not necessarily a member of the club: this is only a role so the app can onboard them. The app screens them: a Working With Children Check or an exemption covering every day they help, and the club's code of conduct and safeguarding policy accepted. They see none of the club's features or messages, and their time ends by itself after their last day (see [Temporary helpers](#temporary-helpers)). |
| **Admin**     | The people who run the app. Admin is granted by another admin, never requested; only a new club's first admin is made with a one-time setup code from FirstPass (see [Setting up a new club](#setting-up-a-new-club)). Admins can add a title too. Need a current Working With Children Check, or an application being assessed, unless another admin exempts them. An admin with no current card is asked for it on their to-do list and sends it in from there for another admin to check; their own card is on the other admins' to-do lists, not their own (see [Sending in your own check](#sending-in-your-own-check)). An expired check doesn't pause the admin role, so the club is never locked out, but it stays on the other admins' to-do lists until it's renewed, and 30 days after it expired (or after the club's committee checks date, if none is recorded) the admin stops seeing under 18s' injuries until a check, an application or a parent volunteer exemption is recorded. Admins set how long the club keeps records, and are warned when the nightly removal of old records stops. An admin can also connect their own AI assistant, such as Claude, once an admin turns on the [AI connector](#ai-connector). |

**Safeguarding contacts.** An admin names members as the club's **Child Safety Officer** and
its **Complaints Manager** (a larger club can name up to 5 people in each, and nobody can hold
both). Any approved adult with a current check can be named, guests included, but not temporary
helpers. They're not separate roles: each keeps their own role and also
sees and acts on the concerns members raise. Their **Today** leads with a **Safeguarding** panel:
red, orange and green counts for the register, and new concerns marked **Urgent** (see [The
concerns register](#the-concerns-register)).
Each sees their post as a title under their roles on Today, as does the **WWC
Registration Officer**.
The Child Safety Officer also sees wellbeing flags: every under 18's, and adults' when the club
sends them there or nobody else the club chose can act for the athlete. That's the day and lowest score of each low
check-in, never the answers or notes (see [Wellbeing flags](#wellbeing-flags)), and,
when the club turns on Training load flags, training load patterns for children (see [Training load
patterns](#training-load-patterns)).
While nobody named in a post can act (none named, or every one's check has lapsed or they're stood
down), each admin with a current check acts in it, with the post's full powers, and is shown as
**Child Safety Officer (acting)**, **Complaints Manager (acting)** or **WWC Registration Officer
(acting)** until someone is named (see [Acting in an empty post](#acting-in-an-empty-post)).
A concern with nothing recorded for too long is chased as Important, then Urgent, and then goes
along the club's escalation chain to another post, a named adult or the admins, so any adult with a
current check may be asked to handle one concern (see [Concern clocks and
escalation](#concern-clocks-and-escalation)).

**Squads and teams.** Each season, members join a **squad** (for example: Mixed Open
Squad, Open Squad, 20 & Under Squad, 17 & Under Squad, Lightning Academy). At selections, admins name
**teams** from a squad and pick each team's final team athletes and training partners. People selected for a team stay
in their squad as well. An athlete is in one squad and one team at a time in a season; coaches,
managers and physios can be in more than one team. A club that doesn't use squads can switch them off in
[Club options](#club-options): members then join a **team** straight away, as a final team athlete
or training partner, and the app talks about teams wherever it would say squad.

**Combining roles.** An admin ticks every role a member holds under **Roles they hold** on the
member's page. Admins can't add or remove their own roles: another admin does, so the club always
keeps at least one admin. A committee member can also be a coach, manager, athlete, physio, guardian,
statistician or admin. Some roles can't go together:

- **Guests** and **temporary helpers** can't have any other role.
- **Admins** can also be a coach, manager, physio, committee member or guardian. An admin can be
  an athlete only if the club turns on **Admins can also be athletes** in [Club options](#club-options),
  and only from 18.
- **Athletes** can't also be a manager or a physio. An athlete can coach, but not the squad they
  play in, a team named from it, or the squad a team they play in belongs to. Anyone but a guest or temporary helper can also be a statistician, including an athlete 18 or over helping at a game they aren't playing in, or hold Studio.
- **Athletes under 18** can only add Coach. Parents and guardians must be 18 or over, by their date
  of birth or, when none is recorded, by whether an admin marked them under 18.
- **Who is under 18** is decided by the date of birth an admin checks against PlayHQ or ID. An
  athlete can't be approved without one.
- Nobody endorses or accepts an injury clearance for themselves or their own child, and whoever
  endorsed a clearance can't also accept it.

Today lists every role someone holds under their name, such as "Guardian · Head Coach, Open A", and the tabs
show what each of those roles would show on its own. Someone who looks after more than one thing,
such as a coach who is also a parent, has a button in the tab bar for each, such as **Team** and
**Family** (see [The tabs](#the-tabs)).

<img src="user-guide/hub-two-roles.png" width="210" alt="The Team tab of a coach who is also a guardian, with a Team button and a Family button in the tab bar">

**Captains.** Admins choose **club captains** from the season's athletes, and admins or a team's
coaches choose its **captains** and **vice captains**. Squads don't have captains. Captains stay
athletes; captaincy only adds the right to send messages and polls. Club captains can message the
whole club, and captains and vice captains can message and send polls to their own team. Captaincy
shows as a title under the athlete's role on Today, like "Captain, Open A". It
ends when the season is archived, or when the athlete moves to another team.

The tabs each role has along the bottom of the app (see [The tabs](#the-tabs)):

| Role | Tabs |
| ---- | ---- |
| Athlete | Today, Calendar, Messages, Team |
| Guardian | Today, Calendar, Messages, Family |
| Coach, manager, physio | Today, Calendar, Messages, Team |
| Committee, admin | Today, Calendar, Messages, Club |
| Committee member or admin who also coaches, manages, is a physio or plays | Today, Calendar, Messages, Team, Club |
| Statistician with no other role | Today, Calendar, Messages |
| Guest | Today, Calendar |
| Temporary helper, Studio with no other role, anyone waiting to join, and an athlete under 18 waiting for a parent or guardian | One screen, no tabs |

Everyone with tabs also has **Me & Help**, which opens from their name at the top of Today. Someone with
more than one role has the tabs of each, side by side: a coach who is also a parent has Team and
Family, and an admin who coaches has Team and Club. A role that is paused gives no tab. Calendar
and Messages go when the club switches those features off.

What each role can see and do:

| Feature                                | Athlete |     Guardian    |    Coach     |  Manager   |   Committee   |     Physio    |  Guest  |     Admin     |
| -------------------------------------- | :-----: | :-------------: | :----------: | :--------: | :-----------: | :-----------: | :-----: | :-----------: |
| To-do list and calendar                |    ✓    |        ✓        |      ✓       |     ✓      |       ✓       |       ✓       |    ✓    |       ✓       |
| Your own personal tasks                |    ✓    |        ✓        |      ✓       |     ✓      |       ✓       |       ✓       |    ✓    |       ✓       |
| Own daily streaks (when turned on)     |    ✓    |        ✓        |      ✓       |     ✓      |       ✓       |       ✓       |    ✓    |       ✓       |
| See events added for your squads and teams (when switched on) |    ✓    | Their athlete's |      ✓       |     ✓      |  If in one    |       ✓       |         |      All      |
| Add, change and cancel squad and team events (when switched on) |         |                 |  Own groups  | Own groups |               |               |         |  Any group    |
| Add events to a calendar kept in the app |         |                 |              |            |               |               |         |       ✓       |
| Suggest an event for a calendar kept in the app (where an admin allows it, for calendars you see) |         |                 |      ✓       |     ✓      |       ✓       |               |         | Answers them  |
| Turn on, copy, reset or turn off a calendar's phone link |         |                 |              |            |               |               |         |       ✓       |
| To-do notifications on your phone      |    ✓    |        ✓        |      ✓       |     ✓      |       ✓       |       ✓       |    ✓    |       ✓       |
| Choose which notifications you get (never the safety ones) |    ✓    |        ✓        |      ✓       |     ✓      |       ✓       |       ✓       |    ✓    |       ✓       |
| Message and chat group notifications on your phone |    ✓    | ✓, and for copies of their child's |      ✓       |     ✓      |       ✓       |       ✓*      |         |       ✓       |
| My squads and teams                    |    ✓    | If their child is in one |      ✓       |     ✓      |  If in one    |       ✓       | Heading only |   If in one   |
| Injury status beside an athlete's name in a squad or team |         |                 |  Own groups  | Own groups: Injured or Cleared only |               |  Own groups   |         |               |
| Read and archive messages and chat groups, mark read or unread |    ✓    |        ✓        |      ✓       |     ✓      |       ✓       |       ✓*      |         |       ✓       |
| Send messages, and archive what you sent | Captains† |                 |  Own groups  | Own groups |   Whole club  |               |         |     Anyone    |
| Chat groups (when switched on)         | Captains, and whole squad and team groups‖ | Read their athlete's whole squad and team groups; post for a child with no account‖ |      ✓‖      |     ✓‖     |  If added‖    |      ✓‖       |         | ✓, sets up groups and turns on whole squad and team groups‖ |
| Block and unblock someone in chat groups | Captains‖ |                 |      ✓‖      |     ✓‖     |  If added‖    |      ✓‖       |         |       ✓‖      |
| Follow up blocks in chat groups        |         |                 |              |            |               |               |         | ✓, and the safeguarding officers‖ |
| Answer a message's question            |    ✓    | Own, and for their athlete |      ✓       |     ✓      |       ✓       |       ✓       |         |       ✓       |
| See who answered a message's question  | Captains, their own† |   Their athlete's   |  Own groups  | Own groups | Their own |               |         |   Their own   |
| Answer a request to read a member's messages (for a concern) |         |                 |              |            |               |               |         |  If not involved‡‡ |
| Answer surveys                         |    ✓    | Own; see their athlete's |      ✓       |     ✓      |       ✓       |       ✓       |         |       ✓       |
| Team totals of a shared poll           |    ✓    | Their athlete's |      ✓       |     ✓      |  If sent one  |  If sent one  |         |  If sent one  |
| Send surveys and polls, see results    | Captains' polls† |                 |  Own groups  | Own groups |    Anyone     |               |         |    Anyone     |
| Daily check-in                         |    ✓    |                 |              |            |               |               |         |               |
| Log training sessions (minutes, effort) |    ✓    |                 |              |            |               |               |         |               |
| Game goals and reflections             |   Own   |  See athlete's  | Own athletes |            |               |               |         |               |
| An athlete's stats from a recorded game |         |                 | Own athletes, with Net Points |            |               |               |         |               |
| Team goals for a game                  | See, comment |       See       | Set, review, comment |            |               |               |         |               |
| Check-ins of others                    |         | Their athlete's | Own athletes |            | Averages only | Averages only |         | Averages only |
| Training sessions of others            |         | Their athlete's | Own athletes |            |               |               |         |               |
| Training load flags (when turned on)   | Own, gently | When a coach has talked with their athlete | Own athletes: flags, numbers, mark talked |            |               |               |         | Choose the flags |
| Report an injury                       |   Own   | Their athlete's |              |            |               |               |         |               |
| Log an injury when it happens          |         |                 | Own athletes | Own athletes |             |  Own athletes‡ |         |               |
| Add physio updates                     |   Own   | Their athlete's |              |            |               |  Own athletes‡ |         |               |
| See injuries                           |   Own   | Their athlete's | Own athletes |            |     All¶      |  Own athletes‡ |         |      All      |
| Set rehab exercises on an injury (when turned on) | Add an outside physio's | Add an outside physio's, for their athlete |              |            |               |  Own athletes‡ |         |               |
| See rehab exercises, and when they were done (when turned on) | Own; tick them off | Their athlete's; tick them off | Only that they're set |  | Only that they're set |  Own athletes‡ |         | Only that they're set |
| Sign off injury clearances             |         |                 | Endorse, not concussions◊ |            | Accept, send back, look over HQ's¶ |   Clear to play, asked or not‡    |         | Accept, send back, look over HQ's |
| See who opened injury documents        |   Own   | Their athlete's |              |            |               |               |         |       ✓       |
| Medical and emergency details          | Own; keep if 18 or over | Keep their athlete's | Own athletes‖ | Own athletes‖ |               | Own athletes‡‖ |         |               |
| Check medical details once a year      | Own, if 18 or over | Their athlete's |              |            | See who has (report), if checked |               |         | See who has (report) |
| Consent for a child's check-ins, injuries and stats on live streams |         |        ✓        |              |            |               |               |         |  See status   |
| Accept the code of conduct each season (if the club asks) | Own§ | Own, and their athlete's | Own | Own | Own | Own | | Own, see who has |
| Send in your own Working With Children Check |         |                 |     Own      |    Own     | Own, unless exempt |      Own      |         | Own, unless exempt; check and accept others' |
| Take attendance                        |         |                 |      ✓       |     ✓      |       ✓       |               |         |       ✓       |
| See athletes' attendance history       |         |                 |      ✓       |            |       ✓       |               |         |       ✓       |
| Review reported absences               | Report own | Report their athlete's | Own groups | Own groups |   See all    |               |         |    See all    |
| Session plans                          | Read shared |  Read their athlete's shared | Add, share, read shared |            |               |               |         | Add, read all, report |
| Vote and nominate in club awards       |    ✓    |                 |      ✓       |     ✓      |       ✓       |               |         |       ✓       |
| Set up awards and see results          |         |                 |              |            | See results once closed (report), if checked |               |         |       ✓       |
| Season KPIs (when turned on)           |   Own   |  See athlete's  | Own; set for own athletes, and assistants if head coach | Own | Set for coaches and managers |  |  | Set for coaches and managers, read athletes', set review dates |
| Community hours (when turned on)       | Own: see, log, change and withdraw | See and log their athlete's | Own athletes' totals; own hours too when the club gives them to coaches | Own athletes' totals; own hours too when the club gives them to managers | Approve or send back logs, read every athlete's (and member's) and the season report; never their own or their child's |  |  | As the committee, choose who they apply to (athletes, coaches and/or managers), set the target and extra hours, adjust hours by hand with a reason, and send a reminder to those with hours left |
| Community opportunities (with Community hours) | Sign up, join the waiting list of a full one and withdraw; under 18s ask, and a parent says yes | Say yes or no, sign up and withdraw for their athlete | See them; read who signed up and who is waiting when named as the club adult | See them; read who signed up and who is waiting when named as the club adult | Post, change and cancel, read who signed up and who is waiting, confirm who came; never their own or their child's |  |  | As the committee |
| Tours (when turned on)                 | Own touring team's roster; accept, do or hand back own tasks | Their athlete's tasks, as to-dos | Own touring team's roster and own tasks; a head coach brings athletes in | Run own touring team's roster: add tasks, give them out, reassign, skip a day |               | Own touring team's roster and own tasks |         | Set up tours and their touring teams, read every roster, bring athletes in |
| Playing up (when turned on)            |         |                 | Head coach: bring an athlete in for own team's game; told, or asked to release, when own athlete is brought in |            |               |               |         | Set each competition's moves, bring athletes in, answer asks nobody answered, confirm games played |
| The game day card (when turned on)     | Own team's | Their athlete's team's | Own teams': write the coaches' line, set what to wear, add the score | Own teams': set what to wear, add the score |               | Own teams', read only |         | Score and what to wear only; add the score |
| Celebration cards (when turned on)     | Christmas, New Year, own birthday | The same, and their child's birthday | Christmas, New Year, own birthday | Christmas, New Year, own birthday | Christmas, New Year, own birthday | Christmas, New Year, own birthday | Christmas, New Year, own birthday | Christmas, New Year, own birthday; turn them on |
| Tests and personal bests (when turned on) | Own goals and personal bests; add own 1 km or 2 km time for a coach to confirm | Their athlete's | Record results and set goals for own athletes |            |               |               |         | Choose the club's tests; see athletes' results |
| Club records (with Tests and records)  | If 18 or over |        ✓        |      ✓       |     ✓      |       ✓       |       ✓       |         |       ✓       |
| Club milestones (when turned on)       | The wall; 18 or over can leave it | The wall; say yes or no to their child's milestones showing |      ✓       |     ✓      |       ✓       |       ✓       |         | Approve each milestone before it shows |
| Complete integrity training            |   Own   | Own, and their athlete's |     Own      |    Own     |      Own      |      Own      |         |      Own      |
| Check training certificates            |         |                 |              |            |       ✓       |               |         |       ✓       |
| Set integrity training                 |         |                 |              |            |               |               |         |       ✓       |
| Governance reports as PDFs             |         |                 |              |            | Checks, medical details checks, training, attendance and award results, if checked; concerns register, if an officer |               |         |       ✓       |
| Import fixtures from PlayHQ            |         |                 |              |            |               |               |         |       ✓       |
| Preferred name                         |    ✓    |        ✓        |      ✓       |     ✓      |       ✓       |       ✓       |    ✓    |       ✓       |
| Title, such as President               |         |                 |              |            |       ✓       |               |         |       ✓       |
| Team title, set by the app             |         |                 |      ✓       |     ✓      |               |               |         |               |
| Club brand, features, options and record keeping |         |                 |              |            |               |               |         |       ✓       |
| Manage absence reasons                 |         |                 |              |            |               |               |         |       ✓       |
| Invite members (QR code and link)      |         |                 |              |            |               |               |         |       ✓       |
| Policy and conflict registers (when turned on) |  |                 | Declare conflicts; review policies they own | Review policies they own | Read both; declare conflicts; review policies they own | Review policies they own |  | Read and change both; record any review |
| Selections (when turned on) | In a round: see the criteria, the dates the club shares, and feedback the head coach shares with them, with any parts of their signed summary (no replies) | See them for their child under 18, with the same feedback at the same time | As a round's selector: read the other selectors' observations and add their own, never about their own child; write and sign their own summary of each athlete, and see the other selectors' signed summaries once theirs is signed; see the round's dates, with to-dos as they come close; see each athlete's own stats from games played in the round. The head coach can reopen a signed summary, writes and shares feedback for each athlete, and releases chosen parts of their signed summary to each athlete. Each selector can keep internal notes beside the criteria, read by the selectors once signed and the round's auditors, never released |  | Audit a round when an admin makes them its auditor: read every assessment in it, including internal notes, never their own child's, change nothing, and sign it off once it has finished |  | On a panel if an admin adds them, with a current check | Set criteria sets (with recommendations, who each is for, versions, archive or delete), open rounds (by phase and round, ahead of time, never two at once for the same athletes), choose each round's set, choose panels, choose each round's auditors, set the round's dates and mark them done, see who has signed their summaries and reopen one, see who was given feedback and when, and whose assessment was released and when (never the words), follow up what an auditor raises, build the audit report and the report for the committee; read assessments and summaries only if on the selectors |
| The admin's areas of the Club tab (members, safeguarding set-up, seasons, club set-up) and its search |         |                 |              |            |               |               |         |       ✓       |

‡‡ The Child Safety Officer or the Complaints Manager (or an admin acting in the post while nobody
named can act) asks; an admin who isn't the one asking, the
member it's about or the person the concern is about answers. Admins don't otherwise read
messages they didn't send or get (see [Reading a member's messages for a concern](#reading-a-members-messages-for-a-concern)).

† Athletes who are captains: club captains can message the whole club, and team captains and
vice captains their own team. Captains and vice captains can also send polls with choices to their
own team. Messages and polls from captains under 18 are copied to
their parents or guardians.

‖ Chat groups, when an admin switches them on: every squad's and team's coaches and managers, its
coaches and physios (with any Head Physio), each team's coaches and captains, and all managers get
groups automatically, and admins set up others for roles, squads and teams, or named people. An
admin can also turn on a group for everyone in a squad or team, its athletes included; the verified
parents and guardians of its under 18s read it (unless the admin leaves them out), and post in it
only for a child with no account of their own. Adults in a group talk back and forth. Members under 18 post only in their own squad's or team's groups
while a coach is in them, and read admins' groups; their parents or guardians see every
post. The group's coaches can hide a post. Anyone in a group can block someone whose posts they
don't want to see, except that an adult can't block a member under 18; admins, the Child Safety
Officer and the Complaints Manager are told and follow it up (see [Chat groups](#chat-groups) and
[Blocks in chat groups](#blocks-in-chat-groups)). If an admin switches on **Reactions**, members
react to posts with one of seven emoji or the club's own; groups with a member under 18 in them have none unless an
admin chooses otherwise. If an admin switches on **Files and photos**, members add photos and files
to posts, tap a photo to see it full screen and save photos and files; groups with a member under
18 in them have none unless an admin chooses otherwise.

\* Physios get messages sent to the Physio role and to the squads and teams they're in. They get
messages sent to everyone in the club only when an admin turns on **Physios get club messages** in
Club options.

§ Athletes under 18 don't accept it themselves: a verified parent or guardian accepts it for
them. Guests and temporary helpers aren't asked (temporary helpers
accept it when they join).

‡ A physio placed in squads or teams looks after the athletes in them. Only the Head Physio looks
after every athlete. A physio who isn't in any squad or team sees no athletes until an admin places
them or makes them Head Physio.

¶ Except athletes under 18 whose parents haven't given consent for injuries, whom only admins see.
Committee members see an under 18's injuries, and accept or send back their clearances, only with a
current Working With Children Check or a parent volunteer exemption. A club can choose which committee
members see injuries under **Injuries are seen by** in Safeguarding settings; the rest see none and
sign off none.

‖ For an athlete under 18, only once a parent or guardian has given consent for injuries and
health information. Each time a coach, manager or physio opens them it's recorded, and the athlete
(18 or over) or their parents see who did. Admins and the committee don't see them.

◊ Only a physio endorses a suspected concussion's clearance, and only a physio endorses any
clearance when an admin turns on **Only physios endorse clearances** in Safeguarding settings.

"Own groups" and "own athletes" mean the squads and teams you're listed in as a coach or manager.
Club awards are voted on by the roles, squads and teams each award names, so not every award is
open to everyone. Parents and guardians don't vote, unless they also hold another role, such as
coach, and then they vote in that role.

Integrity training applies to the roles, squads and teams an admin chooses for each course, so not
everyone has training to complete. A course limited to particular squads or teams never reaches
committee members, who aren't in a squad or team as committee; only courses for every group do.

Statisticians have no column of their own: on its own the role gives what every member has, plus
every match the club imports from PlayHQ in their calendar and messages to the Statistician role
(see [Statisticians](#statisticians)).

Studio has no column either. Studio on its own shows none of these but a preferred name: the app
is one screen, with no tabs, that says what the role is for, with **Raise a concern** and the Your details, Switch club and
Delete account links. Added to another role, it changes nothing in HQ (see [Studio](#studio)).

Temporary helpers see none of these but a preferred name. They aren't necessarily club members,
and they use the app only to complete onboarding: it is one screen, with no tabs, showing only the steps to be
cleared to help, **Raise a concern**, and the Your details, User guide, Switch club and Delete
account links (see [Temporary helpers](#temporary-helpers)).

Athletes under 18 waiting for a parent or guardian see none of these either. Until an admin links
a verified parent or guardian to them, the app is one screen showing only their **link code** to share
with a parent or guardian, the people who can help, **Raise a concern**, and the Sign out, Switch
club and Delete account links, with a User guide link once an admin has approved them (see [Ask to
join the club](#ask-to-join-the-club)).

Admins can turn off Messages, Calendar, Daily check-ins, Injuries, Attendance, Session plans,
Surveys, Captains' polls, Awards, Live streams, Game goals and Integrity training for the whole club in **Club features**, and turn on Squad and team events, which start off. Chat groups also start off, and are turned on in **Club setup › Chat groups**. A feature that's off disappears for every role.
A feature that's on can also be on for **pilot teams only**, to try it with one squad or team
first: it then shows for the people in the pilot squads and teams (and the teams of a pilot squad),
the parents and guardians of their athletes, admins and committee, and for nobody else (see
[Club features](#club-features)).
**Season KPIs**, **Community hours**, **Training load flags**, **Policy and conflict registers** and **Selection
assessments** work the other way: they're off unless an admin turns them on. Community hours lets athletes log the time they give
to the club and its community against a season's target (see [Community hours](#community-hours)). Training load flags give coaches prompts to talk with an
athlete from the sessions they log (see [Training load](#training-load)). Season KPIs are for a club that sets its coaches,
managers and athletes measures for the season (see [Season KPIs](#season-kpis)); the registers keep the club's policies with their owners and review
dates, and each season's conflict-of-interest declarations (see [Policy and conflict
registers](#policy-and-conflict-registers)); Selections lets a round's selectors build
up each athlete's assessment over a selection phase (see [Selections](#selections)).

<div style="page-break-before: always"></div>

## 2. Getting started

### Install the app

The club sends a link to install the app. On iPhone it comes through TestFlight. On Android the
club either adds your Google account to its test group in the Google Play Store, and sends a
link where you tap **Become a tester** and then install from the Play Store, or sends a link to
install the app directly. Use the Google account that's signed in to the Play Store on your
phone. The app is called FirstPass HQ, made by FirstPass. Its icon is the FirstPass 1P HQ mark on deep navy, and it opens on
the same mark. The first time, before it knows which club you're in, it asks for your club and then
shows the sign-in screen.
Once you pick your club and sign in it switches to your club's logo and colours and
remembers them. From then on, each time the app opens, the 1P HQ mark appears in the middle, then
rises to make room for your club's logo beneath it.

Inside the app the look is the club's own. The FirstPass HQ name and mark show on the app's icon
and the opening screen, and on Find your club before a club is picked, and nowhere else.

HQ also works on an iPad or an Android tablet, installed the same way. See [Using HQ on a
tablet](#using-hq-on-a-tablet).

<img src="user-guide/opening.png" width="210" alt="Opening screen: FirstPass 1P HQ mark with the club logo beneath, and the app's version and build at the foot">

#### Which version you have

The opening screen shows the app's version and build in small print at the foot, such as
**Version 1.0.0 (23) · Build 1542**, and so do Find your club, the sign-in screen and the foot of
**Me & Help** (or of your one screen, if you have no tabs yet). When the club has sent a fix over the air since you installed,
a second line names it, such as **Update 1a2b3c4d · 20 Nov 2026**. If something goes wrong, or the
club asks which version you're testing, read these lines out or send a screenshot of them.

- **Version 1.0.0 (23)** is the version in the app store and, in brackets, the store build.
- **Build 1542** is the build of the club's app code. It matches the "build 1542" on the guides and
  PDFs made from the same code.
- **Update** appears only while an over-the-air update is running, with when it was made.

### Find your club

FirstPass HQ is one app for several clubs, and each club keeps its own members and records separate
from every other club. So the first time it opens, the app asks for your **club code**, which
your club gives you, such as `BAYSIDE`. Type it in, check the club's name that appears, and tap
**Continue to Bayside Netball Club** (your own club's name). If the club gives you a QR code, scan it with your phone's camera instead, or open
the club's invite link: either one opens the app with the club already picked. The app remembers
your club after that and opens straight into it (if you add a second club, it asks which one each
time it opens, unless you tick **Remember my choice**; see [Belonging to more than one club](#belonging-to-more-than-one-club)). If the app
is already set up for a club and you open another club's link, it asks **Switch to (that club)?**
first; tap **Stay with** your club if you didn't expect it. A link for a club the app doesn't know
shows **Club not found**.

<img src="user-guide/club-code.png" width="210" alt="Find your club: the club code screen">

Builds made for app store review and for testers also know the code `DEMO`, the **Perth Pumpkins**, a made-up demo club. It holds sample people
only, kept apart from every real club, for app store reviewers and testers trying the app in
different roles. It's the one club that signs in with an email and password, which the club
gives each tester; every other club uses the buttons below. If you're joining a real club, use
its own code.

### Signing in

There are no passwords to remember: you sign in with an account you already have. The same
buttons are used whether you're new or coming back. (The demo club above is the one exception.)

- **On Android**, tap the white **Continue with Google** button, with Google's coloured **G**,
  and choose your Google account.
- **On iPhone or iPad**, you can also tap **Continue with Apple**, above the Google button, and
  confirm with Face ID, Touch ID or your passcode. Apple asks whether to share your email or
  **Hide My Email**. Either works.

**Use the same one every time.** If you sign in with Google on one phone and with Apple's
**Hide My Email** on another, the club sees two different people and you'd have to ask to join
twice. A member who joined with Apple can't sign in on an Android phone, so pick Google if you
might use one.

If you choose **Hide My Email**, the club sees a private Apple address instead of yours. That's
fine: the club matches you by your name and date of birth. You can also add your PlayHQ email on
the join form if you like (see [Ask to join the club](#ask-to-join-the-club)). The first time you
sign in with Apple, the app keeps the name Apple shares and fills it in on the join form for you.

If you picked the wrong club, tap **Change club** under the buttons.

<img src="user-guide/sign-in.png" width="210" alt="Sign-in screen on Android, with Continue with Google, and the app's version at the foot">

The picture shows the Android screen; on iPhone, Apple's white **Continue with Apple** button sits
above **Continue with Google**. The two buttons match: both white, the same size, each with its
company's logo beside the words.

### Belonging to more than one club

If you're in two clubs that both use FirstPass HQ, tap **Switch club** in **Me & Help** (at the
foot of the screen while you're waiting to join) and enter the other club's code. You ask to join each club separately, and each club only
sees what you do in that club. After that, **Switch club** lists **Your clubs**: tap one to go
straight back to it. The app stays signed in to each club, so switching doesn't need another
sign-in.

Once there's more than one club in **Your clubs**, the app opens on **Find your club** each time,
so you pick which club to go into, with the club you used last at the top. With just one club, it
goes straight into that club as before. Tapping a notification still opens the club it came from.

If you'd rather not be asked each time, turn on **Remember my choice** under **Your clubs** before
you tap a club: the app then opens straight into that club. To change clubs after that, tap
**Switch club** in **Me & Help**, as the note on the screen says. **Switch club** still shows the
list with **Remember my choice** on; pick another club with it on to remember that one instead, or
turn it off before you pick to be asked again each time. Removing the remembered club from the list
turns it off too.

Each club in the list shows its logo beside its name, so you can pick the right one at a glance.
The logo is the one the club's admin set in **Club brand**, as the app last saw it when you
were in that club, so it shows even without a connection. A club you haven't signed in to on this
phone yet, or one with no logo, shows its initials in a circle instead (such as **PP** for the
Perth Pumpkins).

<img src="user-guide/your-clubs.png" width="210" alt="Find your club: your clubs, each with its logo, Remember my choice turned on, the note about Switch club in Me & Help, and another club">

To take a club off the list, swipe it to the left and tap **Remove**. (With VoiceOver or
TalkBack, **Remove** is in the club's actions.) It only changes this phone: the app signs out of
that club here and forgets the logo it saved, and a note says so. Your membership and everything
at the club stay as they were. To add it back, enter its code under **Another club** and sign in
again.

<img src="user-guide/your-clubs-remove.png" width="210" alt="Your clubs with one club swiped left to show Remove">

### Ask to join the club

The first time you sign in, the app opens on one screen that asks you to request to join. Until
you're approved the app is this one screen; the tabs come once you're in. Tap **Request to join**.
The request is asked for in four or five short steps, one screen each, with a bar at the top
showing how far along you are. **Next** goes on, and says what's missing if a step isn't finished;
**Back** goes back with everything you typed kept. Nothing is sent until the last step.

1. **About you.** **Your name** is filled in from your Google account, or from the name Apple
   shared the first time you signed in with Apple; change it if it isn't the name the club knows.
   **Date of birth** (DD/MM/YYYY): everyone gives it, and it decides whether the club's rules for
   under 18s apply. For athletes, an admin checks it against PlayHQ or ID before approving them.
   You need to be 13 or over to join (see [Under 13](#under-13) below).
2. **Your role.** Tap the one that best describes you; each says what it means. An admin can add
   other roles later.
3. **What your role needs.** Only some roles have this step:
   - Athletes, coaches, managers and physios get **Your squad** (**Your team** in a club without
     squads) and pick it. Not sure yet? Leave it, and an admin places you. An athlete under 18
     also gives a **Parent or guardian's email**: the email their parent or guardian will sign in
     with. A parent or guardian needs to join the club in the app too. Once the child has sent
     their request, the app gives them a link code to share with that parent or guardian, and the
     app stays locked for the child until an admin links a verified parent or guardian to them.
   - Parents and guardians get **Your child**. They don't pick a squad: they follow their children
     into their squads and teams. Answer **Will your child use the app?** with **Yes, they'll ask
     to join** or **No, they won't use the app**. With Yes, enter **Your child's link code**: your
     child under 18 sees a 6-letter code, such as 7KQ-4MD, in their app once they've asked to
     join. Or leave it blank and enter it from the waiting screen later. With No, you give your
     child's name, date of birth and squad or team instead (see [A child who won't use the
     app](#a-child-who-wont-use-the-app)).
   - A **Temporary helper**, someone helping for a day or a short time, paid or unpaid, who isn't
     necessarily a club member, gets **Helping out**: what they'll help with, their first and last
     day, and how they're screened to work with children (see [Temporary
     helpers](#temporary-helpers)).
   - Committee members, statisticians, guests and Studio operators skip this step. Someone who
     runs the club's live streams in FirstPass Studio, and isn't otherwise a member, chooses
     **Studio**: the role says it only lets Studio read the club's game stats, and that they
     won't see the club's members, calendar or messages (see [Studio](#studio)).
4. **Confirm it's you.** **PlayHQ email**: only if you registered with PlayHQ using a different
   email to the account you signed in with; otherwise leave it and tap **Next**. If you signed in
   with Apple and chose **Hide My Email**, it's optional: the step says adding it helps an admin
   confirm who you are, and without it they use your name and date of birth. Parents and guardians
   must enter the email they used to register their athlete, so the club can confirm who they
   are. An admin must verify a guardian before approving them or linking them to a child.
   **Club password**: if the club has set one, ask a club admin for it. Five wrong tries in a row
   lock you out of asking for 15 minutes.
5. **Check and send.** The screen reads back what you entered. The club's policies are linked
   above **Send request**: by joining you agree to them. For an athlete, a note explains what the
   club keeps about athletes under 18 and who sees it. Tap **Send request**.

A parent or guardian who entered a code that didn't work is told so: the request is still sent,
and they can enter the code again from the waiting screen. If the club refuses the request, for
example for a wrong club password, the last step says why; go **Back** to fix it and send again.

#### Under 13

FirstPass HQ is for members aged 13 and over this year. If the date of birth makes you under 13
today, the first step goes no further, before you choose a role, and says: "FirstPass HQ is for
members aged 13 and over. If you're a parent or guardian, enter your own date of birth." Nothing
you typed is saved by the club. You can join from your 13th birthday.

- **A parent or guardian who typed their child's date of birth**: your name stays as you typed
  it. Change the date to your own and tap **Next**.
- **A child under 13**: tap **Not joining? Delete account** under the message to remove the
  sign-in you just made (see [Deleting your account](#deleting-your-account)). Until then it's an
  empty account that sees nothing.

The club checks too, on the same day: the club's, which starts at midnight in the club's time
zone (see [Club options](#club-options)). So on your 13th birthday you can join from midnight,
club time.

<img src="user-guide/new-member-home.png" width="210" alt="The first screen, before asking to join">
<img src="user-guide/join.png" width="210" alt="Request to join, step 1 of 4, About you: your name and date of birth, then Next">
<img src="user-guide/join-role.png" width="210" alt="Step 2, Your role: each role with a line saying what it means">
<img src="user-guide/join-under-18.png" width="210" alt="Step 3 for an athlete under 18, Your squad: the squad and a parent or guardian's email">
<img src="user-guide/join-guardian.png" width="210" alt="Step 3 for a guardian, Your child: whether the child will use the app, and the child's link code">
<img src="user-guide/join-hidden-email.png" width="210" alt="Confirm it's you after signing in with Apple and Hide My Email: the PlayHQ email is optional, and the step says how it helps">
<img src="user-guide/join-send.png" width="210" alt="The last step, Check and send: the request read back, then Send request">
<img src="user-guide/join-under-13.png" width="210" alt="A date of birth under 13 on the first step: it goes no further, says the app is for members aged 13 and over and links to Delete account">

#### Setting up a new club

A brand-new club has no admin to approve anyone, so FirstPass gives the person setting the club
up a one-time **setup code**. While the club has no admin and a code is waiting, the first step
of **Request to join** shows **Setting up this club?** under your name and date of birth. Enter your name and the 12-character code,
such as 7KQ4-MD2P-XY9Z, and tap **Become the club's admin**. You're an approved admin straight
away, and the app opens **Set up your club**: the list of what a new club needs, in order (see
[Set up your club](#set-up-your-club)). The admin's areas are in the **Club** tab, and you approve everyone else from **People > Members** there, including
other admins.

The code works once, lasts 7 days unless FirstPass says otherwise, and stops working the moment
the club has an admin. After that the box is gone and nobody can become an admin with a code:
admin is only ever granted by an admin. Five wrong codes in an hour and the app asks you to wait
before trying again. If your code has run out, ask FirstPass for a new one. Everyone else ignores
the box and asks to join as usual.

<img src="user-guide/join-first-admin.png" width="210" alt="The first step of Request to join in a new club with no admin: Setting up this club?, with a setup code typed in and Become the club's admin">

### Wait for approval

An admin checks your request against the club's PlayHQ registrations, sets your role and adds you
to your squad. Pull down on the waiting screen to check again, or tap **Edit request** to change
what you sent.

On an installed app, your phone asks whether the app may send notifications while you wait: tap
**Allow**, and you get one notification, **You're approved**, when an admin approves you. Tap it to
open the app; if the app is already open on the waiting screen, it opens up by itself. Approved
between 8 pm and 7 am club time, the notification arrives at 7 am, unless you've opened the app by
then. An athlete under 18 is told once their parent or guardian is linked and verified, because
that's when the app opens up for them. Nothing else is sent to you until you're approved.

If the admin can't match you to a registration, they may ask you for the **6-digit code** shown on
your waiting screen. The code proves who you are, so the admin needs to get it from you in person or
over a channel they already trust. Only ever give it to a club admin, and never share it with
anyone else.

**Athletes under 18: your link code.** An athlete under 18 also sees **Waiting for your parent or
guardian**, with their **link code**, such as 7KQ-4MD, and the people they can talk to if anything
worries them: the club's Child Safety Officer and Complaints Manager, the governing body and
helplines. Tap **Share code** to send your parent or guardian a message with the code and how to
use it, or **Copy code**. They sign in, ask to join as a parent or guardian and enter it. Each code
works once, for 7 days; **Make a new code** gives you a new one and stops the old one working, and
a new code is made by itself when the old one runs out. Once a parent or guardian has entered it,
the card says so. Only share it with your parent or guardian.

Until an admin approves you and links a verified parent or guardian to you, the app is locked: it
shows only your link code, the people who can help, **Raise a concern**, and **Sign out**, **Switch
club** and **Delete account**. That stays true after an admin approves you, and again later if your
last verified parent or guardian leaves the club or is unlinked: you get a new code to share. Once
you're approved, a **User guide** link opens the athletes' guide (see [The user
guides](#the-user-guides)). The app opens as soon as a verified parent or guardian is linked, or on
your 18th birthday.

**Parents and guardians: your child's code.** While you wait, the waiting screen has **Enter your
child's code**. Type the code from your child's app and tap **Enter code**. The card then lists
each child whose code you've entered, until an admin links you. After five wrong codes in an hour,
you have to wait before trying again. An admin verifies who you are, checks you're the child's
parent or guardian and approves you once your child is approved, and approving you links you to
the child whose code you entered.

If your request isn't approved, the screen says why and you can tap **Request again** after
fixing your details.

<img src="user-guide/waiting-for-approval.png" width="210" alt="Waiting for approval with a verification code">
<img src="user-guide/waiting-under-18.png" width="210" alt="An athlete under 18 waiting for approval, with their link code to share with a parent or guardian">
<img src="user-guide/locked-child.png" width="210" alt="An approved athlete under 18 with no verified parent or guardian linked yet: only their link code, who can help and the links to leave">
<img src="user-guide/guardian-enter-code.png" width="210" alt="A parent waiting for approval, who has entered their child's code">
<img src="user-guide/not-approved.png" width="210" alt="Request not approved, with the reason">

<div style="page-break-before: always"></div>

## 3. Things everyone can do

### The tabs

Once you're approved, the app has a row of tabs along the bottom (down the left side on a tablet).
Everyone has **Today**. The others depend on your role and what the club has switched on:

| Tab | What's in it | Who has it |
| --- | --- | --- |
| **Today** | What's next on your calendar and what needs you | Everyone |
| **Calendar** | Your calendars (see [Calendar](#calendar)) | Everyone, when the club uses the calendar |
| **Messages** | Your inbox, what you've sent and your chat groups, with the number of unread messages on the tab | Everyone who gets messages (not guests), when the club uses messages |
| **Team** | Your squads and teams, and the work of looking after them | Athletes, coaches, managers and physios |
| **Family** | Your children, with the number of changes since you last looked on the tab | Parents and guardians |
| **Club** | Running the club, in areas, with the number of things waiting for you on the tab | Committee members and admins |

If you have more than one of Team, Family and Club, such as an admin who coaches or a coach who
is also a parent, each has its own button in the row, so you go between them in one tap and see
each one's count.

**Me & Help** has your own things, safety, help and your account. It has no button in the row: tap your
name at the top of **Today**, with your picture or initials before it, to open it, and **‹ Today** at the
top of Me & Help to go back.

- **Raise a concern** is at the top right of every tab, for anyone signed in (see [Raising a
  concern](#raising-a-concern)).
- Opening something from a tab, such as a message, an event or an injury, covers the tabs until
  you go back.
- Pull down on any tab and most lists to refresh them.
- People with one job to do have one screen and no tabs: someone waiting to join, an athlete
  under 18 waiting for a parent or guardian, a temporary helper, and someone whose only role is
  Studio. That screen has **Raise a concern** and the Sign out, Switch club and Delete account
  links at its foot, with Your details for everyone but the athlete under 18.

<img src="user-guide/today-athlete.png" width="210" alt="An athlete's Today: the next event, one thing that needs them, and later this week, with the tabs along the bottom">
<img src="user-guide/team-coach.png" width="210" alt="A coach's Team tab: Check-ins, Attendance and Injuries as tiles that lead with their number, Surveys, then their team and its people">
<img src="user-guide/me-athlete.png" width="210" alt="An athlete's Me & Help: Your details, Notifications, Your picture, Daily check-in and Your tasks">

#### Today

Today is where the app opens. It answers two questions: what's next, and what needs you. From
the top:

- **The club's logo, the date and Raise a concern.**
- **Hi, and your name**, with your roles and any titles under it (see [Your preferred
  name](#your-preferred-name)). Your picture or initials before it and the arrow after it say it opens
  **Me & Help**: tap anywhere on it for your own things, Help and your account.
- **Anything that can't wait.** A notice when one of your roles is paused or about to pause, with
  **Add your card**; **Confirm who you are**, with your 6-digit code, for a parent or guardian not
  yet verified; and, for the people who handle concerns, the **Safeguarding** panel: the concerns
  register's three counts, then every piece of safeguarding work that is waiting, most pressing
  first (a new concern, a concern with nothing recorded for too long, a request to read messages,
  a block in a chat group, athletes flagged again and again, a child's training load). It shows
  counts and references only, never what a concern says. Tap its heading for the register, or a
  line for that piece of work. With nothing waiting it says so in one line. This work isn't
  repeated under **Needs you** (see [The concerns register](#the-concerns-register)).
- **Holidays and tours**: a small card above Next up, with each holiday or tour that is on now
  or starts within the week, and which day of it this is ("Day 3 of 10 · until Sun 24 Jan") or
  when it starts ("Starts tomorrow · to Fri 8 Jan"). Holidays come from a calendar an admin has
  marked as a **Holiday calendar** (see [Calendars](#calendars)); tours are your team's tours
  (see [Tours](#tours)). Tap one to open it. They stay on the Calendar as usual, but never take
  Next up's place or show in the list under it, so a two-week school break doesn't hide the
  training that's still on.
- **Next up**: the next event on your calendars that hasn't finished, with when it is (Now, Today,
  Tonight, Tomorrow, or its day), its start time, name and place. Tap it to open the event. With
  nothing ahead it says "Nothing on the calendar yet." It shows when the club uses the calendar.
  Under it, on the day, its coaches and managers have **Take attendance**. To say you or your child
  can't make it, tap the card: **Can't make it** is on the session's page (see [A session's
  page](#a-sessions-page)), with its plan and check-ins.
  Events on at the same time, or starting the moment it finishes, are listed with it under the
  card, marked **Same time** or **Straight after**, so two sessions at once or a game straight
  after warm-up show together. An all-day event on that day is listed there too, marked **All
  day**, under the session rather than in its place. Up to three events show here; any more move
  to the list below.
- **The game day card**, on the day of one of your team's PlayHQ games, when the club has
  **Game day card** on: it takes Next up's place until the game is over (see [The game day
  card](#the-game-day-card)).
- **Celebration cards**, above Next up on Christmas Day, New Year's Day and your birthday, when the club
  has **Celebration cards** on. With more than one, or a game day card too, swipe through them (see
  [Celebration cards](#celebration-cards)).
- **Needs you**: your to-do list, with how many things are on it. These are things you need to
  do, such as your daily check-in, the code of conduct to accept, an
  award vote, integrity training due, goals to set or reflect on for a game, an injury past its
  expected return date, an injury a coach, manager or physio logged for you or your child, today's rehab exercises (when your club uses them), a KPI review to confirm or, for coaches, physios and the committee, an
  injury clearance to sign off, and, for coaches and managers, new or changed absences to review.
  Tap an item to go straight to it: a to-do about a member opens that member's page at the job
  (see [Admins](#10-admins)). Each item disappears once it's done. When there's nothing,
  it says "You're set for today. Nothing needs you right now." Your own [personal
  tasks](#your-own-tasks) are in the same list, marked **Personal**.
  Anything overdue has a **red circle with !**, a red **Overdue** label and a red bar down its
  left edge, and moves to the top of the list. Anything due today or in the next 3 days has an
  **amber triangle with !**, an amber **Due soon** label and an amber bar, and comes next. This
  covers every to-do with a due date: your own tasks, integrity training, KPI reviews you write, game
  goals (due on game day) and an injury past its expected return date. For admins, Working With
  Children Checks work the same way (see [Admins](#10-admins)).
  A list of six or more with warnings in it is split in two: **Now**, for anything urgent, overdue
  or due soon, and **When you can**, for the rest.
  A new concern is more urgent than anything else: for the Child Safety Officer, the Complaints
  Manager and admins, **Look at N new concerns** has the red circle, a red **Urgent** label and the
  red bar, and always sits at the very top, above anything overdue (see [The concerns
  register](#the-concerns-register)).
- **Your own daily actions** for today, when the club has **Daily streaks** on, each with its streak
  (see [Daily streaks](#daily-streaks)).
- **+ Add a task** and **Your tasks**, under the list (see [Your own tasks](#your-own-tasks)).
- **Later this week**: up to four more events from the next 7 days. It's called **Later today**
  when they're all on today (the club's day, in its time zone). When the week has nothing
  else, **Coming up** shows the next two instead. Tap **Full calendar** to see them all.

<img src="user-guide/today-next-up.png" width="210" alt="An athlete's Today with training under Next up">
<img src="user-guide/today-next-up-coach.png" width="210" alt="A coach's Today on the day of training, with Take attendance under Next up">
<img src="user-guide/today-next-up-parent.png" width="210" alt="A parent's Today with their children's training under Next up">
<img src="user-guide/today-up-next-together.png" width="210" alt="An athlete's Today with Tuesday training under Next up, and a strength session at the same time and a squad meeting straight after listed with it">
<img src="user-guide/today-holidays-tours.png" width="210" alt="An athlete's Today with the Holidays and tours card above Next up: the school holidays on day 3 of 10, and a tour starting on Friday">

While a selection round is running, **Selections** (for the round's selectors),
**Selection audits** (for a committee member an admin has made its auditor) or **Selection** (for
an athlete in the round and their parents) also sits on Today, just above Needs you.

#### The game day card

On the day of a PlayHQ game, the **game day card** leads Today for the team's athletes, their
parents and guardians, and its coaches, managers and physios. It shows only when an admin has
turned on **Game day card** in [Club features](#club-features) (it starts off, and can be on for
pilot teams only). A bye or a cancelled game has no card. With two games in a day it shows the
next one, then the last once both are over. If something else on your calendar comes before the
game, Next up shows it under the card.

**Before the game** the card shows how long until the start (or **Today** and "Start time to be
confirmed" while PlayHQ has no time), the opponent, the round and whether it's home or away, the
venue and court with **Directions**, and **Arrive by**, the start of the team's warm-up or meeting
in its calendar in the two hours before the game. Under that are **Wear:**, the team's kit, and a
line from the coaches, such as "Tight defence, quick hands.", with who wrote it. Tap the opponent
to open the game. The team's coaches and managers keep **Take attendance** under the card; **Can't
make it** is on the game's own page. Once the game starts it says **On now**.

**After the game** it says **Full time** and shows the score, such as "Won 48–41", with where it
came from: PlayHQ's result when PlayHQ has one, otherwise the score the team's coach, manager or an
admin added, with their name. Until then it says **No score yet**. Athletes, their parents and
coaches also see how the team went on each team goal and the coaches' review (see [Team
goals](#team-goals)); managers and physios don't, as on the team's goals.

**Changing the card.** The team's coaches and managers (with a current check) and admins see
**Edit game day** (or **Add the score**) on the card, and **Game day card** on the game's page in
the calendar:

- **Your line to the team**: coaches only, up to 120 characters. It goes one way: nobody can reply
  to it, react to it or comment on it. **Take the line away** removes it.
- **What to wear**: coaches and managers. Save it for this game, or turn on **The team's usual kit,
  for every game** to set the team's kit for every game. A game's own kit wins over the usual one,
  and clearing it goes back to the usual kit.
- **The score**: coaches, managers and admins, once the game has started, and only while PlayHQ
  has no score. Enter both scores, as numbers from 0 to 300. **Take the score away** clears it.
  PlayHQ's score always wins once it has one.

Admins who aren't on the team don't get the card on Today and never see the coaches' line or the
team goals: they add or correct a score from the game's page in the calendar.

<img src="user-guide/game-day-card.png" width="210" alt="An athlete's Today on game day: 2h 15m to the 12:15 PM start against Comets, Arrive by 11:00 AM, the venue with Directions, what to wear and the head coach's line">
<img src="user-guide/game-day-card-after.png" width="210" alt="The card at full time: Won 48–41, score from PlayHQ, and the team goals marked Achieved, Partly and Not yet with the coaches' review">
<img src="user-guide/game-day-edit.png" width="210" alt="A head coach changing the card: their line to the team, what to wear with the usual kit switch, and the two scores to add">

#### Celebration cards

When an admin has turned on **Celebration cards** in [Club features](#club-features) (it starts
off, and can be on for pilot teams only), Today has a picture card for:

- **Christmas Day**: says Merry Christmas.
- **New Year's Day**: says Happy New Year.
- **Your birthday**, on the day. Only you see it. A verified parent or guardian also gets a card on
  their own Today on their child's birthday, until the child turns 18.

Nobody else is told it's your birthday, and no card says how old anyone is. If you were born on 29
February, your card shows on 1 March in other years. The days are the club's days, in its time zone.

**Birthday notification.** On an installed app, your phone also says happy birthday at 9 am on the day. A
verified parent or guardian's phone says there's a birthday in the family, without the child's name,
because notifications can show on a locked phone. Nobody else is told. To stop it, turn off **Birthdays**
under [Notifications](#choosing-your-notifications). Christmas and New Year send no notification.

**More than one card?** They sit side by side: the game day card first, then birthdays, then
Christmas or New Year. Swipe across, or tap a dot under them. They never move on their own. There's
nothing to like, answer or share on them.

<img src="user-guide/celebration-christmas.png" width="210" alt="Today on Christmas Day: a Merry Christmas picture, and Have a great day, Alex, from everyone at Bayside Netball Club, above Next up">
<img src="user-guide/celebration-new-year.png" width="210" alt="Today on New Year's Day: a Happy New Year picture, and Here's to a great 2027, Alex">
<img src="user-guide/celebration-birthday.png" width="210" alt="Today on a birthday: a Happy Birthday picture, and Have a great day, Alex">
<img src="user-guide/celebration-cards-game.png" width="210" alt="Today on a game day that is also the athlete's birthday: the game day card with the edge of the next card showing and two dots under them">
<img src="user-guide/celebration-cards-swipe.png" width="210" alt="The same Today swiped to the second card: the Happy Birthday picture, taller to match">

#### Team, Family and Club

Each holds the cards for that part of what you do. A number in the club's colour on a card means
something new or waiting for you. Under a card's name, one short line says where things stand,
such as "9 of 12 checked in today" or "At 11 of 12 sessions in 4 weeks". A line in bold with a
**!** in a circle beside it needs you, and a green tick means done. Neither uses the club's
colour, which is kept for buttons, links and the tab you're on, so what needs you looks the same
in every club and is never mistaken for a link. Everything you can type in or tap has a thin line
round it, or is filled in, in every club's colours.

Every screen uses the same sizes: the largest words name the screen or the person it's about, the
next size heads each part of it, and the one below names a card or a row. Things of one kind, such
as members or reports, sit in one card with a thin line between them, and an arrow at the right
means a row opens. A screen reader (VoiceOver or TalkBack) can jump from one part's heading to the
next.

The same goes for the lists and pages a card opens. A line in bold with the **!** in a circle is
something to sort out or look at, such as "Waiting for your sign-off" on an injury, "Stood down"
under a member's name, a concern nobody has picked up yet or an athlete flagged at check-in. A
green tick, or green words such as **Present**, means done or fine. Anything else is plain.

- **Team**, for coaches, managers and physios, starts with up to three tiles that lead with the
  number that matters: **Check-ins** ("10/12 checked in today", and how many are flagged),
  **Attendance** ("88% at sessions in 4 weeks", and any new or changed absences) and **Injuries**
  ("2 current injuries", and how many are waiting for you). A coach has them in that order, a
  physio has Injuries first, and a manager has Attendance first. Each tile opens the screen its
  card always opened, and only shows a number you could already see there: a manager's tiles say
  what they open, because managers take attendance and log injuries but don't see the records.
  At large text sizes the tiles stack one under another. Then come **Session plans**, **Surveys**
  (to send one and see results), **Season KPIs** (for the people they set them for) and **Community
  hours** (your athletes' totals, when the club uses them), and while
  you're a selector for a selection round, **Selections**, which is on Today as well.
- **Team** ends with **My squads and teams** (**My teams** in a club without squads). If you're
  in more than one, tap its name to switch; when you're in a squad and a team the names say which
  is which, such as "20 & Under · Team" and "20 & Under · Squad". Under the name is a short list of
  what you can do there, each one tap away: a team's [game goals](#game-goals) for its athletes
  and coaches, **Medical and emergency details** for its coaches, managers and physios, and
  **Choose captains** for its coaches. Then comes everyone in it, once: athletes first, then
  coaches, managers and physios, each with their position
  (see [Squads and teams](#squads-and-teams)). There is no second page to open. For athletes, the
  tab starts with their own **My attendance** and **Injuries** cards and, when the club uses them,
  **Community hours** and their own **Season KPIs**, with **Awards** only while a vote or
  nomination is open to them, with **Session plans** once a coach has shared one and **Surveys** for
  captains to send a poll, then **My squads and teams**. A coach or manager who also plays, or who
  has community hours, Season KPIs or an award vote of their own, finds theirs here too, in the
  one card.
- **Family** starts with one card for each of your children. The card says how that
  child is going (what's next, sessions, days checked in, injuries) and what needs you (a consent
  to give, a current injury, medical details to add or check, changes since you last looked), and
  opens the child's own page, which has **Attendance**, **Game goals**,
  **Check-ins**, **Injuries**, **Community hours** (when the club uses them), **Consent**,
  **Medical and emergency**, **What's changed** and **Who has viewed their records** for that
  child, always in that order. Under the children come
  **Injuries**, plus **Session plans**, **Season KPIs** and **Selection** when there's something
  in them, and **Community hours** when the club uses them, then **My squads and teams**, and **Add another child** at the end (see
  [Parents and guardians](#5-parents-and-guardians)). **My squads and teams** shows once your child
  is in one.
- **Club** groups what you look after into up to five areas, each a row that names what's inside
  and opens where it is when you tap it (tap again to close it):
  **People** (**Check-ins** (the club's averages), **Attendance**, **Injuries** and **Surveys**),
  **Safety and conduct** (**Concerns**, for the people who handle them, and **Integrity
  training**), **Season** (**Session plans** once one is shared with you, **Season KPIs**, **Community hours**,
  **Selections** while you're a selector for a round and **Selection audits** while you
  audit one) and **Reports and registers**
  (**Reports**, for committee members with a current check, and **Registers**). Admins have more
  in each area, and a fifth, **Club setup** (see [The Club tab for admins](#the-club-tab-for-admins)).
  An area shows only what you have: one with a single thing in it shows that thing in its place,
  and if you have five things or fewer they're simply listed, with no areas. A number on an
  area's row counts what's waiting for you inside it, and whatever is waiting shows under the row
  without opening it; the **Club** tab's button carries the total. Committee members and admins
  see **My squads and teams** only when they're in a squad or team, for example as a coach too,
  and then it's in their Team tab.

#### Me & Help

Me & Help holds your own things, whatever your role:

- **Your details** (see [Your preferred name](#your-preferred-name)), **Notifications** (see
  [Choosing your notifications](#choosing-your-notifications)) and **Your picture** (see [Your
  picture](#your-picture)).
- **Your own cards**: **Daily check-in** for athletes, **Surveys** when you have one to answer
  or have answered one, your own **Integrity training**, and **Selection** while your squad or
  team is in a selection round. An athlete's **My attendance**, **Injuries** and **Community
  hours**, and your own **Season KPIs** and **Awards** (while a vote is open to you) are in the
  **Team** tab, with your squad or team. Someone with no Team tab, such as a committee member who
  votes, finds **Awards** and their own **Season KPIs** here.
- **Your tasks** (see [Your own tasks](#your-own-tasks)).
- **Safety**: **Raise a concern with the club**, then a **Call 000** button for when a child is in
  danger now, the club's safeguarding contacts and the helplines, each number a tap to call.
- **Help**, one row that opens **Video tutorials** first (see [Video
  tutorials](#video-tutorials)), then the user guide for each of your roles and, if you're 18 or
  over, **Ask an AI assistant** (see [The user guides](#the-user-guides)).
- **My account** (how you sign in, and deleting your account), then **Switch club** and
  **Sign out**. Signing out is for this phone only: you stay signed in on any other phone or tablet,
  and in FirstPass Vantage and Vision.

Someone with no Team, Family or Club tab, such as a guest, finds **My squads and teams** here too.

<img src="user-guide/me-safety.png" width="210" alt="The end of Me & Help: Safety, with Raise a concern with the club, a Call 000 button and the helplines, then Help, My account, Switch club and Sign out">

### The user guides

There's a user guide for each role: athletes, parents and guardians, coaches, managers,
physios, statisticians, committee members, admins, temporary helpers and guests. Each has getting
started, what everyone can do, that role's own part and the child-safety parts written for that
role.

- **Where**: **Help** in **Me & Help** has a row for each role you hold, such as
  **Guide for coaches**. A coach who is also a parent has two. If your roles are paused, the cards
  are still for the roles you hold. A guest has the **Guide for guests**.
- **Opening one**: tap the card. The guide opens in your phone's browser as a page made for
  reading on a phone: the text is at your phone's own reading size, each topic is folded under its
  heading until you tap it, **Search this guide** finds the topics that mention a word, and a
  screen opens full size when you tap it. It needs the internet.
- **To print or keep**: at the foot of the page, **Print version (PDF)** opens the same guide as
  a PDF, laid out for paper, which you can save or print.
- **Ask an AI assistant**: if you're 18 or over, Help also has **Ask an AI assistant**. Tap **Copy
  the AI-ready guide for (your role)** and the app copies the AI-ready version: the guide's words
  as plain text, with each screen replaced by a line saying what it shows. When it says **Copied**,
  open an AI assistant you use, paste it into a new chat, and ask how to do something in the app.
  It needs the internet. The guide has made-up people only; keep real names and details out of
  your questions, and check an answer against the app. The guide's page has the same thing under
  **Ask an AI assistant** at its foot: **Copy the guide**, and **Share the guide**, which sends it
  as a file to an assistant's app or to yourself. Members under 18 aren't shown the tip in the app.
- **The same for every club**: the guides show FirstPass HQ's own colours and a made-up club,
  Bayside Netball Club, so your app looks a little different: it has your club's name, logo and
  colours. The screens and steps are the same.
- **Always the latest**: the guides are replaced when new ones are made, so the card always opens
  the current guide. The foot of the page, and the PDF's cover, say which build of the app it
  describes (see [Which version you have](#which-version-you-have)).
- **With no tabs**: a temporary helper, and an athlete under 18 who is approved but waiting for a
  parent or guardian, have a **User guide** link at the foot of their one screen.
- **On the web**: every guide is also listed at **firstpass-hq.expo.app/guides**, for anyone, with
  no sign-in.

Every person in the guides is made up, and opening one tells nobody at the club: the app sends
nothing about you with it, and records nothing.

<img src="user-guide/me-help.png" width="210" alt="Help in Me & Help for a coach who is also a parent: a guide for each of their roles, then Ask an AI assistant, which copies the AI-ready version of each">

### Video tutorials

Short videos that each walk through one job from start to finish, with made-up people, such as
**Reporting an injury, through to clearance**: how an athlete or parent reports an injury, the
physio confirms it, the coach follows it and the athlete is cleared to play. Athletes and parents
also get **Injured? How it works**, a two-minute version just for them. Everyone gets five more on
the basics: your to-do list and your own tasks, your Inbox (not for guests, who get no messages),
notifications and your details, raising a concern, and belonging to more than one club and
deleting your account. Coaches, managers, physios, committee members and statisticians get two
under **For staff and volunteers**: your own Working With Children Check, and integrity training,
the code of conduct and conflicts of interest. Coaches also get
sixteen, one for each job in running a named team once the squad phase is complete: their team
after selections, adding team events, taking attendance, absences and attendance records, session
plans, athletes' check-ins, training load, messages, chat groups, surveys and polls, choosing
captains, game goals, match awards and live stats, injuries, medical and emergency details, and
season KPIs. Athletes get fifteen: getting started, Today and the tabs, the daily check-in, logging
training, absences and attendance, the calendar, messages and chat groups, surveys and polls, game
goals, session plans, season KPIs, medical and emergency details, club awards, integrity training
and the code of conduct, and getting help. Captains, vice captains and club captains also get
**Being a captain**. Managers get ten: their role, adding team events, taking attendance, absences
and past sessions, messages and chat groups, surveys and polls, logging an injury, medical and
emergency details, their season KPIs, and awards and live stats. Parents and guardians get
thirteen: getting started, the Family tab, giving consent, absences and attendance, messages, the
calendar, check-ins and training load, their child's medical details, who has viewed and what's
changed, game goals, plans and KPIs, a child who won't use the app, raising a concern, and the code of
conduct, training certificates and surveys for their child.
Physios get ten: their role, confirming a new injury, adding a physio update, logging an injury,
clear to play, concussion, wellbeing flags, check-in averages, medical and emergency details, and
messages and chat groups. The Head Physio also gets three: being Head Physio, the clearance
backstop after selections, and every athlete's flags, details and coaches and physios groups.
Child Safety Officers get ten: their role and the Safeguarding panel, opening a concern, who a
concern is about, concern clocks and escalation, wellbeing flags, training load patterns, reading
messages for a concern, following up a block, sharing the post, and the child safety protections in
HQ. Complaints Managers get seven: their role, opening a concern, who a concern is about, concern
clocks and escalation, reading messages for a concern, following up a block, and sharing the post.
WWC Registration Officers get five: their role, the Working With Children Checks report, checking
and registering a card, Screening Unit notices and stand-downs, and helping members with their
checks. Statisticians get one on their role, and guests one on what a guest sees and can do.
The committee gets ten: their role, messages to the club, surveys, check-in averages, accepting
clearances, checking training certificates, attendance, Season KPIs for coaches and managers,
reports and registers, and the committee calendar.
Admins get nineteen: their role, setting up the club, club features and options, approving
members, verifying parents and guardians, Working With Children Checks, stand-downs and Screening
Unit notices, a member's page, squads, teams and seasons, calendars and fixtures, messages and chat
groups, awards, integrity training and KPI reviews, safeguarding settings, answering requests to
read messages, reports and registers, record keeping, guests, temporary helpers and
statisticians, and the injury and conduct settings.
Everyone also gets one on getting help: Help, the guides and these videos (opening, searching and
printing a guide, asking an AI assistant and the playlists). Each audience gets one on the child safety protections written for it: parents and
guardians get how HQ keeps your child safe (nobody under 13 signs in, being verified and linked,
copies of messages and who has viewed) and injury photos and documents; athletes get how HQ keeps
you safe, for under 18s; coaches, managers, physios, committee members and statisticians get keeping
children safe as staff; and the committee gets child safety for the committee and who sees what,
and your club's data. Statisticians also get recording a game in Vantage, and admins two more:
session plans for admins and the injury report.
The newer features have their own videos, shown on real screens from the app, each only while
the club has its feature on. Everyone but guests and temporary helpers gets **The club milestones
wall**. Athletes get four more: the game day card, their tests and personal bests, logging
community hours, and community opportunities. Parents and guardians get four: game day for
parents, their child's milestones, their child's tests, and their child's community hours.
Coaches get three: their team's game day card, recording tests and setting goals, and their
athletes' community hours. Managers get two: game day kit and the score, and their athletes'
community hours. The committee gets three: approving community hours, posting community
opportunities (with the waiting list), and the community hours season report. Admins get six:
turning on the new features, approving milestones, the club's tests, the community hours target,
extra hours and adjusting hours by hand, reminding athletes to log hours, and club records (while **Club records** is on).
Tours, playing up and award nominations have videos too, each only while its feature is on.
Everyone who can nominate (not guests, physios or a parent with no other role) gets **Nominating
for an award**. Athletes get their tour roster, parents and guardians their child's tour jobs,
and managers running a tour roster. Coaches get three: bringing athletes in for a tour, bringing
an athlete in for a game, and score cards after each match. The committee gets the playing up
report, and admins three: setting up a tour, competitions and playing up, and nominations and
score cards.
While **Injuries** is on, everyone with a part in one (athletes, parents and guardians, coaches,
managers, physios, the committee and admins) gets a longer process guide, **How injuries work**. It
goes from the report to the physio confirming it, a knock to the head, staying up to date while
they recover, both ways to be cleared to play, and who can see it all along the way.
While **Tours** is on, everyone with a part in one (athletes, parents and guardians, coaches,
managers, physios and admins) gets **Running a team tour**. It follows one made-up team for five days
away: setting up the tour, who's going, listing the jobs and sharing them out, skipping what nobody
needs, someone who can't do their job, and what happens after they get home.
While **Session plans** is on, everyone who writes or reads plans (athletes, parents and guardians,
coaches and admins) gets **How session plans work**. It goes from starting a plan and choosing who
sees it to updating it after the session, using it again and the admins' report.
While **Season KPIs** is on, athletes, parents and guardians, coaches, managers, the committee and
admins get **How season KPIs work**. It follows one team through a season, from the first talk to the
result, and shows how a coach helps an athlete improve, a head coach develops an assistant, and the
committee supports its head coaches and managers.
While **Game goals** is on, everyone who sets or reads goals (athletes, parents and guardians, coaches
and admins) gets **How game goals work**. It follows one made-up team for a week: the team's goals and
each athlete's own, a goal from the coach, the game, saying how it went, the coach's comments and the
next game.
Every member but temporary helpers gets **Keeping children safe**, and all of them except athletes also
get **Working With Children Checks**, which comes first. They are two parts of one process guide to how
HQ helps a club look after children. The first goes from who needs a check to looking at each card,
reminders, a notice from the Screening Unit and the committee's report. The second goes from the club's
Child Safety Officer and checked parents to messages, raising a concern and following it up. Both are
general information, not legal advice.
While **Selections** is on, everyone with a part in it (athletes, parents and guardians, coaches,
managers, the committee and admins) gets three longer process guides. **How selections work** goes
from the first trial date to named teams, with every round in HQ. **Selections after your trials**
is for a club that runs its trials outside HQ and starts once the squad is chosen. **Selections from
expressions of interest** is for athletes who register their interest and are assessed in the games
they already play. For each step
the process guides say what happens, who does it, who can see it and what is kept, then show it in the app.
The selections, tours and game goals ones show one way to do it; your club may do it differently. Admins also get **Setting up a
tablet for a guest selector**, a short video on selector mode, from adding the guest to logging out.

- **Where**: at the top of **Help** in **Me & Help**, the **Video tutorials** card opens the list. Where
  there are videos for more than one group, they're under **For everyone**, **For athletes and parents**, **For staff and volunteers**, **For coaches**,
  **For athletes**, **For captains**, **For managers**, **For parents and guardians**, **For physios**, **For the Head Physio**, **For Child Safety Officers**, **For Complaints Managers**, **For WWC Registration Officers**, **For statisticians**, **For guests**, **For the committee** and **For admins**, and you see only the groups for the roles you hold and
  for a title you hold: **For captains** is for a captain or vice captain of a team you play in,
  or a club captain, **For the Head Physio** is for a physio an admin has made Head Physio, and
  **For Child Safety Officers**, **For Complaints Managers** and **For WWC Registration Officers**
  are for whoever holds the post, or an admin acting in it. **For staff and volunteers** is for
  coaches, managers, physios, committee members and statisticians. **For admins** is for admins only.
- **Watching one**: tap it. The video plays here in the app as it downloads, so it needs the
  internet; on mobile data, Wi-Fi is kinder to your plan. A voice reads out each video, and the
  words are on screen too, so you can listen or watch with the sound off: each one opens with
  "Sound on, or just read along." Use the player's own controls to pause, skip or go full screen.
- **One after another**: each group is a playlist. **Play all, from video 1** starts at the
  beginning. Under the video it says where you are, such as **Video 3 of 16**, with **Previous**,
  **Next** and what's **Up next**. When a video ends, the next one starts by itself. **In this
  playlist** lists them all: tap any one to jump to it. A video you watched to the end says
  **Watched**.
- **Picking up where you left off**: your phone remembers which videos you've watched and where you
  got to in each group, so the group's first line becomes **Continue** with the video you were on.
  It's kept on your phone only: nobody at the club sees what you've watched.
- **Admins' list**: your own groups, such as **For everyone**, are open at the top. Every other
  group is one row under **For other roles**, saying how many videos it holds and how many you've
  watched; tap it to open it as a playlist.
- **If a video won't play**: it says so, with **Open it in your browser instead**. On a copy of the
  app from before the player, each video opens in your phone's browser.
- **Who has them**: every member, always, with the videos for the roles and titles they hold.
  There's no switch for them in **Club features**. Admins see every group, so they know what each
  role is shown.
- **Only for what the club uses**: a video about a feature shows only while the club has that
  feature turned on, for admins too. With **Season KPIs** off, say, there's no Season KPIs video.
- **Always the latest**: when a video is remade, the same card plays the new one.

Like the guides, the videos are on the web for anyone, and watching one tells nobody at the club.

<img src="user-guide/me-video-tutorials.png" width="210" alt="Help in Me & Help with the Video tutorials card first, above the user guides"> <img src="user-guide/video-tutorials.png" width="210" alt="Video tutorials for a coach: For everyone first, with Play all, from video 1 and its videos"> <img src="user-guide/video-playlist.png" width="210" alt="A coaches' video playing in the app: Video 1 of 13, Previous and Next, what's up next, and the playlist"> <img src="user-guide/video-tutorials-admin.png" width="210" alt="The end of an admin's Video tutorials: one row for each other role's videos, under For other roles">

### Using HQ on a tablet

HQ runs on iPads and Android tablets as a full tablet app, so a coach can take attendance or
look over a squad on a bigger screen at training. Everything works the same as on a phone; screens
just use the extra room so there's less scrolling:

- **The tabs** run down the left side instead of along the bottom.
- **Upright**, Today is one column, as on a phone, and the cards in Team, Family and Club sit
  two a row.
- **On its side**, Today puts Next up and the rest of the week on the left and Needs you on the
  right, and the cards in Team, Family and Club sit three a row. **Me & Help** has your own things on the
  left, and Safety, Help and your account on the right.
- **On its side, a child's page** puts their week on the left, with **Can't make it** beside each
  session and how it's going under it, and everything you open for them on the right: their
  records, then what you decide.
- **Lists of cards** sit two or three a row: a squad or team's people and its games, and, on an
  upright tablet, injuries, past attendance sessions and athletes' attendance.
- **On its side, a list keeps its place and what you tap opens beside it**: a message or a chat
  group beside **Messages**, a member's page beside **Members**, an injury beside **Injuries**, a concern beside
  the concerns register and a session's register beside **Attendance**. See [A list with what you
  open beside it](#a-list-with-what-you-open-beside-it), below.
- **Taking attendance**, the register shows two or three athletes a row, each with a tick and
  a cross, so a whole squad fits on the screen. On its side, the session is on the left and the
  athletes are on the right.
- **Forms and messages** stay a comfortable reading width in the middle of the screen, and short
  answers that go together, such as the first and last day, sit side by side.

The layout follows the window, not the device: turn the tablet and it changes straight away. On an
iPad sharing the screen with another app, a narrow window gets the phone layout. Phones always stay
upright.

<img src="user-guide/today-tablet-sideways.png" width="420" alt="A manager's Today on an iPad on its side: the tabs down the left, Next up and Later this week in one column and Needs you in the other">
<img src="user-guide/team-tablet.png" width="320" alt="A coach's Team tab on an upright iPad: the tabs down the left, the three tiles in a row, then their team and its people">

#### A list with what you open beside it

On a tablet on its side (and on the biggest iPad upright), five lists stay on the left while what
you tap opens on the right, so you can work down a list without going back and forth:

| List | What opens beside it |
| --- | --- |
| **Messages** (Inbox and Archived) | The message, or the chat group with its posts and the box to write in |
| **Members**, and the people a member to-do is about (admins) | The member's page, with its tabs |
| **Injuries** | The injury, with its history and its buttons |
| The **concerns register** | The concern |
| **Attendance**, under **Sessions** | The session's register |

- **Nothing is open until you tap.** The right side says "Choose a message to read it here" (with
  chat groups on, "Choose a message or group to read it here"; or a member, an injury, a concern or
  a session). So nothing is marked as read, no record view is
  noted and nothing shows on a tablet at the court that nobody asked to see.
- **What opens is the same screen as on a phone**, with the same buttons, shown to the same
  people. Its name is above it, and the card you tapped is marked in the list with the club's
  colour down its edge.
- **The list keeps up.** Open a message and its dot goes, and open a group and its unread count
  goes; record a step on a concern, save a register or add an injury update and the list shows it
  straight away, with the item still open.
- **Finishing closes it.** Saving a member's page, archiving a message or a group, or marking a
  message unread closes the right side and leaves you in the list, ready for the next one. The
  cross at the top right closes it without doing anything else.
- **Everything else opens on its own screen**, as on a phone: a post you tap inside a group (to
  report it or block its author), an athlete's attendance record, a new message, a new injury, the
  concerns report.

A member to-do about one person, such as **Add a date of birth for 1 athlete**, opens that person
beside the list straight away, because that is what you tapped. On an upright tablet or a phone,
or in a narrow window, the list is the whole screen and each item opens on its own screen.

<img src="user-guide/tablet-messages.png" width="420" alt="Messages on an iPad on its side: the tabs down the left, the inbox in the middle with the open message marked, and the message on the right with Mark as unread and Archive at its top and Report this message">
<img src="user-guide/tablet-members.png" width="420" alt="Members on an iPad on its side: the list on the left with one member marked, and their page on the right on Overview, with Needs attention and Save changes">
<img src="user-guide/tablet-group.png" width="420" alt="Messages on an iPad on its side: the inbox on the left with a pinned chat group marked, and the group on the right with the pill holding its name, its posts, the New line and the box to write in">

### Choosing a date

Every form asks for a date the same way. The field says the day, such as "Today, Tue 22 Dec
2026". Tap it and a month calendar opens under it:

- Tap a day to choose it. The calendar closes and the field says the day you chose.
- The arrows move a month at a time. Days you can't choose, such as a day after today for
  something that has already happened, are greyed out.
- Where a few days come up most, they're above the calendar, such as **Today**, **Yesterday** or
  **2 weeks**.
- Where the date can be left out, there's a link under the calendar to do that, such as **Not
  sure**.

You type a date only for a date of birth or the expiry date on a card, because that's quicker.

<img src="user-guide/date-field.png" width="210" alt="Reporting an injury: When did it happen says today, and Expected back is open with its quick choices and a month calendar">

### Your own tasks

You can add your own tasks to your to-do list, such as "Wash my training kit" or "Book a physio
follow-up". They sit under what the club needs from you, marked **Personal**, soonest due first.
A task that's overdue or due within 3 days gets the red or amber warning and moves up the list
with the club's items (see [Today](#today)).

- **Add one**: tap **+ Add a task** under your to-do list on Today and say what it is. To give
  it a due date, tap **Due** and pick a day from the calendar (see [Choosing a
  date](#choosing-a-date)); leave it for no due date, or open it again and tap **Remove due
  date** to take one off. Then tap **Add task**.
- **Tick it off**: tap the circle next to it. It leaves your list, and **Undo** puts it back if
  you tapped by mistake. Undo shows for 30 seconds; after that, use **Your tasks**.
- **Change it or mark it done**: tap the task, change it and tap **Save**, or tap **Mark as done**
  when you've finished it. The note under the button says it: marking it done there deletes the
  task, so it won't come back.
- **See them all**: tap **Your tasks**, on Today or in Me & Help, for everything still to do and the last 30 you ticked off.
  Tap a ticked-off task's circle to put it back on your list, or **Delete done tasks** (then
  **Delete them**) to clear them. **Add a task** is at the top of this screen too.

Only you can see your tasks. Your coaches, parents or guardians, the committee and the club's
admins can't, and a task can't be shared, assigned or sent to anyone. Members under 18 can add
tasks too, with the same privacy. You can have up to 100 tasks still to do. They're kept until you
mark them done from the task, clear your done tasks, or delete your account.

<img src="user-guide/todo-personal.png" width="210" alt="To-do list with an overdue task in red at the top, tasks due soon in amber, then club items and other tasks">
<img src="user-guide/task-new.png" width="210" alt="Adding a personal task with a due date">
<img src="user-guide/tasks-list.png" width="210" alt="Your tasks: to do and done">
<img src="user-guide/task-edit.png" width="210" alt="Changing a personal task, with Mark as done and the note that marking it done deletes it">

### Daily streaks

When an admin has turned on **Daily streaks** in [Club features](#club-features) (it starts off), one
of your own tasks can come back on the days you choose, such as "Stretch for 10 minutes", and count
how many of those days you've done it.

- **Add one**: tap **+ Add a task**, say what it is and choose **Every day** or **Some days** under
  **Repeat**. For some days, tap the days. Then tap **Add task**.
- **Tick it off**: on its days it's on your to-do list on Today, after everything else, with your
  streak beside it. Tap the circle and it's done until its next day. **Undo** takes it back: it
  shows for 30 seconds, and after that tap the circle again in **Your tasks**.
- **Won't do**: not doing it today, or can't? Tap **Won't do** beside it and it leaves today's list.
  It counts as a rest day, so your streak is held, and it's back on its next day. You aren't asked
  why and nobody is told. Changed your mind? Tap **Undo**, or later that day tap **Undo** beside it
  in **Your tasks**.
- **Rest days never count against you.** Nor does today until it's over.
- **One missed day in any 7 is forgiven.** Miss a second within 7 days, or its very next day as
  well, and the count starts again at 0. Your best streak is kept. A past day can't be filled in.
- **Pause it** when you're injured, away or need a break: tap the task, then **Pause**. Your streak
  is held until you tap **Carry on**.
- **Change or delete it**: tap the task. New days count from today, and your streak so far is kept.
  **Delete**, then **Delete it**, removes it with its streak. **Your tasks** lists them all under
  **Daily**, rest days and paused ones included.

Only you can see your daily actions and streaks, under 18s included: not your coaches, parents or
guardians, teammates, the committee or the club's admins. There are no leaderboards, nothing can be
shared and a missed day is never marked in red. You can have up to 20. They're kept until you delete
them or your account.

Your phone can remind you about the ones still to do, in the morning, the afternoon or both (see
[Check-in and streak reminders](#check-in-and-streak-reminders)). It says only how many are left,
never their names, and never that you missed a day.

<img src="user-guide/streak-today.png" width="210" alt="Today's to-do list with two daily actions, one with a 6-day streak">
<img src="user-guide/streak-wont-do.png" width="210" alt="Today just after tapping Won't do, with Undo under the list">
<img src="user-guide/streak-new.png" width="210" alt="Adding a task that repeats on some days, with Monday, Wednesday and Friday chosen">
<img src="user-guide/streak-edit.png" width="210" alt="A daily action: the streak now and your best, its days, and Save, Pause and Delete">
<img src="user-guide/streak-tasks.png" width="210" alt="Your tasks, with a daily action marked Won't do today and Undo beside it">

### Your preferred name

Today greets you by your first name. To be called something else, such as a nickname, tap **Your
details** in **Me & Help**, enter your **Preferred name** and tap **Save**. Leave it
blank to go back to your first name. Admins still see your full name, with your preferred name on
your member page, and can search for you by either.

Committee members and admins also see a **Title** field, for a position such as President,
Secretary or Treasurer. It shows under your name with your role, like "Committee · President".
Nobody else can set a title.

Coaches and managers get a title from the app instead, shown on **Your details** and under your
name, like "Head Coach, Open A" or "Manager, 17 & Under". It names the teams you
coach or manage. Until you're in a team, it names your squad. If you coach more than one team, it
lists them all, like "Assistant Coach, Open A and Open". Only an admin can change whether you're a
head or assistant coach.

Other titles show on their own line under your roles on Today, so a statistician who is
the club's Child Safety Officer sees "Statistician" and, beneath it, "Child Safety Officer":

- **Captaincy**: "Club Captain", "Captain, Open A" or "Vice Captain, 20 & Under", for the current
  season's teams you play in. It goes when the season is archived or you move teams.
- **Safeguarding posts**: "Child Safety Officer", "Complaints Manager" or "WWC Registration
  Officer", when an admin names you in **Club > Safety and conduct > Safeguarding**. A post you hold but
  can't act in right now (your check has lapsed, or you're stood down) isn't shown. An admin
  acting in a post nobody named can act in sees it with "(acting)", such as "Child Safety Officer
  (acting)".

Titles come from what admins and coaches set, so there's nothing to fill in.

<img src="user-guide/today-titles.png" width="210" alt="Today for a statistician with Child Safety Officer and WWC Registration Officer under their role, and the Safeguarding panel at the top">

<img src="user-guide/your-details.png" width="210" alt="Your details for a committee member: the title, and Save">
<img src="user-guide/your-details-coach.png" width="210" alt="Your details for a coach: the title the app sets from their teams">

### Your picture

Until you pick a picture, a circle with your initials (from your first and last name) shows before
your name on **Today**, and beside your name in **Messages** and chat groups. You can
pick an emoji to show there instead: it shows bigger, with no circle round it. Tap your name on
**Today**, then **Your picture**, and tap one of the 104 emoji (animals, sport, nature, transport and a
few things). It saves straight away. **Take my picture away** goes back to your initials.

- Only emoji from the list: no photos, no faces or people, and nothing typed.
- It shows only where your name already shows, to people who already get your messages. Tapping
  someone's picture does nothing: there are no profiles to open.
- If you're under 18, you can pick one only once your club has turned on **Emoji pictures for under
  18s**. If it's off, **Your picture** isn't there and nobody sees a picture for you. If the club
  turns it off later, your picture is hidden, not deleted, and you can still take it away.

<img src="user-guide/your-picture.png" width="210" alt="Your picture: the emoji on the list, with the dog chosen and shown large at the top">

### Choosing your notifications

Tap **Notifications** in **Me & Help** to choose what your phone tells you about. Each kind has its
own switch, all on until you change one, and you see only the ones that apply to you and your club:

| Switch | What it covers |
| ------ | -------------- |
| **Messages** | Messages sent to you |
| **Chat group posts** | Posts in your chat groups |
| **Event changes** | Events you see that are cancelled, put back on or moved |
| **Check-ins and streaks** | Your daily check-in and daily actions, when they're still to do |
| **Goals and KPIs** | Game goals, reflections and KPI reviews |
| **Awards and surveys** | Votes, nominations and surveys to answer |
| **Selections and session plans** | Selection dates and feedback, and plans shared with you |
| **Community hours** | Opportunities, places and hours to sort out |
| **Tours** | Tour tasks |
| **Club jobs** | Integrity training, policies and the code of conduct; absences to review for coaches and managers; join requests and record keeping for admins |
| **Birthdays** | The happy birthday at 9 am |

**Safety always comes through.** These have no switch: concerns, Working With Children Checks,
injuries (the day's rehab exercises too) and medical details, wellbeing and training load flags, a parent's or guardian's consents,
their copies of messages and group posts sent to their child, and **HQ notification** notices from
the club's safeguarding.

- A switch saves straight away. It stops only the notification: the to-do or message is still in
  the app.
- Your choices are yours alone. If you're under 18 you set your own, and your parents or guardians
  set theirs: neither changes the other's.
- If your phone is blocking notifications from the app, nothing can reach you, the safety ones
  included. The screen says so, and **Open phone settings** takes you there to allow them.
- If you'd turned **To-do notifications** off in an older version, every to-do kind starts off and
  the safety ones now come.

<img src="user-guide/notifications.png" width="210" alt="Notifications: Safety always comes through at the top, then a switch for each kind, with Morning, Afternoon and Both under Check-ins and streaks">
<img src="user-guide/notifications-more.png" width="210" alt="The rest of Notifications: Goals and KPIs to Birthdays, with two turned off">

### Check-in and streak reminders

Your daily check-in and your [daily actions](#daily-streaks) come as one reminder, only when
something is still to do. Under **Check-ins and streaks** in **Notifications**, **Remind me** sets
when: **Morning** (7 am), **Afternoon** (4 pm) or **Both**, club time. It's **Morning** until you
change it.

- If you've done everything by then, nothing is sent. With **Both**, the afternoon one lists only
  what's left.
- It says how many daily actions are left, never what they are, because notifications can show on a
  locked phone. A rest day, a paused action or one you said you
  won't do today isn't counted.
- Turn off **Check-ins and streaks** and there are no reminders.

### To-do notifications

On an installed app, your phone gets a notification when something new appears on your
[to-do list](#today), such as a clearance to sign off, a survey to answer, an award vote opening, training
to complete or an injury to sign off. Tap the notification to go straight to it. The
first time, your phone asks whether the app may send notifications: tap **Allow**.

- Notifications aren't sent between 8 pm and 7 am, club time. Anything still on your list at 7 am arrives
  then, with several to-dos in one notification.
- Each to-do is sent once. The daily check-in comes at the time you choose (see [Check-in and streak
  reminders](#check-in-and-streak-reminders)); admins' child-safety and records follow-ups come once a month. A new concern or
  a newly reported absence sends again even if the earlier one is still on your list.
- Your own [personal tasks](#your-own-tasks) stay on Today and aren't sent.
- [Rehab exercises](#rehab-exercises) send one a day, "You have something to tick off today". It never says
  it's about rehab or an injury.
- A session plan shared with you for the first time sends its own notification (see [Session
  plans from your coaches](#session-plans-from-your-coaches)). It keeps the same quiet hours: a
  plan shared between 8 pm and 7 am is there to read straight away, and its notification arrives
  at 7 am, with several plans in one notification.
- Notifications can show on a locked phone, so they never include injury details or reviewers'
  notes. Open the app to see those.
- When a head coach shares something with you or your child after a selection round, you're told only
  that **There's something new in Selections**, never whose it is or what it says.
- If you belong to more than one club, tapping a notification opens the club it came from.

To stop a kind, turn it off in **Notifications**, in **Me & Help** (see [Choosing your
notifications](#choosing-your-notifications)).

### Message and chat group notifications

On an installed app, your phone also gets a notification when a message comes to you in
[Messages](#messages) and, if your club uses [chat groups](#chat-groups), when someone posts in one
of your groups. Tap it to open the message or the group.

- It says who the message is from, or which group the post is in and who posted it, and never
  what it says, because notifications can show on a locked phone. A message with a question to
  answer says so.
- A notice HQ sends by itself, such as a **Club safeguarding** notice that a parent or guardian
  was linked, comes as **HQ notification**, "From Club safeguarding. Open it in Messages", never
  as a message from a person.
- A parent or guardian is told about their copy of a message sent to their child, naming the
  child, the same as the copy in their inbox.
- The same quiet hours apply: nothing between 8 pm and 7 am club time. A message sent then is in
  Messages straight away, and its notification arrives at 7 am.
- Several new messages come as one notification, such as "3 new messages, from Casey Coach and
  Alex Admin".
- You aren't told about a message you've already opened or archived, a post a coach hid, a post
  by someone you blocked, or a group you've archived or muted. You're never told about your own
  messages. To quiet one busy group, swipe it left in your Inbox and choose **More** › **Mute
  notifications**; it stays in your Inbox with its count.
- If you're under 18, your squad's and team's group posts reach you, and their notifications,
  only once a verified parent or guardian is linked, as in the app.

In [Notifications](#choosing-your-notifications), **Messages** and **Chat group posts** turn each
kind off on their own. A parent's or guardian's copies of what their child is sent, and **HQ
notification** notices, still come. **Chat group posts** shows only while your club uses chat groups.
Guests and temporary helpers get no messages or chat group posts, so they have neither switch.

### Event change notifications

On an installed app, your phone gets a notification when an upcoming event you can see on the
[Calendar](#calendar) is cancelled, put back on, taken off the calendar, or moves to another day,
time or place. That covers your squad's and team's events and the calendars kept in the app that
you're shown. Tap it to open the event, or the Calendar when several changed.

- It waits 15 minutes after the last change, in case more are on the way, then sends one
  notification for them all, such as "Sample Squad: 4 events changed. From Tue 9 Dec at 6:00 pm:
  1 cancelled and 3 with a new day, time or place." A run of changes is never held back more than
  an hour.
- One event says what happened to it, such as "Sample Squad: training cancelled. Tue 9 Dec at
  6:00 pm is off." It names the kind of event (training, game, meeting, social event) and never the
  event's name or note, because notifications can show on a locked phone.
- An event moved to another squad, team or calendar says where it went, such as "Sample Squad:
  training moved. Tue 9 Dec at 6:00 pm was moved to 17 & Under." The people of its new home
  aren't told: it's simply on their calendar.
- Something cancelled and put straight back on within the 15 minutes sends nothing. Nor does a new
  name or note, a new event, or a change to one that has already started.
- You aren't told about your own changes. Admins aren't told about every squad's events just
  because they can see them, only about the ones they'd see anyway as a member.
- The same quiet hours apply: nothing between 8 pm and 7 am club time. Changes made then arrive at
  7 am, leaving out any event that has started by then.

In [Notifications](#choosing-your-notifications), **Event changes** turns these off on their own. It shows while your club uses
the Calendar.

### Messages

Messages from your coaches, managers, captains, the committee and the club arrive in
**Messages**. Each message is a row: who sent it, with the emoji they picked as their
picture (see [Your picture](#your-picture)) or otherwise their initials in a circle
(never a photo, and neither opens anything), when, then who it went to and its first words. Unread messages have a dot in the club's colour and their sender in bold, and the
**Messages** tab shows how many are new. Opening a message marks it as read, and the
sender can see that you've read it.

Messages opens on your Inbox. **Archived**, beside the search box, opens what you archived; there
the same button says **Inbox**, with the number of unread messages and group posts, and takes you
back. The Inbox holds everything together, newest first: messages you got, your
chat groups (see [Chat groups](#chat-groups)) and, if you send messages, the messages you sent,
each marked **Sent** beside who it went to, with how many people have read it. At the top:

- **Search messages** finds a message by who sent it, who it went to or any words in it, and a
  group by its name or latest post. It looks through the box you're in (Inbox or Archived) and only
  sifts your own messages: nothing you type there is sent anywhere. **Clear search** brings
  everything back.
- **The unread count** (such as **2 unread**) is a filter: tap it to see only unread messages and
  groups with unread posts, and again to see them all. **1 to answer** does the same for messages
  with a question you haven't answered. When nothing is waiting it says **All read** with a green
  tick.
- **Groups**, **Messages** and **Sent**, on the same line, show only your chat groups, only
  messages you got, or only what you sent. Tap the chosen one again to see everything. They show
  when your Inbox holds more than one of these. If the line is longer than your screen, slide it
  sideways.
- **Mark all read**, beside the first heading, clears every dot and group count at once. The senders still see those
  messages and posts as not read, because you didn't open them.
- Groups you pinned sit at the top under **Pinned**. The rest is headed by day: **Today**,
  **Yesterday**, **Earlier this week** and **Earlier**.
- The list shows your latest 100 messages; **Show older messages** at the end brings the next 100.

**New** floats at the foot of the list for members who can send. For most it goes straight to
**New message**; admins choose **New message** or **New group**.

An open message has two round buttons at its top. The envelope is **Mark as unread**: it puts the
message back in your inbox with its dot, to come back to later (the sender still sees that you
read it). The box is **Archive**.

**Swipe a message or a group to the left**, as in WhatsApp or Mail, to show **More** and
**Archive** behind it. Tap one, swipe back or tap the row to close it, or keep swiping and let go
to archive it at once. A message you sent shows **Archive** alone, as there's nothing to mark
read or unread.

- **More** opens a short list: **Mark as read** or **Mark as unread** (only in your own Inbox: the
  sender's read receipt doesn't change), **Open message** or **Open group**, and for a group,
  **Pin to the top** (up to five groups) and **Mute notifications**. A muted group stays in your
  Inbox with a bell crossed out and a grey count; only its notifications stop. **Unpin** and
  **Unmute notifications** undo them. Pins and mutes are yours alone: nobody else sees them.
- **Archive** moves it to **Archived**, loses its dot, and **Undo** appears for a moment in case
  you didn't mean it. An archived group's new posts still reach you, already marked read.

In **Archived**, swipe a message or group to the left and tap **Move to inbox** (or open a message
and tap the tray button at its top, **Move to inbox**) to bring it back.
Archiving only moves your own copy: the sender doesn't see it as read, and nobody else's copy
changes, so a parent's copy of a message to their child stays in the parent's inbox. Messages can't
be deleted. A question in an archived message can still be answered.

**Messages you sent, including questions, can be archived too**: swipe one left and tap
**Archive**, or open it and tap the **Archive** button at its top. It moves to your **Archived**, marked **Sent**, and
**Undo** and **Move to inbox** bring it back. This only tidies your own Inbox: everyone it went to,
and parents' copies, keep it as it was, they can still answer a question in it, and nobody is told
you archived it. Open it from **Archived** to see how many have read it, who read it and the
answers, and to close a question, just as before. A chat group post isn't archived on its own; it
stays in its group. Screen readers offer **More**, **Archive** and **Move to inbox** from each row's
actions.

On a tablet on its side, a message or a chat group opens beside the list and nothing is marked as
read until you tap it (see [Using HQ on a tablet](#using-hq-on-a-tablet)). A group beside the list
is the same as on its own screen: the same posts, the same box to write in for those who may post,
and the same pill at the top with the group's name and its details, kept to a column down the
middle so the lines stay easy to read. The cross beside the pill closes the group.

**Report this message** on any message raises a concern
about it, and the concern keeps a copy of the message (see [Raising a concern](#raising-a-concern)).

Some messages ask a question, such as "Extra session Friday?", with answers to pick from, such as
**Yes**, **No** and **Not sure**. The inbox says **Question: tap to answer** in bold with a **!**
in a circle, and **Question: answered** with a green tick once you have. Open the message and
tap one answer. You answer once and can't change it, and there's nothing to type. Whoever sent it
and the squad or team's coaches and managers see what you picked; other members never do.
If the sender shares the totals, you see how many picked each answer, never who. If you're under 18,
a parent or guardian can answer for you, and the message then says who answered.

Every message a person sends you is a broadcast, tagged **Broadcast** beside the sender's name in the inbox: it goes one way, from
the sender to everyone it went to, and nobody replies to it or reacts to it. Conversations happen
only in [chat groups](#chat-groups).

A message HQ sends by itself, such as a **Club safeguarding** notice that a parent or guardian was
linked, is tagged **HQ notification** instead, with the club's house in the circle, and says
**HQ notification, sent automatically** under the sender's name when you open it. Nobody wrote or
sent it; HQ tells the people it concerns, and the club's admins, when something changes. Its phone
notification says **HQ notification** too. Like a broadcast, it can't be replied to.

Who a message went to is shown under the sender's name, for example "To Mixed Open Squad",
"To Physios" or "To Everyone in the club". Messages from **Club safeguarding** tell a family about a change, such
as a parent or guardian linked to or unlinked from a child.

Guests and temporary helpers don't get messages. Physios get messages sent to the Physio role and to the squads and teams
they're in, and messages sent to everyone in the club only when an admin turns that on.

If the club removes old records, the text of a message older than the club's keep period for
messages (a longer one when a child sent or received it) is replaced with "This message was removed after the club's keep period." Who sent it, who it went to
and who read it stay (see [Record keeping](#record-keeping)).

Only the people a message went to and its sender can read it. Admins can't read messages they
didn't send or get. If a concern needs it, the Child Safety Officer or Complaints Manager can ask an
admin to let them read one person's messages for 24 hours (see [Reading a member's messages for a
concern](#reading-a-members-messages-for-a-concern)). Nobody is told when that happens.

If the Inbox can't be loaded (no connection, for example), it says so and offers **Try again**; it
also tries once more by itself after a few seconds. What was already showing stays on screen. It
only says **Your inbox is empty** when there really is nothing in it.

<img src="user-guide/inbox.png" width="210" alt="Messages inbox: Search messages with Archived beside it, one line of filters (4 unread, Groups, Messages, Sent), a pinned group at the top with Mark all read beside its heading, and messages tagged Broadcast, groups and a sent message as plain rows under the days">
<img src="user-guide/inbox-swipe.png" width="210" alt="A group in the inbox swiped left to show More and Archive">
<img src="user-guide/inbox-more.png" width="210" alt="More open on a group: Mark as read, Pin to the top, Mute notifications and Open group">
<img src="user-guide/inbox-search.png" width="210" alt="The inbox searched for a word, showing the one message that has it">
<img src="user-guide/inbox-empty.png" width="210" alt="An empty inbox, saying what will arrive there">
<img src="user-guide/inbox-archived.png" width="210" alt="The Archived box, with a message swiped back to the inbox">
<img src="user-guide/message-mark-unread.png" width="210" alt="An open message with the sender's initials, and Mark as unread and Archive as two round buttons at its top">
<img src="user-guide/inbox-sent-swipe.png" width="210" alt="The Sent chip, with a question the member sent swiped left to show Archive">
<img src="user-guide/inbox-archived-sent.png" width="210" alt="Archived holding a question the member sent, marked Sent with Read by 4 of 5, above an archived message they got">
<img src="user-guide/message-sent-archived.png" width="210" alt="A question the member sent, opened from Archived: Move to inbox as a round button at the top, then the answers and Close question">

### Chat groups

When an admin switches on **Chat groups**, your groups sit in your Messages Inbox beside your
messages, newest first, each with a group icon (or the icon or coloured circle an admin chose for
it), its latest post and its own unread count. **Groups**
at the top of the Inbox shows only them, and **Search messages** finds one by its name or latest
post. Swipe a group left for **More** (mark read or unread, pin it to the top, mute its
notifications) and **Archive** (see [Messages](#messages)). A group reads like a
conversation: it opens at the newest post and marks its posts read. Everyone else's posts are plain
words beside their picture or initials, with their name and the time above them (once for a run of posts from
the same person within ten minutes). Your own posts sit in a soft bubble on the right, with nothing
under them: tap one to see when it went and who has read it. Each day's posts sit under the day (**Today**,
**Yesterday** or the date), and a line marked **New** shows where the posts you hadn't read start.
Scroll up for older posts; they load as you go, back to **Start of the group**, and a round arrow
appears to take you back down to the newest post. New posts show while you have the group open.

The box to write in floats at the bottom, with a line of small print under it saying who sees your
post. Type in **Write a message** and tap the round arrow in the box (**Post**), which lights up
once there is something to send. Your words show at once, greyed with **Sending…** until they are
saved, and everyone in the group sees them. If the post is refused, your words go back in the box.
Tap a post to open it on its own, where **Report this message** raises a concern
about it and, for your own posts, you see who has read it (the count also shows under the post).

You're put in groups automatically:

- **Coaches and managers** of each squad and team you coach or manage.
- **Coaches and captains** of each team you coach, captain or vice captain.
- **Coaches and physios** of each squad and team you coach or look after as its physio, with every
  **Head Physio**. It shows once the squad or team has a physio, or the club has a Head Physio.
- **All managers**, for everyone managing a current squad or team.
- **Whole squad** or **Whole team**, such as "20 & Under whole squad", for everyone in a squad or
  team: its athletes, coaches, managers and physios. These start off; an admin turns them on one
  squad or team at a time. While one is on, the verified parents and guardians of its athletes
  under 18 are in it too, reading every post, unless the admin leaves them out (they then get a
  copy of every post in their inbox instead). Parents and guardians don't post here, with one
  exception: a parent of a child who has no account of their own (often a younger child with no
  phone) posts and reacts for them, named as, say, "Pat Smith for Sam", while a coach is in the
  group. That stops once the child turns 18 or has an account of their own; the parent then reads
  only, like any other parent. If an admin turns a whole
  group off, it disappears for everyone and nobody can post; every post is kept, and comes back if
  it's turned on again.

Admins can set up other groups too, such as a selectors' group or one for a squad's athletes. You
come and go with your squads and teams: when you join one, you see what's posted from then on, and
when you leave, you keep what was posted while you were in it, read only. Coaches and managers are
in their groups only while they hold a current check (or an exemption or application) and aren't
stood down, as for their other messages.

**Members under 18** post only in their own squad's or team's automatic groups, such as their
team's coaches and captains or their whole squad, and only while one of its coaches is in the group. In groups an admin
set up, they read only, and nobody else posts there either until a coach or admin is in the group. Their parents or guardians see every post in their groups, their
own posts included: as a copy in their inbox, or in a whole squad or team group itself. Under 18s don't see the list of who else is in a group. A
member under 18 with no verified parent or guardian linked has their groups hidden, and can't
post, until one is. Posts still reach them meanwhile, and when a parent or guardian is linked they
get a copy of every group post the child was sent or wrote, so nothing went unseen.

**The group's coaches can hide a post**: swipe it left and tap **Hide**. It then disappears for
everyone else in the group, and from the copies their parents got. Only the post's author, the
group's coaches and the author's own parents still see it, greyed out with "Hidden by" and the
coach's name. Swipe a hidden post and tap **Show** to put it back for everyone. Nothing is deleted:
the text is kept like every message, for the Child Safety Officer or Complaints Manager if a concern
needs it. In a group an admin set up, its coaches and admins can hide posts.

**Blocking someone.** If you don't want to see someone's posts, open one of their posts and tap
**Block** with their name, then **Block** again. Their posts then disappear from all your groups,
with the last post and unread count. It only changes what you see: they aren't told, they still see
your posts, everyone else still sees theirs, and nothing is deleted. Club messages from them still
reach your Inbox. **Your club's admins, Child Safety Officer and Complaints Manager are told** that
you blocked them, so someone can check you're OK; they see who blocked whom and in which group, never
the posts. To unblock, open one of their posts and tap **Unblock**, or tap the group's name at the
top, then **Blocked people**, and tap **Unblock** beside their name.

- A member under 18 can block anyone, adults included.
- An adult can't block a member under 18, because what a child writes must stay in front of the
  adults in their group. A block made before the club found someone was under 18 stops counting. If a child's posts worry you, ask the group's coach to hide the post, or
  raise a concern.
- Blocking never hides a parent's or guardian's copy of a post to or from their child: parents
  always see everything in their child's groups.
- If someone is bothering you, report the post too (**Report this message**), so the Child Safety
  Officer can look into it.

**Reacting to a post.** If your club has switched on **Reactions**, press and hold a post to pick
one of seven reactions: 👍 👎 ❤️ 😂 😮 👏 🔥, and first, your club's own reaction if it has one
(such as a lightning bolt). The heart is the coloured heart (💛, 💙, 💚 and so on) nearest your
club's colour, or ❤️ if none is close or the club hasn't set one. The reactions float over the
conversation, so nothing moves while you choose. The count shows under the post (on your own posts, over the bottom edge of the bubble), with yours outlined; tap a
count to add that reaction, or tap yours again to take it away. You have one reaction per post, so
picking another swaps it. There are no written replies. Open a post on its own to see who reacted.
Reactions never send a notification or count as unread, and there are none on a post a coach hid.

- **Groups with a member under 18 in them have no reactions** unless your club chooses otherwise:
  the group's details (tap its name at the top) then say "Reactions are off in this group because a
  member under 18 is in it." Parents and guardians don't count as under 18.
- Where a club lets reactions into groups with under 18s, a member under 18 reacts only where they
  can post (their own squad's or team's groups while a coach is in them). They see the counts and
  their own reaction, never who else reacted. Their parents or guardians see the child's reaction
  when they open their copy of the post. In groups an admin set up, under 18s see the counts but
  can't react.
- Blocking someone hides their reactions from you too, but never from a parent's copy.

**Photos and files.** If your club has switched on **Files and photos**, tap the **+** in the box
to write in, then **Photos**, **Camera** or **File**. Add up to four to a post: photos,
PDFs, Word, Excel, PowerPoint or text files, each up to 10 MB (no videos). Photos are made smaller
on your phone before they're sent, so they send quickly and don't use up the club's space, and
where and when a photo was taken stays on your phone. Word, Excel and PowerPoint files must be the
current kind (.docx, .xlsx, .pptx); save an older .doc, .xls or .ppt again in the new format
first. A file that isn't really what its name says, such as a web page renamed as a PDF, can't be
sent, and a file always keeps the ending of its kind: a PDF called "Fixtures.exe" arrives as
"Fixtures.exe.pdf", so it only ever opens as a PDF. Words
are optional: a post with only a photo says "Sent a photo" in the Inbox and notifications. What you
chose waits inside the box, photos as small pictures and files by name: tap the **x** on one to
take it off before you post. In the conversation a photo stands on its own, and a file shows as a
tile with its kind (such as PDF), its name and its size.

- **Tap a photo** to see it full screen. Pinch or double-tap to zoom, **Save** to keep it on your
  phone, **Close** to go back.
- **Tap a file** to save it: your phone's share sheet opens, so you can **Save to Files**, open it
  in another app or email it. On the web it downloads.
- Photos and files reach exactly the people the post does, and nobody else. Parents and guardians
  see them on their copy of their child's posts. When a coach hides a post, its photos and files
  go with it.
- **Groups with a member under 18 in them have no photos or files** unless your club chooses
  otherwise: the group's details (tap its name at the top) then say "Files and photos are off in
  groups with members under 18." A club can let adults send them there while members under 18 only
  see them (the group's details say so), or let members under 18 send them too, only where they can
  post.

<img src="user-guide/chat-files.png" width="210" alt="A chat group with a photo of a drill and a PDF in posts">
<img src="user-guide/chat-photo-viewer.png" width="210" alt="A photo opened full screen, with Close and Save">
<img src="user-guide/chat-files-attach.png" width="210" alt="The plus open, with Photos and File inside the box to write in">

**The pill at the top** shows the group's name and how many people are in it, with the way back
beside it. Its circle is the group icon, or the icon or coloured circle an admin chose for the
group; it's the group's, the same for everyone in it, and never a picture. Tap it and it opens out into the group's details: who is in it (not for members under
18), **Mute notifications** (the group stays in your Inbox; only its notifications stop),
**Archive this group**, which moves it to **Archived**, **Blocked people**, and the way to raise a
concern. When you can react it also says **To react to a post, press and hold it.** Tap the pill
again, or anywhere behind it, to close it.

<img src="user-guide/chat-reactions.png" width="210" alt="Reactions under posts in a chat group, with the reactions open on a post">
In an archived group new posts still reach you, already marked read, and nobody sees that you
archived it; your read receipt is only set when you open the group. **Move to inbox** brings it
back. Muting, pinning and archiving a group change only your own Inbox: who is in the group, who
can post, and every parent's copy of their child's group posts stay as they are.

Posts are messages: they can't be deleted, they're kept for the club's keep period for messages,
and the Child Safety Officer or Complaints Manager can read them under an approved request, like
any other message. A post shows as its group's row in your Inbox rather than on its own.

<img src="user-guide/chat-groups.png" width="210" alt="The Inbox showing only Groups, with unread counts beside the groups and one muted">
<img src="user-guide/chat-group.png" width="210" alt="A coaches and captains group opened at its newest posts: the pill with its name at the top, posts beside initials, the coach's own post in a bubble, a post the coach hid greyed out, the New line, and the box to write in at the bottom">
<img src="user-guide/chat-group-swipe.png" width="210" alt="A coach swiping a post left to show Hide">
<img src="user-guide/chat-block.png" width="210" alt="A group post opened on its own, with Block asking once more and saying who is told">
<img src="user-guide/chat-blocked-people.png" width="210" alt="Blocked people, with Unblock beside each name">

### Surveys

The committee and admins send surveys to everyone, a role, or a squad or team. Coaches and
managers send surveys and quick polls to their own squads and teams, and captains and vice captains
send polls to their own team, for example to find a night everyone is free. A survey you need
to answer shows in your to-do list until you answer it or it closes, and the **Surveys** card in
**Me & Help** counts how many are waiting.

<img src="user-guide/survey-today.png" width="210" alt="Today with a survey to answer under Needs you">

Each survey says at the top how your answers are kept:

- **Anonymous**: nobody can see who gave which answers, not whoever sent it and not admins. The app
  records only that you've answered, so you aren't reminded again, and never which answers were
  yours. Once sent, even you can't see them again.
- **Named**: your name goes with your answers, and you can read them back after you send them.
- **Name optional**: you choose **Give my name** or **Don't give my name** before you send.

Answer each question and tap **Send answers**. Questions marked (optional) can be skipped. You
can't change your answers once they're sent, and you can answer each survey once. The survey says
who sees answers, and it's never other members:

- a survey from the committee or an admin: whoever sent it, the committee and admins;
- a survey from a coach or manager: whoever sent it, plus admins for anything longer than a quick
  poll or with a written answer, and the committee too if the coach shared it;
- a poll from a captain: the captain who sent it and the team's coaches and managers.

A survey marked **Everyone must answer** says so at the top and in your to-do list. A coach,
manager or captain can also share a poll's totals with the squad or team. Then everyone it went to,
and their parents or guardians, sees **Results for the team** on the survey once results show: how
many picked each choice and the average rating. It never shows names, written answers or who has
answered.

<img src="user-guide/survey-team-results.png" width="210" alt="Results for the team on a coach's poll">

Athletes under 18 see a reminder on anonymous and name-optional surveys: nobody can reply to
something written without a name, so if something is worrying them they should tell a coach or
parent, or use **Raise a concern**.

<img src="user-guide/survey-answer.png" width="210" alt="Answering an anonymous survey"> <img src="user-guide/survey-answered.png" width="210" alt="After sending anonymous answers">

Guests and temporary helpers don't get surveys. Physios get surveys sent to the Physio role and to
the squads and teams they're in, and surveys sent to everyone only when Physios get club messages
is on.

### Calendar

The calendar shows the club's calendars, which an admin keeps in Outlook or in the app, and, when
the club switches them on, the events your coaches and managers add for your squads and teams (see
[Events your coaches and managers add](#events-your-coaches-and-managers-add)). Each calendar is shared on a need to
know basis: you see the ones an admin has shared with everyone in the club, with one of your roles
(such as **Physios** or **Guests**), with a safeguarding post you hold (such as **Child Safety
Officers**), or with one of your squads or teams. Admins see every calendar. A role whose check
has lapsed or that is paused doesn't count, and nor does a post you can't act in.

- **List** shows a week strip and the events after it, grouped by day. Use the arrows to move
  between weeks, and **Load more** at the bottom to see further ahead. The list starts today, or at
  the week you move to.
- **Month** shows a month grid with the chosen day's events below it: today to start with, or the
  1st when you move to another month. Tap any day to see its events instead. Dots under a day are
  events, coloured by calendar, and a day with nothing on says so. Days from the months either side
  are greyed out. Use **List** to see events across the weeks. The screen stays where you
  scrolled it when you choose another day: a quieter day keeps the busier day's space below it,
  so nothing jumps, until you press **Today**.
- An event over several days, such as a trip, shows on every day it covers, with **Day 2 of 3**
  and so on beside its time.
- Switching from **Month** to **List** keeps the month you were looking at: the list starts at the
  1st of that month (or today, for this month).
- **Today**, beside **List** and **Month**, takes you back to today from wherever you are: this
  week in **List**, or this month with today chosen in **Month**.
- You can look back 12 months (to the start of that month) and ahead 12 months. The arrow fades
  out when you reach either end.
- The filter button at the end of that row says which calendars are showing: **All** to start with.
  Tap it to choose **All**, **Club** (the calendars shared with everyone), or one of your squads and
  teams or any other calendar shared with you, by name, with something on in that period.
- Each event shows its name, then its time, then its place on a line of its own, and the calendar
  it's from when it isn't a club one.
- Members who can add or suggest events have **Add an event** (or **Suggest an event**) as a button
  in the bottom corner, in reach wherever they've scrolled to.

Your teams' matches from PlayHQ appear in the calendar too, for example "Mixed Open A v Rockets"
with the venue and court. A match with no time yet, which includes most byes, shows as an all-day
event. Match times follow PlayHQ, so a changed time shows once an admin refreshes the fixtures.

Tap an event to see when and where it is. Tap the location to open it in maps, or **Copy** to copy
the address.

#### Events your coaches and managers add

When the club switches on **Squad and team events**, a squad's or team's coaches and managers add
its events in the app: training, games, meetings, social events and anything else. They sit in the
calendar beside everything else, in that squad's or team's colour, with its name under the time,
and they work like any other session: **Next up** on Today, **Can't make it**, **Take attendance**
and session plans (see [A session's page](#a-sessions-page)).

- **Who sees them**: everyone in that squad or team, which is its athletes, their parents and
  guardians, its coaches, managers and physios, plus admins. Nobody else in the club does. An event
  marked for coaches and managers only, such as a selection meeting, is seen by that squad's or
  team's coaches and managers and admins alone.
- **A cancelled event stays on the calendar**, crossed out and marked **Cancelled**, so you can
  see it's off instead of wondering where it went. Its page says who cancelled it. A cancelled
  event has no **Can't make it** or **Take attendance**, and isn't offered as **Next up**.
- The event's page shows any note your coach wrote, and who added it.
- You only read these events: there's nothing to answer or reply to.

Each squad and team has its own colour, which the app chooses. Colours an admin picked for the
club's calendars are kept for those calendars, so a team never looks like the club calendar. A
squad and a team can share a colour, because a squad's work ends as its teams start.

#### Calendars kept in the app

A club calendar is kept in one place: either in Outlook, where the app shows what Outlook has, or
in the app, where admins add its events. You don't need to know which: both look the same in your
calendar, and you see a calendar only if an admin shares it with you. An event on a calendar kept
in the app can be cancelled like a squad's or team's: it stays, crossed out and marked
**Cancelled**. Coaches, managers and committee members can suggest an event for one (see
[Suggesting an event for a club calendar](#suggesting-an-event-for-a-club-calendar)); a suggestion
isn't on anyone's calendar until an admin adds it.

**A calendar on your phone.** For a calendar shown to everyone in the club, an admin may send you
a phone link in a message. Add it to your phone's calendar app as a subscribed calendar (on an
iPhone, **Settings > Apps > Calendar > Calendar Accounts > Add Account > Other > Add Subscribed
Calendar**; in Google Calendar on a computer, **Other calendars > + > From URL**) and the club's
events show beside your own, each with its name, time and place. Your phone only reads them and
checks for changes on its own timetable, often a few hours and up to a day for Google Calendar, so
the app is always the most up to date. Keep the link to yourself: anyone who has it sees those
events without signing in. If it stops working, the admin has reset it or turned it off.

<img src="user-guide/team-events-calendar.png" width="210" alt="A coach's calendar with Add an event in the bottom corner, their team's events in the team's colour, a cancelled event crossed out and a club event in the club's colour">
<img src="user-guide/team-event-athlete.png" width="210" alt="A training session a coach added, as an athlete sees it: when and where, Can't make it, the coach's note and who added it">
<img src="user-guide/team-event-cancelled.png" width="210" alt="A cancelled event: the name crossed out and Cancelled by Cam Roberts">

<img src="user-guide/calendar.png" width="210" alt="Calendar list view: List, Month, Today and the filter button on one row, and each event's place on its own line">
<img src="user-guide/calendar-month.png" width="210" alt="Calendar month view, with the chosen day's events under the grid: day 2 of a three-day trip">
<img src="user-guide/event.png" width="210" alt="Event details">

#### A session's page

Under when and where it is, a training session, game or club event shows what you can do about
it. You see only what applies to you, so most members see one or two cards and some see none:

| Card | Who sees it | What it does |
| --- | --- | --- |
| **Can't make it** | Athletes in the session's squad or team, until the session ends. For a session on a calendar shared with everyone in the club or with **Athletes**, every athlete. | Opens **Report an absence** with the session's day already chosen (see [Your attendance and absences](#your-attendance-and-absences)). |
| **(Your child's name) can't make it** | Parents and guardians, one card for each child, when you're in the session's squad or team, or the session is on a calendar shared with everyone or with **Athletes**. | The same, for that child (see [Your child's attendance](#your-childs-attendance)). |
| **Take attendance** | The squad's or team's coaches and managers, and admins, on the day of the session and for 7 days after. For a session on a calendar shared with everyone or with **Athletes** and no squad or team of its own, everyone who takes attendance. | Opens the register with the squad or team (or **Whole club**) chosen and the session's name filled in (see [Taking attendance](#taking-attendance)). |
| **Session plan** | Anyone who can already read a plan written for that squad or team on that day: the coach who wrote it and everyone it's shared with. | Opens the plan. |
| **Add a session plan** | The squad's or team's coaches, and admins, while there's no plan for it that they can read. | Starts a plan with the squad or team, name, day, times and place filled in from the session (see [Session plans](#session-plans)). |
| **Check-ins** | The squad's or team's coaches, on the day. | Says how many athletes have checked in today and how many are flagged, and opens that squad's or team's check-ins (see [Athletes' check-ins](#athletes-check-ins)). |

The cards are shortcuts and nothing more: each opens a screen you could already reach from your
tabs, and that screen's own rules decide what you see and can save. So a card never shows you
anything new, and a card is missing while the club has its feature switched off (Attendance,
Session plans or Daily check-ins). **Take attendance** is also under **Next up** on
Today. An event on a calendar shared only with other roles or a safeguarding
post, such as a committee meeting, isn't a session athletes attend, so it has no cards.

<img src="user-guide/session-athlete.png" width="210" alt="A training session as an athlete sees it: when and where, then Can't make it and the session plan shared with them">
<img src="user-guide/session-coach.png" width="210" alt="The same session as its coach sees it: Take attendance, the session plan and today's check-ins">
<img src="user-guide/session-parent.png" width="210" alt="The same session as a parent sees it: one Can't make it card for each child, and the session plan">
<img src="user-guide/calendar-fixtures.png" width="210" alt="Matches from PlayHQ in the calendar">
<img src="user-guide/calendar-shared.png" width="210" alt="A physio's calendar with the calendar shared with physios and statisticians">

### Squads and teams

**My squads and teams** in the **Team** tab shows everyone in your squad or team, with their
position: Head Coach, Assistant Coach, Manager, Physio, Athlete, Final team athlete or Training
partner. Athletes come first, a line each, under **Final team**, **Training partners** or
**Athletes**. The coaches, managers and physios are behind **Staff** at the end: tap it to see
them. A line above the list counts everyone, such as "12 athletes, 3 staff". Captains, vice
captains and club captains are marked under their name. If you're in more than one squad or team, tap a name at the top to
switch. When you're in a squad and a team, each name says which it is ("20 & Under · Team",
"20 & Under · Squad") unless the name already does ("20 & Under Squad"), and your team comes
first. A line under the names says your own place in
the one you've chosen, such as "Team · Final team athlete". It is names and positions only:
there are no photos and no profile pages, and tapping a name does nothing (a team's coach opens
an athlete's [game goals](#game-goals-1) that way).

The squad or team's coaches, managers and physios have the athletes who need something at the
top, under **Needs a look**. Coaches and physios, who already see the athletes' injuries, see a
status under the name of an athlete with a current injury: **Injured**, **Clearance asked for**,
or **Clearance to review** when it is waiting for them. Tapping that status opens the injury. For
14 days after an athlete is cleared, a green **Cleared** shows instead, and they're back in their
usual place. Its managers see the same **Injured** or **Cleared** marker, with
nothing to open and nothing about the injury. For an athlete under 18, no one but an admin sees a
marker until a parent has given consent for injuries. Athletes and parents never see a status
beside a name, not even their own.

Above the people is a short list of what you can do in that squad or team, and each row opens
its screen in one tap: a team's [game goals](#game-goals) for its athletes and coaches when Game
goals is switched on, **Medical and emergency details** for its coaches, managers and physios,
and **Choose captains** for a team's coaches. You only see the rows that are yours. Everything is
on this one screen: there is no separate page for a squad or team to open.
In a club without squads the list is called **My teams**.

<img src="user-guide/team-athlete.png" width="210" alt="An athlete's Team tab: My attendance and Injuries, then the switch between their team and squad, My game goals and Played games, and everyone in the team by name and position">

### Club awards

If the club has turned on awards, when it runs an award vote that includes you, it appears in your to-do list and on the
**Awards** card in the **Team** tab (in **Me & Help** if you have no Team tab) once voting opens. The card
shows only while a vote or nomination is open to you, and goes when it closes. An admin can set a day for voting to open; until then you don't
see the award at all, and the app won't take a vote for it. Who can vote depends on the award: for example, every member votes for Volunteer
of the year, and athletes vote for their own team's Players' player. When an award has a winner for
each squad or team, you only see and vote for members of your own squad or team, even if it is open to
every member; committee members and admins vote in every squad's and team's part of such an award when it names them. Club-wide awards are open to everyone, or to the roles the club chose. Parents and
guardians, physios, statisticians, guests and temporary helpers don't vote, because they needn't be
club members. Someone with one of those roles who is also an athlete, coach, manager, committee
member or admin votes in that role.

1. Tap the vote. It shows the award, what to think about, and when voting closes.
2. Tap who you're voting for. For a 3-2-1 vote, tap three people in order: first place gets 3
   votes, second 2 and third 1. Tap someone again to take them off.
3. Tap **Vote**.

You can't vote for yourself. You can change your vote until it closes: open it again, change your
picks and tap **Change my vote**. Votes are secret. Nobody, admins included, can see who you voted
for, and only admins see the results.

Match awards, such as a coach's MVP, open for voting when each match starts and stay open for
the time the club set for that award (two days unless the club changed it), never past the
award's closing date. If the award has a day voting opens, only matches from that day on get a
vote. Each vote shows when it closes.

**Nominations.** Some awards start with nominations. While they're open, the award is under
**Waiting for your nomination** on **Awards** and in your to-do list as "Nominate for ...". Tap it,
tap the person (or up to two or three people, as the award says) you nominate, and tap
**Nominate**. You can't nominate yourself. Adults can add a line on why, for the admins; members
under 18 just pick names. You can change your nominations until they close. Nominations are
secret: only admins see them, and nobody, admins included, sees who nominated whom. When voting
opens, the ballot holds the people nominated, unless an admin took someone off.

**Score cards.** Some awards with a winner for each squad or team use a score card instead of
places. Each person you can vote for is on a row: tap a row and pick a score from 0 to 10 (or 0
to 5), and the next person opens. Tap **Skip** for anyone who didn't play. Tap **Send my
scores**, or **Change my scores** later. The highest total wins.

<img src="user-guide/awards.png" width="210" alt="Award votes open to you">
<img src="user-guide/award-vote.png" width="210" alt="A 3-2-1 vote">
<img src="user-guide/award-nominate.png" width="210" alt="Nominating for Club person of the year, with a reason for the admins">
<img src="user-guide/award-score-card.png" width="210" alt="A score card after a match: each athlete scored from 0 to 10">

### Club milestones

If the club has turned on **Milestones**, a **Milestones** card celebrates its people: 50 games for
the club and every 50 after, 5 years with the club and every 5 after, an adult's new club record or
a test goal they reached (if the club keeps club records and tests), and anything else an admin adds,
such as a captaincy or a state selection. It's in your **Team** tab if you play, coach,
manage or are a physio, in **Family** if you're a parent, and in **Club** for the committee and
admins. Tap it for the wall, newest first: the last 12 months, and **Earlier** for the rest. Nothing
shows until an admin approves it, and there's nothing to like, share or reply to.

- **Children's milestones** show only with a parent's yes (see [Giving consent](#giving-consent)),
  by first name and last initial, such as "Jordan S.", never their surname or a photo.
- **Members under 18** see the same wall as everyone else, except club records, which they never
  see (see [Club records](#club-records)).
- **Leaving the wall.** If you're 18 or over, **On the milestones wall** under **Milestones** on
  **Your details** (in Me & Help) is on to start. Turn it off and nothing of yours is suggested or shown,
  even to you; turn it back on to return. It saves as you change it.
- Guests, temporary helpers and someone whose only role is Studio don't see the wall.

<img src="user-guide/milestones-card.png" width="210" alt="The Milestones card in the Team tab">
<img src="user-guide/milestones-wall.png" width="210" alt="The milestones wall, last 12 months">
<img src="user-guide/milestones-child.png" width="210" alt="The milestones wall for a member under 18, the same as everyone's">
<img src="user-guide/milestones-leave.png" width="210" alt="On the milestones wall, on Your details">

### Integrity training

If the club has turned on integrity training, each season it lists the integrity training its members must complete, such as Sports
Integrity Australia's Safeguarding in Sport or anti-doping courses, with a due date. Training is
set for roles (for example athletes and coaches), across the whole club or only some squads and
teams, so junior and senior athletes can have different courses.

Training you still need to complete shows in your to-do list on Today with its due date, and on the
**Integrity training** card. If you have more than two courses outstanding, the to-do list shows
them as one item with the soonest due date that says whose they are, such as "Complete 3
integrity training courses for you and Jordan"; open it to see each course. To complete it:

1. Tap **Open the course** and do the course on the provider's website. Download or photograph
   the certificate of completion at the end.
2. In the app, tap the to-do item or **Add a certificate** on the Integrity training screen.
3. Under **Certificate achieved**, tick each course the certificate shows you completed (or, for a
   parent uploading for their child, that the child completed). If one
   PDF holds several certificates or badges, tick them all and attach it once: each ticked course
   is checked with that file.
4. Choose the day you completed it, attach the certificate (a PDF or photo, up to 10 MB), add a
   note if you like and tap **Send for checking**.

The training then shows **Waiting to be checked** until a committee member or admin approves it
(**✓ Approved**). If they send it back, you'll see their note and the to-do comes back so you can
upload a new certificate. Certificates can't be removed once they're sent, so the club keeps a
record. Overdue training says **Overdue since** its due date.

<img src="user-guide/training-athlete-today.png" width="210" alt="Integrity training in an athlete's to-do list">
<img src="user-guide/training-athlete.png" width="210" alt="An athlete's integrity training">
<img src="user-guide/training-submit.png" width="210" alt="One certificate ticked for three courses">

### The code of conduct

If the club asks members to accept its code of conduct in the app, every member accepts it once a
season. Clubs that already have members sign it another way, such as in their PlayHQ registration,
can leave this off. When it's on, your to-do list says **Accept the code of conduct** until you have. Open it, tap **Read the code of conduct**,
then tap **I agree** to accept the words shown:

> I've read the club's code of conduct and I'll follow it at training, at games and online.

The club keeps your name, the date, the words and the policy version as its record, and keeps it
if you later delete your account. Each season's
acceptance is listed under **Accepted** on the same screen. When the club starts a new season, the
to-do comes back.

Athletes under 18 with a parent or guardian linked don't accept it themselves: a verified parent or
guardian goes through it with them and accepts it for them (see [The code of conduct for your
child](#the-code-of-conduct-for-your-child)). Until an admin has verified one of their parents or
guardians, nobody can accept it for them: the athlete's code of conduct screen and the admin's
list both say **Waiting for verification**. Guests aren't asked, and temporary helpers accept it
when they join.

<img src="user-guide/conduct.png" width="210" alt="Accepting the code of conduct, with last season's acceptance below">

### Season KPIs

When the club turns on **Season KPIs**, coaches, managers and athletes can be given measures of
what they're working to achieve by the end of the season. They're different from game goals, which
are about one game. Each belongs to one person in one squad or team for that season.

**A development plan for assistant coaches.** Season KPIs are how a head coach works with each
assistant coach on their coaching development: the head coach sets their KPIs or OKRs for the
season, they record progress, and the two talk through each review. The committee and admins see
every assistant coach's plan, its progress and its reviews, can add to it, and admins can save them
all as a PDF for the board.

- **Who sets them.** The committee and admins set them for the coaches and managers of any squad
  or team. A head coach sets them for the assistant coaches of their squad or team. The coaches of a
  squad or team set them for its athletes.
- **KPI or OKR.** Whoever sets one chooses each time. A **KPI** is one measure with a target, such as
  "Squad attendance of 85%". An **OKR** is an objective, such as "Become a reliable goal shooter",
  with up to 5 **key results** that show it's been achieved. Each measure is either **a number**
  with a target and an optional unit and starting point (marked **Lower is better** for something
  like turnovers), or **done or not done**. A person can have up to 10 KPIs and OKRs in a squad or
  team.
- **Progress.** The person and whoever can set their KPIs both record where each measure is up to
  during the season: a number, or **Mark as done**. A bar shows how close it is to the target, and
  the last update shows who made it and when.
- **Results.** At the end of the season, whoever sets the KPIs records each one's **Result**:
  **Met**, **Partly met** or **Not met**, with an optional note. The person can't record their own
  result.
- **Reviews.** An admin sets the season's review dates, such as a mid-season and an
  end-of-season review (see [Season KPI reviews](#season-kpi-reviews)). From a week before each
  date, whoever set a person's KPIs has **Write …'s KPI review** on their to-do list until they
  write it. Each reviewer writes their own note (a head coach and the committee can both review an
  assistant coach), and the person sees every note. The person then has **Confirm your KPI review was
  done** on theirs, and taps **Confirm this review was done** once they've talked it through. If a
  note is changed afterwards, they confirm that one again. The person can also add **Your own view** at each review; whoever sets their KPIs
  can remove it if it shouldn't be there.
- **Past seasons.** When an admin archives a season, its KPIs, results and reviews stay, under
  **Past seasons**, and can be read but not changed. KPIs don't carry over to the next season.

Open **Season KPIs**: it's in **Team** for your own and for the people you set them for, in
**Family** for your children's and in **Club** for the committee. **Yours** lists your own KPIs in each squad or team you're
in; below are the people you set KPIs for, by squad or team, with how many results and reviews are
in.

Who sees them: an athlete's KPIs are seen by the athlete, their coaches, their parents or
guardians if they're under 18, and admins. Teammates never see each other's, and the committee
doesn't see athletes'. A coach's or manager's KPIs are seen by them, the committee and admins, and
an assistant coach's by their head coach too. Athletes and parents never see coaches' or
managers'.

<img src="user-guide/kpis-coach.png" width="210" alt="Season KPIs: your own, and the athletes and assistant coaches you set them for">
<img src="user-guide/kpis-athlete.png" width="210" alt="An athlete's OKR with progress towards each key result">
<img src="user-guide/kpis-review.png" width="210" alt="A KPI review waiting for the athlete to confirm it was done">

### Community hours

When the club turns on **Community hours**, athletes log the time they give back to the club and
its community, such as helping at a junior clinic, scoring or setting up courts, and the committee
approves it. The club sets a **target** in hours for the season. Some athletes have **extra hours**
on top, under a name the club chooses, such as "AUSTEAM", shown as "Target 4 hours + 2 AUSTEAM".
Community hours are for athletes unless an admin also gives them to **coaches** or **managers**
(see [Community hours target and extra hours](#community-hours-target-and-extra-hours)): then a
coach or manager has a target too, logs their own hours, and finds **Community hours** in **Team**,
just as an athlete does. Nobody else has a target.

Open **Community hours**: it's in **Team** for athletes, coaches and managers, **Family** for a
parent or guardian (and on each child's own page, after **Injuries**, with where that child
stands) and **Club** for the committee and admins.

- **Where you stand.** The screen leads with your approved hours against your target, such as
  "2.5 of 6 hours", with a bar, what's left to do and any hours still waiting for the committee.
  Only approved hours count. Once you reach the target it says so.
- **Log hours.** Tap **Log hours**, pick the day, tap the hours (or type them, in half hours) and
  say what you did and where, then tap **Send for approval**. The day can't be in the future or
  more than a year back. There are no photos to add. The committee and admins read what you write.
- **While it's waiting**, you can **Change** it or **Withdraw** it. Once it's approved it can't be
  changed.
- **If it's sent back**, it moves to the top with the committee's reason, and you get a to-do,
  **Fix your community hours**. Tap **Fix and send again**, correct it and send it again.
- **Your logs** are listed under your hours, newest first, a few at a time, with earlier seasons
  folded away under **Earlier seasons**.
- **Hours an admin added.** An admin can add hours for you by hand, for example for something you
  did before the season started, or take hours away to fix a mistake. It shows above your logs as
  **2 hours added** or **1 hour taken away**, with the reason, the admin's name and the day, and
  counts straight away.

There's no leaderboard, and the app never reminds you about hours still to do by itself. An admin
can choose to send a reminder: then you get a to-do, **Log your community hours**, saying how many
hours you have left. It goes once you've logged enough (hours waiting for the committee count),
after the time the admin chose, or when they stop it. Your teammates never see your
hours. Your coaches and managers see your totals, not what the hours were for; the committee and
admins see your logs so they can approve them; and if you're under 18 your parents or guardians
see them and can log hours for you (see [Your child's community hours](#your-childs-community-hours)).

Coaches and managers open **Community hours** in the **Team** tab for **Athletes’ hours**: how many
of their athletes have reached their target, and each athlete's approved hours against their
target, with **Still to do**, **Reached** and **All** to choose between. It shows totals only, and
nothing opens. Coaches and managers never see each other's hours or approve anyone's, and log
their own only when the club gives community hours to coaches or managers.

<img src="user-guide/community-hours-athlete.png" width="210" alt="An athlete's community hours: 2.5 of 6 hours with AUSTEAM hours, Log hours, a log sent back with the reason and the logs under it">
<img src="user-guide/community-hours-log.png" width="210" alt="Log hours: the day, the hours to tap and what you did and where">
<img src="user-guide/community-hours-coach.png" width="210" alt="Athletes' hours for a coach: how many have reached their target and each athlete's total">

### Community opportunities

**Community hours** has a second tab, **Opportunities**: things the committee and admins post that
athletes can sign up to, such as helping at a junior clinic or marshalling a fun run. Each one
shows the day and times, where it is, the hours it gives each athlete and how many places are
taken. You never see who else signed up, only the count.

- **A new one.** You get one to-do, **New community hours opportunity**, which goes once you open
  the tab. The tab says how many are new. There are no reminders after that.
- **Sign up.** Open the opportunity and tap **Sign up**. If there's room you have a place straight
  away.
- **When it's full**, the card says how many are waiting and the button is **Join the waiting
  list**. The app tells you your turn, such as "You're 2nd on the waiting list". If a place opens
  before it starts, because someone withdraws or the committee adds places, it goes to whoever
  joined first: there's nothing more to tap, and you get one to-do, **A place opened up for you**,
  which goes when you open the tab. **Leave the waiting list** gives up your turn; joining again
  starts at the back. An opportunity with no limit on places never has a waiting list.
- **If you're under 18**, the button is **Ask to sign up**. Your parent or guardian gets a to-do and
  says yes or no. No place is held for you until they say yes, so it can fill up while you wait. If
  they say no, you can't ask again for that one, but they can still sign you up. You need a verified
  parent or guardian linked to your account to ask. When it's full the button is **Ask to join the
  waiting list**: you join the list once your parent says yes, and that yes covers the place if one
  opens.
- **Run by someone outside the club.** An opportunity run by another organisation says who runs it.
  Under 18s can sign up only when it names an adult from the club who will be there and holds a
  current Working With Children Check; otherwise it says **18 and over**. The organiser gets
  nothing about you from the app.
- **Withdraw.** Until it starts you can tap **Withdraw**. Your place goes to the first person on
  the waiting list, or back for someone else when nobody is waiting.
- **On your calendar.** An opportunity you have a place on shows on **Today** and your
  **Calendar**, with the place, the time and the hours. Tap it, then **Open the opportunity**. One
  you're only waiting for doesn't show. A parent sees their child's, and the club adult named on
  one sees it too. Nobody else's places are on your calendar, and it isn't in a phone calendar
  link.
- **Afterwards**, the committee confirms who came. When they tap that you came, your hours are
  logged and approved in the same step: you don't log them yourself, and they can't be changed or
  withdrawn. If you're marked as not there, no hours are logged.
- **If it's cancelled**, it shows as **Cancelled** and nobody is given hours for it.

Only athletes sign up. The committee, the admins and the club adult named on an opportunity can
read who signed up and who is waiting; your teammates, other parents, and coaches and managers who aren't named on it
see the count only.

A coach, manager, committee member or admin named as **the club adult who will be there** opens
the opportunity and taps **Who signed up** to read the list. They don't confirm who came unless
they're on the committee or an admin.

<img src="user-guide/community-opportunities-list.png" width="210" alt="The Opportunities tab: three opportunities with the day, place, hours and places taken, one showing You have a place, and Finished folded away">
<img src="user-guide/community-opportunity-child.png" width="210" alt="An opportunity for an athlete under 18: Ask to sign up, and a line saying a parent or guardian says yes first">
<img src="user-guide/community-opportunity-waiting.png" width="210" alt="A full opportunity for an athlete on its waiting list: You're 2nd on the waiting list, and Leave the waiting list">

### Tours

When the club turns on **Tours**, an admin sets up a tour, such as a weekend away to play the
Diamonds or ten days at nationals, and picks the touring teams. Each touring team's managers make a
**roster** of jobs for the team: meals (prep and cleanup), collecting the team bag at the airport,
picking up ice on the way to games, or anything else. Open **Tours** (in the **Team** tab for the
team's athletes, coaches, managers and physios, **Family** for parents) and tap your team.

- **Mine** comes first, with the jobs you've been given listed under each day, and how many you
  still have to accept. Tap the tick beside a job to accept it, or **Accept all** for the lot. Tap
  the job itself for **Done**, once it's done, or **Can’t do it**: it goes back to your manager to
  give to someone else, with nothing to write.
- **By day** shows every job on each day of the tour and who has it, so the team can see who is
  doing what. Opens on today during the tour.
- **To-dos.** When you're given jobs you get a to-do, **Accept 2 tour tasks**, and on a day you
  have a job, **You have a tour task today**. Neither says what the job is, so nothing shows on a
  locked phone.
- A day the manager **skipped**, such as dinner prep when the team eats out, shows as
  **Skipped**: nobody needs to do it.
- **Going** lists who is on the tour: the team's people, and anyone brought in for it (see
  [Bringing athletes in for a tour](#bringing-athletes-in-for-a-tour)). An athlete marked **Not
  touring** isn't on the tour: no jobs, and it isn't on their calendar.
- **Training partners** aren't on the team's tours unless the head coach or an admin takes them
  on one. Until then they and their parents don't see the tour at all: no Tours card, no roster,
  no jobs or to-dos, and nothing on the calendar. Once taken on, a training partner is on that
  tour like the rest of the team, marked **Training partner** on **Going**.
- **On the calendar.** Each tour shows on the **Calendar** by itself, across every day from its
  first to its last, in your team's colour. Tap it and **Open the tour** to go to the roster. The
  entry comes from the tour, so it's changed there: the touring team's coaches and managers see
  **Edit**, which tells them to ask an admin to update the tour. Athletes, parents and physios
  don't see Edit.
- **On Today.** From a week before it starts until its last day, the tour shows in the small
  **Holidays and tours** card above Next up, with which day of the tour it is, rather than in
  Next up (see [Today](#today)).

The touring team's coaches, managers and physios, everyone on the tour, the parents of its athletes
on the tour, and admins
see the roster. Nobody else does. There are no comments or replies on a job.

<img src="user-guide/tours-roster-athlete.png" width="210" alt="A tour roster for an athlete: Mine first, with jobs listed under each day and a tick beside each to accept it">
<img src="user-guide/tours-roster-day.png" width="210" alt="A tour roster by day: each job that day with who has it and whether they've accepted, done it or the day is skipped">
<img src="user-guide/tours-event.png" width="210" alt="A tour on the calendar: its days, Open the tour, and Edit, which tells the team's manager to ask an admin to update the tour">

### Raising a concern

**Raise a concern** is at the top of every tab, under **Safety** in **Me & Help**, and on the one
screen people see before they're approved. It's for anyone signed in: athletes, parents,
coaches, guests and people still waiting for approval. Use it for anything that worries you about a
child or about how someone at the club behaves. You don't need to be sure. The same link is on the
daily check-in screen, on every injury and, as **Report this message**, on every message, so the
concern notes where it came from. When you report a message, the screen shows the message you're
reporting, and the concern keeps its own copy of it: what it said, who sent it and when. The people
who look into it can read the message even if it's later removed under the club's keep periods.
Only a message you received or sent can be reported this way.

If a child is in danger now, tap **Call 000**. It's at the top of every step. Under it, **Helplines
and club contacts** opens everyone else to talk to: the club's **Child Safety Officer** and **Complaints
Manager** (every one, if the club has named more than one), the sport's governing body if the club has added it,
Kids Helpline and the Safe Sport Hotline. Tap a number to call it.

Raising a concern takes three short steps, and only the first has to be filled in. **Back**, or your
phone's own back button or swipe, goes to the step before and keeps what you've written.

1. **What happened?** Say it in your own words, and whether a child's safety is involved.
2. **Who and when?** Leave blank anything you don't know.
3. **Show your name?** Choose, then tap **Send to the club**.

In step 2, under **Who is it about?**, start typing a
name and tap a coach, manager, physio, committee member, admin or temporary helper to add them: they
appear straight away in the box under the search, with a ✕ to take them off. You can name up to 10
people. The list never shows athletes or parents, so nobody can browse the club's children here;
describe anyone else under **Anyone else, in your words**. Then say when it happened. In step 3, choose
**Show my name** or **Don't show my name**. If you hide your name, the people who look into it won't see who you are,
so they can't ask you more; the app still keeps it with your account so you can follow it. If you
show your name, say whether they can contact you and how.

The Child Safety Officers, the Complaints Managers and admins see it straight away, but nobody
you named ever does, even if they're one of them. Your list shows the names you gave, never names
added later by the people looking into it. **Concerns you've raised** on the same screen
shows each one, its reference (such as C-0007) and where it's up to: Received, Referred, Being
looked into or Closed. Quote the reference if you talk to the club about it.

<img src="user-guide/raise-concern.png" width="210" alt="Raise a concern, step 1 of 3: Call 000 at the top, helplines and club contacts folded under it, and what happened">
<img src="user-guide/raise-concern-contacts.png" width="210" alt="Helplines and club contacts opened, with everyone to call">
<img src="user-guide/raise-concern-form.png" width="210" alt="Step 2: who it's about, named under the search, anyone else in your words, and when">
<img src="user-guide/raise-concern-name.png" width="210" alt="Step 3: show your name or not, and how to reach you, then Send to the club">
<img src="user-guide/report-message.png" width="210" alt="Reporting a message: the message is shown on the form and a copy is kept">

### Deleting your account

**My account**, near the end of **Me & Help**, shows the Apple or Google account you sign in
with and your club. **Delete my account** sits on its own at the bottom of it, in red, so it can't
be tapped by mistake for **Switch club** or **Sign out**. It opens the **Delete account** screen,
which permanently deletes your account at the club you're in: your profile, your squad and team places, guardian links, your personal tasks and your
messages inbox. Messages you sent to a group stay with the people who received them. Tap
**Delete my account**, then **Delete my account permanently** to confirm. If you signed in with
Apple and you're on an iPhone or iPad, Apple asks you to confirm once more with Face ID, Touch ID or your passcode; that also stops
the app using your Apple sign-in (your Apple Account itself isn't changed). Apple's permission is
for the whole app, so if you belong to another club in FirstPass HQ, your account there stays and
Apple just asks you to agree again next time you sign in there. Cancelling Apple's sheet keeps
your account. If Apple can't be reached, your account is still deleted. If the club then can't
delete your account (see below), your Apple sign-in still works: Apple just asks you to agree again
next time. If you sign in again
later, you'll need to ask to join again. Now and then the club has to keep an account for a legal
matter; then the app says it can't be deleted at the moment and asks you to contact a club admin.

The club keeps your injury records after you leave, where only the committee and admins can see
them, for its keep period for injuries (7 years unless the club chose 3, 5 or 10), counted from
when you leave, and then deletes them. Nothing is deleted while the club has **Remove old records**
switched off. Clearance documents may go sooner, after the club's keep period for injury documents. Any
[rehab exercises](#rehab-exercises) stay with the injury; the days you ticked off are deleted with your account.
It also keeps, under your name, your code of conduct acceptances,
any concerns you raised (unless you hid your name) and, if you coach or manage, your season KPIs
and their reviews. If you're a parent or guardian and the only verified one linked to a child
under 18, the screen tells you that your child's app locks again until another parent or guardian
is linked: they see only a new link code to share, and every admin is told. For a child who doesn't
use the app, the screen names them instead and says that nobody can act for them until the club
links another parent or guardian. Deleting your account doesn't
change your PlayHQ registration or club membership, or your account at any other club in
FirstPass HQ.

<img src="user-guide/my-account.png" width="210" alt="My account: the account you sign in with and your club, then Delete my account in red at the bottom"> <img src="user-guide/delete-account.png" width="210" alt="Delete account screen">

<div style="page-break-before: always"></div>

## 4. Athletes

Athletes have the Today, Calendar, Messages and Team tabs, and **Me & Help** (tap your name on Today) has Daily check-in, My
attendance and Injuries, plus Awards while a vote is open, and Integrity training and Season KPIs
when the club uses them. **Team** has your squads and teams, and Session plans once a coach has
shared one. Game goals are in the Team tab too, under your team's name.

Each of these has a short video under **For athletes** in **Video tutorials**, from getting
started to getting help, and captains have one more under **For captains** (see [Video
tutorials](#video-tutorials)).

<img src="user-guide/todo-athlete.png" width="210" alt="An athlete's Today with an overdue injury update and the daily check-in under Needs you">

### Daily check-in

Once a day, answer four questions by tapping the words that fit, from the worst day to the best:

- How did you sleep? **Very poorly**, **Poorly**, **OK**, **Well** or **Really well**
- How does your body feel? **Very sore**, **Sore**, **A little sore**, **Fine** or **Fresh**
- How stressed are you? **Very stressed**, **Stressed**, **Normal**, **Relaxed** or **Very relaxed**
- How's your mood? **Very low**, **Low**, **OK**, **Good** or **Great**

**Four taps on Today.** Tap **Do your daily check-in** under **Needs you** and the check-in opens
over Today. Tap one answer for each question, and the count at the top goes from **0 of 4** to
**4 of 4**. **The last answer saves it.** There is
no Save button: the check-in closes and Today says **Check-in saved for today** for a few seconds,
with **Change** beside it. Close the check-in before the last answer (the cross, or a tap outside
it) and nothing is saved.

**A mistaken tap.** Tap **Change** and the check-in opens with your answers. Each new tap saves
straight away, and **Done** closes it. A check-in is never removed once it's saved, only changed.

**A note, your last two weeks and your training log** are on the full check-in. Tap **Add a note**
or **Last two weeks** on the check-in (the answers you've given come with you), or open **Daily
check-in** in **Me & Help**. There you can add a note for your coach, such as "tight calves after Sunday's
game". The line under the note says who can read it: your coaches if you're 18 or over; if you're
under 18, your parents or guardians, and your coaches once a parent or guardian has given consent.
Tap **Save check-in**. You can change today's answers and note until the end of the day with
**Update check-in**.

Your coaches see your answers so they can adjust training (if you're under 18, once a parent or
guardian has given consent), in the words you tapped. Each answer also counts as a score, from 1
for the first answer to 5 for the last. A score of 2 or less on any question (either of the first
two answers) flags you so a coach knows to check in with you. The club's Child Safety Officer also sees that
you were flagged, the day and your lowest score, but never your answers or note, so someone still
notices if you're not in a squad or team (if you're under 18, once a parent or guardian has given
consent). The check-in says who sees your answers before you answer. On the full check-in, below
the form, you can see your last two weeks in the same words, with low answers marked.
**Save check-in** stays at the bottom of the screen.

Until you've checked in, "Do your daily check-in" stays in your to-do list.

**If you'd like to talk to someone.** The club's **Child Safety Officer** is its welfare contact
for athletes, whatever your age and whether or not you're in a squad or team. At the foot of the
check-in, on Today and on the full check-in,
**Something worrying you? Tell the club safely** raises a concern that goes to them (and the
Complaints Manager and admins), not to your coaches or parents. You don't have to explain much: a
line such as "I'd like to talk to someone" is enough, and you can hide your name (see [Raising a
concern](#raising-a-concern)). Kids Helpline (1800 55 1800) is free, any time.

<img src="user-guide/check-in-sheet.png" width="210" alt="The daily check-in over Today: 2 of 4 answered, Saves when you answer the last one, and every answer in words">
<img src="user-guide/check-in-saved.png" width="210" alt="Today after the last answer: You're set for today, and Check-in saved for today with Change">
<img src="user-guide/check-in.png" width="210" alt="The full check-in: the form, the note and the last two weeks">
<img src="user-guide/check-in-note.png" width="210" alt="Check-in note, saying who can read it">

### Training sessions

Under your check-in, **Training sessions** keeps a log of each training, game or gym session. Tap
**Log a session**, pick the day (today or any day in the past week), **Training**, **Game**,
**Gym** or **Other**, the minutes (up to 300) and **How hard did it feel?** from 1 (very easy)
to 10 (maximal), then **Save session**. You can log up to six sessions a day. Tap a session to
change it or **Delete session**.

Minutes times effort is the session's load: an hour at 6 is 360. The card at the top totals your
sessions, minutes and load, with your average effort, for the last 7 days and each of the three
weeks before, and says how this week compares, such as "Up 40% on the 3 weeks before". A sudden
jump is worth talking about with your coach. The screen's tip: rate each session about 30 minutes
after it ends, and log school, representative and other-club sport too, under **Other**, so your
week adds up.

**A big week.** When the club turns on Training load flags and your week stands out, a card under
your sessions says why, such as "Your training this week is well up on the last few weeks", and
that your coach may check in about how you're going. It's not a warning, just a chance to talk.
Your coaches see the same flag (see [Training load](#training-load)).

Your sessions are seen exactly as your check-ins are: by your coaches (if you're under 18, once a
parent or guardian has given consent) and your parents or guardians. Your teammates, the
committee, physios and admins never see them, and the screen says so. They're removed with
check-ins, after the club's period under Record keeping.

<img src="user-guide/session-log.png" width="210" alt="Logging a training session with minutes and effort">
<img src="user-guide/session-log-weeks.png" width="210" alt="Weekly training load and logged sessions">
<img src="user-guide/session-log-big-week.png" width="210" alt="An athlete's A big week card">

### Game goals

**Game goals** uses the club's PlayHQ fixtures, which belong to teams, so they start once you're
picked for a team. Choose your team under **My squads and teams** in the **Team** tab: **My game
goals** and **Played games** sit under its name, above the people in it.

- **Before a game:** in the 7 days before your next game, tap **My game goals**, which names the
  game and opens it, and add
  your goals, up to 5, such as "win 3 centre pass receives each quarter". Only your next game is
  open for goals. You can change or remove your goals until the game starts (until the end of
  that day if PlayHQ had no start time). Your coaches can add
  goals for you too; those show "set by Coach …" and only a coach can change them. Until the game
  has a goal, yours or a coach's, "Set your goals for …" stays in your to-do list.
- **After the game:** about 90 minutes after the start (the next day if PlayHQ had no start time),
  the game moves to **Played games**: tap it, then the game. For each goal, pick **Achieved**, **Partly** or **Not yet**,
  write a few words about how it went and tap **Save reflection**. You can update it later. For a
  week after the game, "Reflect on …" stays in your to-do list until every goal has a reflection,
  with an item for each game you've played that week. Your coaches' comments show under each goal.
- **Played games** lists this season's games for that team, newest first, 10 at a time; tap **Load more** for
  older ones. Games drop off the list when an admin archives the season.

Your coaches can see your goals and reflections. If you're under 18, your parents or guardians can
see them too, but only you and your coaches set goals, and only you reflect on yours. Bye rounds are
left out.

**Team goals** that your coaches set for the whole team show at the top of the game,
above your own goals. After the game you'll see how the coaches think the team went on each one.
Everyone in the team has a say: tap **Comment** under a team goal, write what you think or what
you'll do to help, and tap **Add comment**. You can comment before or after the game. Your name
shows on your comment, and the team's athletes and coaches and the athletes' parents or guardians
can read it. Team goals stay with the team: its manager and physio can't read them, and neither
can the club's admins or committee. Tap **Remove** on your own comment to
take it down; your coaches can remove any comment.

**Game stats.** When a statistician records your game in FirstPass Vantage, your coaches see your
own figures from it beside your goals, to help them comment on how it went. You and your parents
or guardians don't see them in the app; your coach can talk them through with you. If the club
uses Selections, the selectors on your selection round also see your figures
from games played during the round.

<img src="user-guide/goals-athlete.png" width="210" alt="Game goals: the next game and played games">
<img src="user-guide/goals-set.png" width="210" alt="Adding a goal for the next game">
<img src="user-guide/goals-reflect.png" width="210" alt="Reflecting on goals after a game, with a coach's comment">
<img src="user-guide/goals-team-comment.png" width="210" alt="An athlete commenting on a team goal">

### Your season KPIs

If the club uses [Season KPIs](#season-kpis), your coaches may set you KPIs or OKRs for the season
in your squad or team. Open **Season KPIs** in the **Team** tab and pick the squad or team under
**Yours**. Type where you're up to on a number and tap **Save**, or tap **Mark as done**, as the
season goes. At each review date, read what your coach wrote, tap **Confirm this review was done**,
and add **Your own view** if you want to. Your coaches record the result at the end of the season.
Your coaches and the club's admins see your KPIs and, if you're under 18, so do your parents or
guardians. Your teammates can't.

### Tests and personal bests

If the club has turned on **Tests and records**, the **Tests** card in the **Team** tab opens your
tests: the yo-yo, Bronco, time trials, lifts and any test the club adds. Your coaches record what
they saw at a session, and set you a goal for each test this season.

- **Goals** shows each goal with your best since it was set, a tick when you've reached it, and
  how many you've reached.
- **Personal bests** shows your best in each test and when you did it. If you're 18 or over, a
  lift also shows about how much you could lift once and, if your coach entered it, your lift for
  body weight, such as "1.40 × body weight". HQ never takes or shows your body weight itself.
- **All results** lists every result, newest first, with who recorded it.
- **Your own 1 km or 2 km time.** Under **Personal bests**, **Add your own 1 km or 2 km time**
  adds a time trial you ran on your own. It shows as **Waiting for a coach** and counts for no goal or personal best
  until one of your coaches confirms it. **Take it back** removes it until then.

Nothing is ranked: there are no leaderboards or places, and you never see anyone else's results.
Only you, your coaches and the club's admins see yours, with the selectors of a selection round you're
in seeing those from the days of the round, and if you're under 18, your parents or
guardians too, from **Tests** in their **Family** tab. Athletes under 18 have no lifts
recorded: their tests are the running and conditioning ones, and chin-ups.

<img src="user-guide/tests-goals.png" width="210" alt="Tests: goals this season, with the ones reached ticked">
<img src="user-guide/tests-bests.png" width="210" alt="Personal bests, with an adult's lift for one and for body weight">
<img src="user-guide/tests-own-time.png" width="210" alt="Adding your own 2 km time, waiting for a coach">

### Club records

If the club has turned on **Club records** (with **Tests and records**), **Club records** at the
foot of **Tests**, or on the milestones wall, shows the club's open records: one for each test, the
best result a coach has recorded for an adult, at open level, not by age. Each shows the result,
the holder's initial and surname, such as "S. Ortiz", and the year.

- **Lifts** have two: **Heaviest** (the most weight, then the most reps at that weight) and **For
  body weight** (the ratio the coach entered with the lift, such as "2.00 × body weight for 5
  reps"). Nobody's body weight is taken or shown, nor the weight lifted for that record.
- **Only what a coach saw.** A time you add yourself never sets a record, even once confirmed. A
  tie doesn't take a record: the first to set it keeps it.
- **Adults only.** Only a result from a day the athlete was 18 or over counts, so nobody is on the
  records for something they did under 18. Members under 18 don't see the records.
- **One name for each record.** There are no leaderboards, places or lists of anyone else.
- **Kept like an honour board.** A record stays, with the holder's name, if their result is
  removed with old records or they leave the club, until someone beats it. If a coach removes the
  very result that set it as a mistake, the record goes back to the best result left.

Members 18 or over with a role see the records: athletes, parents, coaches, managers, physios, the
committee and admins. Guests, temporary helpers and someone whose only role is Studio don't. A new
record can also go on the milestones wall once an admin approves it.

<img src="user-guide/club-records-link.png" width="210" alt="Club records at the foot of an adult athlete's Tests">
<img src="user-guide/club-records.png" width="210" alt="Club records: one for each test, lifts with heaviest and for body weight">

### Reporting an injury

1. Tap **Injuries** (in the **Team** tab for athletes), then **Report an injury**.
2. Say where the injury is, what happened and when.
3. Add any restrictions (for example "no jumping") and choose when you expect to be back. It's
   required, but a best guess is fine; a physio update can change it.
4. If it might be a concussion (a knock to the head, face or neck, or any sign of concussion),
   switch on **Possible concussion**. See [Concussion](#concussion).
5. If you've seen a physio about it, switch on **Seen a physio about it** and say who: **The
   club's or team's physio**, or **Someone else**, with their name and practice (for example
   "Dr Sam Lee, City Sports Physio"). Both are needed for someone else.
6. Tap **Report injury**.

If you see someone later, or saw someone else, open the injury and tap **Change who they've seen**
under its details. You or a parent or guardian can change it at any time, and each change goes
in the history. The details say **Seen a physio**: Not yet, Yes, the club's or team's physio, or
Yes with the name and practice.

Your physio at the club (the physio of your squad or team, or the Head Physio) is asked to
confirm the injury, often after looking at it at training. Once they have, the details show
**Physio: Confirmed by Finley Physio** with the day and time; their assessment and when they expect
you back are in the history, and the expected back date changes to theirs. Until then it says
**Waiting for a physio to confirm it**; if the club has no physio for you, it says nothing.

Your coaches, the physios who look after you and the committee can see it straight away. If
you're under 18, they see it only once a parent or guardian has given consent for injuries, and
only committee members cleared to work with children see it; until
then only your parents or guardians and the club's admins see it, and nobody can clear you to play,
because a coach or physio has to see the injury to endorse your clearance. So ask a parent or
guardian to give consent for injuries.
An injury isn't an absence: injured
athletes are still expected at training to support the team. Until you're cleared, whoever takes
attendance sees **Injured** and your expected return date next to your name, and nothing else about
the injury.

<img src="user-guide/injury-report-new.png" width="210" alt="Report an injury form: Seen a physio about it switched on, Someone else chosen, with their name and practice">

### When a coach, manager or physio logs your injury

If you're hurt at training or a game, one of your coaches, managers or physios may log the injury
there and then. You and your parents or guardians are told straight away: your to-do list shows
**Look at the injury Casey Coach logged for you** until you open it. The injury is then yours like
any other: you add the physio's updates and ask for clearance. The history shows who logged it and
their role, for example "Casey Coach (coach)". Logging it doesn't change who sees it.

### Updating an injury

Open the injury to see its details, where its clearance is up to and its history. Under the
details, **Getting cleared to play** lists the four steps in order, ticks the ones that are done
and says under the next one whose turn it is (see [Getting cleared to play](#getting-cleared-to-play)).
While you're injured:

- **Add physio update** records what the physio said, any change to restrictions or your expected
  return date (which is required), and optionally a physio report (up to 10 MB). Adults can attach a PDF or a photo.
  If you're under 18, attach the letter or report as a PDF or a photo of the letter, and switch
  on **This is a photo of the letter** before sending a photo. Never send a photo of the injury
  itself (see [Injury documents and photos](#injury-documents-and-photos)).
- A physio who looks after you can add their own updates too, shown with "(physio)" after their
  name.
- If your expected return date passes, your to-do list reminds you to ask for clearance or change
  the date.

<img src="user-guide/injury-athlete.png" width="210" alt="An athlete's injury: Seen a physio names the outside physio and practice, Physio says who confirmed it and when, then Change who they've seen, Getting cleared to play with 1 of 4 done and Your turn on Clearance asked for, and Add physio update">

### Rehab exercises

When an admin has turned on **Rehab exercises** in [Club features](#club-features) (it starts off),
a physio who looks after you can set exercises on your injury, and you tick them off each day.

- **Do them**: on days you have some, your to-do list says **Do today's rehab exercises**. Tap it,
  then tap the circle beside each one when it's done. Tap again to take it back. Forgot yesterday? You
  can still tick that off; older days can't be changed. Your phone is told once that day, with "You have
  something to tick off today": it never says it's about rehab or an injury.
- **Stop if it hurts more than usual, and tell your physio.** FirstPass HQ only shows what your
  physio wrote. It doesn't choose exercises or give medical advice.
- **See how you're going**: "Done on 5 of 6 days this week". There are no streaks, and a day you
  didn't do is never marked in red. Tap an exercise, or **See the exercises** on the injury, for the
  last two weeks of each.
- **Seeing a physio outside the club?** Open the injury and tap **Add another physio's exercises**.
  Say what it is, how to do it and the days. They're marked **Added by the family**, not checked by
  a club physio. Only you and your parents or guardians can change them; a club physio can see them, and can
  stop one, saying why.
- **They don't run for ever.** Each set has a review date, 2 weeks ahead to begin with and never more
  than 6. If nobody keeps them by then, they stop showing. Your physio reviews theirs; your
  to-do list asks you about the ones you added.
- **When you're cleared to play they stop.** If the clearance is sent back they start again, and
  the days between don't count. Doing them, or not, never decides whether you're cleared.

**Who sees them:** you, your parents or guardians if you're under 18, and the physios who look
after you. Your coaches, the committee and the club's admins see only a line in the injury's history
that rehab exercises are set, never what they are or whether you did them. Your managers and team mates see nothing.

The exercises are kept with the injury. The days you ticked off go with the injury's documents, 1
year after you're cleared unless the club chose another period, once the club removes old records.

<img src="user-guide/rehab-today.png" width="210" alt="Today's rehab exercises: done on 4 of 7 days this week, with each exercise to tick off and yesterday's under them">
<img src="user-guide/rehab-plan.png" width="210" alt="The rehab exercises on an injury: done on 7 of 9 days, the review date, and each exercise with its days ticked">

### Getting cleared to play

When you're ready to return, tap **Ask for clearance** and attach **proof of clearance**, such as a
letter from your physio or doctor. Proof is required. The people who sign it off view it inside the
app, where they can zoom in to read it.

The injury shows where it's up to under **Getting cleared to play**, the same for everyone who can
see the injury:

1. **Injury reported**
2. **Clearance asked for**
3. **Endorsed by a coach or physio** ("Endorsed by a physio" when only a physio can)
4. **Accepted by the committee**

Steps that are done show **Done** with a green tick, and the top of the list says how many are done,
such as "2 of 4 done". The next step is in bold with a line under it saying who acts, for example
"Next: one of the athlete's coaches or a physio endorses it." When the next step is yours it says
**Your turn**, and the buttons for it are right under the list. The list goes once you're cleared.

Two people sign off after you ask, in order:

1. **One of your coaches, or a physio who looks after your squad or team (or the Head Physio),
   endorses it** (status "Waiting for a coach or physio").
2. **A committee member accepts it** (status "Waiting for the committee"). It must be someone other
   than the person who endorsed it. For an athlete under 18, it must be a committee member with a
   current Working With Children Check or a parent volunteer exemption.

If the club has turned on **Only physios endorse clearances**, only a physio endorses it.

**When your physio clears you, you're cleared to play straight away.** Your physio at the club can
clear you without you asking, once you're fit to play (they tap **Clear to play** and write their
assessment), and when you've asked, their endorsement clears you too. Your status shows **Cleared
to play** at once, for you, your parents, your coaches and the attendance registers. It's then
accepted **for the record**: HQ checks it straight away and accepts it itself when every check
passes (your history shows **Accepted automatically**), or else a committee member accepts it
(step 4, "Accepted by the committee, for the record"). HQ checks that it was your own physio, that
proof is attached (for an under 18, the physio's check is current, the proof is the letter and not
a photo of the injury, and a parent has given consent), and that it isn't a concussion. If the
committee sends it back, you're shown as injured again. A coach's endorsement, and any clearance
after a concussion, still waits for the committee.

Nobody signs off their own clearance or their own child's, so a coach or committee member who is
also your parent or guardian leaves it to someone else.

When it's accepted, the injury shows **Cleared to play**. If a coach, a physio who looks after
you or a committee member sends it back, the list goes back to step 2 and says "It was sent back: the note is in the history
below"; fix what they ask and ask for clearance again.

Nobody can remove a document once it's sent, so the record can't be altered later. If the club
removes old records, the files of a cleared injury are removed after the club's keep period: 1
year after it was cleared unless the club chooses 90 days or 3 years. The injury, its history, each document's name, who added it and who
viewed it all stay, and the document shows when its file was removed.

Under each document you see everyone who has opened or shared it, with their role and when (for
example "Viewed by Casey Coach (coach)"), and, for a photo, who confirmed what it shows. Your parents or guardians and the club's admins see the
same list.

<img src="user-guide/ask-for-clearance.png" width="210" alt="Ask for clearance with proof attached">
<img src="user-guide/injury-document-log.png" width="210" alt="An injury document with the list of who viewed and shared it">
<img src="user-guide/injury-document-removed.png" width="210" alt="A cleared injury whose letter was removed after the club's keep period">

### Concussion

Any knock to the head, face or neck, or any sign of concussion, is treated as a possible
concussion: **if in doubt, sit them out**. Whoever reports or logs it switches on **Possible
concussion**, and a physio can mark it later in an update. The injury then shows **Possible
concussion** at the top, and follows
[Netball Australia's concussion policy](https://netball.com.au/news/update-netball-australias-concussion-protocols):

- **See a doctor.** The athlete doesn't train or play until they're cleared.
- **Clearance waits.** You can't ask for clearance until 21 days after the injury (12 days if the
  club runs an elite program and chose 12). The injury shows **Clearance from** with the first day.
- **A doctor's clearance.** Attach the doctor's clearance and switch on **This is a doctor's
  clearance**. The history shows "Confirmed as a doctor's clearance".
- **Only a physio endorses it**, never a coach. A committee member then accepts it as usual.
- **Only a physio can rule it out**, by switching **Possible concussion** off in an update once a
  doctor has said it isn't one. The athlete and their parents or guardians can mark a concussion but
  can't unmark one.

<img src="user-guide/injury-concussion.png" width="210" alt="A possible concussion with its earliest clearance date, and the steps to being cleared saying a doctor's clearance is needed and only a physio endorses it">

### Captains

If you're a **club captain**, a team **captain** or a **vice captain**, you can send
messages:

- **Club captains** can send to **Everyone** in the club.
- **Captains and vice captains** can send to their own team, like its coaches. Squads don't have
  captains.

Open **Messages**, tap **New message** at the bottom right, choose who it goes to, write it and tap **Send**. It
shows in your Inbox marked **Sent**, with who has read it. If you're under 18, your
parents or guardians get a copy of every message you send.

<img src="user-guide/captain-new-message.png" width="210" alt="A captain writing a message to their team">

If the club uses chat groups, captains and vice captains are also in their team's **coaches and
captains** group in your **Messages** inbox, to talk things through with the coaches. If you're
under 18, you can post there while one of the team's coaches is in the group, and your parents or
guardians get a copy of every post (see [Chat groups](#chat-groups)).

Captains and vice captains can also send a poll to their own team, for example to find a
night everyone is free for a team dinner or to check who's coming to a social event. Open
**Surveys** from the **Team** tab, tap **New survey**, choose your team, and add up to 5
questions, each **One choice** or **Several choices**. Choose **Named** to see who picked what and
who hasn't answered yet. Under **Results and dates**, choose **Everyone must answer** if you need an answer from everyone, and
**Share results with the squad or team** to let your teammates see the totals (see [Surveys and
polls for your squad or team](#surveys-and-polls-for-your-squad-or-team)). Your team's coaches and managers see your poll and its results
too, and can close it. If you're under 18, your parents or guardians get a copy of your poll.
**My groups** lists the polls you've sent while you're captain. You read the results in the app;
only your coaches and managers can download them. Polls are on unless an admin switches off
**Captains' polls** in Club features.

<img src="user-guide/survey-captain-new.png" width="210" alt="A captain sending a poll to their team">

### Your attendance and absences

**My attendance** in the **Team** tab shows every session your coaches took attendance for, and
whether you were marked **Present** or **Absent**, over 4 weeks, 3 months or 12 months. The card
itself says where you stand, such as "At 11 of 12 sessions in 4 weeks". You see only
your own marks, not anyone else's. If you're under 18, your parents or guardians see the same.

If you'll be away, tap **Report an absence**, choose the first and last day, pick a reason from your
club's list (such as **Planned holidays**, **Personal illness**, **Caring duties** or **School or uni
exam**), add details if you like, and tap **Report absence**. You can report up to 12 months ahead,
or up to 14 days after if you forgot, for up to 3 months at a time. Your coaches and managers see it
when they take attendance, so they know you're not missing without a reason, and the committee
and admins see it too. Leave medical details
out of the details. An injury isn't an absence: report it under **Injuries**, and still come along
to support the team. **Withdraw** takes an absence back if your plans change. An
absence your parent or guardian reported shows here too, and you can withdraw it.

Report an absence before the session where you can. The club's attendance report counts an
absence as explained only when it was reported before the coach took the register. If you report
it afterwards, it's still sent and your coaches see it, but that session stays an unexplained
absence. When you choose a day already past, the form says so.

The quickest way to say you'll miss one session is **Can't make it** on the session's page: tap
the session under **Next up** on Today or in the calendar. It opens the same form with that session's day chosen,
so you only pick the reason (see [A session's page](#a-sessions-page)).

<img src="user-guide/attendance-family.png" width="210" alt="An athlete's own attendance and reported absences">
<img src="user-guide/report-absence.png" width="210" alt="Reporting an absence">

### Session plans from your coaches

When a coach shares a session plan with your squad or team, **Session plans** shows in the **Team**
tab, with a number for plans you haven't opened yet. If your phone gets the app's
notifications, it also gets one the first time a plan is shared with you, saying who shared it,
the session's name, its squad or team and its day. A plan shared between 8 pm and 7 am doesn't
wake your phone: its notification arrives at 7 am. Each plan shows the session, the day, who
wrote it, and any photos or files, such as a drills sheet. Plans are read only: nobody can reply to
them or react to them. If you're under 18, your parents or guardians can read the same plans.
A plan shared with you for a session also shows as **Session plan** on that session's page in the
calendar (see [A session's page](#a-sessions-page)).

<img src="user-guide/session-plans-athlete.png" width="210" alt="Session plans shared with an athlete">

### Medical and emergency details

**Your details** (in **Me & Help**) has **Medical and emergency details**: up to three
emergency contacts, and your allergies, conditions, medications and action plan, such as what to do
if you have an asthma attack or a reaction. They're for your safety at training and games. Tap a
contact's phone number to call them. Numbers are shown spaced for reading, such as 0412 345 678,
(08) 9123 4567 or +64 9 123 4567.

If you're 18 or over you keep them yourself: tap **Change details**, fill in what's needed, and
tap **Save**, which stays at the bottom of the screen. A contact you've already filled in shows on
one line: tap **Change** beside it to edit or remove it. Each contact needs a name and a phone number. If you're under 18 your parents or
guardians keep them, and you can read them.

The coaches, managers and physios of your squads and teams can open them; if you're under 18,
only once a parent or guardian has given consent for injuries and health information. Admins and
the committee can't. Each time one of them opens your details it's recorded, and **Who has opened
them** shows you (or, if you're under 18, your parents) who and when. Your details go when your
account is deleted.

**Check them once a year.** If you're 18 or over, the club asks you to check your details are
still right once a year. If the club removes old records, details nobody has checked for a while
(2 years unless the club chose longer) are removed, and the date shows under them once the check
is due. Saving them counts as the check. From 30 days before it's due your to-do
list says **Check your medical details are still right**, in amber in the last three days and red
once overdue: open them and tap **Still correct**, or **Change details** if something has changed.
Until you've saved any, your to-do list says **Add your medical and emergency details**. Under the
details you'll see who checked them last and when the next check is due. Admins can see whether
you've checked (but not what your details say) in the [Medical details checks](#reports) report.

<img src="user-guide/medical-todo.png" width="210" alt="Check your medical details are still right in an athlete's to-do list">
<img src="user-guide/medical-check.png" width="210" alt="Still correct under an athlete's medical details when the yearly check is due">

<img src="user-guide/medical-details.png" width="210" alt="An athlete's medical and emergency details, with who has opened them">
<img src="user-guide/medical-edit.png" width="210" alt="Changing emergency contacts and an action plan">

### Selection

If the club uses Selections and your squad or team is in a selection round,
**Selection** shows on **Today** and in **Me & Help** with the round's next date, or when the
next round starts. Each round goes by its own name, such as "Trials", with its phase and round number
under it; one with no name goes by those, such as "Phase 1, Round 2". Tap it to see:

- **Now**: the round running now, its squad or team and dates, and **Assessed against**: the name
  of the criteria set it uses. Under it, two rows open in place:
  - **Dates**: the steps the club has chosen to share, such as when trials are and when teams are
    named, each with its day and **Done** once it has happened. The row shows the next one.
  - **What the selectors look for**: the round's criteria, group by group, with the three steps
    each is seen against.
- **Coming up**: rounds set up for later, each with its dates and criteria set's name; tap one to
  open its dates and criteria.
- **Finished**: a round past its end date that hasn't been closed yet.

The screen starts by saying how it works: selectors watch training, trials and games across the
whole round and write down what they see against the criteria, there's no score or ranking, and the
head coach tells each athlete how they went. You don't see what selectors write, and there's nothing
to answer or send here; ask your coach if you have a question about selection.

**Feedback from your coach.** The head coach talks to you, and can share it in writing too: **What
went well** and **What to work on**. Your phone then says only **There's something new in
Selections**; tap it to read it. The **Selection** card says **Feedback from the coach**, and the
feedback is at the top of the screen with who it's from and the day. If you're under 18, your
verified parents and guardians are told, and can read it, at the same time. You can't reply in the
app; talk to your coach about it. The coach can see whether it has been read. Feedback stays under
**Selection** after the round is closed; the rest of the card goes then.

**Your assessment.** The head coach can add parts of their own signed summary to the feedback, or
share only those. **Your assessment** is then a button under the feedback (or a card of its own when
there are no words with it), with **New** until you open it. It holds only what the coach chose to
show you: your strengths, what to work on next, and the step they gave you for each criterion in the
groups they chose (tap a group to open it), and sometimes their comments and recommendation.
There's no score or ranking, and nothing any other selector wrote. Parents, replies and the coach
seeing when it was read work the same way, and the coach can take it back.

The notification follows your **Selections and session plans** switch (see [Choosing your
notifications](#choosing-your-notifications)) and waits for 7 am if it was shared at
night.

<img src="user-guide/selection-release.png" width="210" alt="Selection for an athlete with Your assessment and New at the top">
<img src="user-guide/selection-assessment.png" width="210" alt="An athlete's assessment from the head coach: strengths, development priorities and a criteria group open with each step">

<img src="user-guide/selection-athlete.png" width="210" alt="Selection for an athlete: the round's dates and what the selectors look for">
<img src="user-guide/selection-feedback.png" width="210" alt="Selection for an athlete: feedback from the coach at the top, with what went well and what to work on">

<div style="page-break-before: always"></div>

## 5. Parents and guardians

Parents and guardians of athletes under 18 sign in with their own Google account (or Apple
account, on iPhone) and ask to join
as **Guardian**, entering the email they used to register their athlete with PlayHQ and, if you
have it, your child's **link code**: the 6-letter code your child's app shows them once they've
asked to join (see [Ask to join the club](#ask-to-join-the-club)). An admin verifies who you are
(against PlayHQ, by sighting your ID, or with the 6-digit code at the top of **Today** (or on your waiting screen), shown under
**Confirm who you are** until you're verified), checks you're the parent or guardian of the child
whose code you entered, and approves you, which links you to them. An admin can't approve you
until you've entered the code of a child under 18 who has been approved. Your child's app
stays locked until a verified parent or guardian is linked to them. A guardian can be linked to
more than one athlete, and an athlete can have more than one guardian.

To add another child later, tap **Add another child** at the end of the **Family** tab. It opens
**Your children**, where you enter their code under **Add another child** (**Enter your child's
code** until you have a child linked). An admin then links you from your page or the child's.

Whenever a guardian is linked to or unlinked from your child, you and your child's other guardians
get a message from **Club safeguarding** in **Messages**, tagged **HQ notification** because HQ sends
it by itself, naming the guardian and the admin who made the change. Your child gets it too if they're 13 or over. If it isn't right, tell the club's Child
Safety Officer or an admin.

<img src="user-guide/message-guardian-notice.png" width="210" alt="The HQ notification guardians get when another guardian is unlinked, from Club safeguarding, sent automatically">

Until an admin links you to a child, the **Family** tab starts with a **Guardian of** card that
says "Nobody yet" and asks for your child's link code. Tap it to open **Your children**, which
holds both ways to add a child: their link code, and asking the club to add a child who won't use
the app. Once a child is linked, the same screen opens from **Add another child** at the end of
the tab.

<img src="user-guide/guardian-children.png" width="210" alt="Your children: the children a parent is linked to, adding another with a link code, and a child who won't use the app">

Each of the jobs in this section has a short video under **For parents and guardians** in
**Video tutorials**, from getting started to raising a concern (see [Video
tutorials](#video-tutorials)).

#### Your children in the Family tab

The **Family** tab has one card for each child you're linked to. A card shows the child's name,
then how they're going:

- **Next**: the next session or match on the calendar for their squads and teams, or for the whole
  club, such as "Training, today 6:00 pm".
- **Attendance, 4 weeks**: how many sessions they were at, such as "11 of 12 sessions".
- **Checked in**: how many of the last 7 days they did their daily check-in. It's only a count: the
  card never says how a day went. It shows once your child has checked in during the last four weeks.
- **Injuries**: "None current" while they have none.

A line is left out while there's nothing to say, or the club has that feature switched off. Under
them is a line for each thing that needs you, in bold with a **!** in a circle beside it: a consent
you still have to give, a current injury, medical and emergency details to add or check, and how
many changes there have been since you last looked (the number also shows on the Family tab). Until
an admin has verified you, it says you're waiting for that. The consents you've already chosen are
on your child's page.

Tap a card to open that child's page. It has everything for that one child, in the same order
every time, so you always know where to look:

| On the child's page | What it opens |
| --- | --- |
| **Attendance** | Their sessions, and where you tell their coaches they'll be away (see [Your child's attendance](#your-childs-attendance)). The row says how many sessions they were at in the last 4 weeks, such as "At 11 of 12 sessions in 4 weeks". |
| **Game goals** | Their goals and reflections for each game. |
| **Check-ins** | Their daily check-ins and notes from the last four weeks. |
| **Injuries** | Their current injuries, in the injuries list you already use. |
| **Rehab exercises** | Today's exercises for their injury, to tick off with them, and how many days are done this week. Only while they have some (see [Rehab exercises](#rehab-exercises)). |
| **Community hours** | Their hours this season against the target, their logs and where you log hours for them (see [Community hours](#community-hours)). The row says where they stand, such as "1.5 of 4 hours", and how many logs were sent back. Only while the club uses community hours. |
| **Consent** | The consents you've given or still need to give (see [Giving consent](#giving-consent)). |
| **Medical and emergency** | Emergency contacts, allergies, conditions and medications, once you're verified (see [Your child's medical and emergency details](#your-childs-medical-and-emergency-details)). |
| **What's changed** | New adults in their groups, guardians, consents and shared documents (see [What's changed for your child](#whats-changed-for-your-child)). |
| **Who has viewed their records** | Everyone at the club who opened their records, once you're verified (see [Who has viewed your child's records](#who-has-viewed-your-childs-records)). |

A row is left out while the club has that feature switched off. The page only ever shows your own
children: a link to another child's page shows "This child isn't linked to you".

<img src="user-guide/family-guardian.png" width="210" alt="A parent's Family tab: a card for each child with what's next, attendance, check-ins and injuries, and what needs the parent">
<img src="user-guide/child-page.png" width="210" alt="The top of a child's page: Attendance, Game goals, Check-ins, Injuries, Consent and Medical and emergency">

As a guardian you:

- **Receive a copy of every message** sent to your athlete, whether it went to their squad, their
  team, all athletes or the whole club. You get each message once, even if you're also in the
  squad. Your copy says which of your children it's for: "Your copy, for Jordan and Riley" in
  the inbox when two of your children are in the same team, and "Copied to you as Jordan's and
  Riley's parent or guardian" on the open message.
- **Receive a copy of every message your athlete sends** if they're a captain, so you see what
  they send to their team or the club. These copies say "Your copy: Jordan sent it" in the inbox
  and "Copied to you because Jordan sent it" on the open message.
- **See your athlete's daily check-ins**, including any note they write, and the training
  sessions they log with their weekly load. Open your athlete's card in the **Family** tab and
  tap **Check-ins** to see the last four weeks. Your athlete is told that you can read their notes.
- **See the calendar and matches** of your child's squads and teams. You follow your child into
  and out of them by yourself: when an admin puts your child in a squad or team you join it, and
  when your child leaves it you leave too, unless another of your children is still in it.
- **See your athlete's game goals and reflections**: the goals they and their coaches set for
  each game, how your athlete thinks each one went, their coaches' comments and the team goals (see
  [Game goals](#game-goals)). Open your athlete's card in the **Family** tab and tap **Game goals**
  to see all their games. You can't set goals or reflect: your athlete and their coaches do that in the app.
  When a game was recorded in FirstPass Vantage, your athlete's coaches also see your athlete's
  own stats from it beside the goals. You and your athlete don't see those figures in the app.
- **Report and update injuries** for your athlete, and ask for clearance, exactly as an athlete
  does (see [Athletes](#4-athletes)). If you look after more than one athlete, choose which one
  when reporting. Proof is the physio's or doctor's letter, as a PDF or a photo of the letter; with
  a photo you confirm it shows the letter, not the injury. If the club allows photos of injuries and
  your identity has been verified, you can choose **The injury** and add one after switching on
  **I consent**; your consent is kept with the photo. Your child can't add photos of injuries.
- **Hear straight away when staff log an injury**: if a coach, manager or physio logs an injury for
  your child at training or a game, your to-do list shows **Look at the injury Casey Coach logged
  for Jordan** until you open it, and it shows under **What's changed**. You then add the physio's
  updates and ask for clearance as usual (see
  [When a coach, manager or physio logs your injury](#when-a-coach-manager-or-physio-logs-your-injury)).
- **Help with rehab exercises**, when the club uses them: open them from your child's page to tick
  them off with your child, or to add the ones a physio outside the club gave them (see [Rehab
  exercises](#rehab-exercises)). The physio sees when you ticked one for them. If your child has no sign-in of
  their own, the daily to-do and its notification come to you.
- **See who opened your athlete's injury documents**: under each document, every view and share,
  by whom and when, and what was confirmed about each photo.
- **See your athlete's attendance and report absences** (see
  [Your child's attendance](#your-childs-attendance)).
- **See what's changed around your athlete**: new adults in their groups, guardians, consents and
  shared documents (see [What's changed for your child](#whats-changed-for-your-child)).
- **See who has viewed your athlete's records**: everyone who opened their injuries, check-ins,
  game goals, season KPIs, test results, named survey answers, medical and emergency details or member record (see [Who has viewed your child's records](#who-has-viewed-your-childs-records)).
- **Complete integrity training** for your athlete, and for yourself if the club sets a course
  for parents and guardians: their training shows in your to-do list and on the **Integrity
  training** screen under their name, and you upload their certificates exactly as they would (see
  [Integrity training](#integrity-training)).

<img src="user-guide/today-guardian.png" width="210" alt="A guardian's Today with nothing waiting">
<img src="user-guide/training-guardian.png" width="210" alt="A guardian's view of their athlete's training, one sent back">
<img src="user-guide/goals-guardian.png" width="210" alt="An athlete's games, opened by their guardian">
<img src="user-guide/goals-guardian-played.png" width="210" alt="A guardian reading their athlete's goals, reflections and coach comments">
<img src="user-guide/check-ins-guardian.png" width="210" alt="A parent reading their child's check-ins and notes">
<img src="user-guide/messages-guardian.png" width="210" alt="A parent's messages, each copy naming the children it's for, and a Club safeguarding notice tagged HQ notification">

### A child who won't use the app

If your child under 18 has no phone, or won't use the app, the club can add them without a sign-in
of their own. They're still in their squads and teams, on the registers and in the club's records,
and you do everything for them.

1. When you ask to join as **Guardian**, on the **Your child** step answer **Will your child use the app?** with **No, they
   won't use the app**, and give your child's name, date of birth and squad or team instead of a
   link code. Already in the club? Tap **Add another child** in the **Family** tab (**Guardian of** until
   a child is linked), then **Add a child who won't use the app**.
2. A club admin verifies who you are and checks your child's details against PlayHQ, then adds
   your child, linked to you. If you were still waiting, you're approved at the same time. Until
   then **Your children** (the waiting screen while you're still waiting) shows what you asked for,
   and you can **Withdraw** it.
3. You get the usual **Club safeguarding** message naming the admin who linked you.

Your child never signs in: they have no email, and nobody can sign in as them. Children under 13
can be added this way, because they never sign in themselves. Everything in this section works for
them as for any child: you give consent, report absences and injuries, keep their medical details,
see their attendance and accept the code of conduct for them. Messages sent to them come to you,
as for any child. When a survey is sent to them, your copy has **Answer for** with their name:
your answers go in as theirs, marked as answered by you. What only an athlete does in person is
left out for them: daily check-ins, logged training, game goals and award votes. Coaches see
**No app** beside their name, so they know why.

A second parent or guardian joins as usual and asks an admin to link them from your child's page.
If you delete your account while you're your child's only verified parent or guardian, nobody can
act for them until an admin links another, and the delete screen tells you so, naming your child.
When your child turns 18 your access ends as it does for any child, and they join with their own
account if they want to keep using the app.

<img src="user-guide/no-app-child-join.png" width="210" alt="A parent asking to join, on the Your child step, with their child who won't use the app">
<img src="user-guide/no-app-child-home.png" width="210" alt="A parent's waiting screen showing the child they asked the club to add">

### Giving consent

Once you're linked and verified, each child under 18 has **Consent** on their page (tap their
card in the **Family** tab), and your to-do list says **Give consent for** them until you have answered the questions the club
needs: injuries always, and check-ins while the club uses Daily check-ins. Open it to
choose who else sees two kinds of information about your child, and whether live streams may
name them with their own stats. Each question has a switch, and a sentence or two on who sees what.
Tap **See exactly what's shared** under it for the full wording, with what happens if you leave it
off:

- **Daily check-ins**: their answers and notes, and the training sessions they log (minutes and
  how hard each felt), are seen by their coaches. When they score low,
  the club's Child Safety Officer sees the day and the lowest score, and so do the physios who
  look after them if the club turns on **Under 18s: also include physios**, never their answers or notes.
  If the club uses Training load flags, the same consent lets their coaches see their load flags
  and the Child Safety Officer see training load patterns, never their sessions. The prompt about
  training while injured also needs consent for injuries.
- **Injuries and health information**: their injuries, restrictions, physio updates and documents
  are seen by their coaches, the physios who look after them and the committee members cleared to
  work with children, who sign off
  clearances. Rehab exercises, when the club uses them, are seen only by the physios who look after
  them, never their coaches or the committee. Withdraw this consent and the physios lose them at once; you
  and your child keep the list until its review date. The medical and emergency details you keep for your child are seen by their coaches,
  managers and physios (see [Your child's medical and emergency details](#your-childs-medical-and-emergency-details)).
- **Stats on live streams**: when the club's games are streamed with FirstPass Studio, your child
  can be named with their own game stats, such as goals, intercepts or Net Points, on screen and by
  the commentators. Without it, streams show only team totals, never your child's own stats; their
  name can still be in the team list, as it is on PlayHQ. This one is optional: your to-do list
  never asks for it. It counts only while your child has at least one verified parent or guardian
  in the app: if none is left, streams go back to team totals until one is verified again, even
  though the consent itself stays on record.

- **Milestones**: while the club uses Milestones, whether your child's milestones, such as 50
  games or a state selection, may show on the club's milestones wall once an admin approves them.
  They show by first name and last initial, such as "Jordan S.", to the club's members who see the
  wall, with nothing to like, share or reply to and no photos. Without it, nothing of theirs shows, even one an admin approved. This
  one is optional too, and never on your to-do list. Like stream stats, it counts only while your
  child has at least one verified parent or guardian in the app.

Until you give a consent, only your child and you see their check-ins, and only your child, you
and the club's admins see their injuries. Their coaches, physios and the committee don't see your
child's check-ins or injuries at all, and an injury can't be cleared to play, because clearance
starts with a coach or physio endorsing it. Whoever takes attendance still sees that your child is injured and when
they're expected back, so they know to expect them at training, but nothing more. Links to the club's policies are under the questions. Nothing changes until you
tap **Save**, which stays at the bottom of the screen.

**When the club turns a feature off or on.** Each question shows only while the club uses what it
covers: **Daily check-ins** while Daily check-ins is on for your child (including when it's on for
their pilot team only), **Stats on live streams** while Live streams is on, and **Milestones** while
Milestones is on for your child. **Injuries and
health information** is always asked, because it also covers your child's medical and emergency
details, even if the club turns Injuries off. If the club turns Daily check-ins off before you've
answered, the question and the to-do go away straight away; if it's turned on again, they come
back straight away, but only if you never gave that consent. A consent you've already given is
never cancelled when a feature is turned off: it's kept, still listed, and still counts when the
feature is turned back on, so you aren't asked again. While the feature is off you still see it on
the consent screen, marked as turned off, so you can withdraw it at any time.

You can change your mind at any time: switch a consent off and save. Every consent given and
withdrawn is kept with who did it, when and the policy version. Tap **What's been agreed before** to see them. Any
of your child's parents or guardians can give or withdraw consent. A consent you gave stays in
force if you later delete your account, kept under your name, until another parent or guardian
withdraws it. Photos of injuries are separate:
you're asked each time (see [Injury documents and photos](#injury-documents-and-photos)).

<img src="user-guide/consent.png" width="210" alt="A parent's consent screen: a switch and a sentence for check-ins and for injuries, with Save at the bottom">
<img src="user-guide/consent-exactly.png" width="210" alt="See exactly what's shared opened under Daily check-ins, with the full wording">
<img src="user-guide/consent-today.png" width="210" alt="Today with Give consent for each child under Needs you">
<img src="user-guide/consent-feature-off.png" width="210" alt="Consent screen while the club has daily check-ins turned off, with the earlier consent kept">
<img src="user-guide/consent-milestones.png" width="210" alt="The Milestones question on a child's consent screen">

### Your child's medical and emergency details

Once you're verified, each child under 18 has **Medical and emergency** on their page (tap their
card in the **Family** tab). Open it and tap **Change details** to add up to three emergency contacts and your child's
allergies, conditions, medications and action plan, then **Save**. A contact already filled in
shows on one line, with **Change** beside it. Any of your child's verified
parents or guardians can change them, and your child can read them. Their coaches, managers and
physios see them once you've given consent for injuries and health information; admins and the
committee don't. **Who has opened them** lists each time a coach, manager or physio opened them.
When your child turns 18 they keep their own and you no longer see them.

**Check them once a year.** One of your child's verified parents or guardians checks their
details are still right once a year; saving them counts. From 30 days before it's due, every one
of you has **Check …'s medical details are still right** on your to-do list until one of you opens
them and taps **Still correct** (or changes and saves them). Until anything is saved it says
**Add …'s medical and emergency details**. If the club removes old records, details nobody has
checked for a while (2 years unless the club chose longer) are removed, and the date shows under
them once the check is due. Admins see whether each child's details have been
checked, but not what they say.

<img src="user-guide/medical-family.png" width="210" alt="Consent and Medical and emergency on a child's page">
<img src="user-guide/medical-edit.png" width="210" alt="A parent changing their child's emergency contacts">

### The code of conduct for your child

If the club asks members to accept its code of conduct in the app, each season a verified parent or
guardian accepts it for each child under 18, and their own to-do list shows **Accept the code of conduct for** your child until one of you
has. Read it, go through it with your child, then tap **I agree** to accept:

> I've read the club's code of conduct and gone through it with my child. We'll both follow it at
> training, at games and online, and I'll follow it as a parent or guardian.

Once one parent or guardian has accepted, it's done for the season for all of them, and the record
shows who accepted it and when. Until an admin has verified you, you can't accept it for your
child, and your child's screen says **Waiting for verification**. If you also coach, manage or sit on the committee, you accept it
for yourself as well.

<img src="user-guide/conduct-today.png" width="210" alt="A parent who coaches, with both code of conduct to-dos">
<img src="user-guide/conduct-child.png" width="210" alt="A parent accepting the code of conduct for their child">

### Who has viewed your child's records

Once you're verified, each child under 18 has **Who has viewed their records** at the end of
their page (tap their card in the **Family** tab). Open it to see everyone at the club who opened your child's injuries, injury documents,
check-ins, game goals, season KPIs, test results, named survey answers, medical and emergency details, selection assessment or member record in the app: their name, their role (coach, manager, physio, admin,
committee or safeguarding contact, or member for anyone else, such as a manager reading named
survey answers), what they opened and when, newest first. Sharing an injury
document is listed too, and so is an admin building a selection audit report that counts the
observations about your child (the report holds counts only; see [Selections](#selections)). Your child's own views and those of their parents and guardians aren't
listed, and opening the same thing again within 30 minutes counts once. When an admin reads the club's
injury report and your child has an injury in it, the list says so. The list stops being
yours to see on your child's 18th birthday. If anything on it worries you, raise a concern (see
[Raising a concern](#raising-a-concern)).

<img src="user-guide/records-family.png" width="210" alt="Who has viewed their records at the end of a child's page">
<img src="user-guide/records-guardian.png" width="210" alt="A parent's list of who has viewed their child's records">

### Your child's attendance

**Attendance** is first on each child's page (tap their card in the **Family** tab). Open it to see the sessions their
coaches took attendance for in the last 4 weeks, 3 months or 12 months, and whether your child was
marked **Present** or **Absent**. You see only your child's marks, never other children's. If your child was marked absent and you didn't expect it,
ask their coach, or raise a concern if it worries you.

Tap **Report an absence** to tell the coaches your child will be away, or was away: choose the first
and last day, pick a reason such as **Planned holidays** or **Personal illness**, and add details if you like. It works
the same as for athletes (see
[Your attendance and absences](#your-attendance-and-absences)), and your child and their other
parents or guardians see what you report. An absent session that matches a reported absence shows as
**Absent, reported**. If plans change, tap **Withdraw** next to an absence you or your child
reported. You stop seeing your child's attendance on their 18th birthday.

For one session, tap **(your child's name) can't make it** under **Next up** on Today or on the
session's page in the calendar: the form opens for that child with the session's day chosen (see
[A session's page](#a-sessions-page)).

<img src="user-guide/family-attendance.png" width="210" alt="Attendance, first on a child's page">

### Questions in your child's messages

When a message to your child asks a question, your copy shows **Answer for** and your child's
name with the answers to pick from. Either of you can answer, and the first answer stands: after
that, you both see what it was, who gave it (your child or which parent) and when. Nobody can
change it. If you're in the squad yourself, as a coach for example, you answer for yourself too.
The sender and the squad or team's coaches and managers see the answer; other families never
do. You can't answer a question your child sent as captain.

<img src="user-guide/message-question-guardian.png" width="210" alt="A parent answering a question for their child">

### Your child's session plans

When a coach shares a session plan with your child's squad or team, you can read it too, under
**Session plans** in the **Family** tab, until your child turns 18. If your phone gets the app's
notifications, it gets one the first time a plan is shared with your child's squad or team;
either way, look for the number on **Session plans**. A plan shared between 8 pm and 7 am doesn't
wake your phone or your child's: the notification arrives at 7 am. You see the same plans your
child does, and nobody can reply to them. A plan for a session also shows as **Session plan** on
that session's page in the calendar.

### Your child's season KPIs

If the club uses [Season KPIs](#season-kpis), **Season KPIs** in the **Family** tab lists your child
under **Your children**, for each squad or team they have KPIs in. You can read their KPIs, their
progress, the results and the reviews, including what your child wrote, but you can't change
anything. Only your child confirms their reviews. Their teammates and the committee don't see
them.

### Your child's community hours

If the club uses [Community hours](#community-hours), **Community hours** in the **Family** tab
shows your child's approved hours against their target, and their logs with what the committee
decided. With more than one child, tap the child first. You can **Log hours** for your child the
same way they do, and change or withdraw a log that's still waiting; a log you make shows your
name on it. If the committee sends a log back, you get a to-do named for your child, such as **Fix
Mia's community hours**, and so does your child. If you're on the committee or an admin, you
can't approve your own child's hours: another committee member or admin does. This lasts until
your child turns 18. Hours an admin adds or takes away by hand show there too, with the reason. If an admin sends a reminder while your child has hours left to log, you get
a to-do named for your child, such as **Log Mia's community hours**, and so does your child.

**Opportunities.** The **Opportunities** tab lists what the committee has posted (see [Community
opportunities](#community-opportunities)). When your child asks to sign up, you get a to-do, **Say
yes or no to Mia's sign-up**. Open it and tap **Say yes** or **Say no**: your child has no place
until you say yes. You can also tap **Sign Mia up** yourself, which is your yes, and **Withdraw**
them before it starts. Only a verified parent or guardian can answer; nobody at the club can say
yes for you. When an opportunity is full, your yes (or **Put Mia on the waiting list**) puts your
child on its waiting list instead: you say yes once, and if a place opens before it starts your
child gets it and you both get a to-do, **A place opened up for Mia**. **Take Mia off the waiting
list** gives up their turn. Your child's places show on your calendar too. An opportunity run by someone outside the club is open to your child only when it
names a club adult with a current Working With Children Check who will be there, and the
organiser gets none of your child's details from the app. You don't sign up yourself unless you're
also an athlete.

<img src="user-guide/community-opportunity-parent.png" width="210" alt="A parent's view of an opportunity: their child asked to sign up, with Say yes and Say no">

### Your child's tour tasks

If the club uses [Tours](#tours) and your child's team is touring, **Tours** in the **Family**
tab shows the team's roster (if your child is a training partner, only once the head coach or an
admin takes them on the tour). Your child's jobs are marked **(your child)**, and their own tab
**Mine** lists them. You get a to-do when your child has jobs to accept, such as **Mia has 2 tour
tasks to accept**, and on a day they have one, **Mia has a tour task today**. Your child accepts
the job and marks it done in their own app; you can't do it for them. Parents aren't given jobs on
the roster, even if they travel with the team.

### Your child's surveys

When a survey is sent to your child under 18, you get a copy naming your child, so you can see
what they're asked. Only your child answers it, even if you're placed in their squad or team
yourself: a survey to the squad is for the athletes in it. The one exception is a child who
doesn't use the app: tap **Answer for** with their name, and your answers go in as theirs, marked
as answered by you (see [A child who won't use the app](#a-child-who-wont-use-the-app)). If the survey is named, you can read your child's
answers once they've sent them. If it's anonymous, or your child chose not to give their name,
nobody can see their answers, including you.

<img src="user-guide/survey-guardian.png" width="210" alt="A parent's copy of their child's named survey">

A survey sent to parents and guardians themselves, for example to all guardians, is yours to answer.

If your child under 18 is a captain and sends a poll to their team, you get a copy saying
your child sent it, so you can see what they asked. You don't see their teammates' answers.

### Your child's selection

If the club uses Selections and your child under 18 is in a squad or team with a
selection round open, **Selection** shows on **Today** and in the **Family** tab once you're verified as their parent
or guardian. It shows what your child sees: the **dates** the club shares, such as when trials are
and when teams are named, and **what the selectors look for**, under **Now** for the round running
and **Coming up** for later ones, each by its name (or its phase and round number when it has none),
with the name of the criteria set it uses. Each child has their own short block under their name,
and two children can be on different criteria.

You don't see what selectors write about your child, and neither does your child. There's no score
or ranking, and nothing to answer here. Each time a selector opens your child's assessment it's
listed in [Who has viewed your child's records](#who-has-viewed-your-childs-records).

**Feedback from the coach.** When the head coach shares feedback with your child (**What went
well** and **What to work on**), you read it at the same moment, at the top of **Selection**, with
your child's name, who it's from and the day. Nothing is shared with your child that you can't
read. Your phone and your child's say only **There's something new in Selections**, at the same time.
Nobody can reply in the app; talk to the coach if you have a question. The coach can see
that it was read, by your child or by you. It stays there after the round is closed.

**Your child's assessment.** The head coach can add parts of their own signed summary of your child,
only the ones they choose. It opens from a button under the feedback, with **New** until you or your
child opens it. You read it at the same moment your child does, and it's the same text. Nobody can
reply in the app.

<img src="user-guide/selection-guardian.png" width="210" alt="Selection for a parent: their child's round, its dates and the criteria">

### Your child's training load

When the club turns on Training load flags, your child's coaches get a prompt to check in with
them when their logged training stands out: a big jump on the weeks before, more hours of sport
in a week than their age in years, training while an injury still has restrictions, or one of
those alongside low check-ins. Once a coach marks that they've talked with your child, opening
your child from **Check-ins** shows a calm card, such as "Casey Coach checked in with Sam about
their training load. The club noticed they did more hours of sport in the week than their age in
years. Coaches review training load as part of looking after every athlete." with the date, and
**Why the club looks at this**, which links to the published studies behind it.

You don't see the flags themselves, the numbers or the coach's note: the card is there so you know
the club looks at load, not to worry you. Training load is a conversation starter, not a
diagnosis. If you're worried about your child's training, talk to their coach.

<img src="user-guide/training-load-parent.png" width="210" alt="A parent's card after a coach checked in about training load">

### What's changed for your child

**What's changed** is on each child's page (tap their card in the **Family** tab), with a number
when something has happened since you last looked. The child's card and the Family tab itself
carry the same number. Open it to see, newest first:

- a coach, manager or physio added to, or no longer in, a squad or team your child is in (from when
  your child joined it)
- your child added to or removed from a squad or team
- a parent or guardian linked or unlinked, and by which admin
- a consent given or withdrawn, and by whom
- one of your child's injury documents shared out of the app, and by whom
- an injury a coach, manager or physio logged for your child, and who logged it

When something has happened since you last looked, it sits at the top under a heading saying how
many are new (for example **2 new since you last looked**), on a lighter panel with a dot and bold
words beside each one. Everything before that is under **Earlier**. The new ones stay picked out
while you're on the screen, even if you pull down to refresh; the next time you open the list they
move under **Earlier**, and the number on the child's card and the Family tab goes away.

If an adult is stood down, you see only that they're no longer in the group; the reason stays with
the club's admins. Ordinary views of your child's records are under
[Who has viewed your child's records](#who-has-viewed-your-childs-records). The list stops on your
child's 18th birthday.

<img src="user-guide/activity-guardian.png" width="210" alt="What's changed for a parent's child">

<div style="page-break-before: always"></div>

## 6. Coaches

Head coaches and assistant coaches have the same permissions, except that a head coach sets Season
KPIs for the group's assistant coaches. Everything below applies to the squads and teams you're
listed in as a coach. Your title, like "Head Coach, Open A", comes from your team, or your squad
until you're in a team (see [Your preferred name](#your-preferred-name)); more than one group or
role joins up, like "Head Coach, Open A and Open" or "Head Coach, Open A · Manager, 17 & Under".

After an admin marks a squad's **squad phase complete**, coaches look after only the
athletes in their named teams. Before that, they look after everyone in the squad.

Running your team once the squad phase is complete has a short video for each job, from adding
team events to season KPIs, under **For coaches** in **Video tutorials** (see [Video
tutorials](#video-tutorials)).

<img src="user-guide/today-coach.png" width="210" alt="A coach's Today with a clearance to review">
<img src="user-guide/team-coach.png" width="210" alt="A coach's Team tab: Check-ins, Attendance and Injuries as tiles that lead with their number, Surveys, then their team and its people">

Your **Team** tab answers "how are my athletes going?" before anything else. Three tiles lead
with today's numbers across your squads and teams: how many have checked in (and how many are
flagged), attendance over the last four weeks (and any new or changed absences), and current
injuries (and how many clearances wait for you). Each opens its screen. Under them are your other
tools, then each squad or team with its people. **Needs a look** comes first: athletes with a
clearance for you to review, a reflection to answer or a current injury. Everyone else has one
line each under it (see [Squads and teams](#squads-and-teams)).

Coaches and managers need a current Working With Children Check, recorded by an admin (or an
exemption or a lodged application recorded for them; the role stays paused until they accept its
declaration). An admin can approve you before your card is recorded: you're in the club, but your
coach or manager role stays paused, and **Today** asks you to **Add your card**, until it is
recorded. The check is looked at every time you use the app: once the expiry date has
passed, your coach or manager role pauses and **Today** says so. You keep your squad and
team places, though the **Team** tab goes until the role comes back, along with
Messages, Attendance and Check-ins, so you can't read messages while paused; the
database closes your groups' rosters, calendars and fixtures too, not just the screen. Everything
returns as soon as an admin accepts the renewed card you send in, or records it themselves (see
[Sending in your own check](#sending-in-your-own-check)). Renew it well before it expires; you
get a to-do 60 days ahead to send in the renewed card, admins are reminded 60 days ahead, and 60
days before a parent or under-18 exemption ends.

<img src="user-guide/role-paused.png" width="210" alt="Today for a coach whose check has expired: the coach role is paused, with Add your card, and only the Today and Calendar tabs">

### Sending in your own check

When your role is paused because your check has expired or isn't recorded, the paused card on
**Today** has **Add your card**, and your to-do list has **Add your Working With Children
Check** in red. Both open **Your Working With Children Check**: enter the **Card number**, the
**Expires** date (DD/MM/YYYY) and the **Name on the card** as it appears on the card, and tap
**Send to a club admin**. The same goes for a committee member or statistician who needs a check,
and when your card expires within 60 days you get **Add your renewed Working With Children
Check** in amber, so you can send the new card before your role pauses.

The card you send counts for nothing yet: your role stays paused. A club admin checks it with the
Working with Children Screening Unit (online, or by sighting the card) and accepts it, and your
role comes back straight away. **Today** shows the card you sent while it waits; tap
**Change what you sent** to correct it. If the admin sends it back, for example because the Screening
Unit shows a different expiry, you get a to-do, **Send your Working With Children Check again**,
with their note. An expired card, or an expiry more than three years away, is refused.

**Admins.** An admin role never pauses, so an admin with no card recorded, or an expired one,
gets **Add your Working With Children Check** in red on their to-do list ("Admins need a current
check. Another admin checks your card."), without needing another role. It opens the same screen,
where the button is **Send to another admin**: nobody records, validates or accepts their own card.
Your own page in **Members** shows your card on **Checks** with **Add your card** instead of the
button that opens the steps to check it, and your own card never appears on your own **Sort out Working With Children
Checks** or **Check N Working With Children Checks members sent in** to-dos, only on the other
admins'. A club with one admin also gets **Add a second admin**, because someone else has to
check that admin's card.

<img src="user-guide/admin-own-wwcc-todo.png" width="210" alt="An admin's Today with Add your Working With Children Check in red, marked Missing: Admins need a current check. Another admin checks your card.">
<img src="user-guide/admin-own-checks.png" width="210" alt="An admin's own Checks tab: their card number and expiry, Another admin records and checks your card, and Add your card">
<img src="user-guide/admin-own-roles.png" width="210" alt="An admin's own Roles tab: Roles you hold, Admin and Committee, with Another admin adds or removes your roles, and Main role">

A guest can send in a card too, though they never need one (see [Guests](#guests)).

Still waiting for your card? Show a club admin the receipt instead (see [Checks applied
for](#checks-applied-for)). If you never work with children, ask a club admin whether you can be
exempted, with the reason (only committee members, admins and statisticians who hold no coach,
manager or physio role can be). A stood-down member can't send a card in: the stand-down, not the
card, is why their role is paused.

<img src="user-guide/wwcc-send.png" width="210" alt="A paused coach entering their Working With Children Check card number, expiry and name on the card">
<img src="user-guide/wwcc-sent-waiting.png" width="210" alt="Today for a paused coach whose card is waiting for a club admin to check it">

### Declaring conflicts of interest

If the club uses the [policy and conflict registers](#policy-and-conflict-registers), each season
every coach (and every committee member) declares any conflict of interest: anything that could
affect, or look like it affects, a decision you make for the club, such as your child trialling
for a team you coach or select. A to-do, **Declare any conflicts of interest**, stays on your list
until you do, even if you have none. Tap it, choose **No conflicts of interest** or **A conflict
to declare** (and say what it is and how it's managed), and tap **Declare**. You can change it
during the season from the same screen. The committee and admins read what you declare; other
coaches, athletes and parents don't. Declaring a conflict doesn't stop you coaching.

<img src="user-guide/declare-conflicts.png" width="210" alt="Declaring conflicts of interest for the season">

If an admin makes you the owner of a club policy, you also get a to-do 30 days before its review
date (see [Reviewing a policy you own](#reviewing-a-policy-you-own)).

### Selections

If the club turns on Selections and an admin makes you a selector for a selection round,
**Selections** shows on **Today**, and in your **Team** tab (or **Club**, for a
committee member or admin who doesn't coach). A round covers one squad or team's selection
phase. Instead of filling in a sheet for each athlete at the end, you add a short **observation**
whenever you see something worth noting, at training, a game or a trial, or on video, and they build each
athlete's assessment over the round.

1. Tap **Selections**. If you're a selector for one round it opens that round; otherwise
   choose the round. Each athlete has one line saying what they need next from you, in bold:
   **Nothing written yet**, **Nothing for 14 days**, **Summary to sign**. When they need nothing,
   it says how much is written or what has been shared.
2. Tap an athlete. **The picture so far** shows, for each of the criteria, how often it has been
   seen, by how many selectors, and the steps given in words, such as "Meets standard twice,
   Exceeds standard once, in 3 notes from 2 selectors", and what nobody has written about yet. Tap **Observations** beside it for every
   observation, newest first. The large button at the top is your next job for that athlete: **Add
   an observation** while the round runs, **My summary** once it's due or started, then **Share
   with athlete** if you're the head coach. The other jobs are the smaller buttons under it.
3. To add an observation, tap the **+** beside the athlete on the round's list (the quickest way
   at training), or **Add an observation** on their assessment. Write **What you saw**, as if the
   athlete may read it one day. It starts on **Training** and today: change where you saw it
   (**Game**, **Trial**, **Video** or **Other**) or the day if you need to. Choose a group of criteria and
   tap what you saw (one is enough). How well they did it is optional: tap a step under it, or
   leave it. Tap **Add observation**, or **Save and next** to go straight to the next athlete on
   the list with the same place and day.

**Rounds and their criteria.** Each round goes by its own name, such as "Trials", with its phase and round
number under it (one with no name goes by those), and its list and its page name the squad or team, the dates and the criteria
set it uses, such as "Senior criteria". Your rounds are listed running now first, then coming up,
then finished. A round that hasn't started says **Starts** with the day, and has no **+** until
then. An observation's day is inside the round: from its first day to its last, and never after
today.

**Finding an athlete.** Above the list, **Nothing written** shows only the athletes nobody has
written about, and **Summary to sign** (once summaries are due or you've started one) shows only
those whose summary you haven't signed. A head coach also has **To share**: athletes they've
signed for and shared nothing with yet. A to-do about the round opens the list on those athletes.
On a list of more than eight, tap **Find an athlete** and type part of a name.

<img src="user-guide/assessments-round.png" width="210" alt="A selection round: the next date, the filters, and each athlete with a + to add an observation">
<img src="user-guide/assessments-athlete.png" width="210" alt="An athlete's assessment: sessions attended, My summary as the main button with the other jobs under it, and the picture so far with the observations on a second tab">
<img src="user-guide/assessments-observe.png" width="210" alt="Adding an observation: what you saw, where, when and the criteria">
<img src="user-guide/assessments-todo.png" width="210" alt="A selector's Today: Selections, and a to-do for a selection date coming up">

**Your summary.** Near the end of the round, write your own summary of each athlete. It replaces
the paper assessment sheet.

1. **Ratings.** Open the athlete and tap **My summary**. Each of the criteria starts at the latest
   step from your own observations. Open a group to check or change a step, and leave out
   anything you haven't seen. Tap **Next**.
2. **Your recommendation.** Choose one from the club's list. If the club has no list, there's no
   such step.
3. **In your words.** Write a few words under **Strengths**, **Development priorities** and
   **Comments**.
4. **Check and sign.** Read it back; it says if anything is missing. Tap **Sign my summary**, then
   **Sign and lock**. Signing needs at least one rating, and a recommendation when the club lists
   any.

Each **Next** saves a draft, and so does going back. Only you can see a draft. If it can't be
saved, the screen says why and keeps your words.

On the last step, and on a signed summary, tap **Next: …** with an athlete's name to go straight to
the next one whose summary you haven't signed.

<img src="user-guide/assessments-summary.png" width="210" alt="The first step of a selector's summary: ratings, with a group of criteria open">
<img src="user-guide/assessments-summary-sign.png" width="210" alt="The last step: the summary read back, and Sign my summary">
<img src="user-guide/assessments-summary-signed.png" width="210" alt="A signed summary: Export PDF, each selector's recommendation and words, and a group of criteria open with their steps side by side">

- **Independent first.** You write your summary without seeing anyone else's. The screen tells you
  only how many other selectors have signed. Once you sign yours, it shows every signed summary
  for that athlete, ready for the selectors’ meeting: each selector's recommendation and words first,
  then the groups of criteria. Tap a group to see each selector's step side by side; only
  criteria someone gave a step are listed.
- **Signed means locked.** A signed summary can't be changed. If you signed by mistake, the head
  coach of the squad or team, or an admin, can reopen it; you then change it and sign again, and
  the reopening is kept in the audit report. The head coach reopens one from the athlete's signed
  summary (**Reopen … summary**).
- **The PDF.** Once you've signed, **Export PDF** saves the athlete's completed sheet: each
  selector's steps, recommendation and words, and who signed when. It has no total or score. It
  holds what selectors wrote about an athlete, so keep it with the selectors and store it the way the
  club's privacy policy says. Admins who aren't selectors can't make it.
- **On the round's list.** An athlete's line says when your summary is still to sign, is a draft or
  is signed. From a week before the round's last day your to-do list says how many summaries you
  still have to sign, until you've signed them or an admin closes the round.

**Internal notes.** Beside any criterion in your summary you can keep an internal note for the
selectors: open the group, tap **Add an internal note** under the criterion's steps and write up to
500 characters (a criterion can have a note without a step). The group's row counts them, such as
"· 2 internal notes".

<img src="user-guide/assessments-summary-note.png" width="210" alt="A summary with a group open and an internal note under one criterion, with who sees it">

- **Who reads them.** You, the other selectors once they've signed their own
  summary, and the round's auditors. Not admins, the athlete or parents.
- **Never shared with an athlete.** The head coach can share strengths, development priorities,
  comments, the recommendation and steps, never internal notes, and they aren't in the PDF.
- **Locked with the summary.** Notes save with your draft and lock when you sign; they change only
  if the summary is reopened.
- They're still a record the club keeps about the athlete, like the rest of the summary, so write
  them the same way.

**Share with athlete (head coach).** If you're the head coach of the round's squad or team, you tell
each athlete how they went. Talk to them first: the app reminds you before anything is shared, so
nobody hears it from their phone. Then put it in writing on one screen.

1. Open the athlete and tap **Share with athlete**. Fill in **What went well** and **What to work
   on**; one box is enough.
2. **What the other selectors signed** opens their recommendation, strengths and priorities, to help
   you say what the whole group thinks. Only you see it here, once you've signed your own summary,
   and the athlete never sees another selector's words.
3. To add part of your own signed summary, tick **Add parts of my signed summary**. **Ratings** (all
   groups, or tap **Choose groups**), **Strengths** and **Development priorities** start ticked;
   **Comments** and **Recommendation** stay off unless you tick them. A part your summary left empty
   can't be ticked. **See it as … will** shows exactly what they'll get.
4. Tap **Share with …**, read who will see it, then **Share now**. Your words and the parts you
   ticked go together. The athlete reads them under **Selection** and, if they're under 18, so do
   their verified parents and guardians. Their phones say only **There's something new in
   Selections**, within about 5 minutes, or at 7 am if you share at night.
5. Tap **Next: …** to go to the next athlete with nothing shared.

**Save draft** keeps your words to come back to, and only you see a draft. Going back, or **Next**,
saves one too.

To share the same parts of your summary with every athlete you've signed for in one go, tap **Share
with everyone signed** on the round's list: it shows who will get it, who already has it (unchanged)
and who isn't signed yet. You can still add a few words for each athlete afterwards.

<img src="user-guide/assessments-feedback.png" width="210" alt="Share with athlete: what went well, what to work on, what the other selectors signed, and Add parts of my signed summary">
<img src="user-guide/assessments-release.png" width="210" alt="Share with athlete with parts of the signed summary ticked: ratings, strengths and priorities, with comments and recommendation off">

- **Shared means locked.** To change it, tap **Take back to change**: the athlete stops seeing all of
  it straight away, until you share it again. Reopening your summary takes back the parts from it
  too. Each sharing and taking back, with what was ticked, is kept for the audit report.
- **Read or not.** The athlete's assessment and the round's list say whether you have a draft to
  share, or whether what you shared is not read yet, partly read, or read. "Read" is the first time
  the athlete or one of their parents opened it.
- **No replies.** Athletes and parents can't answer in the app. It's for the conversation you
  have in person.
- **One message, separate records.** Each selector's own summary stays as they signed it, for the
  other selectors and the round's auditors. The app never averages them or passes them on: what the
  athlete reads is yours.
- **Limits.** Share while the round is open, before an admin closes it. Only the head coach shares,
  and never with their own child; the other selectors see what was shared, not a button. Write
  nothing about health, injuries or wellbeing.

**What everyone signed.** Once you've signed a summary in the round, **What everyone signed** on the
round's page lists each athlete you've signed for, with every selector who has signed and what they
recommended. It's in alphabetical order, with no totals, scores or ranking, and an athlete you
haven't signed for isn't in it. Tap an athlete to read the full summaries. On a tablet the athletes
sit side by side.

<img src="user-guide/assessments-signed.png" width="210" alt="What everyone signed: each athlete, with each selector's recommendation by name">

**Propose a squad or team (head coach).** When the selectors have met, the head coach of the round's squad or
team sends an admin the places they propose:

1. Tap **Propose a squad or team** on the round's page, then choose the team, or the squad itself when it's
   being cut and you're saying who stays.
2. Tap **Final team** or **Training partner** for each athlete you propose, or **Stays in the squad** when
   it's a cut; tap it again to take it off. What each selector recommended shows beside the athletes you've signed for.
3. Tap **Send to an admin**, then **Send now**.

An admin sees the names and places only, never what a selector recommended or why. If no other selector recommended what
you decided for someone, placed or left out, you say why before you can send it. Only the round's auditors
read your reason. The round's other selectors are asked whether they agree, and you see each answer by name, with the reason from anyone who
doesn't. The round's auditor is asked to check it too. Nothing changes, and no athlete or parent is told,
until an admin confirms the team. The page says whether it's waiting, confirmed or sent back. **Take back to change** works until an admin answers, and one sent
back puts **What you proposed came back** on your to-do list. If you're the parent or guardian of an
athlete in the round, you don't propose their place: the admin decides it. Talk to every athlete, those who missed out too,
before the admin confirms, because they see their team, or leave the squad, as soon as it's saved.

<img src="user-guide/assessments-propose.png" width="210" alt="Propose a squad or team: a place for each athlete, with what each selector recommended, and why where no other selector agrees">

**Say whether you agree.** Once the head coach proposes a squad or team, **Say whether you agree** is on
every other selector's to-do list, and **Proposed squad or team** is on the round's page:

1. If you still have summaries to sign, sign them first: nobody's place is shown until you've signed for
   every athlete, so your own view comes first.
2. Read who was given a place, with what each selector recommended, and tap **Not in this team** (or **Not
   staying**) for the rest.
3. Choose **Agree** or **Don't agree**. If you don't, say why.
4. Tap **Send your answer**, then **Send now**.

Agree once you've talked it over together. Not agreeing doesn't stop an admin confirming it, so talk to
the head coach too. You can change your answer until an admin confirms it, and each one is kept. The head
coach and the round's auditors see your name, your answer and any reason. Admins and the committee only
see how many agree. If the head coach sends a changed team, everyone is asked again. Your own child is
never shown, and your answer is about everyone else.

<img src="user-guide/assessments-agree.png" width="210" alt="A proposed team: each place with what every selector recommended, and Agree or Don't agree">

**After a cut.** A round keeps everyone who was in it. An athlete who has left the squad stays on the
list of the rounds they were in, with **Not in the squad now** under their name, so you can still sign
their summary and the head coach can still share how they went. They aren't in rounds that start later,
and can't be proposed for a team.

**Discussing it together.** What everyone signed and Propose a squad or team are easiest to talk over on a
bigger screen. In a room, open HQ on a tablet and cast it to a TV or projector. In an online
meeting, such as Teams or Zoom, one person shares their screen, or each selector follows on their own
phone. These pages are about athletes, many of them children, so:

- share the screen only once every selector has signed, so nobody is swayed before giving their own view;
- have only the round's selectors, and its auditors if you want them, in the room or on the call;
- a selector who is an athlete's parent or guardian steps out while that athlete is discussed;
- don't record the meeting. HQ keeps the record.

- **Games.** When the athlete has played games during the round, their assessment has a **Games**
  tab beside **The picture so far** and **Observations**. Tap a game to see the athlete's own
  **game stats** from the recording in FirstPass Vantage (time on court and positions, shooting,
  feeds, gains, turnovers, rebounds and Net Points), then **Write about this game** to add an
  observation for that day. A game nobody recorded is listed without stats. Every selector
  sees the same figures, for games between the round's first and last day only. They're
  one athlete's figures, never a comparison.
- **Tests.** If the club uses [Tests and records](#tests-and-personal-bests) and the athlete was tested during
  the round, a **Tests** tab lists their own results from those days, such as a Bronco time, once a coach
  has checked them. It suits a round that is a fitness testing day. Results from before or after the round
  aren't there. An athlete under 18 has no lifts, nobody's body weight or ratio shows, and nothing is
  ranked or compared. You never see your own child's.
- **Moments.** Under a recorded game's stats, **Moments** shows what the athlete did as chips with
  a count, such as **Goals (12)**, **Gains (3)** or **Turnovers (2)**. Tap one to list each moment
  with its quarter, the time left on the game clock and the position they were playing, such as
  "Q2 · 4:05 left, Gain (intercept) at GD", so you can find it in the club's video of the game.
  Tap a moment to start an observation that already says which game and when; you add what you
  saw. HQ holds no video and makes no file: the moments are the athlete's own, with nobody else
  named, and go to the same people as the stats.

  <img src="user-guide/assessments-tests.png" width="210" alt="The Tests tab on an athlete's assessment: their own results from the days of the round">
  <img src="user-guide/assessments-games.png" width="210" alt="The Games tab on an athlete's assessment: a game open with the athlete's stats, their gains listed under Moments with quarter and time, and Write about this game">

- **Dates and reminders.** When an admin sets dates for the round, such as **Observations
  complete** or **Selectors’ meeting**, the top of the round shows the next one still to do and how
  close it is; tap it to see them all, in bold once overdue. From a week before, each is on your to-do list (amber in the last three days,
  red once overdue) until an admin marks it done. In a round's last two weeks your to-do list also
  says how many athletes on your list have **nothing written yet**.
- **Attendance.** Under the athlete's name, **Marked at 5 of 6 sessions in this round** counts
  the squad's or team's sessions the athlete was marked at since the round started. It's two
  numbers only: never why a session was missed, and nothing when the club doesn't take attendance.
- **No scores.** The app never adds the steps up, averages them or puts athletes in order. The
  selectors decide, the head coach proposes a team, and an admin confirms it (see [Squads, teams and
  selections](#squads-teams-and-selections)).
- **Who reads it.** Only the round's selectors: you see the other selectors' observations and they
  see yours (summaries are different: see **Independent first** above). Admins who aren't selectors in it, the committee, managers, physios, other coaches,
  athletes and parents don't see them. Athletes and their parents see the round's criteria, the
  dates the club shares, any feedback the head coach shares with them, with any parts of the head coach's signed summary, and nothing else. Admins see a report of how the work was done, with
  counts and dates only (see [Selections](#selections-for-admins)).
- **Your own child.** If you're a parent or guardian of an athlete in the round, they aren't on
  your list and you can't open or add to their assessment; the other selectors assess them.
  The round says how many athletes are left off your list.
- **Changing one.** You can **Change** or **Remove** your own observation until the end of the day
  after you wrote it. After that it stands; **Add a correction** adds a new observation beside it.
- **Under 18s.** Each time you open the assessment of an athlete under 18 it's recorded in their
  record views, which their parents can read (see [Who has viewed your child's
  records](#who-has-viewed-your-childs-records)). It records that you opened it, not what it says.
- **Not for wellbeing.** Check-ins, training load and injuries never show here (game stats from the round's games do, on the Games tab), and a worry about a
  child's safety doesn't belong in an observation: use **Raise a concern** at the top of any tab instead.
- **When it ends.** Once an admin closes the round you can still read it, and nothing more can be
  added, signed or reopened, so sign your summaries before then. You lose access if you're taken off the round, stood down, or your check lapses.

### Volunteer exemptions

In WA, a parent who volunteers at the club their own child is in, and any volunteer under 18,
doesn't need a Working With Children Check and can't apply for one. If that's you, an admin
records an exemption instead of a card number, and you get a to-do: **Accept the exemption
declaration** (a temporary helper gets **Read the declaration** in their Before you help steps
instead). It opens the declaration, which says you're not paid for the role (the national
event declaration leaves this out), you don't have a
negative notice or an interim negative notice, no other state or territory has refused, suspended
or cancelled a working with children clearance for you, and you'll tell a club admin straight away
if any of that changes.
Tap **I agree** if it's true; if it isn't, don't agree and talk to a club admin. Your coach, manager
or physio role starts once you agree, and the club keeps the words you agreed to.

The exemption ends by itself when your child turns 18, stops being an athlete at the club or is
no longer linked to you, or, for a volunteer under 18, on your 18th birthday. Your role then pauses
and **Today** asks you to apply for a check. A parent's exemption doesn't cover overnight
camps or trips, such as a tour or state championships: you need a check for those.

Someone who doesn't normally live in WA, such as a visiting interstate or national coach, has two
more exemptions, and can use only one of them, once, in any 12 months before or after anywhere in WA:

- **Short-term visitor**: the two weeks from the day they arrive in WA.
- **National event or tour**: up to 30 days in a row, only for work at an event or tour run by a
  national or state body with children from more than one state, territory or country, such as a
  national championships.

The admin records the day they arrived, or the event, its organiser and first day. The declaration
names those dates, and the person confirms they haven't used either exemption anywhere in WA in the
last 12 months. The exemption applies only between its first and last day, then ends by itself, and
the app refuses a second one for the same person within 12 months of one that was accepted and
had started. Being supervised by someone
with a check is not an exemption in WA.

<img src="user-guide/volunteer-declaration.png" width="210" alt="The volunteer declaration a parent volunteer accepts">

### Checks applied for

In WA you can start or keep doing child-related work while your Working With Children Check
application, new or a renewal, is being assessed, as long as you have the receipt. That stops if
you get a negative notice or an interim negative notice, if you're charged with or convicted of a
Class 1 offence as an adult, or if you withdraw the application. Show a club admin the receipt and
they record the application, and you get a to-do: **Confirm your Working With Children Check
application**. It opens a declaration naming the application and the day you lodged it, which
says none of those things applies and that you'll tell a club admin straight away if that
changes, and when your card arrives. Tap **I agree** if it's true; if it isn't, don't agree and
talk to a club admin. Your coach, manager, physio or committee role starts, or carries on, once
you agree, and the club keeps the words you agreed to.

It counts as your check until an admin records your card, which ends it. An admin confirms with
the Screening Unit every 30 days that it's still being assessed; if nobody does for 90 days it
lapses, your role pauses and **Today** says so. A notice from the Screening Unit stops it
straight away.

<img src="user-guide/wwcc-application-declaration.png" width="210" alt="The declaration a coach accepts for their lodged Working With Children Check application">

### Sending messages

1. Open **Messages** and tap **New message**, the button at the bottom right of the screen.
2. Choose the squad or team (if you coach just one, it's already chosen).
3. Write the message and tap **Send**.

If you leave **New message** before sending, to check a time on the calendar say, what you wrote is
still there when you come back, with a line saying it hasn't been sent and **Start again** to clear
it. It is kept only while the app is open, and only for you.

Everyone else in that squad or team gets it, including the parents and guardians listed in it.
Parents and guardians of athletes under 18 always get a copy, even if they aren't in the squad. What
you sent sits in your Inbox marked **Sent** (tap **Sent** at the top to see only those), showing how many of them have read each message, with a bar that fills as they do and a
green tick once everyone has. Open a message to see exactly who has and hasn't read it: **Not read
yet** comes first, by name, as those are the people to follow up. Tap **Who has read it, and when**
for everyone who has, with the time each person opened it. Read means they opened it: someone who clears their inbox with **Mark all
read** still shows as not read, and someone who puts a message back with **Mark as unread** still
shows as read. Nobody else reads your messages, admins included, unless an admin lets the Child
Safety Officer or Complaints Manager read them for a concern.

<img src="user-guide/new-message-coach.png" width="210" alt="New message">
<img src="user-guide/messages-sent.png" width="210" alt="The Inbox showing only Sent: each message with a bar and a count of how many have read it">
<img src="user-guide/read-receipts.png" width="210" alt="Read receipts for one message: Read by 5 of 8, the names under Not read yet, and Who has read it, and when to open">

#### Asking a question

To get a quick answer from everyone, such as who can make an extra session, choose an answer set
under **Ask a question** when you write the message: **Yes / No**, **Yes / No / Not sure**,
**Got it / Not sure**, or **My own answers** (2 to 4, up to 30 characters each). Under **Share
the totals with everyone it goes to**, choose **Yes, the totals** if the group should see how many
picked each answer; they never see names.

Everyone it goes to taps one answer, once, and parents and guardians can answer for their child.
Open the message to see the totals, each answer with the names under it, and who hasn't answered
yet. Answers such as **Not sure** are listed first, marked **follow up**, so you know who to talk
to. A name with "(answered by ...)" was answered by that parent. The squad or team's other coaches
and managers, and admins, see the same. Tap **Close question** when you have what you need; nobody
can answer after that. There's no written reply, so a real question back comes to you at training
or through a parent, as now.

<img src="user-guide/message-question-new.png" width="210" alt="Asking a question in a new message">
<img src="user-guide/message-question-answers.png" width="210" alt="The answers to a question, with Not sure first to follow up">

If the club uses chat groups, you're in your squads' and teams' groups with their managers, captains
and physios in your **Messages** inbox, and you can hide any post in them by swiping it (see
[Chat groups](#chat-groups)).

### Choosing captains

Coaches choose the captains and vice captains of the teams they coach (admins can too). Captains
are chosen for each team, not for a squad, so a squad has no **Choose captains**. Choose the
team under **My squads and teams** in the **Team** tab and tap **Choose captains**, which names
the captains it has now. For
each athlete choose **Captain**, **Vice captain** or **Neither**, then tap **Save captains**. A
team can have any number of captains and any number of vice captains, so it's up to you: co-captains
and no vice captains, one captain and four vice captains, or anything in between. An admin who
plays in the team sees their own line with their pick and "Someone else chooses you.": another
admin or the team's coach makes them captain or takes it away.

Captains and vice captains can then message everyone in that team, like you. They must be
athletes in it, and they stop being captain if they leave it (for example when an admin moves them
to another team) or the season is archived.
Messages from captains under 18 are copied to their parents or guardians. Captains can ask a
question in a message, with ready-made or their own answers, and see who picked what, like a coach
(see [Asking a question](#asking-a-question)).

<img src="user-guide/captains-team-roster.png" width="210" alt="A coach's Team tab with Choose captains under the team's name">
<img src="user-guide/captains-choose.png" width="210" alt="Choosing a team's captains and vice captains">

### Athletes' check-ins

The **Check-ins** tile in your **Team** tab shows how many of your athletes have checked in today
and how many are flagged. If any are flagged, your to-do list says "Check in with N athletes". Athletes under 18
show, and count, only once a parent or guardian has given consent for their check-ins. A child who
doesn't use the app never checks in, so they're not shown or counted, and they're not on the game
goals board either. A squad
drops out once its squad phase is complete, and if that was your only group the card goes too.
On the day of a session, the same count for its squad or team is on the session's page in the
calendar, and tapping it opens that squad's or team's check-ins (see [A session's
page](#a-sessions-page)).

- **Day by day** lists today's (or yesterday's) check-ins for a squad or team: **Talk to
  N athletes** first, with their low answers in the words they tapped, such as "Very stressed, low
  mood", any note, and a short bar with the word they picked for each question (the fuller the bar,
  the better); then **Doing fine**, one line each; then who hasn't checked in. Tap any athlete, including one who hasn't checked in, to see their last four weeks,
  with the training sessions they logged: each session's minutes and effort (1 to 10), and the
  load (minutes times effort) for each week and how this week compares with the weeks before.
  Only you, their other coaches and their parents or guardians see an athlete's sessions; there's
  no team total.
- **Trends** graphs the group's average sleep, body, stress and mood out of 5 (5 is best) over 2 weeks,
  4 weeks or 3 months, with the number who checked in each day. Each day's score averages that day and the
  two before it, so a small group whose athletes don't check in every day still gets a line. A day
  shows scores once at least 3 athletes checked in over those three days, so no one athlete's
  answers show. The red line is 2, the score that flags an athlete. Tap a day to see its
  numbers in every chart, and use the chips to switch group.

<img src="user-guide/check-ins-coach.png" width="210" alt="Coach's day-by-day check-ins">
<img src="user-guide/check-ins-trends.png" width="210" alt="Check-in trends">
<img src="user-guide/check-ins-athlete-history.png" width="210" alt="One athlete's check-in history">
<img src="user-guide/check-ins-athlete-sessions.png" width="210" alt="One athlete's training sessions and weekly load">

### Training load

When the club turns on **Training load flags**, **Check-ins** adds **Training load**, and
your to-do list says **Talk with N athletes about their training load** while any have open flags.
It lists your athletes under **Worth a chat** and **Talked with this week**, each with their
sessions and minutes in the last 7 days and their load ratio. Athletes under 18 show once a parent
or guardian has given consent for check-ins. An athlete can be flagged for:

- **Load jumped**: their last 7 days are well above the last 4 weeks. The app divides the average
  daily load (minutes times effort) of the last 7 days by the average of the last 28: steady
  training is about 1.0, and a week at double their usual load is 1.6. The club chooses whether
  this flags at **1.5 or more** (the default) or **above 1.3**, or not at all. It starts only once
  they've logged sessions in each of the 3 weeks before the last 7 days, so a new athlete isn't
  flagged for starting. The 1.5 figure comes from studies of adult professional athletes in other
  sports, so for netball and for juniors it's a prompt to talk, nothing more.
- **Hours over age**: an athlete under 18 did more hours of sport in 7 days than their age in
  years, gym and other sport included. The study behind it asked about a typical week, so one
  busy tournament week can prompt it. It needs their date of birth, and the club can switch it off.
- **Training while injured**: they logged a session while an injury with restrictions isn't
  cleared. This comes from the club's own injury record, not a study. For an athlete under 18 it
  shows only once a parent has also given consent for injuries, as their injuries do.
- **Low check-ins as well**: 2 or more check-ins scoring 2 or less in the same 7 days, added only
  alongside another flag. The study behind it reads how athletes feel alongside their load; the
  2 in 7 is the club's own line.

Every flag has **Why this flag**, which opens the published study or website it rests on, with a
link. Tap an athlete for their check-in page, where **Training load** shows their flags, the load
ratio, their average effort, and Foster's monotony and strain for the week (shown for interest:
no cut-off is proven, so they never flag). For an athlete 18 or over it also draws a 12-week
fitness, fatigue and form chart in the style of TrainingPeaks; under 18s don't get it.

After you've talked with them, add an optional **Note for coaches** (up to 500 characters) and tap
**Talked with them**. That closes their flags for 7 days for all their coaches. The athlete's
parents or guardians then see that you checked in and what about, never your note (see [Your
child's training load](#your-childs-training-load)).

> **Training load is a conversation starter, not a diagnosis.** These figures come from what
> athletes report about their own sessions. They can't predict injury or illness and must not be
> relied on for selection, medical or return-to-play decisions. A flag means it may be worth
> checking in with the athlete, as one part of the club's wider care for athlete welfare, alongside
> coaches, parents, physios and the athlete's own view. If you're worried about an athlete's
> health, talk to a qualified health professional. The app shows this wherever load is.

<img src="user-guide/training-load-coach.png" width="210" alt="Training load: athletes worth a chat">
<img src="user-guide/training-load-athlete.png" width="210" alt="One athlete's training load flags and Talked with them">
<img src="user-guide/training-load-fitness.png" width="210" alt="Fitness, fatigue and form for an athlete 18 or over">

### Game goals

Game goals are in the **Team** tab, under each team you coach: choose it under **My squads and
teams**. Squads don't have PlayHQ games, so they don't show goals.
**Team goals** is the first row under the team's name. Under **People**, one line says the next
game (within 7 days) the goals are for, and each athlete shows how many they've set. An athlete
with a current injury shows its status on a line of its own: tap that line for the injury, or
anywhere else on the row for their goals.

- Tap an athlete, then their next game, and type under **Add a goal for the athlete**. Their goals
  and yours show together; you can change or remove goals set by a coach until the game starts,
  but not the athlete's own.
- After the game, open it from **Played games** to read how the athlete thinks each goal went, and
  tap **Comment on this goal** to reply. Any of the athlete's coaches can comment.
- An athlete with reflections no coach has commented on yet is under **Needs a look**, such as "2
  reflections to answer", and your to-do list
  says "Comment on N goal reflections", which opens the team. Under **Played games**, each game
  shows how many goals were set, how many the athlete has reflected on and how many coach comments
  there are, with **Load more** for older games.
- When a statistician recorded the game in FirstPass Vantage and finished it, the played game
  shows the athlete's **Game stats** under their goals: time on court and positions, shooting,
  feeds, gains, turnovers and rebounds, and their **Net Points** for the game. Only the
  athlete's coaches see them, and the selectors of a selection round the game was
  played in (see [Selections](#selections)): the athlete and their parents
  or guardians don't.
  The whole team's stats stay in FirstPass Vision (see [Watching live game
  stats](#watching-live-game-stats)). An athlete shows no stats when the lineup in Vantage has
  their name spelt differently from HQ, or when two athletes in the team share a name.
- Opening an athlete under 18's game goals, with their game stats, is recorded for their parents
  (see [Who has viewed your child's records](#who-has-viewed-your-childs-records)).

<img src="user-guide/goals-coach.png" width="210" alt="A coach's Team tab: Team goals, Medical and emergency details and Choose captains under the team's name, then athletes with their goals">
<img src="user-guide/goals-coach-comment.png" width="210" alt="A coach reading reflections and commenting">
<img src="user-guide/goals-stats-coach.png" width="210" alt="A coach sees the athlete's game stats with Net Points">

#### Team goals

Under the team's name in the **Team** tab, **Team goals** names its next game (within 7 days),
and **Team goals, last game** its last played one.

- Open the next game and add goals for the whole team under **Add a team goal**, up to 5, such as
  "win the third quarter". You can change or remove them until the game starts. Any coach of the
  team can. Until a team goal is set, "Set team goals for …" stays in your to-do list.
- The team's athletes and their parents or guardians see the team goals above each
  athlete's own goals. Team goals are for the team's coaches and athletes: its managers and
  physios don't see them, and neither do the club's admins or committee: team goals stay with
  the team. A coach
  sees and comments on team goals only while their check is current and they aren't stood down.
- The team's athletes and coaches can comment on a team goal, before or after the game, so every
  athlete has a say. Their comments show under each goal, and you can add your own with
  **Comment**. Coaches can **Remove** any comment on their team's goals; athletes can remove only
  their own.
- After the game, open the last game, pick **Achieved**, **Partly** or **Not yet** for each team
  goal, add a few words for the team and tap **Save review**. Athletes see your review, and you
  can change it later.

<img src="user-guide/goals-team.png" width="210" alt="Setting team goals before a game">
<img src="user-guide/goals-team-review.png" width="210" alt="Reviewing team goals after a game">

### Setting season KPIs

If the club uses [Season KPIs](#season-kpis), open **Season KPIs** in the **Team** tab. Under each
squad or team you coach are its athletes and, if you're its head coach, its assistant coaches. Head
and assistant coaches can both set athletes' KPIs. Of the coaches, only a head coach sets
assistants'; the committee and admins can set them too.

1. Tap a person, then **Add a KPI or OKR**.
2. Choose **KPI: one measure** or **OKR: objective and key results**, and name it.
3. For each measure, choose **A number** (with a target, an optional unit such as % or sessions,
   an optional starting point, and **Lower is better** if fewer is the aim) or **Done or not done**.
   For an OKR, **Add a key result** for up to 5.
4. Add **Details** if the name needs explaining, then tap **Add KPI** or **Add OKR**. A person can
   have up to 10 in each squad or team. **Edit KPI** or **Edit OKR** changes it later; progress
   already recorded stays with each measure you keep. **Remove KPI** or **Remove OKR**, on the edit screen, takes
   it away with its progress and result.

During the season, you and the person record progress. At each review date the club sets, write
your review under the review's name and tap **Save**; if you set any of their KPIs, it's on your
to-do list from a week before. Your note is yours alone: if the committee or an admin also reviews
the person, their note sits beside yours. The person then confirms it was done and can add their own view,
which you can remove. At the end of the season, pick each KPI's **Result**, add a note on it if
you like, and tap **Save result**; **Clear result** takes it back. Opening an athlete under 18's KPIs is recorded for their parents (see [Who has
viewed your child's records](#who-has-viewed-your-childs-records)).

If you're a head coach, your assistant coaches' KPIs and OKRs are their coaching development plan
for the season: what they're working on as coaches, how they're tracking and your reviews with
them. The committee and admins see these plans too.

Your own KPIs, set by the committee or your head coach, are under **Yours**.

<img src="user-guide/kpis-add.png" width="210" alt="Adding an OKR with two key results">

### Recording tests and setting goals

If the club has turned on **Tests and records**, the **Tests** card in the **Team** tab lists the
squads and teams you coach under **Record a test**. Open one, choose the test and the day, and enter
what you saw for each athlete; leave anyone who didn't do it blank and tap **Save results**. Each
athlete shows their last result and this season's goal. An athlete with an open injury shows
**Injured, left out**, with nothing to enter (for an athlete under 18, once a parent has given
consent for injuries). Times are minutes and seconds, such as 4:58, and a yo-yo result is the level
and shuttle, such as 19.2.

- **Lifts** take a weight and reps. For an athlete 18 or over you can also fill in **For body
  weight**: the weight lifted over their body weight, as a ratio such as 1.4. Leave it blank if you
  don't know it. HQ never takes a body weight itself. Athletes under 18 aren't on a lift's sheet: HQ
  records no lifts for them.
- **Goals.** Tap an athlete's name to open their tests, and on **Goals** choose a test under **Set
  a goal** and enter it. A lift's goal is a weight for a number of reps. Change or remove a goal the
  same way. A goal counts as reached only from results you or another coach recorded after it was
  set.
- **Their own times.** An athlete's own 1 km or 2 km time waits under **Personal bests** with
  **Confirm** until you check it. **All results** has **Remove** on each result.

Nobody sees an athlete's results but the athlete, their coaches, admins, the selectors of a [selection
round](#selections) (those from the days of the round only) and, for an athlete under
18, their parents and guardians; the club's managers, physios and committee don't. Nothing ranks
athletes against each other. You never record or set goals for yourself. Each time you open the
tests of an athlete under 18 it is shown in their parents' **Who has viewed your child's records**.

<img src="user-guide/tests-record.png" width="210" alt="Recording a Bronco for a team, with an injured athlete left out">
<img src="user-guide/tests-record-lift.png" width="210" alt="Recording a squat: adults only, with an optional ratio for body weight">
<img src="user-guide/tests-set-goal.png" width="210" alt="Setting an athlete's goal for this season">

### Match awards

Awards such as the coach's MVP can be voted on by coaches after every match. Each match your team
plays opens its own vote when it starts, under **Awards** with the match beneath the award's name,
such as "Mixed Open A · Round 3 v Rockets", and in your to-do list as "Vote for Coach's MVP" (or
"Vote in N awards"). Some awards also have one **Preseason** vote, which counts for a set share of
the result. A best and fairest can use a score card instead: after each match you score every athlete
from 0 to 10, skipping anyone who didn't play (see [Club awards](#club-awards)).

<img src="user-guide/awards-coach.png" width="210" alt="A coach's match and preseason votes">

### Watching live game stats

When a statistician records one of your squad's or team's games in FirstPass Vantage, you can
follow it live in FirstPass Vision. Managers can too. On your phone, open
**https://firstpass-vision.expo.app** in the browser; there's nothing to install.

1. Type the club code, the same one you use for HQ.
2. Sign in the way you do in HQ: tap **Sign in with Google**, or **Sign in with Apple** if your club
   has it turned on for browsers.
3. Tap a game in the list to follow it. The list shows the last three days, and **Earlier games**
   brings older ones.

After a game, **Report** shows it on one page, which you can print or save, and **Season** on the
games list adds up each athlete's figures over the team's finished games (see [The game
report](#the-game-report) and [The season so far](#the-season-so-far)). A saved report names
players: keep it within the coaching team and don't post it publicly.

You see a game only while you're a coach or manager of its squad or team with a current check;
if your role pauses or you're stood down, Vision stops showing it within about a minute. Use your
own phone, not a shared one: you stay signed in in that browser until you tap **Sign out**, and
signing out of Vision doesn't sign you out of HQ. What each of Vision's tabs shows is in [Game
day](#following-a-game-in-vision).

### Injuries and clearances

**Injuries** lists your athletes' current injuries with their restrictions and expected return
date. Choose **Including cleared** to see past injuries too. An athlete under 18's injuries show
only once a parent or guardian has given consent for injuries; until then, nobody can endorse
or send back their clearance.

Open an injury to see its full history, including the physio's updates and documents, and to
**Raise a concern** about it. Opening an under 18's injury is itself recorded for their parents,
separately from opening its documents. On a tablet on its side the injury opens beside the list;
none is open, and no view is recorded, until you tap one (see [Using HQ on a
tablet](#using-hq-on-a-tablet)).

<img src="user-guide/tablet-injuries.png" width="420" alt="Injuries on an iPad on its side: the list on the left with the clearance waiting for the coach marked, and that injury on the right with the steps to being cleared, Endorse clearance and Send back">

When one of your athletes asks for clearance, it appears under **Waiting for your sign-off** and in
your to-do list. Open it, check the proof in the history (tap **View**), then:

- **Endorse clearance** to pass it to the committee, with an optional note such as "trained fully
  on Tuesday", or
- **Send back** with a note saying what's missing.

On every injury you can see, **Getting cleared to play** shows which of the four steps are done
and who acts next; it says **Your turn** when the clearance is waiting for you.

A physio who looks after the athlete can endorse a clearance too. Admins can't endorse a clearance unless
they're also the athlete's coach or a physio; they accept it like the committee. You can't endorse a
clearance for your own child: another coach or a physio does it. You can't endorse a suspected
concussion's clearance either: only a physio can (see [Concussion](#concussion)). If the club has
turned on **Only physios endorse clearances**, every clearance waits for a physio.

<img src="user-guide/injuries-coach.png" width="210" alt="Coach's injuries list">
<img src="user-guide/endorse-clearance.png" width="210" alt="A clearance waiting for the coach: 2 of 4 done, Your turn on Endorsed by a coach or physio, with Endorse clearance and Send back">

#### Logging an injury at training or a game

When one of your athletes is hurt at training or a game, log it there and then:

1. Tap **Injuries**, then **Log an injury**.
2. Choose the athlete. Only athletes in the squads and teams you coach, manage or look after as a
   physio are listed.
3. Say where the injury is and what happened, including any first aid, and when. Restrictions and
   an expected return are optional.
4. For a knock to the head, face or neck, or any sign of concussion, switch on **Possible
   concussion**. If in doubt, sit them out.
5. Tap **Log injury**.

The athlete and their parents or guardians are told straight away, and it goes on the athlete's
injury record, where they add the physio's updates and ask for clearance. Logging it gives you no
extra access: you see the injury only as you'd see any of your athlete's injuries, so an under 18's
shows only once a parent or guardian has given consent.

<img src="user-guide/injury-log.png" width="210" alt="A coach logging an injury for one of their athletes">
<img src="user-guide/injury-logged.png" width="210" alt="Injury logged, with the athlete and parents told">

#### Viewing proof documents

**View** opens a document inside the app. A photo fills the screen: pinch to zoom in on the
details, drag to move around, and double-tap to zoom in or back out. A PDF shows its pages one
under the next, and you can pinch to zoom there too. There's no save or share button, and the
document isn't kept on your phone. Each time you open a document, your name, role and the time are
recorded and shown to the athlete, their parents or guardians and admins.

<img src="user-guide/document-photo.png" width="210" alt="A photo of a clearance letter, zoomed in">
<img src="user-guide/document-pdf.png" width="210" alt="A PDF clearance letter in the viewer">

### Medical and emergency details

Coaches, managers and physios open their athletes' emergency contacts, allergies, conditions,
medications and action plans from the **Team** tab: choose the squad or team under **My squads
and teams** and tap **Medical and emergency details** for its list, then an athlete. Tap a contact's phone number to call them. Each athlete keeps their
own (a parent or guardian for an under 18); you can't change them.

The list says whether each athlete has added emergency contacts. An under 18 opens only once a
parent or guardian has given consent for injuries and health information, and shows **Waiting for
a parent's health consent** until then. Opening the list shows nobody's details. Each time you open
an athlete's details it's recorded with your name, and the athlete (18 or over) or their parents
can see that you did. A coach or manager of a squad whose selections are complete no longer sees
its athletes' details, as with check-ins; the Head Physio sees every athlete's.

<img src="user-guide/medical-team.png" width="210" alt="A squad's medical and emergency details list for its coach">
<img src="user-guide/medical-coach.png" width="210" alt="An athlete's medical and emergency details as their coach sees them">

### Taking attendance

1. Tap **Attendance**, then **Take attendance**. Or tap **Take attendance** under **Next up** on
   Today, or on the session's page in the calendar, on the day or up to 7 days after: the squad or
   team and the session's name are then chosen for you, and the register is linked to that
   calendar event: a line says "Linked to the calendar" with its day and time (see
   [A session's page](#a-sessions-page)).
2. Choose the squad or team (it's already chosen if you lead only one). You can also choose
   **Whole squad** for any current squad (**Another team**, in a club without squads), or
   **Whole club** for club events, where every approved athlete is on the register.
3. Name the session. If a calendar event is on now (from an hour before it starts to 30 minutes
   after it ends), its name is filled in for you and the register is linked to it. Under
   **Recent events without attendance**, the group's events from the last 14 days and the rest of
   today that have no attendance yet are offered as chips, newest first: tap one to take its
   register late, at its time. You can change the name after it's filled in; the register stays
   linked to the event. Tap **Not a calendar event** for a session that isn't on the calendar. If
   you type a name with a date in it, such as "Training 15/10" or "Training 15 October", and the
   group has an event that day, you're asked "Is this … on …?": tap **Yes, link it**, or **No,
   it's not that event**. When the calendar says which session it is, steps 2 and 3 are done for
   you and show as one line at the top, with the session, its squad or team and its time, so the
   athletes come first: tap **Change** to see or change any of it, and **Done** to fold it again.
4. Mark each athlete with the **tick** (present) or the **cross** (absent), or tap **Mark rest
   present** at the bottom of the screen. The line above the athletes counts them, such as "3 of 9
   present" and "4 to mark"; everyone must be marked before you can save a new session (when correcting one later, athletes can stay **Not
   marked**). Athletes whose
   absence was reported for that day show **Away** under their name, with the reason and any
   details, and start already marked **Absent**: a line above the register says how many were
   filled in for you. Tap the tick for anyone who came after all; **Mark rest present**
   leaves them Absent. Injured athletes show **Injured** and when they're expected back, and nothing else about the
   injury, even while the club has Injuries switched off. Injured athletes are still expected to come and support the team, so mark them like
   anyone else. A child who doesn't use the app shows **No app** beside their name: mark them like
   anyone else; their parent sees the marks (see [A child who won't use the app](#a-child-who-wont-use-the-app)).
5. Tap **Save**, which is always at the bottom of the screen.

If you're on the register yourself (an admin who also plays, say, taking a whole-squad or
whole-club register), your own line says **Someone else marks you** and has no buttons, and you can
save without it: another coach, manager or admin marks you, and correcting the register later
leaves your own mark as it was. Tell your coaches you'll be away the way every athlete does, from
**Attendance** (see [Your attendance and absences](#your-attendance-and-absences)).

<img src="user-guide/take-attendance-own-line.png" width="210" alt="An admin who plays on the register: their own line says Someone else marks you, with no buttons">

Each calendar event has one attendance record for each squad, team or the whole club. If the event
you've chosen already has one, the screen says **Attendance has already been taken for this
event**: tap **Open that record** to change its marks, choose another event, or tap **It's a
different session, not from the calendar** to save a new one linked to no event.

The register lists the athletes in the squad or team on the session's day: an athlete added to the
team after that day isn't on a register you take late, and isn't counted absent.

If attendance was already taken for the same group within 3 hours of the session's time, a warning
shows who took it, in case it's a duplicate. You can open that record, or carry on if it really is a different
session.

An attendance record saved before it was linked to the calendar asks, for anyone who can correct
it, whether it's one of the group's events on the day in its name, or the day it was taken: tap
**Yes, link it** (or the event, when there are several), and the record moves to the event's time
with every mark kept. A linked record says **From the calendar** and the event's name.

<img src="user-guide/take-attendance-date-match.png" width="210" alt="A session named Shooting 15/12: Is this Shooting practice on Tuesday 15 December? with Yes, link it">
<img src="user-guide/attendance-link-event.png" width="210" alt="An attendance record saved without an event asks whether it is one of that day's calendar events">

<img src="user-guide/take-attendance.png" width="210" alt="Taking attendance: the session on one line with Change, 3 of 9 present and 4 to mark, a tick and a cross for each athlete, and Mark rest present and Save at the bottom">
<img src="user-guide/take-attendance-notes.png" width="210" alt="The register with an injured athlete and two reported absences, already marked Absent">

### Attendance records

- **Sessions** lists past sessions (managers, who have no **Athletes** tab, find the list under the
  absence cards). Open one to see who was there, and **Change attendance** to
  correct it; athletes who joined the group since show as **Not marked**. On a tablet on its side
  the register opens beside the list, and the list shows the new count as soon as you save.
- **Athletes** shows each athlete's attendance over 4 weeks, 3 months or 12 months, with the last
  time they were there. Tap an athlete to see every session.
- **New or changed absences**, under the **Take attendance** button, lists the absences reported
  or withdrawn for athletes in the squads and teams you coach or manage since you last tapped
  **Mark as reviewed** (the last 7 days, the first time), each marked **New** or **Withdrawn**,
  with the days, reason, details, who told the club and when. Tap **Mark as reviewed** once you've
  read them; opening the screen doesn't clear them. Until then, your to-do list on **Today**
  says **Review N new or changed absences**, and tapping it opens this screen. Absences you
  reported or withdrew yourself aren't included, and nor are absences that ended more than two
  weeks ago.
- **Away in the next 4 weeks** lists the absences athletes or their parents have
  reported for the squads and teams you coach or manage (everyone's, for the committee and admins),
  with the reason, such as **Planned holidays** or **Personal illness**, and any details. Absences
  reported before reasons were added show only their details.

<img src="user-guide/attendance-to-review.png" width="210" alt="New or changed absences to review, above athletes away in the next 4 weeks">
<img src="user-guide/attendance-sessions.png" width="210" alt="Attendance sessions, with athletes away in the next 4 weeks">
<img src="user-guide/attendance-session.png" width="210" alt="One attendance session">
<img src="user-guide/attendance-athletes.png" width="210" alt="Athletes' attendance percentages">
<img src="user-guide/attendance-athlete.png" width="210" alt="One athlete's attendance">

### Surveys and polls for your squad or team

Coaches and managers can send a survey, or a one-question poll such as "Can you come to an extra
session on Friday?", to the squads and teams they coach or manage. Open **Surveys** from the **Team**
tab and tap **New survey**. It works the same way as for the committee (see [Surveys for the
club](#surveys-for-the-club)), except that **Send to** only offers your own groups; if you lead
just one, it's picked for you. A **Named** survey with one **One choice** question makes a quick
poll, and shows who hasn't answered yet.

**Results and dates** starts closed, with what it's set to under its name. Open it to change any of
it. Under **Who else sees it**, choose:

- **Just me**: only for a quick poll, up to 5 questions with choices or ratings and no written
  answers. It stays in the team.
- **Admins**: needed for anything longer, or with a written answer, so the club knows what members
  are asked. Admins see the results; anonymous answers stay anonymous.
- **Admins and committee**: for example, a survey about the season the committee should read.

You can't change this once it's sent.

Under **Answering**, choose **Optional** or **Everyone must answer**. When everyone must answer,
named results wait until everyone has answered; otherwise they show once 3 people have answered.
Anonymous and name-optional results still wait until the survey closes, or until everyone has
answered. Whatever you choose, results show when it closes, and you can close it early and accept
the answers you have.

Under **Share results with the squad or team**, choose **Yes, the totals** to let everyone it went
to see how many picked each choice and the average rating, once results show. They never see
names, written answers or who has answered. Captains have the same two choices for their polls.

<img src="user-guide/survey-coach-new.png" width="210" alt="A coach sending a poll to their squad"> <img src="user-guide/surveys-coach-list.png" width="210" alt="A coach's surveys">

**My groups** lists your own surveys and the polls your captains send, with who else sees each one. You see the results of the
surveys you sent, while you still coach or manage that squad or team with a current check,
including after the season ends. You don't see other coaches' surveys. You also see your squad or
team's captains' polls and their results, and can tap **Close it now** on one. The same rules keep
anonymous answers anonymous, and opening named answers from an athlete under 18 is recorded in
their record views. You can download your surveys' and your captains' polls' results as a PDF
summary or an Excel spreadsheet (see [Surveys for the club](#surveys-for-the-club)).

### Session plans

Keep a plan for each session, before or after it, so the club has a record of what was coached.
Head coaches and assistant coaches can both add plans, for the squads and teams they coach. Adding
a plan, being shared one and being told about one all need a current check or exemption.

1. Tap **Session plans** in the **Team** tab, then **Add a session plan**. Or open the session in
   the calendar and tap **Add a session plan**: the squad or team, name, day, times and place are
   filled in from the session, so you can go straight to step 4 (see [A session's
   page](#a-sessions-page)).
2. Choose the squad or team.
3. To save typing, tap a session under **Fill in from the calendar**: it fills in the name, day,
   times and place from your squad or team's calendar and the club's (the 8 sessions closest to
   today, within two weeks either side). The plan keeps what was filled in: if the calendar changes
   later, the plan doesn't, so change it yourself if you need to. You can also type everything in:
   **Today**, **Yesterday** and **Tomorrow** pick the day, and the start and finish times and the
   place are optional.
4. Write the plan under **Plan**. Open **Photos and files** to add up to 5, 10 MB each: **Choose photos**
   from your phone's photos, **Take a photo** (for example of a whiteboard), or **Attach a PDF or
   Word document**. Take photos of the plan, not of athletes; **Leave out** drops a photo or file
   before you save. A plan needs writing or at least one photo or file.
5. **Share with** says who it's shared with. Open it to change that: **The other coaches of this squad or team** (ticked to start),
   **Its athletes** (parents and guardians of athletes under 18 see it too), and any **Coaches of
   other squads and teams** by name.
6. Tap **Save session plan**, always at the foot of the screen.

**Session plans** has two tabs: **My plans**, the plans you added, and **Shared with me**, plans
other coaches and admins shared with you, marked **New** until you open them. When a plan is first
shared with someone, their phone gets a notification saying who shared it, the session's name, its
squad or team and its day, if it gets the app's notifications; tapping it opens the plan. That
goes for the coaches, athletes and parents you share it with, and everyone sees the plan marked
**New**. Notifications aren't sent between 8 pm and 7 am, so you can share a plan late without
waking anyone: the plan is shared straight away, and its notification goes out at 7 am to everyone
it's still shared with then. Changing a plan sends nothing to anyone already told; anyone you
share it with for the first time is told then. A plan shared with nobody says "Not shared. Only you
and the club's admins can see it".

Open a plan to read it and its photos and files. Photos and PDFs open in the app; Word documents
open in your phone's viewer. On your own plans, while your check or exemption is current, **Change this plan** lets you edit
anything, share it differently or remove a photo or file; the plan then shows when it was last changed and by
whom. **Use again for another session**, on your own plans and on plans shared with you, starts a
new plan copied from this one, files included, for today, in a squad or team you coach. You can't
delete a plan: ask an admin if one was added by mistake.

<img src="user-guide/session-plans-team.png" width="210" alt="Session plans in a coach's Team tab, with one new shared plan">
<img src="user-guide/session-plans-mine.png" width="210" alt="My plans">
<img src="user-guide/session-plans-shared.png" width="210" alt="Plans shared with a coach">
<img src="user-guide/session-plan-new.png" width="210" alt="Adding a session plan, with sessions from the calendar">
<img src="user-guide/session-plan-share.png" width="210" alt="Photos and files, and who to share a plan with">
<img src="user-guide/session-plan.png" width="210" alt="A session plan">
<img src="user-guide/session-plan-files.png" width="210" alt="A session plan's files and who it's shared with">

### Adding events for your squad or team

When the club switches on **Squad and team events**, you add your own squads' and teams' events
to the calendar. Managers do the same, and admins can for any squad or team.

1. In the **Calendar** tab tap **Add an event**, in the bottom corner. The day you were looking at is already chosen,
   and so is the squad or team if you were filtering by one. With more than one squad or team,
   choose which it's **For**.
2. Choose **What** it is: Training, Game, Meeting, Social or Other. The name starts as that word;
   change it if you like, for example "Gym session".
3. The form fills in the time, length and place from that squad's or team's last event of the
   same kind, and says so. Most weeks you only check it and tap **Add to the calendar**. Change
   anything that's different.
4. Tap **Day** and pick it from the month calendar, using the arrows for other months. A dot
   under a day means the squad or team already has something on, and **Already on that day** names it, so you don't
   book two things at once.
5. Tap **Starts** and choose the time with your phone's own time picker: the clock on Android, or
   the wheels under the times on an iPhone (tap **Done** when it's right). Then tap **1 hour**,
   **1½ hours** or **2 hours**, or tap **Finishes** and choose it the same way. Both start empty. In
   a web browser you type the times instead, like 6pm or 18:00. For a carnival, a trip or anything
   longer, switch on **All day**: the day you picked becomes the **First day**, and you tap
   **Last day** and pick that the same way. The form says how many days that is. An event can
   run for up to a year.
6. Type **Where**, or tap one of the places your squad or team has used before.
7. For something that happens every week, choose **Every week** and how many weeks (8 to start
   with, up to 52). The form says the date of the last one, and the button says how many events it
   adds.
8. **Who sees it, and a note** is folded away because most events don't need it. Open it to keep
   an event to **Coaches and managers only**, or to add a note such as what to bring.

Events can be up to 12 months back or ahead. Members see a new event the next time their calendar
loads; the app doesn't send a notification about a new one. A cancelled, moved or removed one does
send a notification, as below.

To change or call off an event, open it from the calendar:

- **Change** opens the same form. For a weekly event the form also shows **Every week until**, the
  last week, with buttons to end it sooner or run it longer (up to a year).
- **Cancel event** keeps it on the calendar, crossed out and marked **Cancelled** with your name,
  so everyone can see it's off. **Put it back on** undoes it.
- **Added by mistake? Remove it** takes an event off the calendar altogether. You can only remove
  an event that hasn't started; one that has started stays, so cancel it instead.

For a weekly event, saving a change, cancelling, putting it back on and removing all ask the same
question as the calendar on your phone: **This event**, **This and following events** or **All
events**.

- Weeks that have already happened stay as they were, whichever you choose. Only the week you
  opened changes, if it's one of them.
- The other weeks take only what you changed. Say you moved one week to the gym on its own, then
  change the start time for all events: the gym week keeps the gym and takes the new time. A
  cancelled week stays cancelled.
- Moving the day moves every week it reaches by the same number of days, such as Tuesday to
  Thursday.
- A new last week changes this and following events, or all of them, so **This event** isn't
  offered then. Weeks after the new last one are removed, and new weeks are added like the one
  you opened.

When you cancel an upcoming event, put it back on, remove it, or move it to another day, time or
place, the people who see it get one notification about it 15 minutes after your last change (see
[Event change notifications](#event-change-notifications)). Fix a slip straight away and nobody is
told: cancelled and put back on within the 15 minutes sends nothing. A new name or note sends
nothing either.

#### Copying or moving an event to another calendar

On an event you can change, **Copy or move** puts it on another squad, team or calendar kept in
the app. Choose **Copy** or **Move**, then where it goes, and for a weekly event **This event**,
**This and following events** or **All events**.

- **Move** takes the event off where it was. Only weeks that haven't started move; weeks that
  have already happened stay where they are, with their attendance. An event that has started can
  be copied but not moved. Those who saw it get one notification saying where it went (see
  [Event change notifications](#event-change-notifications)).
- **Copy** leaves the event where it is. It can include weeks that have already happened, and
  leaves out cancelled weeks. A cancelled event copied on its own comes across as on.
- The copies keep the name, day, times, place and note, and several weeks stay one weekly event
  in their new home. **Coaches and managers only** carries over to another squad or team. On a
  club calendar it doesn't, because the calendar's own audience decides who sees it.
- You can put it on the squads and teams you coach or manage. A coach or manager can copy it to a
  club calendar that takes suggestions, as a suggestion for an admin to add, but not move it there.
  Admins can copy or move between any squad, team and calendar kept in the app.
- If you can see an event but can't change it, **Copy to another calendar** copies it to somewhere
  you can add events. On an event from a calendar linked from Outlook, it opens **Add an event**
  filled in from it. PlayHQ fixtures aren't copied: they already show for their team.

<img src="user-guide/team-event-copy-move.png" width="210" alt="Copy or move: Move chosen, Move it to 17 &amp; Under, All events, and a Move it button">

You can't choose the colour: the app gives each squad and team one that no club calendar uses.

<img src="user-guide/team-event-add.png" width="210" alt="Adding an event: what it is, the day, the times with length buttons and the place, filled in from the team's last training">
<img src="user-guide/event-all-day.png" width="210" alt="An all-day event: its first day, its last day being picked from the month calendar, and how many days it runs for, up to a year">
<img src="user-guide/team-event-weekly.png" width="210" alt="The same form set to every week for 8 weeks, with the date of the last one and an Add 8 events button">
<img src="user-guide/team-event-coach.png" width="210" alt="An event as its coach sees it: Take attendance, Add a session plan, the note, then Change and Cancel event">
<img src="user-guide/team-event-cancel.png" width="210" alt="Cancelling a weekly event: This event, This and following events or All events">
<img src="user-guide/team-event-change-weekly.png" width="210" alt="Saving a change to a weekly event: This event, This and following events or All events">

### Suggesting an event for a club calendar

When an admin keeps a club calendar in the app and lets it take suggestions, coaches, managers
and committee members who see that calendar can suggest an event for it, such as a quiz night or
a working bee. An admin checks it before it goes on the calendar.

1. In the **Calendar** tab tap **Add an event** (or **Suggest an event**, when suggesting is all
   you can do). Under **For**, choose the club calendar. The form's heading changes to **Suggest
   an event** and a line says an admin checks it first.
2. Fill it in as you would any event: what it is, its name, the day, the times and the place. It
   can repeat every week.
3. Tap **Send to an admin**.

Until an admin answers, only you and admins see it. It shows in your own calendar, greyed and
marked **Suggested**, and its page says **Suggested by you. Waiting for an admin**. While it
waits you can **Change** it or **Take it back**. For a weekly suggestion either one asks **This
event**, **This and following events** or **All events**.

- **If an admin adds it**, it goes on the calendar for everyone who sees that calendar, and its
  page says you suggested it. The admin may change it first. From then on only admins change or
  cancel it.
- **If an admin declines it**, **Today** tells you it wasn't added. Open it to read **Why it
  wasn't added**, in the admin's words, then **Clear it away**. Nobody else ever saw it. There is
  nothing to reply to: if the reason suggests another day, send a new suggestion.

<img src="user-guide/hq-suggest.png" width="210" alt="Suggesting an event for the club's calendar: under For, the club calendar is chosen and a line says an admin checks it before it goes on the calendar">
<img src="user-guide/hq-suggestion-own.png" width="210" alt="Your own suggestion while it waits: Suggested by you, waiting for an admin, with Change and Take it back">
<img src="user-guide/hq-suggestion-declined.png" width="210" alt="A suggestion that wasn't added: who declined it, why, and Clear it away">

### Bringing athletes in for a tour

When the club uses [Tours](#tours) and an admin lets a tour **Bring in athletes**, the head coach
of a touring team can add athletes to the team just for that tour, such as when some of the team
can't make it. Open the tour from **Tours** in your **Team** tab, then **Going**, then **Bring in
athletes**. The list starts with your squad's athletes, such as Open A for Open, and shows athletes
from outside the squad only if the admin allowed that for this tour. Anyone touring with another
team on the same tour is never offered. Tap an athlete to bring them in.

- **They keep their own team.** For the tour's days, plus a few days either side that the admin
  set, they're also in yours: its roster, chat groups, games, goals and attendance. The team's
  page shows them as **Temporary until** their last day.
- **It ends by itself** after the last day. Anything recorded while they were with you stays with
  your team.
- **Take off the tour** on **Going** ends it early. Any jobs they hadn't done go back to the
  managers.
- A child brought in has the same protections in your team as in their own: they post only in
  team chat groups with a coach in them, and their parents get copies.

Moving someone into your team for good is still an admin's change on their member page.

<img src="user-guide/tours-going-coach.png" width="210" alt="A head coach's Going tab: Bring in athletes, the team with Not touring beside each athlete, and an athlete brought in with Take off the tour">

### Playing up

When the club turns on **Playing up** in [Club features](#club-features), the head coach of a team
can bring an athlete from a lower team into it for one PlayHQ game, such as a 20 & Under athlete
filling in for Open. Open the game in the calendar and tap **Playing up**. Only the moves the game's
competition allows are offered (an admin lists them, see
[What each competition is for](#what-each-competition-is-for)), grouped by the athlete's own team,
each with how many games they've played up in this competition, such as **Played up 2 of 4**. Tap
**Bring in**.

- **They keep their own team.** For that game's day they're also in yours: its roster, chat groups
  and the game. If PlayHQ moves the game, their place moves with it, and it ends by itself.
- **Their own head coach is told.** A to-do on their Today names the athlete and the game.
- **Asking first.** If the club turns on **Ask before bringing in**, the button says **Ask their
  head coach**. Their head coach gets a to-do and taps **Release** or **Keep them**; only once
  released is the athlete in. An ask nobody answers within 24 hours, or by 7 am on game day if
  that's sooner, goes to the admins. A head coach who kept an athlete can be asked again.
- **At a limit**, such as four games before an athlete must move up for good, HQ warns you but
  doesn't stop you: the competition decides.
- **Take off this game** (or **Take back the ask**) undoes it until the game is counted.

Games played are never guessed: an admin confirms each one from PlayHQ's lineup or by hand. A
child brought in has the same protections in your team as in their own. Every ask and answer is
kept for the **Playing up** report admins and the committee read (see [Reports](#reports)).

<img src="user-guide/playing-up-game.png" width="210" alt="Playing up on a game: an athlete brought in, and athletes to ask for, one with a warning at the limit">

<div style="page-break-before: always"></div>

## 7. Managers

Managers look after the logistics of their squads and teams. The app titles you from your team, or
your squad until you're in a team, like "Manager, 17 & Under", and **Today** shows it under
your name. As a manager you can:

- **Send messages** to the squads and teams you manage, and see read receipts, the same way as
  coaches (see [Sending messages](#sending-messages)). Physios placed in your group get them too,
  and if you're also on the committee you choose between **Everyone** and **A squad or team**.
- **Send surveys and polls** to the squads and teams you manage, and see their results (see
  [Surveys and polls for your squad or team](#surveys-and-polls-for-your-squad-or-team)).
- **Take attendance** for your groups, a whole squad or the whole club, and see and correct your
  own groups' sessions, every whole-club session and any session you took yourself (see
  [Taking attendance](#taking-attendance)). With a manager role but no squad or team yet, you can
  still take whole-squad and whole-club attendance.
- **Open your athletes' medical and emergency details** from the squad or team in your **Team**
  tab, each view
  recorded (see [Medical and emergency details](#medical-and-emergency-details-1)).
- **Work on your season KPIs**, if the club uses them: the committee and admins set them, and you
  record your progress, add a note on the result and confirm your reviews (see
  [Season KPIs](#season-kpis)). The card shows once you're in a current squad or team.
- **See your athletes' community hours**, if the club uses them: **Community hours** in the
  **Team** tab shows each athlete's approved hours against their target, totals only (see
  [Community hours](#community-hours)). Its **Opportunities** tab shows what the committee has
  posted, with a count of sign-ups and no names, unless you're the club adult named on one (see
  [Community opportunities](#community-opportunities)).
- **Run your team's tour roster**, if the club uses Tours and your team is on a tour: add jobs
  such as meals, give each day to someone in the team, and skip a day when plans change (see
  [Running a tour roster](#running-a-tour-roster)).
- **Follow your groups' games live** in FirstPass Vision, in your phone's browser, the same way as
  coaches (see [Watching live game stats](#watching-live-game-stats)).
- **Vote in club awards** that name managers, or every member, as voters, and be nominated in
  awards open to any member (see [Club awards](#club-awards)).
- **Log an injury** when one of your athletes is hurt at training or a game: the **Injuries** tile
  reads "Log an injury at training or a game". The athlete and their parents or guardians are told
  straight away and keep the record from there (see
  [Logging an injury at training or a game](#logging-an-injury-at-training-or-a-game)). You don't
  see injury records, including the ones you log.

Managers see the absences reported for their groups, on the register and under **Away in the next 4
weeks**. Like coaches, they get a **To do** item when an absence is reported or withdrawn for one
of their groups, and clear it with **Mark as reviewed** under **New or changed absences** (see
[Attendance records](#attendance-records)). The register also shows who took each session, each
absence's reason, and **Injured, back** with the date for an injured athlete, whatever the consent
choices, and nothing else about the injury. Managers don't see athletes' attendance histories,
check-ins, injury records, game goals, team goals or session plans.

While your check has expired, or an exemption has ended or hasn't been accepted yet, **Today**
says **Manager (paused)** and Messages and the **Team** tab, with Attendance and My squads and teams, are
hidden: you can't read or send messages, take attendance or open your groups until an admin accepts
the renewed card you send in, or records it (see [Sending in your own check](#sending-in-your-own-check)), and the database closes those too, not just the screen. A stand-down removes
your squad and team places for the season; lifting it puts them back.

A manager's **Team** tab starts with **Attendance**, then **Injuries** (to log one) and
**Surveys**, then their squads and teams with everyone in them by name and position. Under the name of an
athlete who is injured it says **Injured**, and **Cleared** in green for 14 days after they're
cleared, so you know who can train. Injured athletes come first, under **Needs a look**. It never says more, and tapping the name opens nothing, as
managers don't see injury records. Managers don't see attendance figures.

<img src="user-guide/today-manager.png" width="210" alt="A manager's Today">
<img src="user-guide/team-manager.png" width="210" alt="A manager's Team tab: Attendance and Injuries as tiles, Surveys, then their squad and its people by name and position">
<img src="user-guide/attendance-warning.png" width="210" alt="Warning that attendance may already have been taken">

When the club switches on **Squad and team events**, you add, change and cancel events for your
squads and teams just as coaches do (see
[Adding events for your squad or team](#adding-events-for-your-squad-or-team)). You can also
suggest an event for a club calendar kept in the app, where an admin allows it (see
[Suggesting an event for a club calendar](#suggesting-an-event-for-a-club-calendar)).

### Running a tour roster

When the club uses [Tours](#tours) and an admin puts your team on a tour, **Tours** in your
**Team** tab opens your team's roster. Only the team's managers set it up: coaches, admins and
everyone else read it.

1. **Tasks**, then **Add meals**, adds breakfast, lunch and dinner, each split into **prep** and
   **cleanup**, every day of the tour. Delete any you don't need.
2. **Add a task** for anything else: a name (up to 60 characters), **One day** (pick the day) or
   **Every day of the tour**, and a time if it helps, such as 7:30 am.
3. **Give it out.** Open a task and choose people under **Share out to**, then tap **Share out**:
   its days go to them in turn, in the order you picked. The number beside each name is how many
   days of tour jobs they already have, so you can keep it even. Or open one day on **By day** and
   choose who has it. Anyone on the tour can be given a job: athletes, coaches, managers and
   physios, never parents. Training partners can be given jobs only once they're taken on the
   tour.
4. **Change your mind.** Choose someone else on a day to reassign it (they accept it afresh), tap
   the person who has it to take it back, or **Delete task** to remove every day of it.
5. **Skip a day** when nobody needs to do it, such as dinner prep when the team goes out for a
   meal. Only that day is skipped, and **Put this day back** undoes it.

When someone taps **Can’t do it** you get a to-do, **Give out 1 tour task again**, until you give
it to someone else. You can also mark a job **done** for someone.

**Not touring.** When one of the team's athletes can't go, open **Going** and tap **Not touring**
beside them. They stay in the team, but come off the tour: any jobs they had and haven't done go
back for you to give out, and the tour leaves their calendar and their parents'. **Put back**
undoes it. The head coach and admins can do this too.

**Training partners.** A team's training partners aren't on its tours, and don't see them, until
the head coach or an admin takes them on one. The head coach opens **Going**, where **Training
partners** lists those left at home, and taps **Take on tour** beside one. They join that tour
only, marked **Training partner**, and see it with their parents like the rest of the team.
**Leave at home** beside them takes them off again, and any jobs they hadn't done come back for
you to give out. Managers can't take training partners on a tour. A job you gave a training
partner before this shows as not given out, so give it to someone on the tour.

<img src="user-guide/tours-going-partners.png" width="210" alt="A head coach's Going tab: a training partner taken on the tour with Leave at home, and Training partners left at home with Take on tour">

<img src="user-guide/tours-tasks-manager.png" width="210" alt="A manager's Tasks tab: Add a task, Add meals and each task with how many days are given out">
<img src="user-guide/tours-day-manager.png" width="210" alt="One day of a task for a manager: who to give it to, with how many days each person has, Mark done and Skip this day">

Each of these jobs has a short video under **For managers** in **Video tutorials**, from your role
to awards and live stats (see [Video tutorials](#video-tutorials)).

<div style="page-break-before: always"></div>

## 8. Committee

Committee members oversee the club's athletes without seeing anyone's private check-in answers.
Like coaches, they need a current Working With Children Check, recorded by an admin, unless an
admin exempts them with a reason. A committee member who also coaches, manages or is a physio
can't be exempted. If a check an admin recorded expires, or was recorded without an expiry date,
the committee role pauses until the renewed one is recorded. Add the renewed card from **Today**
for an admin to check (see [Sending in your own check](#sending-in-your-own-check)); the
card about the committee checks date has **Add your card** too.

Committee members approved without a check, whether before checks were needed or by an admin
who hasn't recorded their card yet, keep their role without one until the club's **committee checks date**, set under Safeguarding as **Committee checks required from** (90
days after the rule started, unless an admin brought it forward). Until then **Today**
says when the role will pause, and admins' to-do list already counts them as missing a check. From
that day, a committee member with no check and no exemption has their committee role paused until
an admin records a check or exempts them.

When you ask to join, choose **Committee**; no squad, team or card number is asked for. Add your
title later under **Your details** (such as President, Secretary or Treasurer), or an admin adds
it on your member page. **Today** lists every role you hold under your name, then your title, then
any coach or manager title, such as "Committee · President · Head Coach, Open A". While the
committee role is paused it reads "Committee (paused)" without the title (the title is
kept), and the Messages, Check-ins, Injuries, Attendance, Season KPIs, certificate-checking and
Reports cards, the committee calendar and club-wide messaging go until an admin records a check or an
exemption. The code of conduct, your own integrity training, award votes, personal tasks and
**Raise a concern** stay.

<img src="user-guide/committee-check-due.png" width="210" alt="A committee member's Today saying when they need a check">

Any committee member with a current check (or a volunteer exemption, not an exemption with a
reason) can be named by an admin as the club's Child Safety Officer, Complaints Manager or WWC
Registration Officer. If you're the Child Safety Officer or Complaints Manager, **Today** leads with
the **Safeguarding** panel and your **Club** tab, if you have one, has **Concerns** (see [The
concerns register](#the-concerns-register)), with red, orange and
green counts for new, in progress and recently closed concerns: the register, each
concern's notes and steps (**Referred to** the governing body or Police, **Being looked into**,
**Closed** with a note), and **Export the register as a PDF**. A concern about a child shows the
child's verified parents and guardians, with their email. A concern about you is never shown
to you, and nor is one naming your child or raised by your child, even when you hold a post or
are an admin: the club's other contacts and admins handle it. Whichever post you hold shows as a title under your roles on **Today**. While nobody
named in a post can act, the club's admins act in it, shown as "(acting)" (see [Acting in an empty
post](#acting-in-an-empty-post)). The Child Safety Officer also has **Wellbeing flags** for under
18s, and for adults when the club chooses (see [Wellbeing flags](#wellbeing-flags)). If your check lapses, Concerns, wellbeing flags and their to-dos go
until a renewed check is recorded.

Each job below has a short video under **For the committee** in **Video tutorials**, from messages
to the club to accepting clearances and reports (see [Video tutorials](#video-tutorials)).

Your **Club** tab groups what you look after into areas (see [Team, Family and
Club](#team-family-and-club)): **People** holds **Check-ins**, **Attendance**, **Injuries** and
**Surveys**; **Integrity training** and **Reports** follow, each inside its own area once there's
more than one thing in it (**Reports and registers** when the club uses the registers). Tap an
area to open it where it is. With five things or fewer, the tab simply lists them. The search and
the areas for running the club are for admins only.

<img src="user-guide/today-committee.png" width="210" alt="A committee member's Today with nothing waiting">
<img src="user-guide/club-committee.png" width="210" alt="A committee member's Club tab with four things, listed as they are: Check-ins, Attendance, Injuries and Surveys">

### Messages to the club

Committee members can send a message to everyone in the club (every member except guests,
temporary helpers and, unless the club turns on **Physios get club messages**, physios). Open
**Messages**, tap **New message**, write it (up to 4,000 characters) and tap **Send**. Guardians
of athletes under 18 get a copy, and it shows in your Inbox marked **Sent**, with who has read it. Only admins can message a
single role, such as all coaches. A committee member who also coaches or manages a squad or team,
or captains a team, can choose **A squad or team** to message it instead.

<img src="user-guide/new-message-committee.png" width="210" alt="New message from a committee member">

### Surveys for the club

Committee members and admins make surveys and read their results. Coaches' and managers' quick
polls and captains' polls stay with the team, so they don't show here. Admins also see every
coach or manager survey that's longer than 5 questions or has a written answer, and the committee
sees the ones a coach shares with them. Open **Surveys** from the
**Club** tab and tap **New survey**.

1. Give it a title, and an introduction if you like.
2. Choose how answers are kept: **Anonymous**, **Named** or **Name optional**. This can't be
   changed once it's sent.
3. Choose who gets it: **Everyone**, **A role** (such as all coaches or all guardians) or **A
   squad or team**. Parents and guardians of athletes under 18 get a copy of their child's survey,
   but only the child answers.
4. **Results and dates** starts closed, with what it's set to under its name: open today, for two
   weeks. Open it to choose the day it opens and the day it closes. It closes at the end of that day.
5. In the same place, for a **Named** survey, choose when results show: **From 3 answers**, once **20%**, **50%** or
   **80%** have answered, or **Everyone must answer**. For an anonymous or name-optional survey,
   choose **Optional** or **Everyone must answer** under **Answering**. Results always show when
   it closes.
6. Add questions. Each is **One choice**, **Several choices**, **Rating** (1 to 5 or 1 to 10) or
   **Written answer**, and can be **Must answer** or **Can skip**. Up to 30 questions.
7. Tap **Send survey**, always at the foot of the screen. Questions can't be changed once it's sent, so everyone answers the same
   survey.

<img src="user-guide/survey-new.png" width="210" alt="Making a new survey"> <img src="user-guide/survey-new-results.png" width="210" alt="Choosing when a named survey's results show"> <img src="user-guide/survey-new-questions.png" width="210" alt="Adding questions to a survey">

**Club surveys** lists the committee's and admins' surveys and the coach and manager surveys you
can see, with who it went to, when it opens or closes, and how many have answered. Open one and tap
**See results**. The person who made a survey, or an admin, can tap **Close it now** to stop more
answers. While results are waiting, the results page shows how many have answered and a **Close
now and see results** button, so a survey that won't reach its target, such as one everyone must
answer, can be closed and its answers accepted as they are.

<img src="user-guide/survey-results-waiting.png" width="210" alt="A poll everyone must answer, waiting for the rest">

<img src="user-guide/surveys-list.png" width="210" alt="The committee's list of surveys">

Results show how many picked each choice or rating, the average rating, and every written answer.

- **Named surveys** show each person's answers with their name once the survey reaches its target:
  3 answers, the percentage you chose, or everyone when everyone must answer. Until then you see
  how many have answered, the percentage, and who hasn't answered yet, so you can remind them.
- **Anonymous and name-optional surveys** show results only once the survey has closed, or once
  everyone has answered, **and** at least 3 people have answered. That way nobody can work out who said what by watching the results
  change as each person answers, or by sending a survey to one or two people. Written answers are
  listed in alphabetical order, not the order they came in, and you see how many have answered but
  never who. In a name-optional survey, answers given with a name show it.

<img src="user-guide/survey-results.png" width="210" alt="Results of an anonymous survey"> <img src="user-guide/survey-results-hidden.png" width="210" alt="An anonymous survey's results waiting for it to close"> <img src="user-guide/survey-results-named.png" width="210" alt="Results of a named survey">

When you open results that name an athlete under 18, the app records it in that child's record
views, which their parents or guardians can see. Opening an anonymous survey's results is never
recorded against anyone, because nothing in it says who answered.

Once results show, two buttons at the bottom download them:

- **Download PDF summary**: the title, who it went to and when, how many answered, each question's
  counts and percentages, average ratings, every written answer, and for a named survey who hasn't
  answered.
- **Download spreadsheet**: an Excel file with a **Summary** tab, an **All answers** tab with one
  row for each set of answers, a tab for each question, and for a named survey a **Not answered
  yet** tab. Anonymous answers have no names or times, and are listed in order of their answers,
  not the order they came in. Answers given with a name show it.

<img src="user-guide/survey-results-download.png" width="210" alt="Download buttons under a survey's results">

On a phone, each opens the share sheet so you can save or send the file. Files with members' names
leave the app, so keep them safe and delete them when you're done. Every download that names an
athlete under 18 is recorded in their record views, even straight after you viewed the results.

### Check-in averages

**Check-ins** shows average scores out of 5 (5 is best) for each squad, and for each team once its squad phase is
complete, plus how many checked in and how many are flagged. **Trends** graphs the
averages for one group or the whole club, each day averaging that day and the two before it.
Scores only show once at least 3 athletes in a group have checked in (over the three days, in
Trends), and the overview never says who checked in, so the scores can't point to one person.
Athletes under 18 count only once a parent or guardian has given consent for their check-ins.
Individual answers are only for the athlete, their guardians and their coaches.

<img src="user-guide/check-ins-overview.png" width="210" alt="Committee check-in overview">
<img src="user-guide/check-ins-club-trends.png" width="210" alt="Whole-club check-in trends">

### Accepting clearances

Your club may choose which committee members see injuries, under **Injuries are seen by** in
Safeguarding settings (see [Safeguarding contacts](#safeguarding-contacts)). If it has and you
aren't one of them, you have no **Injuries** card or screen, no clearance to-dos, and can't accept,
send back or share a clearance. Everything below is for committee members who see injuries, which is
the whole committee unless the club has chosen.

The committee sees every athlete's injuries, except an athlete under 18 whose parents haven't yet
given consent for injuries (admins can see those, but nobody can endorse or accept a clearance
until a parent gives consent). An under 18's injuries, and accepting or sending back their
clearances, are only for committee members cleared to work with children: a current Working With
Children Check, or a parent volunteer exemption. A committee member with any other exemption, or
with no check yet before the club's **Committee checks required from** date, sees adults' injuries
only. Admins see every injury, unless their own check has been missing or expired for over 30
days (see [Approving members](#approving-members)): then they see adults' injuries only. Athletes who have left the club stay listed under **Including
cleared** for 12 months. When a coach or physio endorses a clearance, it appears under **Waiting
for your sign-off** and in the to-do list of every committee member who sees injuries and every admin, except the person
who endorsed it and the athlete's own parents or guardians. The to-do turns amber **Important**
once a clearance has waited 3 days since its last update, and red **Urgent** after 7 (the club can
change both under [Concern clocks and escalation](#concern-clocks-and-escalation)). Open it, check
the proof, then:

- **Accept clearance** clears the athlete to train and play, or
- **Send back** with a note.

When one of the athlete's physios cleared them, they're already **Cleared to play**: the physio's
clearance takes effect at once, so coaches and the attendance registers show them as cleared. It
still waits for you under **Waiting for your sign-off** and on your to-do list, with step 4 reading
"Accepted by the committee, for the record". **Accept clearance** then opens **Accept for the
record**, which records the governance sign-off without changing their status. **Send back** with a
note makes them injured again. Their history shows your acceptance as **Accepted for the record**.

**HQ accepts most physio clearances for you.** The moment one of the athlete's physios clears them,
HQ runs the governance checks you would, by fixed rules (no AI):

- the physio was entitled to clear them: one of the athlete's own physios, not the athlete or
  their parent;
- for an under 18, the physio holds a current Working With Children Check (a card on file; an
  application or exemption isn't enough here);
- proof is attached to this clearance, such as the physio's report or the athlete's letter;
- for an under 18, the proof is the letter or report (a PDF, or a photo ticked as the letter), never
  a photo of the injury;
- for an under 18, a parent or guardian has given consent for injuries;
- it isn't a suspected concussion.

When every check passes, HQ accepts it for the record: there's no to-do, the history shows
**Accepted automatically** with the checks, and the injury lists under **Accepted by HQ, to look
over** for every committee member and admin who could have accepted it (not the physio who cleared
them, nor the athlete's own parents). Open it to see **Governance checks**, each with a tick, then
tap **Looked over**, or **Send back** with a note, which makes the athlete injured again. Once
anyone has looked it over it leaves everyone's list and can't be sent back. When a check fails, the
clearance waits for you as before, and **Governance checks** shows which one, such as "No proof is
attached". A coach's endorsement and any clearance after a concussion always wait for you.

<img src="user-guide/clearance-governance-checks.png" width="210" alt="A physio's clearance HQ accepted: Governance checks with three ticks, then Looked over and Send back">

**Getting cleared to play** on the injury shows which of the four steps are done and who acts
next; it says **Your turn** when the clearance is waiting for you.

The committee can also send back a request that no coach or physio has looked at yet, and a
committee member may send back a request about their own child (only accepting needs someone
else). Nobody can send back an under 18's clearance before a parent or guardian has given consent
for injuries. Tap **View**
on a document to read it in the app (see [Viewing proof documents](#viewing-proof-documents)).
While a clearance is waiting for the committee, every committee member or admin who could accept
it also gets **Share**, to save its documents to the club's records, such as OneDrive (on the web,
Share opens the document in a new tab), and so does anyone who can look over HQ's acceptance until
someone has. Share disappears once it's accepted, looked over or sent back, and
nobody else can save or share documents. Every share is recorded and shown to the athlete, their
parents or guardians and admins.

<img src="user-guide/injuries-committee.png" width="210" alt="Committee injuries list">
<img src="user-guide/accept-clearance.png" width="210" alt="A clearance waiting for the committee: Your turn on Accepted by the committee, with Accept clearance, Send back and the proof to View or Share">

### Checking training certificates

When someone uploads an integrity training certificate, every committee member and admin who can
check it gets a **Check training certificates** to-do (if the club uses Integrity training). Open **Integrity training** › **Check certificates** to see
each one with the member, the course, the day they completed it and who uploaded it. Tap the
file to read the certificate in the app, then:

- **Approve** marks that training complete for the member, or
- **Send back** with a note saying what to fix, such as a cut-off name. The member sees the note
  and uploads a new certificate.

Nobody checks their own certificate or their own child's; those wait for someone else.

**Everyone's progress** lists one season's training (with season chips once there are two), with
how many members are approved and how many certificates are waiting. Open one to see every member
who must complete it, filter to **Still to do**, **Waiting** or **Approved**, and **Export CSV**
for Sports Integrity Australia or the club's records.

<img src="user-guide/training-committee-today.png" width="210" alt="A committee member's Today with certificates to check">
<img src="user-guide/training-review.png" width="210" alt="Certificates waiting to be checked">
<img src="user-guide/training-send-back.png" width="210" alt="Sending a certificate back with a note">
<img src="user-guide/training-progress.png" width="210" alt="Everyone's progress on each course">
<img src="user-guide/training-requirement.png" width="210" alt="Who has completed Safeguarding in Sport">

### Attendance

Committee members can take attendance for any whole squad or the whole club (or any team, in a
club without squads), and see every session, every athlete's attendance and everyone's reported
absences under **Away in the next 4 weeks** (see [Taking attendance](#taking-attendance)). You
can change a whole-club session anyone took, or a session you took yourself, but not another
person's squad session. Reviewing new absences stays with the group's coaches and managers.

<img src="user-guide/attendance-whole-club.png" width="210" alt="Taking whole-club attendance">

### Season KPIs for coaches and managers

If the club uses [Season KPIs](#season-kpis), the committee sets the KPIs and OKRs for every squad
and team's coaches and managers. Open **Season KPIs** in the **Club** tab: each squad or team lists
its coaches and managers. Tap one to add a KPI or OKR, follow their progress, write their reviews
and record the results, the same way coaches do for athletes (see [Setting season
KPIs](#setting-season-kpis)); never for yourself. That includes each assistant coach's development
plan set by their head coach: you see its KPIs, progress and reviews, and can add to, change or
remove them. A to-do such as **Write Alex's KPI review** comes for each person whose KPIs you set.
Your review note is separate from the head coach's; the person sees both.
You don't see athletes' KPIs. Admins can save every coach's and
manager's KPIs as a PDF for the board (see [Reports](#reports)).

<img src="user-guide/kpis-committee.png" width="210" alt="Season KPIs for a squad's coaches and manager">

### Approving community hours

If the club uses [Community hours](#community-hours), the committee and admins approve the hours
athletes log. A to-do such as **Approve 3 logs of community hours** shows while any are waiting.
Open **Community hours** in the **Club** tab, then **Approve hours**: each log shows the athlete,
the day, the hours and what they did, marks an athlete under 18, and names the parent when a
parent logged it. Tap **Approve 1.5 hours**, or **Send back** and give a reason, which the athlete
and their parents see. Only approved hours count towards the target, and an approved log can't be
changed afterwards.

You never approve your own hours, hours you logged, or your own child's: they aren't in your list,
and another committee member or admin decides them. You need a current Working With Children
Check, like the rest of your committee work.

**Athletes’ hours** lists every athlete with their approved hours against their target, and how
many have reached it. Tap an athlete to read their logs. The committee can't log hours for an
athlete or change a log. Only admins adjust an athlete's hours by hand; the committee reads each
adjustment and its reason on the athlete's page. Only admins send the reminder to athletes with hours left (see
[Community hours target and extra hours](#community-hours-target-and-extra-hours)).

**Season report**, on the same page, is the season in numbers: how many athletes have reached
their target and how many haven't, hours approved and waiting, and each opportunity posted this
season with its places taken, how many are waiting, how many came and the hours given. Tap a total
to see the athletes or opportunities behind it, and tap one to open it. Athletes still short of
their target and finished opportunities with who came still to confirm are marked. It lists no
logs and names nobody on an opportunity. **Export PDF** saves it for a committee meeting. If you
have **Reports**, it's there too as **Community hours**.

<img src="user-guide/community-hours-approve.png" width="210" alt="Approve hours: logs waiting, one marked under 18 and logged by a parent, with Approve and Send back">

### Posting community opportunities

The committee and admins post opportunities for athletes to sign up to (see [Community
opportunities](#community-opportunities)). Open **Community hours**, then the **Opportunities**
tab, and tap **Post an opportunity**.

- **What you enter.** What it is, where, the day, when it starts and finishes, the hours each
  athlete is given (suggested from the times, in half hours) and how many places there are. Leave
  **Places** empty for no limit. **Details** is for what to bring or who to find.
- **Run by someone outside the club.** Turn this on and say who runs it. Then under 18s can sign up
  only if you name **the club adult who will be there**: a coach, manager, committee member or
  admin, 18 or over, with a current Working With Children Check. With nobody named it's for
  athletes 18 and over. If that adult's check lapses, under 18s can no longer sign up until you
  name someone else. The organiser gets nothing from the app: no names, no list.
- **The club adult** is optional for the club's own opportunities. Whoever you name can read who
  signed up.
- **Who's told.** Athletes and their parents get one to-do about a new opportunity, which goes
  when they open the tab.
- **Change or cancel.** Until it starts you can **Change** it. You can't drop the places below
  those already taken, or take away the club adult while under 18s are signed up. **Cancel this
  opportunity** asks you to confirm, shows it as cancelled to everyone and gives nobody hours.
- **Who signed up.** Tap **Who signed up** on the opportunity. The list marks athletes under 18,
  says who signed them up when it wasn't them, and shows any child still waiting for a parent's
  yes, who has no place yet.
- **The waiting list.** Once it's full, athletes who sign up join the waiting list, shown after
  the places in the order they joined, such as "1st on the waiting list". You don't move anyone
  up: when someone withdraws, or you **Change** it to add places, the first person waiting gets the
  place and is told. A child waiting on one run outside the club is passed over, and keeps their
  turn, while it names no club adult with a current check. Nobody moves up once it has started or
  been cancelled, and nobody on the waiting list can be marked as having come.
- **Confirm who came.** Once it has started you get a to-do, **Confirm who came**. Tap **Came** or
  **Didn’t come** for each athlete. **Came** logs the opportunity's hours for the athlete, already
  approved, so there's nothing more to approve. You can't confirm your own sign-up or your own
  child's: another committee member or admin does. You need a current Working With Children Check.

<img src="user-guide/community-opportunity-post.png" width="210" alt="The lower half of the opportunity form: hours and places, details, the switch for one run by someone outside the club, who runs it and the club adult who will be there">
<img src="user-guide/community-opportunity-signups.png" width="210" alt="Who signed up, after it started: each athlete with Came and Didn't come, one marked under 18 and signed up by a parent">

### Reports for the committee

A committee member with a current check, a check application in force or a volunteer exemption has
**Reports** in the **Club** tab. It opens the same reports admins use (see [Reports](#reports)), to
read and save as PDFs for a committee or board meeting:

- **Working With Children Checks**, with exemptions, check applications (never the receipts),
  Screening Unit notices and stand-downs
- **Medical details checks** (who has checked, never the details themselves)
- **Integrity training**, **Attendance**, **Award results** and **Playing up**, when those features
  are on
- **Community hours**, when it's on: the season report (see [Approving community
  hours](#approving-community-hours))

They're read only: nothing in them changes a member, a check or a setting, and admins still make
every change. Tap a total to see the people behind it, as admins do; member pages stay with admins,
so the people in a list don't open. **Under 18s and their guardians**, **Injuries**, **Code of conduct**, **Session plans** and **Season KPIs**
stay with admins. The reports name children and hold adults' dates of birth and
card numbers, so a committee member exempted with a reason (such as a treasurer who never works
with children), one still to get a check before the committee checks date, and one whose role is
paused or stood down sees no Reports card. The reports give names, not email addresses.

**Ask an AI assistant.** While an admin has the [AI connector](#ai-connector) turned on, Reports
ends with **Ask an AI assistant** and the club's connector address. Tap **Copy address**, add it to
your assistant as a connector (in Claude: **Settings > Connectors > Add custom connector**), sign
in with your FirstPass HQ account and tap **Approve**. Your assistant can then read the **Working
With Children Checks**, **Attendance**, **Integrity training** and **Medical details checks** reports
for you, worked out as the app's are, and nothing else: no members list, join requests or other
questions, which stay with admins. Children are only counted, attendance and medical details checks
are counts only, and every report it reads is listed for the admins. If your check lapses or you're
stood down, it's refused at once.

<img src="user-guide/committee-ai-reports.png" width="210" alt="Reports for a committee member, ending with Ask an AI assistant and the connector address to copy">

<img src="user-guide/club-committee-reports.png" width="210" alt="A committee member's Club tab with more in it: People, then Integrity training and the Reports card">
<img src="user-guide/committee-reports.png" width="210" alt="Reports for a committee member with a current check">

### The registers

If the club turns on the policy and conflict registers, committee members have **Registers** in
the **Club** tab. **Policies** lists each club policy with its owner, version and next review date,
soonest first, marked **Overdue for review** or **Review due within 30 days**, with **Open** for
its link. **Conflicts of interest** shows this season's declarations from the committee and
coaches: who declared a conflict and what it is, who declared none, and who still has to declare.
Earlier seasons are kept and chosen at the top. Both are read only for the committee; admins make
the changes (see [Policy and conflict registers](#policy-and-conflict-registers)). Like coaches,
you declare your own conflicts of interest each season from your to-do list (see [Declaring
conflicts of interest](#declaring-conflicts-of-interest)). A paused committee member has no
Registers card.

<img src="user-guide/registers.png" width="210" alt="The registers: policies and conflicts of interest">
<img src="user-guide/registers-policies.png" width="210" alt="The policy register with review dates">
<img src="user-guide/registers-conflicts.png" width="210" alt="This season's conflict-of-interest register">

### Reviewing a policy you own

An admin can make any adult club official (a committee member, coach, manager, physio,
statistician or admin) the **owner** of a policy. Thirty days before its review date, the owner
gets a to-do, **Review the** (policy's name), which turns amber in the last three days and red once
it's overdue. Read the policy, update it if needed, then tap the to-do (or **Record a review** on
the policy), check the version and link, choose when it's next reviewed (a year ahead is
suggested) and tap **Record review**. The register shows when and by whom it was last reviewed,
and the to-do goes.

<img src="user-guide/registers-review.png" width="210" alt="Recording a policy review">

### Committee calendar

Calendars an admin shares with the **Committee** appear only for committee members (and anyone
else the admin shared them with) and admins, with their own colour and filter in the calendar. A
paused committee member doesn't see them.

Where an admin keeps a calendar in the app and lets it take suggestions, **Suggest an event** in
the **Calendar** tab sends one to the admins for a calendar you see, such as a committee meeting
or a fundraiser. Only you and admins see it until an admin adds it (see
[Suggesting an event for a club calendar](#suggesting-an-event-for-a-club-calendar)).

<div style="page-break-before: always"></div>

### Auditing a selection round

If the club uses Selections, an admin can make you the auditor of a selection round.
**Selection audits** then shows on **Today** (and in **Club**, under Season): it names the round
if you audit one, or counts them and opens the list. You can read everything in the rounds you
audit and change nothing. Once a round has finished, or the head coach proposes a squad or team from it,
you have one job: check it and sign it off.

1. Tap **Selection audits**, then the round.
2. **Athletes** lists each athlete with how many observations and selectors they have, how many
   summaries are signed, and whether feedback was shared. Tap an athlete for four tabs:
   **Compare** (what each selector signed beside what the head coach told the athlete, and the place they
   were proposed and confirmed for), **Observations** (all of it against the criteria, then each one), **Summaries** (every selector's
   own signed summary, with their internal notes and the signing history) and **Shared with
   athlete** (the head coach's words, which parts of their summary went with them, when it was first
   read, and every sharing and taking back). A draft only shows that one exists.
3. **Squad and teams** shows what the head coach proposed: which selectors agree, with the reason from anyone
   who doesn't, then each athlete's place beside what every selector recommended. Anyone where no other selector agrees
   with the head coach is listed first, under **Head coach's view differs from the other selectors**, with
   the head coach's reason. That can be a fair difference of opinion, so check the reason against what was
   signed. Several from one head coach, or one with a family, school or club connection, is worth raising. If an admin changed a place
   when they confirmed it, both show. Anything proposed before is kept under **Proposed before**.
4. **Report** builds the round's Selection audit report. Its first part, **Things to check**, counts
   what isn't as it should be: athletes with nothing written about them, observations written late
   or with no evidence, summaries not signed, athletes with no feedback, and dates missed. The rest
   is the detail, including which criteria set and version
   the round used, every change to the round, and its auditors, and **Selectors** shows who has been a
   selector or auditor, with who added or removed each and when.
5. **Sign off** opens once the round's last day has passed, it is closed, or a squad or team is proposed,
   and **Sign off your audit** is in your to-dos until you do. First say whether what the head coach told
   athletes, and the squad or team, fit what the selectors signed. Something that doesn't fit always goes to
   the admins to follow up. Otherwise choose **No concerns** or **Something to follow up**, add
   a note (needed for something to follow up), tap **Sign off**, then **Sign now**. Don't name an
   athlete: the admins and the committee read it, and the app refuses a note with an athlete's name
   in it. An admin is told about anything to follow up and writes how it was followed up, which you
   see here. You can sign again if something changes; each sign-off is kept.

An admin is warned if they go to confirm a squad or team you haven't signed off since it was proposed, but
they can still confirm it. You're asked to sign again when a squad or team is proposed after you signed, or
an admin changes it, so your sign-off covers who was picked.

On a tablet the athletes, and each selector's summary of an athlete, sit side by side.

You never see your own child's assessment: they aren't listed, and the round says how many are
left out. Opening an under 18's assessment is recorded in their record views. You lose access as
soon as an admin takes you off, or if your check lapses.

<img src="user-guide/audits-round.png" width="210" alt="An auditor's round: athletes with their counts, and the read-only line">
<img src="user-guide/audits-compare.png" width="210" alt="Compare: what each selector signed, what the athlete was told and their place">
<img src="user-guide/audits-teams.png" width="210" alt="Squad and teams: who agrees, and each place beside what every selector recommended">
<img src="user-guide/audits-summaries.png" width="210" alt="An athlete's signed summaries, as the round's auditor reads them">
<img src="user-guide/audits-report.png" width="210" alt="The audit report as its auditor opens it, with Things to check first">
<img src="user-guide/audits-sign-off.png" width="210" alt="Signing a round off: whether what athletes were told and the team fit what was signed, with a note that names no athlete">

## 9. Physios, statisticians, guests and temporary helpers

Physios see the squads and teams they're placed in and the club calendar; guests see the club
calendar. Either also sees any calendar an admin shares with their role (see
[Calendars](#calendars)). Neither votes in club awards, so they have no **Awards** card. Guests don't get messages and have no Messages tab. Physios have the **Messages**
tab and get messages an admin sends to the Physio role, and messages sent to the squads and teams
they're in. They also get messages sent to everyone in the club when an admin turns on **Physios get
club messages** in [Club options](#club-options).

### Physios

Physios need a current Working With Children Check, recorded by an admin, or a [volunteer
exemption](#volunteer-exemptions) if they volunteer unpaid at their child's club or are under 18.
An admin can approve a physio before their card is recorded; the physio role stays paused, and
**Today** asks them to **Add your card**, until it is. Like a coach's, the physio role pauses once the check's expiry date has passed and comes back when an admin
accepts the renewed card you send in, or records it (see [Sending in your own check](#sending-in-your-own-check)).

Some clubs have one physio, and some have a physio for each team. An admin can place a physio in
one or more squads or teams, where they show on the roster as **Physio**, and can mark one physio
as **Head Physio**. Which athletes a physio looks after:

- **Head Physio**: every athlete, whether or not the Head Physio is in a squad or team.
- **A physio in squads or teams**: the athletes in those squads and teams. Unlike a coach, a physio
  in a squad keeps looking after all its athletes, in its teams or not, after the squad's phase is
  complete; a physio moved into a team looks after that team's athletes.
- **A physio in no squad or team**: no athletes, and the **Team** tab says "You are not in a
  squad yet." A club with one physio should mark them **Head Physio**; otherwise place them in
  the squads and teams they look after.

Physios open the medical and emergency details of the athletes in their squads and teams the same
way as coaches (see [Medical and emergency details](#medical-and-emergency-details-1)).

Each of the jobs below has a short video under **For physios** in **Video tutorials**, from
confirming a new injury to concussion and wellbeing flags (see [Video
tutorials](#video-tutorials)). The Head Physio also has three under
**For the Head Physio**, on how the role differs.

While the physio role is paused **Today** reads "Physio (paused)" and a **Physio paused** card
says what to do. Messages a physio gets are labelled "To Physios", "To" and the squad or team's name (such as "To Mixed Open Squad") or "To
Everyone in the club". On a roster the Head Physio shows as **Physio**; "Head Physio" appears on
their own **Today** and the Members list.

- **Check-ins** shows the same squad, team and club averages the committee sees, for every
  squad and team in the club whatever the physio is placed in (see
  [Check-in averages](#check-in-averages)). Physios never see an individual athlete's answers.
- **Wellbeing flags**: unless the club chooses otherwise, adult athletes' wellbeing flags go to
  the physios who look after them (the physios in their squads and teams, and the Head Physio):
  the day and lowest score of each check-in scoring 2 or less, never the answers or notes. A
  physio opens them from **Wellbeing flags** at the top of **Injuries**, and **Today** asks them to
  look at anyone flagged on 3 days in 7. When the club turns on **Under 18s: also include physios**, the flags of the
  under 18s they look after come to them too, once a parent has consented to check-ins. The club
  can also, or instead, send adults' flags to the team head coach or manager, the Complaints
  Manager, a committee member or admins (see [Wellbeing flags](#wellbeing-flags)).
- **Injuries** lists, under **Injured athletes**, the injuries, restrictions and proof documents
  of the current athletes they look after (an athlete under 18 only once a parent or guardian has
  given consent); the tile in the **Team** tab, which comes first for a physio, reads "N current
  injuries" and "N waiting for you", and the squad's list of people there marks each athlete who
  has one (see [Squads and teams](#squads-and-teams)).
- **Add physio update** on an injury of an athlete you look after records your notes (**Your
  update**), restrictions, expected return date and **My report** (a PDF or photo for adults; for
  an under 18, the letter or report, never a photo of the injury). It shows in the history as "Your name (physio)". The athlete
  and their parents or guardians can still add updates, but only they ask for clearance. You can
  mark a **Possible concussion** in an update, and you're the only one who can switch it off once a
  doctor has ruled it out (see [Concussion](#concussion)).
- **Log an injury** for an athlete you look after when it happens (see
  [Logging an injury at training or a game](#logging-an-injury-at-training-or-a-game)). An injury
  you log is confirmed by you as you log it.
- **Confirm injury**: when an athlete or parent reports an injury, or a coach or manager logs
  one, for an athlete you look after, your to-do list says **Confirm Kai Senior's injury** (and
  your phone is told, without the injury's details) and the injuries list marks it **New injury
  to confirm**. It's for confirming the injury from your own assessment, such as a first look at
  training; you don't need to have seen a report. Open it, tap **Confirm injury**, add your
  assessment if you like (such as "Seen at training: mild sprain, no swelling"), choose **Expected
  back** (1, 2, 4 or 6 weeks, or a day) and tap **Confirm**. The injury then shows who confirmed it
  and when, its expected back date becomes yours, and your assessment and prognosis go in its
  history as "Your name (physio)", read by everyone who sees the injury, coaches included. One
  confirmation is enough: once any of the athlete's physios has confirmed it, the to-do goes for
  the others. For an athlete under 18 you see the injury, and can confirm it, once a parent has
  given consent for injuries. The details also say whether the athlete has seen a physio, and
  who, when it wasn't you or another club physio. Review a report later with **Add physio
  update**, and again when you endorse the clearance.

<img src="user-guide/injury-confirm.png" width="210" alt="A physio confirming a new injury: the details say Seen a physio Not yet and Waiting for a physio to confirm it, above Confirm the injury with their assessment and Expected back in 2 weeks">
- When an athlete asks for clearance, it appears under **Waiting for your sign-off** and as
  a to-do such as **Review Jordan's clearance** in the physio's to-do list. Open it, check the proof, then **Endorse clearance** to pass it to the committee, or
  **Send back** with a note. A committee member other than the physio then accepts it. A physio
  endorses for the athletes they look after whether or not the athlete has a coach, so once a squad's
  phase is complete the squad's physio (or the Head Physio) is the only one who can endorse for an
  athlete not picked for a team. Only a physio endorses a suspected concussion's clearance, and
  then only with a doctor's clearance attached; if the club turns on **Only physios endorse
  clearances**, every clearance waits for a physio. A physio who is also on the committee
  can accept clearances, but never one they endorsed.
- **Clear to play** on an open injury clears the athlete without them asking, for example after
  you've assessed them at training. Write **Your assessment** (required) and attach **My report** if
  you have one; after a suspected concussion it waits for the club's minimum days and needs a
  doctor's clearance attached. When an athlete has asked, the same **Clear to play** button
  endorses their request. Either way the athlete is **Cleared to play** at once, so coaches and the
  attendance registers show them as cleared, and the history says **Cleared to play** with your
  name. It's then accepted for the record: HQ does it straight away when its governance checks
  pass, so attach **My report** (for an under 18, a PDF or a photo of the letter, and you need a
  current check on file); otherwise, and always after a concussion, a committee member other than
  you accepts it. For an under 18 it waits, like everything else, for a parent's consent for
  injuries.
- **Set rehab exercises**, when the club has them on, on an open injury of an athlete you look after (for an
  under 18, once a parent has given consent for injuries). Tap **Set rehab exercises**, name one,
  say how to do it, such as "3 sets of 10, slow", and choose its days. Add up to 8. The athlete ticks them
  off; open **See the exercises** for "Done on 9 of 12 days" and the last two weeks of each.
  **Change** and **Stop** keep what was already done. You have a to-do from 3 days before the review date to keep them
  going (up to 6 weeks at a time), change them or end them; if nobody does, they stop showing. Exercises the family added from another
  physio are marked as theirs: you can stop one, with a reason the family reads, but not
  change it. The counts stay on the injury while you write a clearance, and never decide it. Coaches, the
  committee and admins see only that exercises are set (see [Rehab exercises](#rehab-exercises)).

<img src="user-guide/rehab-set.png" width="210" alt="A physio adding a rehab exercise: its name, how to do it, and the days chosen">
<img src="user-guide/today-physio.png" width="210" alt="A physio's Today with a clearance to review">
<img src="user-guide/team-physio.png" width="210" alt="A physio's Team tab: Injuries first with one waiting, then Check-ins, then their squad and its people with an injury status beside two names">
<img src="user-guide/team-roster-physio.png" width="210" alt="A squad's roster with its physio">

### Guests

Guests, such as the club's partners and sponsors, can only look at the club calendar and any
calendar an admin shares with **Guests**. The Guest
role is for adults: an admin can't approve a guest under 18, because guests get none of the
protections the app gives children. They are
never in a squad or team, so **My squads and teams** in **Me & Help** always says "You are
not in a squad yet." Their to-do list holds only their own tasks, and Your details is a
preferred name and an optional check. In **Notifications** they have no **Messages** switch, because
guests get no messages. Guests can't be stood down and need no Working With
Children Check.

**A guest who is a selector** does need a current check. They can use their own sign-in, or one of the club's
tablets with no account: an admin starts it for one selection round, the guest chooses a PIN and signs their
summaries with it, and **Log out** is the only way out (see [Selector mode on a club
tablet](#selector-mode-on-a-club-tablet)).

A short video, **HQ as a guest**, is under **For guests** in **Video tutorials** (see [Video
tutorials](#video-tutorials)).

**A guest in a safeguarding post.** Guest is a level of access in the app, not a statement about
club membership, so the club's Child Safety Officer or Complaints Manager can be a guest, such as
an independent person from outside the club. They need a current Working With Children Check,
like anyone in the post. Most guests have none and don't need one: **Your details** shows
**Working With Children Check (optional)**, which says "Guests don't need one", and opens the same
screen as [Sending in your own check](#sending-in-your-own-check) for a guest who has a card. It
never shows on **Today** or their to-do list, even when a card they sent is sent back or nears
its expiry. An admin can also record a guest's card on their member page, under **Working With
Children Check**, which for a guest reads "Guests don't need a check, unless they'll
be a selector, a Child Safety Officer or a Complaints Manager". Once a card is accepted or recorded, the guest is
offered in [Safeguarding contacts](#safeguarding-contacts). Named, they see the concerns register,
their post's title and any calendar shared with their post, and lose them if the check lapses, as
anyone in the post does. A guest with a check can be the WWC Registration Officer too.

**A guest as an independent selector.** If the club uses [selection
assessments](#selections), an admin can make a guest with a current check a selector for a selection
round, such as someone from outside the club. They get **Selections** on
**Today** for that round, and nothing else changes. A guest with no other role in the club
is shown to admins as **Independent** among the round's selectors and in its audit report (see [Selection
assessments for admins](#selections-for-admins) for the steps).

<img src="user-guide/today-guest.png" width="210" alt="A guest's Today, with the Today and Calendar tabs">
<img src="user-guide/guest-details-check.png" width="210" alt="A guest's Your details with the optional Working With Children Check">
<img src="user-guide/member-guest-check.png" width="210" alt="An admin recording an optional check on a guest's Checks tab">

### Statisticians

Statisticians record live game stats on a tablet in FirstPass Vantage, and the game's coaches
watch them live in FirstPass Vision. This section covers what the role means in FirstPass HQ; how
to record a game in Vantage is in [Game day](#14-game-day-firstpass-vantage-and-vision).
A short video, **Your role as statistician**, is under **For statisticians** in **Video tutorials**
(see [Video tutorials](#video-tutorials)).

- **Who.** Anyone but a guest or temporary helper can be a statistician. Choose **Statistician**
  when you ask to join, or an admin adds it to another role from your member page, such as a
  manager or an athlete 18 or over helping at a game they aren't playing in.
- **What you see in HQ.** Everything in [Things everyone can do](#3-things-everyone-can-do), plus
  every match the club imports from PlayHQ in your calendar, because you may record any of the
  club's games. You get messages sent to the whole club and to the Statistician role. Being a
  statistician doesn't put you in a squad or team, so on its own it shows you no check-ins,
  injuries, attendance, game goals or session plans.
- **Games and stats.** Statisticians see every game the club records, in Vantage. A game's
  coaches and managers see their own squad's or team's games, including the games of the teams in
  a squad they coach or manage, and open one in FirstPass Vision (in a phone's browser at
  https://firstpass-vision.expo.app, see [Watching live game stats](#watching-live-game-stats)) by
  tapping it, with no pair code, even days after full time. The six-digit pair code is only for a
  second statistician shadowing or helping with a game in Vantage. Athletes, guardians, physios
  and the committee don't see games; after a finished game an athlete's coaches see that
  athlete's own figures beside their game goals (see [Who can see what](#11-who-can-see-what)).
  That is why the lineup should hold each athlete's name as HQ has it.
- **A helper.** A game can have a second statistician as its **helper**. The statistician
  recording the game turns the helper on for that game (it is off unless they do) and gives the
  helper the game's pair code. The helper does two jobs only, so the recorder can keep their eyes
  on the play: substitutions as they happen, and corrections to what was recorded. They can't
  record play, the clock or the quarters. Their changes count at once in the stats the coaches
  see, and the tablet recording the game shows a note for each one. A game has one helper at a
  time: a new helper joining takes over, and turning the helper off, full time or a stand-down
  stops them. Only statisticians and admins can help. Helping comes with a FirstPass Vantage
  update that isn't out yet; until then HQ is ready for it but Vantage can't use it.
- **Checks.** Statisticians often sit courtside at junior games, so the role needs a current
  Working With Children Check, an application being assessed (see [Checks applied
  for](#checks-applied-for)), or a volunteer exemption, such as a parent recording their child's
  games. If you only record opens games, or code from video and never work with children, an admin
  can exempt you with the reason instead. A new statistician isn't approved without one of these.
  Statisticians approved before checks were needed keep the role until the club's **Statistician
  checks required from** date (90 days after the rule came in, unless an admin brings it forward);
  until then **Today** says when it will pause. From that day, or the day after a recorded
  check expires, the statistician role pauses, in HQ and in Vantage, until an admin records a
  check, an application or an exemption.
- **Awards.** Statisticians don't vote in club awards, unless they also hold a role that votes.
- **Stand-downs.** An admin can stand a statistician down like a coach or manager. The role stops
  at once, in HQ and in Vantage, and comes back only when the stand-down is lifted. That includes a
  game they're recording, helping with or shadowing: from that moment the tablet can't save another stat, a
  break snapshot or a change to the game, such as full time, and Vantage says "Only statisticians
  and admins can record games". The stats saved before the stand-down stay with the game, and an
  admin can finish it. The same happens if an admin removes the role or a recorded check expires
  during a game.

<img src="user-guide/statistician-check-due.png" width="210" alt="A statistician's Today saying when their role needs a check">

### Studio

FirstPass Studio makes the graphics for live streams of games. It can show the stats the club
records in FirstPass Vantage, such as the score, shooting and Net Points, as they happen. Because
those stats are about athletes, many of them under 18, Studio reads them only by signing in to
the club, and only as someone the club has given the **Studio** role.

- **Who.** Usually the person who runs the club's streams. Choose **Studio** when you ask to
  join, or an admin adds it to another role from your member page. Someone whose only role is
  Studio isn't a club member.
- **Signing in.** In Studio, choose the club and sign in with the Google account the club approved.
  A stream showing games of several clubs signs in to each of them. It's on the **FirstPass HQ**
  card of Studio's Devices tab.
- **What Studio reads.** The club's games that have a PlayHQ game and are live or finished: each
  game's setup and the stats recorded for it, live as each one is entered, with a helper's
  substitutions and corrections, and the athletes of the
  game's squad or team, with whether each may be named with their own stats. An athlete under 18
  is named with their own stats only when a parent or guardian has given consent for **Stats on
  live streams** and the athlete still has at least one verified parent or guardian (see [Giving
  consent](#giving-consent)); otherwise Studio shows team totals.
- **What it never reads.** Practice games and games without a PlayHQ game, games still being set
  up, a shadow statistician's stats, pair codes, who recorded or followed a game, and anything else
  in HQ: members' details, guardians, injuries, check-ins, attendance or messages. Studio can't
  change anything.
- **What you see in HQ.** Studio on its own shows only a card saying what the role is for, and
  **Raise a concern**. You get no messages or surveys, aren't in squads or teams, aren't nominated
  for awards and aren't asked to accept the code of conduct.
- **Checks.** No Working With Children Check is needed: a Studio operator isn't with the team, and
  the role never reads sensitive information.
- **Stand-downs.** An admin can stand a Studio operator down. Studio stops reading the club's stats
  at once, and HQ says the role is paused, until the stand-down is lifted. Removing
  the role cuts Studio off the same way.

### Temporary helpers

In WA there's no exemption for helping for only a few hours or a day, and being supervised by
someone with a check doesn't count, so everyone who works with children at the club needs a
Working With Children Check or an exemption. **Temporary helper** is for people helping for a
day or a short time, paid or unpaid, such as a bench helper at a carnival or a visiting coach at
a clinic. A paid helper needs a Working With Children Check or the national event exemption; the
parent, under-18 and short-term visitor exemptions are for people who aren't paid.

**A temporary helper isn't necessarily a member of the club.** It's only a role, and the app is
only their onboarding process: the club uses it to check they're cleared to work with children,
record the policies they've accepted, and keep that record for governance and reporting. The
helper gets nothing else from the app. They don't see squads and teams (beyond their names on
the join form), the calendar, awards, training, check-ins or messages, and can't be sent
messages. The short-term visitor and national event exemptions can each be used once in any 12
months (see [Volunteer exemptions](#volunteer-exemptions)). Joining this way doesn't make them a
member, and doesn't replace the club's own membership or registration process.

1. Sign in, tap **Request to join** and choose **Temporary helper** on the **Your role** step. On the next step, **Helping out**, say **What you'll help
   with**, your **First day** and **Last day** (up to 12 months), and how you're screened: **I have
   a WA Working With Children Check** (with the card number), **I'm visiting WA from interstate or
   overseas**, **I'm in WA for a national event or tour**, **I'm a parent of an athlete at the
   club**, **I'm under 18**, or **I don't have a check yet**.
2. The app then shows one screen, **Before you help**, with each step and where it's up to:
   - **Your details**, which you can edit until you're approved.
   - **Who you are**: an admin may ask for the code shown.
   - **Working With Children Check**: an admin checks your card online, or records your exemption,
     and you tap **Read the declaration** and **I agree** (see [Volunteer
     exemptions](#volunteer-exemptions)).
   - **Club policies**: read the club's code of conduct and child safeguarding policy, and tap
     **I agree**. The club keeps the words you agreed to and the policy version.
   - **Approved by a club admin**.
3. Once approved, that screen says what you're helping with and when. After your last day it
   says your time has finished; ask an admin to change your dates if you help again. Your account
   stays until an admin removes it, and you can still be named in a concern.

**Raise a concern** is on that screen the whole time. At its foot, **User guide** opens the guide
for temporary helpers in your browser.

<img src="user-guide/join-volunteer.png" width="210" alt="Asking to join as a temporary helper, on the Helping out step, with the task, dates and how they're screened">
<img src="user-guide/volunteer-home.png" width="210" alt="A temporary helper's screen with the steps before they help">
<img src="user-guide/volunteer-policies.png" width="210" alt="Accepting the declaration and the club's policies">
<img src="user-guide/volunteer-approved.png" width="210" alt="A temporary helper's screen once approved">

<div style="page-break-before: always"></div>

## 10. Admins

Admins can do everything above except endorse injury clearances (they accept them, like the
committee, and endorse only if they're also a coach or physio), read athletes' check-in answers or
set their game goals (unless they also coach them), plus run the club from the **Club** tab (see
[The Club tab for admins](#the-club-tab-for-admins)), where **Members** shows how many join
requests are waiting. Admins' to-do lists include join requests waiting for approval and clearances waiting for
sign-off, plus child-safety follow-ups: new concerns (marked **Urgent** and always first), athletes with no date of birth, athletes under 18
locked out because no verified parent or guardian is linked, Working With Children Checks to sort out, volunteer exemptions that end within
60 days, athletes turning 18 within 30 days, Screening Unit notices still to report to the
governing body, no WWC Registration Officer, Child Safety Officer or Complaints Manager, and a
clearance nobody can endorse. Every card problem shares one to-do, **Sort out Working With Children
Checks**, which counts each person once (anyone in a safeguarding post included, whatever their role) and says underneath how many are missing or expired,
expiring within 60 days, waiting to be validated and waiting to be registered with the Screening Unit. It
is marked like an overdue to-do: red (**Missing**) and at the top of the list when anyone's check
is missing or expired, otherwise amber (**Expiring**, **Validate** or **Register**). Your own
check is left out of it, and of the cards sent in and check applications to confirm: only another
admin can sort those out, so they're on the other admins' lists, and you get **Add your Working
With Children Check** instead (see [Sending in your own check](#sending-in-your-own-check)).

Each of the jobs below has a short video under **For admins** in **Video tutorials**, from setting
up the club to record keeping (see [Video tutorials](#video-tutorials)).

Tapping a to-do about members takes you to the job, not the whole member list. When it's about one
person, such as one join request or one athlete with no date of birth, their page opens straight
away on the tab that holds the job, with a **To do** card saying what to do just above the part you need: the date of
birth, the Working With Children Check (with the button that opens the steps to check their card) or Screening Unit notices on **Checks**, parents and guardians on **Family**, the physio
title on **Roles** or **Delete member** on **Overview** (see [A member's page](#a-members-page)). A join request opens on its summary: the checks, then **Approve** (see
[Approving members](#approving-members)).
When it's about several people, it opens a list of just them, with why each is there; tap one to
open their page the same way, and come back for the next. **Show all members** opens the full
list. If someone has already dealt with it, the list says **All done**, and a page opened from an
old to-do says **Done** (for example "Already approved") instead of asking again, or that the
member isn't in the club any more.

<img src="user-guide/todo-members-list.png" width="210" alt="Approve 2 join requests opens just the two people waiting, with what to do">
<img src="user-guide/todo-member-join.png" width="210" alt="One join request opens that request's summary, with a To do card above the checks">
<img src="user-guide/todo-member-dob.png" width="210" alt="A to-do to add one athlete's date of birth opens their page on Checks, at Date of birth, with the To do card just above it">
<img src="user-guide/todo-member-done.png" width="210" alt="An old join request to-do for someone already approved says Done, above Overview">
<img src="user-guide/todo-members-all-done.png" width="210" alt="Checks to sort out after someone else sorted them says All done">

**Nobody can endorse Jordan's clearance** (or **Nobody can endorse
2 clearances**) is amber, marked **Stuck**: the athlete has asked to be cleared, but their squad's
phase is complete so its coaches no longer look after them, and the club has no Head Physio and no
physio in their squad or team. Make a physio Head Physio, or place a physio in the athlete's squad
or team, and it goes: tapping it lists the club's physios, opening each at the physio title. Nobody's access changes on its own. While **Remove old records** is off, the list also shows **Old
records are kept forever**, which opens Record keeping so you can switch it on (see [Record
keeping](#record-keeping)), and **Members have had no team or role for 2 years** when anyone
has (see [Approving members](#approving-members)). On an installed app, admins also get a push notification for each
new join request, unless they have turned off **Club jobs** under [Notifications](#choosing-your-notifications).

Because admins can read every child's records, they need a current Working With Children Check,
or an exemption with a reason that another admin records, like committee members (see
[Approving members](#approving-members)).

<img src="user-guide/today-admin.png" width="210" alt="An admin's Today: the Safeguarding panel, then what's next and what needs them">
<img src="user-guide/admin-safety-todos.png" width="210" alt="An admin's to-do list split into Now and When you can: Working With Children Checks to sort out in red, then a join request, athletes under 18 locked out and an athlete turning 18">

### The Club tab for admins

An admin's **Club** tab holds everything for running the club, in five areas. Each area is a row
that names the first few things inside and counts the rest; tap it to open it where it is, and
tap it again to close it.

| Area | What's inside |
| --- | --- |
| **People** | **Members**, **Check-ins**, **Attendance**, **Injuries**, **Surveys**, **Squads and teams** (**Teams** in a club without squads), **Invite members** and **Club captains** |
| **Safety and conduct** | **Concerns**, **Safeguarding**, **Code of conduct**, **Screening Unit notice** (record a notice the Screening Unit sent about a member, step by step), **Integrity training** (certificates to check and everyone's progress) and **Integrity training courses** (the courses each role must complete) |
| **Season** | **Selections** (while you're a selector for a round), **Session plans**, **Season KPIs**, **Community hours**, **Seasons**, **Fixtures**, **Games**, **Selection rounds and criteria**, **Awards** and **Season KPI reviews** |
| **Reports and registers** | **Reports** and **Registers** |
| **Club setup** | **Set up your club**, **Club features**, **Club options**, **Club brand**, **Calendars**, **Chat groups**, **Absence reasons**, **Record keeping**, **AI connector** and **Club password** |

Anything that belongs to a feature the club has switched off isn't listed, and an area left with
one thing in it shows that thing in its place (with the registers off, **Reports** sits in the
tab on its own). This guide names a screen by where it is, such as **Club > People > Members**.

- **What's waiting.** A number on an area's row counts what's waiting inside it: join requests
  (Members), new concerns, certificates to check, injuries waiting for you, new session plans and
  surveys to answer. Whatever is waiting shows under the row without opening the area, with its
  line in bold and a **!** in a circle, so one tap opens it. The **Club** tab's button carries the
  total.
- **Search.** **Find a member or a setting**, at the top, searches both as you type. A setting is
  found by its name or by what it does, from the start of any word: "time zone" finds **Club
  options**, "logo" finds **Club brand**, "escalation" finds **Safeguarding**. A member is found by name, preferred name, sign-in
  email or PlayHQ email, once you've typed two letters; tap one to open their page. It lists six
  members and says how many more match. Tap the **×** to clear the search and get the areas back.
  The search only looks through what's in your own Club tab, and only admins have it: nobody else
  can search the club's members.
- **Everything, A to Z**, at the foot, lists every admin screen alphabetically on one page.

<img src="user-guide/club-admin.png" width="210" alt="An admin's Club tab: the search, then People, Safety and conduct, Season and Reports and registers, each naming what is inside, with Club setup below">
<img src="user-guide/club-admin-waiting.png" width="210" alt="An admin's Club tab with a join request waiting: People has a count, and Members shows under it without opening the area">
<img src="user-guide/club-admin-open.png" width="210" alt="Club setup opened where it is: Set up your club, Club features, Club options, Club brand and the rest">
<img src="user-guide/club-admin-search.png" width="210" alt="Searching the Club tab for cal: Calendars, then the members whose names match, each with their roles">
<img src="user-guide/administration.png" width="210" alt="Everything, A to Z: every admin screen in one alphabetical list">

### Inviting members

**Club > People > Invite members** shows the club's QR code, club code and invite link. Put the
QR code on a screen or a printed sign at training, or tap **Share invite** to send the link and
code by message or email (**Copy link** copies just the link). Scanning the code or opening the
link opens FirstPass HQ with your club picked, ready to sign in. People still ask to join, with the
[club password](#club-password) if you've set one, and you approve them as below. The password
isn't part of the invite, so share it separately.

<img src="user-guide/invite.png" width="210" alt="Invite members: QR code, club code and invite link">

### A member's page

Open anyone from **Members**, from the search on the **Club** tab or from a to-do, and their page
opens. Only admins can open it. On a tablet on its side, a member opened from **Members** shows
beside the list: saving closes their page and the list already shows what changed (see [Using HQ
on a tablet](#using-hq-on-a-tablet)). The page is in tabs, so each job is a tap away and not a
long scroll:

- **Above the tabs**, one line says who they are: "Approved · Coach, Guardian · Mixed Open Squad",
  "Asked to join as an athlete · Mixed Open Squad" or "Rejected · Not registered with
  the club". When their roles are paused, a bold line under it says so on every tab: "Stood down
  since Mon, 12 Oct 2026. Paused: Coach.", or "Paused: Coach. They can't use this role until their
  Working With Children Check is sorted out." Tap it to open **Checks**.
- **Overview** opens first. **Needs attention** lists what there is to sort out for this person,
  most pressing first: the same reasons **Needs checking** shows under their name in the member
  list, a link code waiting for your answer, and, for someone not approved yet, what has to be
  right before you approve them. Each line names the tab it is sorted out on; tap it to go there.
  With nothing to do it says "Nothing needs attention". Under it are their details: preferred
  name, sign-in email, PlayHQ email, how they were verified, the date of birth and guardian email
  they gave and what they asked for. **Remove access** (or **Don't approve**) and **Delete
  member** are at the end of Overview, under the save button.
- **Roles** has **Roles they hold** (and **Main role** when they hold more than one), a temporary helper's task and dates, their
  **Title** or **Physio title**, and their **Squads** and **Teams** with their role, head or
  assistant coach and selection in each.
- **Checks** has **Verify who they are**, their **Date of birth**, their **Working With Children
  Check** (the card and how it was last checked, a card they sent in, the button that opens the
  steps to check it, exemptions and a check applied for),
  **Screening Unit notices** (the notices on record and **Record a notice**) and **Stand down**. The card and the choices come first: who needs a
  check, and the links to the rules, are folded under **Who needs a check, and the rules**.
- **Family** has an athlete under 18's **Parents and guardians** and the parents who entered
  their link code. For a parent or guardian it has **Children who won't use the app**, **Guardian
  of** and **Children whose code they entered**.
- **History** has **Who has viewed their records**, the **Guardian link history** and **Earlier
  exemptions**.

Everyone has Overview and Roles. Checks, Family and History show only when they hold something
for this member, so no tab is empty: an adult athlete has no Family tab, and a coach has no
History until there is some.

**Save changes** (or **Approve**) is under every tab and saves the whole page at once, whichever
tab you're on. Move between tabs as you like: what you chose or typed on one tab stays while you
look at another, and nothing is saved until you tap the button. If something can't be saved, the
page opens the tab that holds it and says why above the button.

<img src="user-guide/member-overview.png" width="210" alt="A stood-down coach's page on Overview: Approved, Coach above the tabs, the stood-down line in bold, then Needs attention with two lines that open Checks, and their details">
<img src="user-guide/member-overview-child.png" width="210" alt="A locked child's page with all five tabs: Needs attention lists Locked and a parent who entered their link code, both opening Family">

### Approving members

**Members** lists everyone, grouped into **Waiting for approval**, **Parents asking to be linked**,
**Members**, **No team or role for 2 years**, **Signed in, no request yet** and **Not approved**.
Search by name or email. A member who signed in with Apple and chose **Hide My Email** shows a
private address ending in `privaterelay.appleid.com`: match them by name and date of birth, or by
their PlayHQ email if they gave one. **Parents asking to be linked** lists approved parents and guardians who
entered another child's link code, such as for a younger brother or sister: open them to link them.

**Filters**, just above the **Members** list, is folded away so the list stays short; closed, it says which
filters are on. Open it to narrow the **Members** list by **Role**, **Squad or team** (or **No
squad or team**), **Age** (**Under 18** or **18 and over**) and **Checks and app** (**Needs
checking**, **Check expires soon**, **Check expired or missing** and **Won't use the app**).
Chips in one row widen the list (Coaches or Managers); rows together narrow it (Athletes, Under 18
and Open A). **Members** then says how many show, such as "4 of 30", and **Clear filters** shows
everyone again. Filters work with the search, and leave the lists of work above **Members** whole.

Tap anyone under **Needs checking** and their page opens at what needs doing, with a **To do**
card saying how, just as the to-do on **Today** would: a locked child at **Parents and
guardians**, an athlete with no date of birth at their date of birth, a check to sort out at
**Working With Children Check**. A request under **Waiting for approval** opens at its approval.

**No team or role for 2 years** lists members who may have left the club: they have no place in
this season's squads and teams, aren't a guardian of anyone who has, hold no club-wide role
(admin, committee, temporary helper or Head Physio), and haven't signed in or changed groups for 2 years.
Each shows when they were last active. Open them and tap **Delete member** if they've left; the
app never deletes them by itself. Once **Remove old records** is on, join requests are removed 90
days after they're turned down or if nobody answers them for 90 days, people who signed in but
never asked to join after 90 days, and temporary helpers a year after their last day.

**Needs checking**, at the top, lists the members behind the child-safety to-dos on
**Today**, with the reason under each name: no Working With Children Check recorded, one that has
expired or expires within 60 days, a volunteer exemption waiting for the declaration, ending within
60 days or no longer applying, a check application waiting for the declaration, due to be
confirmed, lapsed or stopped by a notice (a visitor or national event exemption is short by design, so it only
shows once it has ended; a temporary helper shows only between their first and last day), someone who is stood down, an athlete under 18 locked out
because no verified parent or guardian is linked ("Locked: no verified parent or guardian
linked"), an athlete with no date of birth, an athlete about to turn 18, a card never validated or
validated over a year ago, or a card holder not registered with the Screening Unit. They also show "Needs checking" in the main list. Open someone to fix it: **Needs
attention** on their page lists the same reasons, and each opens the tab where it's sorted out.
Once saved, they drop off the list.

In the waiting list, "Says they're under 18" marks an athlete whose date of birth makes them a
child, and each request says who entered whose link code: "Sam Lee entered their code" under a
child, "Entered Riley Lee's code" under a parent, or that nobody has yet.

**A request on one screen.** Open a request and it shows as one decision, in the order you make
it:

- **What they asked for**, at the top: "Asked to join as an athlete · 17 & Under Squad", and the
  day they asked.
- **Checks.** What has to be right before you approve them, each with a mark. A green tick is
  done. A bold line with a **!** in a circle has to be sorted out first, and **Approve** isn't
  offered until it is. An **i** is something to check yourself or to know. The checks are:
  - **Who they are.** Whether they're verified, how and when. A parent or guardian has to be
    verified first: type the 6-digit code from their app into **Their code** and tap **Check
    code**, right there (see **Verifying someone** below for the other ways). For anyone else,
    check them against PlayHQ.
  - **Date of birth**, for an athlete or a guest: the date they gave and their age, to check
    against PlayHQ or ID. Approving records it as the checked date, with your name. With no date,
    add it in the full record first.
  - **Under 18.** For an athlete under 18, that their app stays locked until a verified parent or
    guardian is linked, and where that is up to: which parents have entered their code, that
    nobody has yet (with the guardian email they gave), or that a verified parent is linked. You
    can approve a child before a parent is linked; they stay locked until one is.
  - **Under 13.** Nobody under 13 can be approved, so the request has no **Approve**. Tap **Don't
    approve**.
  - **Their child**, for a parent or guardian: the approved child whose code they entered
    ("Approving links them"), or that their child is still waiting and is approved first, or that
    they haven't entered a code yet.
  - **Working With Children Check**, for a coach, manager, physio, statistician, committee member
    or admin: the card on record and when it expires, or an exemption. With none, you can still
    approve a coach, manager, physio, statistician or committee member (an **i** line says what
    follows), and they're treated like anyone whose card is missing: a coach, manager or physio
    can't use that role until you record their card, an application or a volunteer exemption;
    committee and statistician roles pause from the club's checks dates; they're asked to **Add
    your card** on **Today**, and your to-do list and the Working With Children Checks report
    count them as missing. There's no need to type a made-up card to get them in. A new admin
    still needs their card, an application or an exemption in the full record first, because an
    admin role never pauses for a missing card.
- **What approving gives them**: their role, the squad or team they asked for (a coach starts as
  **Head Coach**, which **Coach title** changes), their preferred name, sign-in email and PlayHQ email.
- **Squad to join**, for an athlete, coach, manager or physio: the squad they asked for is
  chosen. If it's wrong, or they chose none, tap the right one. An athlete is in one squad, so
  choosing another moves them; a coach, manager or physio can be in several. (In a club without
  squads this is **Team to join**.)
- **Team to join**: the newest season's teams, so you can put a new member straight into their
  team. Choosing a team puts them in its squad too. Leave it, and they join the squad only. For a
  coach, manager or physio every squad's teams are here, whatever the phase, and you can choose
  several. For an athlete only the teams of a squad whose squad phase is complete show (see
  [Squads, teams and selections](#squads-teams-and-selections)), because selections decide an
  athlete's team; an athlete is in one team, so choosing another moves them.
- **Selected as**, for an athlete once you choose their team: **Final team athlete** (chosen to
  start with) or **Training partner**, as selections would have picked them. A training partner
  trains with the team but isn't in its final team, and isn't on its tours unless elevated for one
  (see [Tours](#tours)).
- **Coach title**, for a coach: **Head Coach** (chosen to start with) or **Assistant Coach**. It
  applies to every squad and team you place them in here, so their title in the app, such as
  "Assistant Coach, Open A", is right from their first day. To make them Head Coach in one team
  and Assistant Coach in another, use the full record; the summary then shows neither chosen until
  you pick one for all.
- **Approve**, with their name, such as **Approve Robin**. It saves exactly what the full record
  would: their checked date of birth, role, squad and team. No check is skipped: anything the club's
  rules still refuse shows in red and nothing is saved. If their app is installed, they get a
  **You're approved** notification (at 7 am if you approve them overnight; for a child under 18,
  once a verified parent or guardian is linked). See [Wait for approval](#wait-for-approval).
- **Don't approve** shows the reasons. Choose one, which the member sees, and tap **Don't
  approve** again.
- **Full record** opens the member's whole page, on **Overview** (see [A member's
  page](#a-members-page)), for anything else: another role, a different coach title in each team, a different date of birth, linking a parent by hand, a Working With Children
  Check or exemption, recording that you sighted ID, or deleting the request. **Back to the
  request's summary**, at the top of the full record, returns with what you changed. When a check
  is in the way, the button reads **Open the full record**.

A temporary helper's request opens on the full record, because they're set up there in steps
(step 5 below).

<img src="user-guide/join-request.png" width="210" alt="A join request on one screen: Asked to join as an athlete, the checks with the date of birth they gave and the locked-until-a-parent rule, then their role and squad. Approve, Don't approve and Full record follow">
<img src="user-guide/join-request-parent.png" width="210" alt="A parent's request: not verified yet in bold with Their code and Check code under the checks, and Open the full record in place of Approve">
<img src="user-guide/join-request-decline.png" width="210" alt="The foot of a request after Don't approve: the reasons to choose from, which the member sees, above Approve, Don't approve and Full record">
<img src="user-guide/join-request-no-wwcc.png" width="210" alt="A coach's request with no Working With Children Check: an i line says they can still be approved, can't act as a coach and are asked to add their card until it is recorded, then Squad to join and Coach title with Head Coach chosen, and Approve Jamie below">
<img src="user-guide/join-request-team.png" width="210" alt="An athlete's request once the squad phase is complete: Squad to join with Open Squad chosen, Team to join with Open A chosen, and Selected as with Final team athlete chosen, above Approve Jordan">
<img src="user-guide/join-request-coach.png" width="210" alt="A coach's request: Squad to join with Open Squad chosen, Team to join with Open A chosen, and Coach title with Assistant Coach chosen, above Approve Casey">

Nobody under 13 can be approved this year, whatever role they asked for. The app turns away a
date of birth under 13 when someone asks to join, but if either the date they gave or the date
you check makes them under 13 today, the request's summary has no **Approve**, and in the full
record **Approve** says "They're under 13. FirstPass HQ is for members aged 13 and over, so
decline their request." Decline it (choose **Other** as the reason)
and let their family know. Members approved before this rule keep their approval. From their 13th
birthday they can ask again.

In the full record, where **Overview** also shows the person's sign-in email, PlayHQ email, the date of birth
they gave, the guardian email an athlete under 18 gave and what they asked for:

1. On **Roles**, choose their **Role**.
2. Still on **Roles**, choose their **Squads** and, once teams are named, **Teams**. An athlete is in one squad and
   one team a season: picking another squad or team for an athlete moves them out of the one they
   were in (and out of the old squad's teams). Coaches, managers and physios can be in several.
   For coaches, choose **Head Coach** or **Assistant Coach** for each group. For athletes in a team, choose **Final team athlete** or
   **Training partner**. For physios, choose **Physio** or **Head Physio** under **Physio title**,
   and place them in the squads or teams they look after. Only the Head Physio looks after every
   athlete; a physio in no squad or team sees no athletes.
3. On **Checks**, for athletes and guests, check their date of birth against PlayHQ or ID. **Date of birth** starts with the
   date they entered when they asked to join, marked as theirs and not yet checked; it's saved as
   the checked date, with your name, only when you save their page. If PlayHQ or ID shows a
   different date, type the right one (DD/MM/YYYY) and the page notes the one they gave. If you
   clear the field, **Use the date they entered** puts theirs back. The page shows who recorded the
   date and when. A guest has to be 18 or over, and the page says so under a date that makes them
   younger. An athlete under 18 gets a **Family** tab with **Parents and guardians**. You can approve a child
   before a parent or guardian is linked: their app stays locked, showing only their link code,
   until a verified one is, and the section says **Locked** while it is. Each parent or guardian
   who entered the child's code is listed there: tap **Link them** once they're approved and
   verified, or **Not their parent** to turn the request down. A parent still waiting for approval
   is linked when you approve them. You can also link a parent or guardian by hand, with the
   search started from the email the child gave: tap a guardian to link them (tap ✕ to unlink).
   Each match shows their email, to tell apart two parents with the same name. Only verified
   guardians can be linked; unverified ones show "(not verified)".
4. On **Checks**, for coaches, managers, physios, statisticians, temporary helpers, committee members and admins, record their **Working With Children
   Check** by tapping the button under it and following the steps (see [Checking a
   card](#checking-a-card)). Not everyone needs a card. Tap **Which rule applies?** and short
   steps show what can apply to someone in their roles, each with a line saying what it means
   (see [Which rule applies](#which-rule-applies)): a card, a lodged application, a volunteer
   exemption, or, for a committee member, admin or statistician, exempt with a reason. You can't
   choose your own, so ask another admin.

   Tap **Who needs a check, and the rules** to read the rule in words; under it, **Read the rules at the source** links to the Working with Children (Screening) Act, the
   Screening Unit's guide to who needs a check, and its fact sheets on national events and tours,
   parent volunteers, who can't use an exemption, and sport and recreation, and to its page on
   applying, and working while an application is assessed.

   Someone who has applied for a check, new or a renewal, and has the receipt, can start or keep
   working while it's assessed. Under **Check applied for**, tap **Record an application**, enter
   the **Application number** and the **Day it was lodged** from the receipt (within the last 90
   days), choose **New check** or **Renewal**, tap **Attach the receipt** (a PDF or photo, kept
   where only admins can open it) and tap **Save application**. They get a to-do to accept a
   declaration that they've had no negative or interim negative notice, aren't charged with or
   convicted of a Class 1 offence as an adult and haven't withdrawn it, and their role starts when
   they do. It then counts as their check: you can approve them, and they can be a safeguarding
   contact. Every 30 days you get a to-do to look it up (**Check its status online** opens the
   Screening Unit's online services, which need the application number and family name) and tap
   **Still being assessed**. If nobody does for 90 days it lapses and their role pauses until
   someone does. Recording their card ends it by itself; if it's withdrawn or refused, tap **It's
   ended**, choose why and add what happened. A Screening Unit notice stops it, and you can't
   record an application lodged before the notice. **Open the receipt** shows it in the app. You
   can't record or confirm your own; ask another admin. Ended applications stay listed under
   **Earlier** and in the report.
5. For a **Temporary helper**, on **Roles**, check **What they'll help with** and their **First day** and
   **Last day**. The page shows what they said about their check, the card number they gave and
   when they accepted the club's policies. Tap **Save for now** to record their card or exemption
   while you wait for them to accept it.
6. Tap **Approve**, which is under every tab.

The app won't approve or save:

- an athlete without a date of birth. Athletes approved before this was needed keep their access,
  show "No date of birth" under **Needs checking**, and need one the next time you save them;
- a guest without a date of birth, or under 18: approve them as an athlete with a parent or
  guardian linked instead;
- a new parent or guardian who isn't verified, or who hasn't entered the link code of an approved
  child under 18 (approve the child first). Parents and guardians approved before link codes keep
  their approval;
- a coach, manager or physio without a current Working With Children Check, a check application
  that hasn't ended, lapsed or been stopped, or a volunteer exemption. One still waiting for their
  declaration lets you approve them, but their role waits for them to accept it;
- a new committee member without a current Working With Children Check, an application like that,
  or an exemption. Committee
  members approved before checks were needed keep their access until the club's committee checks
  date (see [Safeguarding contacts](#safeguarding-contacts)), and show under **Needs checking**
  until you record a check or exempt them;
- a new admin without a current Working With Children Check, an application like that, or an
  exemption. Admins approved
  before checks were needed keep their access and show under **Needs checking** in the same way;
- a new statistician without a current Working With Children Check, an application like that, a
  volunteer exemption, or an exemption with a reason, such as one who only records opens games.
  Statisticians approved before checks were needed keep the role until the club's statistician
  checks date, and show under **Needs checking** until you record a check or exempt them;
- a temporary helper without their task and dates, whose last day has passed, who hasn't
  accepted the club's policies, or whose card doesn't last to their last day and who has no
  exemption they've accepted covering every day they help. Changing an approved helper's dates
  is refused too if their check or exemption doesn't cover the new ones.

Approval isn't the only time the check counts. A coach's, manager's or physio's role pauses the day
after their check expires, and so does a committee member's when a check you recorded for them
expires. They keep their squad and team places and see a note on **Today**; the role
comes back as soon as you record the renewed check. A volunteer exemption works the same way: the
role pauses when it ends by itself, and **Needs checking** lists them 60 days before. So does a
check application: the role pauses if it lapses or a notice stops it. An admin's
role doesn't pause when their check expires, so the club can never be locked out of its own app;
they show under **Needs checking** and on every admin's to-do list until the renewed card is
recorded, and they can still be stood down. But 30 days after their card expired, or 30 days after
the club's committee checks date if they have none, they stop seeing under 18s' injuries and
accepting their clearances, and **Today** says so. Everything else an admin does still
works. A current check, an application in force or a parent volunteer exemption brings it back; an
exemption with a reason doesn't. A statistician's role pauses the same way as a committee
member's: the day after a recorded check expires, or from the club's statistician checks date.

<img src="user-guide/admin-children-injuries-closed.png" width="210" alt="An admin's Today saying they can't see under 18s' injuries until their check is recorded">

**Verifying someone.** Guardians must be verified before they can be approved or linked to a child. On **Checks**, under
**Verify who they are**: get the
6-digit code from their app yourself (it shows while they wait for approval, and for a
guardian until they're verified), in person or over a channel you already trust, enter
it under **Their code** and tap **Check code**. Or, under **How you checked**, choose **Matched to
PlayHQ** (their PlayHQ email matches the parent on the registration) or **ID sighted**, write what
you checked under **What you checked**, and tap **Record check**. The member then shows as
"Verified", with how and, under **What was checked**, your note. You can't verify yourself, change your own date of birth, card details or roles, or exempt yourself; ask another admin. An admin can't approve a member who hasn't given their name.

**Cards members send in.** A coach, manager, physio, committee member, statistician or admin who
needs a check can send in their own card from **Today** (see [Sending in your own
check](#sending-in-your-own-check)). Your to-do list shows **Check N Working With Children Checks
members sent in**, which opens just those members, and **Needs checking** marks them "Sent in a
card to check". On the member's **Checks** tab, **Card they sent in** shows the card number, expiry, name on
the card and when they sent it, and says it doesn't count until you've checked it. Tap **Check the
card they sent in** and follow the steps below. The first step shows their card as they sent it;
you can't change the number or expiry there. If something's wrong, tap **Something's wrong: send it
back**, write what to fix and tap **Send it back**; they see the note and a to-do to send it again.
Otherwise go on through the steps, correcting the **Name on the card** if needed, and tap **Record
check** at the end. That records the card and your check together, so their
paused role comes back only once you've checked it. You can't accept or send back your
own card: another admin does. A card you record yourself closes the one they sent.

#### Which rule applies

Not everyone who works with children at the club needs a card. **Which rule applies?**, on the
member's **Checks** tab, opens two or three short steps. Nothing is recorded until the last one.

1. **Which rule applies?** Only what can apply to someone in their roles is listed, each with a
   line saying what it means. Tap one, then **Next**.

   | Choice | Who it's for | What the next step asks |
   | ------ | ------------ | ----------------------- |
   | **Has a card** | Anyone who holds a Working With Children Check card, or is getting one. | Nothing: the last step goes on to [Checking a card](#checking-a-card). |
   | **Has applied for a check** | An adult with no current card who has lodged an application, new or a renewal, and has the receipt. Not offered for a temporary helper. | Nothing: the last step says to record it under **Check applied for** on their Checks tab. |
   | **Parent volunteer** | A coach, manager, physio, statistician or temporary helper volunteering at the club their own child plays in. | **Their child**: an approved athlete under 18 they're linked to as a guardian. A temporary helper can't be linked as a guardian, so you search for their child among the club's athletes under 18. |
   | **Under-18 volunteer** | A coach, manager, physio, statistician or temporary helper under 18 (it needs their date of birth). | Nothing. |
   | **Short-term visitor** | Someone who doesn't normally live in WA, for two weeks. | **Day they arrived in WA**. |
   | **National event or tour** | Someone who doesn't normally live in WA, for up to 30 days in a row at an event or tour run by a recognised body with children from more than one state, territory or country. | Its **First day**, the **Event or tour** and who it's **Organised by**. |
   | **Exempt, with a reason** | A committee member, admin or statistician whose role never puts them with children, such as a treasurer who is never at training or games, or a statistician who only records opens games. Never offered to someone who also coaches, manages or is a physio. | **Why they don't need a check**. |

   **Parent volunteer** isn't listed until the parent is linked to their child on the **Family**
   tab, and the screen says so. Being supervised by someone with a check doesn't count as any of
   these.
2. The step for what that choice needs, if it needs anything (the last column above).
3. **Confirm.** The screen reads back the choice and what you entered, and says what happens
   next. Tap **Record exemption** (or **Check their card**, which goes on to the card's steps).

A parent volunteer, under-18, visitor or national event exemption starts once the member accepts
the exemption declaration: they get a to-do for it (a temporary helper sees **Read the
declaration** in their steps), and their role starts when they do. A parent's exemption ends by
itself when their child turns 18 or leaves, an under-18's when they turn 18, and a visitor's or
event's after its last day. A parent's exemption doesn't cover overnight camps or trips, and the
app doesn't mark events as overnight, so a parent volunteer going on a tour or state
championships needs a check: record it before they go. The app refuses a visitor or national
event exemption for someone who has used either one in the 12 months before or after, counting
from when they accepted it and it started; one replaced before its first day doesn't count.

Their Checks tab then shows the exemption in place of the card: where it's up to and who
recorded it, or the reason with who exempted them and when. **Change which rule applies** opens
the steps again, starting from what their record says. Choosing **Has a card** ends an
exemption; every volunteer exemption stays on their page (ended ones under **Earlier
exemptions** on **History**) and in the report. An exemption also ends by itself when you save
them out of the roles it was for: a volunteer exemption when they no longer coach, manage, treat,
record stats or help, and an exemption with a reason when they take a role that can't be exempt.

<img src="user-guide/screening-which.png" width="210" alt="Which rule applies, step 1: the choices for a coach who is a parent, each with a line saying what it means">
<img src="user-guide/screening-details.png" width="210" alt="Step 2 for a short-term visitor: the day they arrived in WA">
<img src="user-guide/screening-confirm.png" width="210" alt="The last step: the choice read back, what happens next, and Record exemption">

#### Checking a card

Checking a card, which the reports call validating it, is done in four short steps, one screen
each. Do it when someone joins, when their card is renewed or has expired, and at least once a
year. On the member's **Checks** tab, under **Working With Children Check**, the page shows the
card on record, how it was last checked and anything still to do, and one button opens the steps:
**Add and check their card** when none is recorded, **Record their renewed card** when it has
expired or expires within 60 days, **Check their card again** otherwise, or **Check the card they
sent in**. Your to-dos about checks open the member's page at that button.

1. **The card.** Ask them for their card, or a photo of it, and enter the **Card number** and the
   **Expires** date as printed. Cards last three years, so a later expiry is refused, and so is an
   expired card. A card already on record is filled in for you: leave it as it is to check the
   same card again, or type the renewed one over it.
2. **Check it.** Make sure the card is theirs and still counts: the name, card number and expiry
   match, and it hasn't been cancelled or suspended. Then choose how you checked: **Checked
   online** (you used Check WWC Card validity on the Screening Unit's website and it says the card
   is valid), **Card sighted** (you held the card, or they showed it to you, and it's theirs) or
   **Screening Unit letter** (the club has the Unit's letter saying their card was issued). **Open
   the Screening Unit's online services** opens its website. Enter the **Name on the card** as the
   card or the website shows it, even if the app has a different name for them.
3. **Register them with the Screening Unit.** Tell the Working with Children Screening Unit, the
   state government department that issues the checks, that they do child-related work connected
   with your club. Use Register card holders on its website, signed in as the club or as its
   association: either is fine. You're registering them with the Screening Unit, not with the club
   or the association, and the Unit then says if their card stops counting. A renewed card is
   registered again. Choose **Registered**, or **Not yet** to record the check now; registering
   them then stays on your to-do list.
4. **Confirm.** The screen reads back the card number, expiry, name on the card, how you checked
   and whether they're registered with the Screening Unit. Tap **Record check**. Nothing is saved until you do, so **Back**
   or leaving the screen changes nothing.

Recording saves the card and your check together, with your name and the date, and the member's
page shows who checked it, how and when. A new card number or expiry always needs a new check.
If you have the card's details but can't check it yet, enter them in step 1, go on to step 2 and
tap **Save the card, check it later**: the card is saved, and checking it stays on your to-do
list. You can't check your own card: another admin does.

**Linking guardians.** On the child's **Family** tab, linking or unlinking a guardian takes effect when you save. Add a **Reason for
the change** if there is one, such as a parenting order you've seen; only admins see it. When you
save, the child's guardians, and the child if they're 13 or over, get a message naming the
guardian and you, without the reason. **Guardian link history**, on the **History** tab of the child's page and of the
guardian's, lists every link and unlink with who made it, when and why. If you're one of the
child's guardians, or you entered the child's code yourself, another admin has to change who their
guardians are or answer your request.

A parent or guardian's **Family** tab lists their children under **Guardian of**, each with their date of
birth and squads and teams, and under **Children whose code they entered** each child waiting to be
linked, with **Link them** (once the parent is approved and verified) and **Not their parent**.

**When a child is locked again.** If a child's last verified parent or guardian is unlinked, loses
their access or deletes their account, the child's app locks again and they get a new link code.
Every admin gets a **Club safeguarding** message naming the child and the parent who was the last,
and the child shows under **Needs checking** until another verified parent or guardian is linked.

**Who has viewed their records.** An approved athlete under 18's page has **Who has viewed their
records** on its **History** tab: everyone other than the athlete and their guardians who opened their injuries, injury
documents, check-ins, game goals, season KPIs, test results, named survey answers or member record, with their role and when, newest first. Opening
a child's member page is itself recorded, so your own views are listed too. The child's verified
parents and guardians see the same list from their **Family** tab.

<img src="user-guide/records-admin.png" width="210" alt="The History tab of a child's member page, with Who has viewed their records">

When an athlete turns 18 their guardians lose access to them that day (injuries, check-ins, goals,
certificates and the cards in their Family tab); the next time you save the athlete the links are removed.

To turn someone down from the full record, go to the end of **Overview**, choose a reason (**PlayHQ email doesn't match**, **Not registered with the
club** or **Other**) and tap **Don't approve**. They see the reason and can request again.

<img src="user-guide/members.png" width="210" alt="Members list with Needs checking at the top">
<img src="user-guide/members-filters.png" width="210" alt="Filters open: Role, Squad or team, Age and Checks and app, with Athletes and Under 18 chosen">
<img src="user-guide/members-inactive.png" width="210" alt="Members list with a member under No team or role for 2 years, showing when they were last active">
<img src="user-guide/member-approve.png" width="210" alt="A parent's request on the Checks tab of the full record: Verify who they are, Their code and Check code, with Approve underneath">
<img src="user-guide/member-new.png" width="210" alt="The full record of an athlete's request, on Overview: Back to the request's summary at the top, what needs attention before approving, then their details and Approve">

<img src="user-guide/member-date-of-birth.png" width="210" alt="The Roles tab of a child's request, with the role and squad they asked for chosen">
<img src="user-guide/member-date-checked.png" width="210" alt="The Checks tab of a child's request: Date of birth started from the date the child gave, marked to check against PlayHQ or ID">
<img src="user-guide/member-guardian-search.png" width="210" alt="The Family tab of a child's request, with the guardian search started from the email the child gave">
<img src="user-guide/member-under-18.png" width="210" alt="An athlete under 18's Family tab with their guardian linked">
<img src="user-guide/member-link-request.png" width="210" alt="A locked child's Family tab, with the parent who entered their code waiting for approval">
<img src="user-guide/member-link-parent.png" width="210" alt="A parent's Family tab, with the child whose code they entered, their date of birth and squad">
<img src="user-guide/member-guardian.png" width="210" alt="A guardian's Family tab, with the child they are linked to under Guardian of">
<img src="user-guide/member-verify-id.png" width="210" alt="Recording on Checks that you sighted a guardian's ID, with what you checked">
<img src="user-guide/member-guardian-history.png" width="210" alt="Unlinking a guardian on the child's Family tab, with a reason">
<img src="user-guide/member-history.png" width="210" alt="A child's History tab: Who has viewed their records, then the Guardian link history">
<img src="user-guide/member-wwcc.png" width="210" alt="A coach's Checks tab: no check recorded, the Add and check their card button and the four steps it opens, then Which rule applies?, with the rules folded to one line above">
<img src="user-guide/member-wwcc-exempt.png" width="210" alt="Committee member exempted from the Working With Children Check, with the reason">
<img src="user-guide/member-wwcc-admin.png" width="210" alt="An admin who needs a Working With Children Check: the card button, with Which rule applies? under it">
<img src="user-guide/wwcc-check-card.png" width="210" alt="Step 1 of 4, The card: the card number and the date it expires">
<img src="user-guide/wwcc-check-how.png" width="210" alt="Step 2 of 4, Check it: Checked online, Card sighted or Screening Unit letter, each saying what it means, then the name on the card">
<img src="user-guide/wwcc-check-register.png" width="210" alt="Step 3 of 4, Register them with the Screening Unit, under the club or its association: Registered, or Not yet">
<img src="user-guide/wwcc-check-confirm.png" width="210" alt="Step 4 of 4, Confirm: the card, how it was checked and whether they are registered with the Screening Unit, then Record check">
<img src="user-guide/member-wwcc-sent.png" width="210" alt="A card a paused coach sent in, which doesn't count until it's checked, with Check the card they sent in">
<img src="user-guide/wwcc-check-sent.png" width="210" alt="Step 1 for a card a member sent in: their card as they sent it, with Something's wrong: send it back">
<img src="user-guide/member-volunteer-exempt.png" width="210" alt="A manager recorded as a parent volunteer, waiting to accept the declaration">
<img src="user-guide/member-volunteer.png" width="210" alt="A temporary helper waiting for approval: their task, dates and what they said">
<img src="user-guide/member-visitor-exempt.png" width="210" alt="A national event exemption on a temporary helper's Checks tab, waiting for them to accept the declaration, with Change which rule applies">
<img src="user-guide/member-wwcc-application.png" width="210" alt="Recording a coach's lodged Working With Children Check application with its receipt">
<img src="user-guide/member-wwcc-application-open.png" width="210" alt="A coach's application in force, with Still being assessed and It's ended">
<img src="user-guide/member-physio.png" width="210" alt="A physio placed in two squads">
<img src="user-guide/member-head-physio.png" width="210" alt="The Head Physio, who looks after every athlete">

### Adding a child who won't use the app

A child under 18 with no phone, or who won't use the app, can be added with no sign-in of their own.
Their parent or guardian does everything for them (see
[A child who won't use the app](#a-child-who-wont-use-the-app)). Only you can add one, and only for
a parent who is verified.

1. A parent asks, when they join or from **Add another child** in their **Family** tab, with the child's name, date of birth and
   squad or team. In **Members** they show under **Waiting for approval** or **Parents asking to be
   linked**, with "Asked to add Sam Small, who won't use the app".
2. Open the parent's page and verify who they are on **Checks**, as for any parent.
3. On **Family**, under **Children who won't use the app**, tap **Check and add** beside the child. Check their
   name and date of birth against PlayHQ, and that this parent is their parent or guardian. Choose
   their squads and teams (a team's squad is added with it), then tap **Add child**. Or tap **Turn
   down** if PlayHQ doesn't match.
4. The child is approved as an athlete and linked to the parent, and a parent still waiting is
   approved with them. The parent follows the child into their squads and teams.

You can also tap **Add a child who won't sign in** on any verified parent's **Family** tab, with no request.
A child added this way can be under 13, has no email and can't sign in, and can only ever be an
athlete. Their page says so under **Sign-in email** on **Overview**, and **Members** and registers show **No app**
beside their name. Add a second parent from the child's page, as for any child. You can't add your
own child: another admin does.

<img src="user-guide/no-app-child-admin.png" width="210" alt="Adding a child who won't use the app from their parent's page">

### Changing or removing members

Open any member and go to **Roles** to change their role, squads, teams or titles, then tap **Save changes**. A
committee member's or admin's page has a **Title** field (President, Secretary and so on), which
shows on their **Today** and in the Members list. Other members don't have this field. A coach's
or manager's title is set by the app from their teams, or their squad until they're in a team, and
shows under their squads and teams as "Their title in the app"; choose **Head Coach** or
**Assistant Coach** for each group under **Head or assistant coach in**. A physio's page has **Physio title**, where
you can make them the **Head Physio**; it shows as "Head Physio" on their **Today** and in the
Members list. **Overview** shows their **Preferred
name** if they've set one.

On your own page, **Roles** shows **Roles you hold** instead, without the list to tick: another
admin adds or removes your roles, including taking away your admin role. You can still pick your
**Main role**.

If you're an admin who also plays (see **Admins can also be athletes** in
[Club options](#club-options)), the same goes for your own athlete record in squads and teams.
Another admin, or your coach, places you in a squad or team and picks your selection, makes you a
captain or club captain, marks your attendance, brings you in for a tour or a game and records your
games played up, approves your milestones and changes your milestone details, and takes you off an
award shortlist. The app and the club's database both refuse you doing it yourself; your own line
shows where you stand. As already, nobody clears their own injury, adjusts or approves their own
community hours, assesses themselves in selections, sets their own KPIs or records their own
fitness results. You still report your own absences and injuries, as every athlete does.

**Roles they hold** is one list: tick every role the member holds. Ticking a role adds it and keeps
the others, so a committee member who also coaches, manages a team, plays or is a parent stays on
the committee and gets what each role can do; untick a role to take it away. Someone always holds
at least one role. Guests and temporary helpers hold their role on its own, so ticking Guest or
Temporary helper replaces the others, and ticking another role for a guest replaces Guest. When
they hold more than one, **Main role** picks which comes first beside their name and which tab the
app opens on for them (Club for a committee member or admin, Family for a parent, Team for the
others). The rules in
[Combining roles](#1-roles-at-a-glance) apply, and the page says what's wrong before you save. When
someone has more than one squad or team role, each squad shows **Role in** so you can pick which
role they're there as; its teams follow the squad. Coaches, managers and physios need a current
Working With Children Check whichever role it is, and that includes athletes under 18 who coach.

A parent or guardian is in each team their child under 18 plays in, without being in its squad.
That place comes with their child: saving their page keeps it, even if you leave the team out, and
it goes when their child leaves the team. For a coach whose child plays in a team, choosing them as
that team's coach makes them its coach instead. Saving a member's page changes only the squads and
teams you changed, so their parents' **What's changed** lists only real moves.

- **Remove access**, at the end of **Overview**, stops someone using the app but keeps their account. Choose a reason first.
  From then on they can't read any message, chat group post, photo or file, ones they sent
  included, or see who read or answered their messages. Nothing is deleted: give them access again
  and their messages are back.
- **Stand down**, on **Checks**, is for when someone must be kept away from children straight away, for example
  when the Working with Children Screening Unit sends an interim negative notice or a negative
  notice, an interstate decision bars them, or an allegation is being looked into. Choose the
  reason (and write it down for **Other**), then tap **Stand down now**. Their coach, manager,
  physio, committee, admin, statistician and temporary helper roles stop at once, and they're taken out of the squads and teams
  they coach, manage or treat. They also stop seeing what they made in those roles: attendance
  they took, their session plans and the messages they sent, with who read them. Plans they shared
  stay with the squad or team. Messages they got as a coach, manager, physio, committee member or
  admin go from their inbox too. Their athlete and guardian roles carry on, so a parent still sees
  their own child, whole-club messages and the messages that reached them as a parent or athlete. **Today** says their role is paused and to talk to a club admin. Only
  admins see the reason. While they're stood down their page says so above the tabs, with the roles that are paused; tap that line to open **Checks**. **Lift stand-down** ends it and puts back their places in this season's
  squads and teams. Every stand-down is kept on their page and in the Working With Children Checks
  report, with who started and lifted it, even if the member is later deleted. You can't stand
  yourself down.
- **Screening Unit notices** records every notice the Working with Children Screening Unit sends
  about a member, in short steps. Start from **Club > Safety and conduct > Screening Unit notice**
  when the letter arrives, or from **Record a notice** on the member's **Checks** tab, which skips
  the first step.
  1. **Who it's about.** Search for the member the notice names, and check the name and date of
     birth on the notice against their record.
  2. **What the notice says.** Choose the kind: **Interim negative notice**, **Negative notice**,
     **Interstate decision**, **Card cancelled or suspended** or **Other notice**. Each says what
     it means and whether it stands them down. A letter saying their card was issued or renewed
     isn't a notice: **Check their card instead** opens the steps for checking a card, with
     **Screening Unit letter** already chosen.
  3. **When it arrived.** Enter the **Date it arrived** and **What the club did**.
  4. **Confirm.** The screen reads it back and says exactly what recording will do. Any kind but
     **Other notice** stands them down straight away if they hold a coach, manager, physio,
     committee, admin, statistician, Studio or temporary helper role: those roles stop and they're
     taken out of this season's squads and teams until an admin lifts the stand-down. Tap **Record
     notice and stand down** (or **Record notice**). Nothing is saved until you do.

  The next screen is **Next: tell the governing body**, with its name and phone number from
  Safeguarding. Tell them in writing, then enter the **Date you told them** and tap **Governing
  body told**, or tap **I'll do this later**: until it's recorded it stays on your to-do list, and
  the notice on the member's **Checks** tab has the same date and button. Notices are kept on
  their page and in the Working With Children Checks report. You can't record a notice about
  yourself.
- **Delete member**, in red at the end of **Overview**, permanently deletes their account, details, squad and team places and guardian
  links. The club's safeguarding records about them stay, under the name they had: their
  attendance, training certificates, message receipts, consents, code of conduct acceptances,
  policy acknowledgements, exemptions (ended on the day), stand-downs, Screening Unit notices, and
  who viewed their records. Each goes when its own keep period ends (see [Record
  keeping](#record-keeping)). Messages they sent stay, and their injury records are kept for the
  club's period for cleared injuries, counted from when they left. You can't delete a member a
  concern names: the app says so, and their account and records stay while the concern names
  them. The member is only told to contact an admin. In the attendance report and a message's read receipts they show with "(deleted)" after
  their name.

<img src="user-guide/member-committee-coach.png" width="210" alt="A committee member who also coaches: Committee and Coach ticked under Roles they hold, and Main role">
<img src="user-guide/member-title.png" width="210" alt="A committee member's Roles tab: the roles they hold and their title">
<img src="user-guide/member-coach-title.png" width="210" alt="A coach's teams on Roles, head or assistant coach in each, and the title the app gives them">
<img src="user-guide/members-titles.png" width="210" alt="Members list with committee and coach titles">
<img src="user-guide/member-roles.png" width="210" alt="An athlete who also coaches, on Roles: the roles they hold, main role and their role in each squad">
<img src="user-guide/delete-member.png" width="210" alt="Delete member confirmation, at the end of Overview">
<img src="user-guide/member-stand-down.png" width="210" alt="Standing a coach down on Checks, with the reasons to choose from">
<img src="user-guide/member-stood-down.png" width="210" alt="A stood-down coach's Checks tab, with the line above the tabs, Lift stand-down and an earlier stand-down">
<img src="user-guide/screening-notice-who.png" width="210" alt="Recording a Screening Unit notice from the Club tab, step 1 of 4: finding who it's about">
<img src="user-guide/screening-notice-kind.png" width="210" alt="What the notice says: each kind of notice, what it means and that it stands them down straight away">
<img src="user-guide/screening-notice-confirm.png" width="210" alt="Confirm: the notice read back, what recording it will do, and Record notice and stand down">
<img src="user-guide/screening-notice-told.png" width="210" alt="Next: tell the governing body, with the date you told them and Governing body told">
<img src="user-guide/member-screening-notice.png" width="210" alt="A Screening Unit notice on Checks, waiting for the governing body to be told, with Record a notice below it">

#### Correcting a date of birth

If you find a member is younger than they told the club, correct **Date of birth** on **Checks**
and tap **Save changes**. When the new date makes them under 18, or under 13, and the date they
gave or had didn't, the page says so in an orange line before you save, because a child giving an
older age is a safeguarding red flag:

- **They're locked at once.** An athlete under 18 with no verified parent or guardian sees only
  their link code, and is told their club checked their date of birth. Under 13, their app stays
  locked until their 13th birthday, whoever is linked to them, because FirstPass HQ is for members
  aged 13 and over; a request to join from someone under 13 is declined.
- **Every admin and Child Safety Officer gets a Club safeguarding message** naming who corrected
  it, the date they gave and their real age, with what to do: contact their parent or guardian,
  check who has been in touch with them through the club, and raise a concern if anything worries
  you. Parents already linked are told when it locks their child until 13. The correction stays on
  **Checks**, with who made it and when.
- **Add a parent's email.** A child with no parent linked has a **Parent or guardian's email**
  field, so you can reach them; an adult's request to join keeps none.
- **Their roles must still fit.** A date that would make a parent, guest or manager under 18, or
  give someone under 13 a role other than athlete, is refused and nothing is saved: change their
  roles and save first, then correct the date.
- **If the account turns out to be a parent's,** it can't become a parent or guardian account on
  an earlier check: tick **Guardian** and the page asks you to verify again who uses it (their
  code in person, or checked against PlayHQ or ID). The earlier check is kept in the note.
- **Blocks:** an adult's block on them in a chat group stops counting, as an adult can't block a
  member under 18.

### Squads, teams and selections

**Starting setup.** A new club starts with no squads or teams. The first time an admin opens
**Squads and teams**, they choose a starting setup to match the club's competition:

- **AMMNA State Teams**: four squads (Mixed Open Squad, Open Squad, 20 & Under Squad and 17 & Under
  Squad) with squads on. Members join a squad and teams are named from it at
  selections.
- **WA Netball League**: four teams (Mens Team, Opens Team, 21 & Under Team, Futures Team) with
  squads off. Members join a team straight away.
- **Blank**: nothing is added. Add your own squads or teams below.

The squads or teams are added to this season, and squads are switched on or off in
[Club options](#club-options) to match. Add, rename or remove them afterwards as usual. A club
that chose Blank can still pick a setup with **Use a starting setup instead** until it adds its
first squad or team. Clubs that already had squads or teams don't see this choice.

<img src="user-guide/team-templates.png" width="210" alt="Choosing a starting setup for squads and teams">

**Squads and teams** lists the current season's squads with the teams named from each. The note at
the top says whether the club uses squads and what that means.
Tap a squad or a team to open its page: everyone in it by name and position, and for a team
**Change who's in it** and **Choose captains** (which names the captains it has now). Tap anyone
in the list to open their member page; an injury line under an athlete's name still opens the
injury. A team's
goals aren't there: team goals and the team's comments on them stay with the team, so an admin
doesn't read them unless they also coach it or are the parent of one of its athletes.

<img src="user-guide/team-admin.png" width="210" alt="An admin's page for a team: Change who's in it and Choose captains, then its people">

If the club has switched squads off in [Club options](#club-options), it's called **Teams** and
works more simply:

- **Add a team**: give it a name. There are no squads to choose from.
- **Choose who is in a team**: tap the team to open its page, then **Change who's in it**. Every
  approved athlete, coach and manager is listed. Pick
  **Final team**, **Training partner** or **Not selected this time** for athletes, and **In this team** or
  **Not in this team** for coaches and managers. For a coach in the team, choose **Head Coach** or
  **Assistant Coach**. An athlete is in one team at a time: one already in another team shows
  "In Open B now.", and selecting them shows "Moves here from Open B when you save." Saving moves
  them, and any captaincy they had there ends. Coaches can be in more than one team. The parents and guardians of an athlete under 18 follow them into and out of
  the team by themselves. An athlete who is injured shows **Injured since** the day they were hurt,
  and one cleared in the last 14 days **Cleared** and the day, so you can pick with that in mind;
  nothing else about the injury shows there.
- On a member's page, **Teams** replaces **Squads**, and athletes are picked as a final team athlete
  or training partner for each team.
- There is no squad phase to mark complete: coaches look after their team's athletes from the start.

Switching squads off part way through a season moves nobody and deletes nothing: the squads you
already have, and the teams named from them, keep working until that season ends, and the next
season starts with teams only. If you don't want to wait, **End squads now instead** on the Teams
screen does it straight away after an **Are you sure?** step: every team leaves its squad and the
squads are removed from the season. Athletes who are only in a squad, not in a team, then drop off
coaches' lists and stop getting squad messages until you add them to a team. Nothing is deleted.
Switching squads on when you only have teams works the other way:
add squads as usual, and **Put Opens Team in a squad**, under the teams, puts that team in a squad of the same season.
Everyone in the team joins the squad too and keeps their place in the team.

With squads on:

- **Add a squad or team**: choose Team or Squad, give it a name, and for a team pick the squad it's
  named from.
- **Name a team**: tap the team to open its page, then **Change who's in it**. For each person
  in the squad, choose **Final team**, **Training partner**
  or **Not selected this time** for athletes, and **In this team** or **Not in this team** for coaches and
  managers and physios. For a coach in the team, choose **Head Coach** or **Assistant Coach**; they
  start with the one they have in the squad. An athlete is in one team at a time: one already in
  another of the season's teams shows "In Open B now.", and selecting them shows "Moves here from
  Open B when you save." An admin who plays sees their own line with where they are ("Final team.
  Another admin picks you.") and no choices: another admin picks them. Saving moves them, and any captaincy they had in the other team ends, so
  each team ends up with its own athletes. A coach can be in as many of the squad's teams as the
  club likes: "Also coaches Open B." shows the others. People not selected stay in the squad, and so do the
  athletes, coaches and managers selected. A physio selected for a team moves out of the squad
  into it (a physio left in the squad looks after the athletes in all its teams); they can be in
  several of the squad's teams, and other squads and teams they're in are untouched. Once they're
  selected for none of the squad's teams they go back into the squad. The parents and guardians of
  an athlete under 18 follow them into and out of their squads and teams by themselves, joining a
  squad or team when the athlete is put in it and leaving when the athlete does (unless another of
  their children is in it), so they see its calendar, matches and people. You don't place parents
  and guardians yourself.
  **Save team** says who joins, leaves or changes place, then asks once more: everyone in the team
  sees it as soon as you save, so check the head coach has talked to the athletes first.
- **A proposed team.** With [Selections](#selections) on, a round's head coach can send you the team
  they propose. **Check a proposed team** shows on your to-do list and opens the team, with who sent
  it, when, and how many places. Tap **Use these places** to put them on the page, change any you need
  to, then **Save team** and **Confirm the team**. You see names and places, never the reasons. The card also
  says how many of the round's selectors agree, and whether its auditor has signed off since it was proposed.
  If someone doesn't agree or hasn't answered, or the audit isn't done, HQ warns you again before you confirm;
  you can still go ahead, and the report for the committee says so. A head
  coach can't propose a place for themselves or their own child, so the page says who is left to you. **Send back** changes
  nothing and asks the head coach to talk to you. Who sent it, who answered and when is kept.
- **Cut a squad.** After selection rounds for a large squad, such as everyone who came to trials or
  registered their interest, tap the squad, then **Cut the squad**. Everyone starts as **Staying**. Tap
  **Not staying** for those who missed out, or **Use what they proposed** if the head coach sent you who
  stays (**Check who stays** is on your to-do list). Tap **Cut … from the squad**, read the names, then
  **Confirm the squad**. The same warnings about the selectors and the auditor show here. They leave the squad and its teams together, and their parents and guardians with
  them. They stay members of the club, nothing written about them is deleted, and the rounds they were in
  keep them so the head coach can still share how they went. Check the head coach has talked to them first.
- **Rename** or **Remove** a squad or team: tap it to open its page, and both are at the end of it
  (without squads too). Removing it takes it off this season's lists, members' tabs and coaches'
  to-dos; its attendance and other records are kept, and you can **Bring back** it later from
  **Squads and teams**.
- **Mark squad phase complete** when a squad's teams are named. From then on, coaches only
  look after their own team's athletes. Physios are unchanged: one left in the squad still looks
  after everyone in it. So only the squad's physio or the Head Physio can endorse the clearance of an
  athlete left only in the squad; admins can't. If neither exists, every admin's to-do list shows
  **Nobody can endorse Jordan's clearance** until you make a physio Head Physio or place one in the
  squad. You can **Undo** it. New members still ask to join a squad, and when you approve one
  you can put them straight into one of its teams (see [Approving members](#approving-members)).

<img src="user-guide/squads-and-teams.png" width="210" alt="Squads and teams">
<img src="user-guide/name-team.png" width="210" alt="Naming a team from a squad">
<img src="user-guide/name-team-proposed.png" width="210" alt="A team its head coach proposed: how many selectors agree, the auditor hasn't signed off yet, Use these places, and Send back">
<img src="user-guide/cut-squad.png" width="210" alt="Cutting a squad: who the head coach proposed stays, and Staying or Not staying for each athlete">
<img src="user-guide/selections-complete.png" width="210" alt="Marking the squad phase complete">
<img src="user-guide/remove-squad.png" width="210" alt="Removing a squad from this season, on its own page">
<img src="user-guide/teams-no-squads.png" width="210" alt="Teams, for a club without squads">
<img src="user-guide/team-no-squad.png" width="210" alt="Choosing who is in a team without a squad">

### Seasons

**Seasons** handles the change-over to a new season. It takes a few weeks, so the top of the screen
keeps track: **Changing over to 2027–28** lists the three steps, ticks the ones that are done, says
how many are done (such as "1 of 3 done") and explains the next one. While members are being placed
it counts who is left, such as "10 not placed yet", and says **Everyone placed** when nobody is. Not
everyone comes back, so you can archive the old season with some people unplaced.

The three steps:

1. **Start the next season.** This creates empty squads with the same names, and their squad
   calendars, for the new season (for example 2027–28). Nobody is moved, and last season keeps
   running alongside.
2. **Place returning members.** Open each new squad and pick who's coming back from last season's
   squads. They keep their club role, and coaches keep their title. New people still send a join
   request and join the newest season's squads.
3. **Archive the old season once it has finished.** The app allows this only once the next season
   has been started. Its squads and teams leave everyone's
   tabs, calendars, messages and to-dos. Attendance, injuries and check-ins are kept, and you can
   bring the season back.

Nothing is deleted when a season is archived.

In a club without squads, starting a season copies last season's teams (and their calendars)
instead, and you place returning members in each team. Athletes keep being a final team athlete or
training partner, as they were last season. If the club has just switched squads off, the new
season starts with the teams that were named from last season's squads.

<img src="user-guide/seasons.png" width="210" alt="Seasons: Changing over to 2027–28 with 1 of 3 done and 10 not placed yet, above the new season's squads">
<img src="user-guide/season-start.png" width="210" alt="Starting a new season: the change-over steps with 0 of 3 done, and the question before it starts">
<img src="user-guide/place-members.png" width="210" alt="Placing returning members">
<img src="user-guide/season-archive.png" width="210" alt="Archiving last season">

### Setting up a tour

When the club turns on **Tours** in [Club features](#club-features), the **Club** tab has a
**Tours** card with the season's other cards. Tap **Set up a tour**, give it a name, such as Nationals,
choose the first and last day (up to 31 days) and tick the touring teams, or a whole squad under
**Touring squads**, from this season's.
Each team's managers then add its tasks and give them out (see [Running a tour
roster](#running-a-tour-roster)); admins read every tour's roster but don't change it.

**Bring in athletes** lets a touring team's head coach add athletes from its squad for the tour
(see [Bringing athletes in for a tour](#bringing-athletes-in-for-a-tour)). Set **Days before**
and **Days after** (2 and 1 to start) for how long either side of the tour they're in the team,
and turn on **Also from outside the squad** to let the head coach pick from any of this season's
squads and teams. Admins can bring athletes in too, from the team's roster. While anyone is
brought in, Bring in athletes stays on and their team stays on the tour.

The tour goes on the calendar by itself, one entry across all its days, for the touring teams,
their parents and admins; there's nothing to add. To change it, change the tour: **Edit** on the
calendar entry opens it. **Edit tour** changes the name, the days or the teams, and the calendar
follows. Moving the days adds or drops days of daily
tasks; a one-off task outside the new days, or a team with tasks, stops the change until the
team's manager moves or deletes them. **Delete tour** removes it with every team's tasks.

<img src="user-guide/tours-edit-admin.png" width="210" alt="Setting up a tour: its name, days, touring teams or squads, and Bring in athletes with its days before and after">

### Awards

**Awards** lists the club's awards by season. Tap **New award** to set one up in six short steps.
Each step says what it still needs before **Next** opens, **Back** keeps what you entered, and
nothing is saved until **Save award** on the last step.

1. **The award**: the **Name** and **Description** (what voters should think about), and the
   **Season** if the club has more than one. You can tap one of the club's past awards under
   **Start from a past award** to fill in its settings first.
2. **Who votes**: the voters, as under **Voters** below.
3. **Who can be voted for**: the nominees and any age limit, as under **Nominees** and **Age
   restricted** below, and whether there are **Nominations** first.
4. **How they vote**: the ballot, as under **Ballot** below.
5. **When voting happens**: when voting opens and closes, as under **Season and voting dates**
   below.
6. **Check and save**: everything you chose, read back, and when members can start voting. Tap
   **Save award**, or **Back** to change something.

To change an award later, open it and tap **Edit**. That is one form with the same settings in
sections. Each section shows a one-line summary of what it is set to; tap
it to open it and change the settings. A section opens by itself, with its summary in bold and a
**!** in a circle, when something in it needs a look. If **Save award** is greyed out, the line above it says what's
still needed.

- **Season and voting dates**: the season, when **Voting opens** and when **Voting closes**.
  Voting opens **When I save** unless you choose **On a day I choose** and pick the day under
  **Voting opens on**: voting then opens at the start of that day. Until it opens, members don't
  see the award or its to-do, and the app refuses any vote, whichever version of the app sends
  it. The opening day must be on or before the closing day (and, for a match award with a
  preseason vote, on or before the day the preseason vote closes). For a match award, only
  matches from the opening day on get a vote. Tap each day to pick it from a calendar, using the
  arrows to move to later months.
- **Voters**: **The whole club**, or **Chosen squads and teams**. For chosen groups, pick **One
  winner** or **A winner for each** squad or team. With a winner for each, members vote only in
  their own group, and **Any member** nominees mean the members of that squad or team. Then the **Roles that vote**. Athletes, coaches and managers vote in
  the squads and teams they're in. Committee and admins vote wherever they are. Parents and
  guardians, physios, statisticians, guests and temporary helpers don't vote, unless they also hold
  one of those roles. **Every member** opens it to every athlete, coach, manager, committee member
  and admin (for a winner-for-each award, to the members of that squad or team).
- **Nominees**: **Athletes** or **Coaches** in the voting groups, **Any member**, or **Names I
  list**, one per line, for people who aren't in the app, such as umpires. **Nominations**: **No,
  straight to the vote**, or **Nominations first**. With nominations, the people who vote first
  nominate **One person**, **Up to 2** or **Up to 3** each, from those who could be voted for and
  never themselves. Adults can add a reason; members under 18 pick names only. Pick the day
  **Nominations close** on the dates step: voting then opens **When nominations close** (the
  next day), or **On a day I choose** after it. Only the people nominated go on the ballot.
- **Age restricted** (not for listed names): **Any age**, or **Set ages** to match the committee's
  definition of the award, such as Rising Star. Enter a **Minimum age**, a **Must be under** age,
  or both: minimum 16 and under 21 means nominees aged 16 to 20. Then choose when ages are
  measured: **The day voting closes**, or **A day I choose** such as 1 January. Only people with a
  date of birth can be voted for, so the award's page says in bold, with a **!** in a circle, how many possible nominees
  have none: add it on their page in **Members**. The ages can't change once anyone has voted.
- **Ballot**: **One vote**, **3-2-1 votes** or **5-4-3-2-1 votes**. For awards with a winner for
  each group, **When people vote**: **Once, before it closes**, or **After every match**, using
  the PlayHQ fixtures. Match votes stay open for a set time after each match starts (see **How
  match awards find their games** below). Match awards can also have a **Preseason share of the
  result**: voters get one preseason ballot, and with 25% the result is 25% each nominee's share
  of the preseason points and 75% their share of the match points. With a winner for each group
  the ballot can also be a **Score card**: voters score each person from **0 to 10** (or **0 to
  5**), skipping anyone who didn't play, and the highest total wins. Scores count like points, so
  match votes and a preseason share work the same way. A member on an older version of the app is
  asked to update before they can fill in a score card.

The awards list and each award's page say when voting opens, for an award that hasn't opened yet,
as well as when it closes.

Open an award to see its standings for each squad or team, and how many people have voted in each
match or ballot. A score card's standings show each person's total, how many scores they got and
their average.

An award with nominations has a **Nominations** section: how many on the shortlist, and when
nominations close. Each person nominated shows how many nominations they got and any reasons,
never who gave them. Tap **Take off** to keep someone off the ballot (such as a nomination that
isn't serious), and **Put back** to undo it. The shortlist is fixed once anyone votes, and
nominations can't be turned off once anyone has nominated. Once voting has closed, **Full results report** shows the full voting result as a
report you can save as a PDF (see [Reports](#reports)). Once anyone has voted, only the name, description, closing dates, match voting
window and listed names can change, the day voting opened stays as it is, and the award can't be removed.

**How match awards find their games.** When you import fixtures, each PlayHQ team is linked to
one squad or team in the app (step 3 under **Fixtures**). A match award only opens votes for the
games linked to the exact squads and teams it names. For example, if "Bayside Mixed" is
linked to **Mixed Open A**, an award for **Mixed Open Squad** gets no match votes for those games:
choose **Mixed Open A** in the award, or change the link under **Fixtures**. A team's games don't
count for its squad, or the other way round. The award form shows how many PlayHQ games each
chosen squad or team has, and warns in bold, with the same mark, when it has none. Each award's page shows the next
match for each squad or team, or says that none are linked.

**Duplicate** on an award opens a new award with the same settings, ready for this season, so
you can run it again. It goes through the same six steps with the settings already chosen. It
doesn't copy the voting dates: pick when voting opens and closes on step 5, check
the rest and tap **Save award**. It picks the
squads and teams with the same names in the chosen season. Teams are usually named after the
season starts, so it says when a team has no match yet: add it once the team is named.

<img src="user-guide/admin-awards.png" width="210" alt="Awards admin">
<img src="user-guide/new-award.png" width="210" alt="Step 1 of 6 of a new award: its name and description, with past awards to start from">
<img src="user-guide/award-voters.png" width="210" alt="Step 2 of 6: who votes, with chosen teams, a winner for each and coaches voting">
<img src="user-guide/award-close-date.png" width="210" alt="Step 5 of 6: choosing when voting opens and closes">
<img src="user-guide/award-nominations-step.png" width="210" alt="Step 3 of 6: nominations first, up to 2 each">
<img src="user-guide/award-score-card-step.png" width="210" alt="Step 4 of 6: a score card after every match">
<img src="user-guide/admin-award-nominations.png" width="210" alt="An award's nominations: counts and reasons, with Take off and Put back">
<img src="user-guide/award-check.png" width="210" alt="Step 6 of 6: the award read back before Save award">
<img src="user-guide/award-results.png" width="210" alt="Award standings and who has voted">
<img src="user-guide/award-duplicate.png" width="210" alt="A new award duplicated from a past one, on step 1 with its settings copied">
<img src="user-guide/award-age-limit.png" width="210" alt="Step 3 of 6: setting a nominee age limit">
<img src="user-guide/award-rising-star.png" width="210" alt="An award with an age limit and missing dates of birth">

### Milestones

When the club turns on **Milestones** in [Club features](#club-features), the **Milestones** card in
the **People** area of your Club tab shows how many wait for you, and so does your to-do list
(**Approve 3 milestones**). Milestones send no notifications to anyone. **Approve and add
milestones** has three tabs:

- **To approve**: what HQ suggests. **Games** come at 50 and every 50 after: the member's games
  for the club before HQ, plus the PlayHQ games of the squads and teams they've been placed in as
  an athlete since you placed them, less days they reported an absence or were marked absent at
  that squad's or team's session. Byes and games still to come don't count. HQ doesn't know who
  took the court in each game, so each suggestion says how it was counted: check it before you
  approve. **Years** come at 5 and every 5 after, from the year you enter for the member. HQ
  doesn't suggest debuts. If the club keeps club records, a **Club record** an adult set in the
  last 60 days is suggested too, and with tests on, an adult's coach-set **goal** first reached in
  the last 60 days; never a child's. Tap **Approve**, or
  **Edit** first to change the words. **Not now** means it isn't suggested again. A child's
  suggestion says whether a parent has said yes: approved without one, it waits and shows only
  once they do, by first name and last initial.
- **Add one**: for anything else to celebrate. Search for who it's for, say what the wall says
  (up to 120 characters) and when, then **Add to the wall**.
- **On the wall**: everything approved, with **Not showing** beside one whose parent hasn't said
  yes or whose member left the wall. **Take down** removes one for everyone after a warning, and it
  isn't suggested again.

HQ can't know a member's history before the club used it. On a member's page, the **Milestones**
card opens **With the club since** (a year, or blank for not known) and **Games for the club
before HQ**, from the club's own records. It also says if they left the wall. Nothing about
milestones is in the AI connector.

<img src="user-guide/milestones-approve.png" width="210" alt="Milestones to approve, each with how HQ counted it">
<img src="user-guide/milestones-add.png" width="210" alt="Adding a milestone by hand">
<img src="user-guide/milestones-on-wall.png" width="210" alt="What is on the wall, with Not showing and Take down">
<img src="user-guide/milestones-details.png" width="210" alt="With the club since and games before HQ for a member">

### The club's tests

When the club turns on **Tests and records** in [Club features](#club-features), the **Tests** card
in the **Club** tab (or the **Team** tab if you coach) opens **The club's tests**. The set list is
in use to start: Yo-yo IR1, Bronco, 1 km and 2 km time trials, back squat, bench press, trap bar
deadlift and chin-ups. Switch off any the club doesn't use; their results and goals are kept. **Add
the club's own test** adds a timed, distance or reps test. Athletes can add their own time only in
the 1 km and 2 km time trials.

Admins can record any squad's or team's tests and set any athlete's goals, the same way coaches do
(see [Recording tests and setting goals](#recording-tests-and-setting-goals)), but never their own.
You see athletes' results, including a lift's ratio for body weight; HQ keeps no body weight. Tests send no notifications.

<img src="user-guide/tests-setup.png" width="210" alt="The club's tests: the set list, switched on and off, and adding the club's own">

### Fixtures

**Fixtures** brings in match fixtures from PlayHQ:

1. On playhq.com, open the competition and copy its link, for example
   `https://www.playhq.com/netball-australia/org/…/australian-championships-summer-202526/ec69e46d`.
2. Paste it under **Add a PlayHQ competition** and tap **Look up**. A **PlayHQ check** shows how
   quickly PlayHQ answered, how many teams it found, and how many games the competition has in the
   last 12 months and scheduled in the next 12 months. Once you link teams it adds the same counts
   for our teams. A red note means PlayHQ has no games within 12 months of today, so check the link
   is for the right season.
3. Teams with your club's short name in theirs (such as "Bayside") are listed. To find another, type part of its name under
   **Find a team**. Tap each of our teams and choose the squad or team it is. Choose the same
   squad or team your match awards name: match votes only open for games linked to exactly that
   squad or team (see **How match awards find their games** under **Awards**).
4. Tap **Import games**.

The games then show in each team's calendar, open match award votes and let athletes set game
goals. PlayHQ changes times and
courts as a competition goes on, so tap **Refresh from PlayHQ** to pick up changes, or
**Change teams** to link more teams. A refresh shows the PlayHQ check on that competition again, so
it is also the way to confirm PlayHQ is still working. **Coming up** lists the next matches.

If a look-up or refresh fails, the message says which part failed: PlayHQ itself, your connection,
an expired sign-in, or the club's PlayHQ service not being set up on the server. The details also
go to the app's log on your phone.

#### What each competition is for

Each saved competition shows what it's for. Tap **What it's for** (or **Competition and playing
up** when the club uses [Playing up](#playing-up)) to choose **Main** (the season's league, one a
season), **Preseason**, **Tour** (pick the tour, and its games show on the tour's roster) or
**Other**, which is where a competition starts.

With Playing up on, the competition has two more tabs:

- **Moves** lists the moves this competition allows, such as **20 & Under → Open, 4 games, then
  they must move up**. Add one with **From**, **Up to** and the number of games (empty for no
  limit), or copy another competition's moves, such as the main competition's into a preseason.
  A move that isn't listed can't happen in this competition's games.
- **Games** lists each athlete's games played up, with a warning at a move's limit, and the games
  still **To confirm**. HQ never guesses: tap **Check PlayHQ's lineup** to mark everyone brought in
  from the lineup the association's scorer entered (matched by name), or mark **Played** or
  **Didn't play** yourself. Only confirmed games count.

**Ask before bringing in**, on the **About** tab, applies to every competition: a head coach's
bring-in becomes an ask that the athlete's own head coach answers, and an unanswered ask comes to
the admins' Today after 24 hours, or by 7 am on game day.

<img src="user-guide/playing-up-moves.png" width="210" alt="A competition's moves: 20 & Under to Open and Open A to Open, four games each, and Add a move">
<img src="user-guide/playing-up-games.png" width="210" alt="A competition's games played up: a game to confirm from PlayHQ's lineup or by hand, and each athlete's count">

<img src="user-guide/fixtures.png" width="210" alt="Fixtures from PlayHQ">
<img src="user-guide/playhq-lookup.png" width="210" alt="Linking a PlayHQ team to a club team">
<img src="user-guide/playhq-check.png" width="210" alt="The PlayHQ check after a refresh">

### Games

**Games** lists the games your statisticians have recorded in FirstPass Vantage, newest first, 50
at a time, with **Show earlier games** for older ones. Each game shows the two teams, the round,
the squad or team it was recorded for, when it was started, whether it is **Finished**, **Being
recorded** or **Set up, not started**, who recorded it and how many events it holds. A game
started without a PlayHQ fixture says **Not from the fixture list**; coaches see an athlete's stats
beside their game goals only for games started from a fixture and finished. Use the list to check that each game was
recorded and finished. It shows no stats and no athletes: a team's stats stay with its coaches in
FirstPass Vision, and each athlete's own figures show to their coaches on their game goals.

<img src="user-guide/admin-games.png" width="210" alt="Games recorded in Vantage, with who recorded each and whether it was finished">

### Calendars

**Calendars** holds the club's calendars. Each calendar is kept in one place, which you choose
under **Where it's kept** when you add it:

- **An Outlook link**: you keep changing it in Outlook, and the app shows what Outlook has. In
  Outlook, publish the calendar and copy its ICS link, then paste it in.
- **In the app**: you add its events here, from **Add an event** in the **Calendar** tab, with
  nothing to set up in Outlook.

Give it a name and choose **Who sees it**. With calendars already listed, the screen is the list:
tap **Add another calendar** to open the form. Calendars are need to know: a new calendar is shown to nobody but admins until you choose, and the
app won't save one shown to nobody. Choose either:

- **Everyone in the club**: every approved member, guests included, but not temporary helpers.
  The other choices are hidden while it's ticked.
- Or any mix of **Roles** (Committee, Coaches, Managers, Physios, Statisticians, Athletes, Parents
  and guardians, Guests), **Safeguarding posts** (Child Safety Officers, Complaints Managers, WWC
  Registration Officers) and **Squads and teams**. A member sees the calendar if they match any one
  choice, while that role or post is usable: a coach whose check lapsed, or a Child Safety Officer
  who can't act, doesn't see it.

When different people need different events, split them into separate calendars, such as
a physio calendar for physios and statisticians, and a safeguarding calendar for the safeguarding
posts, and add each one here. Admins always see every calendar. Each card says who it's shown to,
such as "Shown to Physios, Statisticians and Open Squad". Each calendar has a colour, used for its
events in the app. There are 12 to choose from, and the one you pick is kept for that calendar:
no squad or team is given it. Until you pick one, a calendar for everyone is yellow and one for
the committee alone is pink (both kept the same way), and one shown only to squads or teams takes
its squad's or team's colour. **Holiday calendar**, on each calendar's card, marks it as the
club's holidays, such as school holidays or a summer break: its events stay on the Calendar, but
Today shows them in a small card above Next up instead of in Next up (see [Today](#today)). It
saves as you switch it, and starts off. **Change name, link or who sees it** and **Delete** change
or remove one. Calendars added before this choice existed keep who they were shown to: everyone,
the committee, or their squad or team. A calendar shown to a squad or team is also shown to the
squad or team of the same name when you start the next season.

#### Calendars kept in the app

A calendar kept in the app says so on its card, with how many events it holds. As an admin you
add its events from **Add an event** in the **Calendar** tab: choose the calendar under **For**,
then fill it in as for any event (see
[Adding events for your squad or team](#adding-events-for-your-squad-or-team)). Everyone the
calendar is shown to sees the event at once. On an event's page, **Change**, **Cancel event**
(it stays, crossed out, and **Put it back on** undoes it) and **Added by mistake? Remove it** work
as they do for a squad's or team's event, and a weekly event asks **This event**, **This and
following events** or **All events** in the same way. Only admins do any of this. **Copy or move**
puts an event, or its weeks, on another club calendar, squad or team (see
[Copying or moving an event to another calendar](#copying-or-moving-an-event-to-another-calendar)).

**Moving a linked calendar into the app.** On a linked calendar's card, **Move into the app**
reads the link one last time and tells you how many events it found, and between which dates:
everything in the two years the calendar shows, a year back and a year ahead. **Move N events
into the app** copies them in. From then on you change the calendar in the app and the app stops
reading Outlook, so anything changed in Outlook afterwards won't show. The same people see it, in
the same colour. This can't be undone, though the old link is kept on record, and the card says
when it was moved in and by whom. **Keep it in Outlook** changes nothing. Until you tap it,
nothing has moved. After moving, stop changing the Outlook calendar, or tell whoever keeps it.
An event that repeats every week in Outlook stays together as a weekly event in the app, so **This
and following events** and **All events** reach it. Other repeats, such as every second week or
every month, come in as separate events. Calendars moved in before December 2026 came in as
separate events.

**Suggested events.** Each calendar kept in the app has a switch, **Coaches, managers and
committee can suggest events**, on to start with. While it's on, those members who see the
calendar can suggest an event for it; switch it off and only admins add to it. A suggestion is
seen only by admins and the person who made it until you answer.

- **Today** shows **Answer N suggested events**, and the **Calendar** tab shows the same count
  above your calendar. Either opens **Suggested events**: each one waiting, soonest first, with
  who suggested it and for which calendar. A weekly suggestion is listed once, with how many weeks.
- Open one to see it in full. **Add to the calendar** puts it on in one tap (for a weekly one,
  **Add every week to the calendar**). **Change it first** opens the form; saving adds it as you
  changed it. For a weekly one that adds this week only, and the other weeks keep waiting.
- **Decline** asks **Why**, and won't decline without a reason. The person who suggested it sees
  your reason; nobody else sees the suggestion or the reason. They can't reply.
- In your own calendar, suggestions show greyed and marked **Suggested**, so you can see what
  else is on that day before answering.

Deleting a calendar kept in the app deletes its events too; the card says how many before you
confirm. An app that hasn't been updated can't show a calendar kept in the app (it says "Couldn't
load" with the calendar's name), so ask members to update.

**A phone link.** A calendar kept in the app and shown to **Everyone in the club** can have one
phone link, so members see its events in their own phone's calendar beside everything else. It's
off until you turn it on, and only admins see it.

- **Turn on** (beside **Phone link off** on the calendar's card) explains what the link gives
  before you confirm with **Turn on the phone link**.
- **Copy the phone link**, then paste it into a message to members. They add it to their phone's
  calendar as a subscribed calendar. Phones only read it; nothing a member does on their phone
  changes the club's calendar.
- **What the link gives**: each event's name, time, place and whether it's cancelled, from 3
  months back to 12 months ahead. Never an event's note, who added it, a suggested event or a
  declined one. Anyone who has the link sees those without signing in, so send it only to members
  and keep anything private out of event names and places.
- **Reset link** makes a new link and the old one stops working, for when it has reached someone
  it shouldn't. Members need the new one. **Turn off** stops it for every phone; members still see
  the calendar in the app.
- The link also stops by itself if the calendar stops being shown to everyone, is deleted, or the
  club switches **Calendar** off or keeps it to pilot teams. Calendars shown to only some roles,
  squads or teams, and calendars linked from Outlook, have no phone link.

Phones check the link on their own timetable, so a change can take a few hours to show there (up
to a day in Google Calendar). The app shows it at once.

<img src="user-guide/hq-admin-phone-link-confirm.png" width="210" alt="Turn on a phone link? What the link gives, Turn on the phone link or Not now">
<img src="user-guide/hq-admin-phone-link-on.png" width="210" alt="Phone link on: Copy the phone link, Reset link and Turn off">

<img src="user-guide/hq-admin-calendars.png" width="210" alt="Calendars: one kept in the app with its number of events and Phone link off, one still an Outlook link with Move into the app, and Add another calendar">
<img src="user-guide/hq-admin-move-in.png" width="210" alt="Moving a linked calendar in: how many events come across, what changes, Move 8 events into the app or Keep it in Outlook">
<img src="user-guide/hq-suggestions.png" width="210" alt="Suggested events: each one waiting, who suggested it and for which calendar">
<img src="user-guide/hq-suggestion-admin.png" width="210" alt="A suggestion as an admin answers it: Add to the calendar, Change it first or Decline">
<img src="user-guide/hq-suggestion-decline.png" width="210" alt="Declining a suggestion: the reason is required and only the person who suggested it sees it">

**Squad and team events** (in **Club features**, off to start with) lets coaches and managers add
their own squads' and teams' events in the app, so you don't keep an Outlook calendar for every
team. You can add, change and cancel events for any squad or team, from **Add an event** in the
**Calendar** tab, and you see every event, including those kept to coaches and managers (see
[Adding events for your squad or team](#adding-events-for-your-squad-or-team)). The app gives each
squad and team a colour from the ones your calendars don't use; with more squads and teams than
spare colours some share one, which only admins, who see them all, are likely to notice.

Outlook gives two links for a published calendar: an HTML link, for viewing it in a browser, and an
ICS link, ending in **.ics**, for apps. Use the ICS link. The app downloads a new or changed link
before saving it and refuses one that isn't a calendar it can read, saying why: Outlook's HTML link,
a web page, a link that answers with an error, or one it can't reach. Spaces or line breaks a paste
slips into the link are taken out. If members' **Calendar** shows "Couldn't load" with a calendar's
name, copy that calendar's ICS link from Outlook again and save it here.

<img src="user-guide/admin-calendar-audience.png" width="210" alt="Adding a calendar for physios, statisticians, Child Safety Officers and a squad">
<img src="user-guide/admin-calendar-edit.png" width="210" alt="Changing who sees a calendar">

### Absence reasons

**Absence reasons** (when Attendance is on) is the list athletes and parents choose from when they
report an absence. It starts with **Planned holidays**, **Personal illness**, **Caring duties**,
**Planned event**, **National team**, **Volunteering**, **West Coast Fever** (Western Australia's
Super Netball team; switch it off if it isn't yours), **Representative or elite program**, **School or uni exam**,
**Work commitment** and **Other**. Switch off any your club doesn't use, and add your own under **Add
a reason**. Reasons can't be deleted, so an absence reported with a reason you later switch off keeps
it. If every reason is off, members report absences without one. The **Attendance** report counts
absences by these reasons (see [Reports](#reports)). Injuries aren't an absence reason: injured
athletes are still expected at training, and their injury is recorded under **Injuries**.

<img src="user-guide/admin-absence-reasons.png" width="210" alt="Absence reasons, from Club setup">

### Club captains

**Club > People > Club captains** (when Messages is on) lists the athletes in the current season's squads and teams.
Tap the athletes who are club captains (yellow means chosen) and tap **Save club captains**. Club
captains can message everyone in the club until that season is archived; choose new ones each
season. If last season is still running alongside the new one, pick the season first. Athletes
under 18 are marked, and their parents or guardians get a copy of everything they send. An admin
who plays isn't on the list to tap: a line says whether you're a club captain, and another admin
chooses.

Admins can also choose any team's captains and vice captains, the same way coaches do (see
[Choosing captains](#choosing-captains)).

<img src="user-guide/club-captains.png" width="210" alt="Choosing the club captains">

### Chat groups for admins

Chat groups are turned on and set up in **Club › Club setup › Chat groups**, which shows while
**Messages** is on. Switch on **Chat groups** at the top (it starts off). The switch saves as soon
as you change it, like the rest of this page; the line at the top says **Saved**, or why a change
didn't save. Every squad and team then gets its automatic groups (see [Chat groups](#chat-groups)),
and the page lists the groups admins set up under **Groups**. Under the switch, choose who sees
chat groups: **Everyone**, or **Pilot teams only** (the pilot squads and teams are chosen in [Club
features](#club-features)). Switching chat groups off hides Groups and stops new posts, and keeps
every post (parents' copies stay in their inbox).

**Squad and team groups.** With Chat groups on, tap **Squad and team groups** to turn on a group
for everyone in a squad or team, its athletes included. The page lists every current squad, then
every team, each with a switch and who would be in it (people, under 18s and parents). Each switch
saves as you change it, with two warnings first:

- **Turning on a group with members under 18 in it** says how many, that athletes will talk to each
  other there, that under 18s post only while a coach is in it (or that no coach is in it yet, so
  they'll only read until one is), and whether their parents are in it. Tap **Turn on with under
  18s in it**, or **Cancel**.
- **Turning off a group whose members have unread posts** says how many unread posts for how many
  people, and that they won't be able to read them once it's off. Tap **Turn off**, or **Cancel**.
  Turning a group off keeps every post, and turning it on again brings them back.

On a group that's on with under 18s in it, **Parents and guardians in the group** (on to start
with) puts the verified parents and guardians of its under 18s in it, reading every post. Switch it
off and they get a copy of every post in their inbox instead. Either way, a parent of a child with
no account of their own stays in the group and posts for their child. You don't read a whole group
unless you're in it.

<img src="user-guide/admin-team-chat-groups.png" width="210" alt="Squad and team groups: squads and teams each with a switch, and the warning before turning on a group with members under 18">

Tap **New group** (it's also under **New** in Messages for admins), give it a name, and
choose who is in it:

- **Club roles** (optional): roles held across the club, outside squads and teams: **Admins**,
  **Committee** and **Statisticians**. These always mean everyone in the club with the role.
- **Club posts** (optional): the **Child Safety Officer**, **Complaints Manager**, **WWC
  Registration Officer** or **Head Physio**. A post brings in whoever holds it now, or the admins
  acting in it while nobody named can act, and follows changes to who holds it.
- **Squads and teams** (optional): the squads and teams the group is for.
- **Squad and team roles** (optional): **Coaches**, **Managers**, **Physios**, **Athletes** and
  **Guardians**. With squads or teams chosen, these mean only those in them; guardians are the
  verified parents and guardians of their athletes, and physios are the physios placed there (add
  the Head Physio as a club post). Choose none of them and the group takes in everyone in the
  squads and teams (their athletes, coaches, managers and physios). With no squad or team chosen,
  they mean everyone in the club with the role.
- **Which coaches** (optional, once **Coaches** is ticked): **Head coaches** or **Assistant
  coaches** only, such as a group of the head coaches with the admins. With no squad or team
  chosen, that's everyone who is head (or assistant) coach of a current squad or team. Choose
  neither for every coach.
- **People** by name, on top of the rest. You're added to start with, so you can post; take
  yourself off if you're only setting it up for others. Someone you name is out of the group while
  they're stood down, and a coach or manager you name only while their check is cleared, as for
  everyone else.

For example, **Admins** with **Coaches** and **Managers** and the squad **Open A** is "Coaches and
managers in Open A and all admins": Open A's coaches and managers and every admin, and none of its
athletes. Add the **Child Safety Officer** and they're in it too. Coaches and managers count while
their Working with Children Check is cleared. The line under the choices says in words who the
group takes in.

The screen says how many people that is now. If any of them are under 18, a warning says how
many, and **Save** asks once more (**Save with under 18s in it**) before setting it up. Who is in it is worked out
each time someone posts, so it follows squad, team and post changes. The group shows in its members'
Messages inbox straight away; posting starts once someone besides you is in it. Guests and temporary helpers are
never in a group, and nor is anyone stood down. Members under 18 read an admin's group but can't post
in it, and their parents or guardians get a copy of every post. While a member under 18 is in it,
nobody can post until a coach (with a current check) or an admin is in the group too; until then
everyone reads only, and the group says why.

You see each group's members and how many posts it has, never the posts, unless you're in it.
**Close the group** keeps every post but stops new ones; **Open the group again** undoes it.
**Delete the group** removes it for good, and there's no undo: tap it, read the warning, then
**Delete for good** (or **Keep the group**). The group disappears for everyone, from your list too,
and can't be opened, changed or brought back; its name is free to use again. Its posts are kept
in the club's records like every message, for the Child Safety Officer and Complaints Manager if a
concern needs them, and parents keep their copies of their child's posts. Only groups admins set
up can be deleted.

**Icon and colour.** Every chat group shows the same group icon in a circle until you give it its
own look. Open a group you're in, tap the pill at the top, then **Icon and colour**; for a group
admins set up, the same choices are on its page in **Chat groups**. Under **Icon** choose
**Group** (the usual one) or one of 23 icons, such as a star, a flag or a clipboard. Under
**Colour** choose **None** or one of the twelve calendar colours: the icon is drawn in it. Switch
on **Invert colours** to fill the circle with the colour instead, with the icon cut out of it; the
icons show as they will look while you choose. A group that had the old solid circle now shows
the group icon this way. Each tap saves, and everyone in the group sees it in their Inbox and at the top of the group. Only admins
can change it, on automatic groups too. The choices are a set list: there are no photos, uploads
or emoji, and it's the group's circle, not anyone's picture.

<img src="user-guide/chat-group-icon.png" width="210" alt="A chat group’s details open on Icon and colour: Invert colours on, the icons cut out of yellow circles with a star chosen, and the colours, with yellow chosen">

**Reactions.** On the same page, with Chat groups on, switch on **Reactions** to
let members react to posts with one of seven emoji (it starts off). The heart is the built-in
coloured heart emoji nearest the club's **Hero colour** in [Club brand](#club-brand), such as 💛 for
a yellow club or 💙 for a navy one, or ❤️ when none is close (grey, black) or no colour is set. Under
**Club reaction**, pick one more emoji of the club's own from a set list, such as ⚡,
or **None**; it shows first on the reaction bar, and saves as soon as you tap it. Changing it changes every reaction already given
with it, and **None** hides them (nothing is deleted). It also brings a second switch,
**Leave out groups with under 18s**, which starts on: then no group with a member under 18 in it
has reactions at all, from anyone. Parents and guardians don't count as under 18, so a group of
coaches and parents still has them. Switch it off and members under 18 can react in their own
squad's or team's groups while a coach is in them (never in your groups), see counts but not who
reacted, and their parents see their reactions. Switching either off hides reactions already made,
and switching back on brings them back; nothing is deleted. Neither switch can be set for pilot
teams only; they follow Chat groups.

**Files and photos.** On the same page, with Chat groups on, switch on **Files and photos** to let
members add up to four photos or files to a post (it starts off): photos, PDF, Word, Excel,
PowerPoint or text files, up to 10 MB each, never video. Photos are made smaller on the phone
before they're sent (about 300 KB for a typical phone photo), and redrawn so a photo's location
never leaves the phone. To keep files safe, Office files must be the current formats (which can't
hold macros), and web pages, SVG pictures, programs and archives are refused; each file is checked
to be what its name says. Members tap a photo to see it full
screen and save it, and tap a file to save it. **Groups with under 18s** says what happens in a
group with a member under 18 in it (parents and guardians don't count):

- **Leave out** (the starting choice): no photos or files there at all, from anyone.
- **Adults send**: adults send them; members under 18 see them but can't send any (nor can a parent
  posting for a child with no account).
- **Under 18s send too**: members under 18 send them as well, only where they can post. Their
  parents see every one, and the group's coaches can hide any post.

Both save as soon as you change them. Switching files off, or back to **Leave out**, hides photos
and files already sent; nothing is deleted, and they come back if you switch back. They're kept
with their post and go with its text at the end of its keep period ([Record keeping](#record-keeping)).
Each photo and file uses the club's storage, so keep an eye on it in Supabase; a club on the free
plan has 1 GB.

<img src="user-guide/admin-chat-groups-settings.png" width="210" alt="Club setup › Chat groups: the Chat groups switch, who sees it, and Reactions">
<img src="user-guide/admin-chat-reactions.png" width="210" alt="Reactions, Club reaction and Leave out groups with under 18s on the Chat groups page">
<img src="user-guide/admin-chat-files.png" width="210" alt="Files and photos switch and Groups with under 18s on the Chat groups page">

<img src="user-guide/admin-groups-tab.png" width="210" alt="New in Messages for admins, offering New message and New group">
<img src="user-guide/admin-chat-group.png" width="210" alt="Setting up a chat group: club roles, club posts, a squad and the squad and team roles in it">
<img src="user-guide/admin-chat-group-warning.png" width="210" alt="Who the group takes in, with the warning that it includes members under 18">

### Messages to the club or a role

Admins can send a message to **Everyone**, to **A role** (such as all guardians or all coaches), or
to **A squad or team**. Admins see read receipts and answers for the messages they send. They
don't read other people's messages: when a concern needs it, they answer the Child Safety
Officer's or Complaints Manager's request instead (see [Reading a member's messages for a
concern](#reading-a-members-messages-for-a-concern)).

<img src="user-guide/message-to-role.png" width="210" alt="Sending a message to a role">

### Integrity training

**Club > Safety and conduct > Integrity training courses** lists the courses members must complete each season, with
how many are approved. Tap **Add training** and fill in:

- **Course**, such as "Safeguarding in Sport", with optional **Details** and a **Course link**
  (for example Sports Integrity Australia's e-learning site).
- **Due by**: the day it must be done.
- **Who must complete it**: one or more of Athletes, Coaches, Managers, Physios, Committee, Admins
  and Guardians. Guests can't be asked.
- **All squads and teams**, or switch it off and choose squads and teams, such as the 17 & Under
  Squad and Lightning Academy for a junior course. A squad includes the teams named from it, and only the athletes, coaches, managers and physios
  placed in those groups with a chosen role must complete it. A course for guardians, the
  committee or admins needs **All squads and teams**: training for the whole club reaches everyone
  with a chosen role, including committee members and admins, who aren't in a squad or team.

Members see it in their to-do lists straight away. Open a course to see who has done it, and tap **Change** to edit it. On that screen, **Archive**
takes it off everyone's to-do list but keeps its certificates, and you can bring it back later;
**Remove** is only for training added by mistake, before anyone uploads a certificate.

**Add the safeguarding induction** adds Sport Integrity Australia's free **Child Safeguarding in
Sport Induction** to the season in one tap, for coaches, managers, physios and the committee across
the whole club, due in 3 months, with its course link. Open it afterwards to change who does it or
when. The button goes while the season has the course, and comes back if that course is archived.

Training is set per season because it must be done every year. When a new season starts, open it in Integrity training and tap **Copy 2026–27 training** (last
season's). The button shows while last season has a course this season doesn't have yet. Each
such course is copied with its due date a year on, and its squads and teams matched by name (a
squad to a squad, a team to a team) in the new season; archived courses aren't copied. Check each
copied course's squads and teams, then archive last season's courses once everyone is done.

<img src="user-guide/training-admin.png" width="210" alt="Integrity training courses for the season">
<img src="user-guide/training-edit.png" width="210" alt="Adding a course with its link and due date">
<img src="user-guide/training-edit-who.png" width="210" alt="Setting who must complete a course">

### Season KPI reviews

When Season KPIs are on, **Club > Season > Season KPI reviews** sets when each season's KPIs are
reviewed. Pick the season, tap **Add a review date**, name it (such as "Mid-season review") and
pick the date. Tap one to change it. A date can be removed only while nobody has written or confirmed a review for it. From a week before each date, whoever set a person's KPIs gets a to-do to write their
review, and the person then confirms it was done.

Admins set KPIs for coaches and managers the same way the committee does (see [Season KPIs for
coaches and managers](#season-kpis-for-coaches-and-managers)), and can read athletes' KPIs once their coaches have set some; only their coaches change
them. Opening an under 18's KPIs is recorded for their parents.

<img src="user-guide/admin-kpi-reviews.png" width="210" alt="Season KPI reviews: the season's review dates">

### Community hours target and extra hours

When [Community hours](#community-hours) are on, open **Community hours** in **Club > Season**.
Until a target is set the screen says **Set this season’s target**, with **Set the target** under
it; after that it's under **Target and extra hours**.

**Who community hours apply to.** At the top, tap **Athletes**, **Coaches** and **Managers** to
choose who has community hours. It starts on **Athletes** only, and at least one stays chosen. A
coach or manager you choose gets everything an athlete has: the target and any extra hours, logging
their own hours for the committee to approve, signing up to opportunities, your reminder and your
adjustments. **Athletes’ hours** and the **Season report** then say **Members’ hours** and list
them all, with each coach's and manager's squads and teams marked, such as "Open A (coach)".
Coaches and managers still see only their own athletes' totals, never each other's. Taking a role
off keeps all its hours and logs for when you choose it again. The choice is for the whole club and
carries on from season to season.

Type the hours every athlete (or member) is asked to do this season, in half hours, and what the club calls extra hours, such as "AUSTEAM", then save. The target belongs
to the season: a new season starts with the last target until you set its own, and earlier seasons
keep theirs.

To give one athlete extra hours, open **Athletes’ hours**, tap the athlete, then tap the button
named for the club's extra hours, such as **Change AUSTEAM hours**, type the hours and save. Leave the box empty to take them away. Their target
becomes the club's target plus their extra hours. Extra hours are for the members community hours
apply to, and you can't set your own: another admin does.

Admins approve hours the same way the committee does (see [Approving community
hours](#approving-community-hours)), and never their own or their own child's. They post
opportunities and confirm who came the same way too (see [Posting community
opportunities](#posting-community-opportunities)), and read the same **Season report**.

**Adjust an athlete's hours.** For hours done before the season started, or something found out
and agreed afterwards, open **Athletes’ hours**, tap the athlete, then **Adjust hours**. Choose
**Add hours** or **Take hours away**, type the hours in half hours and give a reason, then save.
The hours count towards this season straight away, with nothing to approve. The athlete, their
parents or guardians if they're under 18, the committee and admins see the hours, the reason and
your name on the athlete's page; coaches and managers see the new total only. You can't take away
more hours than the athlete has, and you can't adjust your own hours or your own child's: another
admin does. **Remove** on an adjustment takes it back; the app keeps a record of it. Only admins
adjust hours.

**Remind athletes with hours left.** The app never reminds anyone by itself: you decide if and
when. At the top of **Athletes’ hours**, a card says how many athletes have hours left to log. Tap
**Remind them**, choose how long the reminder shows (**1 week**, **2 weeks** or **4 weeks**) and tap
**Send the reminder**. Each of those athletes gets a to-do, **Log your community hours**, with the
hours they have left, and the verified parents of an under 18 get it named for their child. Hours
waiting for the committee count as logged, so an athlete who has logged enough isn't reminded. The
to-do goes when the athlete has logged enough, after the time you chose, or when you tap **Stop the
reminder**. **Send a new reminder** replaces the one showing. Only admins send or stop a reminder;
coaches, managers and the committee get no to-do, and nobody sees who else was reminded. The app
keeps who sent each reminder and when.

<img src="user-guide/community-hours-settings.png" width="210" alt="Target and extra hours: who community hours apply to (Athletes, Coaches, Managers), this season's target and the club's name for extra hours">
<img src="user-guide/community-hours-members.png" width="210" alt="Members’ hours for an admin once coaches have community hours: athletes and a coach marked 20 &amp; Under Squad (coach), each against their target">
<img src="user-guide/community-hours-adjust.png" width="210" alt="Adjust hours: Add hours or Take hours away, the hours, the reason and a line saying who will see it">
<img src="user-guide/community-hours-reminder.png" width="210" alt="Athletes' hours for an admin: a card saying a reminder is showing until a date, with Send a new reminder and Stop the reminder, above the athletes still to do">
<img src="user-guide/community-hours-report.png" width="210" alt="The community hours season report: totals for athletes, hours and opportunities, with Export PDF">

### Injury report

**Injuries** under [Reports](#reports) (when Injuries is on) opens the **Injury report**. It covers injuries reported or cleared in the last few months (3 by default), plus
every injury not yet cleared, and leads with the totals, what waits for the committee first: **Injuries**, **Not cleared**,
**Cleared**, **Suspected concussions**, **Under 18** and **Waiting for the committee** (a coach's
endorsement to clear, or a physio's clearance to accept for the record). Tap a total to list those injuries, and tap an injury to open it; **Back to the injury
report** returns to the totals. **Export PDF** saves it as a PDF, like the other
[Reports](#reports): injuries not yet cleared first, then those cleared, with each athlete's
squads and teams, whether they're under 18, whether it was a suspected concussion, the
restrictions, the expected return, who endorsed and cleared it, and whether a physio's clearance
was accepted by the committee, accepted automatically or is still waiting. Medical documents aren't included.
**Export CSV** saves the same list for a spreadsheet, with each athlete's email address, when they
left, when the injury was cleared and how many updates and documents it has. Both open the share sheet so you can save to
OneDrive or attach to an email.

The report shows the injuries you can open in the app. If your Working With Children Check has been
lapsed or missing for 30 days, injuries of members under 18 are left out, and the report says so.
Reading it is listed in **Who has viewed their records** for each under 18 in it, where their
parents can see it.

<img src="user-guide/injury-report.png" width="210" alt="Injury report">

### Session plans for admins

Admins can add a session plan for any squad or team, for example for a conditioning session the
club's strength and conditioning partner runs. It works like a coach's plan (see
[Session plans](#session-plans)), with a **Run by** field for whoever ran the session. The plan
shows that an admin added it. Admins can open every plan, from **Plans** in the
[Session plans report](#reports), and **Delete this plan** removes a plan and its photos and files
for everyone, for example one added by mistake. It can't be undone.

<img src="user-guide/session-plan-admin.png" width="210" alt="An admin adding a conditioning session plan with Run by">

### Reports

**Reports**, in the Club tab's **Reports and registers** area, has governance and compliance reports. Committee members with a
current check, a check application in force or a volunteer exemption read the Working With
Children Checks, Medical details checks, Integrity training, Attendance, Award results and Playing up reports
too, from **Reports** in their **Club** tab, read only (see [Reports for the
committee](#reports-for-the-committee)). Each one leads on screen with its totals as
tiles, the ones that need action first under **Needs action**, then the rest. When nothing needs
action it says so, such as **Every check is current**. **Export PDF** saves the whole report as a PDF through the share sheet (on a
computer it downloads), ready for the committee, an audit or OneDrive.

On screen, the lists don't run on below the totals. **Tap a total** to see the people or records
behind it: tap **Expired** on the Working With Children Checks report, for example, to see just
the people whose check has expired. **Back to** (the report) returns to the totals. Lists no total
covers, such as **Needs attention** or **Screening Unit notices**, are one line each under
**Lists**, below the totals, saying how many they hold and how many need a look; tap one to open it the same way.
Going back on the phone (the back arrow at the top, Android's back button or a swipe from the
edge) closes the list first, the same as **Back to**, and only then leaves the report.
**Tap a person** in a list to open their member page, with their details, checks and roles; an
injury opens the injury, an attendance session opens that session, a session plan opens the plan
and a coach's KPIs open their KPIs. A row that needs attention has a **!** in a circle beside its
name. The line at the top, with the filter mark, says what the report covers, such as **Last 3 months ·
All squads and teams**. Tap it to choose the period or season, and to choose squads and teams on the Working With
Children Checks, Under 18s, Integrity
training, Injuries, Attendance, Medical details checks, Session plans and Code of conduct reports to
see only those (a squad includes the teams named from it); the PDF says which you chose. Most of
them also have **By squad or team**, one line for each squad and team with its own totals, and a
last line for anyone in none. Only admins open member pages: committee members reading a report see the same lists, read
only. A WWC Registration Officer who isn't an admin reads the Working With Children Checks report
too, and tapping a person there opens their card steps instead (see
[Safeguarding contacts](#safeguarding-contacts)). The PDF still holds every table, in full. The PDF has the club's
name, the date it was made and page numbers, and anything that needs attention is in red.

- **Working With Children Checks**: printed across the page, with the WWC Registration Officer
  at the top. Every approved coach, manager, physio, statistician, temporary helper (while helping), committee member and admin, and
  everyone in a safeguarding post whatever their role (a parent who is Child Safety Officer, say, even
  if they were excused from a check before), with their name on the
  card, date of birth, roles, squads and teams, card number, expiry date, when and how the card was
  last validated and by whom, when they were registered with the Screening Unit, and status. Checks that
  are missing, have no expiry date, have expired, expire within 60 days, were never validated or
  were validated over a year ago, or whose holders aren't registered with the Screening Unit are listed first under
  **Needs attention**, then the rest under **Current**. Committee members, admins and statisticians exempted with a reason are listed next, under **Exempted with a reason**, with the reason, who
  exempted them and when. **Exempt from a check** lists every exemption of an approved member, and every ended one,
current ones first, with the child, or the event, organiser and dates, who recorded it, when the declaration was accepted and where
it's up to, then ended ones with who ended them. An exemption only counts in place of a check while it
applies: until the declaration is accepted, after the child turns 18 or is unlinked, or outside its dates, the
person is counted and listed as needing a check. **Checks applied for** lists every lodged
application, open ones first, then ones that ended in the last year, with the number, new or
renewal, the day it was lodged, who recorded it, when the declaration was accepted, who last
confirmed it's still being assessed, and where it's up to or how it ended. Like an exemption, an
application only counts in place of a check while it's in force; the totals count those as
**Check applied for**. **Temporary helpers** lists everyone approved
as one, newest first, with what they helped with, their dates, the card or exemption that covered
them, when they accepted the club's policies, and whether they're upcoming, helping now, finished
or stood down. **Screening Unit notices** lists every notice,
newest first, with what the club did and when the governing body was told. **Stand-downs** lists
everyone ever stood down, newest first, with the
  reason, who stood them down and lifted it, and when.
- **Under 18s and their guardians**: every approved athlete under 18 with their date of birth and
  age, squad or team, parents or guardians with their email addresses, the consent given
  (check-ins, injuries, both or none), when this season's code of conduct was accepted and by whom,
  and how many times other people viewed their records in the
  last 12 months, and by how many people. Athletes with no verified parent or guardian come first,
  in red: they can't use the app until one is approved and verified, so someone linked but not yet
  approved or verified doesn't count, and is marked. Check-in consent isn't counted as missing while
  Daily check-ins is off. **Under 18 in other roles** lists members under 18 who aren't athletes,
  such as a coach of 16. It prints across the page.
- **Integrity training** (when Integrity training is on): pick the season; archived courses aren't
  included. **Still to finish**
  lists everyone with a course not yet approved, in red if a due date has passed, then each course
  lists who must complete it, where they're up to, when they completed it and who checked it.
- **Code of conduct**: every member asked to accept the club's code of conduct this season, adults
  included, with their squads and teams, when they accepted, which version, and the parent who
  accepted for an under 18. Those **Still to accept** come first. Pick an earlier season to see who
  accepted it then; the app doesn't keep who hadn't, and the report says so. Only admins read it.
- **Medical details checks**: every approved athlete and where their yearly medical details
  check is up to, printed across the page. Pick **Squads and teams** to see only those athletes (a
  squad includes the teams named from it); the PDF says which you chose. Athletes 18 or over check their own, and a verified parent
  or guardian checks an under 18's. **Overdue** (more than a year since they were last saved or
  confirmed) and **Nothing saved** come first, in red, then **Due within 30 days** and **Up to
  date**, each with their squads and teams, who keeps the details, whether emergency contacts are
  saved, when they were last checked and by whom, and when the next check is due. The totals give
  the share checked in the last year. Under 18s with no verified parent or guardian are in red,
  because nobody can check theirs until one is verified, and so is anyone with no emergency contacts
  saved. It never shows the medical details
  themselves.
- **Injuries** (when Injuries is on): opens the [Injury report](#injury-report).
- **Attendance** (when Attendance is on): pick the **Period** (last 4 weeks, last 3 months, this
  season, or **Choose dates** for a from and to date) and the **Squads and teams**: **All**,
  **Whole club events**, or any squads and teams. A squad includes the teams named from it. The
  totals are **Sessions**, **Athletes**, **Attendance** (the share of marks that were present),
  **Present**, **Explained absences**, **Unexplained absences** and **Reported absences**, and
  **Squads and teams with none taken** when nobody took attendance for one in the period. **By squad
  or team** lists every squad and team, with those in red. **This season** starts in the month set in
  [Club options](#club-options). Every
  mark is present, an explained absence or an unexplained one. An absence is **explained** when the
  athlete or a parent or guardian reported it before the coach took the register. It's locked in
  when the coach marks the athlete absent: if the absence is reported later, the session stays
  unexplained and the late report shows beside it, and withdrawing an absence later doesn't change
  it either. Only the coach changing the mark works it out again. Tap **Explained absences** or
  **Unexplained absences** for each one, with the athlete, the session, the reason and who reported
  it and when. Tap **Reported absences** for each absence reported in the period, with its days,
  reason, who reported it and the sessions it covered. Each squad or team lists its athletes with
  their totals and the sessions they missed, and **Absences by reason** names the athletes for each
  reason. Athletes with an unexplained absence are in red. The PDF prints across the page: for each
  squad or team, a row for each athlete with a column for each session (**P** present, **E**
  explained, **U** unexplained, a dash where they weren't on that register), then their totals.
  When there are more sessions than fit, they run on over the next page and the totals come after
  the last. Then come every session with who took it, every absence at a session, every reported
  absence and the totals by reason. For chosen squads and teams it shows the absences of the
  athletes marked on their registers in the period. Absences from before an athlete was added to
  a squad or team don't count: an absent mark at that squad's or team's session from before they
  joined is left out, and so are the days of a reported absence before they joined (present marks
  always count). Any details typed with an absence show in quote marks with its
  reason, on screen and in the PDF, so take care who you send the PDF to.
- **Session plans** (when Session plans are on): pick the **Period** (last 3 months to start, last
  4 weeks, this season or **Choose dates**) and the **Squads and teams**. **By squad or team** shows
  how many plans each has, on how many days, and its latest session, with groups that have none in
  red. **Every plan** lists each plan by day with its squad or team, session, who added it and
  their position (head coach, assistant coach, coach or admin), who ran it, whether it holds writing or
  files (empty plans in red), and when it was added and last changed. The plans themselves aren't
  in the report: tap **Plans**, then a plan, to read it. Plans aren't matched against the calendar.
- **Season KPIs** (when Season KPIs are on): pick the season. Each squad and team lists its coaches
  and managers with each KPI or OKR, who set it, where each measure is up to against its target, the
  result and each review (written, confirmed or overdue). Anyone with no KPIs, or a review overdue,
  is in red. Coaches and managers who had KPIs and have since deleted their account stay on it, with the day
  they left. It prints across the page. Athletes' KPIs aren't in it.
- **Award results** (when Awards are on): awards whose voting has closed. Open one for its full
  result: each squad or team's standings with points and how many 1st, 2nd and 3rd place votes
  (and so on) each nominee got, how many ballots were cast, and for match awards the points from
  each match and how many people voted in it. Ballots stay secret: it never shows who voted for whom.
- **Playing up** (when Playing up is on): pick the season. Every ask to bring an athlete in for a
  game (see [Playing up](#playing-up)), with the game and competition, the athlete and the teams
  they moved between, who asked and when, the answer (**Released**, **Kept**, **Not answered** or
  **Taken back**), who gave it and when, how long it took, whether it went to the admins and
  whether the athlete played. The totals count the asks, each answer, those that **Went to the
  admins** (nobody answered in time, or an admin answered instead of the athlete's own head coach)
  and the **Typical time to answer**. **Brought in without an ask** lists athletes an admin, or a
  head coach while the club doesn't ask first, brought straight in, and who took any off the
  game. Asks that went to the admins or are still unanswered are in red. It prints across the page.

The PDFs hold members' personal details, such as dates of birth, check numbers and email
addresses, so keep them somewhere only the committee can reach.

<img src="user-guide/reports.png" width="210" alt="Reports">
<img src="user-guide/playing-up-report.png" width="210" alt="The Playing up report: asks, released, kept, not answered, went to the admins, taken back, typical time to answer and brought in without an ask">
<img src="user-guide/report-wwcc.png" width="210" alt="Working With Children Checks report: the totals as tiles, what needs action first, each one opening its people">
<img src="user-guide/report-wwcc-expired.png" width="210" alt="The people behind the Expired total, each opening their member page">
<img src="user-guide/report-pdf.png" width="420" alt="The Working With Children Checks report saved as a PDF">
<img src="user-guide/report-under-18s.png" width="210" alt="Under 18s and their guardians report">
<img src="user-guide/report-by-squad.png" width="210" alt="By squad or team in the Under 18s report: each squad's totals, with a mark on the one with a child who has no verified parent">
<img src="user-guide/report-conduct.png" width="210" alt="The Code of conduct report: how many members were asked, accepted and are still to accept this season">
<img src="user-guide/report-medical.png" width="210" alt="The Medical details checks report">
<img src="user-guide/report-medical-squad.png" width="210" alt="The Medical details checks report for the 17 &amp; Under Squad">
<img src="user-guide/report-attendance.png" width="210" alt="Attendance report over the last 4 weeks: the totals as tiles, the attendance rate among them">
<img src="user-guide/report-attendance-absences.png" width="210" alt="Unexplained absences in the Attendance report, each with its athlete and session">
<img src="user-guide/report-attendance-details.png" width="210" alt="Explained absences, each with its reason and, in quote marks, the details the family typed">
<img src="user-guide/report-attendance-pdf.png" width="420" alt="The Attendance report saved as a PDF across the page: a column for each session, then the totals">
<img src="user-guide/report-award-results.png" width="210" alt="Full results of a closed match award">
<img src="user-guide/report-session-plans.png" width="210" alt="The Session plans report">
<img src="user-guide/report-kpis.png" width="210" alt="The Season KPIs report">

### Club settings

The club's settings are on four pages in **Club > Club setup**. Club brand and Record keeping
each have their own **Save**; Club features and Club options save each change as soon as you make
it, and the line at the top of the page says **Saving…** and then **Saved**:

- [Club brand](#club-brand): the club's name, logo and colours.
- [Club features](#club-features): which features are on, who sees each one, and the training
  load flags.
- [Club options](#club-options): whether members join a squad first, whether physios get club
  messages, who gets wellbeing flags, and the club's time zone.
- [Record keeping](#record-keeping): how long the club keeps records, and removing old ones.

Saving one page leaves the others exactly as they were. Members see the changes the next time
they open the app. Club brand, Club features, Club options and Chat groups save only once the page has
read the club's latest settings (Club features' and Club options' switches can't be changed until
then). If they
can't be read (no signal, say), the page says so and won't save, so a save can never put the club's name, colours or logo back to the built-in look by
mistake: check your connection, go back and open the page again.

#### Club brand

**Club brand** sets how the app looks for the club. Anything left empty uses the app's built-in
FirstPass look: the name "FirstPass HQ", the FirstPass 1P mark as the logo, and blaze orange
(`#F75C03`) on deep navy (`#0F172A`). Once your club's name, logo and colours are saved here, leave them filled in.

- **Club name** is used in the app's wording and read out by screen readers for the logo. The **short name** (for example
  "Bayside") finds the club's teams when importing PlayHQ fixtures and names exported files.
- **Logo**: **Choose logo** to upload a square PNG or JPEG up to 2 MB. It shows at the top of Today
  and on the sign-in screen, and under the FirstPass 1P mark when the app opens. **Use the FirstPass
  mark** goes back to the built-in FirstPass 1P mark. The 1P mark always stays on the app's icon
  and the opening screen, whatever the club's look.
- **Colours**: type a colour code such as `#FFCD00` for the **background** and the **hero
  colour** (buttons, links and highlights), and choose **Light text** or **Dark text** to suit the
  background. Panels and the softer text for details are worked out from these (on the built-in deep navy
  they use the FirstPass brand guide's panel and text colours). The preview shows
  how they look together and warns when text or buttons would be hard to read. **Use the built-in
  colours** goes back to deep navy, white and blaze orange.

Tap **Save club brand**. Someone who has just installed the app sees the FirstPass look on the
sign-in screen until they sign in. The app's icon (the FirstPass 1P HQ mark), its name under the
icon (FirstPass HQ) and the splash screen are part of the app build and don't change here.

<img src="user-guide/club-settings.png" width="210" alt="Club brand: name, logo and colours">

#### Club features

**Club features** switches features on and off for the whole club, or for pilot teams only. There's
no Save button: each switch, **Who sees it** choice and pilot squad or team saves the moment you
change it, one after another, and the line at the top of the page says **Saving…**, then **Saved**. If
the club refuses a change, the line says why and the switch goes back to how it was saved.

Each feature is a row that says who sees it: **Everyone**, **Pilot teams** or **Off**. Tap a row to
read what the feature does, switch it and choose who sees it; tap it again to close it. The features
that are on come first, then the ones that are off, each A to Z. A feature you switch stays where it
is until you next open the page. **Find a feature** at the top finds one by its name or by what it
does, such as "goals".

- **Features**: switch off any of Attendance, Awards,
  Calendar, Captains' polls, Daily check-ins, Game goals, Injuries, Integrity training, Live streams,
  Messages, Session plans and Surveys, or switch on any of Celebration cards, Club records, Community hours, Daily streaks, Game day
  card, Milestones, Playing up, the policy and conflict registers, Rehab exercises, Season KPIs, Selections,
  Tests and records, Tours, Training load flags and Emoji pictures for under 18s, which start off (see below). Video tutorials have no switch:
  a video about a feature shows only while that feature is on (see [Video
  tutorials](#video-tutorials)). **Chat groups**, and their
  reactions, are switched in **Club setup › Chat groups** instead: their row here says
  whether they're on and opens that page, while Messages is on (see [Chat groups for admins](#chat-groups-for-admins)). **Squad and team events** start off too; switching them off hides the events
  coaches and managers added and the **Add an event** button, and keeps every event. They need
  **Calendar** on. Switching
  off **Captains' polls** stops captains sending new polls and leaves the rest of Surveys on; polls
  already sent stay readable. A switched-off feature disappears from every member's tabs, to-do list and menus,
  and its pages in the Club tab are hidden. Nothing is deleted, so switching it back on brings
  everything back.
- **Switching off pauses work under way.** Anything part-way through stays exactly where it was
  and carries on from there when the feature is switched back on. For **Injuries**, every injury,
  update, document and clearance is kept; while it's off nobody can see, report or sign off an
  injury, a clearance waiting for sign-off just waits, and nobody gets injury to-dos. Registers
  still show **Injured** and the expected return for athletes with an open injury, so whoever takes
  attendance knows. When you switch Injuries off, the screen says how many
  injuries are open and how many clearances are waiting. The club's **Record keeping** periods
  keep running while a feature is off.
- **Parents' consent follows the switches.** Parents of athletes under 18 are asked for check-in
  consent only while **Daily check-ins** is on for their child, and see the stream stats question
  only while **Live streams** is on, and the milestones question only while **Milestones** is on. Switching one off removes an unanswered question and its
  to-do straight away; switching it on asks straight away, but only parents who never gave that
  consent. Consents already given are kept and still count. Consent for injuries and health
  information is always asked, because it covers medical and emergency details too. The screen
  says this under Daily check-ins and Live streams when you switch them off. See [Giving
  consent](#giving-consent).
- **Live streams**: on unless you turn it off. It's for clubs that stream games with FirstPass
  Studio: while it's on, parents of athletes under 18 can choose whether streams name their child
  with their own stats. It never adds a to-do.
- **Who sees it**: in the row of each feature that's on, choose **Everyone** (the default) or **Pilot
  teams only**. A pilot-only feature shows just for the members of the squads and teams under
  **Pilot squads and teams**, whatever their role there (coaches, managers, physios, athletes), the
  parents and guardians of those athletes, and every admin and committee member, so they can help.
  For everyone else it's as if it were switched off: it isn't in their tabs, menus or to-do
  list, and the app refuses it for them. Use it to start small and turn features on one team at a
  time, then switch a feature to **Everyone** when the club is ready. A feature that's switched off
  is off for everyone, pilot or not.
- **Pilot squads and teams**: under **Trying features out**, tap the squads and teams trying the pilot features. A squad brings
  its teams with it. Until you pick one, pilot-only features show only for admins and committee,
  and the screen says so. Ending the pilot (no squads or teams, every feature back to
  **Everyone**) changes nothing else: nobody is moved and no records are touched. Something sent
  to the whole club, such as a message or survey, still reaches people outside the pilot, but they
  can't open it while the feature is pilot-only, so keep pilot sends to the pilot teams.
- **Game day card**: off unless you turn it on. On the day of a PlayHQ game it puts the
  [game day card](#the-game-day-card) at the top of Today for the team's athletes, parents and
  guardians, coaches, managers and physios, with the coaches' line, what to wear and, after the
  game, the score. It needs **Calendar** on.
- **Celebration cards**: off unless you turn it on. It puts [celebration
  cards](#celebration-cards) at the top of everyone's Today on Christmas Day and New Year's Day, and on a
  member's own birthday (and their child's, for a verified parent or guardian), and sends the same people a
  happy birthday notification at 9 am. Nobody is told anyone else's birthday, admins included. A member with no date of birth in the app has no birthday card.
- **Daily streaks**: off unless you turn it on. Members can make one of their own tasks come back on
  the days they choose and see the streak they build (see [Daily streaks](#daily-streaks)). Nobody
  else sees it, admins included. Switching it off hides daily actions and deletes none; days while
  it's off count as missed.
- **Rehab exercises**: off unless you turn it on, and only while Injuries is on. Physios set exercises on an injury for
  the athlete to tick off, and families can add an outside physio's (see [Rehab
  exercises](#rehab-exercises)). You don't see the exercises or who did them, only that they're set.
  Turning it off hides them and deletes none.
- **Season KPIs**: off unless you turn it on. It adds **Season KPIs** to the Club, Team and Family tabs of the
  committee, coaches, managers, athletes and parents, **Season KPI reviews** to the admin's Season area and
  the **Season KPIs** report (see [Season KPIs](#season-kpis)).
- **Community hours**: off unless you turn it on. It adds **Community hours** to the Team tab of
  athletes, coaches and managers, the Family tab of parents and the Club tab of the committee and
  admins (see [Community hours](#community-hours)). Set the season's target once it's on (see [Community hours
  target and extra hours](#community-hours-target-and-extra-hours)). It also adds the **Opportunities** tab, where the committee and admins post things athletes sign up to (see [Community opportunities](#community-opportunities)). Turning it off hides it and keeps every log, target, extra hour, opportunity and sign-up.
- **Training load flags**: off unless you turn it on, and only while Daily check-ins is on. It
  gives coaches prompts to talk with an athlete from the sessions they log (see [Training
  load](#training-load)), parents a calm card once a coach has checked in, and the Child Safety
  Officer patterns for under 18s (see [Training load patterns](#training-load-patterns)). Once it's
  on, the same row lets you choose when a rise in load flags:
  **1.5 or more** (the default, Gabbett 2016's "danger zone"), **above 1.3** (above the 0.8 to 1.3
  "sweet spot") or **Off**, and whether to flag **Hours over age (under 18s)** (on to start,
  Jayanthi et al. 2015). Only values from published studies are offered, and **Sources** links
  them. Like the rest of the page, each choice saves as you make it, and **Training load flags
  saved.** shows under them.
- **Policy and conflict registers**: off unless you turn it on. It adds **Registers** to the **Club**
  tab for the committee and admins, policy review to-dos for policy owners, and a to-do each
  season for the committee and coaches to declare conflicts of interest (see [Policy and conflict
  registers](#policy-and-conflict-registers)).
- **Milestones**: off unless you turn it on. It adds the milestones wall to the Team, Family and
  Club tabs, **Milestones** on parents' consent screen, **On the milestones wall** on adults' own
  details, and suggestions for you to approve (see [Milestones](#milestones)). Switching it off
  hides the wall and keeps everything approved, every choice and every parent's answer.
- **Tests and records**: off unless you turn it on. It adds **Tests** to the Team, Family and Club
  tabs: athletes' and children's goals and personal bests, coaches recording tests and setting
  goals, and the club's test list for admins (see [The club's tests](#the-clubs-tests)). Switching
  it off hides them and keeps every result and goal.
- **Club records**: off unless you turn it on, and only works while **Tests and records** is on. It
  adds the club's open records for members 18 or over, from **Tests** and the milestones wall, and
  suggests adults' new records and goals reached as milestones (see [Club records](#club-records)).
  Switching it off hides them; records keep being worked out, so they're up to date when it's back.
- **Emoji pictures for under 18s**: off unless you turn it on. Members 18 and over can always pick
  an emoji from a set list as their picture (see [Your picture](#your-picture)); this lets members
  under 18 pick one too. Parents and guardians count as adults. Switching it off hides every
  child's picture at once and deletes none.
- **Selections**: off unless you turn it on. It adds **Selection rounds and criteria** to
  the admin's Season area, and **Selections** to **Today** for anyone you make a selector for a selection round (see
  [Selections](#selections-for-admins)). Like other features it can be on
  for pilot squads and teams only.

<img src="user-guide/club-settings-features.png" width="210" alt="Club features: a row for each feature that is on, with who sees it">
<img src="user-guide/club-settings-pilot.png" width="210" alt="Club features: pilot squads and teams">
<img src="user-guide/club-settings-feature-off.png" width="210" alt="Club features: switching Injuries off, with the open injuries and clearances it will pause">
<img src="user-guide/club-settings-registers.png" width="210" alt="Club features: finding the policy and conflict registers, with their row opened">
<img src="user-guide/club-settings-assessments.png" width="210" alt="Club features: finding Selections, with its row opened">
<img src="user-guide/club-settings-milestones.png" width="210" alt="Club features: finding Milestones, with its row opened">
<img src="user-guide/club-settings-training-load.png" width="210" alt="Club features: training load flag choices">

#### Club options

**Club options** holds the settings that shape how the club runs.

- **Squads**: **Members join a squad first** is on unless the club switches it off. Switched off,
  members join a team straight away, admins add teams without squads and choose their athletes from
  the whole club, attendance takers can take attendance for any team, and each new season copies
  the teams. Squads the club already has stay until that season ends, and nobody is moved.
- **Physios get club messages**: when on, messages sent to everyone in the club also go to
  physios. Physios always get messages sent to the Physio role. It starts off.
- **Wellbeing flags** (shown while Daily check-ins are on): who gets athletes' wellbeing flags
  and the to-do for anyone flagged on 3 days in 7, besides their coaches. Under **Adults' flags go
  to**, tap each role that should get them; tap again to take it off. Pick any number of
  **Their physios** (the physios in their squads and teams, and the Head Physio; the starting
  choice), **Child Safety Officer**, **Team head coach**, **Team manager**, **Complaints
  Manager**, **A committee member** and **Admins**. One always stays picked. **A committee
  member** asks **Which committee member** and saves once you tap one (a name marked "no check"
  gets nothing until their check is recorded). An adult nobody picked can act for (say they're in
  no team, or the person's check has lapsed) goes to the Child Safety Officer, so nobody's flags
  go unseen. Under 18s' flags always go to the Child Safety Officer; turn on **Under 18s: also
  include physios** to send them to their physios as well. No other role ever gets a child's
  flags. It starts off. See [Wellbeing flags](#wellbeing-flags).
- **Admins can also be athletes**: off unless the club turns it on, and then nobody can be both an
  admin and an athlete. On, another admin can give an admin the Athlete role, or an adult athlete
  the Admin role; an athlete under 18 still can't be an admin. An athlete needs a checked date of
  birth, and an admin may never have had one recorded: once **Athlete** is ticked, their page says
  so, and **Add their date of birth** opens **Checks** to enter it before you save. An admin who plays can read every
  member's records, their teammates' included, so it's one for the club to decide. They can't change
  their own records as an athlete, such as their attendance, team place or captaincy: another admin
  or their coach does (see [Changing or removing members](#changing-or-removing-members)). It can't be
  turned off while anyone is both: take one of those roles off them first.
- **Time zone**: where the club is. The club's day starts at midnight there, and it decides
  "today" everywhere in the app, for every member wherever their phone is: the day a check-in or
  training session is for, due dates and reminders, when Working With Children Checks, volunteer
  exemptions and policy reviews run out, birthdays (turning 13 and 18), the 8 pm to 7 am quiet
  hours for notifications, the dates a message access request covers and the dates printed on
  notices. A new club starts in **Perth**; choose another city from the list, such as Adelaide,
  Brisbane, Sydney, Melbourne or Hobart. Daylight saving is handled for you. The line under the
  list shows the city chosen and today's date there.
- **Season start**: the month your season starts. Until you choose one, none is picked and reports
  use May; if May is right, tap it. **This season** in the
  Attendance and Session plans reports starts on the first day of that month.

Each setting saves the moment you change it: there's no Save button. The line at the top of the
page says **Saving…** and then **Saved**. If the app can't save a change (no signal, say, or
**Admins can also be athletes** while someone is both), it puts the setting back and says why.

<img src="user-guide/club-settings-squads.png" width="210" alt="Club options: switching squads off">
<img src="user-guide/club-settings-physios.png" width="210" alt="Club options: physios get club messages">
<img src="user-guide/club-settings-admin-athletes.png" width="210" alt="Club options: Admins can also be athletes, off, with what it allows">
<img src="user-guide/club-settings-wellbeing-flags.png" width="210" alt="Club options: Wellbeing flags, adults' flags to their physios and the team head coach, with Under 18s: also include physios on">
<img src="user-guide/club-settings-time-zone.png" width="210" alt="Club options: choosing the club's time zone">
<img src="user-guide/club-settings-season-start.png" width="210" alt="Club options: the month the season starts, May chosen">

### Policy and conflict registers

Turned on in [Club features](#club-features), **Registers** in the **Club** tab holds two
governance registers for the committee, the board and an audit. Admins change both; the committee
reads them.

**Policies.** Tap **Add a policy** and give its name (such as Child Safeguarding Policy), its
**owner** (search for any adult club official: a committee member, coach, manager, physio,
statistician or admin), its version, a link to the document on the club's website or shared drive
(the app doesn't store the file), its **next review** date (within 5 years) and any notes, then
**Add policy**. **Change** a policy to update any of these, or **Remove** it. The owner gets a
to-do 30 days before the review date and records the review (see [Reviewing a policy you
own](#reviewing-a-policy-you-own)); admins can record a review for any policy. A policy with no
owner gets no to-do, so give every policy one. **Export PDF** saves the policy register, soonest
review first, with overdue policies and those with no owner in red.

<img src="user-guide/registers-policy.png" width="210" alt="Adding a policy to the register">

**Conflicts of interest.** Each season, every committee member and coach (including coaches in a
squad or team who don't hold the club Coach role) is asked to declare. The app has no selector
role: selectors are covered as coaches or committee members. The register lists who declared a
conflict and what it is, who declared none, and who still has to. Admins don't declare unless they
also coach or sit on the committee. Tap someone to correct their entry or to record a declaration
given on paper; the register then shows that you changed it. Earlier seasons stay in the register.
**Export PDF** saves the season you're looking at. A member's declarations go if they delete their account.

<img src="user-guide/registers-conflict.png" width="210" alt="An admin changing a conflict-of-interest entry">

Risk and incident registers and the AGM pack aren't in the app yet (see [Not in the app
yet](#15-not-in-the-app-yet)).

### Selections for admins

Turned on in [Club features](#club-features), **Club > Season > Selection rounds and criteria** is
where you set up the club's selection criteria, open a selection round for a squad or team, choose
its selectors and audit how the work was done. Selectors do the assessing (see [Selections](#selections)). **As an admin you don't read assessments**: you see counts
and dates, never an observation, a rating or what was written, unless you're also on that round's
selectors.

The screen has two tabs: **Rounds** (the club's selection rounds, each with the criteria set it
opened with, such as "Junior criteria, version 3") and **Criteria sets**.

**Criteria sets.** A criteria set is a named set of what athletes are assessed on, such as
"Junior criteria" or "Senior criteria". Keep as many as you need. Each card shows who the set is
for, how many groups and items it has with its version, and how many rounds have used it.

- **New criteria set** offers **Start blank**, **Start from the netball example** (nine groups, from
  technical ability to team focus) or **Copy "…"** of a set you already have.
- On a set's **Criteria** tab, give it a **Name**, then tap a group to open it: each **group** has
  a name, three **steps** for its scale (lowest first, such as Below standard, Meets standard,
  Exceeds standard) and up to 12 **items**; a set can have up to 20 groups. Groups stay folded to
  one line each so the screen stays short. **Recommendations** is the list a selector chooses from
  when they sign their summary of an athlete: the example starts with **Final team**, **Training partner**, **Not selected this time** and **More evidence needed**. Keep two to eight,
  or none if you don't want one on a summary.
- **Who it's for** is **Every squad and team** (the default) or **Only the ones I choose**. Ticking
  a squad covers its teams, including teams named later. A set also fits next season's squad or
  team of the same name.
- Saving a change to the criteria makes a new **version** (the button says **Save as version …**).
  Changing only the name or who it's for keeps the version. A round keeps its own copy of the
  wording it opened with, so a change reaches only the rounds you open afterwards.
- **History** lists every change, newest first: each version saved, renames, who it's for,
  archiving, with who did it and when.
- A set no round has used can be **deleted** (you're asked first). A set a round has used can only
  be **archived**: it can't be chosen for a new round, its rounds keep their criteria, and **Bring
  this set back** returns it. Archived sets fold under **Archived** at the bottom of the tab.

The club's criteria from before criteria sets became a set called **Club criteria**, and rounds
opened before then count as having used it. Athletes in an open round, and the verified parents of
those under 18, see that round's criteria under **Selection** on **Today**, so check a set before
you open a round with it.

<img src="user-guide/admin-assessments.png" width="210" alt="The Criteria sets tab: each set with who it is for, its size and version, and how many rounds used it">
<img src="user-guide/admin-assessments-criteria.png" width="210" alt="A criteria set's Criteria tab: its name and each group folded to one line">
<img src="user-guide/admin-assessments-criteria-for.png" width="210" alt="A criteria set's Who it's for tab: a squad ticked covers its teams">

**Opening a round.** On **Rounds**, tap **Open a selection round** (until the club has a criteria set,
the button is **Add a criteria set**). Opening a round is five short steps, with **Next** and
**Back** at the foot of the screen, and nothing is saved until the last one:

1. **Squad or team.** The round's athletes are the athletes in it. The **Criteria** card shows the
   set for it: when exactly one set is for that squad or team (or only one fits at all), HQ chooses
   it for you; **Choose another** offers the other sets that fit. If none fits, the card says so and
   takes you to **Criteria sets**. Give the round a name if you like, such as "Trials". HQ picks the
   next free phase and round number for that squad or team this season; **Change the phase or round
   number** lets you choose the phase (1 to 9) and round (1 to 20), with **More** for the higher
   numbers. The round goes by its name everywhere, with "Phase 1, Round 2" in its
   details; without a name it goes by its numbers. Each phase
   and round number is used once per squad or team a season, in date order.
2. **When it runs.** Choose the first and last day (a year at most). HQ then suggests a day for each
   of **the usual dates**: **Criteria shared with athletes**, **Trials**, **Observations complete**,
   **Selectors’ meeting**, **Teams named** and **Feedback offered**. Tap one to change its day or who sees
   it, or to leave it out.
3. **Selectors.** The squad or team's coaches with a current Working With Children Check start as
   selectors. Add others here: the club's other coaches, admins and guests with a current check. A guest
   can use a club tablet with no account (see [Selector mode on a club
   tablet](#selector-mode-on-a-club-tablet)).
   Anyone who can't be added yet because they have no current check is named.
4. **Auditor.** Choose a committee member with a current check who isn't a selector (see
   [Auditing a selection round](#auditing-a-selection-round)). You can do this later.
5. **Check and open.** Everything is read back. Tap **Open round**, and it opens with its dates,
   selectors and auditor in place. If anything is refused, nothing is saved and what you chose is
   still there.

A round that still needs dates, selectors or an auditor says **Still to do** at the top of its page.

You can set up a season's rounds ahead of time, back to back, each with its own criteria set. Two
rounds for the same athletes can't run on the same days: the same squad or team, or a squad and
one of its teams (two teams of one squad can overlap each other). As soon as both dates are chosen,
a warning names any round they overlap, with its dates and criteria, and **Next** waits. **Start on … instead** moves both dates to the first free day, keeping
the round's length. A round closed early counts as running until the day it was closed, so the
next one can start the day after. Observations are dated inside their round.

Every change to a round (opening, its name, description, dates, phase and round, squad or team,
criteria, closing and opening again) is kept with who made it and when.

**The Rounds tab.** Rounds are grouped under **Running now**, **Coming up** (soonest first) and a
folded **Finished** row. A round past its end date that nobody closed shows **Ended … · not closed
yet**. Under the lists, **No round this season** names the current squads and teams that have no
round yet.

Until the first observation or summary is written, the round's **Edit** tab offers **Change the
criteria**, which swaps it to another set that fits, at once. After that the round keeps its
criteria.

<img src="user-guide/admin-assessments-open.png" width="210" alt="Step 1 of opening a selection round: the squad, its criteria set and the round's name">
<img src="user-guide/admin-assessments-open-dates.png" width="210" alt="Step 2: the round's first and last day, and the usual dates with a suggested day for each">
<img src="user-guide/admin-assessments-open-check.png" width="210" alt="Step 5: everything read back before the round opens">
<img src="user-guide/admin-assessments-clash.png" width="210" alt="Dates that overlap another round: the warning names it and offers the first free day">
<img src="user-guide/admin-assessments-rounds.png" width="210" alt="The Rounds tab: Running now, Coming up and Finished">

**A round's five tabs.** Open a round and it shows one short tab at a time: **Dates** (where it
opens), **Selectors**, **Auditors**, **Reports** (the audit report and Summaries signed) and **Edit**. The number beside Dates, Selectors and Auditors is how many it has.

**Editing a round.** On **Edit** you can change the round's name, add a **Description** (up to 500
characters, such as where it is held and what to bring; the selectors see it at the top of the round),
change its phase and round and its start and end, and tap **Save**. The same overlap check applies.
Until anything is written in the round (an observation, a summary or feedback) and
while it is open, **Squad or team** also shows: choose another of the season's squads and teams and
tap **Save**. The new group's coaches who hold a current check become selectors and the old group's
coaches stop (kept under **No longer selectors**); other selectors and auditors stay. If the
round's criteria set isn't for the new group, the round takes the set that is. Once assessing
starts, the round stays with its squad or team.

<img src="user-guide/admin-assessments-edit.png" width="210" alt="A round's Edit tab: squad or team, phase and round, name, description and dates">

**Deleting a round.** A round set up by mistake can be deleted from the bottom of **Edit**: tap
**Delete this round**, then **Delete the round**. Only a round that isn't running and has nothing
written in it can be deleted; close a running round first. A round with any observation, summary,
feedback can't be deleted: close it instead, and it goes under the club's Record keeping
settings like any other. Deleting removes the round's selectors, auditors and dates with it, and the
Selection register keeps a line under **Deleted rounds** with its name, dates, who opened it and
who deleted it.

<img src="user-guide/admin-assessments-delete.png" width="210" alt="Deleting a round nothing has been written in: the app asks first">

#### Selector mode on a club tablet

A guest selector can use one of the club's tablets instead of their own phone, with no Google or
Apple account. The tablet opens one round, in their name, and nothing else.
A short video, **Setting up a tablet for a guest selector**, shows every step: **Me & Help**, then **Help**, then
**Video tutorials**.

**If they have no account.** On the round's **Selectors** tab tap **Add a selector**, then **Add a guest with no
account**. Enter their full name and their date of birth, checked against ID: they must be 18 or over. Their
member page opens. Record their Working With Children Check there, then go back to the round and add them as
a selector. They are a Guest who never signs in.

<img src="user-guide/admin-selector-mode-guest.png" width="210" alt="Adding a guest with no account: full name and date of birth">

**Start it.**

1. On the tablet, sign in to HQ and open the round. On **Selectors** tap **Start selector mode on this
   tablet**.
2. Choose who it is for, if the round has more than one guest, and when it logs out by itself: after 2, 4, 8
   or 12 hours.
3. Tap **Start and sign me out**. You are signed out of this tablet, and its notifications for you stop. Your
   phone stays signed in.
4. Hand the tablet to the guest. They choose a **PIN** of four numbers and type it twice. Nobody at the club
   can see it.

<img src="user-guide/admin-selector-mode-start.png" width="210" alt="Selector mode: who it is for, when it logs out by itself, and Start and sign me out">
<img src="user-guide/selector-mode-pin.png" width="210" alt="The guest chooses a PIN before anything opens">
<img src="user-guide/selector-mode-home.png" width="210" alt="Selector mode on the tablet: the guest's name, Open the round and Log out">

**What the guest does.** They tap **Open the round** and work as any selector does: observations, their
summaries, and whether they agree with a proposed squad or team. They sign each summary with their PIN.
The PIN is also needed when nobody has used the tablet for ten minutes or the app was left; what they were
writing is still there. A PDF can't be made on the tablet, and FirstPass Vantage stats for a game don't show.

<img src="user-guide/selector-mode-sign.png" width="210" alt="Signing a summary on the tablet with a PIN">

**Log out** is the only way out, and it leads to sign-in, never back to you. The guest taps it, then **Yes, log
out**, before they hand the tablet back. What they saved is kept. It also logs out when its time is up, after
five wrong PINs, and at once if you take them off the round or their check runs out. If they forget their PIN,
they log out and you start it again.

**Club tablets used**, on **Selectors**, lists each time: who had the tablet, which admin started it, when, how it
ended and how many summaries were signed on it. **End it from here** ends one from your own phone, such as when
a tablet is left behind. The round's auditors see the same list.

**Stop anyone opening other apps.** HQ can't do this: the tablet can. On an iPad turn on **Guided Access** in
Settings, under Accessibility, then open HQ and press the top button three times. On an Android tablet turn
on **App pinning** in Settings, under Security, then open your recent apps, tap the HQ icon and pin it (some
tablets name it differently). Do it after you start selector mode, just before you hand the tablet over.

**Auditors.** Each round can have one or more auditors: committee members with a current Working
With Children Check who read everything in that round (every observation, signed summary,
signing history, the audit report and shared feedback) and change nothing. Open the round and tap
**Auditors**, then **Add an auditor**. Whoever audited the same squad's or team's last round is
listed first. One of the round's selectors can't also audit it, and someone without a current
check is shown but can't be added. Beside each auditor the app notes how many athletes they can't
check because they are their own child, whether they are also an admin, and any other rounds they
audit. **Take … off as auditor** ends their access at once; it stays in the round's history and
the audit report. A running round with no auditor shows **No auditor yet** on the Rounds tab.

**When an auditor signs a round off.** Once a round has finished, each auditor signs it off as **No
concerns** or **Something to follow up**, with a note that names no athlete. Something to follow up
goes in every admin's to-dos and opens here, on **Auditors**. Do what is needed, tap **Say how it was
followed up**, write it (no athlete's name) and tap **Save**. That is done once and can't be changed.
The auditor sees it, and it goes in the audit report and the committee's report. If they sign again,
the newer one counts and the first is kept under **Signed before**.

<img src="user-guide/admin-assessments-follow-up.png" width="210" alt="Something an auditor raised, and an admin writing how it was followed up">
<img src="user-guide/admin-assessments-auditors.png" width="210" alt="A round's Auditors tab: one auditor with their notes, and Add an auditor">

**The selectors.** They start as the group's coaches who hold a current Working With Children
Check. Open the round and tap **Selectors** to change it: **Add a selector** offers the club's other coaches, admins and
guests, and only those with a current check can be added. **Take … off this round** removes
someone; what they wrote stays.
Every change is kept with who made it and when, under **No longer selectors** and in the audit
report. The round also tells you when a selector has declared a conflict of interest this
season (if the club uses the [registers](#policy-and-conflict-registers)), how many athletes in the
round they can't assess because they're the athlete's parent or guardian, and when one has lost
access because they were stood down, left or their check lapsed.

**An independent selector.** To put someone from outside the club in a round:

1. Ask them to sign in to HQ with the club's code and request to join as a **Guest** (see [Ask
   to join the club](#ask-to-join-the-club)), then approve them (see [Guests](#guests)).
2. Record their Working With Children Check on their member page, or have them send it in from
   **Your details**.
3. Open the round, tap **Selectors**, then **Add a selector**. A guest who holds no other role shows
   as **(guest)**; tap **Add … (guest)**.

There they are marked **Independent: a guest with no other role in the club**, and the
audit report says the same, so the committee or the governing body can see the round had
an independent selector and what they did. The mark goes if the person later takes another role
in the club or joins a squad or team. An independent selector sees **Selections** for
that round and nothing else of the club beyond what any guest sees.

<img src="user-guide/admin-assessments-round.png" width="210" alt="A selection round's Selectors tab for an admin: an independent selector marked, adding a guest as a selector, and who is no longer one">

**Dates.** A round opened with its usual dates has them on its **Dates** tab. If it has none, **Add the
usual dates** suggests a day for each and adds the ones you keep in one go. Tap **Add a date** for
any other step in your process: type what happens or choose a suggestion (**Criteria shared with athletes**, **Trials**,
**Observations complete**, **Selectors’ meeting**, **Teams named**, **Feedback offered**), choose the
day, and choose who sees it: **Athletes and parents too**, or **Selectors and admins only**.
**Observations complete** and **Selectors’ meeting** start as **Selectors and admins only**, because they are
the selectors' own steps. A round
holds up to 12 dates.

- From a week before each date, the round's selectors and every admin get a to-do, amber in the last
  three days and red once overdue, until an admin opens the date and taps **Mark as done**.
- A done date can't be changed; **Mark as not done** undoes a tick made by mistake.
- **Take this date off** stops its reminders. It stays in the audit report with who took it off.
- Athletes in the round and the verified parents of those under 18 see the dates you share, and
  **Done** beside each once you mark it.

<img src="user-guide/admin-assessments-dates.png" width="210" alt="A selection round's Dates tab for an admin: each date with its day, whether it is done and who sees it">
<img src="user-guide/admin-assessments-date.png" width="210" alt="Adding a date to a selection round: what happens, the day and who sees it">

**Summaries signed.** Each selector writes and signs their own summary of each athlete they can
assess (see [Selections](#selections)). Open the round, tap **Reports**, then
**Summaries signed** to see, for each selector, how many they've signed out of how many, how many were signed
after the round's last day, and how many are in draft or not started. Tap a selector to list what
they signed, by athlete and day. You never see what a summary says. If a selector signed one by
mistake, tap **Reopen** beside it and confirm: they change it and sign again, and the reopening is
kept with your name and the day. A closed round's summaries can't be reopened; open the round
again first. Opening this screen for a round with athletes under 18 is recorded in each child's
record views, like the audit report.

<img src="user-guide/admin-assessments-summaries.png" width="210" alt="Summaries signed, for an admin: each selector's counts, with one selector open to show what they signed and Reopen">

**Selection audit report.** Open the round, tap **Reports**, then **Selection audit report**, then
**Export PDF** for a copy for the committee, an appeal or the governing body. On screen each part
is one line, with how many athletes, members or lines it holds and how many are in red, such as
"4 athletes, 1 to look at"; tap a part to
open it, and tap it again to close it. The PDF always holds every part in full. It shows how the
selection work was done, not what was said:

- **The round**: when it was opened and by whom, how many criteria it uses, its dates, and when it
  was closed (in red if it's still open after its end date).
- **Criteria**: the criteria set and version the round uses, when that version was saved and by
  whom, who the set is for, how many groups, items and recommendations the round's own copy has,
  and whether the set has changed, been archived or been deleted since (the round always keeps its
  own copy, so a later change never changes what its athletes were assessed against).
- **Changes to the round**: every change after it opened, oldest first: renamed, dates changed,
  phase or round changed, criteria changed, closed and opened again, with who and when.
- **Dates**: each date set for the round, when it was due, when it was marked done and by whom,
  how many days late, whether athletes and parents saw it, and any date taken off with who took
  it off. A date that is late is in red.
- **Selectors**: everyone who has been one, who added and removed them and when, which of them
  are independent, and the notes above. A selector with a declared conflict or no access is in red.
- **Auditors**: everyone who has audited the round, who added and took them off and when, with how
  many athletes they couldn't check because they are their own child, whether they are also an
  admin, and an auditor whose check has lapsed in red. It says so when nobody audited the round.
- **What each selector wrote**: how many observations, about how many athletes and across how many
  groups of criteria, their first and last, how many weeks they wrote in, how many were at
  training, games and trials, how many had a rating but no evidence, how many were written more
  than 7 days after they were seen, and how many were corrections. A selector who has written
  nothing is in red.
- **Evidence about each athlete**: how many observations, from how many selectors, across how many
  groups, and the last one. An athlete with nothing written is in red.
- **Summaries**: for each selector, how many athletes they can assess and how many summaries they
  signed, signed after the round's last day, left in draft or never started, and how many times
  one of theirs was reopened. Once the round is closed, a selector with summaries unsigned is
  in red.
- **Summaries reopened**: every reopening, with the selector, the athlete, who reopened it and
  when.
- **Feedback shared**: each athlete the head coach shared feedback with, the day, who shared it,
  the day it was first read by the athlete or a parent (**Not yet** until then) and how many times
  it was taken back, with how many athletes have feedback shared now. It is the record of when
  athletes were told. You never see what the feedback says.
- **Summary parts shared**: each athlete the head coach showed part of their signed summary, the
  day, who shared it, which parts (such as "Ratings for 6 of 9 groups, strengths"), when it was
  first read and how many times it was taken back. You never see what it says.
- The **Criteria** section has one line for **Internal notes**: how many the round's signed
  summaries hold, by how many selectors, about how many athletes. You never read them.

The report never holds a rating, a line of evidence, a recommendation, a word of feedback or the name of a criterion, and nothing in it
ranks athletes. Building it for a round with athletes under 18 is recorded in each child's record
views.

<img src="user-guide/admin-assessments-audit.png" width="210" alt="The Selection audit report: its counts, Export PDF and each part folded to one line">
<img src="user-guide/admin-assessments-audit-selectors.png" width="210" alt="The Selection audit report with What each selector wrote open: counts and dates for each selector">
<img src="user-guide/admin-assessments-audit-feedback.png" width="210" alt="The Selection audit report with Feedback shared open: the day, who shared it, when it was first read and how often it was taken back">
<img src="user-guide/admin-assessments-audit-criteria.png" width="210" alt="The Selection audit report with Criteria open: the set and version, when it was saved, who it is for and whether it has changed">

**The season register.** On **Selection rounds and criteria**, the Rounds tab, tap **Season
register** for one report on the whole season, on screen (one part open at a time) and as a PDF
with **Export PDF**. When the club has had rounds in more than one season, choose the season at
the top. It holds:

- **Things to check**: a squad or team with no round this season (a team isn't listed when its
  squad has one), a running round with no auditor or only one selector, a round that ended and
  isn't closed, a finished round with athletes nobody wrote about or summaries not signed, two
  rounds that overlap (from before overlaps were refused), and a round whose criteria set is no
  longer for its squad or team.
- **Rounds**: each round's squad or team, phase and round, dates, where it stands, the criteria
  set and version, and who opened it.
- **The work in each round**: counts only: the selectors, independent selectors, conflicts declared,
  auditors, athletes, observations, athletes with nothing written, summaries signed (such as "23
  of 28"), feedback shared, and summary parts shared ("5 of 14").
- **Selectors and auditors**: the names of each round's selectors and auditors now.
- **Criteria sets**, with who each is for, its version, how many rounds used it this season and
  ever, and whether it is archived; **Changes to criteria sets** (every version saved, rename,
  change of who it is for, archive and delete); and **Changes to rounds**.

The register names no athlete and shows nothing a selector wrote, so building it isn't recorded in
anyone's record views. Old rounds are removed with their records under the club's Record keeping
settings, so save the register as a PDF at the end of each season.

<img src="user-guide/admin-assessments-register.png" width="210" alt="The Selection register with Things to check open">

**The report for the committee.** Under **Season register**, tap **Report for the committee** for a
short report to share with everyone on the committee, on screen or as a PDF (**Export PDF**). On a
tablet it opens in full, ready to put on a TV or share in an online meeting. It holds:

- **Things to check**: anything an auditor raised that isn't followed up, a finished round with no
  auditor or still waiting to be signed off, and the register's own checks.
- **How each round was run**: its dates and where it stands, how many selectors and how many of them
  independent, and how many athletes were seen, had summaries signed and were told how they went.
- **What the auditors found**: each sign-off, its note, and how it was followed up.
- **Squads and teams put forward**: each squad or team a head coach sent, when, how many selectors
  agree, how many athletes no other selector agreed with the head coach about, which admin confirmed it,
  and whether that was before an auditor signed off.

It names no athlete and holds nothing a selector wrote.

<img src="user-guide/admin-assessments-committee.png" width="210" alt="The report for the committee: its counts, and each part folded to one line">

**Closing a round.** Once the teams are named, the summaries are signed and the head coach has
shared any feedback, open the round's **Edit** tab and tap **Close the round**. Close it
last: feedback can't be shared after that. If any athlete has had no feedback yet, the app says how
many and asks first (**Keep it open** or **Close it anyway**). The selectors can still read it and nothing more can be
added, signed or shared; athletes and parents keep the feedback already shared with them. **Open the round again** if it was closed too soon. You name the
teams, or confirm the one the head coach proposed, in [Squads, teams and selections](#squads-teams-and-selections).

<img src="user-guide/admin-assessments-close.png" width="210" alt="Closing a round: 4 of 6 athletes have had no feedback, with Keep it open and Close it anyway">

**Keeping and removing.** An athlete's observations go when their account is deleted, and a
selector's name stays on what they wrote if the selector leaves. Once **Remove old records** is
on, a round goes with its selectors, dates and every observation a year after it ends (or after it
was closed, if that was later) unless you choose longer under [Record keeping](#record-keeping).
Appeals, and the selection decision itself (who was selected and why), aren't in the app yet (see
[Not in the app yet](#15-not-in-the-app-yet)).

### Record keeping

A club should keep personal information only while it needs it. **Record keeping**, in
**Club > Club setup**, sets how long the club keeps each kind of record, for everyone, adults
and children alike. Each kind of record is a row with its period, under who it's about:
**Children**, **Athletes** or **All members**. Tap a row to read what it covers and choose another
period. A row whose period isn't the recommended one says so under its name, such as
"Recommended: 1 year", and a club that hasn't saved its periods starts on the recommended ones.

- **Remove old records** starts off, and nothing is removed while it's off. Until you switch it on,
  every admin's to-do list shows **Old records are kept forever**. When it's on, each night (a scheduled job at about 2 am Perth time) the app permanently
  removes records older than their keep period. They can't be brought back, so
  save a report first if the club needs a copy.
- Under the switch, the app says when the nightly removal last ran (**Last run** and the time), or
  where the latest run stopped, such as **stopped while removing documents**; the next run carries
  on from there. If **Remove old records** is on and the removal hasn't finished for 2 days (or
  hasn't finished once in the 2 days after you switched it on), the line turns red and every admin's
  to-do list shows a red **Old records haven't been removed since …** (or **… yet**). The scheduled
  job can pause, for example when GitHub pauses scheduled jobs in a quiet repository, so ask
  FirstPass to check it.
- **Daily check-ins**, counted from the day of the check-in, with the training sessions athletes
  log beside them and coaches' training load reviews: 3 months, 6 months, 1 year (recommended) or 2 years.
- **Game goals, reflections and athletes' season KPIs**: game goals counted from the game, with
  their comments and the team's goals; athletes' season KPIs and reviews counted from their last
  change, once their season is archived. 1 year (recommended) to 5 years. Coaches' and managers'
  KPIs are the club's own governance record and stay. Test results and test goals go after the
  same period. Club records stay, with the holder's name, like an honour board.
- **Message text**: 1, 2, 3 (recommended), 5 or 7 years. Only the text goes; the message stays
  with who sent it, who it went to and who read it, so a complaint can still be traced.
- **Message text involving a child**: messages sent by or to anyone who was under 18 when they
  were sent. 3, 5, 7 (recommended), 10 or 15 years, and never less than **Message text**.
- **Attendance** (with absences and session plans and their files, counted from the day of the
  session): 1 year (recommended) to 5 years, 10 years or 15 years. Keep it longer if your insurer
  or governing body asks for proof of who was at training.
- **Training certificates** (with their files, counted from when they were added): 1 year
  (recommended) to 5 years.
- **Surveys**, counted from when each survey closes, with its questions, answers and who it went
  to. There are three periods:
  - **Surveys from the committee and admins**: 1, 2, 3 (recommended), 5 or 7 years.
  - **Squad and team surveys shared with admins or the committee** (every coach or manager survey
    longer than a quick poll or with a written answer, and any they chose to share): 1, 2
    (recommended), 3, 5 or 7 years.
  - **Squad and team polls kept in the team** (coaches' and managers' quick polls nobody else sees,
    and captains' polls): 3 months, 6 months (recommended), 1 year or 2 years.

  Who viewed a child's survey answers stays in their record views, under that setting's own period.
- **Who viewed a child's records**: 3, 5, 7 (recommended), 10 or 15 years.
- **Injury documents**: the letters, reports and photos of a cleared injury go 90 days, 1 year
  (recommended) or 3 years after it was cleared. The injury, its sign-offs, each document's name,
  who added it and who viewed or shared it stay. Documents of injuries that aren't cleared yet
  stay. The days an athlete ticked off their [rehab exercises](#rehab-exercises) go at the same time; the
  exercises stay with the injury.
- **Medical and emergency details**: an athlete's emergency contacts, allergies, conditions,
  medications and action plan go when nobody has done their yearly check for 2 (recommended), 3, 5
  or 7 years. Once the check is due, the athlete (or their parents, for an under 18) see the day
  they'll be removed under the details. Details nobody has checked can't be relied on in an
  emergency, so 2 years is a year after the check falls overdue. Who opened them stays in the
  record views. After removal the athlete or their parents are asked to add them again.
- **Cleared injuries**: the injury itself, with its updates, sign-offs and who viewed its
  documents, goes 3, 5, 7 (recommended) or 10 years after it was cleared, once its documents have
  gone. 7 years covers the time limits for injury claims, including for children. Injuries that
  aren't cleared stay. When an athlete leaves the club, the same period counts from the day they
  leave instead, for every one of their injuries, cleared or not; files of an injury that was never
  cleared stay until the injury goes.
- **Safeguarding records**: stand-downs, Screening Unit notices, volunteer exemptions, parents'
  consents, code of conduct acceptances, policy acknowledgements and guardian link history go 7,
  10, 15, 20, 30 (recommended) or 45 years after each one ended, or are kept for good: when a
  stand-down was lifted, a notice arrived, an exemption or consent ended, or a code of conduct or
  link change was recorded. Anything still in force stays, including a member's latest policy
  acknowledgement. The Royal Commission into Institutional Responses to Child Sexual Abuse
  recommended keeping these records at least 45 years, because survivors often come forward
  decades later.
- **Who voted for whom in awards**: 1 (recommended), 2, 3 or 5 years after the award closes. Only
  who cast each vote goes; the points and results stay.
- **Awards and their results**: the award with all its votes goes 3, 5, 10 (recommended) or 20
  years after it closes, or choose **Keep for good**. Never shorter than who voted for whom.
- **Selections**: a selection round, with its selectors, its auditors, its dates, every
  observation, every summary with its internal notes, and anything the head coach shared
  with athletes,
  goes 1 (recommended), 2, 3, 5 or 7 years after the round ends, or after it was closed if that
  was later. A year is long enough to answer a question or appeal about a selection; export the
  Selection audit report and the season's Selection register first if the club wants to keep
  the record of the process.
- **Tours**: a tour, with its touring teams, every task and who was given or did it, who wasn't
  touring and the places of athletes brought in for it, goes 1 (recommended), 2, 3 or 5 years
  after the tour's last day, or choose **Keep for good**.
- **Playing up**: each time an athlete was brought in or asked for a game, who released or
  declined it, the steps the **Playing up** report shows, and the place the athlete had for that
  day, go 3, 5, 7 (recommended) or 10 years after the game, or choose **Keep for good**. Seven years
  is long enough to answer a later question about eligibility or a child's welfare. The
  competition's play-up moves and limits stay.
- **Milestones**: milestones on the club's wall are kept for good (recommended), as part of the
  club's history, or go 5, 10 or 20 years after the day each was reached.

A period the club saved before these choices changed (such as 7 years for attendance) stays as it
is, shown as its own choice, until an admin picks another.

Concerns are never removed, including the copy of any message reported with them. While a concern names a member (open or closed), nothing about them
is removed either, whatever these periods say: their attendance and the sessions they were at, messages they
sent or received, check-ins, game goals, season KPIs, absences, training certificates, injuries
and their documents, safeguarding records, who viewed their records and who viewed what with
them, award votes, survey answers given by name, any selection round they were assessed in, any tour they were on, their play-ups, their milestones, and a join request that's still waiting. Their
squad and team places and roles are never removed by the clean-up anyway. This legal hold lasts as
long as the concern names them, so the club can still answer an investigation, insurer or court.
A member whose messages the Child Safety Officer or Complaints Manager has asked to read is on the
same hold while that concern is open.
Nothing at all is removed while **Remove old records** is off,
including the injuries of athletes who have left. Once it's on, join requests go 90 days after they're turned down or left
unanswered, and temporary helpers with no other role a year after their last day; their
safeguarding records stay for their own periods. Members who stop coming are never removed automatically:
admins see them under **No team or role for 2 years** (see [Approving
members](#approving-members)). **Last changed by** shows which admin last saved the periods, and when.
Community hours have no keep period yet: an athlete's logs, extra hours and sign-ups to
opportunities (waiting list included) stay until their account is deleted, and go with it.
Opportunities themselves stay, and so does the record of each reminder an admin sent. Adjustments
an admin made by hand go with the athlete's account, like their logs.
Tap **Save keep periods**, always at the foot of the screen, to save.

<img src="user-guide/club-settings-records.png" width="210" alt="Record keeping: a row for each kind of record with its period, and when the nightly removal last ran">
<img src="user-guide/records-removal-stalled.png" width="210" alt="An admin's to-do list: old records haven't been removed, in red">
<img src="user-guide/club-settings-records-safety.png" width="210" alt="Record keeping: Attendance opened, kept 5 years where 1 year is recommended">

### Safeguarding contacts

**Club > Safety and conduct > Safeguarding** names the club's **Child Safety Officer**, **Complaints
Manager** and **WWC Registration Officer**. A larger club can name up to 5 people in each post;
each person named acts in the post exactly as a single holder would. Search for each by name or
email and tap them to add them: they show straight away in the box under that search, with a ✕ to
take them off, and "2 of 5" beside the heading.
Each post, contact and setting on this screen is a row that says who holds it or how it's set; tap
it to change it. A row says so under its name when it needs a look, such as someone who can't act. Everyone named must be an approved adult (not a temporary helper) with a current Working With
Children Check (or an exemption that applies). A guest with a current check can be named, such as
an independent Child Safety Officer from outside the club (see [Guests](#guests)). Nobody can be both a Child Safety Officer and a Complaints Manager, so a concern about
one person can always go to another; someone already in one post isn't offered for the other. You
can't name yourself unless someone else is named too. The people in the posts, the checks dates,
the governing body and the club's policy links are saved together when you tap **Save people,
contacts and policies**. The switches and choices under **Settings**, below that button (**Code of
conduct each season**, **Photos of under 18s' injuries**, **Injury clearances** and **Injuries are
seen by**), save the moment you change them, with **Saving…** then **Saved.** above them; if one
can't be saved, it goes back and the screen says why.
The Child Safety Officer is also the club's welfare contact for athletes. Athletes
who'd like to talk to someone are pointed to the check-in's **Something worrying you? Tell the club safely**,
which reaches them as a concern, and they see under 18s' wellbeing flags, and adults' when the club
chooses or nobody else it picked can act (see [Wellbeing flags](#wellbeing-flags)). The app has no
separate Wellbeing Officer; choose a Child Safety Officer who can take on that role.
If a contact's check lapses or they're stood down, they stop being shown and stop seeing concerns
until the check is recorded again or the stand-down is lifted. They stay named on this screen,
marked "can't act: no current check" (the post's row says so before you open it), so saving other settings doesn't drop them; take them off
with ✕ to replace them. Your to-do list asks you to name a Child Safety Officer (or Complaints
Manager) only when nobody in that post can act.
Each of the three sees their post as a title under their roles on **Today**, such as
"Statistician" with "Child Safety Officer" beneath it, and loses the title at the same time.
**Concern times and escalation**, under the posts, sets how long concerns, requests to read
messages and clearances can wait, and each post's escalation chain (see [Concern clocks and
escalation](#concern-clocks-and-escalation)).

#### Acting in an empty post

While nobody named in a post can act (nobody is named, or every one named has a lapsed check or is
stood down), each admin with a current check (or an exemption that applies) who isn't stood down
acts in it, with the post's full powers, so the club is never without one:

- **Child Safety Officer (acting)**: everything the Child Safety Officer does, including
  [Wellbeing flags](#wellbeing-flags), [Training load patterns](#training-load-patterns) and
  asking to [read a member's messages for a concern](#reading-a-members-messages-for-a-concern).
- **Complaints Manager (acting)**: asking to read a member's messages for a concern.
- **WWC Registration Officer (acting)**: the title only, since admins already keep the club's
  check records.

Admins see concerns whether or not they act, as always. Acting shows as "(acting)" everywhere:
the title under your roles on **Today**, the club's contacts members see when they raise a
concern ("Child Safety Officer: Alex Admin (acting)"), and on any request to read messages you
make while acting, which is kept that way for good. An admin without a current check doesn't act.
Acting ends the moment someone named in the post can act again, in that post only. Your to-do
list keeps asking you to name a Child Safety Officer or Complaints Manager while you act, because
acting is a stopgap: the posts exist so concerns don't rest with the admins alone. A concern
about you is still never shown to you, acting or not.

<img src="user-guide/today-titles-acting.png" width="210" alt="An admin's Today with Child Safety Officer (acting), Complaints Manager (acting) and WWC Registration Officer (acting) under Admin">
<img src="user-guide/contacts-acting.png" width="210" alt="Helplines and club contacts on Raise a concern, listing the admin as Child Safety Officer (acting) and Complaints Manager (acting)">

The **WWC Registration Officer** can be any approved adult member with a current check (or an
exemption that applies), like the other two posts, and keeps
the club's Working With Children Check records, registers members' cards with the club through
the Screening Unit and receives its notices. They're named on the Working With Children Checks report
(every one, if there are several), and your to-do list asks you to choose one until you do.

An officer who isn't an admin, such as a coach or manager, gets a **Working With Children Checks**
card on **Today** (a committee member opens the same report from **Reports**). It opens the
Working With Children Checks report, and tapping a person opens their card steps: record a card's
number and expiry, check it with the Screening Unit, register it with the club, and accept or send
back a card a member sent in. They can't record their own card (another officer or an admin does),
they see only the people who need a check and the squads and teams they coach, manage or are a
physio for, and they read notices, stand-downs and exemptions without changing them: recording a
Screening Unit notice or standing someone down stays with admins. They don't open member pages,
change dates of birth or read any other report. If their own check lapses, they stop until it's
current again, and admins act in the post meanwhile.
Whoever holds the post has five short videos under **For WWC Registration Officers** in **Video
tutorials** (see [Video tutorials](#video-tutorials)).

**Committee checks required from** (in the **Committee** row under **When checks are needed**) is the day from which every committee member needs a current
check or an exemption. It starts 90 days after the rule came in. Committee members without a check, including any you approve before their card is recorded, keep their role until then; from that day their committee role
pauses until you record a check or exempt them. You can bring the date forward, for example to
today, but not push it back, so the club can't keep putting it off. Exempt anyone who never works
with children, such as a treasurer who works from home, with the reason, on their member page.

<img src="user-guide/admin-committee-checks.png" width="210" alt="Safeguarding: when committee checks are needed from">

An admin with no check recorded stops seeing under 18s' injuries 30 days after the committee
checks date, until a check, an application or a parent volunteer exemption is recorded.

**Statistician checks required from** (the **Statisticians** row) works the same way for statisticians. It starts 90 days
after statisticians first needed a check. Statisticians without one keep their role until then;
from that day their statistician role pauses, in HQ and in Vantage, until you record a check, an
application or a volunteer exemption, or exempt them with a reason, such as one who only records
opens games. You can bring the date forward but not push it back.

Add the sport's **governing body**: its name, phone or hotline, and complaints form link. Add the
club's **safeguarding policy** link too. Everyone sees these on **Raise a concern**. Links must
start with https://.

The phone or hotline must be a phone number, and the app spaces it as you type so it's easy to
read: a mobile as 0412 345 678, a landline with its area code as (08) 9123 4567, and 1800, 1300 and
13 numbers as 1800 123 456 and 13 12 34. A +61 number shows as +61 8 9123 4567, and a number from
overseas starts with + and its country code, such as +64 9 123 4567 or +44 20 7946 0958. An email
address, words or a local number with no area code can't be saved, and the screen says what to
change. If one was saved before the app checked, the screen points it out until you fix it.

<img src="user-guide/admin-safeguarding-phone.png" width="210" alt="A landline spaced as (08) 9123 4567"> <img src="user-guide/admin-safeguarding-phone-overseas.png" width="210" alt="A UK number spaced as +44 20 7946 0958"> <img src="user-guide/admin-safeguarding-phone-email.png" width="210" alt="An email address refused in the phone field">

Members see the number spaced the same way on **Raise a concern**, and tap it to call.

<img src="user-guide/safeguarding-contacts-phone.png" width="210" alt="The governing body's number on Raise a concern">

Under **Club policies**, add links to the club's **child safeguarding policy**, **privacy
policy** and **code of conduct**, hosted on your club's website, and the **policy version**. The
links show on Join, Your details and the parents' consent screen. Each parent's consent is
kept with the version in force when they gave it, and so is each code of conduct acceptance, so
change the version when you change a policy.

**Code of conduct each season** is off by default. Turn it on to have every member accept the code
of conduct in the app once a season (see [The code of conduct](#the-code-of-conduct)); it needs the
code of conduct link above. Leave it off if members already sign your code of conduct another way,
such as in their PlayHQ registration. Turning it off stops the asking and keeps every acceptance
already made.
Templates to adapt are in [docs/policies](policies/README.md).

**Photos of under 18s' injuries** is off by default, so injury proof for athletes under 18 is the
physio's or doctor's letter, as a PDF or a photo confirmed to show the letter. Turn it on only if
your club's policy allows photos of injuries; even then, only a verified parent or guardian can add
one, after confirming their consent, and athletes under 18 can never add one themselves.

<img src="user-guide/admin-safeguarding-photos.png" width="210" alt="Safeguarding: Photos of under 18s' injuries opened, off">
<img src="user-guide/admin-safeguarding-conduct.png" width="210" alt="Safeguarding: Code of conduct each season opened, off">

**Injury clearances** and **Concussion: earliest return** are two rows:

- **Only physios endorse clearances** is off by default, so one of the athlete's coaches or a
  physio who looks after them endorses a return to play. Turn it on only if every squad and team
  has a physio, or the club has a Head Physio, or clearances will wait with nobody to endorse them.
  A suspected concussion always needs a physio, whatever this says. Clearances already waiting
  when you turn it on that no physio can endorse show on your to-do list, as they do whenever a
  clearance has nobody to endorse it.
- **Concussion: earliest return** is **21 days**, Netball Australia's minimum for community and
  pathway netball. Choose **12 days (elite program)** only for an elite program, where Netball
  Australia allows 12. Either way, the athlete needs a doctor's clearance and a physio's
  endorsement (see [Concussion](#concussion)).

<img src="user-guide/admin-injury-clearances.png" width="210" alt="Safeguarding: Injury clearances and Concussion: earliest return opened">

**Injuries are seen by** is **Whole committee** by default, so every committee member sees
injuries and accepts clearances as [Accepting clearances](#accepting-clearances) describes. Choose
**Chosen committee members** to keep injuries to the few who need them, such as the president and
whoever looks after player welfare, then switch on each one. Only committee members who aren't
admins are listed. Committee members left out see no injuries, get no clearance to-dos and can't
accept, send back or share a clearance. A chosen member still sees an under 18's injuries only with
a current check, an application in force or a parent volunteer exemption. Admins aren't affected:
they see injuries as admins. With nobody switched on, no committee member sees injuries and only
admins accept clearances; the screen warns you. Going back to **Whole committee** keeps your list,
so choosing again brings the same people back. Someone who leaves the committee stops seeing
injuries straight away.

<img src="user-guide/admin-injury-committee.png" width="210" alt="Safeguarding: Injuries are seen by, with two committee members chosen">

**Club > Safety and conduct > Code of conduct** lists who still has to accept the code of conduct this
season and who has, with the date and, for an under 18, the parent or guardian who accepted. An
under 18 whose linked parents or guardians aren't verified yet shows **waiting for a parent or
guardian to be verified**: verify one of them and they can accept it. Tap
someone to see every season they've accepted it and the words accepted.

<img src="user-guide/admin-conduct.png" width="210" alt="Code of conduct: who has accepted it this season">

<img src="user-guide/admin-safeguarding.png" width="210" alt="Safeguarding: a row for each post, contact and setting, with who holds it or how it is set">
<img src="user-guide/admin-wwc-officer.png" width="210" alt="Safeguarding: two WWC Registration Officers">

### The concerns register

The Child Safety Officers, the Complaints Managers and admins have a **Safeguarding** panel at the
top of **Today**, before the calendar and before **Needs you**. Tap its heading to open the
register; **Concerns** in the **Club** tab opens it too, for those with a Club tab.
New concerns appear in the panel as **Look at N new concerns**, marked **Urgent** in
red, until someone records something about them. The rest of the safeguarding work is listed in
the panel under it, most pressing first, and none of it is repeated under **Needs you**. While any
of it is waiting, Today doesn't say "You're set for today". Open concerns are listed first,
newest at the top. Nobody sees a concern about themselves.

The panel, and the **Concerns** card in the Club tab, show three traffic lights, each a count
with a word beside it:

| Light | Word | What it counts |
| --- | --- | --- |
| Red | **New** | Concerns with the status Received that nobody has recorded anything about yet. This is the same count as the Urgent to-do. |
| Orange | **In progress** | Open concerns someone has acted on: Received with a note, Referred, or Being looked into. |
| Green | **Closed, 4 weeks** | Concerns closed in the last 4 weeks. |

So a concern moves from red to orange the moment anyone records a referral, a note or a status
change, and to green when it's closed. A light with nothing in it is dimmed. The panel and the card
show counts and concern references only, never what a concern says or who it's about, and a
concern about you is never counted for you, just as it's never shown to you. Members who don't
handle concerns have neither the panel nor the card.

<img src="user-guide/concerns-urgent-todo.png" width="210" alt="An admin's Today: the Safeguarding panel with Look at 1 new concern marked Urgent, above Next up">
<img src="user-guide/concerns-lights.png" width="210" alt="The Concerns card in the Club tab: 1 new in red, 2 in progress in orange, 1 closed in the last 4 weeks in green">

Open a concern to see what was raised, by whom (unless they hid their name), how to contact them,
and where it was raised from. On a tablet on its side the concern opens beside the register; none
is open until you tap one, and what you record shows in the register straight away (see [Using HQ
on a tablet](#using-hq-on-a-tablet)). A concern raised with **Report this message** shows the **Reported
message** in full: who sent it, when, and exactly what it said. This is the concern's own copy, kept
with the concern for good, so it stays the same if the message is later removed. Hiding the
reporter's name works the same as for any concern. While a concern that may involve a child's safety is open and hasn't been referred, a red note at the top says to refer child abuse or a serious crime to Police and the
governing body straight away and not to resolve it within the club. Then record what you did:

- **Referred to** the governing body, or **Referred to Police**, with an optional note such as a
  reference number. Either sets the status to Referred.
- **Add note** for anything else: who you spoke to and what was decided.
- **Change status** to Being looked into, or **Closed** with a note saying why.
- **Who it's about**: type a name under **Search members** and tap each member it's about, up to
  10. Every approved member can be found here, athletes, parents and guests included, and matches
  start from the first letter (one letter finds names with a part starting with it). If nobody
  matches, it says so. Each person added shows straight away in the box under the search, with a
  ✕ to take them off; each change is saved at once and kept in the history ("Added: …",
  "Removed: …"). From then on nobody named can see it, even if they're an admin or handle
  concerns. Nothing about them is removed under [Record
  keeping](#record-keeping) while the concern names them, even once it's closed: their
  attendance, messages, check-ins, injuries and safeguarding records are kept as a legal hold.

**A child's parents and guardians.** When a concern names a child under 18 under **Who it's
about**, it shows the child's verified parents and guardians, each with their email (grouped by
child when it names more than one), so you know
who the right parent is without asking an admin. Parents not verified yet aren't shown. Think before
contacting them if the concern may be about home. Each look is kept with the concern and listed
under the names as **Looked at by**, with who and the day. It's never put in the child's record
views, because parents read those and a line there would tell them a concern exists. Nothing is
shown for a concern that names an adult or nobody, and looking doesn't count as acting on it: a
new concern stays red until someone records something.

<img src="user-guide/concern-guardians.png" width="210" alt="A concern about two children showing each child's parents and guardians with email, and who has looked">

Every step is kept with who did it and when. **Export the register as a PDF** gives the whole
register with each concern's reference and every step and any reported message, except any concern about you, for the committee, the governing body or
an auditor.

<img src="user-guide/concerns-register.png" width="210" alt="The concerns register">
<img src="user-guide/concern.png" width="210" alt="A concern with the referral prompt and what's been done">
<img src="user-guide/concern-reported-message.png" width="210" alt="A concern raised from a message, with the reported message in full">
<img src="user-guide/concern-about-search.png" width="210" alt="Who it's about: two members named in the box under the search, and a match offered while typing">

Every concern has a short reference, such as **C-0007**, shown in the register, on the concern and
to whoever raised it. A message access request names the concern by its reference alone.

#### Concern clocks and escalation

Every open concern has a clock, so none can sit untouched. Recording any step (a referral, a note
or a status change) starts it again. The times below are the club's starting times; admins change
them under **Club > Safety and conduct > Safeguarding > Concern times and escalation**.

| Nothing recorded for | What happens |
| --- | --- |
| 24 hours after it's raised | **Nothing recorded on C-0007 yet**, in red, for the post that leads it. |
| 48 hours, on a concern that may involve a child's safety | **Refer C-0007 or record why not**, marked **Urgent**. |
| 7 days since the last step | **C-0007 has had nothing recorded for a while**, amber **Important**. |
| 14 days since the last step | **C-0007 is urgent: nothing recorded for too long**, marked **Urgent**, and escalation starts. |

The **Complaints Manager** leads a concern, and the **Child Safety Officer** leads one that may
involve a child's safety. Only the people in the leading post are chased at first; an admin acting
in an empty post is chased as that post. Each to-do names the concern by its reference only,
never what it says or who it's about, and comes as a push that can't be
turned off in the app (once for Important, once a day for the others).

**Escalation.** Once a concern is Urgent (or a new one is late), it goes to the next person in its
lead post's **escalation chain**, one step at a time, each after its own wait. A chain has up to 4
steps, each a post (the other safeguarding post) or one named adult with a current check, and
**Admins** are always the last stop: 7 days after the last step if the chain doesn't end with
them. Everyone reached sees **Escalated to you** on the to-do and keeps being chased until a step
is recorded. The lead post is still chased too. With no chain set, an Urgent concern goes to the
admins after 7 days.

- A concern never goes to anyone named in it under **Who it's about**, nor to the parents and
  guardians of anyone named or of whoever raised it. A step whose people are all named in the
  concern, a parent of someone it names or of who raised it, or can't act (no current check, or stood down), is passed over straight
  away and the next step is reached; the concern notes **Passed over** with the reason.
- A chain can't loop: it can't come back to its own post, name a post or person twice (A to B, B
  to C, C to B), or have anything after Admins. One post can back up the other, such as the Child
  Safety Officer in the Complaints Manager's chain, but not both ways: while the Child Safety
  Officer backs up the Complaints Manager, the Child Safety Officer's chain can't name the
  Complaints Manager, and the screen says why.
- Someone reached by name (not a post holder or admin) sees the **Safeguarding** panel at the top
  of **Today** with only the concerns escalated to them, while they stay open. They can record steps but can't
  change who a concern is about or ask to read messages. Each time they open one, it's kept with
  the concern as **Looked at by**.

Child Safety Officers and Complaints Managers have a short video for each part of this work
under **For Child Safety Officers** and **For Complaints Managers** in **Video tutorials**, from
opening a concern to concern clocks and reading messages for a concern (see [Video
tutorials](#video-tutorials)).

A concern that has escalated shows an **Escalation** card with each step, the day and who it
reached or passed over. An admin who'd rather not wait can name someone new in the post at any
time; the clock and chain carry on.

<img src="user-guide/concern-clock-todos.png" width="210" alt="The Safeguarding panel: a new concern, C-0008 is urgent and escalated to you, C-0009 has had nothing recorded for a while, and an athlete flagged 3 times this week">
<img src="user-guide/concern-escalation.png" width="210" alt="A concern's Escalation card: escalated to the Child Safety Officer, then passed over a committee member named in the concern">
<img src="user-guide/concern-times.png" width="210" alt="Concern times: how long each step can wait">
<img src="user-guide/escalation-chain.png" width="210" alt="The Complaints Manager's escalation chain: Child Safety Officer after 7 days, then a named committee member, then Admins">

### Reading a member's messages for a concern

Nobody reads messages they didn't send or get, admins included. When a concern needs it, the
**Child Safety Officer** or the **Complaints Manager** (any of them, if the club has named more than
one) can ask to read one member's messages, and an admin answers.

**Asking** (the Child Safety Officer or the Complaints Manager, or an admin [acting in the
post](#acting-in-an-empty-post), shown on the request as "(acting)"): open an open concern and tap
**Ask to read messages**. Choose whose messages: someone the concern is about (each is offered on
their own), who raised it (unless
they hid their name) or **Someone else involved** (search for them and say how in the reason).
Choose the dates, up to 90 days at a time (the last 30 days to start with; the end can't be in the
future), say why you need to read them without the concern's details, and tap **Send to an
admin**. You can't ask about yourself or on a closed concern, and only one request for the same
person and concern can wait at a time.

**Answering** (an admin): a red **Answer N requests to read messages** line appears in the
Safeguarding panel on Today (marked
**Important** once the oldest has waited 24 hours, and **Urgent** after 48, or the club's own
times under [Concern clocks and escalation](#concern-clocks-and-escalation)), and
**Concerns** has a **Message access** button. Open the request to see its reference, the concern's
reference and whether it's open, who asked and in which post, whose messages, the dates and why.
You don't need to open the concern. Write your justification (to approve) or your reasons (to
refuse), at least 10 characters, then tap **Approve for 24 hours** or **Refuse**. What you write is
kept with the request for good. You can't answer a request you made, one for your own messages, or
one on a concern about you; nobody sees a request in those cases. If no admin is free to answer (for
example the only other admin is the one it's about, or is stood down), another safeguarding
officer (any Child Safety Officer or Complaints Manager who isn't involved) answers instead. A club with only one admin gets an **Add a second admin** to-do. A second admin is
a backup when the first is away or stood down, and the only person who can verify the first
admin's Working With Children Check or change their date of birth or card details.

**Reading** (the person who asked, for 24 hours from approval): a **Read the messages you were
approved to read** to-do appears. Open the request and tap **Show the messages** to list every
message the member sent or got between the dates: the date, who sent it, who it went to, and
whether the member opened or archived it. Tap a message to read it. It's read only: nothing can be
changed, forwarded or answered, the member's own copy doesn't change, and nobody else, including the
admin who approved it, can read under the request. After 24 hours it closes; ask again if you need
more.

**Who knows**: nobody is told: not the member, not their parents, not the committee. Every list
and every message opened is recorded under **Who read what** on the request, which admins and the
safeguarding officers can see (never the member it's about, or the person the concern is
about). This log is kept apart from the record views parents can read. Requests and their logs are
never removed, so a later audit can follow each one from request to reading.

<img src="user-guide/message-access-ask.png" width="210" alt="Asking to read messages for concern C-0012">
<img src="user-guide/message-access-answer.png" width="210" alt="An admin answering a request with a justification">
<img src="user-guide/message-access-read.png" width="210" alt="Reading the messages under an approved request, with the time left">

### Blocks in chat groups

When the club uses chat groups and a member blocks someone (see [Chat groups](#chat-groups)), the
admins, the Child Safety Officers and the Complaints Managers (and admins [acting in an empty
post](#acting-in-an-empty-post)) get a line in the Safeguarding panel on Today, **Follow up a block
in chat groups**, and a phone
notification that can't be turned off in the app. The notification names nobody. Nobody is told about
a block they're part of, whether they blocked or were blocked.

**Concerns › Blocks in chat groups** lists them, waiting ones first: who blocked whom, with
"(under 18)" beside a child, the day, the group, whether they've since unblocked, and the
follow-up. It never shows the posts; if you need them for a concern, ask through
[Message access](#reading-a-members-messages-for-a-concern). Check in with the member who
blocked (for a child, with their parent too), then write what you did, if you like, and tap **Mark as
followed up**. The to-do goes for everyone once one of you has followed it up, and who did it and
when is kept. A block that's a worry about a child becomes a concern: raise one.

<img src="user-guide/chat-blocks-register.png" width="210" alt="Blocks in chat groups: a block waiting for a follow-up, with a note box">

### Wellbeing flags

A score of 2 or less on any daily check-in question flags the athlete to their coaches. Once a
squad's selections are done, athletes who weren't selected drop out of every coach's check-ins, so
someone else sees every athlete's flags too, selected or not. Admins choose who in
[Club options](#club-options):

| Athlete | Who gets their flags, besides their coaches |
| --- | --- |
| Under 18 | Always the **Child Safety Officer**. With **Under 18s: also include physios** on, also their physios. No other role. |
| 18 or over | Any of the roles the club picks: **Their physios** (the starting choice), the **Child Safety Officer**, the **Team head coach**, the **Team manager**, the **Complaints Manager**, **A committee member** the admin names, and **Admins**. |

"Their physios" are the physios in the athlete's squads and teams, and the **Head Physio**, who
looks after everyone. The team head coach and team manager are those of the athlete's current
team (not their squad; an assistant coach doesn't get them). "Admins" are the admins with a
current check. Everyone picked must be able to act: approved, 18 or over, not stood down, and
with a current check, exemption or application. When nobody picked can act for an athlete (they're
in no team, say, or the physio is stood down or the committee member's check has lapsed), their
flags go to the Child Safety Officer instead.

**A parent never gets their own child's flags**, whatever post or role they hold, and nobody gets
their own. When an athlete's flags should go to the Child Safety Officer and every Child Safety
Officer is that athlete's parent or guardian, they go to the **Complaints Manager**; if they're a
parent too, or nobody holds that post, to the admins with a current check who aren't the
athlete's parent. Nobody else sees flags.

The Child Safety Officer opens **Concerns > Wellbeing flags**, as do the Complaints Manager and
admins when the club sends them flags; a physio opens **Wellbeing flags** at the top of
**Injuries**. A team head coach or manager finds a **Wellbeing flags** card on their **Team** tab,
and a committee member on the **Club** tab, while they have athletes' flags to look at. It lists the last 14 days, one card per athlete, with the day and the
lowest score of each flagged check-in. The four answers and the athlete's note are never shown.
Anyone flagged on 3 days in the last 7 is listed first, and the Safeguarding panel on Today (and a
to-do notification) says
**Look at N athletes flagged 3 times this week** until the run of low scores stops. An athlete under 18 shows
only once a parent or guardian has given consent for check-ins, the same consent their coaches
need, and each time you open the page it's recorded in that child's record views. If you're
worried, talk to the athlete or their parent, or **Raise a concern** from the same page. The page
goes when the club turns off Daily check-ins.

<img src="user-guide/wellbeing-flags.png" width="210" alt="Wellbeing flags: each athlete's flagged days and lowest scores">

### Training load patterns

When the club turns on Training load flags, the Child Safety Officer also has **Concerns >
Training load patterns**. It lists athletes under 18 whose logged training shows a pattern worth a
welfare look:

- more hours of sport than their age, 2 weeks running;
- a load flag alongside 2 or more low check-ins this week;
- a load flag a week ago that no coach has marked as talked about.

You see the pattern and when it started, never their sessions, numbers or coaches' notes. A child
shows once a parent has given consent for check-ins, and each time you open the page it's recorded
in that child's record views. The Safeguarding panel on Today says **Look at N children's training
load** while any are listed. Most patterns are simply a busy few weeks: if you're worried, talk to their coach or
parent, or **Raise a concern** from the same page.

<img src="user-guide/training-load-patterns.png" width="210" alt="Training load patterns for the Child Safety Officer">

### AI connector

**AI connector**, under **Club setup**, lets an admin connect their own AI assistant, such as Claude,
to the club, so they can ask it about the club in their own words ("Who's waiting to join?",
"Whose checks run out this month?") and have it approve adults' join requests once they've checked
them against the club's PlayHQ export. It's a pilot. Committee members who read the reports can
connect an assistant for those reports only (see [Reports for the committee](#reports-for-the-committee));
coaches, managers and athletes can't connect one.

It's off until an admin turns it on, and any admin can turn it off again; an assistant is refused at
once. While it's on, the screen shows the club's **connector address**. Tap **Copy address** and add
it to your assistant as a connector (in Claude: **Settings > Connectors > Add custom connector**).
The assistant then opens a page where you sign in to the club as you do in the app (Google, Apple, or the
email and password your club gave you),
see which assistant is asking and what it can and can't see, and tap **Approve** (or **Deny**). If
the screen says the club isn't ready for assistants yet, the club's database is still being set up
for them: nothing can connect until it is.

The assistant works as you, with your own sign-in, and only through the connector's own questions:

- **It can read** the club overview (counts), adult members by role, squad or team, adults' join
  requests (with the email they signed in with, their PlayHQ email and the date of birth they gave),
  Working With Children Checks to sort out (never a card number), squads and teams, and events in the
  next 14 days (up to 60; never an event's note).
- **It can read the club's reports**, worked out as the app's are: **Working With Children Checks**
  (totals, how many are stood down and the adults to sort out), **Attendance** between two days
  you choose, up to a year (sessions, the share present by squad or team and for whole-club events,
  and absences by reason; counts only, nobody named), **Integrity training** for a season (each
  course's totals and the adults not done), **Medical details checks** (counts only, never the
  details or who) and **Under 18s** (counts only, admins only). Award results, injuries, session
  plans and season KPIs aren't offered. Ask, say, "Give me last month's attendance for the 20 &
  Under team" or "Which adults haven't done integrity training?".
- **It can approve** a waiting join request from an adult asking to be an athlete, guest, coach,
  manager, physio or statistician, with the role, squad or team they asked for and nothing else. It
  asks you first, and it must give the date of birth it found for them in the club's PlayHQ export:
  if that doesn't match the date they gave, nothing is approved. On a match the member is recorded
  as verified against PlayHQ by you, through an AI assistant, and their date of birth as checked.
  Anything else, such as a child, a committee or admin request, or two requests with the same name,
  stays for you to approve in the app (see [Approving members](#approving-members)).
- **It never sees** anything about a member under 18 (children are only counted), messages, chat
  posts, concerns, injuries, documents, medical details, check-ins, selections or record views. It
  can't read the club's tables, change settings or do anything else, even though you could.

**Every use** lists each question an assistant answered, each report it read and each approval, with whose assistant it
was (a committee member's too), when and how many rows it gave, and who turned the connector on or off. Every admin sees the
list; nobody else does. The first 8 show; tap **Show all** for the rest.

<img src="user-guide/ai-connector.png" width="210" alt="AI connector turned on, with what an assistant can do and never sees, and the address to copy">
<img src="user-guide/ai-connector-uses.png" width="210" alt="Every use: each question an admin's assistant asked, an approval, and who turned the connector on">

### Club password

**Club password** sets a password new members must enter to ask to join. It stops strangers who
find the app from sending requests. Approved members never need it. For security it can't be shown
once saved, only replaced or removed, and anyone who gets it wrong five times in a row has to wait
15 minutes before trying again.

<img src="user-guide/club-password.png" width="210" alt="Club password">

### Set up your club

**Set up your club**, first under **Club setup** in the Club tab, lists what a new club needs in the
order it's best done. A new club's first admin is taken there as soon as they enter the setup
code. Each step says what it is and why it matters, shows whether the club has it yet, and opens
the screen that does it. The first step still to do is marked **Next**, a half-done step says
what is missing (for example "Still to name: a Complaints Manager and the governing body"), and
the top says how many are done. Nothing is set on this screen itself, you can do the steps in
any order, and every one can be changed later.

| Step | Ticked when |
| ---- | ----------- |
| 1. **Name, logo and colours** | The club's name and its own logo are saved in **Club brand**. |
| 2. **Time zone and season start** | An admin has chosen the month the season starts in **Club options**. Check the time zone there too: every club starts on Perth. |
| 3. **Features to start with** | The club's settings have been saved once. Turn off what you won't use yet in **Club features**. |
| 4. **Club password** | A club password is set. |
| 5. **Squads and teams** (or **Teams**) | This season has at least one squad or team. |
| 6. **Safeguarding contacts** | A Child Safety Officer, a Complaints Manager and the governing body are named in **Safeguarding**. |
| 7. **A second admin** | The club has two approved admins. Nobody checks their own Working With Children Check or approves their own requests, so one admin isn't enough. |
| 8. **Invite members** | Anyone other than the admins has joined or asked to. |

Pull down to read the club again after doing a step.

<img src="user-guide/club-setup-list.png" width="210" alt="Set up your club: 3 of 8 done, the first three steps ticked and Club password marked Next">

<div style="page-break-before: always"></div>

## 11. Who can see what

| Information             | Who can see it                                                                                                              |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| Your profile and squads | You, the people in your squads and teams (names and positions only), and admins. Your name also shows to anyone choosing who a concern is about if you're a coach, manager, physio, committee member, admin or temporary helper, and on absences you report. The committee and admins see every athlete's name on the whole-club register, attendance histories and absences, every coach's and manager's name under Season KPIs, and the name of everyone who must complete a training course. |
| Preferred name and title | You and admins; your preferred name then shows wherever your name does.                                                 |
| Your picture (an emoji; initials otherwise) | Wherever your name shows beside it: your own Today, and Messages and chat groups for people who get your messages. A member under 18's shows only while the club has turned on **Emoji pictures for under 18s**. |
| Searching the club's members by name or email | Admins only: from the search at the top of their Club tab, and in the Members list. Nobody else can search the club's members, and the Club tab's search only looks through what is in the admin's own tab. |
| To-do notifications     | Only you, on the phones you're signed in on. They name the to-do but never injury details or reviewers' notes. Your on/off choice is yours alone. |
| Message and chat group notifications | Only you, on the phones you're signed in on, and for a child's messages their parents and guardians, about their own copies. They name the sender or the group, never what a message says. Your on/off choices are yours alone. |
| Your own personal tasks | Only you. Not your parents or guardians, coaches, the committee or admins. They can't be shared or sent to anyone. |
| Your daily actions and streaks | Only you, the same as your own tasks. No leaderboards. A reminder goes only to your own phone and says how many are left, never what they are. |
| The user guides         | Anyone: they're on the web, and every person in them is made up. Nobody at the club sees which guide you open, or that you opened one. |
| Video tutorials         | Anyone with the address: they're on the web beside the guides, and every person in them is made up. In the app, every member sees the videos for their own roles and titles, and admins see them all. Nobody at the club sees which video you watch. |
| AI connector and its uses | Admins only: whether it's on, who turned it on or off, and every question an admin's or committee member's AI assistant asked, report it read and approval it made. An assistant sees only what its member could, never anything about a member under 18, messages, concerns, injuries or documents. |
| Captains                | Club captains: every member. A team's captains: the people in it, and admins. Squads have none.                                     |
| Pilot features and pilot squads and teams | Admins only, in Club features. Members just see whether a feature is in their app. |
| Date of birth, Working With Children Check and exemption | You and admins. Committee members with a current check, and the WWC Registration Officer, also read them, for everyone who needs a check, in the Working With Children Checks report; the officer records and checks cards there, never their own. Awards with an age limit use it to decide who can be voted for, without showing it. |
| Date of birth given at Join, and a child's parent or guardian email | You and admins. Admins also see who recorded your checked date of birth and when. |
| How a member was verified | You and admins: the method, and what the admin checked. |
| Guardian link history   | Admins only: every link and unlink, by whom, when and the reason. The child's guardians, and the child from 13, get a message about each change, without the reason. |
| A child's link code     | Only the child, in their own app. Nobody else can read it, admins included. It works once, for 7 days, and a new one stops the old one working. |
| A request to add a child who won't use the app | The parent or guardian who made it, and admins. It's removed once the child is added or the request is turned down or withdrawn. |
| Who entered a child's code | The parent or guardian who entered it, and admins. The child sees the names of parents and guardians who entered their code. |
| Stand-downs             | Admins, and committee members with a current check and the WWC Registration Officer in the Working With Children Checks report (read only). The member sees that their role is paused, not the reason. |
| Screening Unit notices and card validations | Admins, and committee members with a current check in the Working With Children Checks report (read only). The WWC Registration Officer reads the notices and records card validations and registrations; admins record the notices. |
| Cards members send in | The member (their own) and admins. A card counts only once an admin accepts it; the member sees an admin's note if it's sent back. |
| Check applications, receipts and declarations | The member (their own application and declaration, not the receipt) and admins. Committee members with a current check and the WWC Registration Officer read the applications in the Working With Children Checks report, never the receipts. Kept, with the receipt, if the member deletes their account. |
| Volunteer exemptions and declarations | The volunteer (their own) and admins, and committee members with a current check and the WWC Registration Officer in the Working With Children Checks report (read only). Kept under the member's name if they delete their account; the exemption ends that day. |
| Temporary helpers' task, dates and policy acceptance | The volunteer and admins. Temporary helpers see nothing of the club's members, squads, calendar or messages. If a helper deletes their account, their policy acceptance and any exemption declaration are kept under their name; their task and dates go with the account. |
| Concerns                | The Child Safety Officers, the Complaints Managers and admins, never anyone a concern is about when they were named from the list (a concern can name up to 10 people, and none of them sees it), nor the parents and guardians of anyone it names or of whoever raised it, even if they hold a post or are an admin (a concern that only describes someone in words is not hidden from anyone who handles concerns). Whoever raised it sees its status. A hidden name is never shown to them. The traffic-light counts on the Concerns card follow the same rule: counts only, and never a concern about the person looking. Someone a concern was [escalated](#concern-clocks-and-escalation) to by name sees that concern only, while it's open, and each look is kept with it. Escalation never reaches anyone the concern is about, or their parents. |
| Escalation chains and concern times | Admins set them. Each concern's **Escalation** steps are seen by those who handle it. To-dos and pushes about a late concern give its reference only. |
| Requests to read a member's messages, and who read what | The person who asked, admins and the Child Safety Officers and Complaints Managers (including admins [acting in an empty post](#acting-in-an-empty-post), whose requests say "(acting)"), never the member whose messages were asked for, their parents and guardians, or anyone the concern is about or their parents. Approval opens the messages to the person who asked only, for 24 hours. Every list and message opened is logged with the request, apart from the record views parents read. Never removed. |
| A child's parents and guardians on a concern | The Child Safety Officers, the Complaints Managers and admins, on a concern naming that child under 18 (each child's, when it names several): verified parents and guardians only, with their email, never to anyone the concern is about. Each look is kept with the concern for those who handle it, not in the child's record views. |
| Safeguarding contacts   | Everyone signed in, including guests and people waiting for approval.                                                       |
| Committee checks date   | Everyone signed in. Only admins change it, and only to bring it forward; who changed it and when is kept. |
| Messages                | The people they were sent to and the sender. Not admins, unless an admin approved the Child Safety Officer's or Complaints Manager's request to read one member's messages for a concern; then only the person who asked, read only, for 24 hours, with every message opened logged. Archiving moves only the member's own copy, and a sender archiving a message they sent moves it only in their own Inbox, so nobody else's copy changes and nobody is told; messages are never deleted by members. A stood-down member doesn't see the messages they sent, or the ones they got as a coach, manager, physio, committee member or admin. Guardians of athletes under 18 get a copy of every message sent to their athlete, and of every message their athlete sends as a captain. Guests don't get messages; physios get messages sent to the Physio role and to their squads and teams, and whole-club messages only if an admin turns that on. |
| Chat group posts        | The people in the group when it was posted, and the parents and guardians of anyone under 18 in it (a copy naming the child, or, in a whole squad or team group that includes them, the group itself). While an admin has a whole squad or team group turned off, nobody sees it; its posts are kept. Admins don't read groups they aren't in; they see an admin's group's members and post count. Someone who joins later doesn't see earlier posts; someone who leaves keeps theirs, read only. A post a coach hid stays only with its author, the group's coaches and the author's parents, greyed out with who hid it; its text is kept like any message, for an approved message access request or a concern. Who is in a group: adults in it; under 18s don't see the list. |
| Reactions in chat groups | Counts: everyone in the group who sees the post. Who reacted: adults in the group, on the post opened on its own; a member under 18 sees only their own. A parent or guardian sees their own child's reactions on their copy of the post. Not on a hidden post; none in a group with a member under 18 unless the club turns off **Leave out groups with under 18s**. A block hides the blocked member's reactions from the blocker, never from a parent. Kept with the post, and hidden (not deleted) when the club switches reactions off. |
| Photos and files in chat groups | Everyone the post reached: the group's members and, for a child's group, the child's parents on their copy; a hidden post's files only its author, the group's coaches and the author's parents. A safeguarding officer under approved message access sees those the access covers, without saving them. Not admins unless they're in the group. None in a group with a member under 18 unless the club chooses **Adults send** or **Under 18s send too**. Kept with the post and removed with its text at the end of its keep period; hidden (not deleted) when the club switches files off. |
| Pins and mutes in chat groups | Only the member: nobody else, admins included, sees which groups they pinned or muted. Muting stops only that member's notifications for the group; a parent's copy of their child's posts is never muted by the child. |
| Blocks in chat groups   | The member who blocked sees their own in Blocked people; the member blocked isn't told. Admins, the Child Safety Officers and the Complaints Managers see who blocked whom, when, in which group, any unblocking and the follow-up, never the posts, and never a block they're part of. Kept until either member's account is deleted. |
| Read receipts           | The sender. A receipt means the member opened the message: **Mark all read**, **Mark as unread** and archiving change only the member's own inbox, never what the sender sees. A child who doesn't use the app shows as read once one of their parents has read their copy. |
| Answers to a message's question | Who gave which answer, who answered for a child and when: the sender (a captain too) while not stood down, and the squad or team's coaches and managers. Each member sees their own answer; parents and guardians see their child's, who gave it and when. Other members see nothing, or only how many picked each answer if the sender shares the totals. Answers are kept with the message. |
| Survey answers          | Whoever sent the survey. The committee and admins for their own surveys and ones a coach or manager shared with them. A coach or manager's survey to their own squad or team is seen by them while they still coach or manage it, by admins unless it's a quick poll (up to 5 questions with choices or ratings), and by the committee if they shared it. A captain's poll is seen by the captain while they're captain, and by the squad or team's coaches and managers. Named answers show the member's name; parents and guardians of an athlete under 18 also read their child's named answers. Anonymous answers, and name-optional answers given without a name, are kept with no name, no member and no time, so nobody can see who gave them, admins included; their results show only once the survey has closed, or everyone has answered, and at least 3 people have answered. Named results show once 3 people have answered, a club survey's chosen 20%, 50% or 80%, or everyone when everyone must answer; every survey's results show once it closes. Members never see each other's answers. Whoever sees the results can download them as a PDF or spreadsheet, except captains. |
| Survey totals shared with a team | When a coach, manager or captain shares a poll's results with the squad or team: everyone it went to and their parents or guardians, once results show. Only how many picked each choice and average ratings: never names, written answers or who has answered. |
| Who has answered a survey | Named surveys: whoever can see the results sees who hasn't answered yet. Anonymous and name-optional surveys: only how many have answered. Each member sees whether they've answered themselves. |
| Daily check-in answers, notes and training sessions | The athlete, their guardians and their coaches. For an athlete under 18, their coaches only once a parent or guardian consents, and until then their check-ins count in no average. The committee, physios and admins see only group averages of check-in answers, hidden below 3 check-ins (over three days, in Trends), and nothing of training sessions; teammates see none. |
| Training load flags (when turned on) | The athlete (their own flags, gently worded) and their coaches, who also see the numbers and each other's notes. For an athlete under 18, coaches only once a parent or guardian consents to check-ins. Parents and guardians see only that a coach talked with their child, when and what about, never the flags, numbers or note. The Child Safety Officer (or admins acting in the post) sees patterns for under 18s, not numbers or notes. The committee, managers, physios and admins see none. |
| Wellbeing flags | Under 18s' always go to the Child Safety Officer (or, while nobody named can act, admins [acting in the post](#acting-in-an-empty-post)), and to their physios too if the club turns on **Under 18s: also include physios** (never any other role). Adults' go to the roles the club picks: their physios (the starting choice), the Child Safety Officer, the team head coach, the team manager, the Complaints Manager, a named committee member or admins; to the Child Safety Officer when nobody picked can act. Never to the athlete's own parents or guardians: when every Child Safety Officer is the athlete's parent, the Complaints Manager, then admins with a check, get them instead. Every athlete, selected or not: the day and lowest score of each check-in scoring 2 or less in the last 14 days, never the answers or notes. Under 18s only once a parent or guardian consents to check-ins. |
| Injuries and documents | Includes a physio's confirmation, assessment and prognosis, and whether the athlete has seen a physio (with the name and practice of anyone outside the club). For an athlete under 18 whose parents haven't given consent for injuries: only the athlete, their guardians and admins. Otherwise the athlete, their guardians, their coaches, the physios who look after them (the Head Physio and physios in their squad or team), the committee (or only the committee members the club chose under **Injuries are seen by**) and admins. For an athlete under 18, only committee members with a current Working With Children Check or a parent volunteer exemption, and admins unless their own check has been missing or expired for over 30 days. Managers don't see injuries, including ones they log; in the **Team** tab they see only **Injured** or **Cleared** beside a name. A coach, manager or physio who logs an injury sees it only as their role already allows. Whoever takes attendance (coaches, managers, the committee and admins) sees only that an athlete is **Injured** and their expected return date, whatever the consent. In the **Team** tab, a squad or team's coaches and physios see **Injured** or a clearance status beside the names of athletes whose injuries they can already see, and its managers only **Injured** or **Cleared** (for 14 days after clearing); the same marker shows to whoever chooses who is in a team. For an under 18 it waits for a parent's consent for injuries, except for admins. Athletes and parents never see a status beside a name. While a clearance waits for the committee, any committee member or admin who could accept it can share its documents, as can those who can look over HQ's automatic acceptance of it until one has; everyone else views them in the app. HQ's governance checks on a physio's clearance are seen only by the committee members and admins who see that athlete's injuries; everyone else sees only that it was accepted automatically. |
| Rehab exercises, and when they were done | The athlete, an under 18's verified parents and guardians, and the physios who look after the athlete (for an under 18, only once a parent has given consent for injuries). Coaches, the committee and admins see only a line in the injury's history that they're set. Managers and team mates see nothing. Each time a physio opens an under 18's, it's recorded for their parents. Once an athlete has left, the committee members and admins who can open the injury see the exercises, never which days were done. |
| Medical and emergency details | The athlete; an under 18's verified parents and guardians, who keep them (an athlete 18 or over keeps their own); and the coaches, managers and physios of the athlete's current squads and teams (the Head Physio for every athlete), for an under 18 only once a parent or guardian has given consent for injuries and health information. Not admins or the committee. Each view by a coach, manager or physio is recorded, and the athlete 18 or over, or an under 18's parents and guardians, see who and when. Checked once a year by whoever keeps them; admins see who has checked and when, but not the details. Removed when nobody has checked them for the club's chosen time (Record keeping), and deleted with the athlete's account. |
| Who opened injury documents | The athlete, their guardians and admins: every view and share, by whom, their role and when, and each photo consent. |
| Who has viewed a child's records | For an athlete under 18: their verified parents or guardians (until the athlete turns 18) and admins. Lists every time someone other than the athlete or their guardians opened the athlete's injuries, injury documents, check-ins, game goals, season KPIs, test results, named survey answers, selection assessment (and a selector's summary of them) or member record, and every time an admin built a selection audit report, or opened the list of signed summaries, for a round they are in. Opening a child's records is recorded whoever you are; nobody can switch it off or delete entries by hand, and old entries are removed only under the club's Record keeping settings. |
| Selections: observations and summaries | The selectors of the athlete's round, while each is approved, not stood down and holds a current check. They read every observation, its ratings and evidence. A selector's summary is theirs alone until they sign it; they see the other selectors' signed summaries of that athlete once their own is signed, and can then save the completed sheet as a PDF. A selector never sees or writes anything about themselves or an athlete they are a parent or guardian of. The head coach of the squad or team, or an admin, can reopen a signed summary, and every reopening is kept. The athlete and their parents never see an observation. Other committee members, managers, physios and other coaches see none of it. |
| Selections: the round | An athlete in an open round, and the verified parents of one under 18, see its phase and round number, its criteria, the name of the criteria set and the dates the club chooses to share, never a count or who the selectors are. The selectors also see the round's description, if an admin wrote one, and for each athlete two attendance counts (sessions held in the round and sessions marked at, never an absence or its reason). A selector who can assess an athlete also sees that athlete's own stats from recorded games, and their checked test results, from the days of the round (no lifts for an under 18, no body weight). A round keeps the athletes who were in it when they leave the squad, for the same people to read. |
| Selections: what is shared with the athlete | The head coach of the round's squad or team writes the feedback (never for their own child), and it is theirs alone while a draft. They can also release chosen parts of their own signed summary: the steps for the criteria groups they pick, strengths, development priorities and, only if ticked, comments and recommendation; never an observation, evidence or another selector's summary. Once shared, the athlete and the verified parents and guardians of one under 18 read it at the same moment, in open and closed rounds, until the head coach takes it back or, for a summary, reopens it. The round's selectors read it too, and its auditors see what was released. Nobody can reply. Admins see whose was shared, when, by whom, which parts and whether it was read, never what it says. |
| Selections: internal notes | Kept by a selector beside the criteria in their summary. Read by that selector, by the other selectors once they have signed their own, and by the round's auditors. Admins see only one count per round. Never read by the athlete or parents, never released and never in the PDF. |
| Selections: a proposed squad or team | The round's head coach and the admins, as names and places, until an admin confirms it. The round's other selectors once they have signed for every athlete, and its auditors, each never their own child. Whether each selector agrees, and why not, is read by the head coach and the auditors; admins and the committee get how many. Why the head coach decided something no other selector recommended is read by the head coach and the auditors only; the committee gets how many times. |
| Selections: the auditors | Committee members with a current check, chosen for the round by an admin and never one of its selectors. They read everything in the round and change nothing, never their own child's, and each opening of an under 18's is in their record views. What they write when they sign the round off names no athlete. Admins and the round's auditors read it, and it goes in the report an admin shares with the committee. |
| Selections: what admins see | The criteria sets and each set's history, the rounds, the selectors and the counts, and who has signed which summaries and when. They build the Selection audit report (counts and dates, never a rating, evidence, recommendation or criterion), and the season's Selection register and report for the committee (counts, dates and the names of selectors and auditors; no athlete named). An admin reads an assessment or a summary only if they are one of that round's selectors. |
| Selections: club tablets | Admins, and the round's auditors: which guest had a tablet, which admin started it, when, how it ended and how many summaries were signed on it. Never what was written, or anyone's PIN. The tablet itself opens that one round, as that guest, and nothing else. |
| Consents for a child    | The athlete, their parents or guardians and admins, with every consent given and withdrawn. Only a verified parent or guardian can give or withdraw one. FirstPass Studio sees only whether an athlete of a streamed game may be named with their own stats. |
| Club milestones | Only once an admin approves each one, while the club has Milestones on. An adult's: every approved member with a role (not guests, temporary helpers or Studio on its own), unless they left the wall. A child's (under 18): the same people, only with a verified parent's yes, by first name and last initial. Members under 18 see the same wall as adults. What HQ counted, the year a member started and their games before HQ: admins only. Nobody can like, share or reply. |
| Tests and personal bests | While the club has Tests and records on: the athlete, their current coaches (with a current check, not stood down) and admins; for an athlete under 18, their verified parents and guardians too; and, while the club uses Selections, the selectors of a round the athlete is in, for checked results from the days of the round only, never their own child's. Never teammates, other athletes, managers, physios or the committee, and nothing is ranked. No body weight is taken or shown; an adult's lift may carry a ratio for body weight, seen like the result. A coach's or admin's opening of an under 18's tests is in their record views. Kept like game goals under Record keeping. |
| Club records | While the club has Club records and Tests and records on: approved members 18 or over with a role (not guests, temporary helpers or Studio on its own). Never members under 18, and nobody under 18 is on them. One holder for each record, by initial and surname, and no body weight. Kept with the holder's name when their result or account goes. |
| Club policies           | Everyone signed in, including people asking to join.                                                                        |
| App version and build   | Everyone, signed in or not: it's the app's own version, not anything about you or the club. |
| Code of conduct acceptances | The member, their parents or guardians and admins: each season's acceptance, who accepted it, when, the words and the policy version. Kept under the member's name if they delete their account. |
| Game goals and reflections | The athlete, their guardians and their coaches. Only the athlete and their coaches set goals, and only the athlete reflects; guardians just read them. The committee, managers, physios and admins don't see them. |
| The game day card: the coaches' line, kit and final score | The team's athletes, their parents and guardians, and its coaches, managers and physios, on the day of the game, while **Game day card** is on. Admins see the score and kit, never the coaches' line. The score is PlayHQ's, or the one the team's coach, manager or an admin added, with their name. Nobody outside the team sees it. |
| Birthday cards and the 9 am birthday notification | The member whose birthday it is, on their own Today and phone; for a member under 18, their verified parents or guardians too, by first name. Only on the day, while **Celebration cards** is on. Nobody else is told, neither gives a date of birth or an age, and a parent's notification leaves out the child's name. |
| An athlete's own stats from a recorded game | The athlete's current coaches only, on the played game's goals page, once the recording is finished. Only that athlete's own figures: time on court and positions, shooting, feeds, gains, turnovers, rebounds and Net Points. Not the athlete, their parents or guardians, team mates, other parents, managers, physios, statisticians, the committee or admins. Nothing is shown when a team mate has the same name. The figures are worked out when the page opens and aren't stored with the goals. |
| The list of recorded games | Admins only, under **Club > Season > Games**: each game's teams, round, status, who recorded it and how many events it holds. No stats and no athletes. |
| Season KPIs, progress and reviews | An athlete's: the athlete, their coaches in that squad or team, their parents or guardians (read only, until 18) and admins (read only). Not teammates, the committee or physios. A coach's or manager's: them, the committee and admins, and an assistant coach's head coach. Only those who set KPIs change them, record results and write reviews; the person records progress, confirms reviews and adds their own view. A coach's or manager's KPIs and reviews are kept under their name if they delete their account, and stay on the admin report. |
| Community hours | An athlete's hours and logs: the athlete, their verified parents or guardians (until 18, who can also log for them), the committee (with a current check) and admins, who approve them. Their coaches and managers see totals only, never what the hours were for. Not teammates, physios, guests or statisticians. Nobody approves their own hours or their own child's. Hours an admin adds or takes away by hand, with the reason and the admin's name: the same people as the logs; only admins adjust, never their own or their own child's. The season report (totals for each athlete and counts for each opportunity): the committee (with a current check) and admins. A reminder an admin sends: a to-do for each athlete with hours left and an under 18's verified parents; nobody sees who else was reminded. When an admin gives community hours to coaches or managers too, a coach's or manager's own hours and logs are seen the same way: by them, the committee and admins, never by other coaches or managers. Logs go with the member's account when it's deleted. |
| Community opportunities and sign-ups | The opportunities: everyone with Community hours, with a count of places taken and of people waiting. Who signed up and who is on the waiting list: the committee (with a current check), admins, and the club adult named on that opportunity while their check is current. An athlete sees only their own sign-up or turn on the waiting list, and a verified parent or guardian their child's (until 18). A place shows on the calendar only of the athlete, their verified parents and the club adult named on it. Not teammates, other parents, physios, or coaches and managers who aren't named. Someone running an opportunity outside the club gets nothing from the app. Nobody confirms that they or their own child came. |
| Tour rosters | A touring team's roster (each job, the day and who has it): the team's coaches, managers and physios, everyone on the tour (less athletes marked Not touring, plus athletes brought in), their parents and guardians, and admins. Only the team's managers set it up and give jobs out; the head coach and admins bring athletes in. Nobody writes anything on a job. |
| Playing up | Who is brought in for a PlayHQ game and their games played up: admins, the game's head coach and the head coaches of the athletes' own teams. Athletes and parents see a brought-in athlete as part of the team like anyone else. Admins set each competition's moves and confirm games played. Admins and committee members with a current check read the Playing up report of every ask and answer. |
| Live game stats         | Admins and statisticians (while their statistician role isn't paused for a check): every game the club records. The coaches and managers of the game's squad or team, and of the squad a team belongs to, see the team's games at every stage and who has opened each, and the stats once they open the game in FirstPass Vision, without a pair code (a shadow statistician still pairs with the code in Vantage). Members with the Studio role (while not stood down), through FirstPass Studio: games with a PlayHQ game that are live or finished, their setup, the recorded stats and the athletes of the game's squad or team, never a shadow statistician's stats, pair codes or who paired. The same people can save a game's report or its video markers file from Vision or Vantage, and coaches and managers see their team's season so far in Vision, with PlayHQ's score and shooting for games nobody recorded. At a venue streaming with FirstPass Studio, a statistician's tablet that someone at the Studio Mac has allowed can also send the game's stats to Studio over the venue link; it shows nobody anything they couldn't already see. Athletes, guardians, physios and the committee don't see any of it; an athlete's own figures after the game show only to their coaches, and to the selectors of a selection round the game was played in (see the row above and Selection assessments). |
| Team goals              | The team's athletes, their guardians and its coaches (while their check is current and they aren't stood down). Only its coaches set and review them. Athletes and coaches in the team can comment; guardians read the comments. Team goals stay with the team: managers and physios placed in it, the committee and admins don't see them or the comments. An admin who also coaches the team, or is the parent of one of its athletes, sees them as that coach or parent. |
| Integrity training courses | The committee and admins see every course and who it's set for. Each member sees the courses set for them, and parents and guardians their child's. |
| Integrity training certificates | The member, their parents or guardians, the committee and admins. Coaches, managers and physios don't see them. Certificates can't be changed or removed once sent. |
| Attendance records      | The committee and admins see every session. Coaches and managers see their own groups' sessions, whole-club sessions and any they took themselves, while their check is current and they aren't stood down. An athlete sees their own marks, and their parents or guardians see them until the athlete turns 18; neither sees other athletes on the register. |
| What's changed for a child | Their parents or guardians (until the child turns 18) and admins: adults joining or leaving the child's squads and teams, the child's own group changes, guardian links, consents and shared injury documents. A stand-down shows only as the adult leaving. |
| Session plans           | The coach or admin who added the plan (while their check is current and they aren't stood down), and admins. The people the author shares it with: the other coaches of its squad or team, its athletes and the parents and guardians of those under 18, and coaches of other groups chosen by name. Read only: nobody can reply or react. Only the author and admins change it; only admins delete it. Managers, physios and the committee don't see plans unless they also coach. |
| Reported absences       | The athlete, their parents or guardians, the coaches and managers of the athlete's squads and teams, the committee and admins, with the reason and details. Physios don't see them. The Attendance report, for admins and committee members with a current check, shows both. |
| Absence reasons         | Every approved member sees the list. Only admins switch reasons off or add them.                                             |
| Calendars               | Admins see every calendar and its link. Members see a calendar, and its link, only if an admin shared it with everyone in the club, one of their usable roles, a safeguarding post they can act in, or one of their squads or teams. Temporary helpers see none. |
| Committee calendar      | Committee members (and anyone else the admin shared it with) and admins.                                                    |
| Events on a calendar kept in the app | Whoever the calendar is shown to, and admins. Only admins add, change, cancel or remove them. |
| Suggested events        | Only the person who suggested it and admins, until an admin adds it to the calendar. A declined suggestion and the admin's reason: only the person who suggested it (and admins, in the database). Coaches, managers and committee members suggest, for a calendar they see that takes suggestions; a role paused for a lapsed check or a stand-down can't. Athletes, parents and guardians, physios, statisticians, guests and temporary helpers can't suggest. |
| A calendar's phone link | Off unless an admin turns it on, and only for a calendar kept in the app and shown to everyone in the club. Only admins see, copy, reset or turn off the link. Anyone who has the link sees each event's name, time, place and whether it's cancelled, without signing in; never notes, who added an event, or suggestions. |
| Squad and team events added in the app | The squad's or team's athletes, their parents and guardians, its coaches, managers and physios, and admins. An event kept to coaches and managers: that squad's or team's coaches and managers, and admins. Only its coaches and managers, and admins, add, change, cancel or remove them. A role paused for a lapsed check or a stand-down sees and adds none. Temporary helpers and guests see none. |
| Award votes             | Only the voter sees their own ballot. Nobody, admins included, can see who someone voted for. Who cast each vote is removed after the club's keep period (1 year recommended). |
| Award nominations       | Admins: how many nominations each person got and the reasons adults gave, never who nominated whom. Each member sees only their own nominations. Who made each nomination is removed with who cast each vote. |
| Awards and their settings | Admins, and committee members who read the Award results report. Voters see only the votes open to them and who they can vote for, while voting is open. |
| Award results           | Admins: standings and how many people have voted, and once voting closes, how many votes each nominee got at each place. Committee members with a current check read the same results once voting closes. |
| Policy register         | The committee and admins, when the club turns the registers on. A policy's owner also sees the policies they own. Only admins add, change or remove policies; the owner or an admin records a review. |
| Conflict-of-interest declarations | The member (their own), the committee and admins, when the club turns the registers on. Coaches, athletes and parents don't see anyone else's. Only the member declares; admins can correct an entry, and the register shows they did. |
| Reports and their PDFs  | Admins read every report. Committee members with a current check, a check application in force or a volunteer exemption read the Working With Children Checks, Medical details checks, Integrity training, Attendance, Award results and Playing up reports, read only; never Under 18s and their guardians, Injuries, Session plans or Season KPIs, and none if they're exempted with a reason or have no check yet. A saved PDF is a copy outside the app, so whoever it's shared with can read it. |
| Match fixtures          | The members of each squad or team, statisticians and admins.                                                                |
| How long records are kept | Admins: the keep periods, whether old records are removed, who last changed them, and when the nightly removal last ran or where it stopped. |
| Club name, colours and logo | Every signed-in member. The logo file is public so it can show before sign-in. Only admins can change them.            |
| The club's time zone    | Every signed-in member's app uses it for "today". Only admins change it, in Club options.                                   |
| Other clubs' members and records | Nobody in this club. Each club's members, messages, injuries and documents are kept in that club's own database, which other clubs can't reach. |

When someone leaves, their injury records are visible only to the committee and admins. Once an
admin switches on **Remove old records**, they go after the club's period for cleared injuries (7
years recommended), counted from when the athlete left, and
check-ins (with training sessions and training load reviews), game goals, athletes' season KPIs from archived seasons, attendance, session plans and
training certificates go after 1 year, message text after 3 years (7 years when a child sent or
received it), record views after 7 years, the files of a cleared injury 1 year after
clearance and the injury 7 years after, medical and emergency details nobody has checked for 2 years, safeguarding records 30 years after they end, who voted
for whom in awards after 1 year and awards with their results after 10 years, unless the club
chooses other periods (see [Record keeping](#record-keeping)). Join requests then go 90 days after they're turned down or left unanswered, and temporary
helpers with no other role a year after their last day. Deleting a member keeps the club's safeguarding records about them for their own periods.
Concerns are never removed, and nothing about a member a concern names is removed while it names
them.

<div style="page-break-before: always"></div>

## 12. Child safety and safeguarding

Children are the club's first responsibility. This section brings together everything the app does
to keep them safe, for parents, young people, coaches and volunteers, committees and boards, and
the sport's governing body. The details are in each role's section.

### Raising a concern

Anyone signed in can raise a concern, and can hide their name (see [Raising a
concern](#raising-a-concern)). **Raise a concern** is at the top of every tab, so it is one tap
away wherever a member is, and it is also under **Safety** in Me & Help, on the one screen people
have before they're approved, on the check-in screen, and on any injury or message. The club's
safeguarding contacts and the helplines are listed under **Safety** in Me & Help too, without
opening the form. It goes to the
club's Child Safety Officers, Complaints Managers and admins, never to anyone it's about when
they were named from the list (a concern can name up to 10 people), and never to their parents
or guardians, or to the parents of the young person who raised it, even when a parent is the
Child Safety Officer or an admin. The club's other contacts handle it. A reported message is copied into the concern by the club's
database, from the message itself, so it can't be altered on the way and survives the message
being removed later. Those handling a concern can name anyone in the club as who it's about,
children included, while the form members use to raise one lists only adults with club roles. A
**Call 000** button is at the top of every step of the form, and Kids Helpline, the Safe Sport Hotline, the
club's safeguarding contacts and the governing body's are one tap under it, so the question a
worried child or parent came to answer is on the first screen; the governing body's number must be a real phone number (an email address can't be saved
there) and is shown spaced so it's easy to read and call. Every concern and every step taken is kept in the [concerns
register](#the-concerns-register), which prints as a PDF. Each concern has a short reference, such
as C-0007, so it can be named without its details. A concern about a child shows those
handling it the child's verified parents and guardians, so they reach the right parent. Who looked
is kept with the concern, not in the child's record views, so a parent the concern may be about
is never tipped off. The Child Safety Officer, Complaints Manager and WWC Registration Officer
each see their post as a title on their own **Today**, so they always know the post is theirs
and while they can act in it. A post is never left empty: while nobody named in it can act, each
admin with a current check acts in it with its full powers, marked "(acting)" on
**Today**, in the contacts members see and on any request to read messages they make, until the club
names someone (see [Acting in an empty post](#acting-in-an-empty-post)).

No concern can sit untouched. Each has a clock: nothing recorded within 24 hours chases the post
that leads it (the Child Safety Officer for a child's safety), a child's concern not referred or
explained within 48 hours is marked Urgent, and an open concern with no step for 7 days is
Important, then Urgent at 14. An Urgent concern then goes, one step at a time, along the club's
escalation chain and finally to the admins, never to anyone named in it and never round in a
loop. Every step reached or passed over is kept with the concern, and anyone it reaches by name
sees only that concern, with each look recorded. Requests to read messages and injury clearances
waiting to be signed off are marked Important, then Urgent, the same way. The club sets the times
(see [Concern clocks and escalation](#concern-clocks-and-escalation)).

### Who counts as a child

Everyone gives their date of birth when they ask to join. It's never taken on trust: an admin
checks it against PlayHQ or ID and records it, and the app keeps who recorded it and when. An
athlete can't be approved without a checked date of birth, so a missed field can never approve a
child as an adult. A child also gives a parent's or guardian's email, and while they wait they're
shown a link code to give that parent or guardian and who they can talk to.

Every age and every check is worked out on the same day: the club's, which starts at midnight in
the time zone an admin chooses in [Club options](#club-options). So a child becomes an adult in
the app at midnight on their 18th birthday club time, a Working With Children Check that ends
today still counts until midnight club time, and the app and the club's database never disagree
by a day because a phone is set to another zone or it's late in the evening.

### Who can become an admin

Admins see and decide the most about children, so the app never lets anyone ask for the role.
An admin grants it to another member. The one exception is a brand-new club, which has nobody to
grant it: FirstPass gives the person setting the club up a one-time setup code (see [Setting up a
new club](#setting-up-a-new-club)). The club's own database checks it. It works once, runs out
after 7 days, locks out guessing after five wrong tries in an hour, and can't be made or used
once the club has an admin, so a code that leaks later can never add an admin to a running club.

### Nobody under 13 signs in

Children under 13 hold no account in FirstPass HQ this year. Apple's sign-in isn't open to under
13s, and the app stores' rules for apps used by young children don't fit an app whose only ways in
are Google and Apple sign-in, so both stores are told the app is for people aged 13 and over.

- **At join.** A date of birth under 13 is turned away, whatever role is asked for, and the club
  saves nothing from the request: no name, date of birth or parent's email. The club's own
  database makes the check, after the club password, so it can't be stepped around. The form
  stays, so a parent who typed their child's date by mistake can enter their own, and links to
  **Delete account** so a child can remove the sign-in they made.
- **At approval.** An admin can't approve anyone the date they gave or the date the admin checked
  makes under 13; the app tells them to decline the request.
- **Dates can be typed falsely**, so the second check is the one approval already has: an admin
  checks every athlete's date of birth against PlayHQ or ID before approving them.
- **Nobody already approved is removed, but nobody under 13 uses the app.** If an admin finds an
  approved athlete is under 13, their app is locked until their 13th birthday, whoever is linked
  to them, by the club's database. Their parents still see their records and the club's messages
  to them. A person can join from their 13th birthday.

Athletes under 13 can still be in the club's records through a parent, with no sign-in of their
own (see [Children who don't use the app](#children-who-dont-use-the-app)).

### A child who gave an older age

A child giving an older age to join is a red flag, and the app treats it as one. When an admin
checks a member's date of birth and finds them under 18, or under 13, though the date they gave or
had said otherwise:

- **They're locked at once,** by the club's database: until a verified parent or guardian is
  linked, or under 13 until their 13th birthday whoever is linked. Their screen says their club
  checked their date of birth.
- **Every admin and Child Safety Officer is told straight away** in a **Club safeguarding**
  message, with the date they gave, their real age, who corrected it and what to do: contact their
  parent or guardian, check who has been in touch with them through the club, and raise a concern
  if anything worries you. Parents already linked are told when it locks their child until 13. The
  club keeps every such correction, with who made it and when.
- **A parent's email is asked for,** so the club can reach the family.
- **Nothing they did is lost or hidden from their parents.** Once a parent is linked, they get a
  copy of every message and chat post the child sent or received, from before the correction too.
  An adult's block on them stops counting.
- **An account can't quietly become a parent's.** If the account turns out to be a parent's, an
  admin must verify again who uses it before it becomes a parent or guardian account.

### Children who don't use the app

A child under 18 with no phone, or who won't use the app, can be added by an admin with no sign-in
of their own, so their parent can give consent, report absences and injuries, and answer surveys
for them. Every protection for children still applies, and:

- **Only an admin adds one, only for a verified parent.** A parent asks; an admin verifies the
  parent and checks the child's details against PlayHQ before adding the child. The child is linked
  to that parent in the same step, so they're never without a verified parent. Nobody claims a
  child: there's no code to guess, and an admin can't add their own child.
- **The child can't sign in.** Their record has no email and no Google or Apple sign-in, and
  sign-in is blocked on the record itself by the club's database. Nobody can take it over.
- **Under 13s may be added this way**, because they never sign in. The join rule still turns away
  anyone under 13 who signs in.
- **They're only ever an athlete.** The club's database refuses any other role for them.
- **Their parents are copied on everything,** as for any child. Read receipts show the child as
  read once a parent has read their copy. A parent can answer a survey for them, marked as
  answered by that parent; other parents can't.
- **If their last parent goes,** by being unlinked or deleting their account, the child stays in
  the club's records and their teams, and every admin is told in Messages and on their
  to-do list. Nobody can report their absences or injuries, give consent or answer surveys
  for them until an admin links another verified parent from the child's page in Members: there's
  no app to lock and no link code. A parent deleting their account is warned about this first,
  naming the child.
- **When they get their own account,** usually once they're 13 and have a phone, they join the
  club in the app as usual, with the same date of birth, and see a link code. Their parent enters
  that code in **Your children** and picks **Sam's new account** under **Whose code is it?**. The
  new sign-in moves onto the child's record at once: their squads, teams, records and parents stay
  as they were, they sign in again, and admins, the parents and the child are told in Messages. A
  date of birth that doesn't match is refused; an admin can check it. From then the parent reads
  their child's groups rather than posting for them.

  <img src="user-guide/no-app-child-account.png" width="210" alt="Your children, with Whose code is it? and the child's new account picked">

- **At 18** their parents' access ends, as for any child, and they join with their own account if
  they want to keep using the app.

### Locked until a parent or guardian is linked

An athlete under 18 can't use the app until a verified parent or guardian is linked to them. The
lock is kept by the club's database, not just the app's screens, so a locked child can't read or
change any club information however they try: no squads or teams, calendar, messages, surveys,
check-ins, logged training, medical details, injuries, goals or attendance. Until then they see only their link code, the club's
safeguarding contacts and helplines, **Raise a concern**, and how to sign out or delete their
account. Coaches, managers, admins and parents still see the child on registers and rosters as
before.

- **The parent links with the child's code.** The child shares a 6-letter code from their app. It
  works once, for 7 days; a new code stops the old one, and five wrong codes in an hour stop a
  parent trying for a while, so codes can't be guessed. Entering a code only asks to be linked.
- **An admin checks every link.** The admin verifies who the parent is and approves them, or links
  an approved, verified parent from the child's page. Only then does the child's app open. An admin
  can't link themselves to a child.
- **The admin sees it before approving.** A child's join request lists its checks above
  **Approve**: the date of birth the child gave, to check against PlayHQ or ID, and that their app
  stays locked until a verified parent or guardian is linked, with who has entered their code so
  far. A parent's request can't be approved until they're verified and one of their children is.
- **It locks again if the last parent goes.** If a child's last verified parent or guardian is
  unlinked, loses access or deletes their account, the child is locked again with a new code, and
  every admin gets a **Club safeguarding** message.
- **It opens at 18.** On their 18th birthday a child no longer needs a parent or guardian linked.
- **Under 13, it stays locked until their 13th birthday,** even with a parent linked (see [Nobody
  under 13 signs in](#nobody-under-13-signs-in)), and their screen says so.
- **Parents follow their children.** A linked parent or guardian joins and leaves their child's
  squads and teams with them, so they see the same calendar and people. Athletes approved before
dates of birth were needed show under **Needs checking** until an admin adds one.

<img src="user-guide/join-under-18.png" width="210" alt="Step 3 for an athlete under 18, Your squad: the squad and a parent or guardian's email">
<img src="user-guide/member-date-checked.png" width="210" alt="An admin checking the date of birth a child gave, on the Checks tab of the child's request">
<img src="user-guide/locked-child.png" width="210" alt="An approved athlete under 18 with no verified parent or guardian linked yet: only their link code, who can help and the links to leave">

### Injury documents and photos

Netball's image rules ask for a parent's consent before a club keeps a photo of a child, and for
images to stay inside the club. So for athletes under 18:

- **Proof is the letter, not the injury.** The athlete or their guardian attaches the physio's or
  doctor's letter or report, as a PDF or a photo of the letter. Before a photo is sent, whoever adds
  it switches on **This is a photo of the letter or report, not of the injury**. That confirmation
  is kept with the photo, with their name and when, and shown under the document. A photo without
  it is refused, including one renamed to look like a PDF.
- **Photos of injuries only with consent.** If an admin allows them under Safeguarding, a verified
  parent or guardian can choose **The injury** and add one after switching on **I consent**. The
  consent is kept with the photo and shown with the document. Athletes under 18 can never add one.
- **Every view is recorded.** A document can only be opened after the app records who is opening
  it, their role and when. The athlete, their parents or guardians and admins see the list under
  each document.
- **Sharing is limited.** Only a committee member or admin who could accept a clearance can share its documents,
  while it's waiting for them, and each share is recorded in the same list.
- **Documents don't stay forever.** Once the club removes old records, a cleared injury's letters,
  reports and photos are removed 1 year after clearance (or the club's chosen period: 90 days or
  3 years). The record that they were added, checked and viewed stays (see
  [Record keeping](#record-keeping)).
- **Physios see only their own athletes.** A physio sees the injuries of the athletes in their own
  squads and teams. Only the Head Physio sees every athlete; a physio in no squad or team sees none
  until an admin places them.
- **A squad's list of people gives nothing away.** The people in a squad or team are listed by
  name and position, with no photos and no profile pages. The squad or team's coaches and physios
  see **Injured** or a clearance status beside an athlete whose injury they can already open, and
  its managers only **Injured**, or **Cleared** for 14 days after clearing, with nothing about the
  injury itself; athletes and parents never see a status beside anyone's name, and teammates never
  learn that someone is injured from the app. A child whose parents haven't given consent for
  injuries has no status shown to coaches, managers or physios either.
- **A clearance can't wait unseen.** If an athlete asks to be cleared and nobody can endorse it
  (their squad's phase is complete, and the club has no Head Physio and no physio in their squad or
  team), every admin's to-do list says so until an admin names a Head Physio or places a physio.
  Admins still can't endorse it themselves, and nobody's access to the injury changes.

Athletes who are 18 or over attach a PDF or a photo, and see who opened their documents too.

Nobody checks themselves: an admin can't verify themselves, record their own date of birth or
Working With Children Check, or add or remove their own roles, and another admin must do it. An
admin sends their own card in for another admin to check, and their own card is never on their own
to-do list, only on the other admins'.

<img src="user-guide/injury-letter-photo.png" width="210" alt="An athlete under 18 confirming a photo shows the physio's letter">
<img src="user-guide/injury-photo-consent.png" width="210" alt="A guardian choosing The injury and confirming consent before adding a photo">

### Injuries, concussion and return to play

- **Parents hear about an injury straight away.** When a coach, manager or physio logs an injury
  at training or a game, the athlete and their parents or guardians get a to-do until they open it,
  and it shows under **What's changed** with who logged it. Logging an injury gives the person who
  logged it no extra access: a manager never sees injury records, and an under 18's injury still
  shows to their coaches and physios only once a parent has consented.
- **Switching Injuries off pauses, never loses, an injury.** If an admin turns Injuries off, every
  injury and clearance is kept exactly where it was and picks up from there when it's turned back
  on; the admin is shown how many are open before saving. Registers keep showing that a child is
  injured and when they're expected back, so nobody takes a child with restrictions for granted.
  Consent for injuries and health information is still asked, because it covers medical and
  emergency details too.
- **Physios write their own updates.** A physio who looks after the athlete adds updates directly,
  labelled with their role, so the record is the physio's own words. The athlete or a parent or
  guardian asks for clearance, or the athlete's physio clears them without being asked. A physio's
  clearance takes effect at once, so coaches and registers stop treating the child as injured. It
  is then accepted for the record: by HQ, only when fixed governance checks all pass (the physio is
  the child's own physio with a current Working With Children Check, the proof is the letter or
  report and never a photo of the injury, and a parent has given consent for injuries; never after
  a concussion), and otherwise by a committee member cleared to work with children. Screened
  committee members and admins see each check and can send HQ's acceptance back until one of them
  has looked it over. No AI is involved.
- **A physio confirms each injury.** The athlete's physio at the club confirms a new injury from
  their own assessment, with optional notes and when they expect the athlete back, and the injury
  shows who and when. For an under 18 this
  waits, like every other look at the injury, for a parent's consent for injuries. Whether the
  athlete has seen a physio, and the name and practice of anyone outside the club, are kept with
  the injury, seen by the same people and removed with it.
- **A concussion pathway.** A suspected concussion follows
  [Netball Australia's concussion policy](https://netball.com.au/news/update-netball-australias-concussion-protocols): if in doubt, sit them
  out; no clearance can be asked for until 21 days after the injury (12 for an elite program, if the
  club chooses); clearance needs a doctor's clearance, confirmed by whoever sends it; and only a
  physio can endorse it. Only a physio can say it isn't a concussion. See [Concussion](#concussion).
- **Physio-only clearances, if the club wants.** An admin can turn on **Only physios endorse
  clearances**, so no coach signs off a return to play. A clearance that nobody can endorse shows
  on every admin's to-do list.
- **Rehab exercises stay between a child, their parents and their physios.** When a club turns on
  **Rehab exercises** (off to start), only a physio who looks after the child, with a parent's
  consent for injuries, can set them, and parents see everything set and ticked. Coaches, the committee and admins see only that exercises are
  set. Nobody can write to the child through them: no comments, replies, photos or sharing. A notification never
  says it's about rehab or an injury. There are no streaks, scores or warnings for a day not
  done, every screen says to stop if it hurts more than usual, and they stop by themselves at the review date or when
  the child is cleared. Exercises from a physio outside the club are marked as added by the family, not checked.
- **Only screened committee members handle children's injuries.** A committee member sees an under
  18's injuries, and accepts or sends back their clearances, only with a current Working With
  Children Check or a parent volunteer exemption. A committee member exempted for another reason,
  such as a treasurer who never works with children, or one with no check before the club's
  **Committee checks required from** date, sees adults' injuries only.
- **Fewer people see injuries, if the club wants.** An admin can choose which committee members see
  injuries and sign off returns to play, such as the president and whoever looks after player
  welfare. The rest of the committee then sees no injury at all, adult or child.
- **Admins lose children's injuries when their check lapses.** An admin keeps every admin power
  when their check expires, so the club is never locked out, but 30 days after it expired, or after
  the committee checks date if none is recorded, they stop seeing under 18s' injuries and
  accepting their clearances until a check, an application or a parent volunteer exemption is
  recorded. An exemption with a reason doesn't count.
- **A child's injuries stay protected after they leave.** When a child's account is deleted,
  their injury records are kept for the club's period, and their date of birth is kept with them.
  The same rules still apply: only screened committee members and admins with a current check see
  them, and coaches and physios don't. If the app can't tell how old a departed athlete was, it
  treats them as under 18.

### For parents and guardians

- **You're verified before you're linked.** An admin checks you against the club's registration,
  by sighting ID, or with a code shown on your phone, before linking you to your child, and the
  app keeps how and what they checked.
- **Guardians are adults.** Someone under 18, by date of birth or because an admin marked them
  under 18, can't be made a parent or guardian.
- **You're told when another guardian is added or removed.** You get a message naming the guardian
  and the admin who made the change, and every link and unlink is kept. An admin who is also your
  child's parent can't change who your child's guardians are.
- **Your child's app stays locked until you're linked.** Every athlete under 18 needs a date of
  birth checked by an admin, and their app stays locked until an admin links at least one verified
  parent or guardian to them. Your child gives your email when they ask to join and shares a link
  code with you; you enter it, and an admin checks who you are before linking you (see [Locked
  until a parent or guardian is linked](#locked-until-a-parent-or-guardian-is-linked)).
- **You see what your child sees.** You get a copy of every message sent to your child, and of every
  message your child sends as a captain, and each copy names the child it's for. If the club uses
  chat groups, you also get a copy of every post in your child's groups, your child's own posts
  included. If an admin turns on a group for your child's whole squad or team, you're in it and
  read it there instead (unless the admin leaves parents out); you post in it only for a child of
  yours under 18 with no account of their own, while a coach is in it. Your child's groups stay hidden from them until a verified parent or guardian is
  linked, and when you're linked you get a copy of every message and group post they were sent or
  wrote before then, each naming your child. If the club lets children react to posts (it's off unless an admin chooses it),
  you see your child's reaction when you open your copy. You can read their daily check-ins and notes, their game
  goals, their season KPIs and reviews, and their injuries, and whether they were at each session.
  If the club uses Community hours, you see your child's hours and logs and can log hours for them,
  and your child has no place on a community opportunity until you say yes.
- **You're told when something changes.** A new coach, manager or physio in your child's group,
  your child moving group, a guardian linked or unlinked, a consent changing or an injury document
  shared out of the app all show under **What's changed**, with anything new since you last looked
  picked out at the top (see [What's changed for your child](#whats-changed-for-your-child)).
- **You see every survey your child is sent.** You get a copy naming your child, and you can read
  your child's answers to a named survey. Nobody, including you, can read anonymous answers (see
  [Your child's surveys](#your-childs-surveys)).
- **You read what the coaches share with your child.** Any session plan a coach shares with your
  child's squad or team, you can read too (see [Your child's session plans](#your-childs-session-plans)).
- **Your child's phone isn't woken at night.** Notifications about to-dos, session plans,
  messages and chat group posts aren't sent between 8 pm and 7 am club time, to children or to
  adults. Anything sent late is there to read straight away, and its notification arrives at 7 am.
- **Your child isn't told they're approved until you're linked.** A child waiting to join gets
  no notifications. Their **You're approved** notification comes only once a verified parent or
  guardian is linked and the app opens up for them (see [Wait for approval](#wait-for-approval)).
- **You're told when your child gets a message, always.** Your phone gets a notification for your copy
  of each message sent to your child, naming your child, as soon as your child's does. Neither
  notification shows what the message says, so nothing private shows on a locked phone (see
  [Message and chat group notifications](#message-and-chat-group-notifications)). Your child gets
  no notifications from chat groups until a verified parent or guardian is linked, and a block,
  mute or switch your child changes never stops yours. Turning off your own **Messages** or **Chat
  group posts** doesn't stop your copies either.
- **Safety notifications can't be turned off.** Your child's injuries, medical details, wellbeing,
  concerns and the consents you're asked for always come, to everyone who should act on them. Your
  child chooses their own other notifications, such as events and birthdays, and you choose yours
  (see [Choosing your notifications](#choosing-your-notifications)).
- **The club keeps an eye on training load, calmly.** If the club uses Training load flags, a
  coach gets a prompt to check in when your child's logged training stands out, and you see a card
  once they have, never alarming numbers (see [Your child's training load](#your-childs-training-load)).
- **You can tell the club your child will be away**, so an absence you didn't report stands out
  (see [Your child's attendance](#your-childs-attendance)).
- **Your child's own game stats are for their coaches.** After a game recorded in FirstPass
  Vantage, your child's own figures show beside their game goals to their current coaches. If the
  club uses Selections, the selectors of your child's selection round see
  the same figures for games played during the round, with a list of what your child did and
  when in the game (their own moments only, no video), and only while they are a selector for that round with
  a current check; a selector who is your child's parent or guardian doesn't. Nobody else sees
  them: not your child or you in the app, and not other families, team
  mates, managers, physios, the committee or admins who aren't selectors in it. There is no ranking or comparison with other
  athletes. A coach or selector opening them is on the list of who has viewed your child's records.
- **Your child's stats go on a stream only if you agree.** When the club streams its games with
  FirstPass Studio, your child is named with their own game stats only once you've given consent
  for **Stats on live streams**; otherwise the stream shows team totals. You can withdraw it at any
  time, and every change is kept (see [Giving consent](#giving-consent)). The consent counts only
  while your child has at least one verified parent or guardian, so if every guardian leaves the
  club or loses verification, the stream goes back to team totals straight away. You're asked only
  while the club has Live streams on.
- **Consent follows what the club uses, and is never cancelled behind your back.** You're asked
  about check-ins only while the club uses Daily check-ins for your child. If the club turns it off
  before you answer, the question goes; if it's turned back on, you're asked again only if you
  never gave consent. A consent you gave is kept and still counts when the feature returns, and you
  can withdraw it at any time, even while the feature is off.
- **Consent in plain words.** Each consent says in a sentence or two who would see what, with the
  full wording one tap under it, so you can read it in a minute and still know exactly what you're
  agreeing to. Nothing changes until you tap **Save**, and every answer is kept.
- **Nothing is shared without your consent.** Your child's check-ins and injuries are seen by
  their coaches, physios and the committee members cleared to work with children only after you consent in the app (see [Giving
  consent](#giving-consent)). Low check-in scores (the day and lowest score, never the answers or
  note) also go to the club's Child Safety Officer, and to your child's physios if the club ticks
  **Under 18s: also include physios**, and until then none of them can endorse, accept or send back your
  child's clearance. The one exception is the attendance register: whoever takes
  attendance sees that your child is injured and when they're expected back, and nothing else, so
  they know to expect your child at training to support the team. You can withdraw it at any time, and every change is kept.
- **You and your child agree how to behave.** If the club asks for it in the app, each season you
  go through the club's code of
  conduct with your child and accept it for both of you (see [The code of conduct for your
  child](#the-code-of-conduct-for-your-child)).
- **Your access ends at 18.** Guardian access ends on your child's 18th birthday.
- **You keep your child's medical and emergency details.** Emergency contacts, allergies,
  conditions, medications and an action plan, written by you. Their coaches, managers and physios
  read them only once you've given consent for injuries and health information; admins and the
  committee never do. Every time one of them opens them it's recorded, and you see who and when.
  You're reminded to check they're still right once a year, and admins can see who has checked
  without seeing the details. Details nobody checks for the club's chosen time are removed.
- **Injury photos need your consent.** Injury proof for under 18s is the letter or report, as a PDF
  or a photo confirmed to show the letter. Only if the club allows it can you, as a verified
  guardian, add a photo of your child's injury, and only after confirming your consent, which is
  kept with the photo. If the club removes old records, letters and photos go soon after your
  child is cleared, and the record of who saw them stays.
- **You see who has viewed your child's records.** Every time a coach, physio, committee member,
  admin or safeguarding contact opens your child's injuries, injury documents, check-ins, game goals,
  season KPIs, selection assessment or member record, the app records who, their role, what and when, and you can read the list (see
  [Who has viewed your child's records](#who-has-viewed-your-childs-records)).
- **What selectors write stays with the selectors.** If the club uses them, what selectors
  write about your child during a selection phase is read only by that round's selectors and its
  auditors, each of whom holds a current check. Auditors are committee members an admin chooses
  for the round; they read and change nothing, never see their own child's, and each time one
  opens your child's assessment it shows in your child's record views. A guest selector may use one of the club's
  tablets, which opens only that round, with a PIN, and the same rules hold there. A selector who is your child's parent or guardian can't read or add to
  your child's assessment. There are no scores or rankings, and your child's check-ins, training
  load and injuries never show there; selectors see only how many of the round's sessions your
  child was marked at, never why one was missed, and your child's own stats from games played
  and results from any fitness tests a coach recorded during the round (never a lift or body weight).
  If your child leaves the squad after a cut, the same selectors can still finish and share how they
  went; nobody new sees anything. At the end of the round each selector writes
  and signs their own summary of your child without seeing the others', and a signed one can't be
  quietly changed: reopening it is recorded. Admins see only counts in an audit report. You
  and your child see the round's criteria and the dates the club shares under **Selection**. The
  head coach can also share feedback with your child there (what went well and what to work on):
  you read it at the same moment your child can, nobody can reply to it in the app, and the club
  keeps a record of when it was shared and first read. The head coach can add parts of their
  own signed summary of your child the same way. Your phone and your child's are told at the same
  time, saying only that there is something new in Selections, and the app reminds the coach to talk
  to your child first. Nothing else a selector wrote is shown to
  athletes or parents. If the club removes old records, a round and everything written in it goes a year
  after it ends unless the club chose longer.
- **Milestones need your yes.** If the club celebrates milestones, your child's show on the club's
  milestones wall only once you say yes on their consent screen, by first name and last initial
  (never their surname), and only while a verified parent or guardian is linked. You can take the
  yes back at any time and they disappear at once. Nothing to like, share
  or reply to, no photos and no notifications (see [Club milestones](#club-milestones)).
- **Tests are your child's own.** If the club uses tests, you see your child's goals, personal
  bests and results, which their coaches record. Nobody else sees them but their coaches,
  admins and, if your child is in a selection round, its selectors (only results from the days of the round).
  Nothing is ranked or compared with teammates, and no lifts are recorded for a child, and
  HQ keeps nobody's body weight (see [Tests and personal
  bests](#tests-and-personal-bests)). Club records are for adults only: your child is never on
  them and doesn't see them (see [Club records](#club-records)).

### For children and young people

- **Nobody can message you privately.** There are no direct messages and no replies. Messages go to
  whole squads, teams or roles, and your parents or guardians get a copy. If the club uses chat
  groups, you can post in your own squad's or team's groups, such as your team's coaches and
  captains, only while a coach is in the group; your parents or guardians get a copy of every post,
  yours too, and the coaches can hide any post (you still see your own, greyed out). Your groups stay hidden until a verified parent
  or guardian is linked to you. Groups an admin sets up are read only for you. A message can ask a
  question with answers to tap, but there's nothing to type, your teammates never see what you
  picked, and your parents or guardians see your answer and can give it for you.
- **No photos of you.** Nobody has a photo as their picture. If your club turns on **Emoji
  pictures for under 18s**, you can pick an emoji from a set list to show beside your name, and tapping it opens nothing (see [Your picture](#your-picture)).
- **Milestones need a parent's yes.** If the club celebrates milestones, yours show on the club's
  wall only with a parent's yes, with your first name and the first letter of your surname. You see
  the same wall as everyone, and nobody can like, comment or reply.
- **Your tests are just yours.** If the club uses tests, only you, your parents, your coaches and
  admins see your results. Nothing is ranked and you never see anyone else's, and club records are
  for adults only.
- **Award nominations are names only.** If an award asks for nominations, you tap who you
  nominate, with nothing to type, and nobody sees who you nominated. Only admins see who was
  nominated, and a score card you fill in is as secret as any vote.
- **Session plans are read only.** Plans your coaches share can't be replied to, liked or passed
  on, and your parents or guardians can read them too.
- **The game day card is one way.** On game day the coaches' line to the team can't be replied
  to, reacted to or commented on, and your parents or guardians see the same card. It shows only
  your own team's game, and only to the team and its families (see [The game day
  card](#the-game-day-card)).
- **Your birthday is yours.** If the club uses celebration cards, only you and your verified parents
  or guardians see a card or get a notification on your birthday. Your coaches, team mates and other members aren't told,
  and it never says how old you are (see [Celebration cards](#celebration-cards)).
- **No notifications at night.** The app doesn't send notifications to your phone between 8 pm
  and 7 am, for your to-dos, a session plan a coach shares late, a message or a group post.
  Anything from the night arrives at 7 am. Notifications never show what a message says.
- **You choose your own notifications.** In **Notifications** you can turn off any kind but the
  safety ones, and only for your own phone (see [Choosing your
  notifications](#choosing-your-notifications)).
- **Your training sessions stay private.** Only you, your coaches and your parents or guardians
  see them. If the club uses Training load flags and you have a big week, your coach may check in
  with you: it's not a warning, just a chance to talk. There's no leaderboard or team total.
- **Your season KPIs stay with your coaches and your family.** If your coaches set you KPIs, only
  you, your coaches, your parents or guardians and the club's admins see them. Your teammates
  don't, and there's nothing to like or share.
- **Your community hours aren't a competition.** If the club uses Community hours, only you, your
  parents or guardians, the committee and the club's admins see what you logged. Your coaches and
  managers see your totals. Your teammates see nothing, and there's no leaderboard. When you sign up
  to a community opportunity, others see how many places are taken, never your name.
- **Anonymous surveys really are anonymous.** Nothing in the app links an anonymous answer to you,
  and nobody can reply to it. If something is worrying you, tell a coach or parent, or raise a
  concern. Surveys come only from the committee, admins, your own coaches and managers, and polls
  from your own captains. Other members never see your answers, and your parents or guardians see
  every survey you're sent. Captains' polls only have choices to pick from, so nobody writes to you
  through them. When a coach or captain shares a poll's results with your team, the team sees only
  the totals, never who picked what.
- **Your own tasks are just for you.** Tasks you add to your to-do list are private reminders:
  nobody else can see them, and they can't be shared, liked or sent to anyone. If your club uses
  **Daily streaks**, your streaks are just for you too: no leaderboards, nobody is told when you
  miss a day, one missed day a week is forgiven, you can tap **Won't do** on a day
  you can't or don't want to, and you can pause whenever you need a rest. A
  reminder comes once in the morning unless you choose the afternoon or both, only if something is
  still to do. It never says you missed a day, and you can turn it off.
- **Your game stats stay with your coaches and selectors.** After a recorded game only your
  coaches see your own figures, beside your goals, and, during a selection round, the selectors on
  its selectors, who can also see what you did and when in the game. Team mates never see yours, you never see theirs, and nothing ranks
  you against anyone.
- **You're told who sees what you write**: on the check-in, on injury reports, on game goals and
  when you join. Your team's goals and what you say about them stay with your team: your coaches,
  your team mates and their parents see them, and the club's admins and committee don't. Your coaches see your check-ins and injuries once a parent or guardian agrees.
- **You're told who your guardians are.** From 13, you get the same message as your parents when a
  parent or guardian is added or removed.
- **Your parent or guardian joins too.** When you ask to join, you give your date of birth and a
  parent's or guardian's email. Then you get a link code to share with them. Until a club admin
  links a parent or guardian to you, the app shows only your code and who you can talk to if
  anything worries you. Only give your code to your parent or guardian.
- **You can tell someone safely.** The check-in screen has a link, **Something worrying you? Tell
  the club safely**, that reaches the club's Child Safety Officer, its welfare contact for
  athletes. A line such as "I'd like to talk to someone" is enough, and you can hide your name.
  Kids Helpline (1800 55 1800) is free, any time.
- **Everyone can agree to the same code of conduct**, coaches and parents included, every season,
  covering training, games and online, when the club asks for it in the app.
- **No photos of your injuries.** Attach your physio's or doctor's letter instead, as a PDF or a
  photo of the letter. Only a verified parent or guardian can add a photo of the injury itself,
  with their consent recorded, and only if the club allows it. You can see everyone who has
  opened it.
- **Your medical details are for your safety.** Your parents keep your emergency contacts,
  allergies and action plan until you're 18, and you can read them. Only your coaches, managers and
  physios see them, and only with your parents' consent. Your parents check they're still right
  once a year.

### For coaches, managers, physios and volunteers

- **Chat groups with children are yours to lead.** An under 18 can post in your squad's or team's
  groups, including a whole squad or team group an admin turned on, only while you (or another of
  its coaches) are in the group with a cleared check and not stood down, and their parents or
  guardians see every post. A coach whose check has lapsed and who is also a parent in the squad
  is just a parent in its groups until the check is renewed: they read but don't post or hide
  posts, and children there can't post on their account. The same goes in a group an admin sets
  up, even one that names you. Keep it about the team, and swipe to hide a post that isn't
  right: it goes from everyone but its author, the coaches and the author's parents, and the club
  keeps the text. Raise anything worrying as a concern
  (see [Chat groups](#chat-groups)). Reactions stay out of any group with a child in it unless an
  admin switches off **Leave out groups with under 18s**; a post you hide loses its reactions too.
  Photos and files are off in any group with a child in it unless an admin chooses **Adults send**
  or **Under 18s send too**; a post you hide takes its photos and files with it.
- **Selections are for the selectors and the round's auditors.** If the club uses them, you read and write an
  athlete's assessment only while you're a selector for that selection round, approved, not stood down
  and holding a current check, and never for an athlete you're a parent or guardian of. Opening an
  under 18's assessment or your summary of them is recorded in their record views. Your summary
  stays yours alone until you sign it, and you see the other selectors' only after that. The PDF of
  a completed sheet holds a child's assessment: keep it with the selectors. Write what you saw, never a score, and
  raise any worry about a child's safety as a concern, not as an observation. Feedback the head
  coach shares with an athlete under 18 is read by their verified parents and guardians too, can't
  be replied to, and each sharing and taking back is kept. Talk to the athlete before you share: their
  phone and their parents' then say only that there's something new (see [Selections](#selections)).
- **A check before you start.** Coaches, managers and physios need a current Working With Children
  Check before they can use their role, and committee members, admins and statisticians need one or
  an exemption with a reason (a statistician who only records opens games, for example). An admin
  can approve a coach, manager, physio, statistician or committee member before their card is
  recorded, so nobody types a made-up card to get them in: until a card, an application or an
  exemption is recorded they are treated as missing a check. A coach, manager or physio can't use
  that role or see any child's records through it; committee and statistician roles pause from the
  club's checks dates and never count as cleared; and the person, the admins' to-do list and the
  Working With Children Checks report all show the check as missing. A new admin and a temporary
  helper still need their check or exemption before they're approved. An admin validates the card, online or by
  sighting it, at least once a year and whenever it's renewed, and registers the holder with
  the Screening Unit (the state government department), under the club or its association, so whoever registered them hears if the card's status changes. The app walks the
  admin through it in four steps (the card, checking it, registering them, confirm), each saying
  what is needed, and records nothing until the last one (see [Checking a
  card](#checking-a-card)). Whether someone needs a card at all is chosen the same way: short
  steps list only the rules that can apply to someone in their roles (a card, a lodged
  application, a volunteer exemption, or exempt with a reason), each saying who it is for, so
  an exemption isn't given to someone it can't cover (see [Which rule
  applies](#which-rule-applies)). Nobody chooses their own.
- **Applied, and waiting for the card.** In WA someone who has applied for a check, new or a
  renewal, can work while it's assessed, with the receipt, unless they've had a negative or
  interim negative notice, been charged with or convicted of a Class 1 offence as an adult, or
  withdrawn it. An admin records the application and the receipt, the person accepts a
  declaration saying so, and an admin confirms with the Screening Unit every 30 days that it's
  still being assessed. Without that it lapses after 90 days and the role pauses. A Screening Unit
  notice stops it at once, and recording the card ends it (see [Checks applied
  for](#checks-applied-for)).
- **Parent and under-18 volunteers.** In WA a parent volunteering at their child's club, or a
  volunteer under 18, is exempt instead and accepts a declaration in the app (see [Volunteer
  exemptions](#volunteer-exemptions)). The exemption ends by itself when the child or volunteer
  turns 18. A parent's exemption doesn't cover overnight camps or trips, and the app doesn't mark
  events as overnight, so the club makes sure a parent volunteer has a check before a tour.
- **Your role pauses the day after your check expires**, and comes back when an admin records the
  renewed check. You add the renewed card yourself from **Today**, and it counts only once
  an admin has checked it with the Screening Unit and accepted it, which records their validation
  at the same time (see [Sending in your own check](#sending-in-your-own-check)). While it's paused the database closes your groups' rosters, calendars, fixtures,
  attendance, plans, team goals and the athletes' comments on them; they aren't only hidden on the
  screen. Messages sent to you as a coach, manager or physio
  (to your squads and teams, or to your role) are closed at the database too while your check has
  lapsed or you're stood down, with no notifications of them; club messages and your copies as a
  parent still reach you, and the rest come back once your check is renewed. Admins are
  reminded 60 days ahead, and 60 days before a parent or under-18 exemption ends.
- **Helping for a day still needs a check.** WA has no exemption for a few hours or a day, and
  being supervised by a cardholder doesn't count. Someone helping briefly joins as a **Temporary
  helper**: they can't be approved until they've accepted the club's code of conduct and
  safeguarding policy and a check or an accepted exemption covers every day they help, and they see
  nothing else in the app (see [Temporary helpers](#temporary-helpers)).
- **The code of conduct, every season.** If the club asks for it in the app, every coach,
  manager, physio, committee member and admin accepts the club's code of conduct once a season, and the club can add Sport Integrity
  Australia's Child Safeguarding in Sport Induction to integrity training in one tap.
- **A record of what was coached.** Session plans, written before or after each session, show
  what each squad or team did and who ran it (see [Session plans](#session-plans)). Photos are of
  the plan, not of athletes.
- **Opening a child's records is recorded.** If your role lets you open an under 18's injuries,
  injury documents, check-ins, game goals, season KPIs or medical and emergency details, the app records it when you do, and their verified parents
  and guardians can see who looked and when. Opening an adult athlete's medical and emergency
  details is recorded too, and they see it.
- **Visitors from outside WA.** The short-term visitor exemption (two weeks from arrival) and the
  national event or tour exemption (up to 30 days at the event) each record their dates, end by
  themselves, and can be used only once between them in any 12 months; the app refuses a second.

### For committees, boards and admins

> **Get legal advice on the Privacy Act.** A club with a turnover of $3 million or less is usually
> exempt, but keeping injury records, physio updates and medical letters may make the club a
> "health service provider", and then the Act applies to that information whatever the club's
> size. Ask a lawyer whether it applies to your club. Until you have an answer, treat injury
> records as covered by the Act. The app is built to the Act's standards either way, and the
> reasons are in the [privacy and social media
> assessment](security/privacy-and-social-media-assessment-2026-10-13.md).

- **AI assistants never see children.** When an admin turns on the [AI connector](#ai-connector),
  an admin's own AI assistant can read a few lists about the club's adults and approve adults' join
  requests that match the club's PlayHQ export. A member under 18 is only ever counted: no name,
  date of birth, parent, request or anything else about a child goes to an assistant, and neither do
  messages, concerns, injuries or documents for anyone. Admins can connect one, and committee
  members with a current check can connect one for four reports (children only counted, attendance
  and medical details checks counts only); every use is listed for every admin, and any admin can
  turn it off at once.
- **Remove access shuts the inbox too.** From the moment an admin removes someone's access they
  read no message, chat group post, photo or file, ones they sent included, and can't see who read
  or answered their messages. Nothing is deleted: give them access again and it's all back.
- **Naming someone in a chat group doesn't get round a check.** A person an admin names in a group
  is out of it while they're stood down, and a coach or manager named there is in it only while
  their Working with Children Check is cleared, the same as in every other group. Only coaches with
  a cleared check who aren't stood down let children post, or hide posts.
- **Team goals stay with the team.** A team's goals for a game, and the comments its athletes
  (children included) write on them, are read by the team's athletes, its coaches with a current
  check and the athletes' parents or guardians. Admins and the committee don't read them, in the
  app or in the database, unless they are also that team's coach or an athlete's parent.
- **Selections: admins audit, selectors assess.** When the club turns them on, only an
  admin can make someone a selector for a selection round, the person must be an approved adult coach,
  admin or guest with a current check, and every change to a round's selectors is kept with who made it and
  when. Only the selectors, and the round's auditors (committee members with a current check an admin
  chooses, read only, never a selector in the same round), read what is written about an athlete; neither can open
  their own child's assessment, and every auditor opening of an under 18's is in their record views; and a stood-down member or one whose check lapses loses access at once.
  Admins who aren't selectors in the round see counts only, and the **Selection audit report** shows how the
  work was done (who wrote how much, about whom, when, and with or without evidence) without a
  rating, a line of evidence, a recommendation or a criterion's name. At the end of a round each
  selector signs their own summary of each athlete before seeing anyone else's; a signed summary is
  locked, only the head coach or an admin can reopen it, and each reopening is kept with who did
  it. Only a selector who has signed can save an athlete's completed sheet as a PDF, and admins
  see who signed and when, never what. There are no scores or rankings, and nothing
  from check-ins, training load or injuries shows there. The selectors see an athlete's own game
  stats for games played during the round, and nobody else gains them. Opening a child's assessment or a summary
  of them, building an audit report, and opening the list of signed summaries all go in that
  child's record views. A
  child in a round, and their verified parents, are shown the criteria, the dates you
  choose to share, and feedback only when the head coach shares it: the child's verified parents
  read that feedback at the same moment, a draft is never shown, the head coach can't write it
  for their own child, and there is nothing for a child to answer, send or comment on. You see
  who was given feedback, when, by whom and whether it was read, never the words. The head coach
  can also share parts of their own signed summary with a child: the child's verified parents
  read it at the same moment, their phones say only that there is something new in Selections, it never holds an observation, evidence or another selector's
  words, nothing can be answered, and taking it back or reopening the summary hides it at once;
  every sharing is kept, and you see when and which parts, never the words. Selectors may keep
  internal notes about a child beside the criteria in their summary: the selectors (once each has
  signed) and the round's auditors read them, they are never shown to the child or their parents
  in the app, and they are kept and removed with the round like the rest of the
  assessment; each opening of a child's assessment is already in their record views. Attendance reaches the selectors as two counts, never an absence or its reason.
  Rounds are removed under Record keeping a year after they end unless you choose longer, and
  stay while a concern names anyone assessed in them (see
  [Selections](#selections-for-admins)).
- **An athlete's game stats stay with their coaches and selectors.** Stats recorded on game day are about
  children. In HQ an athlete's own figures from a finished game show only to their current
  coaches, beside the game's goals, and, when you use Selections, to the selectors you
  make selectors for a round the game was played in, on the athlete's assessment; the athlete, their parents or guardians and team mates don't
  see them. A selector also sees that athlete's own moments in the game (what they did, the quarter and the time on the clock), with no video and nobody else named. The app's server checks who is asking each time and sends only that one athlete's
  figures and moments, and a lapsed or stood-down coach or selector gets none. A selector sees figures only for games between the
  round's first and last day, never for their own child, and loses them when taken off the round. Admins
  see which games were recorded (**Club > Season > Games**), not the stats.
- **Copies of game stats that leave the app.** A game report saved or printed from FirstPass
  Vision, and a video markers file saved from Vision or Vantage, name players beside their stats.
  Only someone who can already see that game can make one, and each carries a line saying it is
  for the coaching team. Once saved it is an ordinary file the apps can no longer protect, so
  treat it like a team sheet: keep it within the coaching team and don't post it. The season so
  far in Vision shows only to the team's coaches and managers, statisticians and admins, and
  can't be saved as a file. For a game nobody recorded it reads the score and your own team's
  shooting from PlayHQ, where the public can already see them: the app's server checks who is
  asking each time, sends only your team's side, leaves out any player PlayHQ hides from the
  public, and keeps nothing.
- **Game stats on a venue's network.** At a venue streaming with FirstPass Studio, a
  statistician's tablet can also send a game's stats straight to the Studio Mac (the venue link).
  They cross the venue's network only over an encrypted link, a person at the Studio Mac allows
  each tablet and can remove it, and an allowed tablet reaches that game's stats and nothing
  else. The link carries athletes' ids, not names, and Studio still names an athlete under 18 on
  a stream only with a parent's or guardian's consent.
- **Stand-downs.** An admin can stand someone down straight away, for example on an interim
  negative notice from the Working with Children Screening Unit. Their coach, manager, physio,
  committee, admin, statistician, Studio and temporary helper roles stop and they leave the squads and teams they lead. A
  statistician stood down in the middle of a game can't save another stat to it. They no longer
  see attendance they took, their session plans, the messages they sent or the messages they got in
  those roles. Every stand-down is
  kept (see [Changing or removing members](#changing-or-removing-members)).
- **Streams read only what they show.** FirstPass Studio signs in to the club with the Studio role,
  given by an admin to a named person, and reads only the stats of live and finished PlayHQ games
  and their line-ups, never members' details, injuries, practice games or a shadow statistician's
  stats. An admin can stand the person down or remove the role to cut Studio off at once. Children
  are named with their own stats only with a parent's consent, and only while they still have a
  verified parent or guardian (see [Studio](#studio)).
- **Turning a feature off pauses it.** Switching a feature off in Club features (or Chat groups in
  Club setup › Chat groups) deletes and
  cancels nothing: injuries, clearances and consents stay as they were and carry on when it's
  switched back on, and registers keep showing which children are injured. Parents' consent
  questions follow the switches: an unanswered check-in or stream question goes when its feature is
  off and comes back only for parents who never gave it (see [Club features](#club-features)).
- **Committee checks have a deadline.** Committee members approved before checks were needed
  keep their role without one only until the club's committee checks date. From that day their
  committee role pauses unless a check is recorded, an application they've lodged is in force, or
  an admin exempts them with a reason. Admins
  can bring the date forward but never push it back. Statisticians, who often sit courtside at
  junior games, have their own date that works the same way; from it, their role pauses in HQ and
  in Vantage without a check, an application, a volunteer exemption or an exemption with a reason.
- **Only screened committee members read the reports.** Committee members read the Working With
  Children Checks, Medical details checks, Integrity training, Attendance, Award results and
  Playing up reports only while they have a current check, a check application in force or a volunteer
  exemption, and aren't stood down. A committee member exempted with a reason, or still without a
  check before the committee checks date, reads none of them. The reports are read only, give no
  email addresses or check receipts, and the reports about under 18s' guardians, injuries, session
  plans and Season KPIs stay with admins.
- **Community hours stay between an athlete and the committee.** When the club uses Community
  hours, an under 18's logs are seen by the child, their verified parents, the committee members
  with a current check and admins. Coaches and managers see totals only, teammates nothing, and
  there's no leaderboard, photos or comments. Nobody approves their own child's hours, and an
  admin can't adjust their own child's hours by hand: another admin does, with a reason the child
  and their parents can read. A reminder
  to log hours is sent only when an admin chooses to; a child's verified parents get it too, and
  nobody sees who else was reminded.
- **Tour rosters are jobs, not a chat.** When the club uses Tours, a child sees their team's
  roster and accepts, does or hands back the jobs their manager gives them, with no comments,
  replies or anything to write. A child's verified parents see the roster too, with their child's
  jobs marked, and get a copy of every tour to-do their child gets. Only the touring team, its
  parents and admins see a roster, and parents are never given jobs. A child brought into another
  team for a tour keeps every protection there (team chat groups only with a coach in them,
  parents copied), and the place ends by itself after the tour. The same goes for a child brought
  in to play up for one game: the place lasts that game's day only.
- **A parent says yes before a child has a place on a community opportunity.** A member under 18
  can only ask to sign up: no place is held until a verified parent or guardian says yes, and
  nobody at the club can say yes for them. The same goes for a full opportunity's waiting list: a
  child joins it only on a parent's yes, which covers the place if one opens, and is passed over
  while an opportunity run outside the club names no club adult. A child's place shows on the
  calendar of the child and their verified parents only. An opportunity run by someone outside the club takes
  under 18s only while it names a club adult, 18 or over, with a current Working With Children
  Check, who will be there; the app gives the organiser no names or details. Who signed up is read
  only by the committee members with a current check, admins and that named adult; everyone else
  sees a count. There are no comments, photos or messages on an opportunity, and nobody confirms
  that their own child came.
- **Policies stay current, and conflicts are declared.** When the club uses the registers, each
  policy, the child safeguarding policy included, has an owner who gets a to-do 30 days before
  its review date, and the committee sees which reviews are overdue. Every committee member and
  coach declares any conflict of interest each season, such as a child in a team they select,
  and the committee sees who still has to (see [Policy and conflict
  registers](#policy-and-conflict-registers)).
- **Admins are screened too.** Admins can read every child's records, so they need a current
  check (or an application being assessed), or an exemption with a reason that another admin records; nobody exempts themselves. An
  admin's role doesn't pause when the check expires, so the club can't be locked out of its own
  app, but it stays on every admin's to-do list until renewed, and an admin can be stood down. After
  30 days without one they stop seeing under 18s' injuries.
- **Safeguarding contacts.** Name a Child Safety Officer and a Complaints Manager (a larger club
  can name up to 5 of each, and nobody can be both), each an adult with a current check, a check
  application in force or a volunteer exemption, whatever their role, guests included but not
  temporary helpers (an exemption with a reason doesn't count;
  an officer whose check lapses loses the register until it's renewed, and the to-do to name one
  comes back once nobody in the post can act), and add the governing body's contacts and the
  club's policy (see [Safeguarding contacts](#safeguarding-contacts)). Name a WWC Registration
  Officer (up to 5) to keep the club's check records.
- **Calendars are need to know.** Training times and venues tell someone where children will be,
  so each calendar is shown only to the roles, safeguarding posts, squads and teams an admin
  chooses, and a new one to nobody but admins until they choose (see [Calendars](#calendars)).
  Temporary helpers see none, and a role paused for a lapsed check or a stand-down stops showing
  its calendars.
- **Events coaches add stay inside the squad or team.** An event a coach or manager adds in the
  app is seen only by that squad's or team's own members, their parents and guardians, and admins,
  never the whole club, and the database enforces it. Members only read events: there are no
  replies or comments. Every event records who added it, who last changed it and who cancelled it.
- **Suggested events are checked by an admin first.** Only coaches, managers and committee
  members can suggest an event for a club calendar, never athletes, parents or guests, and a role
  paused for a lapsed check or a stand-down can't. Nobody but admins and the person who suggested
  it sees a suggestion until an admin adds it, so no event reaches children or their families
  without an admin's yes. A decline carries one reason from the admin to that adult and can't be
  answered: there are no replies or comments. Every event records who suggested it and who
  answered.
- **A calendar's phone link is off unless an admin turns it on.** It exists only for a calendar
  already shown to everyone in the club, never one kept to a squad, a team or a role, so it can't
  reveal where one group of children trains. Whoever holds the link sees only each event's name,
  time and place, never a person's name, a note or a suggestion. Only admins can see or copy it,
  the app tells them to send it only to members, and **Reset link** or **Turn off** stops it at
  once if it reaches someone it shouldn't (see [Calendars](#calendars)).
- **Screening Unit notices.** Record every notice in steps, from the Club tab or the member's
  page: who it's about, what it says, when it arrived and what the club did, then a screen that
  says what recording will do. An interim negative notice, negative notice, interstate decision
  or cancelled card stands them down at once, from their coach, manager, physio, committee, admin,
  statistician, Studio and temporary helper roles, and stays on your to-do list until you record
  telling the governing body in writing.
- **Check-ins are only ever averages.** The committee, physios and admins never see who checked in
  or any one athlete's answers, only a group's average scores, and only once at least 3 athletes in
  the group have checked in. The one exception is below. The training sessions athletes log beside
  their check-ins follow the same rules, and nobody but their coaches and parents sees them, not
  even as an average.
- **The Child Safety Officer sees repeated low check-ins.** A low score flags an athlete to their
  coaches, but athletes who aren't selected drop out of every coach's check-ins. So the Child
  Safety Officer always sees every child's flags (except their own child's, which go to the
  Complaints Manager, or admins, when no other Child Safety Officer can take them), the day and lowest score only, never answers or
  notes, and gets a to-do when the same child is flagged on 3 days in 7. An admin can't take a
  child's flags away from the Child Safety Officer; they can only add the physios who look after
  the child, by ticking **Under 18s: also include physios** in Club options. No other role gets a child's
  flags, whoever the club picks for adults. Adults' flags
  go to their physios unless the club picks other roles (see [Wellbeing flags](#wellbeing-flags)).
  A child's flags show only with the parent's consent for check-ins, which says who sees them,
  and every look, by anyone, is recorded in the child's record views.
- **Training load prompts a conversation, never a decision.** When the club turns on Training load
  flags, coaches get prompts from the sessions athletes log, each linked to the published study it
  rests on: a jump on the last 4 weeks (Gabbett 2016, from adult professional athletes), more
  hours of sport in a week than a child's age (Jayanthi et al. 2015), training while an injury has
  restrictions (only with a parent's consent for injuries), and low check-ins alongside (Saw et
  al. 2016). The app says everywhere that load is self-reported, can't predict
  injury and must not be relied on for selection, medical or return-to-play decisions. Parents see
  that a coach checked in, and the Child Safety Officer sees children whose hours stay over their
  age, whose flags come with low check-ins, or whose flags no coach followed up within a week (see
  [Training load patterns](#training-load-patterns)). Every look is recorded in the child's record
  views. It's off unless an admin turns it on.
- **Screens only for those who use them.** Each screen opens only for the roles it's for, even
  from a shared link or a typed web address: for example, only coaches, the committee, physios and
  admins open Check-ins, only an athlete's coaches and parents or guardians open their check-ins,
  and only the Child Safety Officer, the Complaints Manager and admins open the concerns register.
  Someone waiting for approval, a guest, a temporary helper, or someone whose role is paused or
  stood down is taken back to Today, or to the one screen they have. What each screen shows is still decided by the
  club's database.
- **Record views are logged.** Every time someone other than a child or their guardians opens an
  under 18's injuries, injury documents, check-ins, game goals, season KPIs, test results, named survey answers or member record, it's recorded.
  Admins see the list on the child's member page, and parents and guardians on their child's page in the Family tab.
- **Medical details are checked every year.** Each athlete 18 or over, and a verified parent or
  guardian for each under 18, is reminded to check their medical and emergency details once a year.
  The **Medical details checks** report shows admins who is up to date, due, overdue or has nothing
  saved, and which under 18s have no verified parent to keep them, without showing the details.
  Details nobody checks for the club's chosen time (2 years recommended) are removed under
  Record keeping, so stale emergency contacts aren't relied on.
- **Admins see what coaches ask children.** Only a coach or manager's quick poll, up to 5
  questions with choices or ratings, can stay within the team. Any longer survey, or any survey
  with a written answer, is always seen by admins too.
- **Downloads of children's answers are recorded.** Downloading a survey's results as a PDF or
  spreadsheet is recorded in the record views of every athlete under 18 it names. Captains read
  their polls' results in the app but can't download them.
- **Anonymous surveys protect children.** An anonymous answer is stored with no name, member or
  time, its results show only after the survey closes and once at least 3 people have answered,
  and children are reminded to raise a concern rather than write a worry nobody can reply to.
  Parents and guardians get a copy of every survey sent to their child and read their child's named
  answers. Captains can send their own team polls with choices only, no written answers,
  the team's coaches and managers see each poll and its results and can close it, and a captain
  under 18's parents or guardians get a copy. Surveys and their answers are removed under
  Record keeping, with their own periods.
- **Records aren't kept forever.** Set how long the club keeps check-ins, game goals, message text,
  surveys, attendance, training certificates, record views, injury documents, medical details
  nobody checks, cleared injuries, safeguarding records and award votes under [Record keeping](#record-keeping), and switch on
  **Remove old records**. The text of messages
  sent by or to a child is kept at least 3 years (7 recommended) and never less than other
  messages, and who viewed a child's records at least 3 years (7 recommended); concerns are never
  removed.
- **Guardian changes leave a trail.** Every guardian link and unlink is kept with who made it,
  when and why, and the family is told. An admin can't change their own child's guardians.
- **Policies and consent.** Link the club's safeguarding policy, privacy policy and code of
  conduct under Safeguarding; templates are in [docs/policies](policies/README.md). The under 18s
  report shows which children still need a parent's consent. Clubs that don't already have members
  sign the code of conduct, for example in PlayHQ, can turn on **Code of conduct each season**:
  every member then accepts it in the app each season, a verified parent or guardian for an under
  18, and **Club > Safety and conduct > Code of conduct** shows who still has to. The **Code of
  conduct** report saves this season's list, adults included, or an earlier season's acceptances, as
  a PDF for the board or the governing body.
- **Safeguarding education.** **Add the safeguarding induction** in Integrity training sets Sport
  Integrity Australia's Child Safeguarding in Sport Induction for coaches, managers, physios and
  the committee, and the committee checks each certificate.
- **Images of children.** Photos of under 18s' injuries are off unless you turn them on under
  Safeguarding, and then need a verified guardian's consent. Only a committee member or admin who
  could accept a clearance can share its documents, while it waits for the committee.
- **Temporary helpers are cleared, not just let in.** Each one's task, dates, check or exemption
  and policy acceptance are recorded before an admin can approve them, and the Working With Children
  Checks report lists them all. The admin's member page links to the Act and the Screening Unit's
  fact sheets so exemptions can be checked at the source.
- **Your to-do list does the chasing**, and each to-do about a member opens that member's page
  at the job, or a list of just the people it's about: new concerns (marked **Urgent** and always
  first), missing or expiring checks (missing or
  expired checks in red at the top, checks to validate, register or renew in amber), volunteer
  exemptions ending, declarations not yet accepted (counted with missing checks), cards members sent
  in to check, cards to validate or holders to register with the Screening Unit, notices to report to the governing body, no WWC Registration Officer,
  no cleared Child Safety Officer or Complaints Manager, athletes with no date of birth, athletes under 18 locked out with no verified parent or guardian, athletes turning 18 in the
  next 30 days, and old records kept
  forever while **Remove old records** is off.
- **Session plans for every session.** The Session plans report shows which squads and teams have
  a plan for which days, who added each one and who ran it, with groups that have none in red.
- **Reports for your records.** The Working With Children Checks report follows the Screening
  Unit's record layout: every check with the name on the card, date of birth, card number, expiry
  and validation, plus every exemption, notice and stand-down. Everyone in a safeguarding post is on
  it, and on your to-do list if their check lapses, whatever their role: a parent who is Child Safety
  Officer needs a current check like anyone else. The club's WWC Registration Officer
  can be any adult member with a current check: one who isn't an admin reads this report and keeps
  cards up to date from it (never their own), but can't record notices or stand-downs, open member
  pages or read any other report. The under 18s report lists every child, their guardians and how often their records were viewed in the last 12 months. Each saves as a PDF, for the whole club or
  the squads and teams you choose, with a line for each squad and team. The Attendance report marks in
  red any squad or team where nobody took attendance.
  The concerns register, opened from the Safeguarding panel on Today by the Child Safety Officer,
  Complaints Manager and admins, exports as a PDF listing every concern and what was done, except any about the person exporting it.
- **Nothing raised sits unseen.** Safeguarding leads Today for the Child Safety Officer, the
  Complaints Manager and admins: a panel above the calendar and every other to-do. A new concern
  is marked **Urgent** in red there until someone acts on it, and while any safeguarding work is
  waiting Today never says "You're set for today". The
  panel's traffic lights show at a glance how many are new (red), in progress (orange) and
  closed in the last 4 weeks (green). They're counts only, and never include a concern about the
  person looking.
- **Milestones are approved, and a child's need a parent's yes.** Nothing shows on the milestones
  wall until an admin approves it. A child's shows only with a verified parent's yes, by first name
  and last initial, to the club's approved members (never guests, temporary helpers or anyone
  outside the club). HQ doesn't suggest debuts, and nobody can like, share, comment or add photos. Adults can leave the wall (see
  [Milestones](#milestones)).
- **Tests rank nobody.** Test results are seen only by the athlete, their coaches, admins and a
  child's parents; there are no leaderboards. No lifts are recorded for under 18s, HQ keeps nobody's body weight,
  and a coach's look at a child's tests is in the child's record views (see
  [The club's tests](#the-clubs-tests)). Club records leave children out: only a result from 18 or
  over counts, and members under 18 never see the records or a record on the wall (see
  [Club records](#club-records)).

### For the governing body and auditors

- **A team isn't live until an admin confirms it.** A round's head coach can propose a team, names and
  places only, and never a place for their own child. No athlete or parent sees it or is told, and the
  app asks the admin to check the head coach has talked to the athletes before it's saved.
- **A team can be shown to be a shared view.** Every selector on the round is asked whether they agree with
  the squad or team proposed, after signing their own view of every athlete, and a disagreement is kept even
  if that selector is later taken off. An independent auditor compares it, and what athletes were told, with
  what every selector signed. Where no other selector agrees
  with the head coach about an athlete, placed or left out, the head coach has to say why and the auditor
  checks it. The report for the committee gives how many agreed, how many times that happened, what the auditor said, and
  whether an admin confirmed it before the auditor signed off, naming no athlete. A selector
  sees what the others recommended only for athletes they've already signed for, and looking at an under
  18 there is kept in the child's record views.
- **A guest selector's club tablet opens one round and nothing else.** When a guest uses a club tablet, the admin who
  starts it is signed out of it first, so nothing an admin can see is behind it: no members, contacts, concerns,
  injuries or messages. It answers for that round and that guest only, under the same rules as any selector:
  a current check, never their own child, and each look at an under 18 kept in the child's record views as
  theirs. A PIN only they know opens it and signs their summaries, it locks when it isn't being used, five wrong
  PINs log it out, and it logs out by itself at the time the admin chose or as soon as the guest stops being a
  selector. A PDF of a child's assessment can't be made on it. Admins and the round's auditors see who had
  each tablet and when, and an admin can end one from their own phone (see [Selector mode on a club
  tablet](#selector-mode-on-a-club-tablet)).
- **Selections can be audited without being read.** The database, not just the app,
  limits a round's assessments to its selectors and its auditors (committee members with a current
  check, who change nothing) and refuses a parent or guardian their own child's. Every change to a
  round's auditors is kept and shows in the audit report. Each auditor signs a finished round off as
  no concerns or something to follow up, and an admin writes how it was followed up; every sign-off
  is kept. The season's Selection register and the report for the committee name no
  child and show nothing written about one, and the app refuses a sign-off with an athlete's name in it.
  Each round keeps its own copy of the criteria it opened with, an observation locks at the end of
  the day after it was written (a correction is added beside it, never over it), and selector changes
  are never erased. The round's dates are kept with when each was due, when it was marked done and
  by whom, and any that were taken off. Each selector's summary is hidden from the other
  selectors until they have signed their own, a signed summary can't be edited, and each signing
  (with whether it was after the round's last day) and each reopening is kept. Feedback shared
  with an athlete is kept with who shared it and when, when it was first read, and each time it
  was taken back, so the club can show when athletes were told. The Selection audit
  report gives the process as counts and dates, as a PDF.
- **Two-deep messaging is enforced by the app**, not just by policy: no direct messages or replies,
  and guardians copied on everything to and from a child. The one place a child writes back is a
  chat group of their own squad or team (its staff groups, or the whole squad or team where an
  admin turns that on, after a warning), and only while one of its coaches is in it, with every
  post seen by the child's parents and able to be hidden by the coaches (text kept), so the child is
  never alone with an adult. Reactions to posts (set emoji, no text) are off in any group with a
  child in it unless an admin chooses otherwise; even then a child reacts only where they can post,
  never sees who else reacted, and their parents see their reactions. Photos and files on posts
  are off in any group with a child in it too, unless an admin lets adults send them there (the
  child only sees them) or lets children send them where they can post; their parents see every
  photo and file on their copies, a coach who hides a post hides its files, and nothing is ever
  video. A child can block anyone whose posts they don't want to see, an adult
  can't block a child, a block never hides a parent's copy, and every block is told to the admins,
  the Child Safety Officer and the Complaints Manager to follow up (see [Blocks in chat
  groups](#blocks-in-chat-groups)). Members can archive a message or a group but never
  delete one, and archiving moves only their own copy, so a child archiving a message never takes it
  from their parents' copy or from the club's records. Muting or pinning a group changes only the
  member's own Inbox: a child who mutes their team's group still gets every post, and their
  parents' copies and notifications carry on.
- **Reading someone's messages takes two people and leaves a trail.** Admins don't read messages
  they didn't send or get. For a concern, the Child Safety Officer or Complaints Manager asks to read
  one member's messages for up to 90 days, naming the concern only by its reference; an admin who
  isn't involved approves with a justification or refuses with reasons; the person who asked reads
  them, read only, for 24 hours; and every message opened is logged. Nobody is told, so the person
  it's about isn't tipped off, and the log is kept apart from the record views parents read. That
  member's messages are on legal hold while the concern is open, and requests and logs are never
  removed (see [Reading a member's messages for a concern](#reading-a-members-messages-for-a-concern)). A question
  in a message takes one tap from the answers its sender set, with no free text and no answer to an
  answer. A child's answer is seen by their parents (who can give it for them, recorded with their
  name and the time) and by the club, never by other members.
- **Records are kept with who did what and when**: how each guardian was verified and what was
  checked, every guardian link and unlink with the admin and the reason, who recorded each date of birth, checks and
  who validated each card and how, Screening Unit notices and when the governing body was told,
  exemptions and the declarations accepted (with the dates and event for visitor and national event
  exemptions), check applications with their receipts, declarations and each confirmation that
  they're still being assessed, temporary helpers' tasks, dates and acceptance of the club's policies,
  stand-downs, every concern with each referral, note and status, every view and share of an
  injury document, every time someone other than a child or their guardians opened an under 18's
  injuries, check-ins, game goals, season KPIs, test results, named survey answers or member record, every parent's consent with the policy version they agreed to, and each season's code of conduct
  acceptance with who accepted it, the words and the policy version. A document can't be opened without the view being recorded first.
- **Records are kept as long as they're needed, then removed.** Each club sets its keep periods
  and the app removes older records each night once the club switches it on. Each run is
  recorded, and if the removal hasn't finished for 2 days every admin gets a red warning, so a
  paused job can't quietly keep records past their periods. Concerns are never
  removed. The text of messages sent by or to a child is kept at least 3 years (7 recommended)
  and never less than other messages, and the record of who viewed a child's records at least 3
  years (7 recommended); a removed message keeps who sent it, who it went to and who read it. A
  child's injury letters and photos go a set time after they're cleared (1 year recommended, or
  90 days or 3 years), while the record that they were checked and who viewed them stays. The
  injury itself, with who endorsed and accepted its clearance, is kept 7 years (or the club's 3, 5
  or 10), counted from its clearance or, for a child who has left the club, from when they left,
  so the club can still answer a claim made years later. Nothing is removed until the club
  switches on **Remove old records**. Safeguarding records (stand-downs, Screening Unit notices, exemptions, consents, code of conduct
  acceptances, policy acknowledgements and guardian link history) are kept 7 to 45 years after
  they end (30 recommended), or for good, and anything still in force stays. While a concern names
  a member, a legal hold keeps everything about them, whatever the periods say: attendance,
  messages, check-ins, injuries, safeguarding records and the rest.
- **Deleting a member doesn't delete the safeguarding trail.** Their attendance, training
  certificates, message receipts, consents, code of conduct acceptances, exemptions and who viewed
  their records stay under the name they had, until each one's own keep period ends, so the club
  can still show who was with which children and that its people were trained and screened.
  A member a concern names can't be deleted at all, by an admin or by themselves, so nothing
  about them is lost while the concern stands; they're only asked to contact an admin, so the
  concern isn't given away.
- **Child abuse and serious crimes go out, not in.** The register prompts the club to refer them to
  Police and the governing body straight away, and records that it did.
- **The database keeps the same rules as the screens.** What each role can read is checked by the
  club's database, not just hidden by the app's screens, and both follow
  [Who can see what](#11-who-can-see-what).
- **Each club's data is kept apart**, in that club's own database.
- **Not social media, by design.** The app is a club administration tool: no direct messages or
  replies to messages, feeds, profile pictures, likes or following, and a child's posts never reach
  beyond their own squads and teams. Where a club turns on chat groups, a child writes only in the
  groups of their own squad or team, as set out above; a whole squad or team group holds only its
  athletes, staff and their parents. Reactions in chat groups stay inside the group,
  show children counts rather than who reacted, and are off in groups with children unless an admin
  chooses otherwise. Photos and files in chat groups reach only the people the post does, parents
  included, and are off in groups with children unless an admin chooses otherwise. A photo's
  location never leaves the phone it was taken on, and only photos, PDFs, current Office files and
  text are taken, each checked to be what its name says. A chat group's own icon and colour are
  chosen by an admin from a set list and belong to the group. A member's only picture is an emoji
  from a set list of 104 (no photos, faces or people), shown where their name already shows; members
  under 18 have one only once an admin turns on **Emoji pictures for under 18s** (see [Your
  picture](#your-picture)). Daily streaks, off unless an admin turns them on, are a member's own
  count on their own tasks: no one else sees a child's, nothing is ranked, a day they say they
  won't do costs nothing, and the one daily reminder never says a day was missed. That keeps it
  outside the under-16 social
  media ban, and the rule is written into how the app is built. Whether the Privacy Act binds a club
  depends on its turnover and whether keeping injury records makes it a health service provider.
  **Each club should get legal advice on this** and treat injury records as covered until it has;
  the app is built to the Act's standards either way. Both assessments, with their reasons, are kept
  with the app's code and reviewed each year.

<img src="user-guide/safeguarding-me.png" width="210" alt="Raise a concern at the top of Me & Help, and again under Safety, above a Call 000 button and the club's safeguarding contacts">

<div style="page-break-before: always"></div>

## 13. Your club's data

For boards and committees: where the club's data is, who can read it, what happens if something
goes wrong, and how the club gets it all back. The full statement is in
[data-handling.md](data-handling.md).

- **Its own database, in Sydney.** Each club has its own Supabase project, hosted on Amazon Web
  Services in Sydney, encrypted on disk and on the way to and from the app. No other club's data
  is in it.
- **No automatic backups yet.** The projects are on Supabase's free plan, which keeps no backups
  FirstPass can restore. A record that is deleted, or removed under [Record
  keeping](#record-keeping), can't be brought back. The club can ask for a full copy at any time
  and keep it as its own backup.
- **Who can read it.** Members see only what their roles allow (see section 11), checked by the
  database. FirstPass, which runs the app, owns each club's project and so can read everything in
  it; it opens a club's data only to fix a fault, make a copy the club asked for, or when the law
  requires it, and tells the club's admins when it has. Supabase staff only under Supabase's own
  terms. Nobody else, and the app has no advertising or tracking.
- **If something goes wrong**, FirstPass tells the club's admins within 72 hours of finding out
  what happened and whose data it affected, and helps the club decide who else to tell.
- **Getting all your data.** An admin asks FirstPass in writing, and within 14 days gets a full
  copy, every table as a spreadsheet and a database file plus every stored file, through an
  encrypted link. There's no download button in the app, because one would let any single admin
  take every child's records at once. When a club leaves, FirstPass deletes the club's project and
  its own copies once the club has its copy.

<div style="page-break-before: always"></div>

## 14. Game day: FirstPass Vantage and Vision

FirstPass HQ runs the club. Two other FirstPass apps cover what happens on court during a game, and
they use the same club, the same sign-in and the same roles as HQ:

- **FirstPass Vantage** is the statistician's app. One person with a tablet records the game as it
  happens: where on the court, who, and what.
- **FirstPass Vision** is the coach's live view of those stats, on a phone in the browser. It shows
  the score, how well the team is turning possession into goals, and when something is changing.

The stats are kept in the club's own database, next to its HQ records, and HQ decides who may
record a game and who may see it (see [Statisticians](#statisticians) and [Who can see
what](#11-who-can-see-what)). A third app, **FirstPass Studio**, makes the graphics for the club's
live streams and can put these stats on screen; it's a separate product with its own guide, and
what it may read from the club is in [Studio](#studio).

The screens below show a made-up game, Hawks v Kestrels.

### Who uses them

| | Vantage | Vision |
| --- | --- | --- |
| **Statisticians** | Record games, or help with a game someone else records | Can open any game the club records |
| **Coaches and managers** | | Follow their squad's or team's games, and the games of the teams in a squad they coach or manage |
| **Admins** | Can record and help, like a statistician | Can open any game the club records |
| **Everyone else** | | No access: athletes, parents and guardians, physios, the committee, guests and temporary helpers don't see game stats there. In HQ, an athlete's coaches see that athlete's own figures beside their game goals after the game (see [Game goals](#game-goals)), and the selectors of a selection round see them for games played in the round |

A statistician needs a current Working With Children Check, an application being assessed or an
exemption, and a coach or manager needs the checks their role already needs. A paused role or a
stand-down stops Vantage saving at once and Vision showing the game within about a minute (see
[Statisticians](#statisticians) and [Watching live game stats](#watching-live-game-stats)).

### Recording a game in Vantage

Vantage runs on a tablet held in landscape: an Android tablet, or an iPad. The club installs it on
its tablets by invitation; it isn't in the public app stores yet.

<img src="user-guide/vantage-home.png" width="420" alt="Vantage's home screen: the club code, New game, the Stream Deck and keyboard switches, and the venue link">

1. **Choose the club and sign in.** On the home screen, type the club's code (the same one as HQ),
   tap **Find your club**, then sign in the way you do in HQ: **Sign in with Google**, or
   **Sign in with Apple** on an iPad or a Mac (and on an Android tablet, once the club is set up
   for it). Vantage
   checks with the club that you're a statistician or an admin. Without the role, or without
   signing in, you can still record, but the game stays on the tablet and nobody else sees it.
2. **Set up the game.** Tap **New game**. Pick the team you're recording for; Vantage then offers
   the team's coming PlayHQ games, fills in the opposition and puts the team's athletes into the
   starting seven and the bench, ready to change. Set the quarter length, which end your team
   attacks in the first quarter as you see the court, who takes the first centre pass, and the
   entry mode: **Core**, or **Full Net Points**, which adds Feed, Touch and Penalty. Tap **Start
   game**.
3. **Record each event in three taps**: where it happened on the court, who (one of your seven, or
   the other team), and what: Goal, Miss, Won it, Lost it or Receive, and in Full Net Points also
   Feed, Touch and Penalty. After **Won it** and **Lost it** Vantage asks how (an intercept, a bad
   pass, a held ball and so on), and after a miss who got the rebound. That detail is optional:
   tap the court for the next event and it's marked to fill in at the break.
4. **Run the clock** with **Start** and **Stop**; tap the clock to set it if it's out. At 0:00 the
   clock stops but the quarter stays open for the last events, and you tap **End quarter**.

<img src="user-guide/vantage-setup.png" width="420" alt="Vantage's game setup: teams, quarter length, entry mode, direction, first centre pass and the starting seven">

<img src="user-guide/vantage-game.png" width="420" alt="Vantage's game screen: the court, who and what, with Lost it asking how the ball was lost">

The game screen also has:

- **Last events**, under the court: tap one to change it, or **Delete**. **Undo** takes back the
  last thing you entered.
- **Flag**, to mark a moment to look at later, such as a call you weren't sure of.
- **Subs**, to change who's on court. A change in a break counts from the next quarter.
- **Stats**, the game so far: each quarter's score, centre pass to goal, shooting, gains and
  unforced turnovers, each shooter's goals, time on court and rebounds.
- **Export**, to save or send the whole game as one file, to Drive, email or another app, as a
  backup that doesn't need signal. Export also makes **Video markers** (see [Video
  markers](#video-markers)).
- **Helper**, to let a second statistician help (see below).

<img src="user-guide/vantage-stats.png" width="420" alt="Vantage's Game so far: score, conversions, shooters, time on court and rebounds">

**At each break** Vantage shows the score and a check before the next quarter: which end your team
attacks and who takes the centre pass, each with **Flip**, and the mode for the next quarter.
**To check** lists what may need fixing, each with **Fix**: flags, events with their detail still to
fill in, two turnovers in a row by one team (a missed possession change?), two centre pass receives
in a row (a missed goal?) and long gaps. At full time the same list becomes the **post-game
audit** for the whole game, with each item's time from the first clock start so it can be found
in the game video.

<img src="user-guide/vantage-break.png" width="420" alt="Vantage at the end of the first quarter: next quarter check and the list to check">

**Finish the game.** At full time, once you've been through the audit, tap **Finish game**, then
**Yes, finish game**. The game then counts in [the season so far](#the-season-so-far) and in the
club's game figures, such as the ones beside an athlete's game goals, and you can't change it any
more. Without signal the finish waits on the tablet until it reaches the club, and **Keep
editing** takes it back until then. The home screen shows **Full time, not finished** beside a game
that still needs it. Finish game needs a Vantage update that isn't out yet.

**Signal.** Everything is saved on the tablet as it's entered, with or without signal, and sent to
the club as soon as it can be. The top of the screen says **Synced**, how many events are queued,
or **Offline**. If another tablet takes the game over, Vantage says so and stops sending.

**The pair code.** Once a game reaches the club, the top of the screen shows its six-digit **pair
code**. It's only for a second statistician; coaches don't need it.

#### Helping with a game

A second statistician can help the one recording: they do the substitutions as they happen and fix
mistakes, so the recorder can keep their eyes on the play. The recorder taps **Helper** on the game
screen and turns it on, and the helper, in Vantage on their own tablet or phone, chooses **Help
with a game** on the home screen and types the pair code. The helper's changes count straight away
in what coaches see, and the recording tablet shows a note for each one. There's one helper at a
time, only statisticians and admins can help, and it ends when the recorder turns it off, at full
time or if the helper is stood down. Helping needs a Vantage update that isn't out yet (see
[Statisticians](#statisticians)).

#### Stream Deck keys

On a Mac with Apple silicon, Vantage can take its who, what and detail from a 32-key Stream Deck
XL with the FirstPass Vantage plugin, while you tap where on the court. Turn on **Use Stream Deck
keys** on the home screen; leave it off on a tablet or phone. Every key keeps its place for the
whole game, only the detail row changes to answer the action just pressed, and **End quarter**
takes two presses.

#### Keyboard shortcuts

On a Mac, or a tablet with a keyboard attached, the keyboard can do who, what and the detail while
you tap or click where on the court. Turn on **Use keyboard shortcuts** on the home screen; leave
it off without a keyboard. The keyboard's four rows, eight keys from the left, are laid out as the
Stream Deck's four rows are: `1` to `8` for who, `Q` to `I` for what, `A` to `K` for the detail,
then `Z` `X` `C` `V` for the other team, skip, flag and undo, `M` for the clock and `,` for **End
quarter**, which takes two presses. Backspace undoes too. **Keys** on the game screen shows what
every key does at that moment. A key held down counts once, and the keys rest while a sheet with
its own text boxes is open.

#### Video markers

After a game, **Export** then **Video markers** makes a file that puts a named marker on every
event in the game's video, in a video editor: goals and misses by shooter, centre passes, gains,
turnovers, feeds, penalties, substitutions, quarter starts and ends, and flags. Type how far into
the video the first quarter starts (the moment the clock was started in Vantage), pick the video's
frames a second, how long before the tap each marker sits, and which kinds of event to mark, then
choose **For DaVinci Resolve**, **For Premiere Pro** or a plain list of times. The file names
players, so it's for the coaching team: keep it within the team and don't post it publicly. Coaches
can make the same files in Vision, under the game report.

#### The venue link

At a venue that streams with FirstPass Studio, the internet is often the slowest part of game
day. The venue link lets the tablet also hand each stat straight to the Studio Mac over the
venue's own network, so the stats on the stream keep up. FirstPass HQ still gets every stat from
Vantage as before and stays the record. Anywhere else, leave it alone.

It needs Studio's secure phone link turned on and the club signed in on that Mac, the tablet on
the venue's network, and it works for the game on Studio's scoreboard.

1. On the Studio Mac, open the **Devices** tab and read the six letters of its secure link.
2. In Vantage, on the home screen under **Venue link**, type the six letters and tap **Connect**.
3. The Studio Mac says the tablet is asking to use the venue link. Someone at the Mac presses
   **Allow**, and Vantage then says **Connected to Studio**.
4. Start the game as usual. The game screen shows a **Venue link** pill: **live**; **not this
   game** (Studio's scoreboard has another game); **not reached**; **connect again** (the tablet
   was removed at the Mac); or **stopped** (another tablet is recording the game).

Vantage never waits for Studio: if the link drops, recording carries on and HQ still has
everything. **Disconnect** on the home screen ends it, and so does **Remove** in Studio's list of
devices.

Vision in a phone's browser can't use the venue link and keeps reading the game over the
internet. The Vision phone app can connect the same way, but that app isn't handed out to clubs
yet.

### Following a game in Vision

Vision opens in the browser on your phone, at **https://firstpass-vision.expo.app**; there's
nothing to install.

1. Type the club code, the same one you use for HQ.
2. Sign in the way you do in HQ: tap **Sign in with Google**, or **Sign in with Apple**, which opens
   Apple's own page. Apple shows in a browser only once your club is set up for it; until then a
   member who joined HQ with Apple can't use Vision there.
3. Tap a game in the list. The list shows the last three days; **Earlier games** at the foot
   brings older ones, twenty at a time, each with its date.

<img src="user-guide/vision-sign-in.png" width="210" alt="Vision's sign-in: the club, Sign in with Apple or Google and a reminder not to use a shared phone"> <img src="user-guide/vision-games.png" width="210" alt="Vision's games list: a live game and two finished ones"> <img src="user-guide/vision-earlier-games.png" width="210" alt="Vision's games list after Earlier games: older games with their dates">

Use your own phone or computer, not a shared one: you stay signed in in that browser until you tap
**Sign out**, and signing out of Vision doesn't sign you out of HQ.

A game has five tabs along the bottom:

- **Live**: the score, quarter and clock, the most important alert card, and five conversion
  tiles: centre pass to goal, gain to goal, turnover to goal, shooting and unforced turnovers.
  Each tile shows the game figure and the last eight, with an arrow when the last eight are well
  away from the game. Below them, where the team lost the ball this quarter on a small court, and
  who's on court, marked hot or cold.
- **Court**: where each team loses the ball and wins it, and its shots by sector, for the whole
  game or one quarter.
- **On court**: each of your seven against the player they line up on, with when they came on.
- **Changes**: each lineup change, by either team, gets a verdict once there have been eight
  possessions on each side of it: whether it helped, hurt or had no clear effect.
- **Alerts**: every alert card this game. A card appears only when a trend is clear, such as
  gain to goal rising or a shooter going cold, and says what it's measured from. **You can act**
  cards are about something the bench can change. Star a card to keep it for later, or dismiss it
  for the quarter.

<img src="user-guide/vision-live.png" width="210" alt="Vision's Live tab: score, an alert card and the conversion tiles"> <img src="user-guide/vision-alerts.png" width="210" alt="Vision's Alerts tab: a You can act card about a lineup change, and trend cards">

At each quarter break and at full time Vision opens the **break view** by itself: the quarter's
score and up to three **Say this** points for the huddle, ranked by what you can change, with the
lineup as the tablet has it.

<img src="user-guide/vision-break.png" width="210" alt="Vision's break view: Say this points for the huddle"> <img src="user-guide/vision-changes.png" width="210" alt="Vision's Changes tab: a verdict on a goal attack change">

The chip at the top says **Live** while updates arrive as they happen. If they stop, Vision checks
every few seconds and says when the numbers may be behind, for example when the tablet has lost
signal.

#### The game report

**Report** at the top of a game shows the whole game on one page: each quarter with a Game row,
the shooters, time on court, rebounds, Net Points and unforced turnovers by third of the court. A
finished game opens on its report; during a game the button opens and closes it.

**Print or save** on the report opens the browser's print box on a black on white page of the same
tables, to print or save as a PDF. The report names players, many of them under 18, and a printed
or saved copy is no longer protected by the app, so the screen and every copy say: "For the
coaching team. This report names players: keep it within the team and do not post it publicly."
Only people who can already open the game in Vision can make one.

Under the report, **Video markers** makes the same marker files as Vantage does (see [Video
markers](#video-markers)), with the same note.

<img src="user-guide/vision-report.png" width="210" alt="Vision's game report: quarters, shooters and time on court"> <img src="user-guide/vision-report-print.png" width="210" alt="The report as it prints or saves: black on white, with the note that it names players"> <img src="user-guide/vision-video-markers.png" width="210" alt="Video markers under the report: where the first quarter starts, frames a second and the three files">

#### The season so far

**Season** on the games list adds up a team's finished games. Each athlete has a row: games, time
on court, shooting, gains, turnovers, Net Points, and Net Points per 10 minutes, so athletes with
different court time can be read side by side. Tap an athlete to see each of their games in turn,
then a Season row. Pick the team at the top if you have more than one.

Nothing new is kept for this: Vision reads each finished game you may already see, so a coach or
manager gets their own team's games and a statistician or admin any team's. An athlete is matched
between games by the name in the lineup, so a name spelt two ways shows as two athletes, and a
game recorded with no lineup adds nothing. The view names players and carries the same "For the
coaching team" line; athletes and parents don't see it.

<img src="user-guide/vision-season.png" width="420" alt="Vision's Season so far: each athlete's figures over the team's finished games, with one athlete's games opened">

A game with no statistician still counts where PlayHQ has it. For each of the team's past PlayHQ
games that nobody recorded to full time, the season shows the score and each of your players'
goals from PlayHQ's scoresheet, marked **PlayHQ**. PlayHQ has shooting only, so those games show
dashes for time on court, gains and Net Points and add nothing to them, and goals the scorer
entered without attempts show on the game's row and stay out of the shooting percentage. A player
is matched by their registered name, and shown under the name your lineups use. If PlayHQ doesn't
answer, the season shows the recorded games alone.

<img src="user-guide/vision-season-playhq.png" width="420" alt="Vision's Season so far with two games from PlayHQ: the scores at the top, and one athlete's games with the PlayHQ ones showing shooting only">

### What stays private

- **Only the people who need it.** Game stats are about athletes, many of them under 18, so only
  the people in the table above see them, each only while their role is current. Athletes,
  parents and guardians, physios and the committee don't. In HQ, after a finished game, an athlete's coaches
  also see that athlete's own figures beside their game goals, and so do the
  selectors of a selection round the game was played in; the athlete and their parents or
  guardians don't.
- **Nothing else from HQ.** Vantage reads only what a game needs: the teams, the team's PlayHQ
  games and its athletes' names. Vision reads only the games a coach or manager may see. Neither
  shows contact details, injuries, check-ins or anything else in HQ.
- **Streams ask first.** FirstPass Studio names an athlete under 18 with their own stats on a live
  stream only with a parent's or guardian's consent (see [Giving consent](#giving-consent));
  otherwise it shows team totals.
- **Stand-downs act at once.** A stood-down statistician can't save another stat, and a stood-down
  coach or manager stops seeing the team's games.
- **Copies that leave the app.** A printed or saved game report and a video markers file name
  players, and once saved they're outside the app's access rules. Only people who can already see
  the game can make one, each says it is for the coaching team and must not be posted publicly,
  and whoever makes one is responsible for keeping it within the team. The season view has no
  export.
- **The venue link.** Stats cross a venue's network only over an encrypted link. A person at the
  Studio Mac allows each tablet, and can remove it. An allowed tablet can send and read the stats
  of the game on Studio's scoreboard and nothing else in Studio. The link carries athletes' ids,
  not names: names and the game's setup still come from the club's HQ, which checks who is
  asking. Whatever HQ holds replaces what came over the venue link.

<div style="page-break-before: always"></div>

## 15. Not in the app yet

Things clubs have asked for that FirstPass HQ doesn't do today, so nobody expects them. Each is
decided on its own; until then the club keeps doing it the way it does now.

- **Selection records**: appeals, and the selection decision itself (who was selected and why).
  The criteria sets, the selectors and auditors,
  selectors' observations, each selector's signed summary of each athlete, the round's dates with reminders, what athletes and parents see of the
  criteria and dates, feedback and summary parts the head coach shares with athletes and parents with when each was
  shared and read, an audit report and a season register are in the app when the club turns on
  [Selections](#selections-for-admins); admins name teams in the app (see [Squads, teams
  and selections](#squads-teams-and-selections)), and coaches and the committee declare conflicts of
  interest each season when the club uses the registers (see [Policy and conflict
  registers](#policy-and-conflict-registers)); the rest stays with the club's own selection policy
  and the governing body's complaints process.
- **Risk and incident registers, and the AGM pack**: the club's risk register, a register of
  incidents that aren't injuries or concerns, and an annual general meeting pack. The [policy and
  conflict registers](#policy-and-conflict-registers) are in the app; these stay with the club.
- **Strava**: linking Strava or a watch. Athletes log their sessions' minutes and effort by hand
  under the check-in (see [Training sessions](#training-sessions)), and fitness test results are in
  the app (see [Tests and personal bests](#tests-and-personal-bests)).
- **Qualifications**: coaching accreditation, first aid and CPR, sports trainer, umpire badges and
  bench officials, with numbers, expiry dates and reminders, and which roles need which. Integrity
  training tracks courses each season (see [Integrity training](#integrity-training)); the club
  keeps other qualifications itself.
- **KNEE warm-up tracking**: marking which sessions include Netball Australia's KNEE warm-up.
- **Media and photo consent**: a register of whether the club may use each athlete's photo in club
  media. The club keeps it the way it does now, under Netball WA's photography policy.
- **Travel and tour forms**: permission, medical and travel forms for camps and tours.
- **Microsoft Forms**: sending a form to chosen roles. [Surveys](#surveys) do this inside the app,
  with results kept with the club; a Forms link can go in a message.
- **Written replies**: members can't reply to a message in words. A message can ask a question
  with answers to tap (see [Asking a question](#asking-a-question)), but anything longer goes
  through training, a parent or a [survey](#surveys) with a written answer.
- **Overnight events**: events can't be marked as overnight, so the app doesn't warn that a parent
  volunteer's exemption doesn't cover a camp or tour. Admins check this themselves (see [Volunteer
  exemptions](#volunteer-exemptions)).
- **Sign in with Apple to HQ on Android or the web**: HQ offers Apple on iPhone and iPad only (see
  [Signing in](#signing-in)). FirstPass Vantage and Vision can offer it there (see [Following a game
  in Vision](#following-a-game-in-vision)).
- **A sign-in for athletes under 13**: nobody under 13 signs in this year (see [Nobody under 13
  signs in](#nobody-under-13-signs-in)). A parent can ask the club to add a younger child with no
  sign-in of their own (see [A child who won't use the app](#a-child-who-wont-use-the-app)).

<div style="page-break-before: always"></div>

## 16. Keeping this guide up to date

This guide lives in the app's repository at `docs/user-guide.md`, with its screenshots in
`docs/user-guide/`. Any change that adds, removes or changes something a member can see or do must
update the matching section, the tables in sections 1 and 11, and any screenshot that no longer
matches, in the same pull request. A change that touches children's safety also updates section 12.

Screenshots are taken from the web build with sample data (no real club data), at a 390 × 844
phone screen at 2× scale. The tabs (Today, Calendar, Messages, Team, Family, Club and Me & Help) are
taken at 390 × 700 or shorter, so the tab bar shows and the image stays within 1400 px. The
tooling (`shoot.mjs`, `serve.py` and the fixtures, including `user-guide.mjs` for screens only
this guide uses, and `guide-tabs.py`, which takes every tab screenshot in this guide in one run)
is in the repository under `tools/screenshots/`.

Section 14's screens come from the web builds of Vantage (a 1180 × 760 tablet in landscape) and
Vision (a 390 × 844 phone) in the FirstPassVisionVantage repository, with a made-up game, Hawks v
Kestrels, and no club database. The scripts are in the repository under
`tools/screenshots/game-day/`. When Vantage or Vision changes what a coach or statistician sees,
update section 14 and its screens too.
