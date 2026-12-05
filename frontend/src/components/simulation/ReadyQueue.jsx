const queueRules = {
  FCFS: 'Arrival order',
  SJF: 'Shortest burst first',
  SRTF: 'Shortest remaining time first',
  'Round Robin': 'FIFO order',
  'Priority Scheduling': 'Lowest priority number first',
}

export default function ReadyQueue({ algorithm, snapshot, finished }) {
  const { runningProcessId, readyQueue, completedProcesses } = snapshot

  return (
    <div className="ready-queue">
      <dl className="queue-summary">
        <div><dt>CPU</dt><dd>{runningProcessId ?? (finished ? 'Finished' : 'Idle')}</dd></div>
        <div><dt>Completed</dt><dd>{completedProcesses.join(', ') || 'None yet'}</dd></div>
      </dl>
      <h3>Waiting · {queueRules[algorithm]}</h3>
      {readyQueue.length ? (
        <ol className="queue-list" aria-label="Ready queue order">
          {readyQueue.map((id) => <li key={id}>{id}</li>)}
        </ol>
      ) : <p className="card-copy">No processes waiting.</p>}
    </div>
  )
}
