# Dale Campion Archive

A quiet personal archive of motorcycle rides, national park trips, overseas travel, family stories, photography, gear, and short films.

This is a static site. GitHub Pages can serve it from the `docs/` folder.

## Local development

```bash
npm install
npm run dev
```

The app runs at `http://127.0.0.1:43123`. Posts, gear, places, custom categories, and uploaded media stay in this browser.

## Production build

```bash
npm run build
```

The production files are written to `docs/`, including `.nojekyll` and `404.html`. Asset paths are relative, and navigation uses hash routes such as `#/parks`, so the site works at `https://rgwebd.github.io/dale-campion/`.

## Archive ownership

Use Settings to export or import a full JSON backup of posts, gear, places, custom categories, and uploaded media.
