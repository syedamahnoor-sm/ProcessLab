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
  available: true,
  path: '/simulators/deadlock-avoidance',
  title: 'Deadlock Avoidance',
  description: 'Step through process evaluations, resource releases and safe sequences.',
  algorithms: [
    'Banker\'s Algorithm'
  ]
}

export const diskScheduling = {
  configurationOnly: true,
  path: '/simulators/disk-scheduling',
  title: 'Disk Scheduling',
  description: 'Configure disk requests and preview cylinder positions. Execution and interactive visualization are planned.',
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
