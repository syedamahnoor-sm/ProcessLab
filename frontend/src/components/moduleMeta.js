// Shared identity data for the five simulator modules.
export const moduleKey = path => path.split('/').at(-1)

export const moduleColors = {
  'cpu-scheduling': 'var(--m-cpu)',
  'memory-allocation': 'var(--m-memory)',
  'page-replacement': 'var(--m-page)',
  'deadlock-avoidance': 'var(--m-deadlock)',
  'disk-scheduling': 'var(--m-disk)',
}

export const moduleCodes = {
  'cpu-scheduling': 'CPU',
  'memory-allocation': 'MEM',
  'page-replacement': 'PAGE',
  'deadlock-avoidance': 'SAFE',
  'disk-scheduling': 'DISK',
}
