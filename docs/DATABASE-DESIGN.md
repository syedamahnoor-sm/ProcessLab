# ProcessLab data model

MongoDB Atlas hosts the application database `processlab`. The application explicitly selects that name and enables TLS. The independent live suite accepts only a separately authorized empty SRV database named `processlab_test_` followed by 16 lowercase hexadecimal digits. Use a fresh name and test credentials for each run. See the [setup guide](../README.md). No live connection or persistence is implied by schema tests.

```mermaid
erDiagram
    users ||--o{ savedsimulations : owns
    users ||--o{ challengeattempts : submits
    challenges ||--o{ challengeattempts : receives
```

## Collections and constraints

Each document has an ObjectId `_id` with the standard unique index. All listed fields are required unless marked optional or generated. Mongoose creates Date timestamps `createdAt` and `updatedAt` except for attempts, which have only `createdAt`. Text fields are trimmed. Unknown model fields are rejected. Indexes below are declared in schemas. The server requests their creation on configured startup. Only the database can enforce uniqueness once the index exists.

| Collection | Fields and rules | Additional indexes |
| --- | --- | --- |
| users | name string 2-80 characters, email string up to 254 with basic syntax validation and lowercase normalization, passwordHash string 40-512 with bcrypt or Argon2id prefix | unique email ascending |
| savedsimulations | userId ObjectId referencing User, shared inputs below, schemaVersion integer default and only value 1 | userId ascending then updatedAt descending |
| challenges | unique slug challengeId, shared inputs, difficulty and private difficultyOrder, question (max 2000), answerType, private objective, public bounded options, sequence input constraints, numeric precision, private expectedAnswer and solution explanation, points integer 1-1000, isActive Boolean default true | unique challengeId; active/module/algorithm/difficultyOrder/challengeId catalog index |
| challengeattempts | userId and challengeId ObjectId references; optional UUIDv4 submissionId for legacy compatibility; normalized submittedAnswer; isCorrect Boolean; full-or-zero score and maxScore; bounded challengeSnapshot and feedbackSnapshot; SHA-256 revision; createdAt | userId then createdAt descending; userId and challengeId; unique userId and submissionId where submissionId is a string |

References do not enforce foreign keys or cascades. Private controllers check authenticated ownership and derive correctness and scores on the server. The progress dashboard derives current-catalog scores from active challenges and owned attempts, and lifetime accuracy from all owned attempts. Saved simulations contribute activity only. No progress or score collection is added; no new index is required for the existing user/recent and user/challenge queries. See [student progress](STUDENT-PROGRESS.md).

`passwordHash`, `expectedAnswer` and `explanation` are excluded from default queries and removed by document JSON and object transforms. Registration stores bcrypt hashes at cost 12. Login explicitly selects the hash for comparison. Responses allowlist id, name and email. Password confirmation stays in the UI. No JWT, plaintext password or session collection is stored. See [authentication](AUTHENTICATION.md). Live persistence checks are deferred to Phase 27.

## Shared simulation inputs

The [saved library](SAVED-SIMULATIONS.md) uses the existing owner and update-time index. It derives personal history from explicit saves without a separate collection. Version 1 validation applies to the complete merged record on every edit. Owner and module cannot be reassigned.

Both simulations and challenges contain title (1-120 characters), module (route slug), algorithm (exact frontend label) and configuration (bounded object). Store normalized numbers, preserving queue order and repeated values. Reject unknown properties, numeric strings and non-finite values. Each configuration below fits well inside the 100 KB request limit. Do not persist computed results, playback history or UI state.

| Module | Algorithm | Configuration |
| --- | --- | --- |
| cpu-scheduling | FCFS, SJF, SRTF, Round Robin, Priority Scheduling | processes with id, arrivalTime, burstTime and optional priority. Priority Scheduling requires priority. Round Robin requires quantum and at most 2000 slices summed over rounded-up burst/quantum ratios. |
| memory-allocation | First Fit, Best Fit, Worst Fit | blocks and processes, each with id and positive size in KB. A request can exceed available capacity. |
| page-replacement | FIFO, LRU, Optimal | references array of 1-100 pages from 0 to 9999 and frameCount 1-10 |
| deadlock-avoidance | Banker's Algorithm | processCount 1-10, resourceCount 1-6, allocation and maximum matrices of exactly these dimensions and available vector of resourceCount units. Each claim must cover its allocation and fit the column total held plus available. Valid unsafe inputs are allowed. |
| disk-scheduling | FCFS, SSTF, SCAN, C-SCAN, LOOK | queue array of 1-100 cylinders, head and maximum. Queue entries and head range from zero to maximum inclusive. Maximum is positive. Direction field `direction` takes left or right and is optional only for FCFS and SSTF. |

All simulator quantities are integers from 0 through 1,000,000 unless further restricted. Burst time and quantum are positive. CPU and memory lists each have 1-50 rows, with unique trimmed string IDs of 1-32 characters per list. CPU reserves IDLE. The API and browser import the same normalized contract from `shared/simulationValidation.mjs`. The model tests compare all labels to the frontend registry. Validate full documents on write and replace entire configuration objects when editing.

## Answers

A challenge stores the expected value alongside answerType, with expectedAnswer excluded from normal selection and serialization. The `objective`, `sequenceMode` and `difficultyOrder` evaluator/order metadata are also private. Public answer options contain only stable `id` and `label` fields; schema validation guarantees unique IDs and that the one stored expected option exists. Public sequence constraints include length and duplicate policy. Numeric precision is stated explicitly. Each attempt stores exactly `{type, value}` in submittedAnswer. Evaluation compares against the trusted stored answer on the server. A valid Banker's sequence may differ from the seed answer, so the private `valid-safe-sequence` mode validates a complete sequence by replaying the safety rules.

The challenge catalog uses the `challenges` collection. The 51 curated records cover each of the 17 supported policies at Easy, Medium and Hard. The explicit `npm --prefix backend run seed:challenges` operation upserts by stable slug; ordinary startup never seeds records. `npm --prefix backend run validate:challenges` performs model and input validation without database access. Phase 25 attempts add a UUIDv4 submissionId with a unique partial `{ userId, submissionId }` index restricted to string submission IDs, a bounded challenge metadata snapshot, a bounded server-generated feedback snapshot and a SHA-256 challenge revision digest. Historical feedback is read from the saved snapshot when challenge content changes. Best scores and solved state are derived from persisted attempts; there is no separate score collection. Live index enforcement remains unverified until Phase 27.

| Type | Value |
| --- | --- |
| number | finite number with absolute value at most one billion |
| option | identifier of 1-64 ASCII letters, digits, underscores or hyphens |
| safety | string safe or unsafe |
| sequence | ordered array of 1-100 such identifiers or integers from 0 to 1,000,000 |

The attempt schema validates representation only. Authentication and saved simulations use private APIs. Challenge questions are public read-only content; answer grading, attempts and progress are introduced in later phases.

For live Atlas results, disposable database safety and restart evidence, see the [Phase 27 integration report](INTEGRATION-REPORT.md).
