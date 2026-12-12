# Leon Chandra Razib — Personal Website

A one-page portfolio built with **Next.js 13 (App Router)** and **React 18**.
Thousands of points of light spell one word per screen — Leon, Engineer,
a portrait, Engineer, Senior, Team Lead, 7, AI + ML, Rebuilt, the tools, @ — and fly from one word to the next as
the page scrolls. It builds to static HTML; no server is needed at runtime.

## Getting started

```bash
npm install
npm run dev
```

Open http://localhost:3000

## Build for production

```bash
npm run build        # writes the static site to out/
npx serve out        # to look at that build locally
```

## Editing your content

- **The words people read** (headings, the one line under each, the platform
  links, email): `app/page.js`.
- **The projects** (their names, what each one is, what you did, the links):
  the `projects` list at the top of `app/Projects.js`. Choosing one on the page
  makes the lights spell its name.
- **The words the lights spell**: the `WORDS` list at the top of
  `app/Stage.js`. The scene order is the `ORDER` list just above it and must
  match the scenes in `app/page.js`.
- **Colours and fonts**: `app/tokens.css`.
- **The portrait**: `public/portrait.jpg`. The second scene redraws it in lights:
  bright where the photo is bright, nothing where the backdrop is plain red.
  Replace the file to change the portrait; a photo on a plain red backdrop works
  as is, any other backdrop needs the test in `portraitPoints` (in `app/Stage.js`) adjusted.

## Project structure

```
app/
  layout.js            Metadata, fonts, the site address used for share links
  page.js              The eleven scenes and everything they say
  Stage.js             The canvas of lights: shapes, motion, pointer, ripple (client)
  Projects.js          The project picker in the "7" scene (client)
  stage.css            The page's styles
  tokens.css           Colours, fonts and the spacing scale
  base.css             Shared base rules
  opengraph-image.jpg  The picture shown when the link is shared (1200 x 630)
  twitter-image.jpg    The same picture, for X
  Mark.js              The logo, drawn for the header
  icon.svg             The logo as the browser-tab icon
public/
  portrait.jpg         The photo the portrait scene is drawn from
  logo.svg             The logo on its dark tile, to use elsewhere
  logo-mark.svg        The logo alone, on a clear background
_archive/              Earlier versions, kept locally, not built or deployed
```

## The share image

`app/opengraph-image.jpg` was captured from the running page at 1200 x 630.
If the first scene changes, capture it again so the preview still matches.

## Deploy

The site is live at https://zxlcrg.github.io, served by GitHub Pages.
Every push to `main` rebuilds and republishes it
(`.github/workflows/deploy.yml`); nothing else needs doing.

`npm run build` writes the static site to `out/`. To host it somewhere else,
upload that folder and set the `SITE_URL` environment variable to the new
address when building, so shared links carry the right preview image.
