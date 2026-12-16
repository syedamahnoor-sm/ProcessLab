import { simulatorModules } from '../modules.js'

export const labels = Object.fromEntries(simulatorModules.map(module => [module.path.split('/').at(-1), module.title]))
export const algorithmNames = Object.fromEntries(simulatorModules.map(module => [module.path.split('/').at(-1), module.algorithms]))
export const icons = { 'cpu-scheduling': 'CPU', 'memory-allocation': 'MEM', 'page-replacement': 'PAGE', 'deadlock-avoidance': 'SAFE', 'disk-scheduling': 'DISK' }
