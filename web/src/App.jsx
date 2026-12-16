import { Route, Routes } from 'react-router-dom'
import Container from './components/Container'
import ProtectedRouteHOC from './components/ProtectedRouteHOC'

function Admin() {
  return <h1>Administración</h1>
}

const ProtectedAdmin = ProtectedRouteHOC(Admin, ['admin'])

export default function App() {
  return (
    <main>
      <Routes>
        <Route path="/" element={<h1>Cabañas Reservas</h1>} />
        <Route path="/admin/login" element={<h1>Iniciá sesión</h1>} />
        <Route element={<Container />}>
          <Route path="/admin" element={<ProtectedAdmin />} />
        </Route>
        <Route path="*" element={<h1>Página no encontrada</h1>} />
      </Routes>
    </main>
  )
}
