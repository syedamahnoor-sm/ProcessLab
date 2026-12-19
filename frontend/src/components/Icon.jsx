// A small, consistent stroke icon set drawn on a 20 x 20 grid.
const paths = {
  menu: 'M3 5.5h14M3 10h14M3 14.5h14',
  close: 'm5 5 10 10M15 5 5 15',
  dashboard: 'M3 3h6v8H3zM11 3h6v5h-6zM11 10h6v7h-6zM3 13h6v4H3z',
  play: 'M6.5 4.5v11l9-5.5z',
  pause: 'M6 4.5h2.5v11H6zM11.5 4.5H14v11h-2.5z',
  previous: 'M14.5 5 8 10l6.5 5zM5.5 5v10',
  next: 'M5.5 5 12 10l-6.5 5zM14.5 5v10',
  reset: 'M4.2 10a5.8 5.8 0 1 0 1.9-4.3M4 3.5v3.7h3.7',
  arrowRight: 'M4 10h12m-4.5-4.5L16 10l-4.5 4.5',
  arrowLeft: 'M16 10H4m4.5-4.5L4 10l4.5 4.5',
  check: 'm4 10.5 3.8 3.8L16 6',
  x: 'm5.5 5.5 9 9m0-9-9 9',
  alert: 'M10 3 2.5 16.5h15zM10 8v4M10 14.2v.3',
  info: 'M10 17.5a7.5 7.5 0 1 0 0-15 7.5 7.5 0 0 0 0 15zM10 9v5M10 6.2v.3',
  lock: 'M5 9h10v8H5zM7 9V6.5a3 3 0 0 1 6 0V9',
  search: 'M8.8 14.6a5.8 5.8 0 1 0 0-11.6 5.8 5.8 0 0 0 0 11.6zM13 13l4 4',
  trash: 'M4 6h12M8 6V4h4v2M5.5 6l.8 11h7.4l.8-11',
  pencil: 'm12.5 4 3.5 3.5L7.5 16H4v-3.5z',
  bookmark: 'M5.5 3h9v14L10 13.5 5.5 17z',
  history: 'M3.6 10a6.4 6.4 0 1 0 1.9-4.6M3.5 3.6v3.2h3.2M10 6.5V10l2.5 1.8',
  flag: 'M5 17V3.5M5 4h9.5l-2 3.5 2 3.5H5',
  folder: 'M2.5 5.5h5l1.5 1.8h8.5v9.2h-15z',
  user: 'M10 9.5a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4zM3.5 17c.7-3.2 3.3-5 6.5-5s5.8 1.8 6.5 5',
  logout: 'M8 4H4v12h4M12 6.5 15.5 10 12 13.5M15.5 10H8',
  plus: 'M10 4v12M4 10h12',
  chevronDown: 'm5 7.5 5 5 5-5',
  chevronUp: 'm5 12.5 5-5 5 5',
  chevronRight: 'm7.5 5 5 5-5 5',
  compare: 'M4 16V9M8.5 16V4M13 16v-5M17 16H3',
  target: 'M10 17a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM10 13.2a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4z',
  layers: 'm10 3 7.5 3.8L10 10.5 2.5 6.8zM2.5 10.3 10 14l7.5-3.7M2.5 13.7 10 17.5l7.5-3.8',
  refresh: 'M15.8 10a5.8 5.8 0 1 1-1.9-4.3M16 3.5v3.7h-3.7',
}

const filled = new Set(['play', 'pause', 'previous', 'next'])

export default function Icon({ name, size = 18, className = '', title }) {
  return (
    <svg className={'icon ' + className} width={size} height={size} viewBox="0 0 20 20"
      fill={filled.has(name) ? 'currentColor' : 'none'} stroke="currentColor"
      strokeWidth={filled.has(name) ? 0 : 1.7} strokeLinecap="round" strokeLinejoin="round"
      aria-hidden={title ? undefined : 'true'} role={title ? 'img' : undefined}>
      {title && <title>{title}</title>}
      <path d={paths[name]} />
    </svg>
  )
}
