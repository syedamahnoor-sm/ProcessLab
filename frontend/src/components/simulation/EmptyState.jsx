import Icon from '../Icon.jsx'
import { ModuleDiagram } from '../ModuleIcon.jsx'

// With a module, renders the idle visualization stage shown before the first run.
export default function EmptyState({ message, icon = 'info', module, children }) {
  if (module) {
    return (
      <div className="stage-empty">
        <div className="stage-empty-figure"><ModuleDiagram module={module} /></div>
        <p>{message}</p>
        <p className="field-help">Tip: use <strong>Load example</strong>, then <strong>Run</strong> to see a worked case.</p>
        {children}
      </div>
    )
  }
  return (
    <div className="simulation-empty">
      <p className="flex items-start gap-2"><Icon name={icon} size={16} className="mt-0.5 flex-none" />{message}</p>
      {children}
    </div>
  )
}
