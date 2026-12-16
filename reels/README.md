# Recitation Reel Studio

Make vertical Quran-recitation reels in the **"One good recitation from a different city"** format, for any city and country.

Each reel is 1080×1920 and has:

- the title, a city chip (photo, city, country, flag) and the recitation video in a rounded 16:9 card with a soft blue glow
- the reciter's name and riwāyah under the video
- the Uthmani Arabic, highlighted **word by word in time with the recitation**, with the English line below it
- the verse reference and your brand
- an ending: an optional "Find Qari … on {brand}" phone screen and an end card with a verse (one word in gold), a button and the platforms. Leave the brand name empty and the reel ends on the verse alone, with no app promo.

The layout, sizes, colours and animation timings were measured frame by frame from the reference reel (Kabul, Al-Kahf 79–81). The Arabic is set in the same typeface, KFGQPC Uthmanic Script Hafs.

## Make a reel (browser, no install)

Open `index.html` in Chrome, Edge or Safari. Double-clicking the file works, and so does serving the folder.

1. **City & country**: use *Quick pick* (110+ cities in 80+ countries, English and Arabic names and flags), or type your own. Add a city photo if you have one; otherwise a dusk-skyline tile is drawn.
2. **Reciter**: name (English/Arabic), Instagram handle, prayer, riwāyah, and optionally "in the style of".
3. **Recitation video**: drop it on the preview. Set the start and end points, and use zoom and pan to frame the imam inside the 16:9 card.
4. **Verses**: choose the surah and āyāt, then click **Build lines**. Each āyah is split into lines that fit the screen, breaking at waqf marks where possible. The English is pre-filled from Saheeh International: edit it per line or paste your preferred translation, and set the translation credit.
5. **Tap-sync**: click **Tap-sync all words**, then press <kbd>Space</kbd> (or the big TAP button on a phone) at the start of every word as the reciter says it. <kbd>Backspace</kbd> undoes, <kbd>Esc</kbd> stops, and 0.75×/0.5× speed helps with fast passages. If the reciter repeats a passage, duplicate the line (⧉) and change its word range. Use −0.05/+0.05 to nudge a whole line.
6. **Ending**: optionally add an app screenshot for the phone screen. Pick the end-card line and click a word to make it gold.
7. **Your brand**: name, accent colour, icon, button text, platforms.
8. **Caption**: the bilingual Instagram caption (English + Arabic, verse, credits, hashtags) is written for you. Click **Copy caption**.
9. **Export video**: records the reel in real time. Chrome and Edge save H.264 MP4; Safari saves MP4.

Reels are kept in your browser (the list at the top). **+ New city** starts the next city's reel and keeps your brand and ending settings. **Save .json** and **Open…** move a reel between devices. Videos are never stored, so re-attach the video after reopening.

## Auto-sync instead of tapping (command line)

`tools/align.py` times every word from the audio with an Arabic speech model (wav2vec2, CTC forced alignment), so you can skip tap-sync. Build the lines and set the video's start and end in the studio, **Save .json**, then:

```bash
pip install torch torchaudio --index-url https://download.pytorch.org/whl/cpu
pip install transformers soundfile numpy
python tools/align.py my-reel.json --video recitation.mp4 --write
```

It prints each word's time and confidence, and marks any word below 0.3 with `<- check`. Long held vowels (madd) and ghunnah are handled. Reopen the .json in the studio to fine-tune, or render it straight away. The model downloads about 1.2 GB on first run; if Hugging Face downloads fail on a locked-down network, set `HF_HUB_DISABLE_XET=1`.

## Studio-quality render (command line)

For frame-perfect H.264 (x264, CRF 16, 30 fps) use the renderer. It draws every frame with the same engine as the browser.

```bash
cd reels
npm install                      # fonts, flags and Quran text (only needed to rebuild assets)
npm i playwright && npx playwright install chromium
node tools/render.mjs my-reel.json --video recitation.mp4 --out out/my-reel.mp4
# optional: --city city.jpg --icon icon.png --phone screenshot.png --fps 30 --crf 16
# stills only: --frames 3,20,62 --png-dir out/stills
```

`my-reel.json` is the file from **Save .json**, and the images you added in the studio are inside it. Needs `ffmpeg` on your PATH.

The renderer also brings the recitation to -16 LUFS with a single fixed gain, so the dynamics stay as recorded and the true peak stays under -1.5 dB. Mosque streams and phone recordings are often much quieter than that. Use `--loudness -14` for a different target, or `--loudness off` to keep the original level.

## Files

| Path | What it is |
| --- | --- |
| `index.html`, `studio.js`, `studio.css` | the studio |
| `engine.js` | draws a frame at time *t* (shared by the studio and the renderer) |
| `lib.js` | Quran loader, flags, caption writer |
| `assets/presets.js` | cities, countries, riwāyāt, prayers. Add your own cities here. |
| `assets/quran/` | Uthmani text (KFGQPC Hafs encoding) and Saheeh International English, one file per surah |
| `assets/fonts.js`, `assets/flags.js` | embedded fonts and flags (generated) |
| `projects/kabul.json` | the reference reel rebuilt as a project (timings measured from the original) |
| `projects/dhaka.json` | a finished reel: Shamsul Haque, Al-Hashr 22–24 (auto-synced, brand-free ending, city photo included) |
| `projects/cairo.json` | a finished reel: Sheikh Ahmed Gaafar leading ʿIshāʾ at Al-Azhar Mosque, Al-Ghashiyah 1–16 with the basmala (auto-synced, brand-free ending, city illustration included; the video isn't) |
| `assets/cities/cairo.svg` | the abstract Cairo illustration used for the city chip (original artwork). To use it, render it to PNG/JPG at 640×394 and pick it with **Photo…** |
| `tools/align.py` | auto-sync: word timings from the audio |
| `tools/build-assets.mjs` | rebuilds `assets/` and `projects/sample.js` from `node_modules` |
| `tools/render.mjs`, `tools/render.html` | the offline renderer |

After adding a city from a new country to `assets/presets.js`, run `node tools/build-assets.mjs` to include its flag.

## Notes

- The Arabic text follows Ḥafṣ ʿan ʿĀṣim. For other riwāyāt the riwāyah label and caption change, but check the text: where a word differs, save the .json, set that line's `text` to the correct words (for example `"text": "…"` in `segments[i]`) and open it again.
- The title font is Bricolage Grotesque, the closest open font to the original's commercial display face. Inter is used for the small labels.
- The default brand is "Your App", with your initial as the icon. Put in your own name, icon and colours, or clear the name for a brand-free ending.
- `credits` in the project file (one credit per line) is added to the caption, for example the original video's source and a photo licence.
- For the caption, `reciter.title` / `titleAr` replace the default "Qari" / "القارئ" (for example "Sheikh" / "الشيخ"; `false` drops the title), and `city.place` / `placeAr` name the mosque ("leading Isha prayer at Al-Azhar Mosque, Cairo").

## Credits

Quran text: King Fahd Glorious Qur'an Printing Complex, via [quran-json](https://github.com/risan/quran-json) (CC BY-SA 4.0). English: Saheeh International. Fonts: KFGQPC Uthmanic Script Hafs, Bricolage Grotesque (OFL), Inter (OFL). Flags: [flag-icons](https://github.com/lipis/flag-icons) (MIT). Dhaka photo in `projects/dhaka.json`: "Dhaka skyline at golden hour 01" by Wasiul Bahar, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), via Wikimedia Commons. Alignment model: [jonatasgrosman/wav2vec2-large-xlsr-53-arabic](https://huggingface.co/jonatasgrosman/wav2vec2-large-xlsr-53-arabic) (Apache 2.0).
