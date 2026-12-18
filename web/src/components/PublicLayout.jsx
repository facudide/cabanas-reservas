import { useEffect, useRef, useState } from 'react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { getWhatsAppNumber } from '../config/whatsapp'
import WhatsAppButton from './WhatsAppButton'
import '../public.css'

const consulta = '¡Hola! Quería consultar por las cabañas de Pedacito de Pueblo.'

function Header({ pathname }) {
  const [open, setOpen] = useState(false)
  const toggle = useRef(null)
  const availability = pathname.startsWith('/cabanas/') ? '#disponibilidad' : '/#disponibilidad'

  function closeOnEscape(event) {
    if (open && event.key === 'Escape') {
      setOpen(false)
      toggle.current.focus()
    }
  }

  return (
    <header className="site-header wrap" onKeyDown={closeOnEscape}>
      <Link className="brand" to="/" onClick={() => setOpen(false)}>Pedacito de Pueblo</Link>
      <button className="menu-toggle" aria-expanded={open} aria-controls="navigation"
        aria-label={open ? 'Cerrar menú' : 'Abrir menú'} ref={toggle} onClick={() => setOpen(!open)}>
        <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.6">
          <path d={open ? 'M4 4l16 16M4 20 20 4' : 'M2 5h20M2 12h20M2 19h20'} />
        </svg>
      </button>
      <nav id="navigation" className={open ? 'open' : ''} aria-label="Principal" onClick={() => setOpen(false)}>
        <Link to="/#lugares">Los lugares</Link>
        <Link to={availability}>Disponibilidad</Link>
        <Link to="/#como-reservar">Cómo reservar</Link>
      </nav>
      <WhatsAppButton variant="compact" message={consulta} />
    </header>
  )
}

export default function PublicLayout() {
  const { pathname, hash, key } = useLocation()
  const number = getWhatsAppNumber()

  useEffect(() => {
    const section = document.getElementById(hash.slice(1))
    if (section) {
      section.scrollIntoView?.()
      section.focus({ preventScroll: true })
    } else {
      document.querySelector('.public')?.scrollIntoView?.()
    }
  }, [key, hash])

  return (
    <div className="public">
      <Header pathname={pathname} />
      <Outlet />
      <footer className="block footer">
        <div>
          <Link className="brand" to="/">Pedacito de Pueblo</Link>
          <p>San Gregorio de Polanco, Tacuarembó, Uruguay</p>
          {number && <p>+{number}</p>}
        </div>
        <div><WhatsAppButton variant="dark" message={consulta} /></div>
        <p className="notice">Las imágenes y los datos de las cabañas son ilustrativos.</p>
      </footer>
    </div>
  )
}
