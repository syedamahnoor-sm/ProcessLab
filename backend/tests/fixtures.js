export const examples = [
  { title: 'CPU', module: 'cpu-scheduling', algorithm: 'Round Robin', configuration: {
    quantum: 2, processes: [{ id: 'P1', arrivalTime: 2, burstTime: 4, priority: 0 }],
  } },
  { title: 'Memory', module: 'memory-allocation', algorithm: 'First Fit', configuration: {
    blocks: [{ id: 'B1', size: 8 }], processes: [{ id: 'P1', size: 9 }],
  } },
  { title: 'Pages', module: 'page-replacement', algorithm: 'FIFO', configuration: {
    frameCount: 2, references: [0, 1, 0],
  } },
  { title: 'Safety', module: 'deadlock-avoidance', algorithm: "Banker's Algorithm", configuration: {
    processCount: 1, resourceCount: 1, allocation: [[0]], maximum: [[0]], available: [0],
  } },
  { title: 'Disk', module: 'disk-scheduling', algorithm: 'SCAN', configuration: {
    queue: [0, 0, 1], head: 0, maximum: 99, direction: 'right',
  } },
]
