# ProcessLab QA

## Phase 23 saved simulations and history

Clean lockfile installs in an isolated Git archive passed 206 frontend tests and 26 backend tests under Node.js 24. Frontend lint, production build and backend syntax checks passed. Both npm audits reported zero vulnerabilities. Dependencies and installation policies were unchanged.

All 17 algorithms reproduced equivalent results after configuration normalization, JSON serialization and restoration. Examples included CPU idle periods, priority zero and Round Robin quantum, failed memory allocation, repeated page zero, safe and unsafe matrices, duplicate disk requests at the head and both directions. Simulator execution remains in the browser.

Real Express requests with verified JWTs and Mongoose validation exercised two-student isolation using a test-only persistence double. The checks covered owner assignment, non-owned reads and writes, duplicate titles, malformed IDs, cross-field updates, restricted origins, mass assignment, invalid queries, literal search, stable ordering and pagination. Missing credentials left the API live at 200, database readiness at 503 and private requests without a session at 401.

Headless Edge exercised guest save prompts, dismissal, authentication and navigation regressions, and all 17 algorithm examples. A separate isolated server used the real HTTP and cookie flow with simulated user and simulation storage. All five modules supported save, reopen and execution. Checks covered title validation, duplicate submission prevention, update, save as new, recent records, stale search cancellation, filters, sorting, rename, delete confirmation and retry, pagination, unavailable services, session expiry and account isolation. Network and failure responses were injected in the browser for error cases. Screenshots from simulated workflows use a simulated- prefix.

Route, form, library, dialog and dashboard checks covered 1920, 1440, 1024, 768, 390 and 320 px. Keyboard checks included Enter, Tab, Escape and focus restoration. No horizontal page overflow or unexpected console errors were observed in passing runs. No dedicated screen reader was used. Actual Atlas persistence, database index behavior, timestamps, query semantics and database-backed ownership remain unverified until Phase 27. The expanded disposable integration suite was left unexecuted.

## Phase 22 student authentication

An isolated Git archive passed frontend and backend lockfile installation on Windows with Node.js 24. The 186 frontend tests and 21 backend tests passed, along with frontend lint, production build and backend syntax checks. Both npm audits reported zero vulnerabilities. npm warned that bcrypt's install script was outside its allowScripts list. Native bcrypt loaded and passed the hashing and comparison tests without any policy changes.

The HTTP tests use real Express, bcrypt at cost 12 and signed JWTs. Mongoose documents are validated locally and test doubles supply storage and database readiness. Checks included registration races, projections, invalid signatures and claims, expiration, deleted users, cookie attributes, allowed origins, rate limits and unavailable dependencies. Production startup rejected missing database or signing settings. Development liveness returned 200, readiness returned 503 and account creation and login returned 503 without configuration. A separate run with a temporary signing key and no database confirmed both mutations still returned 503.

Headless Edge exercised both forms, validation focus, labels, Enter submission, password toggles, guest links and private-route redirects. Real guest session checks returned 401 and unavailable account requests returned 503 as expected. Isolated browser Fetch interception simulated successful registration, login, session restoration, authenticated navigation, logout failure and retry, offline errors and safe redirect fallback. No simulated accounts were added to application code.

Checks covered widths of 1920, 1440, 1024, 768, 390 and 320 px. Route and form checks found no horizontal page overflow. The harness uses the document client width to account for vertical scrollbars and allows normal scrolling inside long password inputs. All 17 simulator examples ran as guests with playback, validation, reset and applicable comparison checks. Landing, dashboard, public routes, history, sidebar, mobile navigation and API connectivity passed. No unexpected console errors were observed. Keyboard and visual checks were performed without a dedicated screen reader.

Live Atlas registration, cookie restoration against a persisted user, uniqueness enforcement and record cleanup await Phase 27. The separate integration suite was extended and left unexecuted. See [authentication](AUTHENTICATION.md) for setup and limitations.

## Phase 21 backend foundation

An isolated archive of the staged source passed both lockfile installs, 183 frontend tests, 13 backend tests, frontend lint and production build, and backend syntax checks under Node.js 24. Both npm audits reported zero vulnerabilities at verification time.

The database-independent suite exercised environment validation, HTTP liveness, readiness, CORS, security headers, body limits, generic error handling, shutdown and real Mongoose document validation. Tests checked simulator policy names against the frontend registry, private field serialization and index declarations. Successful readiness and connection failures used explicit doubles. Without MongoDB, the running server returned HTTP 200 from `/api/health` and HTTP 503 from `/api/health/ready`.

Headless Edge connected the isolated frontend and API on ports 5191 and 3091. All 17 policies ran with example data, playback controls, reset and comparison where supported. Invalid inputs were checked across all five modules. Route checks covered landing, dashboard, simulators, both practice placeholders, unknown routes, refresh, history, sidebar and mobile navigation. At 1920, 1440, 1024, 768, 390 and 320 px, route checks found no page overflow. Keyboard navigation, API status and reduced motion were checked. The passing runs recorded no browser console errors. No dedicated screen-reader audit was performed. Vite required the full Windows temporary directory path to serve its client during this check.

Live Atlas verification remains pending. The separate integration command reported a skip with no test URI. Real connectivity, index creation and enforcement, persistence, database projections and cleanup require a dedicated authorized test database. No account, saved simulation, challenge or progress APIs are available yet.

## Phase 20 verification

The five core simulators cover 17 algorithms. Run `node --test "frontend/src/algorithms/*.test.js"` from the repository root. All 183 tests passed, including seven new disk metrics and comparison tests.

### Independent checks

- Disk Scheduling matched independent event types, request IDs, destinations and total travel for 1,000 seeded workloads across five policies (5,000 runs). The reference uses a linear nearest-request search and sorted directional partitions. No discrepancies appeared.
- The existing 1,000-workload memory suite and 1,000-workload page suite passed again, including the separate 8,192-case Optimal minimum check. The independent safety search agreed on 519 safe and 481 unsafe configurations. These are bounded checks.
- Rightward C-SCAN reached cylinder 199 after 146 cylinders of movement and wrapped to zero at 345. Six requests were complete at both points. It finished at 37 with 382 cylinders traveled. SSTF used 236 on the rightward example and LOOK used 208 on the leftward example. SSTF and LOOK tied at 90 on the duplicate workload. All policies tied at zero when every request began at the head.

### Browser and integration

Headless Microsoft Edge exercised all 17 algorithms, input errors, reset and example loading, CPU timelines and queues, memory placement, page frames, safe and unsafe resource configurations, partial completion and disk playback. The landing page, dashboard, all simulator routes, mobile navigation, history, unknown URLs, Challenges and Saved Simulations placeholders passed. No console errors appeared in the passing runs.

At 1920, 1440, 1024, 768, 390 and 320 CSS pixels, standard and maximum workloads stayed within the page. Disk checks included both directions, duplicate and adjacent cylinders, boundary and wrap events, and 100 requests over cylinders 0 through 1,000,000. The long trace contained 102 events and 103 snapshots. The active graph row stayed in view. Each displayed disk step was checked against its stored snapshot for the standard traces. Tests covered two through five policies, ties, comparison during playback, input invalidation and reruns.

Instrumented playback checks observed at most one timer and verified cleanup on pause, reset, input changes and navigation. Manual controls, keyboard focus, accessible control names, semantic tables, live region behavior and reduced motion were checked. No dedicated screen reader or physical mobile device was used. Screenshot review prompted alignment of graph endpoints with their axis labels and a common numeric column width so bar lengths share a scale. Scheduling logic was unchanged.

### Reproducibility and limits

A Git archive of the staged application source outside the repository passed frontend and backend lockfile installs, 183 tests, lint, production build and backend syntax checks. Edge verified the clean frontend at localhost port 5190 calling the clean API at 127.0.0.1 port 3090 with matching origin settings. Use a full Windows path for the development server. In this check a shortened temporary path produced a Vite client 404. An earlier export inside an ignored directory also caused lint to skip source files. Both npm audits reported zero vulnerabilities with TLS verification enabled.

These are educational models. Disk distance excludes mechanical timings and dynamic arrivals. Memory uses reusable regions, paging omits hardware costs, and the safety check assumes known claims and hypothetical completion. Database persistence, accounts, saved work, challenges and student progress remain planned.

## Phase 14 QA report (historical)

The stabilization pass covered CPU Scheduling, Memory Allocation and Page Replacement. The six memory and page policies matched the independent traces. No scheduling or allocation policy changed.

## Reproducible checks

Run `node --test "frontend/src/algorithms/*.test.js"` with Node.js 24 from the repository root. All 125 tests passed, including the previous 122, the 729-sequence check and the FIFO Belady regression (9 faults with three frames and 10 with four).

The new `simulatorRegression.test.js` generates reproducible workloads from integer seeds, skips duplicates and checks frozen inputs.

- **Memory Allocation** ran 1,000 distinct workloads per policy. The reference ranks feasible candidates by space left, breaking ties by original index. Checks cover every placement, process list and remaining capacity, memory conservation, nonnegative balances, counts, utilization, success and fragmentation. Cases include equal blocks, exact fits, reuse, failed requests followed by success, exhaustion and 50 blocks with 50 requests of 1,000,000 KB each.
- **Page Replacement** ran 1,000 distinct sequence and frame-count pairs per policy. The reference uses page queues for FIFO and LRU. For Optimal it eliminates pages in order of future appearance, retaining frame order for ties. Checks cover hits, victims, frame history, occupancy, counters and current ratios, including zero, repeated references and 100 distinct pages in 10 frames.
- **Exhaustive Optimal check** explored every legal eviction choice for all 4,096 length-six sequences over pages 0 through 3, each with two and three frames. Optimal matched the minimum fault count in all 8,192 cases.

## Example results

Memory blocks of 100, 500, 200, 300 and 600 KB received requests of 212, 417, 112 and 426 KB. All 12 browser placement steps matched the hand trace.

| Policy | Blocks for P1 through P4 | Used KB | Free KB | Largest region KB | Spread indicator |
| --- | --- | ---: | ---: | ---: | ---: |
| First Fit | B2, B5, B2, unallocated | 741 | 959 | 300 | 68.72% |
| Best Fit | B4, B2, B3, B5 | 1,167 | 533 | 174 | 67.35% |
| Worst Fit | B5, B2, B5, unallocated | 741 | 959 | 300 | 68.72% |

The indicator measures the share of free capacity outside the largest region. It is zero by convention when no space remains. Remaining capacity is reusable. Exact-sized allocations have zero internal fragmentation in this model.

For `7 0 1 2 0 3 0 4 2 3 0 3 2` with three frames, all 39 browser matrix columns matched the hand trace. Each run had three empty-frame loads.

| Policy | Hits | Faults | Replacements | Final frames |
| --- | ---: | ---: | ---: | --- |
| FIFO | 3 | 10 | 7 | 0, 2, 3 |
| LRU | 4 | 9 | 6 | 0, 3, 2 |
| Optimal | 6 | 7 | 4 | 2, 0, 3 |

## Integration and accessibility

Headless Microsoft Edge exercised direct routes, reloads, browser history, unknown URLs, sidebar and mobile navigation, API health, invalid inputs, examples, two-policy and full comparisons, ties and stale-result clearing. No console errors appeared in the passing runs. Timer instrumentation found at most one playback timer during rapid toggling, speed changes and reruns. Editing, resetting, switching policies and navigating away cleared active timers. Manual steps, replay, automatic completion and direct page navigation passed.

At 1920, 1440, 1024, 768, 390 and 320 CSS pixels, standard and maximum workloads stayed within the page. The maximum cases used 50 CPU processes with 2,000 Round Robin slices, 50 memory blocks and processes, and 100 references with 10 frames. Wide content scrolled inside its container.

Checks included keyboard focus, named controls in the Edge accessibility tree, field error associations, table headers, scroll regions, reduced motion, live-region settings and 200% CSS zoom. These checks did not include a dedicated screen reader, native browser zoom or physical devices. Browser scripts and screenshots were local QA artifacts.

## Corrections

| Finding | Cause and resolution |
| --- | --- |
| Completed modules appeared planned | CPU-only copy and a hardcoded dashboard path were replaced by shared availability flags. |
| Sparse comparison selections could skip validation | Array mapping skipped missing entries. Memory comparison now evaluates each slot and rejects unsupported selections. |
| Failed requests received the same explanation | Playback now distinguishes insufficient total capacity from free space split between regions using the active snapshot. |
| Manual step changes announced only progress | Explanations now use polite live regions for manual changes and switch off during automatic playback. |
| Active matrix column could disappear on resize | Scroll positioning ran only on step changes. Resize now reveals the selected timeline entry and column, with listener cleanup. The Gantt cursor follows the same rule. |
| Dense CPU charts clipped process IDs and times | A fixed chart width cap left too little space per slice. The track now scales with slice count and omits labels that cannot fit. Exact times remain in the accessible name, tooltip and timeline table. |

## Installation and remaining scope

An isolated export of the tracked baseline with the candidate source changes passed both lockfile installs using `npm ci --offline --no-audit` with a populated cache, all tests, frontend lint and build, and backend syntax checks. Node.js 24.20.0 and npm 11.19.0 were used. The development servers ran on separate ports 5194 and 3014 with matching origin settings. Edge confirmed a successful health request between them.

The default npm registry presented an untrusted certificate. Both `npm audit --registry=https://registry.yarnpkg.com` checks completed with certificate verification enabled and reported zero known vulnerabilities. No dependency versions changed. A fresh network install from the default registry was not verified.

Deadlock Avoidance and Disk Scheduling are complete. Phase 24 adds public Challenge Mode browsing and draft answer workspaces; grading and attempt persistence remain Phase 25 work. Live Atlas connectivity, seeding and persistence checks remain deferred to Phase 27. Student progress analytics remain planned for Phase 26.

## Phase 24 — Challenge Mode

The backend-only curated catalog contains 51 unique challenges: one Easy, Medium and Hard challenge for each of 17 algorithms (CPU 15, Memory 9, Page Replacement 9, Deadlock Avoidance 3, Disk Scheduling 15). Model/configuration validation passed for every item; possible points total 1,020. All 51 expected answers were checked against the existing production algorithms. Representative CPU timing, memory placement, page replacement, Banker safety and disk movement results were also independently hand-calculated. The database-independent command `npm --prefix backend run validate:challenges` passed. The idempotent Atlas seed command was not run.

Backend tests: 35 passing. Frontend Node tests: 213 passing. Together with Phase 24's baseline this is 248 database-independent tests. Backend API tests used identified persistence doubles; they verified active-only filtering, bounded escaped search, filters, sorting, pagination, explicit public field allowlists, read-only routes and unavailable-database responses. No test double is evidence of live MongoDB persistence.

Headless Edge tested the actual unavailable-database view and simulated catalog/detail responses from an isolated test-only API. Tests covered search, algorithm/difficulty filters, direct challenge routes, four answer input formats, structural validation and privacy of API/DOM responses. The successful catalog and detail responses were simulated; no database-backed browsing was claimed. Viewport checks at 1920, 1440, 1024, 768, 390 and 320 CSS pixels found no page overflow. Browser console checks were clean. Keyboard controls and accessible names were exercised; no dedicated screen-reader audit was performed.

The frontend production build was inspected: the server-side challenge IDs, answer key and solution text are not part of the client bundle. Public API serialization excludes expected answers, solution explanations, correctness flags and evaluator metadata. Existing algorithm code remains intentionally client-visible. Frontend lint and production build passed. No dependencies were added. Dependency audit results and the exact final clean-checkout status are recorded with the Phase 24 completion report.

Live Atlas connectivity, challenge index creation, seeding, persistence, and cleanup remain unverified pending Phase 27 configuration. Phase 24 does not score or persist draft answers.

## Phase 25 — Challenge evaluation and attempts

The pure evaluator accepted and awarded full points for the stored answer of each of the 51 curated challenges. It also checked structurally valid wrong answers for 50 challenges and malformed answers for all 51, exact integer and stated decimal precision, stable option IDs, sequence length and identity, duplicate disk request identities, safe/unsafe classifications, and Banker's resource-by-resource sequence feasibility. The curated Banker sequence workload permits all six complete orders, so a separate fixture confirmed that two different valid safe orders both earn full points and that an infeasible order identifies the first resource shortfall. Generated feedback snapshots for all 51 answers passed actual Mongoose schema validation. Existing 51-record catalog validation and all 17 saved-configuration round trips passed without changes to simulator algorithms.

Backend Node tests: **44 passing**. Frontend Node tests: **216 passing**. The combined database-independent total is **260 passing**. The new HTTP tests use actual Express routing, JWT verification and Mongoose validation with an explicitly test-only persistence double. They check full-or-zero scores, replay and concurrent duplicate handling, ownership, private feedback, trusted Origin, invalid input, database outages and write failures. The index was corrected during review: a sparse compound index would index legacy records because `userId` exists; the declared unique partial index applies only to documents with string submission IDs. Actual MongoDB index enforcement and persistence remain unverified.

Headless Edge tested the credential-free API and guest UI: `/api/health` returned 200 with `{ "status": "ok" }`, `/api/health/ready` returned 503 with `{ "status": "unavailable", "database": "disconnected" }`, public challenges displayed the unavailable state, and private history redirected a guest to sign in. The five simulators remained accessible. A separate browser-only server with controlled in-memory test doubles exercised registration, submissions for all four answer types, correct and incorrect feedback, an alternative safe sequence, best-score preservation, retry, history and feedback retrieval. This was simulated persistence, not Atlas verification. Seven challenge views across 1920, 1440, 1024, 768, 390 and 320 CSS pixels had no page overflow; runtime exception checks were empty. A narrow mobile solution-table header was corrected by keeping the table readable inside its scroll region. Keyboard Tab reached the skip link with a visible 3px focus outline; no dedicated screen-reader or physical-device audit was performed. Screenshots and scripts remain under ignored `tmp/phase-25/`.

An isolated clean copy outside the repository passed lockfile installs (`npm ci --offline --no-audit`), all tests, challenge validation, frontend lint and build. The backend started without credentials and returned the expected liveness, readiness and protected-route responses. Backend JavaScript syntax checks passed for 42 source and test files. The frontend bundle contained no server-side challenge bank records or answer values; the literal `expectedAnswer` field name appears only in a client response validator that rejects leaked private fields. Both frontend and backend dependency audits using the registry mirror completed with TLS verification and reported zero known vulnerabilities. No dependencies were added.

The Atlas integration suite now contains prepared checks for actual attempt writes, score storage, unique submission index behavior, concurrent retries, ownership, history, inactive challenges and cleanup in a dedicated authorized disposable test database. Running its command without `MONGODB_TEST_URI` reported **one skipped test and zero passes**; no live database test ran because Atlas configuration is deferred to Phase 27. The complete student progress dashboard remains Phase 26 work.

## Phase 26 — Student progress dashboard

The personalized dashboard derives current-catalog completion and points from active Challenges plus owned ChallengeAttempt best scores. Lifetime attempt and accuracy counts include inactive-challenge history. It merges bounded attempt and saved-simulation reads into recent activity and selects at most three deterministic practice recommendations. No progress collection, score collection, model change, index change or dependency was needed. The independent three-challenge fixture checked 3 available challenges, 2 solved, 60 available points, 40 earned points, 6 lifetime attempts including one inactive historical attempt, 4 correct, 2 incorrect, 66.666…% completion and 66.666…% lifetime accuracy. Additional tests covered new students, empty and complete catalogs, changed point caps, repeated correct attempts, recent activity ordering and account isolation.

Backend Node tests: **48 passing**. Frontend Node tests: **218 passing**. Total: **266 database-independent tests passed**. The 51-challenge source validation and all 17 configuration round trips passed. HTTP API tests used actual Express routing and JWT verification with explicitly test-only persistence doubles. They verified authenticated ownership, private no-store responses, query rejection, deleted and expired sessions, unavailable database and sanitized failures. The live Atlas suite remains unconfigured and reported one skipped test, zero live passes.

The credential-free API returned 200 `{ "status": "ok" }` for liveness and 503 `{ "status": "unavailable", "database": "disconnected" }` for readiness. The protected progress route returned 401 without a session. Headless Edge exercised the real guest dashboard and, with a separate test-only persistence double, new, recorded, completed and empty-catalog dashboards, unavailable and retry states, account switching, private feedback links and saved-configuration reopening. Across 1920, 1440, 1024, 768, 390 and 320 CSS pixels, personalized, long-name and guest layouts had no page overflow or browser runtime exceptions. The mobile screenshot shows readable statistics, charts, activity and simulator links. Keyboard Tab reached the skip link with a visible 3px focus outline; no dedicated screen-reader or physical-device audit was performed. Successful browser data was simulated, not Atlas-backed.

An isolated clean copy outside the lint-ignored repository tree passed frontend and backend lockfile installs using the populated offline npm cache, all tests, challenge validation, frontend lint and production build. The backend started without credentials and exposed the expected health and protected-route behavior. Backend JavaScript syntax checks passed for 46 source and test files. The dashboard is loaded as a small separate route chunk; the build completed without the initial 500 kB chunk warning. Frontend assets contain no server-side question bank or answer values. Both dependency audits completed with certificate verification and reported zero known vulnerabilities. Live Atlas aggregation, persistence, indexes and cross-account behavior are prepared for Phase 27 and remain unverified.

## Phase 27 full-stack verification

The Atlas suite passed against an authorized disposable database. The isolated browser run verified account and saved data, challenge history and progress across backend restart. The database-independent baseline is 218 frontend and 49 backend tests. Scope, cleanup and verification limits are documented in the [integration report](INTEGRATION-REPORT.md).

## Phase 28A engineering baseline

The engineering review used the Phase 27 Atlas evidence at `3369bcfe0c20b0a7b13047ffddae06ac793a6a0a` for database writes. Phase 28A did not repeat live write verification. All five simulator modules, all 17 algorithm configuration round trips, the 51-question bank, evaluator checks, account, saved library, attempt history and progress regressions passed. The final totals are 218 frontend and 50 backend tests. The new production test covers required HTTPS configuration, public binding, trusted Origin enforcement and secure host-only cookie clearing.

The isolated credential-free build used both lockfiles and the populated offline npm cache. Challenge validation, lint, backend syntax and the production build passed. The build includes 493.11 kB main JavaScript (148.49 kB gzip) and 13.34 kB dashboard JavaScript (3.77 kB gzip). JavaScript asset inspection found no configured secrets, localhost API fallback or private challenge data markers. Both dependency audits returned zero known vulnerabilities. The Vercel output manifest was generated locally with a synthetic Render origin.

Headless Edge exercised the local production build through a same-origin preview proxy. It covered the public entry points, five example runs, step navigation, direct routes and refresh, browser Back and Forward, authentication forms, protected redirects, unavailable catalog state, and the not-found route. Visible keyboard skip navigation and CPU workspace overflow at 1920, 1440, 1024, 768, 390 and 320 px were checked. This was representative coverage. The full accessibility and viewport-by-route matrices, real hosting proxies and unrestricted production traffic were outside these checks.

The deployment plan uses Vercel for the static frontend and Render for the long-running Express API. See the [deployment guide](DEPLOYMENT.md), [API reference](API.md) and [UI redesign handoff](UI-REDESIGN-HANDOFF.md). Preserve this engineering baseline on main for the separate redesign branch.

## Phase 28C post-redesign review

The UI redesign on `feat/ui-redesign` was reviewed against the Phase 28A baseline. Algorithms, validation, API clients, authentication, saved configuration, backend and deployment files are unchanged. Three defects were fixed: a crash screen when a lazily loaded page fails to download, horizontal overflow at 320 and 390 px, and a mouse-wheel trap in the sticky simulator settings column. Totals are 221 frontend and 50 backend database-independent tests. No live database writes were made. See the [post-redesign QA report](POST-REDESIGN-QA.md).
