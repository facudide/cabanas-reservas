import ErrorAlert from './ErrorAlert'

export default function PublicLoadState({ error, retry, children }) {
  if (!error) return <p role="status">{children}</p>
  return (
    <div>
      <ErrorAlert message={error} />
      <button className="text-link" type="button" onClick={retry}>Reintentar</button>
    </div>
  )
}
