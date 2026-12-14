# Store screenshots

The screenshots and Google's feature graphic for the store listings, made from the app itself
with sample people only, in FirstPass HQ's own look (the generic edition, Bayside Netball Club).
The frames follow the brand kit: deep navy ground, Montserrat, white headlines with an electric
gold accent, and the FirstPass HQ logo for dark grounds. Every PNG has no transparency, as both
stores require. Made 14 December 2026 at build 1283.

| Folder | Store slot | Size | Images |
| --- | --- | --- | --- |
| `app-store/iphone-6.9/` | App Store, iPhone 6.9-inch | 1320 × 2868 | 8 |
| `app-store/ipad-13/` | App Store, iPad 13-inch | 2064 × 2752 | 4 |
| `play/phone/` | Play, phone | 1080 × 1920 | 8 |
| `play/tablet-7/` | Play, 7-inch tablet | 1920 × 1080 | 5 |
| `play/tablet-10/` | Play, 10-inch tablet | 2560 × 1440 | 5 |
| `play/feature-graphic.png` | Play, feature graphic | 1024 × 500 | 1 |

Upload each folder in its numbered order. The headlines come from the problems brochure
(`tools/guides/build-problems-brochure.py`) and say only what the app does today.

## Making them again

When a screen they show changes, or the brand kit does:

1. Make a web export and copy it, with the club code and name swapped to the generic edition in
   `__common-*.js` (`code:'BAYSIDE',name:'Bayside Netball Club'`), as for the PDF editions
   (`docs/user-guide-editions/REPORT.md`), and serve it: `python3 tools/screenshots/serve.py <web> 8098`.
2. From `tools/screenshots`: `BASE=http://127.0.0.1:8098 python3 ../store/shoot.py <screens>`
   (phones at 390 × 800 points, 3x; tablets at 820 × 1180 and 1180 × 820, 2x).
3. `node tools/store/compose.mjs <screens> docs/store/screenshots` puts them in the frames.
4. Look at every image for real names (there must be none) and anything cut off.

`src/lib/__tests__/store-screenshots.test.ts` checks every image is there, at its store's size,
with no transparency.
