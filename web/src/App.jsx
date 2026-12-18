import { Route, Routes } from 'react-router-dom'
import Container from './components/Container'
import ProtectedRouteHOC from './components/ProtectedRouteHOC'
import PublicLayout from './components/PublicLayout'
import Home from './pages/Home'
import Lugar from './pages/Lugar'
import Cabana from './pages/Cabana'
import NotFound from './pages/NotFound'

function Admin() {
  return <h1>Administración</h1>
}

const ProtectedAdmin = ProtectedRouteHOC(Admin, ['admin'])

export default function App() {
  return (
    <main>
      <Routes>
        <Route element={<PublicLayout />}>
          <Route index element={<Home />} />
          <Route path="/lugares/:slug" element={<Lugar />} />
          <Route path="/cabanas/:slug" element={<Cabana />} />
          <Route path="*" element={<NotFound />} />
        </Route>
        <Route path="/admin/login" element={<h1>Iniciá sesión</h1>} />
        <Route element={<Container />}>
          <Route path="/admin" element={<ProtectedAdmin />} />
        </Route>
      </Routes>
    </main>
  )
}
