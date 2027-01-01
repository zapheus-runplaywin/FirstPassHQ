# PDFs

Printable documents about FirstPass HQ, all made from the app at **build 1475** (27 December 2026, main 055c9c1 plus this update, tag `build-1475`). A build number is the number of commits on main; the Tag build workflow tags each one. Every screen is from the app itself, filled with made-up sample people. The source of truth for how the app works is the [user guide](../user-guide.md); these PDFs are snapshots of it, numbered by build.

They cover game day too: **FirstPass Vantage** (the statistician's tablet app) and **FirstPass Vision** (the coach's live view) are in the manual, the brochure, and the guides for statisticians, coaches, managers and admins, with screens of a made-up game, Hawks v Kestrels. **FirstPass Studio**, the live-stream graphics product, is separate and has its own guide; these PDFs mention it only where it uses the club's stats or a parent's consent.

There is one set for every club, in FirstPass HQ's own look with a made-up Bayside Netball Club (Matt, 24 December 2026: "Just have one set for both"). West Coast Thunder's own edition and the West Coast Warriors pitch, made until then, are in git history.

| | |
| --- | --- |
| **Brochure** (20 pages): seven problems every club knows, how the app answers each one, and a spread on game day | [Brochure](FirstPass-HQ-brochure-build-1475.pdf) |
| **Brochure, print version**, for a printer: A4 trim with 3 mm bleed and crop marks, on a 236 × 323 mm sheet | [Print version](FirstPass-HQ-brochure-print-build-1475.pdf) |
| **Product manual** (284 pages): every feature, screen by screen | [Manual](FirstPass-HQ-product-manual-build-1475.pdf) |

The first brochure is for screens and office printers.

## Sample reports

[Sample reports](sample-reports/README.md): one of every report the app saves, with a made-up club and people, to show a club, a committee or a governing body. [All the PDFs in one file](sample-reports/FirstPass-HQ-sample-reports.pdf) has a contents page. They're made from the app itself, so make them again when a report changes (`tools/screenshots/sample-reports.py`); they have no build number.

## User guides by role

One guide per role, for members to keep. Each has getting started, what everyone can do, the role's own section and the child-safety parts written for that role. Someone with more than one role reads each of their roles' guides.

| Role | Guide |
| --- | --- |
| Athletes | [Guide](user-guides/FirstPass-HQ-user-guide-athletes-build-1475.pdf) |
| Parents and guardians | [Guide](user-guides/FirstPass-HQ-user-guide-guardians-build-1475.pdf) |
| Coaches | [Guide](user-guides/FirstPass-HQ-user-guide-coaches-build-1475.pdf) |
| Managers | [Guide](user-guides/FirstPass-HQ-user-guide-managers-build-1475.pdf) |
| Committee | [Guide](user-guides/FirstPass-HQ-user-guide-committee-build-1475.pdf) |
| Physios | [Guide](user-guides/FirstPass-HQ-user-guide-physios-build-1475.pdf) |
| Guests | [Guide](user-guides/FirstPass-HQ-user-guide-guests-build-1475.pdf) |
| Statisticians | [Guide](user-guides/FirstPass-HQ-user-guide-statisticians-build-1475.pdf) |
| Temporary helpers | [Guide](user-guides/FirstPass-HQ-user-guide-temporary-helpers-build-1475.pdf) |
| Admins | [Guide](user-guides/FirstPass-HQ-user-guide-admins-build-1475.pdf) |

## Published guides

The user guides by role are also on the web, for the app and the public site to link to. The "Publish guides" workflow (`.github/workflows/publish-guides.yml`) puts them on GitHub Pages whenever new PDFs or phone pages merge to main, under names that don't change from one build to the next. Each guide is there three ways:

| | Address | Comes from |
|---|---|---|
| **Phone page**: the guide laid out for reading on a phone, which the app's Help cards open | `.../guides/generic/user-guide-<role>.html` (screens in `.../guides/generic/img/`) | `docs/guides-web/` |
| **Print version**: the PDF | `.../guides/generic/user-guide-<role>.pdf` | `docs/pdfs/user-guides/` |
| **AI-ready version**: the guide's words as plain text, each screen replaced by its caption, for giving to an AI assistant | `.../guides/generic/user-guide-<role>.txt` | `docs/guides-web/` |

`...` is `https://zapheus-runplaywin.github.io/FirstPassHQ`, and `<role>` is `athletes`, `guardians`, `coaches`, `managers`, `committee`, `physios`, `guests`, `statisticians`, `temporary-helpers` or `admins`. `guides/index.json` beside them says which build is published.

The **video tutorials** go out with them: every MP4 in `docs/videos/` is published at `.../videos/<name>.mp4`, and `guides/index.json` lists them. The app's **Video tutorials** card under Help lists them from `src/lib/videos.ts` and plays them in the app as playlists, one group at a time (DOC-11; a build without the video player opens them in the browser) Every member sees the videos for their own roles and the features that are on; there is no switch (DOC-10). To add a video, put its MP4 in `docs/videos/` (lower-case words joined by hyphens, under 50 MB, made with `ffmpeg -movflags +faststart` so it plays as it downloads) and add a line to `VIDEO_TUTORIALS`; `scripts/test-build-guides-site.py` fails while the two differ. The Pages site is public whatever the repository is, so a video shows made-up people only (docs/specs/docs-and-pdfs.md, DOC-10).

- The app's **Help** cards in Me & Help open the phone pages (`src/lib/guides.ts`): every club reads the same ones. **Ask an AI assistant**, under them for members 18 or over, copies the AI-ready version in one tap (a text file is hard to copy from a phone's browser). The foot of each phone page has **Copy the guide** and **Share the guide** for the AI-ready version, and links its print version and the text itself. The guides page on the public site, `https://firstpass-hq.expo.app/guides`, links to the guides too.
- The phone pages keep the text at the reader's own size, fold each topic under its heading, have a search box, stack tables, open a screen full size when tapped, follow the phone's light or dark setting, and load nothing from any other site.
- `scripts/build-guides-site.py` lays them out and refuses a set with a guide missing, from mixed builds, with a phone page or text copy missing or from another build than the PDFs, or with a page that shows a screen that isn't there or loads something from elsewhere (`scripts/test-build-guides-site.py`). The manual and the brochure are never published.
- `.../guides/thunder/` held West Coast Thunder's own guides until 24 December 2026. Apps that haven't been updated, saved links and the public site still use those addresses, so the one set is published there too (`OLD_FOLDERS` in the script). Don't take it away while an app without that update is still in use.
- Once, in the repository's settings: Settings > Pages > Build and deployment > Source: "GitHub Actions". Until then the workflow publishes nothing and says so.

## Rebuilding

Everything needed to rebuild these PDFs is in this repository (`docs/specs/docs-and-pdfs.md`, DOC-4):

- **The builders**, in `tools/guides/`: `make.py` with `build-manual.py` (the manual's content is `manual.yaml`), `build-role-guide.py` (set `ROLE`), `make-problems-brochure.py` (content in `build-problems-brochure.py`) for the brochure, and `print-bleed.py <screen.pdf> <print.pdf>` for its print version. They share one look, `cardstyle.py`, and the logos in `tools/guides/branding/`. `build-role-guide.py` with `WEB=1` writes a role's phone page and AI-ready version instead (`webguide.py` holds the page's look), from the same text and trims as the PDF.
- **The screens** are the guide's own, in `docs/user-guide/`, taken from the app with made-up sample people in FirstPass HQ's own look (`tools/screenshots/REBUILDS.md` says how each build's were retaken). `scripts/check-guide-builds.py` fails when one is missing.
- **The screenshot tools**, in `tools/screenshots/` (its README says how to build the web app with sample data and shoot it).

To rebuild, from a checkout of main with its full history and `npm ci` run (the builders print with the repository's Playwright and Chromium; Python needs `tools/guides/requirements.txt`):

```
tools/guides/build-all.sh
WEB=1 tools/guides/build-all.sh
```

The first line builds the thirteen PDFs (a few minutes); the second writes the phone pages and AI-ready text for `docs/guides-web/`. Both number everything by the build of `BUILD_REF` (default `origin/main`), and print where they wrote. `make.py` prints each PDF until the page numbers on its contents page stop moving, then once more without the hidden page markers it uses to find them. The builders embed screenshots as JPEG to keep the files small: the 13 PDFs are about 140 MB together. Replace these files with a new build rather than keeping old builds side by side, update the build number in this file, and set the guide's "Which version you have" example and `manual.yaml`'s opening card to the new number (the opening, sign-in and Me screens show the build, so they are retaken at each rebuild).

`scripts/check-guide-builds.py` builds every role guide and the manual (as HTML, without printing) on every push, so a guide change that would break the next rebuild fails on its branch.
