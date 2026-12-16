import { useSelector } from 'react-redux'
import { Navigate } from 'react-router-dom'

export default function ProtectedRouteHOC(Page, allowedRoles) {
  return function ProtectedRoute(props) {
    const { token, user } = useSelector((state) => state.auth)

    if (!token || !user) return <Navigate to="/admin/login" replace />
    if (!allowedRoles.includes(user.role)) return <Navigate to="/" replace />

    return <Page {...props} />
  }
}
