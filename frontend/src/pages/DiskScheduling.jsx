import { useState } from 'react'
import { diskExample, diskPreview, initialDiskInputs, usesDirection, validateDiskInputs } from '../algorithms/diskInputs.js'
import { simulateDisk } from '../algorithms/diskScheduling.js'
import DiskResults from '../components/simulation/DiskResults.jsx'
import Button from '../components/Button.jsx'
import PageHeader from '../components/PageHeader.jsx'
import AlgorithmSelector from '../components/simulation/AlgorithmSelector.jsx'
import EmptyState from '../components/simulation/EmptyState.jsx'
import FormField from '../components/simulation/FormField.jsx'
import MetricCard from '../components/simulation/MetricCard.jsx'
import SimulationControls from '../components/simulation/SimulationControls.jsx'
import SimulationPanel from '../components/simulation/SimulationPanel.jsx'
import { diskScheduling } from '../modules.js'

const descriptions = {
  FCFS: 'First Come, First Served follows the original request order.',
  SSTF: 'Shortest Seek Time First selects the pending request with the smallest absolute distance from the current head.',
  SCAN: 'The Elevator Algorithm serves requests along the way. When reversal is needed, the head reaches the physical boundary before turning back.',
  'C-SCAN': 'Circular SCAN serves in one direction. When necessary, it reaches the boundary, wraps to the opposite end without servicing requests and continues in the same direction.',
  LOOK: 'LOOK serves requests in the chosen direction and turns at the furthest pending request, avoiding unnecessary travel to the boundary.',
}

function TrackPreview({ requests, summary }) {
  const { head, maximum } = summary
  if (!requests || head === null) {
    return <EmptyState message="Enter a valid queue, cylinder range and head position to preview the disk." />
  }

  const { headPosition, ticks, markers, laneCount } = diskPreview(requests, head, maximum)
  return (
    <figure>
      <figcaption className="disk-legend">
        <span>Initial head at {head}</span>
        <span>Initial pending cylinders ({markers.length})</span>
      </figcaption>
      <div className="disk-track" style={{ '--lanes': laneCount }}>
        <span className="disk-head" aria-hidden="true" style={{ left: headPosition + '%' }} />
        {markers.map(({ cylinder, count, position, lane }) => {
          const label = 'Cylinder ' + cylinder + ' has ' + count + (count === 1 ? ' request' : ' requests')
          return <span key={cylinder} className="disk-marker" role="img" aria-label={label}
            title={label} style={{ left: position + '%', top: lane * 100 / laneCount + '%' }} />
        })}
        {ticks.map(({ cylinder, position }) => (
          <span key={'tick-' + cylinder} className="disk-tick" style={{ left: position + '%' }}>{cylinder}</span>
        ))}
      </div>
      <p className="field-help">Each mark represents one requested cylinder. Nearby marks use separate rows to keep their positions visible.
        The queue below lists every request in input order.</p>
      {markers.some(marker => marker.count > 1) && (
        <p className="field-help mt-2">Repeated cylinders (cylinder &times; requests) {markers.filter(marker => marker.count > 1)
          .map(marker => marker.cylinder + ' \u00d7 ' + marker.count).join(', ')}</p>
      )}
    </figure>
  )
}

export default function DiskScheduling() {
  const [config, setConfig] = useState(initialDiskInputs)
  const [result, setResult] = useState(null)
  const [checked, setChecked] = useState(false)
  const { algorithm, queue, maximum, head, direction } = config
  const directional = usesDirection(algorithm)
  const { errors, summary, requests, valid } = validateDiskInputs(config)

  function update(field, value) {
    replace({ ...config, [field]: value })
  }

  function replace(next) {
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
      </div>
      <form className="simulation-stack" noValidate onSubmit={event => {
        event.preventDefault()
        setChecked(true)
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
          <TrackPreview requests={requests} summary={summary} />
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
        {result ? <DiskResults result={result} /> : (
          <SimulationPanel title="Servicing order">
            <EmptyState message="Run simulation to see the servicing order, head path, movement events and final metrics." />
          </SimulationPanel>
        )}
        <SimulationPanel title="Head movement and playback"
          description="Phase 20 will add an animated head movement graph, playback speed controls, progressive request servicing and step metrics.">
          <SimulationControls disabled />
        </SimulationPanel>
        <SimulationPanel title="Algorithm comparison">
          <EmptyState message="Algorithm comparison is planned for Phase 20." />
        </SimulationPanel>
      </div>
    </div>
  )
}
