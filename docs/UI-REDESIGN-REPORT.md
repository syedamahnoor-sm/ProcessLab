# UI/UX redesign report

This report covers the frontend redesign on branch `feat/ui-redesign`. The redesign changes how ProcessLab looks and feels. It does not change what the simulators compute, how answers are scored or how data is stored. See the [handoff notes](UI-REDESIGN-HANDOFF.md) for the constraints that guided the work.

## Design direction: "instrument panel"

ProcessLab is a lab, so the interface borrows from lab instruments and oscilloscope consoles rather than from a generic dashboard template.

- **Paper workspace, ink console.** Pages sit on warm paper (`#f4f2ed`) with white panels. The sidebar is a dark console (`#121419`) that frames the workspace.
- **One signal color.** A single orange (`#e2541b`, text and buttons use the darker `#b93e0c`) marks the current step, the primary action and active navigation. Everything else is neutral, so the signal color always means "look here".
- **Graph-paper stages.** Visualizations (Gantt chart, memory map, page frames, disk track) sit on a faint grid "stage" so they read as instruments, not decorations.
- **Two typefaces.** IBM Plex Sans for reading and IBM Plex Mono for numbers, identifiers, axes and labels. Mono numbers use tabular figures so columns line up during playback.
- **Module colors.** Each simulator has one identity color used only for its icon tile, diagram and small accents: CPU `#c2410c`, memory `#0f766e`, page `#1d4ed8`, deadlock `#be123c`, disk `#4d7c0f`.
- **Process palette.** Processes and requests keep one color across inputs, charts, queues and tables (`components/simulation/colors.js`). Text is never placed directly on a palette color; charts use tinted fills with ink text and the solid color as a border or swatch.

## Design system

| Layer | File | Contents |
| --- | --- | --- |
| Tokens and base | `styles/base.css` | Color, type, spacing, radius, shadow and motion tokens; body and heading styles; focus ring; form controls; buttons; tables; reduced-motion rule |
| Shell | `styles/shell.css` | Logo, sidebar, mobile drawer, header, API status chip, account links, page header and breadcrumbs |
| Components | `styles/components.css` | Cards, segmented controls, check chips, metric cards and strips, notices, loading spinner, skeletons, badges, difficulty bars, meters, toolbar, pagination, dialogs, empty states |
| Simulators | `styles/simulation.css` | Workspace layout, stage panel, run bar, transport controls, step explanation, Gantt chart, ready queue, comparison bars, and sections for each simulator |
| Public pages | `styles/public.css` | Landing page, live preview, not-found page |
| Features | `auth/auth.css`, `dashboard/dashboard.css`, `challenges/challenges.css`, `saved/saved.css` | Page-specific layouts |

Older token names (`--forest`, `--sage`, `--cream` and others) remain as aliases in `base.css` so any missed reference still renders in the new palette.

New shared components:

- `Logo.jsx`: the mark is a tiny Gantt chart with a dashed time cursor. It matches `public/processlab.svg`, which is the favicon.
- `Icon.jsx`: one 20 × 20 stroke icon set, so icons share weight and size.
- `ModuleIcon.jsx`: a module glyph tile and `ModuleDiagram`, a small decorative diagram of each concept. The diagrams are illustrations, not computed results.
- `simulation/Workspace.jsx`: `Workspace` (configuration column plus results) and `SimulatorHeader` (breadcrumbs, algorithms, jump to comparison, save tools).
- `simulation/ComparisonBars.jsx`: horizontal comparison bars with "Lowest", "Highest" or "Fewest" leader badges, and a `Leaders` list.
- `LandingPreview.jsx`: the landing page preview (see below).

## Pages

**Application shell.** The sidebar groups Dashboard, the five simulators (with algorithm counts) and practice pages. Sign-in-only pages show a lock icon and hidden "(sign-in required)" text for guests. Below 56rem the sidebar becomes a slide-in drawer with a backdrop; Escape and the backdrop close it.

**Simulators.** All five share one layout. At wide container widths the configuration sits in a sticky column on the left; results fill the right. The stage panel holds the visualization, a single Play/Pause/Replay transport with step buttons, a progress bar and speed control, and the step explanation. Specific additions:

- CPU Scheduling: Gantt chart with decimated axis ticks and a time cursor; CPU core, completed and waiting queue chips; remaining-time meters; comparison chart with a metric selector.
- Memory Allocation: block map that marks examined and selected blocks, an outcome line such as "✓ P2 → B5", and a capacity bar.
- Page Replacement: current request card (hit, fault or replacement), frame cards, a reference timeline and a frame-history matrix with hit/fault markers and evicted pages. Empty frames are drawn dashed and labeled "Empty", so they never look like page 0.
- Deadlock Avoidance: process cards (Completed, Deferred, Pending, Unfinished), a completion sequence, Work bars and a final safe/unsafe banner. The unsafe banner says completion cannot be guaranteed and that this is not an existing deadlock.
- Disk Scheduling: recolored track and head path, serviced-request states and the final servicing order as a sequence.

**Landing page.** The hero contains a live preview. It runs the real `cpuSchedulers` and `calculateCpuMetrics` on the CPU simulator's "Load example" workload, so every number shown is computed. The page also has numbered module rows, a how-it-works section and a practice section. Module and algorithm counts come from `modules.js`; there are no invented statistics.

**Sign-in and registration.** Split layout: a dark brand panel with benefits, and the form card. The form fields, validation messages and redirect behavior are unchanged.

**Dashboard.** Guests see a "Make this workspace yours" callout, simulator cards and practice cards. Signed-in students also see a next-up recommendation, a completion overview, per-simulator progress rows, difficulty and accuracy bars, further recommendations and recent activity. Empty denominators still read "Unavailable".

**Challenges.** The library has a search and filter toolbar and a dense list with difficulty bars, answer type, points and personal state. The challenge workspace has two columns: problem and given data on the left, and a sticky answer panel with progress and recent attempts on the right. Feedback shows the solution as numbered steps. Attempt history uses result badges.

**Saved simulations.** Cards with an Open button and icon buttons for Rename and Delete (same accessible names as before). Dialogs have a header icon; Delete uses a red confirm button.

**States.** Loading uses a spinner line plus skeletons. Errors use notices with a retry button. Empty results use an empty-state panel. The not-found page is styled as a "page fault".

## Motion

Short fades and rises on page entry, growing bars in charts, a frame-load effect on page faults and a flash on the step explanation. A global `prefers-reduced-motion: reduce` rule removes animations and transitions.

## Accessibility

- Contrast was computed for every text token pair. All pass 4.5:1 (lowest: signal text on its tint, 4.82:1). The focus ring (`#2364d2`, 3px) is 4.91:1 on paper.
- An automated DOM audit on all 14 routes (signed in and as a guest) found no unnamed buttons or links, no unlabeled form controls, no duplicate IDs, no images without alt text, no skipped heading levels and exactly one `h1` per page.
- Playback status, validation messages and feedback keep their `role="status"` or `role="alert"`. Focus still moves to the main content on navigation and to feedback after a challenge submission.
- Icon-only buttons carry `aria-label`s such as "Remove P1", "Previous step" and "Delete CPU Round Robin practice".
- Charts that are images have text alternatives, and tables remain the complete source of each result.
- Coarse pointers get 44px controls.

## Responsive behavior

Every route was captured at 1920, 1440, 1024, 768, 390 and 320 pixels wide. Wide tables scroll inside their own region. **Correction (Phase 28C):** this report originally said no page scrolled horizontally. That check compared against a viewport that mobile emulation widens, and it missed overflow at 320 and 390 px on the simulators and filter toolbars. Phase 28C fixed it and measured no page-level overflow at every width; see [post-redesign QA](POST-REDESIGN-QA.md). Fixes made during review: the 320px public header hides the wordmark to fit sign-in links, and resource-matrix labels align with their inputs.

## Functional changes

The redesign avoided functional changes. These small ones were made and are listed for review:

1. **Route code splitting** (`App.jsx`, `AppLayout.jsx`). Simulator, challenge and saved-library pages now load on demand behind one `Suspense` boundary. The redesign had pushed the entry chunk to 529 kB and triggered Vite's chunk-size warning. It is now 375 kB, smaller than the 493 kB before the redesign. Routes and paths are unchanged. `ChallengeWorkspace.jsx` and `AttemptHistory.jsx` now import `challenges.css` themselves, so a direct link styles correctly.
2. **Feedback position on attempt history.** Opened feedback now appears above the list instead of after it. It still receives focus.
3. **Markup moves.** Some links became buttons in page headers (for example "Browse challenges" on the dashboard). Saved-simulation Rename and Delete became icon buttons. Visible or accessible names stayed the same.

No files changed in `backend/`, `frontend/src/algorithms/`, the API clients (`auth/api.js`, `challenges/api.js`, `saved/api.js`, `dashboard/api.js`), input validation modules, `saved/configuration.js`, `AuthProvider.jsx` or `vite.config.js`.

**Dependencies added:** `@fontsource/ibm-plex-sans` and `@fontsource/ibm-plex-mono` (SIL Open Font License). They self-host the fonts, so there is no font CDN request and the app works offline. Only the Latin subsets and the weights in use are imported.

## Verification

Run on the final branch:

| Check | Result |
| --- | --- |
| Frontend tests (`node --test` over algorithms, auth, saved, challenges, dashboard) | 218 / 218 pass |
| Saved configuration round trips (part of the frontend tests) | 17 / 17 pass |
| Backend tests (`npm test`, no database) | 50 / 50 pass |
| Challenge evaluator tests (`challengeEvaluation.test.js`, part of backend tests) | 5 / 5 pass, including all 51 curated answers |
| Challenge bank validation (`npm run validate:challenges`) | 51 records valid, no database access |
| Lint (`npm run lint`) | Clean |
| Production build | Succeeds, no chunk-size warning |
| Bundle scan | No connection strings, JWT secrets, password hashes or `backend/.env` values |

The bundle scan also matched `correctAnswer` and `expectedAnswer`. These are field names only: a client guard that rejects challenge payloads containing an answer, and the key of feedback returned after grading. It also matched three generic Banker's sentences that the challenge bank shares with the simulator's own output. All three were present before the redesign, and none reveals which answer is correct.

Browser checks ran against an isolated stack: a second Vite server and the test-only in-memory API from the phase 26 integration work. No live database was written. They covered:

- Every route at six widths.
- Opening, saving, renaming and cancelling the deletion of saved simulations.
- All four challenge answer types with feedback and focus.
- Guest redirect and return after sign-in, and session restore on reload.
- Back and forward navigation, and an invalid saved-simulation deep link.
- Account switching with data isolation, sign-out, and "Unavailable" empty denominators.

Screenshots and test scripts stay in the ignored `tmp/` folder and are not committed. Phase 28C repeated and extended these checks, raised the frontend total to 221 tests and fixed three defects; see [post-redesign QA](POST-REDESIGN-QA.md).

## Known limitations

- The configuration column scrolls inside itself when a configuration is taller than the screen, so the results stay visible beside it.
- Wide comparison and decision tables scroll sideways on small screens rather than reflowing.
- The module diagrams are decorative. Only the landing preview and the simulators themselves show computed results.
- Contrast was measured on design tokens and checked visually; a screen-reader pass with NVDA or VoiceOver was not performed.
