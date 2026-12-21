# Dig-down portfolio: design

Status: approved by Hruday on 2026-12-20. Must be live by 2026-12-22. Items marked **(call)** were chosen by Claude, not Hruday.

## Intent

A personal site for Hruday Nara (CMU SCS undergrad) that helps land engineering roles, still stands out to research groups, and carries a real non-work interest: Terraria.

The page is one tall cross-section of a world. Scrolling digs down. Engineering is on the surface; research is in the caverns.

## Goals

- Within about 30 seconds a recruiter knows who Hruday is, has seen the best two projects, and can open the resume.
- A researcher can reach the papers and Hruday's specific contribution in one click.
- People remember it and want to show it to someone.

## Non-goals

- A playable character, inventory system, combat or saved progress.
- A blog, CMS, backend, accounts, contact form or analytics.
- Listing every repository.
- Improving Salience. That is a separate project, after this one.

## Anti-goals

- Content that is locked behind a game, an animation or a loading screen.
- Pixel fonts for body text.
- Terraria's own sprites, logo, music or fonts. All art is original.
- Claims that fall apart when someone checks them.

## Approaches considered

1. **Scroll to dig (picked by Hruday).** Nothing to learn, works on phones. Depends on good art.
2. **Playable world.** Most memorable, most work, weak on phones, needs a separate plain version.
3. **Clean portfolio with Terraria touches.** Quickest, easiest to forget.

The build borrows the hotbar and item tooltips from option 3.

## How digging works **(call)**

A small original miner character digs a shaft down the page as the visitor scrolls. Blocks crack and break just ahead of the miner, and the shaft stays open behind. Content panels sit beside the shaft, or over a narrow shaft on phones, and are always readable without waiting for the digging. Scrolling is never hijacked or slowed. With reduced motion on or JavaScript off, the shaft is already dug and the miner stands still. This is part of the look Hruday judges in step 1.

## Layout

A hotbar stays visible and jumps to: 1 Projects, 2 Experience, 3 Research, 4 Contact, 5 Resume. Number keys 1 to 5 do the same, except while a form control has focus or a modifier key is held **(call)**. On phones it sits at the bottom of the screen.

### Sky (first screen)

- Name: Hruday Nara. Line: "CS at Carnegie Mellon. I build AI systems people can actually use." **(call, draft copy)**
- Buttons: Resume, GitHub, LinkedIn, Email.
- The top of the surface is visible below, so the page invites scrolling.

### Surface: projects

| Project | Copy basis | Links |
|---|---|---|
| Llama-Emotion (first, at Hruday's request on 2026-12-20) | Spiking amygdala steers a frozen Llama 3.2 1B through hidden states; beat equal-strength activation steering 5 of 6 with no losses; runs on one consumer GPU at 4 bits. | Code: https://github.com/hnaracodes/Llama-Emotion |
| SynCode | Desktop and web app where several people share one live AI coding session and approve or deny risky tool calls together. Used by 20+ people, including CMU teams. Role: creator (the commit history shows only Hruday's accounts). TypeScript, Electron, WebSockets, Claude Agent SDK. | Watch: short recording · Live app: https://dltozz9cdhnjh.cloudfront.net/ · Code: https://github.com/hnaracodes/Nexus |
| GuideGlass | Camera-only navigation glasses for visually impaired people. Led AI development and a 6-person engineering team. Kept a sub-100 ms on-device hazard path separate from slower cloud reasoning, so alerts never queue. Tested with 6 users. Kotlin, ML Kit, MiDaS V2, Gemini Live. | Code: https://github.com/hnaracodes/GuideGlass |

The repository is named Nexus but the product name is SynCode; the site says SynCode. Salience is not shown at launch. The layout must accept a third project without redesign.

**Project media.** Starting a SynCode room needs an Anthropic Console API key, so a recruiter cannot simply try it. A muted 20 to 30 second recording is the main way to see it, and the live app link carries a "needs an API key" note. GuideGlass has no demo, so it needs a short clip or photo too. Neither repository contains usable media; Hruday is supplying an edited SynCode recording and a GuideGlass photo. Cards reserve a media slot and fall back to a pixel-art illustration, clearly not a screenshot, if none arrives. Media loads only when needed and does not count toward the first-load budget.

### Underground: experience

- Carnegie Mellon Racing, Driverless Team, Fall 2026 to present: offline SLAM improvements and cone color correction in path planning.
- ScottyLabs, Labrador Committee, Fall 2026 to present: co-building BusyTartan, a campus crowdedness tracker with on-device YOLO on a Raspberry Pi, plus Flutter and web apps.
- LG Hacks, founder and lead organizer, March 2024 to October 2025: 400+ participants across 2 events, $10K+ raised per event, 8-person organizing team.
- Skills, as a compact grouped list with no proficiency bars (from the Nov 2 resume):
  - Languages: Python, Java, C, Kotlin, TypeScript/JavaScript, SQL
  - AI/ML: PyTorch, TensorFlow, scikit-learn, YOLO, RAG, LoRA, quantization, LangGraph, MCP
  - Apps and infrastructure: Electron, Flutter, Android, Next.js, FastAPI, WebSockets, Redis, PostgreSQL, Docker, Modal, Linux, Git

### Caverns: research

- **Chaotic dynamics, ICBBT 2025 (IEEE Xplore).** Second author. Designed the time-step framework for predicting chaotic systems from initial conditions; RMSE below 0.05 over 52 steps on multi-pendulum systems and 65 steps on Mackey-Glass blood cell production dynamics. Led a 10-person team. Best Oral Presentation Award, top 8 of 200+. Links: https://ieeexplore.ieee.org/document/11276693 and https://arxiv.org/abs/2504.13453
- **TPU kernels, ongoing.** Team of 3 fine-tuning a small Gemma model to write Pallas TPU kernels, tested on JAXBench; Hruday built the grading oracle. Link: https://github.com/Art4v/gemma-hackathon-research
- **Cardiac digital twin, ongoing.** Patient-calibrated heart model for drug-induced QT change. No results yet; private repo, no link.
- **SPUD Lab, CMU**, Sept 2026 to present: where computer-use agents cross users' privacy boundaries, and a sandboxed harness where users approve actions first.
- **Xu Lab, CMU**, Oct 2026 to present: unpaired diffusion model that generates MRI scans from segmentation maps.
- **19F chemical shifts, Artificial Intelligence Chemistry (Elsevier), 2024.** Training, feature engineering and tuning for 13 models on 501 compounds; 3.31 ppm MAE. Link: https://www.sciencedirect.com/science/article/pii/S2949747724000368

### Bottom: contact

- Email: hrudayiitb@gmail.com (on the resume and current site)
- GitHub: https://github.com/hnaracodes
- LinkedIn: https://www.linkedin.com/in/sai-hruday-nara (confirmed by Hruday)
- Resume, and one line saying what Hruday is looking for **(copy to be confirmed at content review)**.

## Interactive pieces

**Double pendulum (centerpiece).** Hangs in the caverns beside the chaos paper. Visitors drag and release it. Two pendulums start a tiny angle apart, trace different colored paths and drift apart. One caption ties it to the paper. It is a real RK4 simulation of the physics, and must not be described as the paper's neural network. It starts with a button for keyboard users.

**Digging and building.** Scrolling down, the miner breaks blocks with a pickaxe. Scrolling back up, he puts the pickaxe away and builds the shaft back, hopping up as each block pops in under him. Which blocks exist depends only on scroll position.

**Caves.** Each layer has its own open pockets where the cards leave ground showing: roots in the dirt, stalactites and webs in the stone, mushrooms, crystals and a pool in the cavern, lava under the campfire.

The breakable secret blocks were removed on 2026-12-20 at Hruday's request.

**Item tooltips.** Project cards show a Terraria-inspired item panel with stack and role. The same information is visible without hovering.

## Look

- Original pixel-art world: daylight sky and grass, dirt, stone, then dark caverns lit by torches and glowing crystals.
- Text sits on solid, high-contrast panels in a clean sans-serif. A pixel display font is used only for headings and the hotbar.
- Scenery has light parallax and never moves the text.
- With reduced motion on, parallax, particles and automatic motion are off.

## Accuracy rules

- Say "second author" with no author total. IEEE lists 11 names and arXiv lists 10.
- Do not imply Hruday led the 7-person chemistry team.
- Mackey-Glass is "blood cell production dynamics", never "blood flow".
- Racing work is offline SLAM, not online.
- The CMU Datathon care finder does not appear.
- No phone number on the site or in the linked resume PDF.
- If Salience is added later, say "model-predicted responses", never "fMRI responses".

## Constraints and technical calls

- Astro and TypeScript, built to static files **(call)**: almost all of the page is text, so it stays real HTML, with scripts only for the interactive pieces.
- Project, experience and research content lives in typed data files, separate from layout **(call)**.
- Claude draws the art in code as original tiles and sprites, with nearest-neighbor scaling **(call)**. No AI image generator and no third-party asset packs. If the step 1 look is not good enough, the fallback is an artist or a licensed pack, decided by Hruday.
- All content and links work with JavaScript disabled.
- Works from 360 px wide up, in current Chrome, Safari and Firefox.
- Meets WCAG 2.2 AA for contrast, focus and keyboard use.
- Targets: Lighthouse mobile performance 90+, and under 1 MB transferred on first load **(call)**.
- The canvas pauses when off screen.
- Includes page title, description and a social preview image.

## Build order

1. Sky and surface with real content, on desktop and phone. Hruday asked for everything to be built in one go, so the look is judged on the finished local site instead of at this step.
2. Underground, caverns and bottom, with all content.
3. Accessibility, performance and link checks; Hruday reviews the copy. **The site can launch here (call).**
4. Pendulum, added before launch if there is no deadline.

## Launch

Hosting is GitHub Pages at https://hnaracodes.github.io **(call)**, because that address is already in circulation. The current site stays live until Hruday explicitly approves replacing it, and its repository history is kept. It is a single page with no custom domain or other shared files, so no redirects are needed.

Hruday supplies a resume PDF without a phone number and with "blood-flow", "online SLAM" and "activtaions" corrected. Until then, the Resume button uses a clearly marked placeholder in local builds, and the site does not launch.

## Done when

- The goals hold in a quick test with someone who has not seen the site.
- Every fact matches this document and every link resolves.
- The site works by keyboard, with reduced motion, with JavaScript off, and on a real phone.

## Left to the builder

Exact palette, fonts, tile size, sprite details, hidden block contents, animation timing and component structure.

## Day, night and a living sky (added 2026-12-20)

**Why.** The hero was a still picture, and the site needed a dark theme. In this world the dark theme is night.

**Decided by Hruday.** The sky follows the visitor's local time, and there is a manual switch.

**Calls made while building (correct any of these):**
- Night runs from 7pm to 6am local time. The page rechecks every minute.
- The switch is a sun/moon slot at the end of the hotbar on desktop, and a button in the corner of the sky on phones, where the hotbar has no room. A manual choice lasts until the tab is closed; the next visit follows the clock again.
- Night is mostly the sky, because the underground is already dark: moon, twinkling stars, fireflies, darker hills and trees, a glowing cabin window, a bat instead of the bird.
- Light animations, at all times of day: clouds drift, smoke rises from the chimney, trees sway, a bird or bat crosses now and then, and the miner taps his pickaxe while waiting at the surface. With reduced motion, everything holds still.
- Without JavaScript, the sky stays as day.
