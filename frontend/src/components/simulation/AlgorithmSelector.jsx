import FormField from './FormField.jsx'

export default function AlgorithmSelector({ options, value, onChange, description, disabled = false }) {
  return (
    <FormField label="Algorithm" helper={description}>
      <select value={value} onChange={(event) => onChange(event.target.value)} disabled={disabled}>
        {options.map((option) => <option key={option}>{option}</option>)}
      </select>
    </FormField>
  )
}
