import type { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import {
  AUTH_TOKEN_KEY,
  getRoleHomePath,
  getStoredRole,
  type UserRole,
} from '../services/api'

interface PrivateRouteProps {
  children: ReactNode
  allowedRoles?: UserRole[]
}

export default function PrivateRoute({
  children,
  allowedRoles,
}: PrivateRouteProps) {
  const token = localStorage.getItem(AUTH_TOKEN_KEY)

  // Not logged in -> go to login page
  if (!token) {
    return <Navigate to="/login" replace />
  }

  // Logged in, check if this user's role is allowed on this page
  const role = getStoredRole()
  if (allowedRoles && !allowedRoles.includes(role)) {
    return <Navigate to={getRoleHomePath(role)} replace />
  }

  return <>{children}</>
}
