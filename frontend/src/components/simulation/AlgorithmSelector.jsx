import { useId } from 'react'

// A segmented radio group keeps every algorithm visible and selectable with arrow keys.
export default function AlgorithmSelector({ options, value, onChange, description, disabled = false, label = 'Algorithm' }) {
  const id = useId()
  return (
    <fieldset className="segmented algorithm-selector" aria-describedby={description ? id + '-help' : undefined} disabled={disabled}>
      <legend className="field-label">{label}</legend>
      <div className="segmented-options">
        {options.map(option => (
          <label key={option}>
            <input type="radio" name={id} value={option} checked={value === option} onChange={() => onChange(option)} />
            {option}
          </label>
        ))}
      </div>
      {description && <p id={id + '-help'} className="field-help algorithm-description">{description}</p>}
    </fieldset>
  )
}
