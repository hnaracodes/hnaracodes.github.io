# Portfolio Website

Single-file personal site. No build step, no dependencies, no framework.

## Run it

Open `index.html` in a browser. That's the whole thing.

## Deploy it

Pick one — all free, all take under five minutes.

**GitHub Pages** (best if you want it at a github.io address, or a custom domain later)
1. Create a repo named `hnaracodes.github.io`
2. Drop `index.html` in the root and push
3. Live at `https://hnaracodes.github.io` within a minute or two

**Netlify / Vercel** (best if you want drag-and-drop)
- Drag this folder onto the deploy area. Done. Add a custom domain from the dashboard.

**Custom domain**
A `.sh` domain would match the `nara.sh` wordmark in the nav, but any domain works — change the
brand text in the nav if you buy something different.

## Edit it

**Add a project** — find the `P` array in the `<script>` block near the bottom. Copy an object,
change the fields:

```js
{n:"Project name", k:"CATEGORY · CATEGORY", i:"XX", c:"var(--cy)", f:["llm","agent"],
 wip:1,                                   // optional — adds an IN PROGRESS badge
 d:"Description. <b>Bold</b> works here.",
 s:["Stack","Items"]}
```

`f` controls which filter chips show it: `neuro`, `llm`, `bio`, `agent`, `app`.
`c` is the icon colour: `var(--cy)` teal, `var(--vi)` violet, `var(--am)` amber, `var(--rs)` red.

**Change colours** — the `:root` block at the top of the `<style>` section. Everything derives
from those variables.

**Add a publication** — copy a `.card.pub` block in the `#research` section. The violet
`.mine` block is where your specific contribution goes; keep that pattern, it's the most
persuasive part of the page.

## Before you share it

- Read CLAUDE.md. The accuracy rules there exist for real reasons.
- Check it on your phone. Most people who open this link will be on one.
- If you buy a domain, update the `og:` meta tags at the top so link previews look right.
