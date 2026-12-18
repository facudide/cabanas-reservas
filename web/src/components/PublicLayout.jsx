import { useEffect, useRef } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { getLugares } from '../mocks/catalogo'
import '../public.css'

export default function PublicLayout() {
  const layout = useRef(null)
  const content = useRef(null)
  const { pathname } = useLocation()
  const { items } = getLugares()

  useEffect(() => {
    content.current.focus({ preventScroll: true })
    layout.current.scrollIntoView?.()
  }, [pathname])

  return (
    <div className="public" ref={layout}>
      <header className="site-header">
        <Link className="brand" to="/">
          <img src="/pueblo.svg" alt="" width="48" height="38" />
          Pedacito de Pueblo
        </Link>
        <nav aria-label="Principal">
          <NavLink to="/">Inicio</NavLink>
          {items.map((lugar) => (
            <NavLink key={lugar.id} to={`/lugares/${lugar.slug}`}>{lugar.nombre}</NavLink>
          ))}
        </nav>
      </header>
      <div className="content" ref={content} tabIndex={-1}>
        <Outlet />
      </div>
      <footer>Las imágenes y los datos de las cabañas son ilustrativos.</footer>
    </div>
  )
}
