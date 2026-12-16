import { useId } from 'react'

export default function FormField({ label, registration, error, id, ...props }) {
  const generatedId = useId()
  const fieldId = id ?? generatedId
  const errorId = `${fieldId}-error`

  return (
    <div>
      <label htmlFor={fieldId}>{label}</label>
      <input
        {...props}
        {...registration}
        id={fieldId}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
      />
      {error && <p id={errorId} role="alert">{error}</p>}
    </div>
  )
}
