export default function ErrorAlert({ message }) {
  if (!message) return null
  return <p role="alert">{message}</p>
}
