import { useState } from 'react'
import { Link, useBeforeUnload, unstable_usePrompt as usePrompt } from 'react-router'
import Button from '../components/Button.jsx'
import Icon from '../components/Icon.jsx'
import { useAuth } from '../auth/useAuth.js'
import { createSimulation, updateSimulation } from './api.js'
import { modules, normalize, restore } from './configuration.js'
import RecordDialog from './RecordDialog.jsx'

function SaveActions({ module, inputs, saved }) {
  const { user, expired, isLoading, authenticationStatus, refreshUser } = useAuth()
  const from = modules[module].path
  const [record, setRecord] = useState(saved)
  const [action, setAction] = useState('')
  const [notice, setNotice] = useState(null)
  const input = normalize(module, inputs)
  const fingerprint = JSON.stringify(inputs)
  const [baseline, setBaseline] = useState(fingerprint)
  const dirty = record && baseline !== fingerprint
  const updating = action === 'Update saved simulation'
  const close = () => setAction('')

  useBeforeUnload(event => {
    if (dirty) event.preventDefault()
  })
  usePrompt({
    message: 'Leave this saved simulation and discard unsaved changes?',
    when: ({ currentLocation, nextLocation }) => Boolean(dirty &&
      (currentLocation.pathname !== nextLocation.pathname || currentLocation.search !== nextLocation.search)),
  })

  async function submit(title) {
    const result = updating
      ? await updateSimulation(record.id, { title, algorithm: input.algorithm, configuration: input.configuration })
      : await createSimulation({ title, ...input })
    restore(result, module)
    if (updating) {
      setRecord(result)
      setBaseline(fingerprint)
    }
    setNotice({ fingerprint, text: (updating ? 'Updated ' : 'Saved a new simulation named ') + result.title + '.' })
  }

  return (
    <div className="save-tools">
      {expired && <p role="alert" className="save-note" data-tone="error">Your session ended. <Link className="text-link" to="/login" state={{ from }}>Sign in again</Link> to save. Leaving clears unsaved inputs.</p>}
      {record && <p className="save-note"><Icon name="bookmark" size={14} /><span>Editing <strong>{record.title}</strong> &middot; Updated {new Date(record.updatedAt).toLocaleString()}{dirty && <span className="badge" data-tone="warn">Unsaved changes</span>}</span></p>}
      <div className="saved-actions">
        {record && <Button className="button-sm" onClick={() => setAction('Update saved simulation')}><Icon name="check" size={15} />Update saved simulation</Button>}
        <Button className="button-secondary button-sm" disabled={isLoading}
          onClick={() => setAction(record ? 'Save as new simulation' : 'Save simulation')}>
          <Icon name={record ? 'plus' : 'bookmark'} size={15} />{record ? 'Save as new simulation' : 'Save simulation'}
        </Button>
      </div>
      {notice?.fingerprint === fingerprint && <p role="status" className="save-note" data-tone="ok">{notice.text} <Link className="text-link" to="/saved-simulations">View library</Link></p>}
      {action && <RecordDialog action={action} title={updating ? record.title : input?.algorithm + ' practice'}
        submit={submit} close={close}>
        {!user ? <>
          <p>Sign in or create an account to save. Leaving this page will clear unsaved inputs.</p>
          {authenticationStatus === 'unavailable' && <Button className="button-secondary button-sm" onClick={refreshUser}><Icon name="refresh" size={15} />Retry session check</Button>}
          <div className="saved-actions">
            <Button to="/login" state={{ from }} className="button-accent">Sign in</Button>
            <Button to="/register" state={{ from }} className="button-secondary">Create account</Button>
          </div>
        </> : !input ? <p role="alert" className="notice" data-tone="warn">Correct the configuration before saving. Use Check inputs to review the required values.
          {module === 'cpu-scheduling' && ' Check any optional priority and quantum values too. Round Robin allows up to 2,000 slices.'}</p> : null}
      </RecordDialog>}
    </div>
  )
}

export default function SaveSimulation(props) {
  const { user } = useAuth()
  return <SaveActions key={user?.id ?? 'guest'} {...props} />
}
