# Shantanu Shaw — Portfolio

The original seated desk illustration is the default homepage in development, production and the offline preview. Open the folder containing this README and package.json in Antigravity. Start with **ANTIGRAVITY.md** for the prompts. The project uses React, TypeScript, Vite and Three.js. There is no sign-in, hosted backend, API key or payment step.

## Open it

For an instant look, open **dist/Shantanu-Preview.html** in a browser. It includes the fonts, pictures, code and valley in a single file. External links and sending email require the usual network or mail apps.

For development, use Node.js 22.12+ or 24 and run these commands from the project folder. The first command is only needed in a fresh copy or after dependencies change.

```sh
npm ci
npm run dev
```

Open the URL printed by Vite, usually [http://127.0.0.1:5173/](http://127.0.0.1:5173/). The root URL keeps the section compass and scroll effects. The older `?hero=classic` URL displays the same seated artwork without those enhancements. Theme and language are stored for each browser origin. Match them and the viewport size when comparing versions.

Use the local Vite URL while editing. After editing, run `npm run build` to refresh the offline copies. Previously downloaded files remain snapshots.

## Check and rebuild

The website runs independently of earlier workstation studies. The seated project archive includes the website and offline preview. Blender experiments stay in the original workspace.

```sh
npm run check
npm run build
npm test
```

The build creates the production site in dist and identical offline copies at dist/Shantanu-Preview.html and studio/blender/homepage/Shantanu-Cinematic-Preview.html. Changes to the React source flow into both files. Older HTML studies in dist are preserved. Use npm run preview to serve the production site. The separate offline copy includes everything up front. The normal site loads the Three.js module only when a visitor opens the valley. That optional module currently triggers Vite's 500 kB advisory.

The smoke test uses the installed Chrome browser in headless mode. With Edge installed instead, set BROWSER_CHANNEL to msedge. PORTFOLIO_URL optionally targets a running development server. The test covers the two case studies, both demos, the gallery, mobile navigation, language and theme persistence, the résumé page count, overflow at five sizes and the valley. A still panorama is expected when WebGL is unavailable.

## Where to make changes

| File | What it controls |
| --- | --- |
| src/profile.ts | Email, GitHub, LinkedIn, product URL, local time zone and optional portrait |
| src/main.tsx | Header, SS animation, homepage selection, contact, themes and navigation |
| src/Home.tsx | About, skills, services, Beyond Code and printable résumé |
| src/CaseStudy.tsx | Both project pages, screenshots, timer and membership demo |
| src/Valley.tsx and src/valley-scene.ts | Dialog, perspective camera, panoramic backdrop and water shader |
| src/style.css and src/cases.css | Fonts, colours, transitions, responsive layout and print rules |
| src/language.ts | Language helpers and browser preferences |
| src/main.tsx, ClassicHero | Seated homepage introduction, ripples and buttons |
| src/assets/day.webp and night.webp | Original static seated artwork |
| src/Journey.tsx and journey.css | Section navigation and scroll effects |
| scripts/build-preview.mjs and scripts/portable.mjs | Standalone offline build |
| scripts/smoke.mjs | Repeatable browser tests |

Direct links use #/outstand, #/powerhouse and #/resume. Header links lead to #work, #about, #services and #contact. Use #beyond for the landscape. The interface supports English, Hindi and Bengali. Original product captures and the printable résumé stay in English.

## Add a real photograph later

About and the résumé are intentionally text-only. Save an approved, portrait-format WebP as src/assets/portrait.webp. In src/profile.ts replace the empty portrait export with the following two lines. Both layouts will pick it up. Rebuild and check the printed page.

```ts
import photo from './assets/portrait.webp'
export const portrait = photo
```

## What's real in this version

The two screenshot tours use Shantanu's supplied product captures. The timer and gym price calculator are standalone demonstrations. They do not access accounts or take payments. Powerhouse Fit X is described as a business website concept. The link to OUT-STAND comes from the project poster.

The homepage uses the original seated artwork in both themes. Pointer and scroll interactions leave the figure still. The compass, mountain ridge, project entrances and contact signature remain active when motion is enabled.

Run `node scripts/journey-check.mjs` after building to verify the artwork and navigation. The valley panorama has a Three.js camera, a water mesh, interactive waves and optional moonlight. Drag or use the arrow keys to pan, tap the water to make a ripple, and use plus or minus to zoom. Press Escape to return. No sound plays anywhere.

The interface uses locally bundled Manrope and Newsreader. Their OFL licenses are under src/assets. The source package excludes personal reference photos, raw videos, temporary files, installed dependencies and machine-specific configuration.

## Before publishing

Check the likeness, contact details, LinkedIn destination, CGPA, skills, project details, and whether the screenshots may be published. Check all three languages on a physical phone. The site has not been deployed. The scripts run locally.

