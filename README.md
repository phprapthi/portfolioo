# Prapthi Praveen Hegde — Scroll-Driven Portfolio

Interactive frame-sequence portfolio featuring a cream-to-obsidian scroll transition, driving SUV animation, Rust Orange (`#CC5500`) theme, and responsive canvas + HTML overlays.

## Local Development

```bash
node server.js
# or
npm run dev
```

Open `http://localhost:3000/`.

## Deploying to Vercel

This project is structured as a zero-build static site (`index.html`, `styles.css`, `app.js`, `assets/`, and `frames*` folders) with [vercel.json](vercel.json) and [.vercelignore](.vercelignore) preconfigured:

1. Import this repository in **Vercel** (`Add New Project`).
2. Keep **Framework Preset** as **Other** (no build command or output directory override required).
3. Click **Deploy**. Source `.zip` archives and local `server.js` are automatically excluded via `.vercelignore`, and frame/asset CDN caching is configured in `vercel.json`.
