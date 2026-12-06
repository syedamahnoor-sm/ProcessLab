# ProcessLab

ProcessLab is an interactive, full-stack operating system learning platform for an undergraduate Web Engineering semester project at Lahore Garrison University. Its objectives are to help students understand OS algorithms, compare their behavior through visualizations, and practice applying them.

## Current status

Phase 7 adds final CPU Scheduling metrics and comparison. The interactive Gantt chart, ready queue, process status and playback controls still follow scheduling events. Final metrics stay fixed during playback. The other simulators are planned, and the workspace still checks the Express `GET /api/health` endpoint.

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

Run the scheduling and metrics tests from the repository root.

```sh
node --test frontend/src/algorithms/cpuScheduling.test.js frontend/src/algorithms/cpuMetrics.test.js
```

## Planned features and team

| Feature | Planned algorithms or scope | Owner |
| --- | --- | --- |
| CPU Scheduling Simulator | FCFS, SJF, SRTF, Round Robin and Priority | Syeda Mahnoor |
| Memory Allocation Simulator | First Fit, Best Fit and Worst Fit | Syeda Addus Nizami |
| Page Replacement Simulator | FIFO, LRU and Optimal | Syeda Addus Nizami |
| Deadlock Avoidance Simulator | Banker's Algorithm | Iraj Dilawar |
| Disk Scheduling Simulator | FCFS, SSTF, SCAN, C-SCAN and LOOK | Iraj Dilawar |
| Interactive Learning and Challenge Mode | Learning activities and practice challenges | Kaneez Fatima |
| User Accounts and Saved Simulations | Authentication and saved simulations | Kaneez Fatima |
| Student Progress Dashboard | Activity and progress tracking | Kaneez Fatima |

Syeda Mahnoor also handles UI/UX, reusable frontend components and frontend integration. Kaneez Fatima also handles the backend API. All members share testing, debugging, documentation and the final presentation.

## Stack and structure

The frontend uses React with JSX, Vite, React Router, HTML, CSS, Tailwind CSS and native Fetch. The backend uses Node.js and Express. MongoDB with Mongoose, Recharts and custom CSS visualizations are planned for later phases. The project uses plain JavaScript, Git and GitHub.

- `frontend/` contains the Vite application, with JSX and CSS in `src/`.
- `backend/` contains the Express server and an environment configuration example.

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
