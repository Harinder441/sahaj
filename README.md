# ਸਹਜ Sahaj

Small Punjabi apps for adults with Down syndrome. Offline, voice first.

Sahaj (ਸਹਜ, "easy, natural") is a set of very small web apps for adults who learn best by hearing and doing rather
than reading: people with Down syndrome or another intellectual disability, and anyone who is more at home in spoken
Punjabi than in text. Each app does one thing. There are no menus, no scores, no levels, no wrong answers and nothing to
read: you tap a picture and a calm voice speaks.

## Apps

| App | What it does |
|---|---|
| ਘੜੀ Clock (`/clock/`) | A big analogue clock on a sky that follows the time of day. Tap anywhere: it says the time now in Punjabi, then the next hour, and lights that hour on the rim. `/clock/?test` is a check page for family and helpers (any time, both wording styles, the voice route in use, a printable table of sample times). |

All Punjabi wording is a draft until a native speaker has checked it.

## How it works

- **One site, one URL, each app installs on its own.** The front page lists every app with its icon and name; each app
  lives at `<site>/<app>/` with its own title, icon and web manifest. Open an app, then "Add to Home screen", and it
  gets its own icon and name and opens straight into that app.
- **Offline after one visit.** A service worker saves every page, script and audio clip on the first visit. After that
  the site opens with no network. A new version downloads in the background and is used from the next time the site is
  opened, never in the middle of use.
- **Voice first, never silent.** A sentence is a row of short recorded clips. If a clip has not loaded yet, the app
  uses the device's own Punjabi voice (`pa-IN`), and if the device has none, it shows the sentence as large text for
  whoever is sitting alongside.
- **Screen stays on** while an app is open, where the browser allows it.
- **No accounts, no tracking, no calls to any other site.**

## Run it

Needs Node 22 or newer.

```
npm install
npm run dev        # http://localhost:5173/ and /clock/ (no offline mode in dev)
npm run check      # word rules for every minute of the day + build + precache and manifest check
npm run preview    # the built site with offline mode, http://localhost:4173/
```

`npm run build` writes a static site to `dist/`. It uses relative paths, so it runs from any folder on any static host
(it needs https, or localhost, for offline mode and the screen lock).

**On a phone:** open the site, tap an app, then use the browser menu → "Add to Home screen" (or "Install app"). Do this
for each app you want as its own icon. Add the apps before the Sahaj front page, if you add that at all: the front
page's own manifest is limited to `index.html` so it never claims an app's pages, but browsers handle overlapping
apps on one site unevenly.

## Layout

```
apps/index.html         front page (tiles and titles come from apps.json)
apps/icon.svg           the Sahaj icon
apps/<app>/             one folder per app: index.html, main.js, icon.svg
apps.json               site name and the list of apps (names, colours)
shared/                 used by every app: clip player, voice fallback, offline, screen lock, service worker
audio/pa/<app>/         recorded clips, <clip-id>.mp3, plus a generated manifest.json
scripts/                per-app manifests and PNG icons, audio manifest generator, precache check
docs/ADD-AN-APP.md      how to add an app
```

## Fork it

- **Another voice:** replace the files in `audio/pa/<app>/` with clips of the same ids (`apps/clock/CLIPS.md` lists
  the clock's). Only use recordings made by someone who agreed to share them.
- **Another language:** the clock's wording rules are in `apps/clock/time-words.js`; `npm run verify` checks them
  for every minute of the day.
- **Another app:** see [docs/ADD-AN-APP.md](docs/ADD-AN-APP.md).
