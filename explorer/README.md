# KATHAAYA — Immersive Story Explorer

KATHAAYA is a static, mobile-responsive storytelling experience. The first expedition is an original stylised 3D interpretation inspired by the Ramayana's Ayodhya Kanda.

## Run locally

From this folder:

```bash
python3 -m http.server 8080
```

Open http://localhost:8080.

## Experience

- Original procedural 3D river city, palace, ghats, trees, dusk lighting and story markers.
- Full-orbit camera controls, touch drag, zoom, auto-rotation and fullscreen.
- Seven story chapters: the planned coronation, Manthara's counsel, Kaikeyi's boons, Rama's acceptance, Sita's choice, Lakshmana's vow and the departure from Ayodhya.
- Story modal with previous/next chapter navigation, keyboard arrows, Escape dismissal and focus containment.
- Discovery progress is restored between visits using browser local storage; users can reset their expedition.
- The first expedition concludes at the threshold of the forest; it is the Ayodhya Kanda opening journey, not the entire Ramayana.
- Responsive layout, reduced-motion support, WebGL failure messaging and capped device pixel ratio.

## Product behaviour

- No account or backend is required. Discovery state is stored locally in the visitor browser.
- The seven chapters can be opened from the story list or by selecting a 3D marker.
- Progress is private to the current browser and is not synchronised across devices.

## Technology

Three.js r128 and OrbitControls are loaded from jsDelivr. The world is generated from original geometry in `app.js`; there are no paid APIs or proprietary 3D assets.

## Visual honesty and licensing

The 3D environment is a stylised artistic interpretation, not an archaeological reconstruction or a claim about the historical appearance of Ayodhya. The hero photograph is present-day Ram Ki Paidi waterfront by Vanshiikaa, Wikimedia Commons, released under CC0 1.0: https://commons.wikimedia.org/wiki/File:Ram_Ki_Paidi_waterfront.jpg

The story text is an original short retelling. Details can vary among Ramayana traditions; the copy avoids presenting one retelling as the only version.

## QA and deployment

Run `node --check app.js` and `node qa-check.mjs` from this directory. The GitHub Actions workflow runs both checks before deploying the `explorer/` folder to GitHub Pages.

Repository Pages must first be enabled with **Settings → Pages → Build and deployment → Source → GitHub Actions**. The workflow cannot create the Pages site when the repository's GitHub integration lacks Pages administration permission.
