import { Link } from 'react-router-dom'

export default function NotFound({ message = 'Página no encontrada' }) {
  return (
    <div className="intro">
      <h1>{message}</h1>
      <p><Link to="/">Volvé al inicio</Link></p>
    </div>
  )
}
