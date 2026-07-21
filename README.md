# Aqua Kids Academy — Next.js

The swimming-camp registration site as a **Next.js** app (App Router).
It's a faithful port of the original design — the proven registration UI
(bilingual EN/AR, multi-step form, map, uploads) is mounted at runtime, so
it looks and behaves exactly like the original while giving you a real
Next.js project you can deploy and extend.

## Run it locally

Requires **Node.js 18.18+** (not installed on this machine yet — see below).

```
cd aqua-kids-nextjs
npm install
npm run dev
```

Open http://localhost:3000

### Installing Node.js (macOS)
Easiest: download the "LTS" installer from https://nodejs.org and run it.
Then re-open your terminal and confirm with `node -v`.

## Deploy (no local Node needed)

Push this folder to a GitHub repo and import it at https://vercel.com —
Vercel installs and builds it in the cloud. Free for this kind of site.

## Project layout

| Path                     | What it is                                                    |
|--------------------------|---------------------------------------------------------------|
| `app/page.js`            | Server page — reads the UI markup and passes it to the client. |
| `app/AquaKidsApp.jsx`    | Client component — injects the UI and boots the runtime.       |
| `app/app-markup.html`    | **The UI + all content.** Edit prices, text, dates here.       |
| `app/layout.js`          | HTML shell, page title / SEO metadata.                        |
| `app/globals.css`        | Base page styles (background, reset).                         |
| `public/lib/`            | React, ReactDOM, Leaflet, the runtime. Don't edit.            |
| `public/fonts/`          | Web fonts.                                                    |
| `public/uploads/`        | Hero photo + icons.                                           |

## Editing content

All text/prices live in `app/app-markup.html`, in the app-source `<script>`
near the bottom, under `T = { en:{...}, ar:{...} }` (edit both languages):

- **Price:** `PRICE = 120;`
- **Sibling discounts:** `discPct = numKids>=3 ? 15 : numKids===2 ? 10 : 0`
- **Headline / labels:** the `T` object
- **Session dates / times / levels:** `PERIODS`, `TIMINGS`, `LEVELS`
- **Hero photo:** replace the file in `public/uploads/`

## Next step: saving registrations

Registrations are currently **front-end only**. To store them, add a Next.js
API route at `app/api/register/route.js` and POST the form data to it from the
submit handler. That's the natural next task.
