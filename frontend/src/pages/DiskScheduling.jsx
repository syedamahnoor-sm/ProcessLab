import { useState } from 'react'
import { diskExample, initialDiskInputs, usesDirection, validateDiskInputs } from '../algorithms/diskInputs.js'
import { simulateDisk } from '../algorithms/diskScheduling.js'
import DiskPlayback from '../components/simulation/DiskPlayback.jsx'
import DiskTrack from '../components/simulation/DiskTrack.jsx'
import DiskComparison from '../components/simulation/DiskComparison.jsx'
import SaveSimulation from '../saved/SaveSimulation.jsx'
import Button from '../components/Button.jsx'
import PageHeader from '../components/PageHeader.jsx'
import AlgorithmSelector from '../components/simulation/AlgorithmSelector.jsx'
import EmptyState from '../components/simulation/EmptyState.jsx'
import FormField from '../components/simulation/FormField.jsx'
import MetricCard from '../components/simulation/MetricCard.jsx'
import SimulationPanel from '../components/simulation/SimulationPanel.jsx'
import { diskScheduling } from '../modules.js'

const descriptions = {
  FCFS: 'First Come, First Served follows the original request order.',
  SSTF: 'Shortest Seek Time First selects the pending request with the smallest absolute distance from the current head.',
  SCAN: 'The Elevator Algorithm serves requests along the way. When reversal is needed, the head reaches the physical boundary before turning back.',
  'C-SCAN': 'Circular SCAN serves in one direction. When necessary, it reaches the boundary, wraps to the opposite end without servicing requests and continues in the same direction.',
  LOOK: 'LOOK serves requests in the chosen direction and turns at the furthest pending request, avoiding unnecessary travel to the boundary.',
}

export default function DiskScheduling({ saved, restored }) {
  const [config, setConfig] = useState(restored ?? initialDiskInputs)
  const [runNumber, setRunNumber] = useState(0)
  const [workload, setWorkload] = useState(0)
  const [result, setResult] = useState(null)
  const [checked, setChecked] = useState(false)
  const { algorithm, queue, maximum, head, direction } = config
  const directional = usesDirection(algorithm)
  const { errors, summary, requests, valid } = validateDiskInputs(config)

  function update(field, value) {
    replace({ ...config, [field]: value }, field !== 'algorithm')
  }

  function replace(next, changed = true) {
    if (changed) setWorkload(number => number + 1)
    setResult(null)
    setConfig(next)
    setChecked(false)
  }

  return (
    <div className="max-w-[65rem]">
      <Button to="/dashboard" className="button-secondary">Back to workspace</Button>
      <div className="mt-6">
        <PageHeader title={diskScheduling.title}>
          A mechanical hard drive moves its head between numbered track positions called cylinders.
          Disk scheduling chooses the order for servicing pending requests. Less head movement can reduce mechanical seeking overhead.
        </PageHeader>
        <SaveSimulation module="disk-scheduling" saved={saved} inputs={config} />
      </div>
      <a className="text-link inline-block mb-4" href="#algorithm-comparison">Go to algorithm comparison</a>
      <form className="simulation-stack" noValidate onSubmit={event => {
        event.preventDefault()
        setChecked(true)
        setRunNumber(number => number + 1)
        setResult(valid ? simulateDisk(config) : null)
      }}>
        <SimulationPanel title="Configuration"
          description="One head moves between cylinder zero and the maximum cylinder. All requests are present at the start. Seek distance counts cylinders moved. Timing in milliseconds, rotation, data transfer and SSD performance are outside this model.">
          <div className="grid gap-4">
            <div className="simulation-fields">
              <AlgorithmSelector options={diskScheduling.algorithms} value={algorithm}
                description={descriptions[algorithm]} onChange={value => update('algorithm', value)} />
              <FormField label="Initial direction" error={errors.direction}
                helper={directional ? 'Left moves toward lower cylinder numbers. Right moves toward higher ones.' : algorithm + ' chooses requests without a starting direction.'}>
                <select disabled={!directional} required={directional} value={direction}
                  onChange={event => update('direction', event.target.value)}>
                  <option value="left">Left / Lower</option>
                  <option value="right">Right / Higher</option>
                </select>
              </FormField>
              <FormField label="Maximum cylinder" helper="Last cylinder number, from 1 to 1,000,000." error={errors.maximum}>
                <input inputMode="numeric" required value={maximum} onChange={event => update('maximum', event.target.value)} />
              </FormField>
              <FormField label="Initial head position" helper="Start anywhere from zero through the maximum cylinder." error={errors.head}>
                <input inputMode="numeric" required value={head} onChange={event => update('head', event.target.value)} />
              </FormField>
            </div>
            <FormField label="Disk request queue" error={(checked || queue.length > 0) && errors.queue}
              helper="Enter 1 to 100 whole cylinder numbers within the range. Separate with commas, spaces or line breaks. Repeated numbers are separate requests.">
              <textarea className="w-full min-w-0 resize-y" rows={3} required spellCheck={false}
                value={queue} onChange={event => update('queue', event.target.value)} />
            </FormField>
            <div className="simulation-actions">
              <Button className="button-secondary" onClick={() => replace(diskExample(algorithm))}>Load example</Button>
              <Button className="button-secondary" onClick={() => replace(initialDiskInputs())}>Reset inputs</Button>
              <Button className="button-secondary" onClick={() => setChecked(true)}>Check inputs</Button>
              <Button type="submit">Run simulation</Button>
            </div>
          </div>
          <p className="validation-status" role="status" data-invalid={checked && !valid}>
            {result ? algorithm + ' completed. Results follow the configuration summary.' : checked && (valid ? 'Configuration is valid and ready for simulation.' : errors.algorithm || 'Review the highlighted input errors.')}
          </p>
        </SimulationPanel>
      </form>
      <div className="simulation-stack mt-5">
        <SimulationPanel title="Static disk preview">
          <DiskTrack requests={requests} head={summary.head} maximum={summary.maximum} />
          <h3 className="font-semibold mt-4 mb-2">Original pending requests</h3>
          {requests ? (
            <ol className="disk-queue">
              {requests.map(request => <li key={request.id}><strong>{request.id}</strong> {request.cylinder}</li>)}
            </ol>
          ) : <EmptyState message="A valid queue and cylinder range will show the pending requests here." />}
        </SimulationPanel>
        <SimulationPanel title="Configuration summary">
          <dl className="simulation-metrics">
            <MetricCard label="Algorithm" value={summary.algorithm} />
            <MetricCard label="Pending requests" value={summary.count} />
            <MetricCard label="Unique requested cylinders" value={summary.unique} />
            <MetricCard label="Minimum cylinder" value={summary.minimum} />
            <MetricCard label="Maximum cylinder" value={summary.maximum} />
            <MetricCard label="Total cylinders" value={summary.total} />
            <MetricCard label="Initial head" value={summary.head} />
            <MetricCard label="Initial direction" value={directional ? summary.direction : 'Not used'} />
            <MetricCard label="Lowest request" value={summary.lowest} />
            <MetricCard label="Highest request" value={summary.highest} />
            <MetricCard label="Below head" value={summary.below} />
            <MetricCard label="At head" value={summary.at} />
            <MetricCard label="Above head" value={summary.above} />
          </dl>
        </SimulationPanel>
        {result ? <DiskPlayback key={runNumber} result={result} /> : (
          <SimulationPanel title="Servicing order">
            <EmptyState message="Run simulation to explore head movement, play each event and inspect final metrics." />
          </SimulationPanel>
        )}
        <div className="min-w-0" id="algorithm-comparison">
          <DiskComparison key={workload} config={config} onCheck={() => setChecked(true)} />
        </div>
      </div>
    </div>
  )
}
