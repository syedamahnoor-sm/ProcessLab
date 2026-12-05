import { cloneElement, useId } from 'react'

export default function FormField({ label, helper, error, children, compact = false }) {
  const generatedId = useId()
  const id = children.props.id ?? generatedId
  const describedBy = [
    children.props['aria-describedby'],
    helper && `${id}-help`,
    error && `${id}-error`,
  ].filter(Boolean).join(' ')

  return (
    <div className="simulation-field">
      <label htmlFor={id} className={compact ? 'sr-only' : undefined}>{label}</label>
      {cloneElement(children, {
        id,
        'aria-describedby': describedBy || undefined,
        'aria-invalid': error ? true : children.props['aria-invalid'],
      })}
      {helper && <p id={`${id}-help`} className="field-help">{helper}</p>}
      {error && <p id={`${id}-error`} className="field-error">{error}</p>}
    </div>
  )
}
