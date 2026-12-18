import { useDispatch, useSelector } from 'react-redux'
import { Link, Navigate, NavLink, Outlet, Route, Routes, useLocation } from 'react-router-dom'
import Container from '../components/Container'
import ProtectedRouteHOC from '../components/ProtectedRouteHOC'
import { logout } from '../store/auth.slice'
import Agenda from './Agenda'
import Login from './Login'
import Reserva from './Reserva'
import './admin.css'

function Panel() {
  const dispatch = useDispatch()
  const { search } = useLocation()

  return (
    <>
      <header className="admin-header">
        <Link to="/admin">Pedacito de Pueblo</Link>
        <button className="plain" onClick={() => dispatch(logout())}>Salir</button>
      </header>
      <Outlet />
      <nav aria-label="Panel" className="admin-nav">
        <NavLink end to={`/admin${search}`}>Agenda</NavLink>
      </nav>
    </>
  )
}

const ProtectedPanel = ProtectedRouteHOC(Panel, ['admin'])

export default function Admin() {
  const user = useSelector((state) => state.auth.user)

  return (
    <div className="admin">
      <title>Administración | Pedacito de Pueblo</title>
      <meta name="robots" content="noindex" />
      <div className="admin-content">
        <Routes>
          <Route element={<Container />}>
            <Route path="login" element={user ? <Navigate to="/admin" replace /> : <Login />} />
            <Route element={<ProtectedPanel />}>
              <Route index element={<Agenda />} />
              <Route path="reservas/:id" element={<Reserva />} />
              <Route path="*" element={<Navigate to="/admin" replace />} />
            </Route>
          </Route>
        </Routes>
      </div>
    </div>
  )
}
