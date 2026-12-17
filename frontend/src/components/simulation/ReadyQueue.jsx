const queueRules = {
  FCFS: 'Arrival order',
  SJF: 'Shortest burst first',
  SRTF: 'Shortest remaining time first',
  'Round Robin': 'FIFO order',
  'Priority Scheduling': 'Lowest priority number first',
}

export function ProcessChip({ id, color }) {
  return <span className="process-chip" style={{ '--process-color': color }}>{id}</span>
}

export default function ReadyQueue({ algorithm, snapshot, finished, colors = new Map() }) {
  const { runningProcessId, readyQueue, completedProcesses } = snapshot

  return (
    <div className="ready-queue">
      <dl className="queue-summary">
        <div className="cpu-core" data-busy={Boolean(runningProcessId)}>
          <dt>CPU</dt>
          <dd>{runningProcessId ? <ProcessChip id={runningProcessId} color={colors.get(runningProcessId)} /> : <span className="cpu-idle">{finished ? 'Finished' : 'Idle'}</span>}</dd>
        </div>
        <div>
          <dt>Completed</dt>
          <dd className="chip-row">{completedProcesses.length
            ? completedProcesses.map(id => <ProcessChip key={id} id={id} color={colors.get(id)} />)
            : <span className="cpu-idle">None yet</span>}</dd>
        </div>
      </dl>
      <h3>Waiting <span>· {queueRules[algorithm]}</span></h3>
      {readyQueue.length ? (
        <ol className="queue-list" aria-label="Ready queue order">
          {readyQueue.map((id, index) => (
            <li key={id}><span className="queue-position">{index + 1}</span><ProcessChip id={id} color={colors.get(id)} /></li>
          ))}
        </ol>
      ) : <p className="card-copy">No processes waiting.</p>}
    </div>
  )
}
