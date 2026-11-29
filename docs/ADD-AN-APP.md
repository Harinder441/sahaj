# Add an app

Adding an app is three things: a folder, an entry in `apps.json` and an icon. Nothing else changes. The build gives
the app its own page title, web manifest and icons (so it can be added to a phone's home screen as its own app),
puts it on the front page, generates its audio manifest and saves it all for offline use.

Example: a maths app served at `<site>/maths/`.

## 1. The folder: `apps/maths/`

```
apps/maths/
  index.html   the page: <html data-root="../">, no <title> or icon links (the build adds them), links ./main.js
  main.js      the app
  icon.svg     square icon, 400×400 viewBox, background to the edges, picture inside the middle 80% (circle)
```

`index.html` starts like `apps/clock/index.html`. Keep `data-root="../"`: shared code uses it to find the site root
under any URL. Leave out `<title>`, `theme-color`, the manifest and the icon links; the build writes them from
`apps.json`.

`main.js` uses what `shared/` gives every app:

```js
import { loadClipPack } from '../../shared/clip-player.js';
import { createSpeaker } from '../../shared/speaker.js';
import { keepAwake, keepAwakeWhileOpen } from '../../shared/wake-lock.js';
import { startOffline } from '../../shared/offline.js';

const pack = loadClipPack('maths');                     // audio/pa/maths/manifest.json, clips load in the background
const speaker = createSpeaker({ pack, caption: (sentence, show) => { /* draw or hide a caption */ } });

document.body.addEventListener('click', async () => {
  speaker.unlock();                                     // first thing in the tap, so audio may start
  keepAwake();
  const sentence = { clips: ['ikk', 'te', 'ikk'], text: 'ਇੱਕ ਤੇ ਇੱਕ' };
  await speaker.say(sentence, speaker.routeFor(sentence.clips));
});
keepAwakeWhileOpen();
startOffline();                                         // needed: an app opened from its own home-screen icon registers offline mode itself; it also shows the offline mark in the top corner
```

A sentence is a list of clip ids plus its Gurmukhi text. `routeFor` picks the voice clips when every clip has loaded,
else the device's Punjabi voice, else a caption, so a tap is never silent.

## 2. The entry: `apps.json`

```json
{
  "site": { "name": "Sahaj", "description": "…", "color": "#f4efe4", "theme": "#f4efe4" },
  "apps": [
    { "id": "clock", "name": "ਘੜੀ", "roman": "Ghadi", "label": "Clock", "color": "#7fc8ff", "theme": "#1d2433" },
    { "id": "maths", "name": "ਗਿਣਤੀ", "roman": "Ginti", "label": "Maths", "color": "#ffd29a" }
  ]
}
```

| Field | Used for |
|---|---|
| `id` | folder name and URL path (`/maths/`) |
| `name` | page title, home-screen label, name under the tile (Gurmukhi) |
| `roman`, `label` | manifest description and screen-reader label |
| `color` | splash-screen background |
| `theme` | browser bar colour (optional, defaults to `color`) |

Restart `npm run dev` after editing `apps.json`.

## 3. The icon: `apps/maths/icon.svg`

A picture of what the app does, with no words to read. The build turns it into `icon-192.png` and `icon-512.png`
(listed for both normal and maskable use) and uses the SVG as the favicon and front-page tile. Android crops maskable
icons to a circle or a squircle, so keep the picture inside the middle 80%.

## What the build makes for each app

```
dist/maths/index.html              <title>ਗਿਣਤੀ</title>, theme-color, manifest and icon links
dist/maths/manifest.webmanifest    id, start_url and scope ./ (= /maths/), name, short_name, icons
dist/maths/icon.svg, icon-192.png, icon-512.png
dist/audio/pa/maths/manifest.json
```

## Audio

Put clips in `audio/pa/maths/<clip-id>.mp3` (or `.ogg`, `.opus`, `.m4a`, `.webm`, `.wav`). The build writes
`audio/pa/maths/manifest.json` from the files (`npm run audio` does it on its own). An optional
`audio/pa/maths/pack.json` names the voice (`{ "voice": "…", "licence": "…", "source": "…" }`). To swap in another voice,
replace the clip files with the same ids; no code changes.

## Check

```
npm run check     # word rules + build + precache and identity check
npm run preview   # open http://localhost:4173/maths/
```

The check fails the build if any built file, clip, manifest or icon is missing from the service worker, or if an app
page has no title, no manifest, a manifest scope that is not its own folder, or a missing 192/512 icon.
