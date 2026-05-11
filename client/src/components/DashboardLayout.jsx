import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { motion } from 'framer-motion'
import { 
  LayoutDashboard, 
  Users, 
  Wrench, 
  Wallet, 
  Settings,
  LogOut,
  Menu,
  X,
  BarChart3
} from 'lucide-react'
import { useState } from 'react'
import './DashboardLayout.css'

const NAV_ITEMS = [
  { path: '/dashboard/operations', label: 'Operations', icon: LayoutDashboard, roles: ['admin', 'operations'] },
  { path: '/dashboard/technician', label: 'Technician', icon: Wrench, roles: ['admin', 'technician'] },
  { path: '/dashboard/sales', label: 'Sales CRM', icon: Users, roles: ['admin', 'sales'] },
  { path: '/dashboard/finance', label: 'Finance', icon: Wallet, roles: ['admin', 'finance'] },
  { path: '/dashboard/executive', label: 'Executive', icon: BarChart3, roles: ['admin'] }
]

export default function DashboardLayout() {
  const { user, logout } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  const visibleNavItems = NAV_ITEMS.filter(item => 
    item.roles.includes(user?.role) || user?.role === 'admin'
  )

  return (
    <div className="dashboard-layout">
      {/* Sidebar */}
      <aside className={`dashboard-sidebar ${sidebarOpen ? 'expanded' : 'collapsed'}`}>
        <div className="sidebar-header">
          <Link to="/" className="sidebar-logo">
            <span className="logo-icon">●</span>
            {sidebarOpen && <span className="logo-text">MOONFIX</span>}
          </Link>
          <button 
            className="sidebar-toggle"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            aria-label="Toggle sidebar"
          >
            {sidebarOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>

        <nav className="sidebar-nav">
          {visibleNavItems.map(item => {
            const Icon = item.icon
            const isActive = location.pathname === item.path
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`sidebar-nav-item ${isActive ? 'active' : ''}`}
              >
                <Icon size={20} />
                {sidebarOpen && <span>{item.label}</span>}
              </Link>
            )
          })}
        </nav>

        <div className="sidebar-footer">
          <Link to="/dashboard/settings" className="sidebar-nav-item">
            <Settings size={20} />
            {sidebarOpen && <span>Settings</span>}
          </Link>
          <button onClick={handleLogout} className="sidebar-nav-item logout">
            <LogOut size={20} />
            {sidebarOpen && <span>Logout</span>}
          </button>
        </div>
      </aside>

      {/* Mobile Header */}
      <header className="dashboard-mobile-header">
        <button 
          className="mobile-menu-btn"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
        >
          <Menu size={24} />
        </button>
        <div className="mobile-logo">
          <span className="logo-icon">●</span>
          <span>MOONFIX</span>
        </div>
        <div className="mobile-user">
          {user?.name?.charAt(0) || 'U'}
        </div>
      </header>

      {/* Mobile Menu Overlay */}
      {mobileMenuOpen && (
        <div className="mobile-menu-overlay" onClick={() => setMobileMenuOpen(false)}>
          <motion.div 
            className="mobile-menu"
            initial={{ x: -300 }}
            animate={{ x: 0 }}
            onClick={e => e.stopPropagation()}
          >
            <div className="mobile-menu-header">
              <span className="logo-icon">●</span>
              <span>MOONFIX OS</span>
            </div>
            <nav className="mobile-menu-nav">
              {visibleNavItems.map(item => {
                const Icon = item.icon
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    <Icon size={20} />
                    <span>{item.label}</span>
                  </Link>
                )
              })}
              <button onClick={handleLogout}>
                <LogOut size={20} />
                <span>Logout</span>
              </button>
            </nav>
          </motion.div>
        </div>
      )}

      {/* Main Content */}
      <main className="dashboard-main">
        <Outlet />
      </main>
    </div>
  )
}