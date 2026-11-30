import { Navigate } from 'react-router-dom'
import { isAdminAuthenticated } from '../lib/auth'

/**
 * Protects private admin routes. Unauthenticated visitors are redirected
 * to the luxury Admin Login gate without exposing inventory UI.
 */
export default function ProtectedRoute({ children }) {
  if (!isAdminAuthenticated()) {
    return <Navigate to="/zeyura-admin-login" replace />
  }
  return children
}
