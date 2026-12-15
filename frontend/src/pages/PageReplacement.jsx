import { useState } from 'react'
import SaveSimulation from '../saved/SaveSimulation.jsx'
import Button from '../components/Button.jsx'
import PageHeader from '../components/PageHeader.jsx'
import AlgorithmSelector from '../components/simulation/AlgorithmSelector.jsx'
import EmptyState from '../components/simulation/EmptyState.jsx'
import FormField from '../components/simulation/FormField.jsx'
import MetricCard from '../components/simulation/MetricCard.jsx'
import ResultsTable from '../components/simulation/ResultsTable.jsx'
import PagePlayback from '../components/simulation/PagePlayback.jsx'
import PagePerformance from '../components/simulation/PagePerformance.jsx'
import PageComparison from '../components/simulation/PageComparison.jsx'
import SimulationPanel from '../components/simulation/SimulationPanel.jsx'
import { parsePageInputs } from '../algorithms/pageInputs.js'
import { simulatePages } from '../algorithms/pageReplacement.js'
import { pageReplacement } from '../modules.js'

const descriptions = {
  FIFO: 'First In, First Out replaces the page loaded earliest. Hits do not change the load order.',
  LRU: 'Least Recently Used replaces the page whose most recent access was earliest. Every hit updates recency.',
  Optimal: 'Optimal Page Replacement evicts a page never used again, or the one needed farthest in the future. It requires future knowledge, so it is a theoretical benchmark.',
}

const initial = { algorithm: 'FIFO', text: '', frames: '3' }
const example = '7, 0, 1, 2, 0, 3, 0, 4, 2, 3, 0, 3, 2'
const columns = [
  { key: 'id', label: 'Reference' },
  { key: 'page', label: 'Page' },
  { key: 'contents', label: 'Frames after' },
  { key: 'status', label: 'Outcome' },
  { key: 'frame', label: 'Affected frame' },
  { key: 'evicted', label: 'Evicted page' },
  { key: 'explanation', label: 'Decision' },
]

function PageResults({ result }) {
  const rows = result.decisions.map(decision => ({
    id: decision.index + 1,
    page: decision.page,
    contents: decision.after.map(page => page ?? 'Empty').join(' | '),
    status: decision.hit ? 'Hit' : decision.replaced ? 'Fault (replacement)' : 'Fault (empty frame)',
    frame: 'Frame ' + (decision.frameIndex + 1),
    evicted: decision.evicted ?? 'None',
    explanation: decision.explanation,
  }))

  return (
    <>
      <PagePerformance result={result} />
      <SimulationPanel title="Final memory frames">
        <dl className="grid gap-3 grid-cols-[repeat(auto-fit,minmax(min(100%,8rem),1fr))]">
          {result.finalFrames.map((page, index) => (
            <MetricCard key={index} label={'Frame ' + (index + 1)} value={page === null ? 'Empty' : 'Page ' + page} />
          ))}
        </dl>
      </SimulationPanel>
      <SimulationPanel title="Reference decisions"
        description="Read frame contents from Frame 1 onward. Empty means no page is loaded.">
        <p className="field-help mb-2 xl:hidden">Scroll the table sideways for evicted pages and decision explanations.</p>
        <div className="[&_table]:min-w-[48rem] [&_td:nth-child(3)]:min-w-28">
          <ResultsTable caption="Page reference decisions" columns={columns} rows={rows} />
        </div>
      </SimulationPanel>
    </>
  )
}

export default function PageReplacement({ saved, restored }) {
  const [config, setConfig] = useState(restored ?? initial)
  const [checked, setChecked] = useState(false)
  const [result, setResult] = useState(null)
  const [runNumber, setRunNumber] = useState(0)
  const [workloadVersion, setWorkloadVersion] = useState(0)
  const { algorithm, text, frames } = config
  const { references, frameCount, errors } = parsePageInputs(algorithm, text, frames)
  const invalid = Object.values(errors).some(Boolean)

  function update(changes, clearErrors = false) {
    setResult(null)
    if ('text' in changes || 'frames' in changes) setWorkloadVersion(version => version + 1)
    setConfig({ ...config, ...changes })
    if (clearErrors) setChecked(false)
  }

  function run(event) {
    event.preventDefault()
    setChecked(true)
    if (invalid) return
    setResult(simulatePages(algorithm, references, frameCount))
    setRunNumber(number => number + 1)
  }

  return (
    <div className="max-w-[65rem]">
      <Button to="/dashboard" className="button-secondary">Back to workspace</Button>
      <div className="mt-6">
        <PageHeader title={pageReplacement.title}>
          Virtual memory divides a program's address space into pages. Physical memory holds pages in slots called frames.
          A request is a hit if its page is present and a fault if it is missing.
          On a fault, the operating system loads the page into an empty frame or replaces a resident page if all frames are full.
        </PageHeader>
        <SaveSimulation module="page-replacement" saved={saved} inputs={config} />
      </div>
      <a className="text-link inline-block mb-4" href="#algorithm-comparison">Go to algorithm comparison</a>
      <form className="simulation-stack" noValidate onSubmit={run}>
        <SimulationPanel title="Configuration" description="Each run starts with empty frames and follows your reference order.">
          <div className="grid gap-4">
            <div className="simulation-fields">
              <AlgorithmSelector options={pageReplacement.algorithms} value={algorithm}
                onChange={value => update({ algorithm: value })} description={descriptions[algorithm]} />
              <FormField label="Memory frames" helper="Choose 1 to 10 frames." error={checked && errors.frames}>
                <input required inputMode="numeric" value={frames} onChange={event => update({ frames: event.target.value })} />
              </FormField>
            </div>
            <FormField label="Page reference string" error={checked && errors.references}
              helper="Enter 1 to 100 whole numbers from 0 to 9999, separated by commas or whitespace. Repeated pages are allowed.">
              <textarea className="w-full min-w-0 resize-y" rows={3} required spellCheck={false}
                placeholder="7, 0, 1, 2, 0, 3" value={text} onChange={event => update({ text: event.target.value })} />
            </FormField>
            <div className="simulation-actions">
              <Button className="button-secondary" onClick={() => update({ text: example, frames: '3' }, true)}>Load example</Button>
              <Button className="button-secondary" onClick={() => update(initial, true)}>Reset inputs</Button>
            </div>
          </div>
        </SimulationPanel>
        <SimulationPanel title="Input summary">
          <dl className="simulation-metrics">
            <MetricCard label="Total references" value={errors.references ? null : references.length} />
            <MetricCard label="Unique pages" value={errors.references ? null : new Set(references).size} />
            <MetricCard label="Memory frames" value={errors.frames ? null : frameCount} />
          </dl>
          <div className="simulation-actions">
            <Button className="button-secondary" onClick={() => setChecked(true)}>Check inputs</Button>
            <Button type="submit">Run simulation</Button>
          </div>
          <p role="status" className="validation-status" data-invalid={checked && invalid}>
            {checked && (errors.algorithm || (invalid ? 'Review the highlighted input errors.'
              : result ? algorithm + ' completed. Review the results below.' : 'Inputs are valid.'))}
          </p>
        </SimulationPanel>
      </form>
      <div className="simulation-stack mt-5">
        {result ? (
          <>
            <PagePlayback key={runNumber} result={result} />
            <PageResults result={result} />
          </>
        ) : (
          <SimulationPanel title="Simulation results">
            <EmptyState message="Run a simulation to see hits, faults, replacements, final frames and each reference decision." />
          </SimulationPanel>
        )}
        <div id="algorithm-comparison" className="min-w-0" tabIndex={-1}>
          <PageComparison key={workloadVersion} references={references} frameCount={frameCount}
            invalid={invalid} onCheck={() => setChecked(true)} />
        </div>
      </div>
    </div>
  )
}
