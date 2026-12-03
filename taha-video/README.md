# Ta-Ha 20:13–15: editable video project

This is a rebuild, from scratch, of a short Quran video: an open mushaf in warm light, with words lifting off the page into a title.
Everything is drawn by code: a three.js book plus a 2D canvas overlay, so every word, timing, colour and camera move can be changed.

- `taha.html`: the whole project in one self-contained file. It embeds the KFGQPC Uthmanic Hafs font and the verse text.
- `three.module.js`: three.js r160 (MIT).
- `render.js`: turns the page into an MP4.

## Editing

Open `taha.html` and find the block marked **EDIT HERE**. It is near the top of the second `<script>`, below the long font line.

| Setting | What it controls |
| --- | --- |
| `SUBS` | English subtitles as `[start, end, text]`. Use `\n` for a second line. |
| `TITLES` | The three title blocks. Each word is referenced as `"verse:word"`, for example `'14:3'` is ٱللَّهُ. Each has a centre, line heights and a size. For each word, `in: 'fade'` or `'fly'` sets its entrance, `t: [start, end]` its timing, and `out` makes it fly back into the page. |
| `HIGHLIGHTS` | Gold glow on page words as `[word, on, dimAt, offAt, dimLevel]`. |
| `FLARES` | Lens flare that sits on a word. |
| `EXPOSURE` | Light level on the book over time (for example, the dark moment at "I almost conceal it"). |
| `CAM` | Camera keyframes as `[t, position, look-at, fov]`. The spine is at x = 0, the right page spans x 0…1, and the top of the page is at z = −0.71. |
| `DOF` | Depth of field: which band of the screen is sharp, and how much blur there is. |
| `COLORS`, `BOOK` | Colours, and when the cover opens and the page turns. |

The page text flows automatically from verse 20:13 onwards. The first three lines break exactly as in a printed mushaf.

## Rendering

You need Node with Playwright (Chromium) and ffmpeg.

```bash
npm i playwright
node render.js --stills 2.6,6.4,14,28.6,36.5             # quick check images
node render.js recitation.wav taha-20-13-15.mp4          # full video, 1920×1080, 30 fps, 37 s
node render.js recitation.wav part.mp4 --from 20 --to 26 # just a section
```

The recitation audio is not included. Pass your own file; the timings are set for a recitation that starts at 0 s and ends at about 36 s.

Text: Quran text (Uthmani, KFGQPC encoding) via the quran-json package (CC BY-SA 4.0). The translation is Saheeh International.
