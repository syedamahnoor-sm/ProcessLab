# ProcessLab

ProcessLab is an interactive, full-stack operating system learning platform for an undergraduate Web Engineering semester project at Lahore Garrison University. Its objectives are to help students understand OS algorithms, compare their behavior through visualizations, and practice applying them.

## Current status

Phase 4 adds reusable simulator components and a CPU Scheduling input workspace. Choose an algorithm, configure processes, load sample inputs, and check the required fields. CPU scheduling execution, visualization, and results are planned for Phase 5. The other simulator and practice pages introduce planned features. The workspace header continues to check the Express `GET /api/health` endpoint.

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
