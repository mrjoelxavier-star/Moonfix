import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from './context/AuthContext'
import PublicLayout from './components/PublicLayout'
import DashboardLayout from './components/DashboardLayout'
import HomePage from './pages/HomePage'
import BookingPage from './pages/BookingPage'
import BookingConfirmationPage from './pages/BookingConfirmationPage'
import LoginPage from './pages/LoginPage'
import OperationsDashboard from './pages/OperationsDashboard'
import TechnicianDashboard from './pages/TechnicianDashboard'
import SalesDashboard from './pages/SalesDashboard'
import FinanceDashboard from './pages/FinanceDashboard'
import CustomerProfile from './pages/CustomerProfile'
import ExecutiveDashboard from './pages/ExecutiveDashboard'

function ProtectedRoute({ children, allowedRoles }) {
  const { user, loading } = useAuth()
  
  if (loading) {
    return (
      <div className="flex-center" style={{ height: '100vh' }}>
        <div className="loading-moon">Loading...</div>
      </div>
    )
  }
  
  if (!user) {
    return <Navigate to="/login" replace />
  }
  
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/" replace />
  }
  
  return children
}

export default function App() {
  const { loading } = useAuth()
  
  if (loading) {
    return (
      <div className="flex-center" style={{ height: '100vh', background: 'var(--moon-deep)' }}>
        <div className="loading-moon" style={{ 
          color: 'var(--moon-glow)', 
          fontFamily: 'var(--font-display)',
          fontSize: '1.5rem'
        }}>●</div>
      </div>
    )
  }
  
  return (
    <Routes>
      {/* Public Routes */}
      <Route element={<PublicLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/booking" element={<BookingPage />} />
        <Route path="/booking/confirmation" element={<BookingConfirmationPage />} />
        <Route path="/login" element={<LoginPage />} />
      </Route>
      
      {/* Protected Dashboard Routes */}
      <Route path="/dashboard" element={
        <ProtectedRoute>
          <DashboardLayout />
        </ProtectedRoute>
      }>
        <Route index element={<Navigate to="/dashboard/operations" replace />} />
        <Route path="operations" element={
          <ProtectedRoute allowedRoles={['admin', 'operations']}>
            <OperationsDashboard />
          </ProtectedRoute>
        } />
        <Route path="technician" element={
          <ProtectedRoute allowedRoles={['admin', 'technician']}>
            <TechnicianDashboard />
          </ProtectedRoute>
        } />
        <Route path="sales" element={
          <ProtectedRoute allowedRoles={['admin', 'sales']}>
            <SalesDashboard />
          </ProtectedRoute>
        } />
        <Route path="sales/customer/:id" element={
          <ProtectedRoute allowedRoles={['admin', 'sales']}>
            <CustomerProfile />
          </ProtectedRoute>
        } />
        <Route path="executive" element={
          <ProtectedRoute allowedRoles={['admin']}>
            <ExecutiveDashboard />
          </ProtectedRoute>
        } />
        <Route path="finance" element={
          <ProtectedRoute allowedRoles={['admin', 'finance']}>
            <FinanceDashboard />
          </ProtectedRoute>
        } />
      </Route>
      
      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}