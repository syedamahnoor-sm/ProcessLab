export const cpuScheduling = {
  available: true,
  path: '/simulators/cpu-scheduling',
  title: 'CPU Scheduling',
  description: 'Explore how the operating system chooses which ready process runs next and how that choice affects waiting and turnaround time.',
  algorithms: [
    'FCFS',
    'SJF',
    'SRTF',
    'Round Robin',
    'Priority Scheduling'
  ]
}

export const memoryAllocation = {
  available: true,
  path: '/simulators/memory-allocation',
  title: 'Memory Allocation',
  description: 'See how an operating system selects free memory blocks for processes and how placement choices affect fragmentation.',
  algorithms: [
    'First Fit',
    'Best Fit',
    'Worst Fit'
  ]
}

export const pageReplacement = {
  available: true,
  path: '/simulators/page-replacement',
  title: 'Page Replacement',
  description: 'Study how an operating system selects a page to evict when a page fault occurs and all frames are in use.',
  algorithms: [
    'FIFO',
    'LRU',
    'Optimal'
  ]
}

export const deadlockAvoidance = {
  configurationOnly: true,
  path: '/simulators/deadlock-avoidance',
  title: 'Deadlock Avoidance',
  description: 'Configure resource claims and inspect remaining needs. Safety analysis is planned for Phase 16.',
  algorithms: [
    'Banker\'s Algorithm'
  ]
}

export const diskScheduling = {
  path: '/simulators/disk-scheduling',
  title: 'Disk Scheduling',
  description: 'Compare ways to order disk requests and examine how each policy affects disk head movement.',
  algorithms: [
    'FCFS',
    'SSTF',
    'SCAN',
    'C-SCAN',
    'LOOK'
  ]
}

export const simulatorModules = [cpuScheduling, memoryAllocation, pageReplacement, deadlockAvoidance, diskScheduling]

export const practiceModules = [
  {
    path: '/challenges',
    title: 'Challenge Mode',
    description: 'Practice operating system concepts with guided problems and feedback.',
  },
  {
    path: '/saved-simulations',
    title: 'Saved Simulations',
    description: 'Return to your saved configurations and compare simulation runs.',
  },
]
