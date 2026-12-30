# App Store: listing, age rating and release

Everything App Store Connect asks before FirstPass HQ goes on the public App Store, field by
field, for the app record `6836314611`. TestFlight is covered in
[TestFlight external testing](../testflight-external-testing.md); Apple's privacy questions are in
[apple-privacy-labels.md](apple-privacy-labels.md). Every feature named here is merged and in the
[user guide](../user-guide.md).

## App Information (General > App Information)

| Field | Value |
| --- | --- |
| Name (30 at most) | **FirstPass HQ** (12) |
| Subtitle (30 at most) | **Club admin and child safety** (27, Matt's wording, 18 Dec) |
| Category | Primary **Sports**, secondary **Productivity** |
| Content rights | **No**, the app doesn't contain, show or access third-party content (PlayHQ fixtures are the club's own, imported by its admin) |
| Age rating | See "Age rating" below |
| License agreement | Apple's standard licence |

## Age rating (App Information > Age Rating > Edit)

HQ is for **13 and over** (Matt, 18 November 2026; the join rule turns away under 13s, #225).
Answer the questionnaire honestly; if Apple's result comes out below 13+, use the questionnaire's
option to choose a higher rating and pick **13+**. Apple changes the wording of these questions,
so **check each one when you open it** and send a screenshot of the result.

| Question (Apple's topic) | Answer | Why |
| --- | --- | --- |
| Parental controls or age assurance in the app | **Yes**, age assurance | Date of birth at join, under 13s turned away, under 18s locked until a verified parent is linked |
| Unrestricted web access | **No** | The app opens only its own guide pages and the club's links |
| User-generated content | **Yes** | Chat groups (off until a club turns them on), questions on messages, comments on coaching items |
| Messaging and chat | **Yes** | Messages and chat groups inside the club |
| Advertising | **No** | No ads |
| Gambling, loot boxes, contests | **No** | |
| Violence, horror, sexual content, nudity, profanity, drugs, alcohol, tobacco, mature themes | **None** | |
| Medical or treatment information | **None** | Injury records are the club's own records; the app gives no diagnosis or treatment |
| Health or wellness topics | **Yes** | Injuries, daily wellbeing check-ins and training load |

## Version page (App Store tab > 1.0 Prepare for Submission)

**Promotional text** (170 at most, can change without review):

> Messages, attendance, injuries, Working With Children Checks and child safety for your whole netball club, in one app that shows each role only what it needs. (158)

**Description** (4,000 at most): the full description in [play-listing.md](play-listing.md),
word for word. Apple allows the bullet points; it has no emoji and no price claims.

**Keywords** (100 at most, commas, no spaces needed):

> netball,club,coach,team,squad,attendance,injury,WWCC,child safety,parents,committee,admin,training (98)

No other company's names (PlayHQ, Netball WA, Netball Australia) in keywords: Apple rejects them.

| Field | Value |
| --- | --- |
| Support URL | `https://firstpass-hq.expo.app/support` |
| Marketing URL | Leave blank |
| Version | `1.0.0` (from the build) |
| Copyright | `2026 Matthew Brown`. The Apple account is in Matt's own name (Matt, 18 December 2026), so the store shows him as the seller. Change it if the account moves to PIVT Media Pty Ltd |
| Routing app coverage file | None |

**Screenshots:** iPhone 6.9-inch, the eight in `screenshots/app-store/iphone-6.9/` in their
numbered order; iPad 13-inch, the four in `screenshots/app-store/ipad-13/`. Apple scales them
down for the smaller sizes. App previews (videos) are optional; leave them out.

**Build:** click **Add Build** and pick the newest build of 1.0.0 that TestFlight shows. Builds
are on the `production` channel, so the OTA updates published after it reach App Store users too.
A new build is needed only when a merge changes native code (a new package, `app.json`, a config
plugin or the Expo SDK); the "OTA update" workflow refuses to publish when the runtime no longer
matches any build, which is the sign.

**Sign-In Information** (App Review Information): tick **Sign-in required**. User name
`admin@demo.firstpass.example`; password: the demo password, typed by you, never written down.

**Contact information:** Matthew Brown, pivtmedia@gmail.com, and a phone number Apple can reach
you on (Apple doesn't publish it).

**Notes:** the text under "Notes for the reviewer" in [review-notes.md](review-notes.md), with this
line at the top: "Enter the club code DEMO on the first screen, then sign in with the email and
password. Other roles use the same password: headcoach@, athlete19@, guardian@ and
athlete16@demo.firstpass.example."

**Version release:** **Manually release this version**, so you choose the day it appears.

## App Privacy (General > App Privacy)

| Field | Value |
| --- | --- |
| Privacy Policy URL | `https://firstpass-hq.expo.app/privacy` |
| User Privacy Choices URL | `https://firstpass-hq.expo.app/delete-account` |
| Data collection answers | [apple-privacy-labels.md](apple-privacy-labels.md) |

## Pricing and Availability

| Field | Value |
| --- | --- |
| Price | **Free** (USD 0.00, tier "Free") |
| Availability | **Australia only**, to start, as on Play (tab D4). Other countries can be added later without review. Any EU country makes Apple ask for trader status under the Digital Services Act, which publishes an address and phone number |
| Pre-orders | No |
| App distribution | **Public** on the App Store. Unlisted distribution stays the fallback if Apple says a club's app shouldn't be public (review-notes.md, "Questions a reviewer may ask") |
| Tax category | App Store software (the default) |

## Export compliance and content

- **Encryption:** answered by the build. `usesNonExemptEncryption` is `false` in `app.json`, so no
  compliance question appears (`scripts/test-store-build.py`).
- **Sign in with Apple:** in the app since #219, so Guideline 4.8 is met.
- **Account deletion:** in the app (Me & Help > My account > Delete my account), as Guideline 5.1.1(v)
  asks, and on the delete page.
- **User-generated content (Guideline 1.2):** report, block, hide and contact details are in
  [review-notes.md](review-notes.md), "App Store: user-generated content".

## Before you press Submit for Review

1. Run **Actions > Reset demo club**, and open the demo project in Supabase so it isn't paused (a
   free project pauses after a week without use). Sign in to `DEMO` as the admin yourself once.
2. Check the three public pages open: `/privacy`, `/support`, `/delete-account` on
   `https://firstpass-hq.expo.app`.
3. Check the privacy page's words match [public-pages/privacy.md](public-pages/privacy.md).
