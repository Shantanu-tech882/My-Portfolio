<h1 align="center">Shantanu Shaw</h1><p align="center"><strong>Creative &amp; Full-Stack Developer</strong> · Jharkhand, India</p><p align="center">
  <a href="https://shantanu-portfolio-in.pages.dev/"><strong>Visit portfolio</strong></a> &nbsp;·&nbsp;
  <a href="https://shantanu-portfolio-in.pages.dev/#work">Projects</a> &nbsp;·&nbsp;
  <a href="https://shantanu-portfolio-in.pages.dev/#beyond">Dream Valley</a> &nbsp;·&nbsp;
  <a href="https://shantanu-portfolio-in.pages.dev/resume">Résumé</a> &nbsp;·&nbsp;
  <a href="https://shantanu-portfolio-in.pages.dev/#contact">Contact</a>
</p><a href="https://shantanu-portfolio-in.pages.dev/">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./src/assets/night.webp">
    <source media="(prefers-color-scheme: light)" srcset="./src/assets/day.webp">
    <img src="./src/assets/day.webp" width="100%" alt="Shantanu working at a white desk beside a mountain lake. Open the interactive portfolio.">
  </picture>
</a>

I wanted visitors to step into the landscape behind my desk. That idea became Dream Valley, a playable 3D world inside my portfolio.

I’m a BCA student specialising in Artificial Intelligence and Deep Learning at Arka Jain University in Jamshedpur. I built this site with React, TypeScript, Vite and Three.js to share my work and my love of the outdoors.

## Selected work

| Project | What I built | Try it |
| --- | --- | --- |
| [OUT-STAND](https://shantanu-portfolio-in.pages.dev/projects/outstand) | A study planner that turns a syllabus into daily tasks, with an AI tutor, practice quizzes and a focus mode. | [Open the app](https://out-stand.vercel.app/) |
| [Pro Fitness Gym](https://shantanu-portfolio-in.pages.dev/projects/pro-fitness-gym) | A website for Pro Fitness Gym in Chakradharpur, with four training zones, a weekly planner, a BMI calculator and WhatsApp membership and trial enquiries. | [Visit the site](https://profitness-foryou.netlify.app/) |

Select a project name to see its short film, screenshots and interactive demo. Turn the page in the OUT-STAND notebook or use the Pro Fitness Gym BMI calculator to see an eight-minute routine.

## Beyond Code

Open [Beyond Code](https://shantanu-portfolio-in.pages.dev/#beyond) and choose Explore the valley. Walk to the pier, board the boat and head for the opposite bank. At full throttle, the crossing takes about seven seconds. A rover is waiting by the trailhead.

| Action | Desktop controls |
| --- | --- |
| Walk, steer or drive | W A S D or arrow keys |
| Sprint or hop | Hold Shift or press Space |
| Board, drive or exit | E near the boat or rover |
| Look around or zoom | Drag or scroll |
| Open the field guide | P |

On touchscreens, use the on-screen joystick and tap the action prompts. Nature sounds are optional. If WebGL 2 is unavailable, the valley opens as a still panorama.

## How it works

- Seasonal landscape · The [scene renderer](src/seasons/landscape.ts) combines canvas layers for terrain, water, trees and weather. Tap the tree in spring to scatter petals, or tap the frozen river in winter to crack the ice.
- 3D simulation · React loads [the Three.js scene](src/valley-scene.ts) when the valley opens. The [movement controller](src/valley/simulation.ts) uses a fixed time step of 1/90 second so the boat handles consistently across different frame rates.
- Translation · The [language selector](src/language/catalog.ts) offers 131 options. English, Hindi and Bengali are built in. Other languages use browser or online translation with English fallback. Only interface text goes to the translation service.
- Accessibility · You can navigate by keyboard, switch to a right-to-left layout by selecting a language such as Arabic, or reduce animations through your device settings.
- Contact · A [Cloudflare Pages Function](functions/api/contact.ts) validates submissions, checks the Turnstile token on the server and sends plain-text email through Resend.

## Run locally

Use Node.js 22.12+ or 24 with npm. You can explore the portfolio and play Dream Valley without API keys.

```sh
git clone https://github.com/Shantanu-tech882/My-Portfolio.git
cd My-Portfolio
npm ci
npm run dev
```

Open the URL printed by Vite, usually http://127.0.0.1:5173. To test email delivery locally, follow the contact form setup below.

## Build and test

```sh
npm run check
npx tsc -p functions/tsconfig.json
npm run build
node scripts/game-check.mjs
npm test
npm run test:seo
```

Run `npm run preview` to inspect the production frontend locally.

The [game tests](scripts/game-check.mjs) cover movement, terrain boundaries and the boat crossing. The [browser tests](scripts/smoke.mjs) serve the built dist/ folder and exercise navigation, demos, accessibility, the résumé and the valley. They require a local installation of Chrome by default. Set `BROWSER_CHANNEL=msedge` to use Edge.

## Search and link previews

The production build renders the homepage, two case studies and résumé into HTML. [Page settings](src/pages.ts) define their URLs, titles, descriptions and social cards. The same URLs populate [the sitemap](https://shantanu-portfolio-in.pages.dev/sitemap.xml). Existing hash bookmarks still open their matching pages, and the offline file keeps hash navigation.

Run `npm run test:seo` after building to check the generated pages in Chrome with JavaScript enabled and disabled. When deploying under a new domain, update the origin in `src/pages.ts` and the links here. Cloudflare Pages serves the generated HTML at extensionless paths. Keep `404.html` in the build so unknown paths return a real 404.

<details>
<summary><strong>Contact form and Cloudflare Pages setup</strong></summary>

Use .env.example for the frontend and .dev.vars.example for the function. For local testing, copy them to .env.local and .dev.vars respectively. Keep both files out of Git.

| Variable | Where it belongs | Purpose |
| --- | --- | --- |
| VITE_TURNSTILE_SITE_KEY | Frontend build | Public Turnstile widget key |
| TURNSTILE_SECRET_KEY | Function secret | Server-side verification |
| RESEND_API_KEY | Function secret | Email delivery |
| CONTACT_TO_EMAIL | Function secret | Destination inbox |
| CONTACT_FROM_EMAIL | Function configuration | Sender address authorised by Resend |

Only the public site key belongs in the client bundle. Use a matching pair of Turnstile test keys for local development.

```sh
npm run build
npx wrangler pages dev dist
```

Open the URL printed by Wrangler to test the frontend and function together. A successful submission with a working Resend key sends a real email.

For production, connect the main branch to Cloudflare Pages. Use npm run build as the build command and dist as the output directory. Set the production variables, authorise the deployment hostname in Turnstile and redeploy. The static response headers ship with the build. The contact function sets its own response headers.

</details>

<details>
<summary><strong>Repository guide</strong></summary>

| Location | Responsibility |
| --- | --- |
| [profile.ts](src/profile.ts) | Profile, social links and project URLs |
| [main.tsx](src/main.tsx) | React entry point, navigation and theme |
| [CaseStudy.tsx](src/CaseStudy.tsx) | Project pages, media and screenshot galleries |
| [`src/seasons/`](src/seasons/) | Seasonal rendering and pointer interactions |
| [`src/valley/`](src/valley/) | Terrain, character animation, vehicles and water |
| [`src/language/`](src/language/) | Language catalogue, translations and fallback behaviour |
| [`scripts/`](scripts/) | Browser checks, simulation tests and preview tooling |

</details>

I’m open to internships, developer roles and freelance projects. [Get in touch](https://shantanu-portfolio-in.pages.dev/#contact) or connect with me on [LinkedIn](https://www.linkedin.com/in/shantanu-shaw-).
