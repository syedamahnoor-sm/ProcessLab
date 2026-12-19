# Post-redesign QA (Phase 28C)

Phase 28C reviewed the UI redesign on `feat/ui-redesign` against the engineering baseline. It fixed the defects it found and checked deployment readiness. Nothing was deployed or merged.

## Baseline, branch and reviewer

- Engineering baseline: `9ee6abd62c1261d6e152673d7cc0243f39ad7546` (`main`, Phase 28A).
- Redesign commits reviewed: `3bd97d6` design system and shell, `3e737b7` simulators, `5cf2a5e` public and auth pages, `24c22d5` dashboards, challenges and saved simulations, `defdc73` route code splitting, `b4afb7d` redesign report.
- Git author: Syeda Mahnoor `<syedamahnoor9e@gmail.com>`. GitHub account: `syedamahnoor-sm`. Remote: `syedamahnoor-sm/ProcessLab`.
- Reviewer: Claude Code, the same AI agent that produced the redesign. The review did not rely on the redesign report: it re-ran every check, inspected the full baseline diff and added new browser checks. It is still not a review by a different person. Student review of the deployed site remains the final acceptance step.

## Source review

The full diff covers 76 files: about 4,265 lines added and 1,803 removed. These areas have **no diff** against the baseline:
- `backend/` and `shared/`.
- `frontend/src/algorithms/`.
- The API clients: `auth/api.js`, `saved/api.js`, `challenges/api.js` and `dashboard/api.js`.
- `AuthProvider.jsx`, `useAuth.js` and `saved/configuration.js`.
- `vite.config.js`, `index.html`, `scripts/prepare-vercel.mjs` and `.gitignore`.

Every removed line containing logic was matched to an equivalent line in the new code: handlers, effects, retries, aborts, focus moves, pagination, return destinations, submission resets, dialog field limits and expired-session notices. The remaining changes are presentation:

- The algorithm picker changed from a `<select>` to a radio group with the same `onChange` handler.
- Play and Pause became one toggle. Previous, Next, Reset and speed keep their accessible names, and the timer logic stays in each playback component.
- Icon-only buttons keep the names they had before, for example "Remove P1" and "Rename …".
- Comparison bars use the unchanged `bestAlgorithms`, `memoryLeaders`, `pageLeaders` and `lowestMovement` helpers. A leader badge is hidden when every selected algorithm ties, and the objective list then says "All selected algorithms tie".
- The landing preview keeps its own constant workload and local state and calls only the pure scheduler and metric functions. It shares no state with the CPU simulator.

The changes the redesign report already lists were confirmed: route code splitting, attempt-history feedback above the list, and some links becoming buttons with the same names.

## Defects found and fixed

| # | Defect | Cause | Fix |
| --- | --- | --- | --- |
| 1 | A page file that fails to download crashed the whole app to React Router's default "Unexpected Application Error!" screen, which shows the raw module URL and offers no way to recover. After a redeploy, an open tab requests chunk names that now return 404, so this is a realistic case. Code splitting raised the number of affected routes from 1 to 10. | The router had no `errorElement`. | `pages/RouteError.jsx` is registered as the router's `errorElement`. It says the page could not load and offers "Reload page" and "Return to workspace". `pages/routeError.js` recognizes download failures in Chromium, Safari and Firefox wording. |
| 2 | Horizontal page overflow at 320 px on all five simulators (to 337 px, Deadlock 369 px), and at 320 and 390 px on the challenge library and saved library (443 px). The redesign report said no page overflowed. Its check compared `scrollWidth` with `innerWidth`, which mobile emulation widens to fit the overflow, so the comparison always matched. | `.simulation-stack` used an implicit `auto` grid column. `.run-bar` used `auto 1fr`. The `.toolbar` and `.saved-filters` grids kept fixed 15rem and 10rem tracks because `auto-fit` always keeps one repetition. | `.simulation-stack` uses `minmax(0, 1fr)`. `.run-bar` uses `auto minmax(0, 1fr)` and stacks below 24rem. Toolbars become one column below 36rem. The Deadlock two-column layout at wide widths is unchanged. |
| 3 | On a short wide screen (1440×700) a tall configuration could not reach "Run simulation" with the mouse wheel. The sticky column scrolled to its end, but `overscroll-behavior: contain` stopped the page from scrolling, and the column had not yet stuck to the top. | `overscroll-behavior: contain` on the sticky configuration column. | Removed it. At the column's end the wheel now scrolls the page, the column sticks, and Run comes into view. Keyboard Tab already worked. |

Regression tests in `frontend/src/pages/routeError.test.js` cover how download errors are classified, the router's `errorElement` registration, and the shrinkable-column CSS rules (a static guard). The browser overflow scan is the real check for layout.

No other functional defects were found. The layout and styling of the redesign were not changed beyond these fixes.

## Automated results (final code)

| Check | Result |
| --- | --- |
| Frontend tests | **221 / 221** (218 baseline + 3 new) |
| Saved configuration round trips | 17 / 17 |
| Backend database-independent tests | **50 / 50** |
| Total | **271 / 271** |
| Evaluator regression (`challengeEvaluation.test.js`) | 5 / 5, including all 51 curated answers at full points |
| Challenge bank validation | 51 records valid, no database access |
| Lint (`oxlint`) | Exit 0, no findings |
| Backend syntax (`node --check`, non-test JS) | 35 files, no errors |
| Production build | Succeeds, no chunk-size warning |
| `npm audit` frontend / backend | 0 vulnerabilities / 0 vulnerabilities |

## Build sizes (production, gzip in brackets)

Entry JavaScript is 376.60 kB (119.07 kB), down from 493.11 kB (148.49 kB) at the baseline. Entry CSS is 87.17 kB (17.61 kB). Route chunks:

| Chunk | Size (gzip) |
| --- | --- |
| DiskScheduling | 22.80 kB (7.70 kB) |
| MemoryAllocation | 19.93 kB (6.35 kB) |
| DeadlockAvoidance | 19.55 kB (6.50 kB) |
| PageReplacement | 19.32 kB (6.52 kB) |
| Dashboard | 17.84 kB (4.72 kB) |
| CpuScheduling | 17.21 kB (5.88 kB) |
| ChallengeWorkspace | 17.10 kB (5.23 kB) |
| ChallengeLibrary, Library, AttemptHistory | 7.34 / 6.42 / 6.01 kB |

Fonts are 14 Latin-only IBM Plex files of 13 to 24 kB each, in both woff2 and woff. Browsers download only the woff2 files for the weights in use.

## Browser verification

These checks ran in headless Edge against a production build served by `vite preview`. The backend was a test-only fixture (`tmp/phase-28c/test-server.mjs`) that runs the real Express app, routes, validation, JWT sessions, trusted-Origin checks and challenge evaluator, with in-memory storage. It never connects to MongoDB. **These checks are fixture-based and do not prove live database persistence.**

| Suite | Result |
| --- | --- |
| Registration through the real form, including empty-field errors | 3 / 3 |
| Redesign workflows: open saved, save via dialog, rename, delete-cancel, challenge feedback and focus, sign out | 6 / 6 |
| Redesign workflows: guest redirect and return, session restore, Back/Forward, invalid saved link, option, sequence and safety answers, account switching, "Unavailable" empty denominators | 9 / 9 |
| All 17 algorithms through the UI with their examples, compared with values from the algorithm modules; Play, Pause, 2× speed, Previous, Next to end, Replay label, Reset; page 0 versus empty frame; unsafe Banker wording; all-tie comparison; leader badges | 21 / 21 |
| Wrong-password login, incorrect numeric feedback, double submit recording one attempt, historical feedback above list with focus, dashboard `?attempt=` link plus refresh, dialog focus and Escape return, expired session when saving, private data gone after logout and Back, unavailable-service retry states, direct load and refresh of all 14 routes, skip link, mobile menu, reduced motion, landing preview isolation, page-download recovery | 15 / 15 |
| Keyboard only: algorithm arrows, Enter to run, Enter Play/Pause keeping focus, Space on Next, speed arrows, visible focus ring | 6 / 6 |
| Sticky configuration column at 1440×700: internal scroll, wheel reaches Run, Tab reaches Run, page scroll over results | 4 / 4 |

The simulator results matched the algorithm modules and known textbook values for the examples: FIFO, LRU and Optimal at 10, 9 and 7 faults, disk totals of 640, 236, 331, 382 and 299 cylinders, and the Banker's safe sequence P1, P3, P4, P0, P2. Production routing was also checked by applying the generated Vercel route manifest (synthetic Render origin) to sample requests:
- `/api/*` for every method is rewritten to Render.
- Deep links fall back to `index.html`.
- Current chunks are served.
- Stale chunk names under `/assets` return 404, which the new recovery screen handles.
- POST to a page route returns 404.

## Responsive and accessibility verification

- **Overflow.** All 17 routes, simulators with results and comparisons, at 1920, 1440, 1024, 768, 390 and 320 px: no page-level horizontal overflow. This was measured against `clientWidth`. Dense tables, the page-reference timeline and the process-input table scroll inside labelled, focusable regions by design. 114 screenshots are kept in `tmp/phase-28c/shots/`.
- **DOM audit.** All 14 routes as a guest and signed in: no unnamed controls, unlabelled fields, duplicate IDs, missing alt text or skipped heading levels, and exactly one `h1` per page.
- **Rendered contrast.** All text on 13 routes measured against its effective background: no text below 4.5:1, or 3:1 for large text. Disabled controls, decorative and hidden text, and text on images or gradients were excluded.
- **Reduced motion.** With `prefers-reduced-motion: reduce`, no element on the simulator page animates or transitions for longer than 10 ms.

These checks support WCAG 2.2 AA for the tested pages but do not prove full conformance. No screen reader (NVDA, JAWS, VoiceOver, TalkBack) and no physical phone or tablet was used. Testing used emulated viewports in one Chromium-based browser.

## Security and dependency review

- **Bundle scan.** Against `backend/.env`, by key name only: no MongoDB URIs, `JWT_SECRET`, `MONGODB_URI`, bcrypt hashes, private keys or environment values. No fixture data either: no test accounts, `__scenario`, port 3001, `localhost:3000` or `passwordHash`.
- **`correctAnswer` and `expectedAnswer`.** These matches are field names, not data. One renders feedback returned by the server after grading, one validates that response's shape, and one is a guard that rejects public challenge payloads containing answers.
- **Three explanation matches.** They are generic Banker's sentences from `frontend/src/algorithms/bankersAlgorithm.js`, present at the baseline, and do not identify which challenge is safe. None of these is a leak.
- **Fonts.** `@fontsource/ibm-plex-sans` 5.3.1 and `@fontsource/ibm-plex-mono` 5.3.2 are SIL OFL 1.1. They are imported as Latin-only CSS from `styles/index.css` and served from the app's own origin. No third-party font requests are made and no fonts are loaded at runtime. Their use is appropriate.

## Production configuration

The Phase 28A configuration is unchanged:
- **API base.** In production `VITE_API_URL` is unset and the API base is `window.location.origin`, so requests use same-origin `/api`.
- **Vercel manifest.** The API rule comes before the filesystem, with SPA fallback for GET and HEAD, and `/assets` misses return 404.
- **Backend.** The cookie (Secure, HttpOnly, SameSite=Lax, host-only), trusted-Origin and CORS code has no diff.
- **Lazy loading.** Route chunks load from `/assets` as static files; direct loads and refreshes were verified on a production build.

Hosted proxy behavior, cookies through the Vercel rewrite, and Render cold starts remain for Phase 28D.

## Database verification scope

Phase 28C wrote nothing to any MongoDB database and did not change `backend/.env`, Atlas users, permissions or network access. Live persistence evidence remains the Phase 27 disposable-database run (`3369bcf`, see [integration report](INTEGRATION-REPORT.md)). Phase 28C changed no backend, model, API or persistence code, so new live write verification was not needed.

## Known limitations

- No screen-reader or physical-device testing. Only one browser engine was tested.
- Wide comparison and decision tables scroll sideways on phones rather than reflowing.
- A tall configuration scrolls inside the sticky column on wide screens.
- Pausing before the first step advance shows "Ready" rather than "Paused". This is intended: no step has played yet.
- Fixture-based browser checks do not cover Atlas latency, indexes or real hosting proxies.

## Deployment readiness

All essential checks pass, the three defects are fixed with regression coverage, and no critical defects remain open. The branch is ready for a pull request and student review. Deployment remains Phase 28D. Evidence (scripts, logs, screenshots) is in the ignored `tmp/phase-28c/` folder.
