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

`npm run check:release` stops a launch without the resume, and lists any media still missing.

## Change things

- Words and links: `src/data/site.ts`
- Art: `scripts/make-art.mjs`, then `npm run art`
- Link preview image: `npm run build`, then `npm run social`

## Check it

- `npm test`: content rules, digging, pendulum physics, hotbar keys
- `npm run test:browser`: the real page in Chrome, on desktop and phone sizes
- `npm run check`: types

## Before you add the GuideGlass photo

Phone photos often store where they were taken. Export a copy without it: in Photos, choose File, then Export, and turn off location information.

## Launch

This folder and `hnaracodes.github.io` don't share any history yet, so a plain push will be refused. Don't force-push, because that erases the old site's history. Instead:

1. Add the files listed above, check that `npm run check:release` passes, then commit them on `build/dig-down`.
2. On GitHub, open the `hnaracodes.github.io` repository and go to Settings, then Pages. Set the source to GitHub Actions. The old site stays up until the first new deploy finishes.
3. Run this here:

   ```
   git switch main
   git merge build/dig-down
   git remote add origin https://github.com/hnaracodes/hnaracodes.github.io.git
   git fetch origin
   git merge origin/main --allow-unrelated-histories -s ours -m "Replace the old site, keep its history"
   git push origin main
   ```

   `-s ours` keeps this site's files exactly as they are and records the old site as history.
4. The push runs `.github/workflows/deploy.yml`, which tests, checks the launch files, builds and publishes. Watch it under the repository's Actions tab.
