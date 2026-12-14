# ProcessLab Phase 14 QA report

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

Deadlock Avoidance, Disk Scheduling, accounts, persistence, challenges and student progress remain outside this milestone.
