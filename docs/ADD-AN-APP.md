# Add an app

Adding an app is three things: a folder, an entry in `apps.json` and a tile picture. Nothing else changes: the build
picks up the page, the front page shows the tile, the audio manifest is generated and the service worker saves it all
for offline use.

Example: a maths app served at `<site>/maths/`.

## 1. The folder: `apps/maths/`

```
apps/maths/
  index.html   the page; <html data-root="../">, links /manifest.webmanifest and ./main.js
  main.js      the app
  tile.svg     the picture on the front page (square, no text to read)
```

`index.html` starts like `apps/clock/index.html`: keep `data-root="../"` (shared code uses it to find the site root
under any URL) and the `/manifest.webmanifest` and `/icon.svg` links (the build makes them relative).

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
startOffline();
```

A sentence is a list of clip ids plus its Gurmukhi text. `routeFor` picks recorded clips when every clip has loaded,
else the device's Punjabi voice, else a caption, so a tap is never silent.

## 2. The entry: `apps.json`

```json
[
  { "id": "clock", "name": "ਘੜੀ", "label": "Clock", "color": "#7fc8ff" },
  { "id": "maths", "name": "ਗਿਣਤੀ", "label": "Maths", "color": "#ffd29a" }
]
```

`id` is the folder name and the URL path, `name` and `label` are for screen readers, `color` is the tile background.
Restart `npm run dev` after editing `apps.json`.

## 3. The tile: `apps/maths/tile.svg`

A square picture of what the app does, with no words to read.

## Audio

Put clips in `audio/pa/maths/<clip-id>.mp3` (or `.ogg`, `.opus`, `.m4a`, `.webm`, `.wav`). The build writes
`audio/pa/maths/manifest.json` from the files (`npm run audio` does it on its own). An optional
`audio/pa/maths/pack.json` names the voice (`{ "voice": "…", "licence": "…", "source": "…" }`). To swap in another voice,
replace the clip files with the same ids; no code changes.

## Check

```
npm run check     # word rules + build + precache check
npm run preview   # open http://localhost:4173/maths/
```

The precache check fails the build if any built file or listed clip is missing from the service worker.
