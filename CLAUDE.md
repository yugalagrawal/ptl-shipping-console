# PTL Console (FLOW) — project guide

Product-manager-built, high-fidelity **prototype** of LetsTransport's PTL (Part Truck Load) platform. Mock data only. A separate dev team builds the real backend, so this repo is the design/behaviour reference.

## Stack and commands
React 19 · Vite · Tailwind 3 · React Router 7 · oxlint
- `npm run dev` (port 5173), `npm run lint`, `npm run build`
- Sub-apps: `PTL APP/` (mobile, port 5183), `StageAPP-prototype/` (own git repo/submodule, port 5184), `design-docs/` (static HTML, port 4599)
- Preview servers are defined in `.claude/launch.json`; start them with preview_start, never raw Bash.
- Tailwind misses classes after bulk file copies: restart the dev server.

## Layout
`src/pages/<module>/` (client, order, partner, admin, ...), `src/components/` (shared UI), `src/data/`, `src/context/`, `src/utils/`.
Root-level `*.html` files are old standalone snapshots. **Do not read or grep them**; they are 1-2 MB each. Use `src/` and `design-docs/`.

## Working rules (stable; details in memory)
- **Source of truth:** files Yugal supplies (Excel grids, region/hub data) beat existing code and production screenshots. Never invent rates or region membership; label placeholders "Demo values".
- **Frozen UI:** approved screens stay as-is (for example the Region Mapping editor) until he asks. Add only what he asks for: no extra badges, flags or copy. Use his wording literally.
- **Suggest before build** when he asks for critique or ideas. Build only on "go".
- **Forms:** dense multi-column grids, fewest fields (derive instead of ask), simplest widget, never negative numbers (clamp on entry), no preloaded default records.
- **Names:** people = First + Last (shared `PersonNameFields`); entities = one name field.
- **Transport modes:** only Air / Surface / Rail / Water-Other (one mode). Never Sea/Ocean.
- **No sticky/floating bottom bars** on forms or wizards. Inline buttons only.
- **Page headers:** Back + 26px title + xs description, consistent app-wide.
- **Design iterations** go in ONE playground file (`design-docs/docket-design.html`), edited in place. Touch the real console only when he says final.
- Mobile app (PTL APP / StageAPP): navy/orange, no emoji, one orange CTA per screen.
- Flag data-model problems proactively, then follow his decision.

## Verify before saying done
Check every UI change live in the preview (read_page or DOM events beat coordinate clicks). Hard-reload before trusting data-flow results. Run `npm run lint`.

## Git
- `main` is the source of truth for new sessions. Fast-forward only, no merge commits.
- Before building a "new" module, search all branches and worktrees: `git worktree list`, `git log --all --grep=<topic>`.
- Never merge half-finished work unasked. Cherry-pick finished commits.
- After finishing: commit, ff main, then `git merge --ff-only main` in clean sibling worktrees.

## Sharing
Share prototypes as standalone HTML via SendUserFile (never as an Artifact), and only when asked. Rebuild first (`npm run build:prototype`). Copy `index.standalone.html` into fresh worktrees first.

## Where state lives
Project status and decisions are in Claude memory (`MEMORY.md` index). Read the one entry relevant to the task, not all of them.
