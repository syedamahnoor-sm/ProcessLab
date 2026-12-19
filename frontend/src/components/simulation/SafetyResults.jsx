import { deadlockMetrics } from '../../algorithms/deadlockMetrics.js'
import Icon from '../Icon.jsx'
import MetricCard from './MetricCard.jsx'
import ResultsTable from './ResultsTable.jsx'
import SimulationPanel from './SimulationPanel.jsx'

const evaluationColumns = [
  { key: 'link', label: 'Evaluation' },
  { key: 'pass', label: 'Pass' },
  { key: 'processId', label: 'Process' },
  { key: 'need', label: 'Need' },
  { key: 'workBefore', label: 'Work before' },
  { key: 'status', label: 'Eligibility' },
  { key: 'released', label: 'Released' },
  { key: 'workAfter', label: 'Work after' },
  { key: 'explanation', label: 'Decision' },
]

const processColumns = [
  { key: 'id', label: 'Process' },
  { key: 'allocation', label: 'Allocation' },
  { key: 'maximum', label: 'Maximum' },
  { key: 'need', label: 'Need' },
  { key: 'finish', label: 'Finish' },
  { key: 'order', label: 'Completion order' },
  { key: 'gaps', label: 'Final shortfalls' },
]

const resourceColumns = [
  { key: 'id', label: 'Resource' },
  { key: 'available', label: 'Original Available' },
  { key: 'allocated', label: 'Original allocated' },
  { key: 'total', label: 'Capacity' },
  { key: 'released', label: 'Released' },
  { key: 'work', label: 'Final Work' },
  { key: 'held', label: 'Held by unfinished processes' },
]

function vector(values) {
  return '[' + values.join(', ') + ']'
}

function describeGap({ resource, required, available, shortfall }) {
  return resource + ' needs ' + required + ', Work has ' + available + ' (short by ' + shortfall + ').'
}

export default function SafetyResults({ result, step, onSelect }) {
  const metrics = deadlockMetrics(result)
  const { safe, completionSequence, processIds, unfinished } = result
  const evaluations = result.evaluations.map(row => ({
    ...row, id: row.evaluation,
    link: <button type="button" className="text-link" aria-current={step === row.step ? 'step' : undefined}
      onClick={() => onSelect(row.step)}>
      {step === row.step ? 'Current ' : 'View '}{row.evaluation}
    </button>,
    need: vector(row.need), workBefore: vector(row.workBefore), workAfter: vector(row.workAfter),
    status: row.eligible ? 'Eligible' : 'Deferred',
    released: row.released ? vector(row.released) : 'None',
    explanation: row.eligible ? row.explanation : row.shortfalls.map(describeGap).join(' '),
  }))
  const processes = processIds.map((id, i) => {
    const pending = unfinished.find(row => row.processId === id)
    return {
      id, allocation: vector(result.allocation[i]), maximum: vector(result.maximum[i]),
      need: vector(result.need[i]), finish: String(result.finalFinish[i]),
      order: pending ? 'Unfinished' : completionSequence.indexOf(id) + 1,
      gaps: pending ? pending.shortfalls.map(describeGap).join(' ') : 'None',
    }
  })

  return (
    <>
      <SimulationPanel title={safe ? 'Final result: Safe system state' : 'Final result: Unsafe system state'} description={result.explanation}>
        <div className="outcome-banner" data-safe={safe}>
          <Icon name={safe ? 'check' : 'alert'} size={22} />
          <div>
            <strong>{safe ? 'Safe: every process can finish in some order' : 'Unsafe: completion cannot be guaranteed'}</strong>
            <p>{safe ? 'A safe sequence exists for the declared maximum claims.' : 'No complete safe sequence exists for the declared claims. This does not mean a deadlock has already occurred.'}</p>
          </div>
        </div>
        <dl className="simulation-metrics">
          <MetricCard label="Total processes" value={processIds.length} />
          <MetricCard label="Completed" value={completionSequence.length} />
          <MetricCard label="Unfinished" value={unfinished.length} />
          <MetricCard label="Total evaluations" value={metrics.evaluations} />
          <MetricCard label="Successful / deferred" value={metrics.successful + ' / ' + metrics.deferred} />
          <MetricCard label="Total passes" value={metrics.pass} />
        </dl>
        <h3 className="kicker mt-4">{safe ? 'Complete safe sequence' : 'Partial completion sequence'}</h3>
        <ol className="sequence-line sequence-final" aria-label={safe ? 'Complete safe sequence' : 'Partial completion sequence'}>
          {completionSequence.length ? completionSequence.map(id => <li key={id}>{id}</li>) : <li className="sequence-empty">No processes completed</li>}
        </ol>
        {unfinished.length > 0 && <p>Unfinished processes include {unfinished.map(row => row.processId).join(', ')}.</p>}
        <p className="card-copy">Final Work ({result.resourceIds.join(', ')}) {vector(result.finalWork)}</p>
        <p className="card-copy">Final Finish (process order) {vector(result.finalFinish)}</p>
      </SimulationPanel>
      <SimulationPanel title="Complete evaluation history"
        description="Work starts as a temporary copy of Available. Every Need must fit within Work. A deferred process can qualify on a later pass. Borrowed Need is returned at completion, so Work grows by the original Allocation.">
        <p className="field-help mb-2">Select an evaluation to pause and inspect it. Vectors follow resource order {result.resourceIds.join(', ')}. Scroll sideways for more columns.</p>
        <div className="safety-trace">
          <ResultsTable caption="Safety evaluations in scan order" columns={evaluationColumns} rows={evaluations} />
        </div>
      </SimulationPanel>
      <SimulationPanel title="Final process status"
        description="Finish is true for hypothetical completions. The original allocations stay unchanged.">
        <div className="safety-trace">
          <ResultsTable caption="Final status by process" columns={processColumns} rows={processes} />
        </div>
      </SimulationPanel>
      <SimulationPanel title="Final resource summary"
        description="Final Work plus units still held by unfinished processes equals capacity for each resource.">
        <ResultsTable caption="Resource accounting after safety analysis" columns={resourceColumns} rows={result.resources} />
      </SimulationPanel>
    </>
  )
}
