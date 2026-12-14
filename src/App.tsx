import type { ReactNode } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import CreateOrgAdminPage from './pages/CreateOrgAdminPage'
import CreateOrganizationPage from './pages/CreateOrganizationPage'
import Dashboard from './pages/Dashboard'
import LoginPage from './pages/LoginPage'
import { AUTH_TOKEN_KEY } from './services/api'
import DashboardLayout from './layouts/DashboardLayout'

function ProtectedRoute({ children }: { children: ReactNode }) {
  const token = localStorage.getItem(AUTH_TOKEN_KEY)
  if (!token) {
    return <Navigate to="/login" replace />
  }
  return <>{children}</>
}

function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />

      {/* Protected Dashboard Layout */}
      <Route element={
        <ProtectedRoute>
          <DashboardLayout />
        </ProtectedRoute>
      }
      >
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/organizations" element={<Dashboard />} />
        <Route path="/organizations/create" element={<CreateOrganizationPage />} />
        <Route path="/admins/create" element={<CreateOrgAdminPage />} />
      </Route>

      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  )
}

export default App