# ProcessLab

ProcessLab is an interactive, full-stack operating system learning platform for an undergraduate Web Engineering semester project at Lahore Garrison University. Its objectives are to help students understand OS algorithms, compare their behavior through visualizations, and practice applying them.

## Current status

The public landing page, learning workspace and shared navigation are available. CPU Scheduling, Memory Allocation and Page Replacement are complete with browser-based simulation, interactive playback, performance metrics and workload comparison. CPU Scheduling includes five algorithms, a Gantt chart and ready queue snapshots. Memory Allocation includes three algorithms, proportional block diagrams and process decisions. Page Replacement includes three algorithms, a reference timeline and frame history matrix. Express provides the workspace health endpoint. Deadlock Avoidance is complete with interactive playback of Banker's safety check. Disk Scheduling includes five policies, a progressive head path and workload comparison. All five core simulators and 17 proposed algorithms are complete. Student registration and cookie-based sign-in are implemented. Phase 27 verified live Atlas integration. Saved simulations and personal history are implemented. Challenge Mode has a curated 51-question catalog, server-side evaluation, educational feedback and private attempt history. The student dashboard derives progress from active challenges and owned attempts. Phase 27 verified live progress aggregation.

## Frontend routes

| Route | Page |
| --- | --- |
| `/` | Public landing page |
| `/login` | Student sign-in |
| `/register` | Student registration |
| `/dashboard` | Learning workspace |
| `/simulators/cpu-scheduling` | CPU Scheduling |
| `/simulators/memory-allocation` | Memory Allocation |
| `/simulators/page-replacement` | Page Replacement |
| `/simulators/deadlock-avoidance` | Deadlock Avoidance |
| `/simulators/disk-scheduling` | Disk Scheduling |
| `/challenges` | Challenge Mode |
| `/challenges/:id` | Public challenge question workspace |
| `/challenges/history` | Private challenge attempt history |
| `/saved-simulations` | Saved Simulations (private library) |

Unknown URLs show a page with a link back to the workspace.

## CPU Scheduling conventions

- FCFS, SJF and Priority Scheduling run the selected process to completion. SJF chooses the shortest burst among ready processes. In Priority Scheduling, smaller numbers mean higher priority.
- SRTF preempts only when a newly arrived process has a strictly shorter remaining time. Ties use arrival time and then original input order, as do ties in the non-preemptive algorithms.
- Round Robin takes jobs from a FIFO queue. Arrivals during a slice and at its exact end join the queue before the unfinished running job is requeued.
- Timeline intervals use an inclusive start and exclusive end. Idle periods appear as `IDLE`.
- Enter 1 to 50 processes. Arrival times start at zero. Burst, priority and quantum values start at one. All inputs must be whole numbers no greater than 1,000,000. Round Robin is limited to 2,000 slices to bound browser memory usage.
- Play, pause or step through scheduling events at 0.5x, 1x or 2x. The Gantt chart, ready queue and process status follow the same event. For narrow chart segments, use the segment tooltip or expand the calculated execution timeline for exact times.

## Performance metrics and comparison

- Turnaround = completion minus arrival. Waiting = turnaround minus burst. Response = first execution minus arrival. The summary averages these values across completed processes.
- Elapsed time starts at zero and includes initial and intermediate idle periods. Busy time sums the process intervals. Idle time is elapsed minus busy time. Utilization is busy divided by elapsed times 100. Throughput is completed processes divided by elapsed time.
- Compare at least two algorithms on the same process rows. Enter a positive quantum for Round Robin and a priority for every process when including Priority Scheduling. Comparisons use the same limits listed above and report ties using unrounded values.
- The model assumes one CPU and zero context-switch overhead. A workload can favor different algorithms depending on the objective.

## Memory Allocation

Choose an algorithm and select **Run simulation**. The simulator considers requests in input order and checks the current free space in each block.

- **First Fit** takes the first sufficient block in display order.
- **Best Fit** takes the smallest sufficient remaining space.
- **Worst Fit** takes the largest sufficient remaining space.
- Ties go to the earliest block in display order.

Each block is an independent contiguous region. In this simplified variable-sized model, each successful request occupies space in one block and later processes can use the remaining capacity. In fixed partitioning, each partition holds one process at a time. If no single block fits, the process stays unallocated, memory stays unchanged and the next request proceeds. The simulator never splits a request or frees memory during a run.

### Configure a workload

- Add, edit or remove rows. IDs are automatic and unique within each list.
- Use **Check inputs** with 1 to 50 blocks and 1 to 50 processes. Enter whole numbers from 1 to 1,000,000 KB. A request may exceed every block and total demand may exceed capacity. Incomplete or invalid lists show an unavailable total.
- **Load example** keeps the selected algorithm and replaces both lists with blocks of 100, 500, 200, 300 and 600 KB (1,700 KB total) and requests of 212, 417, 112 and 426 KB (1,167 KB total).
- **Reset inputs** restores First Fit and blank rows B1 and P1.

### Inspect a run

Step zero shows all blocks free and all requests pending. Each step records one attempt, including failures. The explanation identifies the request, examined blocks and decision, including free space before and after a successful placement. Bars use the largest block as their common scale. Stripes represent free space and labels list exact process sizes in placement order, including segments too small to see.

Use **Previous step** and **Next step** to inspect snapshots or play at 0.5x, 1x or 2x. Pause to inspect a decision. Playback stops after the last request. **Replay** starts again and **Reset playback** returns to step zero while keeping the calculated results.

Current figures track used and free memory, utilization and the counts of allocated, unallocated and pending processes. The final tables and performance figures always describe the completed run. The tables list each decision and the final capacity, assignments, used space and free space of each block.

### Interpret metrics and compare strategies

- Total capacity sums all original blocks. Total demand sums all requests. Used memory sums successful requests. Free memory equals capacity minus used memory.
- Utilization is used memory divided by capacity times 100. Final allocation success is the percentage of all requests that received memory.
- Each block with space left contributes one free region. The external fragmentation indicator is `(1 - largest free block / total free memory) * 100`. It measures how free space is distributed across regions. It does not measure unusable memory. When no free memory remains, the indicator is zero by convention.
- In the First Fit example, 959 KB remains before the last request. The largest region has only 300 KB, so the 426 KB request cannot fit. Smaller requests can still use that space.
- Internal fragmentation is zero KB in this model because each allocation uses the exact request size. Real systems can incur overhead from alignment, rounding or fixed partitions.

Select any two or all three algorithms under **Compare algorithms**. They receive identical ordered inputs. The table and bars compare results independently of playback. Each objective lists all tied leaders using unrounded values. Higher utilization can leave less room for a future large request, so the appropriate strategy depends on the workload and goal. Changing the primary algorithm preserves comparison results. Editing the workload clears both the run and comparison.

## Page Replacement

Enter 1 to 100 page numbers from 0 to 9999 and choose 1 to 10 frames. Separate whole numbers with commas or whitespace, for example `7, 0, 1, 2, 0, 3` or `7 0 1 2 0 3`. Repeated references retain their original positions. Missing comma-separated values are invalid. **Load example** keeps the selected algorithm and loads 13 references to six distinct pages with three frames. **Reset inputs** restores FIFO, three frames and a blank sequence.

Every run starts with empty frames, represented by `null` internally and **Empty** in the table. Page zero is valid. A resident page gives a hit. An absent page causes a fault even when space is available. The simulator fills the earliest empty frame first. Only a fault with all frames occupied counts as a replacement.

- **FIFO** evicts the earliest loaded page. Hits leave the insertion order unchanged.
- **LRU** evicts the page whose last access was earliest. Hits update recency using the reference index.
- **Optimal** evicts a page with no future use, choosing the earliest frame if several qualify. Otherwise it evicts the page needed farthest in the future. Future knowledge makes Optimal a theoretical benchmark.

### Explore page references

**Run simulation** starts playback at step zero with empty frames. Use **Previous step**, **Next step**, or play at 0.5x, 1x or 2x. Selecting a timeline entry or matrix column header pauses playback and jumps to that reference. Repeated pages have separate positions. **Reset playback** keeps the calculated results and returns to step zero. Replay starts again after the last reference.

The matrix shows frame contents immediately after each processed reference, with a hit or fault row and the accessed frame emphasized. Dashes conceal pending columns. Scroll sideways for long sequences. Current frames stay in frame order. Each step explains the affected frame, any eviction and the relevant load order, last accesses or future uses. The final tables retain every decision and the completed frame contents throughout playback.

### Interpret page metrics and compare algorithms

Processed references equal hits plus faults. Pending references are the remaining requests. Empty-frame loads equal faults minus replacements. Hit and fault ratios divide the respective counts by processed references and multiply by 100. They are unavailable at step zero. Final ratios use all references and remain fixed during playback.

**Compare algorithms** runs two or three policies on identical ordered references with the same frame count. The table and bars show hit and fault distributions and actual replacements. Ties use unrounded values. For the same input, each additional hit removes one fault. Optimal provides a minimum fault benchmark with knowledge of future requests. FIFO and LRU performance depends on the workload and frame count. Switching the primary algorithm preserves the comparison. Changing the workload clears both results.

With the example, FIFO produces 3 hits, 10 faults and 7 replacements. LRU produces 4 hits, 9 faults and 6 replacements. Optimal produces 6 hits, 7 faults and 4 replacements. All three load three empty frames.

## Deadlock Avoidance

Banker's Algorithm asks whether some order lets every process meet its remaining needs, finish and release its resources. Such an order is a safe sequence. An unsafe state offers no guarantee of completion under the declared claims. It does not imply an existing deadlock. The model assumes known maximum demands and interchangeable, reusable integer units within each resource type.

Select 1 to 10 processes (P0 through P9) and 1 to 6 resource types (A through F). Resizing preserves overlapping entries, discards removed rows and columns, and initializes new entries to zero. **Reset inputs** restores three processes, three resource types and all zeros.

- **Allocation** records units held by each process. **Maximum** records its total claim, including units already held. **Available** records free units once per type.
- **Need** is read-only. Each cell equals `Maximum[i][j] - Allocation[i][j]`.
- **Resource inventory** sums each Allocation column separately. Capacity for resource j equals that column sum plus `Available[j]`. Missing or invalid source values make dependent calculations unavailable.
- **Check inputs** accepts whole quantities from 0 to 1,000,000 per entry. Each individual claim must be at least its allocation and no greater than the capacity of that type. Combined claims may exceed capacity. Zero free units are valid. Passing validation says nothing about safety.

**Load example** replaces the configuration with five processes, resources A, B and C, and Available `[3, 3, 2]`. Allocated totals are `[7, 2, 5]` and capacities are `[10, 5, 7]`.

| Process | Allocation (A, B, C) | Maximum (A, B, C) | Need (A, B, C) |
| --- | --- | --- | --- |
| P0 | 0, 1, 0 | 7, 5, 3 | 7, 4, 3 |
| P1 | 2, 0, 0 | 3, 2, 2 | 1, 2, 2 |
| P2 | 3, 0, 2 | 9, 0, 2 | 6, 0, 0 |
| P3 | 2, 1, 1 | 2, 2, 2 | 0, 1, 1 |
| P4 | 0, 0, 2 | 4, 3, 3 | 4, 3, 1 |

### Run safety analysis

**Run safety analysis** validates the inputs and runs the safety portion of Banker's Algorithm locally. Work starts as a copy of Available. Finish starts false for each process and records hypothetical completion. Each pass visits unfinished processes in ascending order. If every Need entry fits within Work, the process can borrow its remaining demand, finish and return everything it holds. The net increase in Work is its original Allocation. Scanning continues with the next process. A deferred process can qualify in a later pass.

The example finishes P1, P3 and P4 on pass one, then P0 and P2 on pass two. All Finish flags are true and final Work is `[10, 5, 7]`. Other safe orders may exist. For each type, Work plus allocations held by unfinished processes always equals capacity.

A pass without progress leaves an unsafe state. For example, try Allocation `[[1, 0], [0, 1]]`, Maximum `[[1, 1], [1, 1]]` and Available `[0, 0]`. P0 needs one B and P1 needs one A. Neither can finish. Adding P2 with zero allocation and zero claims gives a partial completion order of P2 alone. This check neither grants requests nor detects deadlock.

The tables show each evaluation, final process status and resource accounting. Editing inputs clears the analysis. Snapshots start at step zero, record each actual evaluation (including deferrals) and end with a separate safety decision. The final outcome and complete evaluation history remain available while you explore earlier steps.

### Explore safety snapshots

Play at 0.5x, 1x or 2x, pause, or move one step at a time. Use **Jump to snapshot** or select an evaluation in the history to pause and inspect that step. **Reset playback** keeps the analysis and returns to initialization. **Replay** starts again after termination.

Process cards show the current process, Finish flags and pending, deferred or completed states. At unsafe termination the remaining processes are marked unfinished. The completion sequence grows only on success. The example produces seven evaluations in two passes and nine snapshots, including initialization and termination.

Compare each Need with Work before the evaluation. A shortage is the number of extra units required. Each resource bar divides that type's capacity into previous Work, newly released units and units still held. A zero-capacity resource has an empty bar. Deferred evaluations leave Work and Finish unchanged.

Current counts cover only evaluations reached so far. Completion progress is the percentage of configured processes that have hypothetically finished. The final summary counts all evaluations, successful completions, deferrals and passes. The termination snapshot adds no evaluation.

## Disk Scheduling

Configure a single mechanical disk head on a fixed range of cylinders. All requests are present at the start. No new requests arrive. Reducing head travel can reduce mechanical seeking overhead. Distance is measured in cylinders. The model excludes timing in milliseconds, rotational latency, transfer time and SSD performance.

- **Maximum cylinder** accepts a whole number from 1 to 1,000,000. The range includes zero and both endpoints, so maximum 199 gives 200 cylinders. The initial head and each request must fall within that range.
- **Disk request queue** accepts 1 to 100 whole numbers separated by commas, whitespace or both, including newlines. Missing comma values, signs, decimals and exponential notation are invalid. Each position receives its own ID starting at R1, including duplicates and requests at the head.
- **Initial direction** defaults to right (higher numbers). SCAN, C-SCAN and LOOK also allow left (lower numbers). FCFS and SSTF ignore the setting and preserve it when switching algorithms.
- **Check inputs** validates without scheduling. The static preview locates the initial head and pending cylinders proportionally. Identical locations share a marker. For tightly spaced marks, read individual values in the ordered queue.
- **Load example** keeps the selected algorithm and restores rightward travel, head 53, maximum 199 and queue `98, 183, 37, 122, 14, 124, 65, 67`. The eight distinct requests range from 14 to 183, with two below the head, none at it and six above. **Reset inputs** restores FCFS, an empty queue, head zero, maximum 199 and rightward travel.

### Run a disk schedule

**Run simulation** validates the configuration and calculates the servicing order, head path, event table and final metrics. Editing any input clears the previous result. The static preview always describes the starting queue. The live disk track shows pending and serviced locations, including split markers where duplicate requests have different states. The original queue retains all request IDs. The progressive servicing sequence lists completed requests only.

Service every request exactly once. A request at the current head costs zero movement. Stop immediately after the last request. Total movement sums absolute changes between consecutive head positions. Divide by request count for average movement.

| Policy | Servicing rule |
| --- | --- |
| FCFS (First Come, First Served) | Keep input order, even for requests initially at the head. |
| SSTF (Shortest Seek Time First) | Select the nearest pending request by absolute distance. Break ties by original queue position. |
| SCAN (Elevator) | Serve along the sweep. If reversal is necessary, reach the physical boundary first and count that movement. |
| C-SCAN (Circular SCAN) | When wrapping is necessary, reach the physical boundary and travel to the opposite boundary. Count the full wrap, skip intermediate requests during it and resume in the original direction. |
| LOOK | Turn at the furthest pending request in the chosen direction. Reverse immediately if there are none in that direction. |

SCAN, C-SCAN and LOOK first serve requests at the initial head. Within each cylinder these policies preserve the original relative order. SCAN and C-SCAN omit a separate boundary event when already at that end. A request at the wrap destination gets its own zero-distance service after the wrap.

Each event records the operation, request ID if serviced, previous and destination cylinders, actual travel direction, sweep direction, reversal flag, individual and cumulative distances, completed and pending IDs and an explanation. Only service events count toward completed requests. Extra boundary travel counts only dedicated boundary events. Sweep reversals count changes of sweep direction in SCAN and LOOK. C-SCAN preserves its sweep direction across a wrap.

Snapshot zero holds the initial head and all pending IDs. Each event adds a snapshot with the current head, path so far and request counts. The last service completes the trace.

For the example queue starting at 53, the table gives total cylinders, average cylinders per request and final cylinder for each initial direction. FCFS and SSTF ignore direction.

| Algorithm | Right total | Average | Final | Left total | Average | Final |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| FCFS | 640 | 80 | 67 | 640 | 80 | 67 |
| SSTF | 236 | 29.5 | 183 | 236 | 29.5 | 183 |
| SCAN | 331 | 41.375 | 14 | 236 | 29.5 | 183 |
| C-SCAN | 382 | 47.75 | 37 | 386 | 48.25 | 65 |
| LOOK | 299 | 37.375 | 14 | 208 | 26 | 183 |

### Inspect and compare movement

Use **Play**, **Pause**, **Previous step** and **Next step** at 0.5x, 1x or 2x. Choose a snapshot or select a movement history event to pause and jump directly to it. **Reset playback** returns to the initial head while retaining the run. **Replay** starts over at completion.

The graph places cylinders horizontally and event numbers vertically. Each zero-distance service has a separate row. Squares identify boundaries and dashed segments show circular wraps. The graph grows as you advance and scrolls within its panel. Event spacing conveys order, independent of elapsed time.

Completion is serviced requests divided by total requests, expressed as a percentage. Current average movement divides cumulative travel, including boundaries and wraps, by requests completed so far. It is unavailable before the first service. The final order, movement totals and average stay fixed while exploring the trace.

Compare two to five algorithms on the same queue, starting position, range and direction. Lower movement means less travel on that workload. Ties use full precision. The example favors SSTF moving right and LOOK moving left. With head 50, maximum 99 and queue `50 50 20 80 50` moving right, SSTF and LOOK tie at 90 cylinders. If all requests start at the head, every algorithm ties at zero.

Switching the main policy or rerunning preserves a valid comparison. Workload edits, example loading and input reset clear both outputs.

## Challenge Mode

Challenge Mode contains 51 curated questions: one Easy, Medium and Hard question for each of the 17 supported algorithms. The bank spans CPU Scheduling (15), Memory Allocation (9), Page Replacement (9), Deadlock Avoidance (3) and Disk Scheduling (15). Correct answers earn the full 10, 20 or 30 points by difficulty; incorrect valid answers earn zero. There is no partial or negative marking. The catalog offers 1,020 possible points, but repeated correct attempts do not raise a challenge's best score above its maximum.

Questions use numerical, multiple-choice, ordered-sequence or safe/unsafe inputs. CPU metrics specify rounding and time units. Disk movement uses cylinders and includes physical boundary/wrap travel under the existing simulator conventions. An unsafe Banker state does not prove an actual deadlock, and more than one safe sequence may be valid. Inputs are displayed without derived results. The client validates answer shape but does not grade or persist drafts. Authenticated answers are submitted for server grading and attempt persistence.

The read-only public API is `GET /api/challenges` and `GET /api/challenges/:id`. List filters are `search`, `module`, `algorithm`, `difficulty`, `sort`, `page` and `limit`; sort is `catalog`, `title` or `points`, with a 12 item default and 50 item maximum. Responses explicitly omit expected answers, explanations and evaluator metadata. The UI reports actual database counts only when the API responds. Without MongoDB it shows an unavailable state rather than mock questions.

`npm --prefix backend run validate:challenges` validates the 51 source records and their configurations without connecting to a database. To explicitly seed a configured application database, run `npm --prefix backend run seed:challenges`; the command is idempotent and does not delete unrelated challenges or attempts. Phase 27 verified seeding and persistence against Atlas.

Authenticated students can submit answers and view calculated feedback, recent attempts, personal best scores and complete attempt history. Guests can browse and draft answers. The server grades numerical answers at the stated decimal precision, choices by stable option ID, ordered sequences by the documented identity/order rules and safe/unsafe classifications. It replays any submitted Banker safe sequence so alternative valid sequences receive full credit. Valid attempts are persisted before feedback is returned. A UUIDv4 submission ID makes uncertain retries safe; a new Try Again uses a new ID. Public challenge responses still omit answers and explanations. When MongoDB is unavailable, submissions and history report unavailability without fake scores.

The private APIs are `POST` and `GET /api/challenges/:id/attempts`, `GET /api/challenges/progress`, `GET /api/attempts` and `GET /api/attempts/:id`. They require a verified account; the mutation also requires a trusted Origin. See [Challenge Mode design and catalog](docs/CHALLENGE-MODE.md) and [evaluation and attempt API contracts](docs/CHALLENGE-EVALUATION.md). Phase 27 verified Atlas-backed seeding and persistence.

## Student progress dashboard

The existing `/dashboard` remains public. Guests can reach all simulators and public challenges; signed-in students also see personal progress. `GET /api/progress/dashboard` requires a verified account and responsive database and returns private, non-cacheable `overview`, `modules`, `difficulties`, `recentActivity`, `recentSavedSimulations` and `recommendations`. The service derives results from active challenges, owned attempts and owned saved simulations. It does not store a separate score or progress document.

Current-catalog completion is solved active challenges divided by active challenges. Earned points sum one best persisted score per active challenge, capped at that challenge's current maximum. Lifetime attempts and accuracy include historical attempts for inactive challenges; accuracy is unavailable before any attempt, while completion is unavailable for an empty active catalog. Five module sections and Easy/Medium/Hard sections use the current catalog for available and solved counts. The activity feed combines recent attempts and explicitly saved simulations. Rule-based recommendations favor unfinished modules with lower completion, then easier unsolved questions; they do not infer ability. The dashboard refreshes on return or by request and preserves simulator links during an outage. See [student progress calculations](docs/STUDENT-PROGRESS.md) and the [Phase 27 checklist](docs/INTEGRATION-CHECKLIST.md).

## Automated tests

Run `node --test frontend/src/algorithms/diskInputs.test.js frontend/src/algorithms/diskScheduling.test.js frontend/src/algorithms/diskMetrics.test.js` from the repository root to check disk inputs, preview calculations, reference traces and 1,000 seeded workloads across all five policies.

Run all simulator, input, metrics and independent regression tests from the repository root. For Deadlock Avoidance validation, traces and the bounded exhaustive search, run `node --test frontend/src/algorithms/deadlockInputs.test.js frontend/src/algorithms/bankersAlgorithm.test.js frontend/src/algorithms/deadlockMetrics.test.js`. See the [core simulator QA report](docs/QA-REPORT.md) for Phase 20 verification and earlier stabilization checks.

```sh
node --test "frontend/src/algorithms/*.test.js"
```

## Contribution status and team

| Feature | Status and scope | Owner |
| --- | --- | --- |
| CPU Scheduling Simulator | Complete initial contribution. FCFS, SJF, SRTF, Round Robin and Priority | Syeda Mahnoor |
| Memory Allocation Simulator | Complete. First Fit, Best Fit and Worst Fit with visualization, playback, metrics and comparison | Syeda Addus Nizami |
| Page Replacement Simulator | Complete. FIFO, LRU and Optimal with frame history, playback, metrics and comparison | Syeda Addus Nizami |
| Deadlock Avoidance Simulator | Complete. Banker's safety analysis, interactive playback, resource accounting and evaluation history | Iraj Dilawar |
| Disk Scheduling Simulator | Complete. FCFS, SSTF, SCAN, C-SCAN and LOOK with visualization, playback, metrics and comparison | Iraj Dilawar |
| Interactive Learning and Challenge Mode | Public curated question bank, authenticated grading, feedback and attempt history | Kaneez Fatima |
| User Accounts and Saved Simulations | Authentication and saved simulations | Kaneez Fatima |
| Student Progress Dashboard | Implemented. Current-catalog completion, lifetime accuracy, activity and recommendations verified against Atlas | Kaneez Fatima |

Syeda Mahnoor also handles UI/UX, reusable frontend components and frontend integration. Kaneez Fatima also handles the backend API. All members share testing, debugging, documentation and the final presentation.

## Stack and structure

The frontend uses React with JSX, Vite, React Router, HTML, CSS, Tailwind CSS and native Fetch. Visualizations use SVG and CSS. The Node.js backend uses Express, Helmet, restricted CORS and Mongoose for MongoDB Atlas. All simulation work stays in the browser. The backend foundation includes schemas and readiness checks. Phase 27 verified Atlas integration using an authorized disposable database.

- `frontend/src/` contains routes, pages, shared components, styles, simulator algorithms and their tests.
- `backend/server.js` loads validated settings, connects to Atlas and manages HTTP startup and shutdown. Importing `backend/src/app.js` creates no listener or connection. See [Database design](docs/DATABASE-DESIGN.md) for models and input contracts.
- `docs/` contains the [contributor guide](docs/CONTRIBUTOR-GUIDE.md).

## Setup

Use Node.js 24 with npm and Git. From the repository root, install both projects.

```sh
npm --prefix frontend ci
npm --prefix backend ci
```

Start the backend and frontend in separate terminals from the repository root.

```sh
npm --prefix backend run dev
```

```sh
npm --prefix frontend run dev
```

Open http://localhost:5173. Open the workspace to see **API connected** when the backend responds. The health endpoint is http://localhost:3000/api/health and returns `{"status":"ok"}`. Use `npm --prefix backend start` to run the backend without watch mode.

## Student authentication

Use the same hostname for the browser and API, by default `http://localhost:5173` and `http://localhost:3000`. The landing page, workspace, public Challenge Mode and all simulators are public. Saved Simulations redirects guests to sign in and opens their personal library after authentication.

Express supports `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me` and `POST /api/auth/logout`. Registration uses asynchronous bcrypt at cost 12. Registration and login issue an HttpOnly SameSite=Lax cookie with a signed HS256 JWT. React Context restores sessions using credentialed Fetch. Sign out clears the cookie. A copied token can still work until expiry. Each IP gets 10 signup requests and 10 failed login attempts per 15 minutes in separate in-memory counters.

Development works without a local environment file. Without MongoDB or a signing key, registration and login return 503. To configure authentication, generate a private key locally with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`. Set `JWT_SECRET` to its 64 hexadecimal digits in `backend/.env`. Keep it private. `JWT_EXPIRES_IN` accepts 1h through 24h and defaults to 24h. See [authentication details](docs/AUTHENTICATION.md).

## Saved simulations and personal history

All five simulators support explicit saves before or during execution. The dashboard shows the three most recently updated records. Search the private library by title, filter by simulator or algorithm and sort by date or title. Pages contain 12 records by default. Opening a record restores validated version 1 inputs for local execution. Update edits the original, while save as new creates another record. Cards support rename and confirmed deletion. Only explicit saves appear in history.

The authenticated API supports POST and GET at `/api/simulations` and GET, PATCH and DELETE at `/api/simulations/:id`. Queries and writes are scoped to the authenticated student. No results, snapshots or tokens are stored in the record. Unavailable database services leave guest simulations operational. See [the API and storage guide](docs/SAVED-SIMULATIONS.md) for the contracts, ownership and testing. Phase 27 verified live ownership and persistence.

## MongoDB Atlas setup

The API indicator checks liveness only. Without a URI, development starts without attempting a connection. A failed initial connection also leaves development HTTP available. Fix access and restart after an initial failure. All simulators work offline from MongoDB.

1. Authorize your current public IP in Atlas Network Access. Create a database user with `readWrite` limited to `processlab` for documents and indexes. Keep TLS verification enabled.
2. Create `backend/.env` from `backend/.env.example` only if absent. Edit it privately. Percent-encode reserved characters in each credential. Keep secrets out of Git, frontend settings and logs.

```dotenv
PORT=3000
NODE_ENV=development
CLIENT_ORIGIN=http://localhost:5173
MONGODB_URI=mongodb+srv://USERNAME:PASSWORD@CLUSTER.mongodb.net/processlab?retryWrites=true&w=majority
MONGODB_TEST_URI=
JWT_SECRET=
JWT_EXPIRES_IN=24h
```

3. Restart with `npm --prefix backend run dev`. Node loads the file from the backend directory. The application explicitly selects `processlab`. Both MongoDB SRV and standard URIs require TLS. Use the illustrated minimal options. The port accepts 1 through 65535. For another port, set `VITE_API_URL` in `frontend/.env.local` to the matching API origin. Use exact comma-separated HTTP(S) origins for `CLIENT_ORIGIN` (legacy fallback `FRONTEND_ORIGIN`).
4. Check `GET http://localhost:3000/api/health/ready`. A successful ping returns HTTP 200 and `{"status":"ready","database":"connected"}`. Missing or unresponsive storage returns HTTP 503 and `{"status":"unavailable","database":"disconnected"}`. Check the active cluster, IP access, DNS, credentials, database permissions and certificate trust if unavailable.

Supported modes are development (default), test and production. Invalid settings fail startup. Production also requires a valid JWT secret, a URI, connection, ping and successful index setup before listening. The driver uses a five-second server selection timeout and readiness uses a two-second ping timeout. After disconnection, liveness remains independent. SIGINT and SIGTERM stop HTTP and disconnect Mongoose with a shutdown deadline.

### Separate live verification

Use this only with explicit Atlas test authorization. Generate a new name for each run with `node -e "console.log('processlab_test_'+require('node:crypto').randomBytes(8).toString('hex'))"`. Grant a dedicated test user readWrite only on that empty database. Set `MONGODB_TEST_URI` in the same backend file to the SRV URI with the generated name in place of `processlab` and dedicated credentials. Run `npm --prefix backend run test:integration`. Missing configuration skips the test. It never falls back to the application URI. It checks ping, indexes, persistence, projections, validation, references and repeated attempts, removes its own records and disconnects. Empty collections remain for manual review.

## Checks

```sh
node --test "frontend/src/algorithms/*.test.js" "frontend/src/auth/*.test.js" "frontend/src/saved/*.test.js" "frontend/src/challenges/*.test.js" "frontend/src/dashboard/*.test.js" "frontend/src/pages/*.test.js"
npm --prefix frontend run lint
npm --prefix frontend run build
node --check backend/server.js
npm --prefix backend test
npm --prefix backend run validate:challenges
npm --prefix frontend audit
npm --prefix backend audit
```

For live Atlas results, disposable database safety and restart evidence, see the [Phase 27 integration report](docs/INTEGRATION-REPORT.md).

For release preparation see the [deployment guide](docs/DEPLOYMENT.md), [API reference](docs/API.md), and [UI redesign handoff](docs/UI-REDESIGN-HANDOFF.md). The deployment configuration is prepared for Phase 28D.
