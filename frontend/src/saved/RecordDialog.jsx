import { useLayoutEffect, useId, useRef, useState } from 'react'
import FormField from '../components/simulation/FormField.jsx'
import Button from '../components/Button.jsx'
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

  return (
    <dialog className="record-dialog" ref={dialog} aria-labelledby={heading}
      onCancel={event => { event.preventDefault(); if (!busy) close() }}>
      <h2 className="section-title" id={heading}>{action}</h2>
      {children || <form className="simulation-stack" onSubmit={confirm} aria-busy={busy}>
        {deleting ? <p>Delete &ldquo;{title}&rdquo; from your library? This cannot be undone.</p> :
          <FormField label="Simulation title" error={invalid}>
            <input name="title" defaultValue={title} maxLength={120} onChange={() => setInvalid('')} />
          </FormField>}
        <p role="alert" className="field-error">{error}</p>
        <div className="saved-actions">
          <Button disabled={busy} className="button-secondary" onClick={close}>Cancel</Button>
          <Button type="submit" disabled={busy}>{busy ? 'Please wait...' : action}</Button>
        </div>
      </form>}
      {children && <Button className="button-secondary mt-4" onClick={close}>Close</Button>}
    </dialog>
  )
}
