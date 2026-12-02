# Quran Clip Maker

Make short recitation videos in the style of TikTok Quran clips: a night-blue color grade, the surah name at
the top, and each verse shown in Madinah mushaf (Uthmani Hafs) script on a blue banner with an ornate verse number, timed to the
recitation.

Everything runs in the browser. Nothing is uploaded anywhere.

## Run it

Open `index.html` in a browser. Keep `quran-data.js` in the same folder.

```bash
# macOS
open quran-clip/index.html
# Linux
xdg-open quran-clip/index.html
```

Chrome, Edge and Safari save **MP4** (H.264). Firefox saves **WebM**.

## Making a video

1. **Verses**: pick the surah and the verse range.
2. **Background and recitation**: add a background video or photo and the recitation audio. If your background
   video already has the recitation in it, tick "Use the background video's own sound instead".
   With no files, the preview uses a built-in animated background.
3. **Timing**: press **Start tap-sync**, then tap the big button (or press Space) the moment each verse begins.
   Tap once more where the video should end. You can also type each verse's start time, or use
   **Spread evenly**. "Video starts at" skips an intro in the audio.
4. **Look**: 9:16 for TikTok, Reels and Shorts, 16:9 or 1:1. Adjust the grade strength and text size, and
   optionally show the surah name, the English meaning (Saheeh International) and your handle.
5. **Render**: the clip plays once in real time while it records. Keep the tab open and on screen, then press
   **Save video**. If the result looks choppy on a phone, pick 720p.

## Sources and licenses

- Quran text: Uthmani script from [quranenc.com](https://quranenc.com). English meaning: Saheeh International,
  from [tanzil.net](https://tanzil.net). Both come from the
  [quran-json](https://github.com/risan/quran-json) package (CC BY-SA 4.0); `quran-data.js` is a compact
  re-packaging of `quran_en.json` from version 3.1.2.
- Arabic font: KFGQPC Uthmanic Script Hafs by the King Fahd Glorious Quran Printing Complex, the font of the
  Madinah mushaf, embedded unmodified in `index.html`. The Complex allows it to be used, copied and distributed
  free of charge, but not sold or modified. The quran-json text uses this font's own code points for the open
  tanween, so the two must stay paired.
- Latin font: [Amiri](https://github.com/aliftype/amiri) (SIL Open Font License 1.1), from Google Fonts.

Use footage and recitations you have the right to post. Re-uploading another creator's clip can get your video
taken down.
