import ErrorAlert from '../components/ErrorAlert'

export default function LoadState({ error, retry }) {
  if (!error) return <p role="status">Cargando…</p>
  return (
    <div className="stack">
      <ErrorAlert message={error} />
      <button type="button" onClick={retry}>Reintentar</button>
    </div>
  )
}
