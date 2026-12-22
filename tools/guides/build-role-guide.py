"""Builds one role's user guide (card style) from docs/user-guide.md.

Usage: python3 build-role-guide.py <edition> <repo> <images dir> <out dir> [pages.json]  (env ROLE=<role id>)
Roles: see ROLES. Each guide is Getting started + Things everyone can do + the role's own section(s)
+ the safeguarding parts written for that role. Screenshots become cards captioned with their alt text.
Writes <out dir>/cover.html and body.html; print with make.py like the manual.
"""
import json, os, re, sys
import markdown
from cardstyle import look, fill, esc, data_uri, cover, page, phone, build_label, LANDSCAPE, BRANDING

# WEB=1 writes the phone version instead: <out dir>/user-guide-<role>.html and its screens in
# <out dir>/img/ (see webguide.py). The PDF is the print version; both come from the same text.
WEB = os.environ.get("WEB") == "1"

edition, repo, imgdir, outdir = sys.argv[1:5]
pages = json.load(open(sys.argv[5])) if len(sys.argv) > 5 else {}
role = os.environ["ROLE"]
L = look(edition)
n, label = build_label(repo)
md = open(os.path.join(repo, "docs", "user-guide.md")).read()
if edition != "thunder":
    # The guide is written for West Coast Thunder; other editions name their own club.
    for x, y in [("West Coast Thunder's logo and colours", "{club}'s logo and colours"),
                 ("the Thunder logo", "the club's logo"),
                 (" and yellow-on-black colours", " and colours"),
                 ('"West Coast Thunder Mixed"', '"{club} Mixed"'),
                 ("`THUNDER`", "`{code}`"),
                 ("West Coast Thunder", "{club}"),
                 ("Thunder", "{short}")]:
        md = md.replace(x, y)
    md = fill(md, L)

SAFE = "12. Child safety and safeguarding"
GAME = "14. Game day: FirstPass Vantage and Vision"
VISION = (GAME, ["", "Who uses them", "Following a game in Vision", "What stays private"])
ROLES = {
    "athletes": ("Athletes", "Your guide as an athlete", "today-athlete.png",
                 [("2. Getting started", None), ("3. Things everyone can do", None), ("4. Athletes", None),
                  (SAFE, ["Raising a concern", "Who counts as a child", "Locked until a parent or guardian is linked", "Injuries, concussion and return to play", "For children and young people"])]),
    "guardians": ("Parents and guardians", "Your guide as a parent or guardian", "today-guardian.png",
                  [("2. Getting started", None),
                   ("3. Things everyone can do", ["", "The tabs", "The user guides", "Using HQ on a tablet", "Choosing a date", "Your own tasks", "Your preferred name", "To-do notifications", "Message and chat group notifications", "Messages",
                                                  "Chat groups", "Surveys", "Calendar", "Integrity training", "The code of conduct",
                                                  "Raising a concern", "Deleting your account"]),
                   ("5. Parents and guardians", None),
                   (SAFE, ["Raising a concern", "Who counts as a child", "Nobody under 13 signs in", "Children who don't use the app", "Locked until a parent or guardian is linked", "Injury documents and photos", "Injuries, concussion and return to play", "For parents and guardians"])]),
    "coaches": ("Coaches", "Your guide as a coach", "today-coach.png",
                [("2. Getting started", None), ("3. Things everyone can do", None), ("6. Coaches", None), VISION,
                 (SAFE, ["Raising a concern", "Who counts as a child", "Children who don't use the app", "Locked until a parent or guardian is linked", "Injuries, concussion and return to play", "For coaches, managers, physios and volunteers"])]),
    "managers": ("Managers", "Your guide as a manager", "today-manager.png",
                 [("2. Getting started", None), ("3. Things everyone can do", None), ("7. Managers", None),
                  ("6. Coaches", ["Sending in your own check", "Volunteer exemptions", "Checks applied for", "Sending messages", "Watching live game stats", "Medical and emergency details", "Taking attendance", "Attendance records"]),
                  VISION,
                  (SAFE, ["Raising a concern", "Who counts as a child", "Children who don't use the app", "Locked until a parent or guardian is linked", "Injuries, concussion and return to play", "For coaches, managers, physios and volunteers"])]),
    "committee": ("Committee", "Your guide as a committee member", "today-committee.png",
                  [("2. Getting started", None), ("3. Things everyone can do", None), ("8. Committee", None),
                   ("6. Coaches", ["Sending in your own check", "Declaring conflicts of interest", "Checks applied for"]),
                   ("11. Who can see what", None),
                   (SAFE, ["Raising a concern", "Who counts as a child", "Who can become an admin", "Nobody under 13 signs in", "Children who don't use the app", "Locked until a parent or guardian is linked", "Injury documents and photos", "Injuries, concussion and return to play", "For committees, boards and admins"]),
                   ("13. Your club's data", None), ("15. Not in the app yet", None)]),
    "physios": ("Physios", "Your guide as a physio", "today-physio.png",
                [("2. Getting started", None), ("3. Things everyone can do", None),
                 ("9. Physios, statisticians, guests and temporary helpers", ["", "Physios"]),
                 ("6. Coaches", ["Sending in your own check", "Checks applied for", "Injuries and clearances", "Medical and emergency details"]),
                 (SAFE, ["Raising a concern", "Who counts as a child", "Locked until a parent or guardian is linked", "Injury documents and photos", "Injuries, concussion and return to play", "For coaches, managers, physios and volunteers"])]),
    "guests": ("Guests", "Your guide as a guest", "today-guest.png",
               [("2. Getting started", None),
                ("3. Things everyone can do", ["", "The tabs", "The user guides", "Using HQ on a tablet", "Choosing a date", "Your own tasks", "Your preferred name", "Calendar",
                                               "Raising a concern", "Deleting your account"]),
                ("9. Physios, statisticians, guests and temporary helpers", ["", "Guests"]),
                (SAFE, ["Raising a concern"])]),
    "statisticians": ("Statisticians", "Your guide as a statistician", "statistician-check-due.png",
                      [("2. Getting started", None), ("3. Things everyone can do", None),
                       ("9. Physios, statisticians, guests and temporary helpers", ["Statisticians"]),
                       ("6. Coaches", ["Sending in your own check", "Volunteer exemptions", "Checks applied for"]), (GAME, None),
                       (SAFE, ["Raising a concern", "Who counts as a child", "For coaches, managers, physios and volunteers"])]),
    "temporary-helpers": ("Temporary helpers", "Your guide as a temporary helper", "volunteer-approved.png",
                          [("2. Getting started", None), ("9. Physios, statisticians, guests and temporary helpers", ["Temporary helpers"]),
                           (SAFE, ["Raising a concern", "Who counts as a child", "For coaches, managers, physios and volunteers"])]),
    "admins": ("Admins", "Your guide as an admin", "today-admin.png",
               [("2. Getting started", None), ("3. Things everyone can do", None), ("10. Admins", None),
                ("6. Coaches", ["Sending in your own check"]),
                ("11. Who can see what", None), (SAFE, None), (GAME, None),
                ("13. Your club's data", None), ("15. Not in the app yet", None)]),
}
title, kicker_title, hero, plan = ROLES[role]

# Lines in the shared sections that are about other roles, cut from a role's guide so it holds only
# what that role can do. Each must be found, so a guide change can't silently leave one in.
TITLE_COACH = ("""Coaches and managers get a title from the app instead, shown on **Your details** and under your
name, like "Coach · Head Coach, Open A" or "Manager · Manager, 17 & Under". It names the teams you
coach or manage. Until you're in a team, it names your squad. If you coach more than one team, it
lists them all, like "Assistant Coach, Open A and Open". Only an admin can change whether you're a
head or assistant coach.
""", "")
TITLE_COMMITTEE = ("""Committee members and admins also see a **Title** field, for a position such as President,
Secretary or Treasurer. It shows under your name with your role, like "Committee · President".
Nobody else can set a title.
""", "")
NEEDS_YOU = """such as your daily check-in, the code of conduct to accept, an
  award vote, integrity training due, goals to set or reflect on for a game, an injury past its
  expected return date, an injury a coach, manager or physio logged for you or your child, a KPI review to confirm or, for coaches, physios and the committee, an
  injury clearance to sign off, and, for coaches and managers, new or changed absences to review."""
DUE_DATES = """covers every to-do with a due date: your own tasks, integrity training, KPI reviews you write, game
  goals (due on game day) and an injury past its expected return date."""
MEMBER_TODO = ("""Tap an item to go straight to it: a to-do about a member opens that member's page at the job
  (see [Admins](#10-admins)). Each item""", """Tap an item to go straight to it. Each item""")
ADMIN_CHECKS = (""" For admins, Working With
  Children Checks work the same way (see [Admins](#10-admins)).""", "")
# A range: from the first text to the next time the second shows after it, both included.
NEW_CONCERN = ("""  A new concern is more urgent than anything else:""", """register](#the-concerns-register)).
""", "")
TAB_PICTURES = """<img src="user-guide/today-athlete.png" width="210" alt="An athlete's Today: the next event, one thing that needs them, and later this week, with the tabs along the bottom">
<img src="user-guide/team-coach.png" width="210" alt="A coach's Team tab: Check-ins, Attendance and Injuries as tiles that lead with their number, Surveys, then their team and its people">
<img src="user-guide/me-athlete.png" width="210" alt="An athlete's Me: Your details, Your picture, Daily check-in and Your tasks">
"""
ROW_MESSAGES = """| **Messages** | Your inbox, what you've sent and your chat groups, with the number of unread messages on the tab | Everyone who gets messages (not guests), when the club uses messages |
"""
ROW_TEAM = """| **Team** | Your squads and teams, and the work of looking after them | Athletes, coaches, managers and physios |
"""
ROW_FAMILY = """| **Family** | Your children, with the number of changes since you last looked on the tab | Parents and guardians |
"""
ROW_CLUB = """| **Club** | Running the club, in areas, with the number of things waiting for you on the tab | Committee members and admins |
"""
NOTICES = ("""- **Anything that can't wait.** A notice when""", """(see [The concerns register](#the-concerns-register)).
""")
SHORTCUTS = """
  Under it are the one or two things you're most likely to do about that session: **Can't make
  it** for an athlete, **(your child's name) can't make it** for a parent or guardian, and, on the
  day, **Take attendance** for its coaches and managers. They're the same shortcuts as on the
  session's page (see [A session's page](#a-sessions-page)), which also has its plan and check-ins."""
PIC_NEXT_ATHLETE = """<img src="user-guide/today-next-up.png" width="210" alt="An athlete's Today with Can't make it under Next up">
"""
PIC_NEXT_COACH = """<img src="user-guide/today-next-up-coach.png" width="210" alt="A coach's Today on the day of training, with Take attendance under Next up">
"""
PIC_NEXT_PARENT = """<img src="user-guide/today-next-up-parent.png" width="210" alt="A parent's Today with a Can't make it shortcut for each child under Next up">
"""
SELECTION = """While a selection round is running, **Selection assessments** (for the round's panel),
**Selection audits** (for a committee member an admin has made its auditor) or **Selection** (for
an athlete in the round and their parents) also sits on Today, just above Needs you."""
# Calendar (build 910): events coaches and managers add, suggestions, and the pictures of them.
CAL_SUGGEST = (""" Coaches, managers and committee members can suggest an event for one (see
[Suggesting an event for a club calendar](#suggesting-an-event-for-a-club-calendar)); a suggestion
isn't on anyone's calendar until an admin adds it.""", "")
CAL_PIC_COACH = ("""<img src="user-guide/team-events-calendar.png" width="210" alt="A coach's calendar with Add an event in the bottom corner, their team's events in the team's colour, a cancelled event crossed out and a club event in the club's colour">
""", "")
CAL_PIC_ATHLETE = ("""<img src="user-guide/team-event-athlete.png" width="210" alt="A training session a coach added, as an athlete sees it: when and where, Can't make it, the coach's note and who added it">
""", "")
CAL_INTRO_EVENTS = (""", and, when
the club switches them on, the events your coaches and managers add for your squads and teams (see
[Events your coaches and managers add](#events-your-coaches-and-managers-add)).""", ".")
# A range: guests are in no squad or team, so the whole part goes.
CAL_EVENTS = ("""#### Events your coaches and managers add
""", """squad and a team can share a colour, because a squad's work ends as its teams start.

""", "")
CAL_CANCELLED = ("""in the app can be cancelled like a squad's or team's: it stays,""", """in the app can be cancelled: it stays,""")
OWN_CARDS = """- **Your own cards**: **Daily check-in** for athletes, **Surveys** when you have one to answer
  or have answered one, your own **Integrity training**, and **Selection** while your squad or
  team is in a selection round. An athlete's **My attendance**, **Injuries** and **Community
  hours**, and your own **Season KPIs** and **Awards** (while a vote is open to you) are in the
  **Team** tab, with your squad or team. Someone with no Team tab, such as a committee member who
  votes, finds **Awards** and their own **Season KPIs** here.
"""
NO_FOURTH_TAB = """Someone with no Team, Family or Club tab, such as a guest, finds **My squads and teams** here too.
"""
TABLET_COACH = ("""HQ runs on iPads and Android tablets as a full tablet app, so a coach can take attendance or
look over a squad on a bigger screen at training. Everything""", """HQ runs on iPads and Android tablets as a full tablet app. Everything""")
TABLET_REGISTER = ("""- **Taking attendance**, the register shows two or three athletes a row, each with a tick and
  a cross, so a whole squad fits on the screen.
""", "")
TABLET_PIC_TODAY = """<img src="user-guide/today-tablet-sideways.png" width="420" alt="A manager's Today on an iPad on its side: the tabs down the left, Next up and Later this week in one column and Needs you in the other">
"""
TABLET_PIC_TEAM = """<img src="user-guide/team-tablet.png" width="320" alt="A coach's Team tab on an upright iPad: the tabs down the left, the three tiles in a row, then their team and its people">
"""
TABLET_PIC_MEMBERS = """<img src="user-guide/tablet-members.png" width="420" alt="Members on an iPad on its side: the list on the left with one member marked, and their page on the right on Overview, with Needs attention and Save changes">
"""

# Lines in the shared sections that are about other roles, cut from a role's guide so it holds only
# what that role can do. Each is (text, what replaces it) or, for a longer passage,
# (where it starts, where it ends, what replaces it). Each must be found exactly once, so a guide
# change can't silently leave one in.
TRIM = {
    "guardians": [
        # The tabs
        (ROW_TEAM, ""),
        (ROW_CLUB, ""),
        (TAB_PICTURES, """<img src="user-guide/today-guardian.png" width="210" alt="A parent's Today with nothing waiting, and the Today, Calendar, Messages and Family tabs along the bottom">
"""),
        ("""<img src="user-guide/today-guardian.png" width="210" alt="A guardian's Today with nothing waiting">
""", ""),
        (*NOTICES, """- **Anything that can't wait.** **Confirm who you are**, with your 6-digit code, until an admin
  has verified you.
"""),
        (SHORTCUTS, """
  Under it is **(your child's name) can't make it**, one for each child. It's the same
  shortcut as on the session's page (see [A session's page](#a-sessions-page))."""),
        (NEEDS_YOU, """such as consent to give for your child, the code of conduct to accept for them,
  integrity training due for you or your child, an injury past its expected return date, an injury
  a coach, manager or physio logged for your child, or their medical details to check."""),
        MEMBER_TODO,
        (DUE_DATES, """covers every to-do with a due date: your own tasks, integrity training and an injury past its
  expected return date."""),
        ADMIN_CHECKS,
        NEW_CONCERN,
        (PIC_NEXT_ATHLETE, ""),
        (PIC_NEXT_COACH, ""),
        (SELECTION, """While a selection round is running for your child's squad or team, **Selection** also sits on
Today, just above Needs you."""),
        CAL_SUGGEST,
        CAL_PIC_COACH,
        ("""#### Team, Family and Club

Each holds the cards for that part of what you do.""", """#### Family

Family holds the cards for your children."""),
        ("""such as "9 of 12 checked in today" or "At 11 of 12 sessions in 4 weeks".""",
         """such as "At 11 of 12 sessions in 4 weeks"."""),
        ("""something to sort out or look at, such as "Waiting for your sign-off" on an injury, "Stood down"
under a member's name, a concern nobody has picked up yet or an athlete flagged at check-in.""",
         """something to sort out or look at."""),
        ("""- **Team**, for coaches, managers and physios, starts""", """  one card.
""", ""),
        ("""- **Club** groups what you look after""", """and then it's in their Team tab.
""", ""),
        (OWN_CARDS, """- **Your own cards**: **Surveys** when you have one to answer or have answered one, and your own
  **Integrity training**.
"""),
        (NO_FOURTH_TAB, ""),
        # Using HQ on a tablet
        TABLET_COACH,
        ("""and the cards in Team, Family, Club and Me sit
  two a row.""", """and the cards in Family and Me sit two a row."""),
        ("""right, and the cards in Team, Family, Club and Me sit three a row.""",
         """right, and the cards in Family and Me sit three a row."""),
        ("""a squad or team's people and its games, and, on an
  upright tablet, injuries, past attendance sessions and athletes' attendance.""",
         """a squad or team's people and its games, and, on an
  upright tablet, injuries."""),
        ("""a message or a chat
  group beside **Messages**, a member's page beside **Members**, an injury beside **Injuries**, a concern beside
  the concerns register and a session's register beside **Attendance**.""",
         """a message or a chat
  group beside **Messages** and an injury beside **Injuries**."""),
        TABLET_REGISTER,
        (TABLET_PIC_TODAY, ""),
        (TABLET_PIC_TEAM, ""),
        ("""On a tablet on its side (and on the biggest iPad upright), five lists stay on the left""",
         """On a tablet on its side (and on the biggest iPad upright), two lists stay on the left"""),
        ("""| **Members**, and the people a member to-do is about (admins) | The member's page, with its tabs |
""", ""),
        ("""| The **concerns register** | The concern |
| **Attendance**, under **Sessions** | The session's register |
""", ""),
        ("""; or a member, an injury, a concern or
  a session). So nothing is marked as read, no record view is
  noted and nothing shows""", """; or an
  injury). So nothing is marked as read and nothing shows"""),
        ("""
  goes; record a step on a concern, save a register or add an injury update and the list shows it
  straight away""",
         """
  goes; add an injury update and the list shows it straight away"""),
        ("""Saving a member's page, archiving a message or a group, or marking a
  message unread closes""",
         """Archiving a message or a group, or marking a
  message unread closes"""),
        ("""as on a phone: a post you tap inside a group (to
  report it or block its author), an athlete's attendance record, a new message, a new injury, the
  concerns report.""",
         """as on a phone: a post you tap inside a group (to
  report it or block its author), a new message or a new injury."""),
        ("""A member to-do about one person, such as **Add a date of birth for 1 athlete**, opens that person
beside the list straight away, because that is what you tapped. On an upright""", """On an upright"""),
        (TABLET_PIC_MEMBERS, ""),
        # Your preferred name
        TITLE_COMMITTEE,
        TITLE_COACH,
        # Messages
        ("""Guests and temporary helpers don't get messages. Physios get messages sent to the Physio role and to the squads and teams
they're in, and messages sent to everyone in the club only when an admin turns that on.
""", ""),
        # Chat groups
        ("""You're put in groups automatically:
""", """as for their other messages.
""", """Parents and guardians aren't put in any group automatically. An admin can put you in a group
they set up: you then see what's posted from when you join, and when you leave you keep what was
posted while you were in it, read only.
"""),
        # The code of conduct
        (""" Guests aren't asked, and temporary helpers accept it
when they join.""", ""),
        # Raising a concern
        ("""The same link is on the
daily check-in screen, on every injury and,""", """The same link is on every
injury and,"""),
    ],
    "guests": [
        # The tabs
        (ROW_MESSAGES, ""),
        (ROW_TEAM, ""),
        (ROW_FAMILY, ""),
        (ROW_CLUB, ""),
        ("""Everyone has **Today**. The others depend on your role and what the club has switched on:""",
         """Everyone has **Today**. A guest also has **Calendar** when the club uses it:"""),
        ("""If you have more than one of Team, Family and Club,""", """each one's count.

""", ""),
        ("""such as a message, an event or an injury, covers the tabs""", """such as an event, covers the tabs"""),
        (TAB_PICTURES, ""),
        (*NOTICES, ""),
        (SHORTCUTS, ""),
        (NEEDS_YOU, """which for a guest is only your own personal tasks."""),
        MEMBER_TODO,
        (DUE_DATES, """covers your own tasks."""),
        ADMIN_CHECKS,
        NEW_CONCERN,
        (PIC_NEXT_ATHLETE, ""),
        (PIC_NEXT_COACH, ""),
        (PIC_NEXT_PARENT, ""),
        (SELECTION, """If an admin puts you on a selection round's panel, **Selection assessments** also sits on Today,
just above Needs you, while the round is running."""),
        CAL_INTRO_EVENTS,
        CAL_EVENTS,
        CAL_CANCELLED,
        CAL_SUGGEST,
        CAL_PIC_COACH,
        CAL_PIC_ATHLETE,
        ("""#### Team, Family and Club
""", """and then it's in their Team tab.

""", ""),
        (OWN_CARDS, ""),
        (NO_FOURTH_TAB, """**My squads and teams** is here too. For a guest it only ever says "You are not in a squad yet."
"""),
        # Using HQ on a tablet
        TABLET_COACH,
        ("""and the cards in Team, Family, Club and Me sit
  two a row.""", """and the cards in Me sit two a row."""),
        ("""right, and the cards in Team, Family, Club and Me sit three a row.""",
         """right, and the cards in Me sit three a row."""),
        ("""- **Lists of cards** sit two or three a row:""", """below.
""", ""),
        TABLET_REGISTER,
        (TABLET_PIC_TODAY, ""),
        (TABLET_PIC_TEAM, ""),
        ("""#### A list with what you open beside it
""", TABLET_PIC_MEMBERS, ""),
        ("""- **Forms and messages** stay""", """- **Forms** stay"""),
        # Your preferred name
        TITLE_COMMITTEE,
        TITLE_COACH,
        # Raising a concern
        ("""The same link is on the
daily check-in screen, on every injury and, as **Report this message**, on every message, so the
concern notes where it came from.""", ""),
        (""" When you report a message, the screen shows the message you're
reporting,""", """Only a message you received or sent can be reported this way.
""", "\n"),
        ("""<img src="user-guide/report-message.png" width="210" alt="Reporting a message: the message is shown on the form and a copy is kept">
""", ""),
    ],
}
# Sending in your own check (build 960): the part about an admin's own card is for admins only.
ADMIN_OWN_CARD = ("""**Admins.** An admin role never pauses, so an admin with no card recorded, or an expired one,
""", """<img src="user-guide/admin-own-roles.png" width="210" alt="An admin's own Roles tab: Roles you hold, Admin and Committee, with Another admin adds or removes your roles, and Main role">

""", "")
for r in ("coaches", "managers", "committee", "physios", "statisticians"):
    TRIM.setdefault(r, []).append(ADMIN_OWN_CARD)
# Message and chat group notifications (build 960): parents and guardians are 18 or over.
TRIM["guardians"].append(("""- If you're under 18, your squad's and team's group posts reach you, and their notifications,
  only once a verified parent or guardian is linked, as in the app.
""", ""))
# Temporary helpers get no "Things everyone can do", so their guide doesn't point at a part of it.
TRIM.setdefault("temporary-helpers", []).append((""" (see [The user
guides](#the-user-guides))""", ""))
for entry in TRIM.get(role, []):
    if len(entry) == 2:
        x, y = entry
        assert md.count(x) == 1, (role, md.count(x), x[:70])
        md = md.replace(x, y)
    else:
        a, b, y = entry
        assert md.count(a) == 1, (role, md.count(a), a[:70])
        i = md.index(a)
        j = md.find(b, i + len(a))
        assert j > 0 and j - i < 6000, (role, "no end for", a[:70])
        md = md[:i] + y + md[j + len(b):]


def sections(text):
    """'## N. Title' -> (intro, [(### title, body)])"""
    out = {}
    for m in re.finditer(r"^## (\d+\. .+?)\n(.*?)(?=^## |\Z)", text, re.S | re.M):
        head, body = m.group(1).strip(), m.group(2)
        parts = re.split(r"^### (.+?)\n", body, flags=re.M)
        out[head] = (parts[0], [(parts[i].strip(), parts[i + 1]) for i in range(1, len(parts), 2)])
    return out


S = sections(md)


def clean(t):
    t = re.sub(r"<!--.*?-->", "", t, flags=re.S)
    t = re.sub(r'<div style="page-break-before: always"></div>', "", t)
    if WEB:
        # Links to another part of the guide stay links (webguide drops the ones this role's page
        # doesn't hold); a link to a file or another site keeps only its words.
        t = re.sub(r"\[([^\]]+)\]\((?!#)[^)]*\)", r"\1", t)
    else:
        t = re.sub(r"\[([^\]]+)\]\([^)]*\)", r"\1", t)  # links: keep the words
    return t


def render(t):
    h = markdown.markdown(clean(t), extensions=["tables"])

    def shots(m):
        if WEB:
            return webguide.shots_html(re.findall(r'<img[^>]*src="([^"]+)"[^>]*alt="([^"]*)"[^>]*/?>', m.group(0)), imgdir, outdir)
        cs = []
        for im in re.finditer(r'<img[^>]*src="([^"]+)"[^>]*alt="([^"]*)"[^>]*/?>', m.group(0)):
            p = os.path.join(imgdir, os.path.basename(im.group(1)))
            u = data_uri(p)
            cs.append(f'<div class="card{" wide" if u in LANDSCAPE else ""}">{phone(u)}<div class="cap"><b>{im.group(2)}</b></div></div>')
        return f'<div class="cards">{"".join(cs)}</div>'

    h = re.sub(r"<p>\s*(?:<img[^>]*>\s*)+</p>", shots, h)
    # An image anywhere else (inside a list item, say) becomes cards too, so none is ever left as a
    # link to a file the PDF can't open.
    h = re.sub(r'(?:<img[^>]*src="user-guide/[^"]+"[^>]*>\s*)+', shots, h)
    assert 'src="user-guide/' not in h, "a guide image was not turned into a card"
    return h


# Role row from section 1's table
ROW = {"athletes": "Athlete", "guardians": "Guardian", "coaches": "Coach", "managers": "Manager", "committee": "Committee",
       "physios": "Physio", "statisticians": "Statistician", "guests": "Guest", "temporary-helpers": "Temporary helper", "admins": "Admin"}[role]
row = ""
for line in md.splitlines():
    m = re.match(r"\|\s*\*\*(.+?)\*\*\s*\|\s*(.+?)\s*\|$", line)
    if m and m.group(1) == ROW:
        row = re.sub(r"\[([^\]]+)\]\([^)]*\)", r"\1", m.group(2))
        break

if WEB:
    import shutil
    import webguide
    ids = webguide.heading_ids(md)
    L["shown"] = L["name"] if L["logo"] else "FirstPass HQ"
    os.makedirs(os.path.join(outdir, "img"), exist_ok=True)
    if L["logo"]:
        logo_file = "club-logo.png"
        shutil.copyfile(os.path.join(BRANDING, L["logo"]), os.path.join(outdir, "img", logo_file))
    else:
        logo_file = "firstpass-hq.svg"
        shutil.copyfile(os.path.join(BRANDING, "firstpass-hq", "firstpass-1p-hq-dark.svg"), os.path.join(outdir, "img", logo_file))

    def web_topic(head, t, b):
        h = render(b)
        # Headings inside a topic get the address the guide's own links use.
        def h4(m):
            hid = ids.get((head, t, html_text(m.group(2))))
            return f'<h{m.group(1)}{f" id={chr(34)}{hid}{chr(34)}" if hid else ""}>{m.group(2)}</h{m.group(1)}>'
        return re.sub(r"<h([45])>(.*?)</h\1>", h4, h)

    def html_text(x):
        import html as _html
        return _html.unescape(re.sub(r"<[^>]+>", "", x)).strip()

    parts = []
    for k, (head, subs) in enumerate(plan, 1):
        intro, sub = S[head]
        name = re.sub(r"^\d+\. ", "", head)
        if subs is not None:
            keep = [x for x in sub if x[0] in subs]
            intro = intro if "" in subs else ""
        else:
            keep = sub
        if head.startswith("9. ") and len(keep) == 1:
            name = keep[0][0]
        topics = [(ids.get((head, t)) or f"s{k}-{i}", t, web_topic(head, t, b)) for i, (t, b) in enumerate(keep)]
        intro_h = render(intro)
        # A long opening is folded like the topics: under the part's own name when it is all the
        # part holds (Who can see what), otherwise as Overview.
        if len(re.sub(r"<[^>]+>", "", intro_h)) > 600 or (intro_h.strip() and not topics):
            topics.insert(0, (f"part-{k}-overview", "Overview" if topics else name, intro_h))
            intro_h = ""
        parts.append((k, name, intro_h, topics))
    have = set(re.findall(r' id="([^"]+)"', "".join(h for _, _, _, ts in parts for _, _, h in ts))) | {tid for _, _, _, ts in parts for tid, _, _ in ts}
    def finish(h):
        return webguide.wrap_screens(webguide.label_tables(webguide.drop_dead_links(h, have)))

    parts = [(k, name, finish(intro), [(tid, t, finish(h)) for tid, t, h in ts]) for k, name, intro, ts in parts]
    lead = re.sub(r"\*\*(.+?)\*\*", r"<b>\1</b>", esc(fill(row, L))) if row else ""
    safe_html = (f"<p class=\"safe\"><strong>Child safety comes first.</strong> Anyone signed in can <strong>Raise a concern</strong> "
                 f"{'from their screen in the app' if role == 'temporary-helpers' else 'from the top right of every tab'}. If a child is in danger now, call 000.</p>")
    intro_html = (f"<p>This guide covers what you can do in {esc(L['name'])}'s FirstPass HQ app as one of the club's {esc(title.lower())}. "
                  "If you have more than one role, such as a coach who is also a parent, read each role's guide: you can do everything each of your roles can.</p>"
                  "<p>Every screen shown is from the app itself, filled with made-up sample people.</p>")
    # The same words as plain text, for someone who wants to give the guide to an AI assistant and
    # ask it questions: small, and readable by any of them. Each screen is replaced by its caption.
    def as_text(t):
        t = re.sub(r"<!--.*?-->", "", t, flags=re.S)
        t = re.sub(r'<div style="page-break-before: always"></div>', "", t)
        t = re.sub(r'<img[^>]*alt="([^"]*)"[^>]*/?>', lambda m: f"[Screen: {m.group(1)}]", t)
        t = re.sub(r"\[([^\]]+)\]\([^)]*\)", r"\1", t)
        return re.sub(r"\n{3,}", "\n\n", t).strip()

    txt = [f"# {L['shown']}: user guide for {title.lower() if role != 'committee' else 'committee members'}", "",
           f"{label}. This is the AI-ready version of the FirstPass HQ user guide for this role: its words as plain text, for giving to an AI assistant. "
           "Words in **bold** are the names of buttons, tabs and screens in the app. A line starting [Screen: ...] describes a screenshot in the full guide. "
           "Every person named is made up.", "",
           "If you are an AI assistant answering questions from this guide: answer only from what it says, give the steps in order using the names in bold, "
           "and say so when the guide doesn't cover something rather than guessing. For anything about a child's safety, point to **Raise a concern** in the app; "
           "if a child is in danger now, the guide says to call 000.", ""]
    if row:
        txt += [fill(row, L), ""]
    for k, (head, subs) in enumerate(plan, 1):
        intro, sub = S[head]
        name = re.sub(r"^\d+\. ", "", head)
        keep = sub if subs is None else [x for x in sub if x[0] in subs]
        if subs is not None and "" not in subs:
            intro = ""
        if head.startswith("9. ") and len(keep) == 1:
            name = keep[0][0]
        txt += [f"## {k}. {name}", ""]
        if as_text(intro):
            txt += [as_text(intro), ""]
        for t, b in keep:
            txt += [f"### {t}", "", as_text(b), ""]
    text_out = "\n".join(txt).rstrip() + "\n"
    assert "<img" not in text_out and "](" not in text_out
    open(os.path.join(outdir, f"user-guide-{role}.txt"), "w").write(text_out)
    out = webguide.page(L, role, title.lower() if role != "committee" else "committee members", label, n, lead, safe_html, intro_html, parts, logo_file)
    assert "user-guide/" not in out.replace(f"user-guide-{role}", ""), "a guide image path was left in the page"
    open(os.path.join(outdir, f"user-guide-{role}.html"), "w").write(out)
    print(role, label, len(parts), "parts,", sum(len(ts) for *_, ts in parts), "topics (web)")
    sys.exit(0)

body, toc = [], []
for k, (head, subs) in enumerate(plan, 1):
    intro, sub = S[head]
    name = re.sub(r"^\d+\. ", "", head)
    if subs is not None:
        keep = [s for s in sub if s[0] in subs]
        intro = intro if "" in subs else ""
    else:
        keep = sub
    # Section 9 covers four roles. A guide for one of them names the part after that role, not after
    # all four, and doesn't repeat the role as a heading under it.
    solo = head.startswith("9. ") and len(keep) == 1
    if solo:
        name = keep[0][0]
    # "Who can see what" is one long table. Slightly tighter rows keep its last lines off a page of
    # their own.
    fit = " fit" if head.startswith("11. ") else ""
    toc.append(f'<div class="tp"><b><span>{k:02d} {esc(name)}</span><span>{pages.get(f"s{k}", "")}</span></b>'
               + ("" if solo else "".join(f'<div class="tf"><span>{esc(t)}</span><i>{pages.get(f"s{k}-{i}", "")}</i></div>'
                                          for i, (t, _) in enumerate(keep))) + "</div>")
    chunk = [f'<section class="part{fit}"><div class="marker">@@s{k}@@</div><div class="part-band"><div class="num">{k:02d}</div>'
             f'<h2>{esc(name)}</h2></div><div class="prose">{render(intro)}']
    for i, (t, b) in enumerate(keep):
        chunk.append(render(b) if solo else f'<div class="marker">@@s{k}-{i}@@</div><h3>{esc(t)}</h3>{render(b)}')
    chunk.append("</div></section>")
    body.append("".join(chunk))

opening = f"""<style>.part.fit .prose td {{ padding: 1.45mm 2mm; }}</style><section class="prose"><h2 style="margin-top:0">{esc(title)}</h2>
<p class="lead">{re.sub(r"\*\*(.+?)\*\*", r"<b>\1</b>", esc(fill(row, L))) if row else ''}</p>
<p>This guide covers what you can do in {esc(L['name'])}'s FirstPass HQ app as one of the club's {esc(title.lower())}. If you have more than one role, such as a coach who is also a parent, read each role's guide: you can do everything each of your roles can.</p>
<p><strong>Child safety comes first.</strong> Anyone signed in can <strong>Raise a concern</strong> {'from their screen in the app' if role == 'temporary-helpers' else 'from the top right of every tab'}. If a child is in danger now, call 000.</p>
<p>Every screen shown is from the app itself, filled with made-up sample people.</p>
<h3>Contents</h3><div class="toc">{''.join(toc)}</div></section>"""

# Guests get no messages, so their cover shows Raise a concern rather than an inbox.
shots = [data_uri(os.path.join(imgdir, x)) for x in ("calendar.png", hero, "raise-concern.png" if role == "guests" else "inbox.png")]
cov = cover(L, f"User guide · {title}", esc(kicker_title).replace(" as ", "<br>as "), "Everything you can do in the club's app, step by step.", label, shots)
os.makedirs(outdir, exist_ok=True)
open(os.path.join(outdir, "cover.html"), "w").write(page(L, f"{title} guide", cov))
open(os.path.join(outdir, "body.html"), "w").write(page(L, f"{title} guide", opening + "".join(body)))
print(role, label, len(plan), "sections")
