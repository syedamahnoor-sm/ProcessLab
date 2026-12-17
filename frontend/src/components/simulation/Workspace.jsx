import Icon from '../Icon.jsx'
import ModuleIcon from '../ModuleIcon.jsx'
import { moduleKey } from '../moduleMeta.js'
import PageHeader from '../PageHeader.jsx'

// Shared simulator layout: configuration beside results on wide containers, stacked otherwise.
export default function Workspace({ config, children, layout = 'split' }) {
  return (
    <div className="workspace-container">
      <div className="workspace" data-layout={layout}>
        <div className="workspace-config">{config}</div>
        <div className="workspace-results">{children}</div>
      </div>
    </div>
  )
}

export function SimulatorHeader({ module, children, save, comparison = true }) {
  const key = moduleKey(module.path)
  return (
    <PageHeader title={module.title} className="simulator-header"
      crumbs={[{ to: '/dashboard', label: 'Workspace' }, { label: 'Simulators' }]}
      icon={<ModuleIcon module={key} tile />}
      eyebrow={module.algorithms.length === 1 ? module.algorithms[0] : module.algorithms.length + ' algorithms · ' + module.algorithms.join(' · ')}
      actions={<>
        {comparison && <a className="button button-secondary" href="#algorithm-comparison"><Icon name="compare" size={16} />Jump to comparison</a>}
        {save}
      </>}>
      {children}
    </PageHeader>
  )
}
