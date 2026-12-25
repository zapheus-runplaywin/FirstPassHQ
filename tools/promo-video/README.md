# FirstPass HQ promo video: the build kit

Makes the YouTube video in [`docs/promo-video/`](../../docs/promo-video/README.md). It has nothing to do with the app's
video tutorials, which are built from `tools/videos/`.

14 parts, each its own MP4 with a clean start and end, so one can change without touching the others.

## Rebuild a part

    bash build-part.sh 7        # one part: finished/07-....mp4 and .srt (about 1 second for each second of film)
    bash build-all.sh           # every part, or name some: build-all.sh 3 7
    bash join.sh whole.mp4      # join all 14 in order
    bash sheet.sh 7             # quick stills of a part on one sheet: out/sheet07.jpg
    bash sheet.sh 7 12.5,20     # stills at chosen seconds

Parts land in `finished/`, which git ignores. Copy the ones that changed into `docs/promo-video/`. If a part's length
changed, run `python3 captions.py` after building all 14, copy `finished/whole-video-captions.srt` too, and correct the chapter times in
`docs/promo-video/youtube-text.md`. Then run `python3 scripts/test-promo-video.py`, which checks all of that.

Needs Node with Playwright and Chromium, ffmpeg, and Python 3 with numpy, scipy, soundfile and Pillow.

## What to change

| To change | Edit |
| --- | --- |
| What happens in a scene | `parts/NN.js`. Each `{l:[...]}` is a shot; `l` names the voice lines it covers, so shots follow the voice |
| The words | `script.json`, then `build_voice_caps.py`, then `synth.py caps.json lines` (Kokoro, voice af_heart, set up by `tools/videos/setup.sh`). Only changed lines are spoken again. Then refresh `vo.json`, which maps each line to its length: `python3 vo_json.py` |
| How a person looks | `cast.js` |
| Places and props | `sets.js`, `court.js`, `bench.js` |
| An app screen | `shots.py NAME` (`shots_log.py` for the Log an injury screens). It runs the real app from the HQ repo's `tools/screenshots` with this video's made-up people. The picture goes straight into `shots/`, over the old one |
| Music and sound effects | `audio.py` |
| The thumbnail | `thumb.cjs` |

`toon.js` is the drawing library and `engine.js` does timing, captions, the big phone and the question cards.

## Rules to keep

- Made-up people and clubs only: the Bayside Bullets v the University Unicorns, half the people male and half female. Jordan (19, WD) is the injured athlete, Tess (16, WA) is the under-18 athlete and Logan is Tess's parent. The Bullets have their own crest; no FirstPass logo inside app screens.
- Coaches look after the injury first and log it after the game.
- Never say clearance always takes two sign-offs, or that HQ has no likes.
- Game day card, community hours and season KPIs show "Your club turns this on".
- The concern story never shows what happened.
