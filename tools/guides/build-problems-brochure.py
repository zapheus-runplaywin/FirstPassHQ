"""Builds the FirstPass HQ problems brochure: seven problems, one spread each, then game day (20 pages).

Usage: python3 build-problems-brochure.py <edition> <repo> <images dir> <out dir> [pages.json]
  edition: thunder | warriors | generic
  <repo>: a checkout of main (build number, app version)
  <images dir>: screenshots by their docs/user-guide names in the edition's look
Writes <out dir>/cover.html, body.html and back.html. make-problems-brochure.py runs make.py and adds
back.html full-bleed at the end.

Page plan: 1 cover; 2-3 "Sound familiar?" and the seven answers (a spread); 4-17 one spread per
problem (left: the problem in the club's voice and what it costs; right: how FirstPass HQ solves it,
with three screen cards); 18-19 "And on game day": FirstPass Vantage and Vision, with FirstPass Studio
named as a separate product; 20 back cover. Spreads start on even pages so they face each other in print.

Structure approved by Matt (2026-10-16). Every claim matches docs/user-guide.md at the build it's made from (last checked at build 854).
No prices, quotes, invented figures or customer names. Shared look from cardstyle.py; the CSS here
is only this brochure's.
"""
import os, sys
from cardstyle import look, esc, data_uri, cover, phone, page, build_label

edition, repo, imgdir, outdir = sys.argv[1:5]
L = look(edition)
n_build, label = build_label(repo)
thunder, generic = edition == "thunder", edition == "generic"
CLUB = "your club" if generic else L["name"]


def img(name):
    return data_uri(os.path.join(imgdir, name + ".png"))


def cards(*items):
    """Three screen cards in a row: the phone above a short title and caption (our own HTML copy)."""
    return ('<div class="pcards">' + "".join(
        f'<div class="pcard">{phone(img(n))}<div class="pcap"><b>{t}</b><span>{d}</span></div></div>'
        for n, t, d in items) + "</div>")


body = []


def pg(cls, inner):
    body.append(f'<section class="b-page {cls}">{inner}</section>')


# ------------------------------------------------------------------ the seven problems
P = [
    dict(q="We can&rsquo;t prove we keep children safe.",
         short="We can&rsquo;t prove we keep children safe.",
         voice="Checks live in a spreadsheet, consent on paper. If a parent asked who has looked at their "
               "child&rsquo;s injury, we couldn&rsquo;t tell them.",
         cost=["A lapsed Working With Children Check that nobody noticed",
               "Adults messaging juniors with no parent copied in",
               "Consent forms in a drawer, out of date",
               "Nothing to show the board, the governing body or a worried parent"],
         ans="Safety you can show.",
         lede="Child safety isn&rsquo;t a policy in a drawer. It&rsquo;s how the app works, and it leaves a record.",
         ticks=["<b>Checks enforced.</b> Working With Children Checks recorded, validated and tracked to expiry. "
                "A coach, manager, physio, statistician or committee role pauses once the expiry date passes, and admins are reminded 60 days ahead.",
                "<b>Two-deep messaging.</b> No direct messages or replies to messages. Parents and guardians are copied on every message to and from an under 18, and on every post in their child&rsquo;s chat groups.",
                "<b>Locked until a parent is linked.</b> A child&rsquo;s app opens only once an admin links a verified parent.",
                "<b>Consent first.</b> Coaches see a child&rsquo;s check-ins, and coaches, physios and screened committee members their injuries, only once a parent consents. Admins never see check-in answers.",
                "<b>Views logged.</b> When anyone but the child or a parent opens their injuries, check-ins, goals, KPIs, medical details, named survey answers or member record, it&rsquo;s recorded, and parents can read the list.",
                "<b>Raise a concern</b> from anywhere, name hidden if you like. It never goes to the person it names.",
                "<b>Board-ready.</b> Admins save the checks report, the under 18s report and the concerns register as PDFs for the board, and screened committee members read the checks report themselves."],
         shots=[("role-paused", "Checks, enforced", "Once a check expires, the role pauses until an admin accepts the renewed card."),
                ("consent", "Consent, in the app", "Parents choose who sees check-ins and injuries. Every change is kept."),
                ("records-guardian", "Who has looked", "Every adult who opened a child&rsquo;s records, and when.")]),
    dict(q="Volunteers are drowning in admin.",
         short="Volunteers are drowning in admin.",
         voice="Training times go out on three group chats. The spreadsheet is out of date by Tuesday. "
               "The same few people chase everyone, every week.",
         cost=["Messages lost in group chats, with no idea who read them",
               "Fixtures, training times and forms in different places",
               "Spreadsheets and paper forms to keep in step",
               "Hours of chasing that should go into netball"],
         ans="One app. Less chasing.",
         lede="Messages, calendar, attendance and to-dos in one place, for every role at the club.",
         ticks=["<b>Messages with read receipts.</b> Send to a squad, team or the whole club, and see exactly who has read each one.",
                "<b>One calendar.</b> Club, squad and team calendars, with PlayHQ fixtures pulled in.",
                "<b>Attendance on the phone</b>, with reported absences already on the register.",
                "<b>A to-do list that chases for you.</b> Check-ins, votes, training and sign-offs stay on the right person&rsquo;s list until they&rsquo;re done.",
                "<b>No member passwords.</b> Everyone signs in with Google or Apple, and an admin approves each member."],
         shots=[("read-receipts", "Read receipts", "Who has read the message, and when. No more chasing replies."),
                ("calendar", "One calendar", "Club, squad and team events together, filtered with a tap."),
                ("todo-personal", "One to-do list", "What the club needs from them, then their own tasks.")]),
    dict(q="Nobody knows who&rsquo;s coming.",
         short="Nobody knows who&rsquo;s coming.",
         voice="Thursday night, eight athletes missing and no idea why. Is she injured? Did someone already "
               "mark the roll?",
         cost=["Sessions planned for the wrong numbers",
               "Absences chased by text after the fact",
               "Nobody sure who&rsquo;s injured, or when they&rsquo;re back",
               "Two registers for one session, or none at all"],
         ans="Who&rsquo;s coming, and why not.",
         lede="Absences arrive before the session, with a reason, so coaches walk in knowing.",
         ticks=["<b>Absences reported ahead</b> by athletes or parents, with a reason from the club&rsquo;s list.",
                "<b>New or changed absences</b> on each coach&rsquo;s and manager&rsquo;s to-do list, and who&rsquo;s away in the next 4 weeks.",
                "<b>The register shows Away</b> with the reason, and <b>Injured</b> with the expected return, and nothing else about the injury.",
                "<b>No double registers.</b> If the same group&rsquo;s attendance was taken within 3 hours of the session&rsquo;s time, a warning shows who took it.",
                "<b>An attendance report</b> by period, squad or team, with absences counted by reason, saved as a PDF."],
         shots=[("report-absence", "Report an absence", "A few taps and a reason, up to 12 months ahead."),
                ("take-attendance-notes", "The register", "Who&rsquo;s away and why, and who&rsquo;s injured, before the first name is marked."),
                ("attendance-to-review", "Absences to review", "New and withdrawn absences, until the coach marks them reviewed.")]),
    dict(q="Injuries fall through the cracks.",
         short="Injuries fall through the cracks.",
         voice="A physio&rsquo;s note in someone&rsquo;s inbox. A text saying &ldquo;she&rsquo;s fine now&rdquo;. "
               "Then a player back on court, and nobody can say who cleared her.",
         cost=["Restrictions that never reach the coach",
               "Return dates that are guesses",
               "No sign-off before a player goes back on court",
               "Medical letters forwarded around by email"],
         ans="Every injury, from report to return.",
         lede="One record from the first report to a clearance two people have signed off.",
         ticks=["<b>Reported in the app</b> by the athlete or a parent, or logged at training by a coach, manager or physio, with the family told straight away.",
                "<b>Physio updates</b> from the physio, the athlete or a parent: what the physio said, new restrictions and a new return date.",
                "<b>Concussion, by the book.</b> If in doubt, sit them out. No clearance for 21 days, a doctor&rsquo;s clearance, and only a physio endorses it.",
                "<b>Two sign-offs, with proof.</b> A coach or physio endorses the letter (only physios, if the club chooses), then a different committee member or admin accepts it.",
                "<b>Under 18s:</b> no endorsement until a parent gives consent for injuries.",
                "<b>Documents open inside the app</b>, and every view and share is recorded."],
         shots=[("injury-athlete", "The injury, step by step", "Restrictions, return date and the steps to being cleared."),
                ("injury-concussion", "Concussion, by the book", "The earliest day clearance can be asked for, and who must sign it off."),
                ("accept-clearance", "The committee accepts", "Someone other than the endorser clears them to play.")]),
    dict(q="Coaches aren&rsquo;t developed. They&rsquo;re just found.",
         short="Coaches aren&rsquo;t developed. They&rsquo;re just found.",
         voice="We talk someone into taking a team, hand them a bag of bibs and hope. Nobody sits down with "
               "them until the season is over.",
         cost=["Assistant coaches left to work it out alone",
               "No plan, no review, no record of progress",
               "No record of what was coached, session to session",
               "Good assistants drifting away"],
         ans="A development plan for every assistant coach.",
         lede="With Season KPIs on, each assistant coach gets a plan from their head coach, and the committee can see it.",
         ticks=["<b>Set by the head coach.</b> Each assistant coach&rsquo;s KPIs or OKRs are their coaching development plan for the season.",
                "<b>Tracked and reviewed.</b> Both record progress, and each review is on the to-do list until it&rsquo;s written, then confirmed.",
                "<b>Seen by the committee.</b> The committee and admins see every plan, its progress and reviews, and can add to it.",
                "<b>Session plans on record</b>, with photos or files, shared with the other coaches, the athletes and their families.",
                "<b>For the board:</b> the Season KPIs and Session plans reports, saved as PDFs.",
                "<b>Season KPIs are off by default</b>: they appear when the club turns them on."],
         shots=[("kpis-committee", "Every coach&rsquo;s plan", "The committee sees each squad&rsquo;s coaches and their reviews."),
                ("kpis-review", "Reviews that happen", "Written by the coach, confirmed by the person it&rsquo;s for."),
                ("session-plan", "What was coached", "A plan for each session, read only for athletes and families.")]),
    dict(q="Governance lives in someone&rsquo;s head.",
         short="Governance lives in someone&rsquo;s head.",
         voice="Our registrar knows where everything is. When she steps down at the AGM, the club&rsquo;s "
               "memory goes with her.",
         cost=["Last season&rsquo;s squads rebuilt from scratch",
               "Training certificates scattered across inboxes",
               "Reports pulled together the night before the AGM",
               "A handover that depends on one person&rsquo;s laptop"],
         ans="Records that outlast the committee.",
         lede="Everything is kept in the club&rsquo;s own database, with who did what and when.",
         ticks=["<b>Seasons and rollover.</b> Start the next season, place returning members, archive the last. Nothing is deleted.",
                "<b>Selections.</b> Name teams from each squad, with final team athletes and training partners.",
                "<b>Integrity training</b> set by role and team, with certificates checked by the committee.",
                "<b>Reports as PDFs</b> on checks, under 18s, medical details, training, injuries, attendance and more. Screened committee members read the governance reports themselves.",
                "<b>Policy and conflict registers</b>: each policy&rsquo;s owner and review date, and conflicts of interest declared each season. Off until the club turns them on.",
                "<b>Record keeping.</b> The club sets how long each kind of record is kept, and old ones are removed each night once it&rsquo;s switched on. Concerns are never removed."],
         shots=[("seasons", "Seasons", "The change-over in three steps, with who is still to place."),
                ("training-review", "Certificates checked", "Approve each certificate, or send it back with a note."),
                ("reports", "Reports", "Each one shows on screen and saves as a PDF.")]),
    dict(q="Parents feel shut out, or let in too far.",
         short="Parents feel shut out, or let in too far.",
         voice="Some parents never hear a thing. Others are in a group chat with their child&rsquo;s coach "
               "at 10 pm. Neither feels right.",
         cost=["Parents finding out after the fact",
               "Children in chats and direct messages with adults",
               "Posts and photos travelling beyond the team",
               "No way to see who is looking at a child&rsquo;s information"],
         ans="In the loop. Not on social media.",
         lede="Parents see what their child sees. Children get a club app, not a social network.",
         ticks=["<b>What their child sees:</b> messages, calendar, check-ins, game goals, session plans, season KPIs, injuries and attendance.",
                "<b>What&rsquo;s changed:</b> new coaches in their child&rsquo;s teams, team moves, guardians, consents and injuries logged at training.",
                "<b>Consent in their hands.</b> Coaches see check-ins, coaches, physios and screened committee members see injuries, and coaches, managers and physios see medical details, each only once a parent consents.",
                "<b>Absences in a few taps</b>, with a reason, and their child&rsquo;s attendance at every session.",
                "<b>Who has looked:</b> each time someone opens their child&rsquo;s records, by name and time."],
         never=["Direct messages", "Replies to messages", "Feeds", "Profile pictures", "Following", "Likes"],
         shots=[("family-guardian", "A parent&rsquo;s Family tab", "A card for each child, saying where things stand for them."),
                ("activity-guardian", "What&rsquo;s changed", "New adults in their child&rsquo;s teams, as it happens."),
                ("goals-guardian-played", "Game goals", "Their child&rsquo;s goals, reflection and the coach&rsquo;s comments.")]),
]

# ------------------------------------------------------------------ cover
kicker = {"thunder": f"A briefing for the {L['name']} committee", "warriors": f"Prepared for {L['name']}",
          "generic": "FirstPass HQ · the club platform"}[edition]
sub = {"thunder": f"The seven problems every netball club knows, and how FirstPass HQ solves each one for {L['name']}.",
       "warriors": f"The seven problems every netball club knows, and how FirstPass HQ solves each one for {L['name']}.",
       "generic": "The seven problems every netball club knows, and how FirstPass HQ solves each one."}[edition]
cov = cover(L, kicker, "Seven problems.<br><span class='hl'>One app.</span>", sub, label,
            [img("read-receipts"), img("today-athlete"), img("take-attendance-notes")])
trio = '<div class="trio"><span>Safe</span><span>Secure</span><span>Simple</span></div>'
cov = cov.replace('<div class="phones">', trio + '<div class="phones">', 1)

# ------------------------------------------------------------------ 2-3 sound familiar? / the answers
pg("fam", f"""<div class="b-kicker">Sound familiar?</div>
<h1 class="b-h1">Seven problems<br><span class="hl">every club knows.</span></h1>
<p class="b-lede">Netball clubs run on volunteers. These are the problems we hear from committees, coaches and parents.</p>
<ol class="flist">{"".join(f'<li><span class="fn">{i + 1:02d}</span><span class="fq">&ldquo;{p["short"]}&rdquo;</span></li>' for i, p in enumerate(P))}</ol>
<div class="fnote"><b>What you read is what you get.</b> Every answer in this brochure is something the app does today.
Features a club has to turn on say so.</div>""")

FACTS = [("Not social media", "No direct messages, feeds, profile pictures or likes for under 18s."),
         ("Its own database", "Each club&rsquo;s records are kept apart from every other club&rsquo;s."),
         ("Google or Apple sign-in", "No member passwords, and an admin approves every member."),
         ("Reports as PDFs", "For the committee, the board or the governing body.")]
pg("ans", f"""<div class="b-kicker">How FirstPass HQ helps</div>
<h1 class="b-h1">One app.<br><span class="hl">Seven answers.</span></h1>
<p class="b-lede">Each problem gets a spread: what it costs your club today, and how the app solves it. Then a spread on game day.</p>
<ol class="alist">{"".join(f'<li><span class="fn">{i + 1:02d}</span><span>{p["ans"]}</span></li>' for i, p in enumerate(P))}</ol>
<div class="facts">{"".join(f'<div class="fact"><b>{t}</b><span>{d}</span></div>' for t, d in FACTS)}</div>""")

# ------------------------------------------------------------------ 4-17 one spread per problem
for i, p in enumerate(P):
    n = f"{i + 1:02d}"
    pg("prob", f"""<div class="pband">
<div class="pk">Problem {n} of 07</div><div class="pnum">{n}</div>
<h1>&ldquo;{p['q']}&rdquo;</h1>
<p class="pv">{p['voice']}</p>
<div class="pcost"><div class="pch">What it costs today</div><ul>{"".join(f"<li>{c}</li>" for c in p['cost'])}</ul></div>
<div class="pnext">How FirstPass HQ solves it &rarr;</div></div>""")
    never = ""
    if p.get("never"):
        never = (f'<div class="never"><span class="nl">Never for under 18s</span>'
                 + "".join(f"<span>{x}</span>" for x in p["never"]) + "</div>")
    pg("sol", f"""<div class="b-kicker">Problem {n} · The answer</div>
<h1 class="b-h1"><span class="hl">{p['ans']}</span></h1>
<p class="b-lede">{p['lede']}</p>
<ul class="ticks{' few' if sum(len(t) for t in p['ticks']) < 630 else ''}">{"".join(f"<li>{x}</li>" for x in p['ticks'])}</ul>{never}
{cards(*p['shots'])}""")

# ------------------------------------------------------------------ 18-19 game day: Vantage and Vision
GD_COST = ["Stats on paper that nobody reads until Monday",
           "A coach guessing in the huddle what&rsquo;s changed",
           "One more sign-in, and one more list of who may see what",
           "Children&rsquo;s names and numbers passed around on a sheet"]
GD_TICKS = ["<b>FirstPass Vantage, for the statistician.</b> One person with a tablet records the game in three taps an event: where on the court, who, and what. It keeps working without signal.",
            "<b>FirstPass Vision, for the coach.</b> The live view in the browser on their phone: the score, five conversion tiles, and an alert card only when a trend is clear.",
            "<b>Say this.</b> At each break Vision opens up to three points for the huddle, ranked by what the bench can change.",
            "<b>The same sign-in and checks as HQ.</b> Statisticians and admins record, and coaches and managers follow their own squads&rsquo; and teams&rsquo; games. Athletes, parents and the committee don&rsquo;t see game stats.",
            "<b>Live streams.</b> FirstPass Studio, a separate product, makes the stream graphics and can put these stats on screen. It names an under 18 with their own stats only with a parent&rsquo;s consent."]
pg("prob", f"""<div class="pband">
<div class="pk">And on game day</div><div class="pnum">+</div>
<h1>&ldquo;By the time we see the stats, the game&rsquo;s over.&rdquo;</h1>
<p class="pv">Someone keeps a tally on a clipboard. The coach reads it after the final whistle, if at all.</p>
<div class="pcost"><div class="pch">What it costs today</div><ul>{"".join(f"<li>{c}</li>" for c in GD_COST)}</ul></div>
<div class="pnext">FirstPass Vantage and Vision &rarr;</div></div>""")
pg("sol", f"""<div class="b-kicker">Game day · FirstPass Vantage and Vision</div>
<h1 class="b-h1"><span class="hl">Stats while they still matter.</span></h1>
<p class="b-lede">Two more FirstPass apps cover the game itself, and HQ decides who may record it and who may see it.</p>
<ul class="ticks">{"".join(f"<li>{x}</li>" for x in GD_TICKS)}</ul>
{cards(("vision-live", "Vision: live", "The score, an alert card and the conversion tiles."),
       ("vision-alerts", "Vision: alerts", "A card only when a trend is clear, and what it&rsquo;s measured from."),
       ("vision-break", "Vision: the break", "Up to three Say this points for the huddle."))}""")

# ------------------------------------------------------------------ back cover
NEXT = [("Walkthrough", "The seven problems and the president, coach, athlete and parent views, on screen."),
        ("Your club, set up", "Its own database, name, logo, colours and features."),
        ("Go live", "Members sign in with Google or Apple, and an admin approves each one.")]
who = "your committee" if (thunder or generic) else f"the {L['name']} committee"
cta_p = (f"See how FirstPass HQ would answer each of these problems for {CLUB}, shown to {who} in your own colours.")
logo = (f'<img class="logo" src="{L["logo_uri"]}">' if L["logo_uri"] else f'<img class="hq" style="height:14mm" src="{L["hq_dark"]}">')
back = f"""<section class="cover back">{logo}
<h1>Ready when<br><span class="hl">your club is.</span></h1>{trio}
<div class="cta"><div class="kicker">Your next step</div><div class="ctah">Book a committee walkthrough.</div><p>{esc(cta_p)}</p>
<div class="next">{"".join(f'<div class="nx"><b>{i + 1:02d}</b><h3>{t}</h3><p>{d}</p></div>' for i, (t, d) in enumerate(NEXT))}</div></div>
<div class="bar"><span><img src="{L['hq_dark']}" style="height:6mm;vertical-align:middle"></span><b>A FirstPass product · {esc(label)}</b></div></section>"""

EXTRA = """
.cover h1 .hl, .back h1 .hl { color: var(--accent); }
.cover .trio { display: flex; gap: 2mm; margin-top: 6mm; }
.cover .trio span { font: 700 8.5pt var(--display); letter-spacing: .12em; text-transform: uppercase; padding: 1.2mm 3.2mm;
  border: 1px solid var(--accent); border-radius: 9mm; color: var(--on-brand); }
.cover .phones { bottom: 22mm; }

.b-page { height: 264mm; overflow: hidden; padding: 0 16mm; break-after: page; position: relative; display: flex; flex-direction: column; }
.b-page:last-child { break-after: auto; }
.b-kicker { font: 700 8.5pt var(--display); letter-spacing: .14em; text-transform: uppercase; color: var(--muted); }
.b-kicker::before { content: ""; display: inline-block; width: 6mm; height: 1.4mm; background: var(--mark); vertical-align: middle;
  margin: -0.6mm 2.4mm 0 0; }
.b-h1 { font-size: 31pt; line-height: 1.06; font-weight: 800; letter-spacing: -.02em; margin-top: 2.6mm; color: var(--ink); }
.b-h1 .hl { color: var(--fg); background: linear-gradient(transparent 64%, var(--mark) 64%, var(--mark) 90%, transparent 90%);
  padding: 0 .6mm; -webkit-box-decoration-break: clone; box-decoration-break: clone; }
.b-lede { font-size: 13pt; line-height: 1.42; margin: 4mm 0 0; max-width: 165mm; color: var(--fg); }

/* sound familiar / answers */
.flist, .alist { list-style: none; padding: 0; margin: 9mm 0 0; border-top: 2px solid var(--fg); }
.flist li, .alist li { display: grid; grid-template-columns: 18mm 1fr; align-items: baseline; padding: 7.4mm 0;
  border-bottom: 1px solid var(--line); }
.flist .fn, .alist .fn { font: 800 18pt var(--display); color: var(--ink); }
.flist .fq { font: 700 20pt/1.2 var(--display); color: var(--fg); letter-spacing: -.01em; }
.alist li { padding: 5.6mm 0; }
.alist li span:last-child { font: 700 17pt/1.25 var(--display); }
.facts { margin-top: auto; display: grid; grid-template-columns: repeat(4, 1fr); gap: 3.5mm; }
.fact { background: var(--brand); color: var(--on-brand); border-radius: 4mm; padding: 6mm 4.5mm; }
.fact b { display: block; font: 800 13.5pt/1.15 var(--display); color: var(--accent); }
.fact span { display: block; font-size: 10.4pt; line-height: 1.35; margin-top: 2mm; }

/* problem page: a full-height panel in the club's colours */
.prob { padding: 0 16mm; }
.pband { flex: 1; background: var(--brand); color: var(--on-brand); border-radius: 6mm; padding: 14mm 13mm 12mm;
  display: flex; flex-direction: column; }
.pk { font: 700 9pt var(--display); letter-spacing: .14em; text-transform: uppercase; color: var(--accent); }
.pnum { font: 800 96pt/1 var(--display); color: var(--accent); margin-top: 6mm; letter-spacing: -.02em; }
.pband h1 { color: var(--on-brand); font-size: 40pt; line-height: 1.06; font-weight: 800; letter-spacing: -.02em; margin-top: 6mm; }
.pv { font-size: 16pt; line-height: 1.45; margin: 9mm 0 0; opacity: .9; max-width: 150mm; }
.pcost { margin-top: auto; border-top: 2px solid var(--accent); padding-top: 4mm; }
.pch { font: 700 9pt var(--display); letter-spacing: .14em; text-transform: uppercase; color: var(--accent); margin-bottom: 1mm; }
.pcost ul { list-style: none; padding: 0; margin: 0; }
.pcost li { position: relative; padding: 3.4mm 0 3.4mm 8mm; border-bottom: 1px solid rgba(255,255,255,.18); font-size: 13pt; line-height: 1.35; }
.pcost li::before { content: "\\2715"; position: absolute; left: 0; color: var(--accent); font-weight: 700; }
.pnext { margin-top: 8mm; font: 700 12pt var(--display); color: var(--accent); text-align: right; }

/* solution page */
.ticks { list-style: none; padding: 0; margin: 6mm 0 0; border-top: 1px solid var(--line); }
.ticks li { position: relative; padding: 2.8mm 0 2.8mm 8mm; border-bottom: 1px solid var(--line); font-size: 11.4pt; line-height: 1.4; }
.ticks li::before { content: ""; position: absolute; left: 0; top: 3.7mm; width: 4.2mm; height: 4.2mm; border-radius: 50%;
  background: var(--mark); }
.ticks li::after { content: ""; position: absolute; left: 1.5mm; top: 4.55mm; width: 1.2mm; height: 2mm;
  border: solid var(--on-accent); border-width: 0 .45mm .45mm 0; transform: rotate(45deg); }
.ticks li b { font-weight: 700; color: var(--ink); }
.ticks.few li { padding: 3.6mm 0 3.6mm 8mm; font-size: 12.4pt; }
.ticks.few li::before { top: 4.7mm; }
.ticks.few li::after { top: 5.55mm; }
.fnote { margin-top: auto; background: var(--tint); border-radius: 4mm; padding: 5mm 6mm; font-size: 12pt; line-height: 1.45; }
.fnote b { font-family: var(--display); color: var(--ink); }
.never { display: flex; flex-wrap: wrap; gap: 1.6mm; align-items: center; margin-top: 4mm; background: var(--brand);
  border-radius: 4mm; padding: 3.5mm 5mm; }
.never span { font: 600 9pt var(--display); color: var(--on-brand); padding: 1mm 3mm; border-radius: 9mm;
  border: 1px solid rgba(255,255,255,.35); }
.never span::before { content: "\\2715  "; color: var(--accent); }
.never .nl { border: 0; padding-left: 0; font-weight: 700; letter-spacing: .1em; text-transform: uppercase; color: var(--accent); }
.never .nl::before { content: none; }
.pcards { margin-top: auto; padding-top: 5mm; display: grid; grid-template-columns: repeat(3, 1fr); gap: 4.5mm; }
.pcard { background: var(--page); border: 1px solid var(--line); border-radius: 4mm; padding: 4mm 4mm 4.5mm;
  display: flex; flex-direction: column; gap: 3.2mm; }
.pcard .phone { width: 100%; }
.pcard .phone img { aspect-ratio: 780 / 1300; object-fit: cover; object-position: top; }
.pcap b { display: block; font: 700 12pt/1.25 var(--display); color: var(--ink); margin-bottom: 1.2mm; }
.pcap span { display: block; font-size: 10pt; line-height: 1.4; color: var(--muted); }

/* back cover */
.back { display: flex; flex-direction: column; }
.back .logo, .back .hq { align-self: flex-start; }
.back h1 { color: var(--on-brand); font-size: 56pt; line-height: 1.02; font-weight: 800; letter-spacing: -.02em; margin-top: 34mm; }
.back .trio { display: flex; gap: 2mm; margin-top: 8mm; }
.back .trio span { font: 700 9pt var(--display); letter-spacing: .12em; text-transform: uppercase; padding: 1.4mm 3.6mm; border: 1px solid var(--accent); border-radius: 9mm; }
.back .cta { margin-top: auto; margin-bottom: 20mm; border: 1px solid rgba(255,255,255,.28); border-radius: 5mm; padding: 8mm; background: var(--brand2); }
.back .cta .kicker { margin-top: 0; }
.back .ctah { font: 800 24pt/1.1 var(--display); margin-top: 2.5mm; }
.back .cta p { font-size: 11.5pt; line-height: 1.45; opacity: .9; margin: 4mm 0 0; }
.back .next { display: grid; grid-template-columns: repeat(3, 1fr); gap: 5mm; margin-top: 7mm; }
.back .nx { border-top: 2px solid var(--accent); padding-top: 3mm; }
.back .nx b { font: 800 13pt var(--display); color: var(--accent); }
.back .nx h3 { color: var(--on-brand); font-size: 12pt; margin-top: 1.5mm; }
.back .nx p { font-size: 9.8pt; margin: 1.2mm 0 0; opacity: .85; }
"""


def doc(title, b):
    return page(L, title, b).replace("</style>", EXTRA + "</style>", 1)


title = ("FirstPass HQ" if generic else L["name"] + " · FirstPass HQ") + " brochure"
os.makedirs(outdir, exist_ok=True)
open(os.path.join(outdir, "cover.html"), "w").write(doc(title, cov))
open(os.path.join(outdir, "body.html"), "w").write(doc(title, "".join(body)))
open(os.path.join(outdir, "back.html"), "w").write(doc(title, back))
print(edition, label, len(body), "body pages")
