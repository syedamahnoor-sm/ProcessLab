import { useState } from 'react'
import { Link, useBeforeUnload, unstable_usePrompt as usePrompt } from 'react-router'
import Button from '../components/Button.jsx'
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
      {expired && <p role="alert">Your session ended. <Link className="text-link" to="/login" state={{ from }}>Sign in again</Link> to save. Leaving clears unsaved inputs.</p>}
      {record && <p>Editing <strong>{record.title}</strong> &middot; Updated {new Date(record.updatedAt).toLocaleString()}</p>}
      <div className="saved-actions">
        {record && <Button onClick={() => setAction('Update saved simulation')}>Update saved simulation</Button>}
        <Button className="button-secondary" disabled={isLoading}
          onClick={() => setAction(record ? 'Save as new simulation' : 'Save simulation')}>
          {record ? 'Save as new simulation' : 'Save simulation'}
        </Button>
      </div>
      {notice?.fingerprint === fingerprint && <p role="status">{notice.text} <Link className="text-link" to="/saved-simulations">View library</Link></p>}
      {action && <RecordDialog action={action} title={updating ? record.title : input?.algorithm + ' practice'}
        submit={submit} close={close}>
        {!user ? <>
          <p>Sign in or create an account to save. Leaving this page will clear unsaved inputs.</p>
          {authenticationStatus === 'unavailable' && <Button onClick={refreshUser}>Retry session check</Button>}
          <div className="saved-actions mt-4">
            <Button to="/login" state={{ from }}>Sign in</Button>
            <Button to="/register" state={{ from }} className="button-secondary">Create account</Button>
          </div>
        </> : !input ? <p role="alert">Correct the configuration before saving. Use Check inputs to review the required values.
          {module === 'cpu-scheduling' && ' Check any optional priority and quantum values too. Round Robin allows up to 2,000 slices.'}</p> : null}
      </RecordDialog>}
    </div>
  )
}

export default function SaveSimulation(props) {
  const { user } = useAuth()
  return <SaveActions key={user?.id ?? 'guest'} {...props} />
}
