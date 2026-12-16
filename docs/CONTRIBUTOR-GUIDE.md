# ProcessLab contributor guide

## Extend a simulator page

Workspace routes in `frontend/src/App.jsx` render inside `AppLayout`. Its header, sidebar, and main content remain shared, and React Router renders the current page through `Outlet`. `frontend/src/modules.js` supplies sidebar links and module descriptions. Each existing simulator route has a page under `frontend/src/pages/`. Extend your assigned page and reuse its existing route. Keep the landing page outside the workspace layout.

Keep algorithm functions in `frontend/src/algorithms/`, with adjacent `*.test.js` files. Use plain objects for inputs and outputs, keep input objects intact, and keep simulation state in the page. Test representative outputs by hand and include edge cases such as ties, empty inputs, and limits relevant to your module.

## Shared components

Import the components you need from `frontend/src/components/` and `frontend/src/components/simulation/`.

| Component | Props and purpose |
| --- | --- |
| `PageHeader`, `Button` | `title` and children for the page heading. Use `to` for router links or `onClick` for actions. |
| `SimulationPanel` | `title`, optional `description`, and child content. |
| `FormField` | `label`, optional `helper` and `error`, and one input or select child. Use `compact` when the label is visually supplied by table headers. |
| `AlgorithmSelector` | `options` as strings, `value`, `onChange`, optional `description` and `disabled`. |
| `ResultsTable` | `caption`, `columns` with `key` and `label`, and `rows` with stable unique `id` values. The first column labels each row. Optionally supply `emptyMessage`. |
| `MetricCard`, `EmptyState` | For a metric inside a `dl`, pass `label`, `value`, and optional `unit` and `explanation`. Use `message` for an empty state. |
| `SimulationControls`, `StepExplanation` | Controls take `currentStep`, `totalSteps` (last step number), `playing`, `speed` and action callbacks. CPU starts at 1. Set `firstStep={0}` for an initial empty snapshot. Pass `playing` to the explanation alongside `step`, `explanation` and optional `details` to suppress automatic announcements. |

```jsx
<SimulationPanel title="Example results">
  <ResultsTable caption="Simulation decisions"
    columns={[{ key: 'id', label: 'Step' }, { key: 'decision', label: 'Decision' }]}
    rows={resultRows} emptyMessage="Run the simulator to see its decisions." />
</SimulationPanel>
```

Use the forest, sage, cream, white, and charcoal variables in `frontend/src/styles/index.css`. Combine existing class names and Tailwind utilities. Preserve keyboard focus indicators and keep wide tables or visualizations inside scrollable containers.

## CPU Scheduling reference

`CpuScheduling.jsx` validates and converts input, calls the scheduler, and clears stale outputs when their inputs change. `cpuScheduling.js` returns the timeline, completion data, and event snapshots. `CpuPlayback` uses one snapshot at a time for the chart, queue, and status. `cpuMetrics.js` reads the completed result and compares the same workload across existing scheduler functions. Individual playback and comparison keep independent state.

## Memory and page regression checks

Set `available: true` in `modules.js` when a simulator is ready to run. All five simulator modules are available. Saved simulations provide private history. Challenge Mode offers public question browsing, authenticated grading and attempt history. Keep raw fields in the form and use `validateDiskInputs` to obtain the ordered requests and summary. Group coincident cylinders only in `diskPreview`. Call `simulateDisk(config)` on explicit execution. The result retains the validated requests, initial head, boundaries and applicable direction. Use `serviceOrder` for request identities and `events` for physical travel. Snapshot zero precedes the first event. A wrap changes head position without completing a request. Reuse the stored snapshots and preserve the conventions in the README. Keep `DiskPlayback` keyed by run and `DiskComparison` keyed by workload. Changing the primary algorithm must leave valid comparisons intact. Derive the current metrics from the selected snapshot. The graph includes all events through that snapshot and the sequence includes only completed IDs. Keep chart axes proportional and test with 100 requests, both directions and zero-distance events.

For Deadlock Avoidance, keep raw matrix entries in process-row and resource-column order. Use `resizeDeadlockInputs` for dimension changes. Derive Need and inventory through `validateDeadlockInputs`. A null calculation is unavailable, while zero is a valid quantity. Configuration validity does not determine safety. Call `analyzeSafety(config)` on explicit execution. Use `completionSequence` for the ordered list of completed processes and `safeSequence` only for a complete order. Each resource row includes its original total, final Work and units still held. Preserve the initial and final snapshots around the numbered evaluations. Finished processes are skipped on later passes. Key `SafetyPlayback` by run number to discard the previous timer and position. Pass the selected snapshot to `deadlockMetrics` for current counts or omit it for the final totals. Neither boundary step counts as an evaluation.

Memory Allocation uses ordered block and process rows. Page Replacement uses ordered page numbers and a frame count. See the [README](../README.md) for limits, model definitions and example results. Preserve null empty frames and page zero. Use the stored snapshot for the current view and the completed run for final metrics. A workload edit clears both the run and comparison. Switching the primary policy preserves a valid comparison on the same workload.

Run `node --test frontend/src/algorithms/simulatorRegression.test.js` for the seeded independent checks and exhaustive Optimal search. To reproduce a generated case, use the seed from the assertion with `memoryWorkload` or `pageWorkload` in that test file. Keep the reference implementations separate from production selection code.

During browser checks, try pausing, changing speeds, editing inputs and navigating away while playing. Check active columns after resizing a long matrix, including at 320 px. Check that keyboard focus and manual explanations remain accessible. See the [QA report](QA-REPORT.md) for tested limits.

## Backend conventions

Use Node.js 24 and the two lockfiles. Keep startup in `backend/server.js` and import `createApp` for HTTP tests. Use `requireDatabase` before future storage-dependent handlers. It checks availability and returns 503 on failure. Enforce authentication and ownership separately. CORS only controls browser access. Forward errors to the central handler and keep driver messages, secrets and request bodies out of logs.

Follow the [database contract](DATABASE-DESIGN.md). Update the shared configuration validator and their tests alongside simulator input changes. Replace whole configurations and validate complete documents before saving. Avoid unchecked updates to Mixed fields. Use explicit student-facing response allowlists. Run the separate live suite only with a fresh authorized test database following the README.

## Authentication conventions

Keep public simulation routes independent of session checks. Use the shared API URL and credentialed Fetch for accounts. Never persist passwords or tokens in the frontend. See [authentication](AUTHENTICATION.md) for cookie settings, origin checks and test boundaries. Mount future private endpoints behind cookie parsing and `requireAuth`. Derive ownership from `req.user.id` and enforce `trustedOrigin` on mutations. Keep persistence doubles in tests only. Atlas testing is deferred to Phase 27.

## Saved simulations

Use the shared version 1 input validator in `shared/simulationValidation.mjs` and the form adapters in `frontend/src/saved/configuration.js`. Keep request fields allowlisted. Scope each read and write to the authenticated owner. Test both student identities and run the [round-trip checks](SAVED-SIMULATIONS.md) whenever an input contract changes. History contains explicitly saved records only.

## Challenge catalog

Keep expected answers, explanations and evaluator metadata in `backend/src/data/challengeBank.js`; never import that file from frontend code. Use existing simulator modules to verify authored outcomes. `Challenge` applies the shared normalized simulator input validator. Run `npm --prefix backend run validate:challenges` without Atlas. `npm --prefix backend run seed:challenges` is an explicit operation and is idempotent by challenge slug. Public endpoints allowlist fields and filter active records only. `challengeEvaluation.js` grades normalized submitted answers using trusted records; only the authenticated attempt routes reveal stored feedback. The UUIDv4 submission ID and unique per-user index protect retries. Keep historical feedback snapshots bounded. See [Challenge Mode](CHALLENGE-MODE.md) and [evaluation](CHALLENGE-EVALUATION.md). Do not add a frontend answer key or runtime fallback when the database is unavailable.

## Validate and contribute

The student dashboard derives current-catalog and lifetime statistics in `backend/src/services/studentProgress.js`; it never stores a progress document. Keep attempt queries scoped to `req.user.id`, aggregate counts and best scores in MongoDB, and bound activity reads. `GET /api/progress/dashboard` exposes allowlisted private data only. Keep the five simulator links available to guests and during progress outages. See [student progress](STUDENT-PROGRESS.md) and the [Phase 27 checklist](INTEGRATION-CHECKLIST.md).

Install from the lockfiles and start both projects using the [README](../README.md). From the repository root, run:

```sh
node --test "frontend/src/algorithms/*.test.js" "frontend/src/auth/*.test.js" "frontend/src/saved/*.test.js"
node --test "frontend/src/challenges/*.test.js"
node --test "frontend/src/dashboard/*.test.js"
npm --prefix frontend run lint
npm --prefix frontend run build
node --check backend/server.js
npm --prefix backend test
npm --prefix backend run validate:challenges
```

Smoke-test your route, keyboard controls, and narrow layouts. Verify shared navigation and an existing simulator if you change shared code. Start from current `main`, work on a short-lived branch for your assigned change, and open a focused pull request with the checks you ran. Keep local environment values and review screenshots outside commits. Coordinate changes to shared files with the team.

For live Atlas results, disposable database safety and restart evidence, see the [Phase 27 integration report](INTEGRATION-REPORT.md).
