<div align="center">

# 🔔 New Year Bell Choir Studio

**Arrange a New Year melody on a circular score and invite visitors to ring along**

[![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Web Audio](https://img.shields.io/badge/Web_Audio-API-DBB27C?style=for-the-badge)](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vite.dev/)
[![MIT License](https://img.shields.io/badge/License-MIT-C3CFAC?style=for-the-badge)](LICENSE)

</div>

---

## ✨ Highlights

- Arrange six bells on a circular sequencer with up to four bars. Each segment holds a rest, a hit, or an accent.
- Start with **Midnight Carol**, **Winter Waltz**, **Silver Rounds**, or an empty score. Play along on the on-screen bells or with the keyboard.
- Give each bell its own pitch, timbre, level, and stereo position. Shape the performance with tempo, meter, swing, and room reverb.
- Render a stereo WAV, save an editable JSON project, or export the whole instrument as one JavaScript file.

## 🎼 Compose and perform

1. Pick a score from **Load a score** and choose a bar. Each ring is a bell and each slice is a sixteenth-note step. The first step is at the top and the score runs clockwise.
2. Click a segment to cycle through **Off**, **Hit**, and **Accent**. Hold Shift to go in reverse. To edit with a keyboard, focus the score, use Left and Right for steps and Up and Down for rings, then press Enter or Space to cycle or Delete to clear. **Undo** and **Redo** apply to note edits.
3. Use **Mixer** to tune and audition any bell. Choose cast bronze, silver chime, or frosted glass. Mute or solo channels in the score and adjust their level and pan.
4. Open **Score settings** to edit the title, greeting, tempo, 3/4 or 4/4 meter, phrase length, swing, and room reverb. Choose whether the phrase repeats and whether visitors can edit the embedded score. The studio saves the draft in the current browser.
5. Press the center button to play or pause. **Stop** returns to the beginning. Click the bell pads or press **A S D F G H** while the instrument has focus to play along.
6. Use **Render WAV** to download one, two, or four phrases with the bell decay included as 44.1 kHz, 16-bit stereo PCM. **Project** saves or restores the score and widget settings as JSON.

## 🧩 Add the bell choir to a website

Choose **Export code → Download JS**, upload `new-year-bell-choir.js`, then paste the snippet into your page.

```html
<div id="new-year-bell-choir"></div>
<script defer src="/assets/new-year-bell-choir.js"
  data-target="#new-year-bell-choir"></script>
```

Set **Script path or URL** to where you uploaded the export and give each mount a distinct **Element ID**. The file contains the score, instrument, styles, and synthesizer. Shadow DOM scopes the widget to its container. Sound starts when a visitor presses Play, a bell pad, or its key while the instrument has focus.

Listen for a completed phrase on the host page.

```js
document.addEventListener('new-year-bell-choir:phrase', ({ detail }) => {
  console.log(detail.title, detail.bars, detail.steps, detail.cycle)
})
```

`steps` counts the steps per bar and `cycle` starts at 1. When repeat is enabled, the widget emits the event after each phrase. For a nonce-based Content Security Policy, set the nonce on the script tag to pass it to the widget stylesheet.

## 🧪 Test the integration

- **Test embed** opens the current export on a plain HTML page inside the studio. Try its narrow container, the page controls, and the phrase event.
- **Download test HTML** packages the instrument in an offline example. Open the saved file directly in a browser.
- Visit `/embed-demo.html` on your dev server or deployed site to try the default score on a standalone HTML page.
- Run `npm test` to check score resizing, swing, mute and solo, dial hit detection, audio synthesis, WAV encoding, project files, and embed markup.

## 🛠️ Tech Stack

| Layer | Technology |
| --- | --- |
| Studio | React 19, TypeScript 5.9, Lucide React, CSS |
| Instrument face | Canvas 2D with a cached dial and a separate playhead |
| Sound | Web Audio API, additive synthesis, stereo panning, convolution reverb |
| Widget | Standalone JavaScript, Shadow DOM, CSS container queries |
| Project files | Versioned JSON and browser localStorage |
| Build and tests | Vite 8, Node.js 24.14.0, Node.js test runner |
| Hosting | Netlify or Cloudflare Pages |

## 🧱 Architecture

The editor and standalone widget share the score, Canvas dial, and audio engine. The scheduler queues each strike against the audio clock and the playhead reads that same clock. WAV rendering runs the score through the same synthesis and effects in a separate offline context. [Audio clock](https://developer.mozilla.org/en-US/docs/Web/API/BaseAudioContext/currentTime) · [Offline audio rendering](https://developer.mozilla.org/en-US/docs/Web/API/OfflineAudioContext)

```text
react-new-year-bell-choir-studio/
├── public/
│   ├── embed-demo.html
│   └── fonts/
├── src/
│   ├── bells/             # Score, timing, dial, synthesis, and WAV rendering
│   ├── runtime/           # Standalone instrument and embedding entry point
│   ├── studio/            # Project files and export
│   ├── ui/                # Editor dialogs
│   ├── App.tsx
│   └── index.css
├── tests/
├── netlify.toml
├── wrangler.jsonc
└── vite.config.ts
```

## 🚀 Local Development

Use the Node.js version in [.node-version](.node-version).

```bash
npm ci
npm run dev
```

`npm run build` checks TypeScript and creates `dist/` with the studio, demo page, and one-file runtime. `npm run preview` serves the production output locally.

## 🌐 Deployment

### Netlify

[![Deploy to Netlify](https://www.netlify.com/img/deploy/button.svg)](https://app.netlify.com/start)

Import the GitHub repository and select the production branch.

| Netlify setting | Value |
| --- | --- |
| Base directory | Leave blank for a standalone repository. Set `react-new-year-bell-choir-studio` for a nested project. |
| Build command | `npm run build` |
| Publish directory | `dist` |
| Node.js | `24.14.0` from `.node-version` |

Build settings are in [netlify.toml](netlify.toml). [Netlify Vite guide](https://docs.netlify.com/build/frameworks/framework-setup-guides/vite/)

### Cloudflare Pages

[![Deploy to Cloudflare Pages](https://img.shields.io/badge/Deploy_to_Cloudflare_Pages-F38020?style=for-the-badge&logo=cloudflare&logoColor=white)](https://dash.cloudflare.com/?to=/:account/workers-and-pages)

Choose **Create application** → **Continue to Pages** → **Import an existing Git repository**, then select the repository and production branch.

| Pages setting | Value |
| --- | --- |
| Framework preset | React (Vite) |
| Build command | `npm run build` |
| Build output directory | `dist` |
| Root directory | Leave blank for a standalone repository. Set `react-new-year-bell-choir-studio` for a nested project. |

Choose **Save and Deploy**. The output directory is configured in [wrangler.jsonc](wrangler.jsonc). [Cloudflare Pages build configuration](https://developers.cloudflare.com/pages/configuration/build-configuration/)

## 📄 License

The code is [MIT](LICENSE). The bell illustrations are drawn in Canvas and all preset scores are original. The sounds are synthesized in the browser. Dependency notices ship with the build. [Inter license](public/fonts/Inter-LICENSE)
