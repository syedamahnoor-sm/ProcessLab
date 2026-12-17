import { useLayoutEffect, useId, useRef, useState } from 'react'
import FormField from '../components/simulation/FormField.jsx'
import Button from '../components/Button.jsx'
import Icon from '../components/Icon.jsx'
import { useAuth } from '../auth/useAuth.js'

export default function RecordDialog({ action, title, submit, close, children }) {
  const heading = useId()
  const dialog = useRef(null)
  const { user, expire } = useAuth()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [invalid, setInvalid] = useState('')
  const deleting = action === 'Delete'

  useLayoutEffect(() => {
    const node = dialog.current
    node.showModal()
    return () => node.close()
  }, [])

  async function confirm(event) {
    event.preventDefault()
    if (busy) return
    const input = event.currentTarget.elements.namedItem('title')
    if (input && (!input.value.trim() || input.value.trim().length > 120)) {
      setInvalid('Use a title of 1 to 120 characters.')
      input.focus()
      return
    }
    setError('')
    setBusy(true)
    try {
      await submit(input?.value.trim())
      close()
    } catch (reason) {
      if (!dialog.current) return
      if (reason.status === 401) expire(user.id)
      setBusy(false)
      setError(reason.message)
    }
  }

  const icon = deleting ? 'trash' : action === 'Rename' ? 'pencil' : 'bookmark'
  return (
    <dialog className="record-dialog" ref={dialog} aria-labelledby={heading}
      onCancel={event => { event.preventDefault(); if (!busy) close() }}>
      <div className="dialog-head">
        <span className="dialog-icon" data-tone={deleting ? 'danger' : undefined} aria-hidden="true"><Icon name={icon} size={18} /></span>
        <h2 id={heading}>{action}</h2>
      </div>
      <div className="dialog-body">
        {children || <form className="simulation-stack" onSubmit={confirm} aria-busy={busy}>
          {deleting ? <p>Delete &ldquo;<strong>{title}</strong>&rdquo; from your library? This cannot be undone.</p> :
            <FormField label="Simulation title" error={invalid} helper="1 to 120 characters.">
              <input name="title" defaultValue={title} maxLength={120} onChange={() => setInvalid('')} />
            </FormField>}
          <p role="alert" className="field-error">{error}</p>
          <div className="dialog-actions">
            <Button disabled={busy} className="button-ghost" onClick={close}>Cancel</Button>
            <Button type="submit" disabled={busy} className={deleting ? 'button-danger-solid' : 'button-accent'}>{busy ? 'Please wait...' : action}</Button>
          </div>
        </form>}
        {children && <div className="dialog-actions"><Button className="button-secondary" onClick={close}>Close</Button></div>}
      </div>
    </dialog>
  )
}
