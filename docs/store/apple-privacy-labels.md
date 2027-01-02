# App Store: App Privacy answers

App Store Connect > FirstPass HQ > General > **App Privacy** > Get Started (or Edit). Each answer
comes from [data-inventory.md](data-inventory.md); the row numbers say which. Apple counts data as
"collected" when it leaves the phone and is kept longer than it takes to answer a request. Each
club's database is run by FirstPass for the club, so what the app keeps there counts.

## Do you or your third-party partners collect data from this app?

**Yes, we collect data from this app.**

## Data types

Tick these, and nothing else:

| Apple's group | Data type | Rows | What it is |
| --- | --- | --- | --- |
| Contact Info | **Name** | 1, 2 | The member's name and preferred name |
| Contact Info | **Email Address** | 1, 4 | Sign-in email (or Apple's private relay address) and PlayHQ email |
| Contact Info | **Phone Number** | 8 | Emergency contacts' phone numbers on a medical profile |
| Health & Fitness | **Health** | 7, 8, 9, 37 | Injury records and documents, rehab exercises, medical and emergency details, wellbeing check-ins |
| Health & Fitness | **Fitness** | 10, 29 | Training sessions and load, fitness and strength test results |
| User Content | **Emails or Text Messages** | 12 | Messages, chat group posts, answers to questions on messages |
| User Content | **Photos or Videos** | 7, 15, 16, 28 | Photos of injury letters, session plans and certificates, and photos in chat groups where a club allows them. No video. Location and other EXIF data are taken off photos on the phone first |
| User Content | **Other User Content** | 13, 14, 15, 17, 20, 24, 25, 26, 27, 31, 33, 36 | Survey answers, game goals and reflections, session plans, concerns, reasons given with an award nomination, selection notes, calendar events, community hours logs, tour tasks, game day card lines, a member's own tasks and daily streaks |
| Identifiers | **User ID** | 1 | The sign-in account's user id |
| Other Data | **Other Data Types** | 3, 5, 6, 11, 18, 20, 35 | Date of birth, guardian links, Working With Children Check details, attendance and absences, who opened a child's records, award votes and nominations, emoji picture |

Leave unticked: Physical Address, Other Contact Info, Sensitive Info, Financial Info, Location,
Contacts, Gameplay Content, Customer Support, Browsing History, Search History, Device ID,
Purchases, Product Interaction, Advertising Data, Other Usage Data, Crash Data, Performance Data,
Other Diagnostic Data.

- **Device ID** stays unticked: the push notification token (row 19) is only used to deliver
  notifications, which Apple doesn't count as a device identifier, and there is no advertising
  identifier.
- **Diagnostics** stay unticked: the app's own log never leaves the phone (row 22). Sentry crash
  reports (#280) are not merged. When they are, tick **Crash Data** and **Performance Data**, App
  Functionality, not linked to the person, not used for tracking, in the same pull request that
  adds the data inventory row.

## For every ticked type

Apple asks the same three questions for each. The answers are the same for all ten:

| Question | Answer |
| --- | --- |
| How is it used? | **App Functionality** only. Not Third-Party Advertising, Developer's Advertising or Marketing, Analytics, Product Personalisation or Other Purposes |
| Is it linked to the user's identity? | **Yes** |
| Is it used for tracking? | **No** |

Then press **Publish**. The labels show on the store page once the app is live.

## When to change these

Whenever `data-inventory.md` gains a row that is a new kind of data from the list above, check
this file in the same pull request. A change here needs no new build: edit the answers in App
Privacy and press Publish.
