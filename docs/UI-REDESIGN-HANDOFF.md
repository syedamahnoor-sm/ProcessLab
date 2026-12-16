# UI redesign handoff

ProcessLab teaches undergraduate operating systems concepts through five interactive simulators, a curated challenge catalog and private learning history. Use the verified main branch as the starting point and create a separate `feat/ui-redesign` branch for the visual work. Layout, typography, colors, icons, diagrams, charts, navigation presentation and responsive composition are open to redesign.

| Route | Responsibility |
| --- | --- |
| `/` | Public landing and learning entry points |
| `/login`, `/register` | Authentication forms and safe return destinations |
| `/dashboard` | Guest workspace or personalized progress, recent activity and recommendations |
| `/simulators/cpu-scheduling`, `/simulators/memory-allocation`, `/simulators/page-replacement`, `/simulators/deadlock-avoidance`, `/simulators/disk-scheduling` | Guest-accessible simulation workspaces. An optional `saved` query restores an owned configuration |
| `/challenges`, `/challenges/:id` | Filterable public catalog and question workspace. Guests can draft answers |
| `/challenges/history` | Protected attempt history. The `attempt` query opens historical feedback |
| `/saved-simulations` | Protected searchable library with reopen, rename and delete |
| Unmatched paths | Not-found recovery |

`App.jsx` defines routing and focus movement. `AppLayout` provides the workspace shell, sidebar and mobile controls. `Button`, `Card`, and the shared components under `components/simulation/` provide the current building blocks. The five simulator pages own editable inputs and execution results. Their playback components own timer and step transitions. Keep pause, previous and next, speed, replay, reset, validation, examples, metric views and comparisons where offered. Keep timer cleanup and input-change invalidation intact. Animation should respect reduced motion.

Use the current JSX as presentation reference. Treat `algorithms/`, input validation, `shared/simulationValidation.mjs`, auth, API request modules, saved configuration serializers and backend modules as functional contracts. `auth/AuthProvider.jsx` owns session restoration and account transitions. `ProtectedRoute` preserves a safe return destination. API modules under `auth/`, `saved/`, `challenges/` and `dashboard/` use centralized API origin selection and credentialed Fetch. Preserve request cancellation, identity-scoped private data, unavailable and retry states, and role-based announcements.

`SavedWorkspace`, `SaveSimulation`, `Library` and `RecordDialog` handle restoration and mutation. Preserve the configuration allowlists, unsaved-edit confirmation, save versus update semantics, and ownership/error handling. `ChallengeWorkspace` displays public configuration and collects four answer types. Server scoring, idempotent submission and historical feedback must remain authoritative. `StudentProgress` displays current-catalog points separately from lifetime accuracy. Keep empty denominators unavailable and preserve dashboard links to owned records.

Styles currently combine Tailwind CSS, shared design tokens in `styles/index.css`, feature CSS and SVG/CSS visualizations. Dense tables and control rows need deliberate narrow-screen treatment. Keep semantic headings, keyboard controls, focus management, dialog focus, input labels, live status, chart text alternatives and reduced motion. Test at 320, 390, 768, 1024, 1440 and 1920 pixels, allowing internal scroll for wide charts and tables.

After redesign, rerun all automated tests, lint, build, 51 challenge validations and 17 saved round trips. Browser-check each simulator, deep links, back/forward, guest redirects, session restoration, account switching, saving and restoring inputs, four answer types, feedback, attempt history and progress. Use the existing integration evidence and the documented disposable database policy for any new live writes. See [API reference](API.md) and [deployment guide](DEPLOYMENT.md).
