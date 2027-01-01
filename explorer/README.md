# KATHAAYA 360° Explorer — Prototype

This is an isolated static-site prototype inside the existing KATHAAYA Mythic Video Studio repository. It does not change the existing video-generation application.

## Run locally

Open `index.html` through a local HTTP server (not `file://`):

```bash
cd explorer
python3 -m http.server 8080
```

Then visit http://localhost:8080.

## 360° engine

The prototype uses [Pannellum](https://github.com/mpetroff/pannellum), an open-source WebGL panorama viewer, loaded from jsDelivr. It supports equirectangular panoramas, hotspots and virtual-tour scenes. The UI and story layer are custom KATHAAYA code.

## Panorama attribution

The current viewer test uses **Mysore palace panorama (6).jpg** by **Ssriram mt**, Wikimedia Commons, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

Source: https://commons.wikimedia.org/wiki/File:Mysore_palace_panorama_(6).jpg

This is a real photograph of Mysore Palace used only to test the 360° viewer. It is not Ayodhya and is not presented as a historical reconstruction. Replace it with a commissioned or appropriately licensed equirectangular environment before launch.

## GitHub Pages

The workflow at `.github/workflows/kathaaya-explorer-pages.yml` publishes only this `explorer/` folder. In repository Settings → Pages, set **Build and deployment → Source** to **GitHub Actions**. After that, pushes to `feat/kathaaya-360-explorer` will publish this prototype.

## Next engineering steps

1. Replace the reference panorama with original, accurately labelled 360° environments.
2. Generate multi-resolution tiles for large panoramas to avoid loading a full-resolution image on mobile.
3. Add a location graph and multi-scene transitions.
4. Add optional device-orientation controls with a clear permission prompt.
5. Add multilingual story data and audio narration.
6. Add analytics only after privacy/consent review.
