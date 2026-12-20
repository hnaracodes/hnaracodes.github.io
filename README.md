# Hruday Nara's portfolio

A portfolio you dig through. Scrolling moves a miner down from shipped projects to research. Inspired by Terraria, with original art.

## See it

```
npm install
npm run dev
```

Then open http://localhost:4321.

## Add your files

Drop these into `public/`. The page picks them up by name, with no code changes. If the dev server is running, restart it.

| File | What it is |
|---|---|
| `resume.pdf` | Resume without a phone number |
| `media/syncode.mp4` (or `.webm`) | SynCode recording, 16:9, ideally 1280x720 and under 10 MB |
| `media/syncode-poster.jpg` | Optional still shown before the recording plays |
| `media/guideglass.jpg` (or `.png`, `.webp`) | GuideGlass photo, 16:9, about 1280x720 and under 300 KB |

`npm run check:release` tells you what's still missing.

## Change things

- Words and links: `src/data/site.ts`
- Art: `scripts/make-art.mjs`, then `npm run art`
- Link preview image: `npm run build`, then `npm run social`

## Check it

- `npm test`: content rules, digging, pendulum physics, hotbar keys
- `npm run test:browser`: the real page in Chrome, on desktop and phone sizes
- `npm run check`: types

## Launch

`.github/workflows/deploy.yml` publishes to GitHub Pages on every push to `main`, and stops if a launch file is missing. `hnaracodes.github.io` currently serves the old site straight from its `main` branch, so before the first push, go to the repository's Settings, then Pages, and set the source to GitHub Actions.
