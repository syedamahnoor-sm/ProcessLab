import { validateDiskInputs } from './diskInputs.js'

// The queue always stays in input order. Filtering a sweep never changes ties.
function nearest(pending, head) {
  const distances = pending.map(request => Math.abs(request.cylinder - head))
  const distance = Math.min(...distances)
  const ties = pending.filter((_, i) => distances[i] === distance)
  return { request: ties[0], distance, ties }
}

export function simulateDisk(config) {
  const { valid, errors, requests, summary } = validateDiskInputs(config)
  if (!valid) throw new RangeError(Object.values(errors)[0])

  const { algorithm, maximum, direction } = summary
  let head = summary.head
  let sweep = direction
  let totalMovement = 0
  const pending = [...requests]
  const servicedIds = []
  const path = [head]
  const events = []
  const snapshots = [{
    step: 0, type: 'initial', previous: head, head, direction, sweep, reversed: false,
    requestId: null, cylinder: null, distance: 0, cumulative: 0, path: [head],
    completed: [], pending: requests.map(r => r.id), completedCount: 0, remainingCount: requests.length,
    explanation: 'The head starts at cylinder ' + head + ' with every request pending.',
  }]

  function move(type, destination, explanation, request = null, reversed = false) {
    const previous = head
    const distance = Math.abs(destination - previous)
    head = destination
    totalMovement += distance
    path.push(head)
    if (request) {
      pending.splice(pending.indexOf(request), 1)
      servicedIds.push(request.id)
      if (!distance) explanation += ' The head is already here, so movement is zero.'
    }
    const event = {
      number: events.length + 1, type, previous, destination, distance, cumulative: totalMovement,
      requestId: request?.id ?? null, cylinder: request?.cylinder ?? null,
      direction: distance === 0 ? null : head > previous ? 'right' : 'left',
      sweep, reversed, completed: [...servicedIds], pending: pending.map(r => r.id), explanation,
    }
    events.push(event)
    snapshots.push({
      ...event, step: event.number, head, path: [...path],
      completed: [...event.completed], pending: [...event.pending],
      completedCount: servicedIds.length, remainingCount: pending.length,
    })
  }

  function service(request, explanation, reversed = false) {
    move('service', request.cylinder, explanation, request, reversed)
  }

  function fcfs() {
    for (const request of requests) service(request, 'Next request in original queue order.')
  }

  function sstf() {
    while (pending.length) {
      const { request, distance, ties } = nearest(pending, head)
      const reason = ties.length > 1
        ? ' Original order breaks the tie between ' + ties.map(r => r.id).join(', ') + '.'
        : ''
      service(request, 'Nearest pending request at distance ' + distance + '.' + reason)
    }
  }

  // Stop at the last request in this direction, including any at the head.
  function serveSweep(reversal = '') {
    while (pending.length) {
      const ahead = pending.filter(r => sweep === 'right' ? r.cylinder >= head : r.cylinder <= head)
      if (!ahead.length) return
      const { request } = nearest(ahead, head)
      service(request, reversal || 'Next request on the ' + sweep + ' sweep.', Boolean(reversal))
      reversal = ''
    }
  }

  function reachBoundary(reason) {
    const end = sweep === 'right' ? maximum : 0
    if (head !== end) move('boundary', end, reason)
  }

  function scan() {
    serveSweep()
    if (!pending.length) return
    reachBoundary('Requests remain behind the head. SCAN reaches the physical end before reversing.')
    sweep = sweep === 'right' ? 'left' : 'right'
    serveSweep('Reverse at the physical boundary and serve the first request on the return sweep.')
  }

  function circularScan() {
    serveSweep()
    if (!pending.length) return
    reachBoundary('Requests remain behind the head. C-SCAN reaches the physical end before wrapping.')
    move('wrap', sweep === 'right' ? 0 : maximum,
      'Cross the entire disk without service, then resume the ' + sweep + ' sweep.')
    serveSweep()
  }

  function look() {
    serveSweep()
    if (!pending.length) return
    sweep = sweep === 'right' ? 'left' : 'right'
    serveSweep('No requests remain ahead. LOOK reverses here without extra boundary travel.')
  }

  const schedules = { FCFS: fcfs, SSTF: sstf, SCAN: scan, 'C-SCAN': circularScan, LOOK: look }
  schedules[algorithm]()

  const serviceOrder = events.filter(event => event.type === 'service')
    .map(event => ({ id: event.requestId, cylinder: event.cylinder }))
  return {
    algorithm, requests, initialHead: summary.head, minimum: 0, maximum, direction,
    serviceOrder, servicedIds, path, events, snapshots,
    totalRequests: requests.length, servicedCount: servicedIds.length, remainingCount: pending.length,
    totalMovement, averageMovement: totalMovement / requests.length, finalHead: head,
    boundaryDistance: events.find(event => event.type === 'boundary')?.distance ?? 0,
    wrapDistance: events.find(event => event.type === 'wrap')?.distance ?? 0,
    reversals: events.filter(event => event.reversed).length,
    explanation: 'Movement includes all physical travel. Only service events complete requests.',
  }
}
