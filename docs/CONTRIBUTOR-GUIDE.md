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
| `SimulationControls`, `StepExplanation` | Controls take a one-based `currentStep`, `totalSteps`, `playing`, `speed`, and available action callbacks. The explanation takes `step`, `explanation`, and optional `details`. |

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

## Validate and contribute

Install from the lockfiles and start both projects using the [README](../README.md). From the repository root, run:

```sh
node --test "frontend/src/algorithms/*.test.js"
npm --prefix frontend run lint
npm --prefix frontend run build
node --check backend/server.js
```

Smoke-test your route, keyboard controls, and narrow layouts. Verify shared navigation and an existing simulator if you change shared code. Start from current `main`, work on a short-lived branch for your assigned change, and open a focused pull request with the checks you ran. Keep local environment values and review screenshots outside commits. Coordinate changes to shared files with the team.
