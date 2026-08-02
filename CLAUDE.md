# Portfolio Website

## Folder Purpose

This folder holds the code for Hruday's personal portfolio site — a single self-contained
`index.html` with no build step and no dependencies. It's the link that goes in cold emails to
faculty, in applications, and in a LinkedIn bio.

Tasks that belong here: editing site content, adding projects or publications, changing the
design, deploying, and anything about how the site reads to a specific audience.

## Specific Instructions

**Audience is research-first, builder-second.** The site is shared with CMU faculty as well as
founders and recruiters. Publications lead; projects follow. When adding anything, ask whether it
survives being read by a professor who works in that exact area.

**The accuracy rules from the outreach work apply here too, and they are not negotiable:**

- **Salience uses TRIBE-predicted responses, never "fMRI responses."** Hruday did not collect
  fMRI. Writing "fMRI" on a public page that a neuroscience professor might read is the single
  worst available error.
- **Never write "first author."** He is second of eleven on the IEEE paper and sixth of eleven on
  the Elsevier one. Second author on a paper *titled after your own contribution* is a strong,
  true claim — inflation is not needed and is checkable in one click.
- **The cardiac digital twin is in progress.** It carries an "IN PROGRESS" badge. Never imply a
  result. Its value is that it shows scoping and a named weak link.
- **Lead with mechanisms, not venues.** The site names what he built and what number it produced;
  citations sit underneath as backup. IEEE ICBBT 2025 and *Artificial Intelligence Chemistry*
  (Elsevier) are the real venues — accurate, but not selective CS venues, so they don't lead.

**Keep numbers consistent across documents.** LG Hacks is $20K+ sponsorship and 400+ participants
across two events. CodeCraft is 120+ students and $2,000+ raised. These have drifted between his
older documents; this folder holds the canonical version.

**No phone number on the site.** Public page, deliberate choice — email and profile links only.

## Technical Notes

- **Single file.** All CSS and JS are inline in `index.html`. Do not split into separate files or
  add a framework — the whole point is that it drops onto any host and works.
- Only external request is the Google Fonts stylesheet (Inter + JetBrains Mono). It degrades to
  system fonts cleanly if blocked.
- The hero canvas is a signal-propagation animation — pulses travelling along edges between
  nodes, a nod to the spiking-network work. It respects `prefers-reduced-motion` and pauses when
  scrolled out of view.
- Projects are defined in the `P` array in the script block. Each has a `f` field of filter tags
  (`neuro`, `llm`, `bio`, `agent`, `app`) that drive the filter chips. Add a project by adding an
  object — nothing else needs touching.
- Tested at 1280px and 390px with no horizontal overflow. Check both after any layout change.

## Things to Remember

- Hruday goes by Hruday or Nara. Incoming CMU School of Computer Science, Class of 2030.
- He communicates casually and directly, and wants candid feedback — say when something on the
  site is weak rather than praising it.
- He ships fast and prefers real deployed work over tutorials. If a change can go live today,
  that's better than a plan to do it properly next week.

---

**MEMORY SYSTEM**

This folder contains a file called MEMORY.md. It is your external memory for this workspace — use it to bridge the gap between sessions.

**At the start of every session:** Read MEMORY.md before responding. Use what you find to inform your work — don't announce it, just be informed by it.

**Memory is user-triggered only.** Do not automatically write to MEMORY.md. Only add entries when the user explicitly asks — using phrases like "remember this," "don't forget," "make a note," "log this," "save this," or "create session notes." When triggered, write the information to MEMORY.md immediately and confirm you've done it.

**All memories are persistent.** Entries stay in MEMORY.md until the user explicitly asks to remove or change them. Do not auto-delete or expire entries.

**Flag contradictions.** If the user asks you to remember something that conflicts with an existing memory, don't silently overwrite it. Flag the conflict and ask how to reconcile it.
