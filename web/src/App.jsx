import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router-dom'
import PublicLayout from './components/PublicLayout'
import Home from './pages/Home'
import Lugar from './pages/Lugar'
import Cabana from './pages/Cabana'
import NotFound from './pages/NotFound'

const Admin = lazy(() => import('./admin/Admin'))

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
        <Route path="/admin/*" element={
          <Suspense fallback={<p role="status">Cargando panel…</p>}>
            <Admin />
          </Suspense>
        } />
      </Routes>
    </main>
  )
}
