import { useState } from 'react'
import { diskExample, initialDiskInputs, usesDirection, validateDiskInputs } from '../algorithms/diskInputs.js'
import { simulateDisk } from '../algorithms/diskScheduling.js'
import DiskPlayback from '../components/simulation/DiskPlayback.jsx'
import DiskTrack from '../components/simulation/DiskTrack.jsx'
import DiskComparison from '../components/simulation/DiskComparison.jsx'
import SaveSimulation from '../saved/SaveSimulation.jsx'
import Button from '../components/Button.jsx'
import Icon from '../components/Icon.jsx'
import AlgorithmSelector from '../components/simulation/AlgorithmSelector.jsx'
import EmptyState from '../components/simulation/EmptyState.jsx'
import FormField from '../components/simulation/FormField.jsx'
import SimulationPanel from '../components/simulation/SimulationPanel.jsx'
import Workspace, { SimulatorHeader } from '../components/simulation/Workspace.jsx'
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
    <div className="simulator-page">
      <SimulatorHeader module={diskScheduling}
        save={<SaveSimulation module="disk-scheduling" saved={saved} inputs={config} />}>
        A mechanical hard drive moves its head between numbered track positions called cylinders.
        Disk scheduling chooses the order for servicing pending requests. Less head movement can reduce mechanical seeking overhead.
      </SimulatorHeader>
      <Workspace config={
        <form className="simulation-stack" noValidate onSubmit={event => {
          event.preventDefault()
          setChecked(true)
          setRunNumber(number => number + 1)
          setResult(valid ? simulateDisk(config) : null)
        }}>
          <SimulationPanel title="Configuration"
            description="One head moves between cylinder zero and the maximum cylinder. All requests are present at the start. Seek distance counts cylinders moved. Timing in milliseconds, rotation, data transfer and SSD performance are outside this model.">
            <div className="grid gap-4">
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
              <div className="simulation-fields simulation-fields-pair">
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
                <Button className="button-secondary button-sm" onClick={() => replace(diskExample(algorithm))}>Load example</Button>
                <Button className="button-ghost button-sm" onClick={() => replace(initialDiskInputs())}>Reset inputs</Button>
              </div>
            </div>
          </SimulationPanel>
          <div className="run-bar">
            <Button className="button-secondary" onClick={() => setChecked(true)}>Check inputs</Button>
            <Button type="submit" className="button-accent run-button"><Icon name="play" size={16} />Run simulation</Button>
            <p className="validation-status" role="status" data-invalid={checked && !valid}>
              {result ? algorithm + ' completed. Results follow the configuration summary.' : checked && (valid ? 'Configuration is valid and ready for simulation.' : errors.algorithm || 'Review the highlighted input errors.')}
            </p>
          </div>
        </form>
      }>
        <SimulationPanel title="Static disk preview" variant={result ? undefined : 'stage'}>
          <DiskTrack requests={requests} head={summary.head} maximum={summary.maximum} />
          <h3 className="kicker mt-4 mb-2">Original pending requests</h3>
          {requests ? (
            <ol className="disk-queue">
              {requests.map(request => <li key={request.id}><strong>{request.id}</strong> <span className="num">{request.cylinder}</span></li>)}
            </ol>
          ) : <EmptyState message="A valid queue and cylinder range will show the pending requests here." />}
        </SimulationPanel>
        <details className="simulation-details" open={!result}>
          <summary>Configuration summary</summary>
          <dl className="metric-strip mt-3">
            {[
              ['Algorithm', summary.algorithm], ['Pending requests', summary.count], ['Unique requested cylinders', summary.unique],
              ['Minimum cylinder', summary.minimum], ['Maximum cylinder', summary.maximum], ['Total cylinders', summary.total],
              ['Initial head', summary.head], ['Initial direction', directional ? summary.direction : 'Not used'],
              ['Lowest request', summary.lowest], ['Highest request', summary.highest], ['Below head', summary.below],
              ['At head', summary.at], ['Above head', summary.above],
            ].map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value ?? 'Unavailable'}</dd></div>)}
          </dl>
        </details>
        {result ? <DiskPlayback key={runNumber} result={result} /> : (
          <SimulationPanel title="Servicing order">
            <EmptyState message="Run simulation to explore head movement, play each event and inspect final metrics." />
          </SimulationPanel>
        )}
        <div className="scroll-target" id="algorithm-comparison" tabIndex={-1}>
          <DiskComparison key={workload} config={config} onCheck={() => setChecked(true)} />
        </div>
      </Workspace>
    </div>
  )
}
