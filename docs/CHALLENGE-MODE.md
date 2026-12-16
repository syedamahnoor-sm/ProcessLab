# Challenge Mode

Phase 24 established the public catalog and question workspaces. Phase 25 adds authenticated grading, feedback and persisted attempt history. Guest drafts live only in React state and disappear when leaving the question. See [Challenge evaluation](CHALLENGE-EVALUATION.md) for submission, scoring and history contracts.

## Catalog

The server-side curated bank contains one Easy, Medium and Hard record for every supported algorithm. Easy, Medium and Hard are worth 10, 20 and 30 possible points respectively. The bank's possible total is 1,020, not a student's earned score. Runtime catalog counts always come from MongoDB; the application does not serve bundled fallback questions.

| Stable ID | Difficulty | Algorithm | Title |
| --- | --- | --- | --- |
| cpu-fcfs-easy | Easy | FCFS | FCFS: calculate average waiting |
| cpu-fcfs-medium | Medium | FCFS | FCFS: follow changing arrivals |
| cpu-fcfs-hard | Hard | FCFS | FCFS: interpret response time |
| cpu-sjf-easy | Easy | SJF | SJF: calculate average waiting |
| cpu-sjf-medium | Medium | SJF | SJF: follow changing arrivals |
| cpu-sjf-hard | Hard | SJF | SJF: interpret response time |
| cpu-srtf-easy | Easy | SRTF | SRTF: calculate average waiting |
| cpu-srtf-medium | Medium | SRTF | SRTF: follow changing arrivals |
| cpu-srtf-hard | Hard | SRTF | SRTF: interpret response time |
| cpu-round-robin-easy | Easy | Round Robin | Round Robin: calculate average waiting |
| cpu-round-robin-medium | Medium | Round Robin | Round Robin: follow changing arrivals |
| cpu-round-robin-hard | Hard | Round Robin | Round Robin: interpret response time |
| cpu-priority-scheduling-easy | Easy | Priority Scheduling | Priority Scheduling: calculate average waiting |
| cpu-priority-scheduling-medium | Medium | Priority Scheduling | Priority Scheduling: follow changing arrivals |
| cpu-priority-scheduling-hard | Hard | Priority Scheduling | Priority Scheduling: interpret response time |
| memory-first-fit-easy | Easy | First Fit | First Fit: choose the first placement |
| memory-first-fit-medium | Medium | First Fit | First Fit: count successful placements |
| memory-first-fit-hard | Hard | First Fit | First Fit: identify requests that do not fit |
| memory-best-fit-easy | Easy | Best Fit | Best Fit: choose the first placement |
| memory-best-fit-medium | Medium | Best Fit | Best Fit: count successful placements |
| memory-best-fit-hard | Hard | Best Fit | Best Fit: identify requests that do not fit |
| memory-worst-fit-easy | Easy | Worst Fit | Worst Fit: choose the first placement |
| memory-worst-fit-medium | Medium | Worst Fit | Worst Fit: count successful placements |
| memory-worst-fit-hard | Hard | Worst Fit | Worst Fit: identify requests that do not fit |
| pages-fifo-easy | Easy | FIFO | FIFO: inspect the first replacement |
| pages-fifo-medium | Medium | FIFO | FIFO: count page faults |
| pages-fifo-hard | Hard | FIFO | FIFO: trace evicted pages |
| pages-lru-easy | Easy | LRU | LRU: inspect the first replacement |
| pages-lru-medium | Medium | LRU | LRU: count page faults |
| pages-lru-hard | Hard | LRU | LRU: trace evicted pages |
| pages-optimal-easy | Easy | Optimal | Optimal: inspect the first replacement |
| pages-optimal-medium | Medium | Optimal | Optimal: count page faults |
| pages-optimal-hard | Hard | Optimal | Optimal: trace evicted pages |
| bankers-easy | Easy | Banker's Algorithm | Banker's Algorithm: test a claim |
| bankers-medium | Medium | Banker's Algorithm | Banker's Algorithm: find a safe order |
| bankers-hard | Hard | Banker's Algorithm | Banker's Algorithm: interpret an unsafe state |
| disk-fcfs-easy | Easy | FCFS | FCFS: calculate cylinder movement |
| disk-fcfs-medium | Medium | FCFS | FCFS: identify the next request |
| disk-fcfs-hard | Hard | FCFS | FCFS: trace service order |
| disk-sstf-easy | Easy | SSTF | SSTF: calculate cylinder movement |
| disk-sstf-medium | Medium | SSTF | SSTF: identify the next request |
| disk-sstf-hard | Hard | SSTF | SSTF: trace service order |
| disk-scan-easy | Easy | SCAN | SCAN: calculate cylinder movement |
| disk-scan-medium | Medium | SCAN | SCAN: identify the next request |
| disk-scan-hard | Hard | SCAN | SCAN: trace service order |
| disk-c-scan-easy | Easy | C-SCAN | C-SCAN: calculate cylinder movement |
| disk-c-scan-medium | Medium | C-SCAN | C-SCAN: identify the next request |
| disk-c-scan-hard | Hard | C-SCAN | C-SCAN: trace service order |
| disk-look-easy | Easy | LOOK | LOOK: calculate cylinder movement |
| disk-look-medium | Medium | LOOK | LOOK: identify the next request |
| disk-look-hard | Hard | LOOK | LOOK: trace service order |

The production bank is built in `backend/src/data/challengeBank.js` and imported only by the explicit seeding and verification tools. It calls the existing frontend algorithm functions to derive expected metrics, decisions and sequences. The public API does not return expected values, explanations, objective IDs or the private sequence comparison mode. Repository source is educational and publicly inspectable; this is not an exam or anti-cheating boundary.

## Public API

No sign-in is required to read a question. Both endpoints require database readiness and return 503 while MongoDB is unconfigured or unavailable.

`GET /api/challenges?search=&module=&algorithm=&difficulty=&sort=catalog&page=1&limit=12`

Allowed sort IDs are `catalog`, `title` and `points`. Page is 1–999999 and limit is 1–50. Search is a literal case-insensitive title fragment, up to 120 characters. Module and algorithm must match the shared simulator registry. Filtering to a module clears an incompatible algorithm in the UI. Sorting is deterministic with challenge ID as the final key. Catalog order groups by module, algorithm and Easy/Medium/Hard rank.

List response:

```json
{
  "challenges": [{
    "id": "cpu-fcfs-easy",
    "title": "FCFS: calculate average waiting",
    "module": "cpu-scheduling",
    "algorithm": "FCFS",
    "difficulty": "easy",
    "answerType": "number",
    "points": 10
  }],
  "pagination": { "page": 1, "limit": 12, "total": 51, "totalPages": 5 },
  "coverage": [{ "module": "cpu-scheduling", "count": 15 }]
}
```

The example count illustrates a successfully seeded catalog; it is not a bundled response. `coverage` is queried from active database records.

`GET /api/challenges/:id` returns `challenge` with the list fields plus `question`, validated normalized `configuration`, public answer `options`, `sequenceLength`, `allowRepeated` and `numericPrecision` where applicable. It never returns `expectedAnswer`, `explanation`, objective/evaluator metadata or a correctness flag. Inactive and missing slugs return 404; malformed slugs and filters return 400. Responses use explicit allowlists and `Cache-Control: no-store`.

There are no public catalog mutation routes. Authenticated attempt submission is handled by the separate protected `/api/challenges/:id/attempts` route; it does not modify questions. See [evaluation and history](CHALLENGE-EVALUATION.md).

## Answer forms and verification conventions

| Type | Draft value | Browser format checks |
| --- | --- | --- |
| `number` | finite JavaScript number | Standard decimal input; zero is valid; integer-only metrics use precision 0; CPU averages use two decimals. No exponent, hex, NaN or Infinity notation. |
| `option` | stable option ID | One radio option from the public labels. Exactly one ID in the server bank is expected, but the API omits which one. |
| `sequence` | ordered array of strings or page integers | Exact length and identifiers drawn from the public configuration. Repetition is permitted only for page eviction questions where a page can be evicted more than once. |
| `safety` | `safe` or `unsafe` | A selection only. Unsafe is not described as an existing deadlock. |

CPU questions use the simulator's arrival/input ordering, strict SRTF preemption rule, lower-number-higher-priority convention, and Round Robin boundary-arrival behavior. Waiting, turnaround and response time are distinct metrics. CPU sequence answers are process completion order, not individual Round Robin slices.

Memory uses reusable remaining capacity in one variable-sized contiguous region per process. A request can fail if no single region fits even when the sum of free capacity is sufficient. Page faults include empty-frame loads; replacements happen only with full frames. The existing FIFO, LRU and Optimal tie rules apply, including page identifier zero.

Banker's inputs use Need = Maximum − Allocation. The safe/unsafe questions are about existence of a complete sequence under declared maximum claims. A safe-sequence draft is marked privately as `valid-safe-sequence`; Phase 25 must replay the submitted process order against Work and Finish instead of requiring exact equality with the seed answer, because other safe sequences can exist.

Disk questions preserve request IDs and duplicate requests, use the original head and direction, count boundary and full C-SCAN wrap movement, and use cylinders rather than estimated seek time. Service order contains request IDs; movement path may also contain physical boundaries and wraps.

## Question data and seeding

The Challenge model validates the shared module/algorithm configuration contract, slug, answer type, objective pairing, bounded options, expected-value type, sequence length/identifiers, numerical precision, difficulty, points and active status. Indexes are a unique `challengeId` and a compound active/module/algorithm/difficulty-order index. Schema declarations do not prove that a live database has created those indexes.

```sh
npm --prefix backend run validate:challenges
```

This checks exactly 51 unique, model-valid records and their input configurations without a connection. To seed only after Atlas is configured and explicitly authorized:

```sh
npm --prefix backend run seed:challenges
```

The command validates the whole bank first, matches by stable ID, inserts missing questions, updates bank-owned fields, leaves identical records unchanged, preserves unrelated questions and attempts, and closes the database connection. It never runs at API startup. Phase 24 verification used no Atlas connection and did not execute the seed command.

The dedicated `npm --prefix backend run test:integration` suite is prepared to use only the separately named `processlab_test_<16 hex>` database from `MONGODB_TEST_URI`. It requires an empty, authorized disposable test database and verifies idempotent seed behavior, browse/filter/page/detail behavior, private-field exclusion and cleanup. It is intentionally unexecuted until Phase 27.

## Phase 25 evaluation

The evaluator now fetches an active challenge with private answer fields, validates the submitted answer against its public constraints, calculates correctness and points on the server, and persists the attempt for `req.user.id`. The client cannot set correctness, score, owner, maxScore or expected answers. Numeric comparison uses the stored precision. Safe sequences use the private resource-replay mode. Feedback is returned after a successful write or through the student's own historical attempt. Repeated valid attempts are allowed; a separate unique per-user submission ID prevents accidental duplicate writes. See [Challenge evaluation](CHALLENGE-EVALUATION.md).
