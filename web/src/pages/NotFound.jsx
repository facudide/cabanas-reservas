import { Link } from 'react-router-dom'

export default function NotFound({ message = 'Página no encontrada' }) {
  return (
    <div className="wrap intro section">
      <h1>{message}</h1>
      <p><Link className="text-link" to="/">Volvé al inicio</Link></p>
    </div>
  )
}
