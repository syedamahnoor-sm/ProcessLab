// One palette for every per-process or per-request color so a process keeps its color
// across inputs, charts, queues and tables. Colors cycle after eight entries.
export const processPalette = ['#d9480f', '#1c6dd0', '#2b8a3e', '#9c36b5', '#c77700', '#0b7285', '#c2255c', '#5c7f0d']
export const idleColor = '#8a909c'

export function colorAt(index) {
  return processPalette[index % processPalette.length]
}

export function colorMap(items) {
  return new Map(items.map(({ id }, index) => [id, colorAt(index)]))
}
