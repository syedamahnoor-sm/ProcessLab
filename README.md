# ProcessLab

ProcessLab is an interactive, full-stack operating system learning platform for an undergraduate Web Engineering semester project at Lahore Garrison University. Its objectives are to help students understand OS algorithms, compare their behavior through visualizations, and practice applying them.

## Current status

The public landing page, learning workspace, shared navigation, and CPU Scheduling simulator are ready for contributor handover. CPU Scheduling supports all five algorithms, interactive Gantt playback, ready queue and process status snapshots, final metrics, and workload comparison. Express provides the health endpoint used by the workspace. Memory Allocation runs three algorithms in the browser and reports process decisions and final block states. The remaining simulator routes are page foundations.

## Frontend routes

| Route | Page |
| --- | --- |
| `/` | Public landing page |
| `/dashboard` | Learning workspace |
| `/simulators/cpu-scheduling` | CPU Scheduling |
| `/simulators/memory-allocation` | Memory Allocation |
| `/simulators/page-replacement` | Page Replacement |
| `/simulators/deadlock-avoidance` | Deadlock Avoidance |
| `/simulators/disk-scheduling` | Disk Scheduling |
| `/challenges` | Challenge Mode |
| `/saved-simulations` | Saved Simulations |

Unknown URLs show a page with a link back to the workspace.

## CPU Scheduling conventions

- FCFS, SJF and Priority Scheduling run the selected process to completion. SJF chooses the shortest burst among ready processes. In Priority Scheduling, smaller numbers mean higher priority.
- SRTF preempts only when a newly arrived process has a strictly shorter remaining time. Ties use arrival time and then original input order, as do ties in the non-preemptive algorithms.
- Round Robin takes jobs from a FIFO queue. Arrivals during a slice and at its exact end join the queue before the unfinished running job is requeued.
- Timeline intervals use an inclusive start and exclusive end. Idle periods appear as `IDLE`.
- The simulator accepts up to 50 processes, with integer arrival, burst, priority and quantum values no greater than 1,000,000. Round Robin is limited to 2,000 slices to bound browser memory usage.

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

The results show the decision and remaining space immediately after each placement. The final block table lists assigned processes in allocation order, capacity, used space and free space. Editing the configuration clears the results. Phase 11 will add memory visualization, interactive playback, performance metrics and algorithm comparison.

- Add, edit or remove rows. IDs are automatic and unique within each list.
- Use **Check inputs** with 1 to 50 blocks and 1 to 50 processes. Enter whole numbers from 1 to 1,000,000 KB. A request may exceed every block and total demand may exceed capacity. Incomplete or invalid lists show an unavailable total.
- **Load example** keeps the selected algorithm and replaces both lists with blocks of 100, 500, 200, 300 and 600 KB (1,700 KB total) and requests of 212, 417, 112 and 426 KB (1,167 KB total).
- **Reset inputs** restores First Fit and blank rows B1 and P1.

## Automated tests

Run all scheduling, metrics, memory input and allocation tests from the repository root.

```sh
node --test "frontend/src/algorithms/*.test.js"
```

## Contribution status and team

| Feature | Status and scope | Owner |
| --- | --- | --- |
| CPU Scheduling Simulator | Complete initial contribution. FCFS, SJF, SRTF, Round Robin and Priority | Syeda Mahnoor |
| Memory Allocation Simulator | First Fit, Best Fit and Worst Fit execution with results and final block states | Syeda Addus Nizami |
| Page Replacement Simulator | Planned. FIFO, LRU and Optimal | Syeda Addus Nizami |
| Deadlock Avoidance Simulator | Planned. Banker's Algorithm | Iraj Dilawar |
| Disk Scheduling Simulator | Planned. FCFS, SSTF, SCAN, C-SCAN and LOOK | Iraj Dilawar |
| Interactive Learning and Challenge Mode | Planned. Learning activities and practice challenges | Kaneez Fatima |
| User Accounts and Saved Simulations | Planned. Authentication and saved simulations | Kaneez Fatima |
| Student Progress Dashboard | Planned. Activity and progress tracking | Kaneez Fatima |

Syeda Mahnoor also handles UI/UX, reusable frontend components and frontend integration. Kaneez Fatima also handles the backend API. All members share testing, debugging, documentation and the final presentation.

## Stack and structure

The frontend uses React with JSX, Vite, React Router, HTML, CSS, Tailwind CSS and native Fetch. The backend uses Node.js and Express. MongoDB with Mongoose, Recharts and custom CSS visualizations are planned for later phases. The project uses plain JavaScript, Git, GitHub, and the Node.js built-in test runner.

- `frontend/src/` contains routes, pages, shared components, styles, CPU and memory algorithms, and their tests.
- `backend/` contains the Express health server and `.env.example`.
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

Open http://localhost:5173. Open the workspace to see **API connected** when the backend responds. The health endpoint is http://127.0.0.1:3000/api/health and returns `{"status":"ok"}`. Use `npm --prefix backend start` to run the backend without watch mode.

For custom settings, copy `backend/.env.example` to `backend/.env`. If you change the API port, set `VITE_API_URL` in `frontend/.env.local` to the matching API origin. Set `FRONTEND_ORIGIN` in the backend environment to the exact origin you open in your browser.

## Checks

```sh
npm --prefix frontend run lint
npm --prefix frontend run build
node --check backend/server.js
```
