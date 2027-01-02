# KATHAAYA: stand inside the Ramayana

Nineteen places in 360 degrees, from Ayodhya to Lanka and home again, narrated in Hindi and English. Static files, no build step, no outside requests. Cloudflare Pages publishes this folder from `main`.

Run it: `python3 -m http.server 8080` in this folder. Check it: `node qa-check.mjs`.

| File | What it holds |
| --- | --- |
| `journey.json` | The story: narration, source in Valmiki, how tellings differ, a question to think about. `[English, Hindi]` pairs |
| `looks.json` | For each place: camera move per beat, tap-to-learn notes, moving water `[centre, half width, top, bottom]` in degrees, lamp flicker, floating particles, sounds |
| `map.json`, `map.webp` | The journey map: each spot's position in percent of the picture, its name today, and the scenes there |
| `scenes/<id>-d.webp` | Depth, sky and leaf map made by `panorama/depth.py`. Make it again whenever the picture changes |
| `engine.js` | The 360 viewer (WebGL) and the particles |
| `sound.js` | River, wind, birds, fire, tanpura and more, synthesised in the browser |
| `app.js` | Narration, guided camera, controls, languages, sharing |
| `scenes/` | `<id>.webp` 4096 wide, `-m` 2048, `-s` 1024 for a fast first view, `-t` thumbnail |
| `audio/` | Narration and `timing.json` |
| `sw.js`, `manifest.webmanifest` | Offline use and installing as an app |

Changing any narration text means re-recording it; changing a picture usually means new camera moves and notes. Both are described in `../panorama/README.md`. Then raise the `MEDIA` number in `sw.js`, or returning visitors keep the old file.

**Honesty.** The pictures are AI artworks, not records of real places. The voices are synthetic. The retelling is original, follows Valmiki, and says where later traditions differ. Every place carries one verse in Sanskrit with its number. Numbers follow the IIT Kanpur text (valmiki.iitk.ac.in); Gita Press numbers some late Yuddha Kanda sargas two or three lower. The map shows no modern borders, and its places follow tradition.
