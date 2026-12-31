# The video tutorials: how they are made

Every video under **Help › Video tutorials** (`docs/videos/*.mp4`, listed in `src/lib/videos.ts`)
is built from this folder. The rules are in `docs/specs/docs-and-pdfs.md` (DOC-10 to DOC-12).

A video is a web page drawn frame by frame. Its **captions are its script**: they are shown on
screen, read out by the voice, and saved as its subtitles. Nothing is recorded by hand, so a
video can be remade at any time, for free.

| | |
| --- | --- |
| `videos.tsv` | The build list: each video's id, its file name in `docs/videos/`, and its title. |
| `source/scenes/<id>.js` | One video's scenes: what is on screen, and the captions. |
| `source/common.js`, `engine.js`, `index.html` | The shared look, phone mock-ups and timing. |
| `source/vo_say.py` | **The pronunciation list**: how each caption is said. |
| `source/vo_pauses.py` | Closes up a pause the caption has no punctuation for. |
| `injury/` | The two injury videos (`injury`, `injury-short`), which have their own pages. |
| `build-one.sh`, `build-all.sh` | Voice and draw one video, or all of them. |
| `check-output.py`, `install-output.sh`, `lengths.py` | Check the built videos, then put them in the repo. |
| `retake-guide-shots.sh` | Retakes the user guide's three screenshots of the video list. |
| `retake-feature-shots.sh`, `source/shots/` | The real app screenshots the newer videos show, and the script that takes them again. |
| `retake-injury-shots.sh` | Retakes the screens the injuries process guide (`pi01`) shows. |
| `retake-tour-shots.sh` | Retakes the screens the tours process guide (`pt01`) shows. |
| `retake-plan-shots.sh` | Retakes the screens the session plans process guide (`ps01`) shows. |
| `retake-kpi-shots.sh` | Retakes the screens the season KPIs process guide (`pk01`) shows. |
| `retake-goal-shots.sh` | Retakes the screens the game goals process guide (`gg01`) shows. |
| `retake-safety-shots.sh` | Retakes the screens the two child safety process guides (`wc01`, `cs01`) show. |
| `retake-process-shots.sh` | Retakes the screens the selections process guides and `sm01` show. |
| `captions.cjs` | Every caption as JSON, with no browser, for `scripts/test-video-scripts.py`. |

Scene ids: `01`-`16` coaches, `a` athletes (a16 is the captains' one), `m` managers, `p` parents,
`f` physios, `h` Head Physio, `c` Child Safety Officers, `k` Complaints Managers, `w` WWC
Registration Officers, `q` committee, `d` admins, `e` everyone, `s` staff and volunteers,
`t` statisticians, `g` guests; for the newer features, shown on real screenshots, `nw` the
milestones wall (everyone) and `na` athletes, `np` parents, `nc` coaches, `nm` managers, `nq` the
committee and `nd` admins; for tours, playing up and award nominations, also on real screenshots,
`ue` everyone, `ua` athletes, `up` parents, `um` managers, `uc` coaches, `uq` the committee and
`ud` admins; `pg` the three selections process guides (Matt, 27 and 28 December 2026); `pi` the
injuries process guide and `pt` the tours one (Matt, 29 December 2026); `pk` the season KPIs
process guide (Matt, 29 December 2026); `sm` selector mode, for
admins (Matt, 29 December 2026).

## Rules

1. **Every video is voiced, and opens with "Sound on, or just read along."**
2. **Captions stay as members read them** ("to-dos", "WWC", "KPIs"). How a word is *said* goes in
   `source/vo_say.py`, never in the caption: "to-dos" is said "to do's", "WWC" "Working with
   Children", and words said two ways (record, use, read, close, live) are respelt by how they're
   used. Check a new word with `/tmp/vo/venv/bin/python source/phonemes.py "the caption"`, add
   the rule to `vo_say.py` and a line to `scripts/test-video-scripts.py`.
   **It pauses only where the caption has punctuation** (Matt, 29 December 2026): leave out a comma
   the sentence doesn't need, and `source/vo_pauses.py` closes up any pause the voice adds by
   itself. A line it still reads badly gets its own words in `SPOKEN`, in `vo_say.py`; the caption
   on screen stays the same.
3. **A video whose words change is built again from the start.** Never lay a new sound track
   over old pictures: how long each caption stays up comes from how long its line takes to say,
   and the old pictures would show the old words.
4. **Made-up people only**: the videos are on the public web. Casey (Head Coach), Alex
   (assistant), Sam (manager), Finley (physio), Jo (Child Safety Officer), Robin (Complaints
   Manager), Morgan (committee), Dana (admin), Taylor (WWC officer), Riley (statistician), Quinn
   (guest), athletes Jordan (16), Priya, Mia and Ella, and Logan, Jordan's parent.
5. **A script says what the app does.** Check each claim against `docs/specs/` and
   `docs/user-guide.md`, name buttons exactly as the app does, in **bold**, and change the video
   in the same pull request as the feature.

## Building

Needs Node with Playwright (`npm ci`), ffmpeg and Python 3. About one minute per minute of
video on four cores, because a frame the same as the one before is not photographed again.

```bash
cd tools/videos
./setup.sh                    # once: the free Kokoro voice (af_heart), into /tmp/vo
./build-one.sh g01            # one video, into /tmp/videos-out (OUT=... to change)
./build-all.sh                # every video not built yet; safe to stop and start again
./progress.sh                 # how far it has got
python3 check-output.py       # every MP4 whole: picture, spoken sound, faststart, under 50 MB
./install-output.sh           # MP4s into docs/videos, lengths into src/lib/videos.ts
./retake-guide-shots.sh       # the three user guide screenshots of the video list, with the new lengths
python3 ../../scripts/test-video-scripts.py && python3 ../../scripts/test-build-guides-site.py
```

`node source/stills.cjs <id>` saves a sheet of stills to `/tmp/prev/<id>.png`, to look over a
new or changed video before building it.

## One look

There is one set of videos for every club, in FirstPass HQ's own navy and orange with the made-up
Bayside Netball Club (Matt, 24 December 2026). Draw a phone screen with the colour variables at the
top of `source/index.html` (`--app-accent`, `--app-card`, `--app-line`...), never a club's own
colours or name; `scripts/test-video-scripts.py` fails when a scene does. Gold (`--gold`) marks what
the video points at.

## Real screenshots

The videos on the newer features (`nw`, `na`, `np`, `nc`, `nm`, `nq`, `nd`, and the `u` ones) show the app itself, not a
drawing of it. `./retake-feature-shots.sh` builds the web app, takes each screen from its fixture in
`tools/screenshots/fixtures/` (sample people only) and crops it into `source/shots/`. In a scene,
`shot('name', { y, hl, tap })` puts one in the phone (`rphone`): `y` scrolls it, in the app's points
(390 across), and `hl` and `tap` light up and tap places on it by the same points. Retake the
screenshots, then rebuild the videos, whenever one of those screens changes.

## Process guides, and widescreen for YouTube

`pg01`, `pg02` and `pg03` explain a whole process, not one job: no characters, a map of the stages along the
top, and for every step what happens, who does it, who can see it and what is kept, then the app's
own screen (Matt, 27 December 2026). All three take their steps from `source/process-steps.js`, so a
change to a step is made once; each scene file only puts them in order. Their screens, `sel-*`, are
taken by `./retake-process-shots.sh`, which `retake-feature-shots.sh` runs too.

`pi01` does the same for injuries (Matt, 29 December 2026). Its steps are in its own scene file, in the
same shape, and its screens, `inj-*`, come from `./retake-injury-shots.sh`, which
`retake-feature-shots.sh` also runs.

`pt01` follows one made-up team on a five day tour (Matt, 29 December 2026: "Use realistic scenarios for
this one. Especially when it comes to tasks"), so it names people, unlike the others. Who has which job
is written twice, in its scene file and in `../screenshots/fixtures/tour-guide.mjs`: change both. Its
screens, `trip-*`, come from `./retake-tour-shots.sh`, which `retake-feature-shots.sh` also runs.

`ps01` does the same for session plans (Matt, 29 December 2026), in the same form as `pi01`. Its screens,
`plan-*`, come from `./retake-plan-shots.sh`, which `retake-feature-shots.sh` also runs.

`pk01` follows one team through a season of KPIs (Matt, 29 December 2026: "ensuring it is highlighted as
a growth tool for members"). Like the tours one it has named people, because the point is how each of
them grows, and scenes of advice between the numbered steps (`ADVICE` in its scene file). Its screens,
`kpi-*`, come from `./retake-kpi-shots.sh`, which `retake-feature-shots.sh` runs too.

`gg01` follows one made-up team through a week of game goals (Matt, 29 December 2026: "And can't forget game
goals"). What everyone writes is in its scene file and in `../screenshots/fixtures/goal-guide.mjs`: change both.
Its screens, `goal-*`, come from `./retake-goal-shots.sh`, which `retake-feature-shots.sh` also runs.

`wc01` and `cs01` are two parts of one guide (Matt, 31 December 2026: "a comprehensive WWC Guide and how HQ
supports clubs managing their WWC compliance and ensuring child safeguarding", and "If over 15 / Mins split into
two"): Working With Children Checks, then keeping children safe. They are in the same form as `pi01`. The law in
`wc01` comes from `docs/security/child-safety-legal-research-2026-10-12.md`: check it on wa.gov.au again before
recording it again. Their screens, `chk-*` and `safe-*`, come from `./retake-safety-shots.sh`, which
`retake-feature-shots.sh` also runs. Its fixture, `../screenshots/fixtures/safety-guide.mjs`, borrows other
fixtures' screens and gives their people this guide's names.

Each is made twice: upright for the app, and widescreen (1920x1080) for YouTube with
`WIDE=1 ./build-one.sh pg01`, which writes `<file>-youtube.mp4`. The widescreen one never goes in
`docs/videos/`. `WIDE=1 node stills.cjs pg01` shows its stills. Only these guides are laid out for it.

## Adding or changing a video

1. Write or edit `source/scenes/<id>.js` (copy a short one such as `g01.js`). `title(n, ...)`
   opens it, `end([...], 'Next video's title')` closes it, and `SERIES.total` says how many are
   in its series.
2. A new video also needs a line in `videos.tsv` and an entry in `src/lib/videos.ts` (`file`,
   `title`, `detail`, `audience`, the `features` it shows), and a mention in the user guide's
   Video tutorials section.
3. `python3 scripts/test-video-scripts.py` checks the words; `./build-one.sh <id>` builds it;
   `./install-output.sh` needs every video in `$OUT`, so for one video copy its MP4 into
   `docs/videos/` and run `python3 lengths.py --write`.
4. After the merge, "Publish guides" puts the MP4s on the web. A change to the list or a length
   needs an OTA update; a remade video under the same name needs nothing.
