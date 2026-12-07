# Docs, guides and PDFs

**Rule prefix:** DOC

## Intent

Clubs, parents, boards and governing bodies judge FirstPass HQ by what it tells them, so the guides must always match the app: never undersell, never oversell. One text, the user guide in `docs/user-guide.md`, describes the merged app by role, and everything members read is built from it: the role guide PDFs, the phone pages the app's Help cards open, the AI-ready text, and the product manual and brochure that Matt uses to sell the app. Each spec rule names its guide section and manual feature, so a rule, the code that carries it out, its tests and what members are told stay joined. The builders and the screens they use live in this repository, so the PDFs can be rebuilt from the code alone.

## Rules

### DOC-1 The user guide describes the merged app, by role
`docs/user-guide.md` is the club's user guide, organised by role, and it always matches the app. A pull request that adds, removes or changes something a member can see or do updates the matching sections, the role tables in sections 1 and 11 and any screen that no longer matches, in the same pull request. A change to how the app protects children also updates section 12 (CS-18). It describes what is merged, never what is planned; what isn't built yet is in section 15. When the guide and the app disagree, the guide is fixed (or the app, if the app is wrong against its spec).
- Decided: Matt, 7 October 2026 (#40); section 12 on 12 October 2026 (child-safety audit finding 3)
- Code: `docs/user-guide.md`, `AGENTS.md::User guide`
- Tests: `scripts/check-guide-builds.py`, `tools/guides/build-role-guide.py::12. Child safety and safeguarding`
- Guide: [16. Keeping this guide up to date](../user-guide.md#16-keeping-this-guide-up-to-date)
- Manual: `user-guides`

### DOC-2 Screens show sample people, from the app itself
Every screen in the guide is taken from the app with made-up sample people, never real club data, using the screenshot tools in `tools/screenshots/` (fixtures answer the app's database calls; `fixtures/user-guide.mjs` covers screens only the guide uses). Screens are relative paths in `<img>` tags with a width (210 for a phone, wider for a tablet) and are cropped to at most 1400 px tall, so the guide prints cleanly. After removing anything visible on many screens, every screen is checked for it.
- Decided: Matt, 7 October 2026 (#40); phone frame 8 October 2026; no FirstPass footer in screens 26 November 2026 (#309)
- Code: `tools/screenshots/README.md`, `tools/screenshots/shoot.mjs`, `tools/screenshots/fixtures/user-guide.mjs`
- Tests: `scripts/check-guide-builds.py::every screen is at most 1400 px tall`, `scripts/check-guide-builds.py::every screen the guide shows is in docs/user-guide/`
- Guide: [16. Keeping this guide up to date](../user-guide.md#16-keeping-this-guide-up-to-date)
- Manual: `user-guides`

### DOC-3 Each role guide holds only what applies to that role
A role's guide is getting started, what everyone can do, the role's own section and the child-safety parts written for that role. Passages that don't apply are trimmed by `build-role-guide.py`, which stops when a passage it trims has changed or a screen is missing. `scripts/check-guide-builds.py` builds every role guide and the manual on each push, so a guide change that would break the next PDF build fails on its branch.
- Decided: Matt, 16 October 2026 (role guides hold only their role)
- Code: `tools/guides/build-role-guide.py`, `scripts/check-guide-builds.py`
- Tests: `scripts/check-guide-builds.py::the {role} guide builds`, `scripts/check-guide-builds.py::the product manual builds`
- Guide: [16. Keeping this guide up to date](../user-guide.md#16-keeping-this-guide-up-to-date)
- Manual: `user-guides`

### DOC-4 The PDFs are kept at the latest build, in three editions
`docs/pdfs/` holds 39 PDFs in three editions: West Coast Thunder, West Coast Warriors (a pitch, which never names another real club; its second club is the made-up Coastal Hawks) and FirstPass HQ (generic, FirstPass colours and the made-up Bayside Netball Club). Each edition has the brochure and its print version, the product manual and ten role guides. They are numbered by build (the number of commits on main, tagged `build-N`) and kept at the latest build: rebuilt after member-facing merges, replacing the old files, with the phone pages and AI-ready text rebuilt at the same build. `tools/guides/build-all.sh <edition>` builds them; Thunder's screens are the guide's own, and the other editions' are in `docs/user-guide-editions/`, retaken for the screens that changed (`docs/user-guide-editions/REPORT.md`).
- Decided: Matt, 7 October 2026 (numbered by build); 13 October 2026 (three editions); 17 October 2026 (kept at the latest build)
- Code: `tools/guides/build-all.sh`, `tools/guides/make.py`, `tools/guides/cardstyle.py`, `docs/pdfs/README.md`, `.github/workflows/tag-build.yml`
- Tests: `scripts/test-build-guides-site.py::refuses guides from different builds`, `scripts/test-build-guides-site.py::refuses phone pages from another build than the PDFs`, `scripts/check-guide-builds.py`
- Guide: [16. Keeping this guide up to date](../user-guide.md#16-keeping-this-guide-up-to-date)
- Manual: `user-guides`

### DOC-5 The PDFs are accurate enough to share
Matt shares the PDFs with clubs, so they must be accurate and consistent with the app and with each other. The product manual is his main sales piece: every feature, screen by screen, from `tools/guides/manual.yaml`. The brochure is seven problems every club knows, one spread each, and keeps that structure; its claims are checked against the code at each build. Season KPIs are presented as development plans between a head coach and an assistant coach. A review of the PDFs reports its outcome, even when everything is right.
- Decided: Matt, 20 November 2026 (accuracy and reporting); brochure structure October 2026
- Code: `tools/guides/manual.yaml`, `tools/guides/build-manual.py`, `tools/guides/build-problems-brochure.py`
- Tests: `scripts/check-guide-builds.py::the product manual builds`
- Guide: [16. Keeping this guide up to date](../user-guide.md#16-keeping-this-guide-up-to-date)
- Manual: `user-guides`

### DOC-6 Published guides, three ways
The role guides of the Thunder and FirstPass HQ editions are published on the repository's GitHub Pages, under names that don't change between builds: a phone page (the app's Help cards open it), the PDF to print, and an AI-ready plain-text version that the app and the page copy or share in one tap. The Warriors pitch, the manuals and the brochures are never published. A club with its own edition gets it; every other club gets the FirstPass HQ one.
- Decided: Matt, 26 November 2026 (#312: GitHub Pages, linked from the site); phone pages and AI-ready text 1 December 2026 (#358, #361)
- Code: `.github/workflows/publish-guides.yml`, `scripts/build-guides-site.py`, `src/lib/guides.ts`, `tools/guides/webguide.py`
- Tests: `scripts/test-build-guides-site.py::nothing of the Warriors pitch is published`, `scripts/test-build-guides-site.py::every phone page loads nothing from another site`, `src/lib/__tests__/guides.test.ts::only ever links to the published guides, over https`, `src/lib/__tests__/guides.test.ts::gives every other club, and no club, the FirstPass HQ edition`
- Guide: [The user guides](../user-guide.md#the-user-guides)
- Manual: `user-guides`

### DOC-7 The store pack is checked against the code
`docs/store/` holds every answer Google Play and the App Store ask for, each checked against the code, and the text of the privacy, support and delete-account pages, which the site in the Vantage and Vision repository copies word for word. A change to what data the app keeps, who sees it, or how an account is deleted updates the pack in the same pull request.
- Decided: Matt, 17 and 18 November 2026 (#218, #229: 13 and over, support address, operator name, demo club)
- Code: `docs/store/README.md`, `docs/store/data-inventory.md`
- Tests: `src/lib/__tests__/store-pack.test.ts::names only migrations that exist`, `src/lib/__tests__/store-pack.test.ts::sends people to My account to delete their account`, `src/lib/__tests__/store-pack.test.ts::keeps the Play listing within Google’s lengths`
- Guide: [Deleting your account](../user-guide.md#deleting-your-account)
- Manual: `privacy`

### DOC-8 FirstPass's own look follows the brand kit
FirstPass's own pages, PDFs, store images and app icon follow the FirstPass brand kit (Matt's brand kit artifact, `docs/branding/` and the logos in `tools/guides/branding/`). A task that touches branding, a guide or marketing checks the kit for changes and applies them without asking. Inside the app, the club's look leads (CLUB-5, UI-5).
- Decided: Matt (project rule: brand kit at https://claude.ai/artifact/LGwXokywM4FAD3jvdUshhL); editions' colours 13 October 2026
- Code: `docs/branding/1p-hq-mark/README.md`, `tools/guides/cardstyle.py::LOOKS`
- Tests: none: nothing checks the PDFs' colours and logos against the kit; a person looks at each rebuild
- Guide: [The user guides](../user-guide.md#the-user-guides)
- Manual: `user-guides`

### DOC-9 The architecture diagrams are drawn from the database, and checked
`docs/architecture/` holds the system design and the data model as diagrams, written as Mermaid in Markdown so GitHub shows them. The data model pages (one per area, an overview, and the list of what runs where) are drawn by `scripts/build-data-model.py` from a database built from the migrations, and are never edited by hand. `docs/architecture/data-model.json` is kept by hand: it puts each table in an area with one line on what it holds, and names each id column the database does not enforce as a link. The system design page is drawn by hand. A pull request that adds or changes a table runs the script and commits what it writes; one that adds a workflow, an edge function, a storage bucket or a timed job also updates the system design page. The check fails a branch when a table, column or link changed without its diagram, a table is in no area, an id column with no enforced link isn't named, or the system design page misses a workflow, an edge function, or the count of storage buckets and timed jobs.
- Decided: Matt, 5 December 2026 ("Draw some architectural diagrams so I can keep the data model and the system design in my head. What is the best way to build this and keep it up to date?"; #380)
- Code: `scripts/build-data-model.py`, `docs/architecture/README.md`, `docs/architecture/data-model.json`, `docs/architecture/system.md`, `.github/workflows/tests.yml::The architecture diagrams match the database and the workflows`
- Tests: `scripts/test-build-data-model.py::a new table in no area is caught`, `scripts/test-build-data-model.py::a table that changed without its page is caught, and only that page`, `scripts/test-build-data-model.py::an undeclared id with no enforced link is caught`, `scripts/test-build-data-model.py::a workflow missing from the system page is caught`, `scripts/test-build-data-model.py::a new storage bucket is caught until the system page is looked at`
- Why: a diagram drawn once is wrong within a week at this pace (195 migrations in two months). Only tables, columns, links and read rules are drawn, not the 800-odd functions, so two pull requests collide in a generated page only when both change tables.

### DOC-10 Video tutorials under Help
Short videos that each walk through one process from start to finish (the first: reporting an injury through to clearance, for everyone; then sixteen for coaches, one for each job in running a named team after selections; fifteen for athletes; one for captains; ten for managers; twelve for parents and guardians; ten for physios) are listed under Help in the Me tab, in a **Video tutorials** card at the top of Help, above the user guides, that opens a list grouped by who they're for (for everyone, for coaches, for athletes, for captains, for managers, for parents and guardians, for physios). Admins always see every video, so they can watch them before the club does. Every other member sees them only once an admin turns on **Video tutorials** in Club features (off by default; it can be pilot teams only like any feature, CLUB-1), and then only the groups for a role they hold or a title they hold: For captains is for a captain or vice captain of a team the member plays in, or a club captain (`src/lib/use-videos.ts::useVideoTitles`; safeguarding posts and Head Physio are titles too, for their sets to come). Selection videos are left out of every set for now and come later for every role. A video about a feature (injuries, attendance, Season KPIs and so on) is offered only while the club has every feature it shows turned on, to admins too. The MP4s live in `docs/videos/` and the "Publish guides" workflow puts them on the repository's GitHub Pages beside the guides, at `videos/<name>.mp4`, which the phone's browser plays as it downloads; the repository is private but the Pages site is public, so a video shows made-up people only, like the guides. Publishing stops when a video isn't an MP4, would only play once fully downloaded, is over 50 MB or is named in a way the app can't link to, and the app's list and `docs/videos/` must name the same videos.
- Decided: Matt, 6 December 2026 ("Include a new section under Help called video tutorials, and start a list of process-orientated videos. This video would be available for all members when admin turns on the feature. Always available for Admin"); hosted beside the guides on GitHub Pages as #312 chose for them; first in Help, 7 December 2026 ("Move the video tutorials to the top of the help section"); the coaches' videos, one per process: Matt, 7 December 2026 ("Create separate videos for each"); only where the club has the feature on: Matt, 7 December 2026 ("Only show these videos where the club has turned on the feature of course please"); a set per role, each member seeing only the videos for their roles and titles: Matt, 7 December 2026 ("Each user should just see the videos relevant to their role(s)/title(s)"); selection videos later: Matt, 7 December 2026 ("leave selections as that was left out of the coaches video. add a task to add all selections related videos later")
- Code: `src/lib/videos.ts`, `src/lib/use-videos.ts`, `src/app/video-tutorials.tsx`, `src/app/(tabs)/me.tsx::Video tutorials`, `src/app/_layout.tsx::isAdmin || features.videoTutorials`, `scripts/build-guides-site.py::find_videos`, `.github/workflows/publish-guides.yml`
- Tests: `src/lib/__tests__/videos.test.ts::always gives an admin every video, switch on or off`, `src/lib/__tests__/videos.test.ts::holds back the coaches’ videos from managers, committee and parents`, `src/lib/__tests__/videos.test.ts::only ever links to the published videos, over https`, `src/lib/__tests__/videos.test.ts::has the 16 coaches’ videos in order, one job each, for coaches only (Matt, 7 December 2026)`, `src/lib/__tests__/videos.test.ts::has the 16 athletes’ videos in order, the captain one for captains only (Matt, 7 December 2026)`, `src/lib/__tests__/videos.test.ts::has the 10 physios’ videos in order, for physios only (Matt, 7 December 2026)`, `src/lib/__tests__/videos.test.ts::has the 12 parents’ and guardians’ videos in order, for them only (Matt, 7 December 2026)`, `src/lib/__tests__/videos.test.ts::has the 10 managers’ videos in order, for managers only (Matt, 7 December 2026)`, `src/lib/__tests__/videos.test.ts::gives the captains’ group only to a member who holds the captain title`, `src/lib/__tests__/videos.test.ts::gives athletes their own group, and nobody else`, `src/__tests__/video-tutorials.test.tsx::gets the captains’ video as well as the athletes’ ones`, `src/lib/__tests__/videos.test.ts::offers a video only while the club has its features on, admins included (Matt, 7 December 2026)`, `src/__tests__/video-tutorials.test.tsx::isn’t offered the video about a feature the club has off, and is once it’s on`, `src/__tests__/video-tutorials.test.tsx::always has Video tutorials, saying only admins see them while the switch is off`, `src/__tests__/video-tutorials.test.tsx::has no Video tutorials while the switch is off, and can’t open the list`, `src/__tests__/video-tutorials.test.tsx::puts Video tutorials first in Help, above the user guides`, `src/__tests__/route-guards-features.test.tsx::off: the %s can’t open video-tutorials; on: they can`, `scripts/test-build-guides-site.py::every video tutorial is published, the same bytes as in docs/videos`, `scripts/test-build-guides-site.py::the app lists every video in docs/videos, and only those`, `scripts/test-build-guides-site.py::refuses a video that would only play once fully downloaded`
- Guide: [Video tutorials](../user-guide.md#video-tutorials)
- Manual: `video-tutorials`
- Why: a video shows the whole of a process, across the roles that take part, in a way a role guide split by role can't. Admins see them first so a club can check a video fits how it works before members do.
