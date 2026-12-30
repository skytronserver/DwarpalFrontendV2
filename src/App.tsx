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
        path="/login/:cameraToken"
        element={<CameraVerificationPage />}
      />
      <Route
        path="/camera-verification"
        element={<CameraVerificationPage />}
      />
      <Route
        path="/camera-verification/:cameraToken"
        element={<CameraVerificationPage />}
      />
      <Route
        path="/camera-pair/:pairingCode"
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
