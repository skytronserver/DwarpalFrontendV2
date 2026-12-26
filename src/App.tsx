import { Navigate, Route, Routes } from 'react-router-dom'
import DashboardLayout from './layouts/DashboardLayout'
import CameraVerificationPage from './pages/CameraVerificationPage'
import LoginPage from './pages/LoginPage'
import { mainRoutes } from './routes/MainRoutes'
import PrivateRoute from './routes/PrivateRoute'

function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route
        path="/camera-verification"
        element={<CameraVerificationPage />}
      />

      {/* Protected Dashboard Layout */}
      <Route
        element={
          <PrivateRoute>
            <DashboardLayout />
          </PrivateRoute>
        }
      >
        {mainRoutes.map((route) => (
          <Route
            key={route.path}
            path={route.path}
            element={
              <PrivateRoute allowedRoles={route.roles}>
                {route.element}
              </PrivateRoute>
            }
          />
        ))}
      </Route>

      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  )
}

export default App
