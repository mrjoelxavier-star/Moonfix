import { useState, useEffect, useCallback } from 'react'
import { motion } from 'framer-motion'
import { analyticsApi, bookingsApi, techniciansApi, inventoryApi } from '../services/api'
import { useOperationsLive } from '../hooks/useSocket'
import { 
  Clock, 
  Users, 
  Wrench, 
  Package, 
  AlertTriangle, 
  TrendingUp,
  TrendingDown,
  Activity,
  MapPin,
  CheckCircle,
  XCircle,
  Timer,
  AlertCircle as AlertIcon,
  ArrowRight
} from 'lucide-react'
import { Link } from 'react-router-dom'
import './OperationsDashboard.css'

export default function OperationsDashboard() {
  const { connected, bookings, setBookings, technicians, setTechnicians, alerts, clearAlerts } = useOperationsLive()
  const [data, setData] = useState({
    stats: { activeBookings: 0, delayedTechnicians: 0, slaBreaches: 0, pendingApprovals: 0 },
    bookings: [],
    technicians: [],
    alerts: [],
    loading: true
  })

  useEffect(() => {
    loadDashboard()
    const interval = setInterval(loadDashboard, 30000)
    return () => clearInterval(interval)
  }, [])

  // Sync real-time bookings
  useEffect(() => {
    if (bookings.length > 0) {
      setData(prev => ({ ...prev, bookings }))
    }
  }, [bookings])

  async function loadDashboard() {
    try {
      setData({
        stats: {
          activeBookings: 24,
          delayedTechnicians: 3,
          slaBreaches: 1,
          pendingApprovals: 8
        },
        bookings: [
          { id: 1, customer: 'John Abraham', service: 'AC Service', status: 'in_progress', time: '10:30 AM', technician: 'Rajesh Kumar', slaDeadline: new Date(Date.now() + 2*60*60*1000) },
          { id: 2, customer: 'Sarah Johnson', service: 'Refrigerator', status: 'assigned', time: '11:00 AM', technician: 'Murali', slaDeadline: new Date(Date.now() + 4*60*60*1000) },
          { id: 3, customer: 'Mike Chen', service: 'Washing Machine', status: 'pending', time: '11:30 AM', technician: null, slaDeadline: new Date(Date.now() + 1*60*60*1000) },
          { id: 4, customer: 'Lisa Wang', service: 'Dishwasher', status: 'delayed', time: 'Delayed', technician: 'Raj', slaDeadline: new Date(Date.now() - 30*60*1000) },
          { id: 5, customer: 'David Kumar', service: 'AC Service', status: 'completed', time: 'Completed', technician: 'Kumar S', slaDeadline: null }
        ],
        technicians: [
          { id: 1, name: 'Rajesh Kumar', status: 'busy', currentJob: 'John Abraham', location: 'T Nagar', jobsToday: 5 },
          { id: 2, name: 'Murali', status: 'enroute', currentJob: 'Sarah Johnson', location: 'Adyar', jobsToday: 4 },
          { id: 3, name: 'Raj', status: 'delayed', currentJob: 'Lisa Wang', location: 'Anna Nagar', jobsToday: 6 },
          { id: 4, name: 'Kumar S', status: 'available', currentJob: null, location: 'Base', jobsToday: 8 }
        ],
        alerts: [
          { id: 1, type: 'warning', message: 'SLA breach risk - Job #1247', time: '5 min ago' },
          { id: 2, type: 'danger', message: 'Technician Raj delayed > 2hrs', time: '12 min ago' },
          { id: 3, type: 'info', message: 'Low stock alert: AC Capacitor', time: '25 min ago' }
        ],
        loading: false
      })
    } catch (error) {
      console.error('Failed to load dashboard:', error)
      setData(prev => ({ ...prev, loading: false }))
    }
  }

  // Calculate SLA countdown
  const getSlaCountdown = useCallback((deadline) => {
    if (!deadline) return null
    const now = new Date()
    const diff = deadline - now
    if (diff < 0) return { text: 'OVERDUE', status: 'danger' }
    const hours = Math.floor(diff / (1000 * 60 * 60))
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60))
    if (hours < 1) return { text: `${minutes}m`, status: minutes < 30 ? 'danger' : 'warning' }
    if (hours < 4) return { text: `${hours}h`, status: 'warning' }
    return { text: `${hours}h`, status: 'ok' }
  }, [])

  return (
    <div className="operations-dashboard">
      {/* Header */}
      <div className="dashboard-header">
        <div>
          <h1>Operations Command Center</h1>
          <p>Real-time operational intelligence</p>
        </div>
        <div className="header-right">
          <div className={`connection-status ${connected ? 'connected' : 'disconnected'}`}>
            {connected ? <Activity size={16} /> : <AlertIcon size={16} />}
            {connected ? 'Live' : 'Offline'}
          </div>
          <div className="header-time">
            <Clock size={18} />
            {new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="stats-grid">
        <StatCard 
          icon={Activity}
          label="Active Inspections"
          value={data.stats.activeBookings}
          trend="+12%"
          color="info"
        />
        <StatCard 
          icon={AlertTriangle}
          label="Delayed Technicians"
          value={data.stats.delayedTechnicians}
          trend="-2"
          color="warning"
        />
        <StatCard 
          icon={XCircle}
          label="SLA Breaches"
          value={data.stats.slaBreaches}
          trend="+1"
          color="danger"
        />
        <StatCard 
          icon={CheckCircle}
          label="Pending Approvals"
          value={data.stats.pendingApprovals}
          trend="+5"
          color="success"
        />
      </div>

      {/* Main Content Grid */}
      <div className="content-grid">
        {/* Live Bookings with SLA */}
        <div className="dashboard-card live-bookings">
          <div className="card-header">
            <h2>Live Inspections</h2>
            <div className="live-indicator">
              <span className="pulse" /> LIVE
            </div>
          </div>
          <div className="card-content">
            <table className="bookings-table">
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Service</th>
                  <th>Status</th>
                  <th>SLA</th>
                  <th>Time</th>
                  <th>Technician</th>
                </tr>
              </thead>
              <tbody>
                {data.bookings.map(booking => {
                  const countdown = getSlaCountdown(booking.slaDeadline)
                  return (
                    <tr key={booking.id} className={countdown?.status === 'danger' ? 'sla-danger' : ''}>
                      <td className="customer-name">{booking.customer}</td>
                      <td>{booking.service}</td>
                      <td>
                        <span className={`status-badge ${booking.status}`}>
                          {booking.status.replace('_', ' ')}
                        </span>
                      </td>
                      <td>
                        {countdown ? (
                          <span className={`sla-countdown ${countdown.status}`}>
                            <Timer size={12} />
                            {countdown.text}
                          </span>
                        ) : '-'}
                      </td>
                      <td>{booking.time}</td>
                      <td>{booking.technician || '-'}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Technician Status */}
        <div className="dashboard-card technician-status">
          <div className="card-header">
            <h2>Technician Status</h2>
            <Users size={18} />
          </div>
          <div className="card-content">
            <div className="technician-list">
              {data.technicians.map(tech => (
                <div key={tech.id} className={`technician-card ${tech.status}`}>
                  <div className="tech-info">
                    <span className="tech-name">{tech.name}</span>
                    <span className="tech-location">
                      <MapPin size={12} />
                      {tech.location}
                    </span>
                  </div>
                  <div className="tech-status">
                    <span className={`status-dot ${tech.status}`} />
                    <span className="status-text">{tech.status}</span>
                  </div>
                  <div className="tech-job">
                    {tech.currentJob || 'Available'}
                  </div>
                  <div className="tech-jobs-count">
                    {tech.jobsToday} jobs today
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Alerts Panel */}
        <div className="dashboard-card alerts-panel">
          <div className="card-header">
            <h2>Operational Alerts</h2>
            <span className="alert-count">{alerts.length + data.alerts.length}</span>
          </div>
          <div className="card-content">
            <div className="alerts-list">
              {/* Real-time alerts */}
              {alerts.map(alert => (
                <div key={alert.id} className={`alert-item ${alert.type}`}>
                  <AlertTriangle size={16} />
                  <div className="alert-content">
                    <span className="alert-message">{alert.message}</span>
                    <span className="alert-time">{alert.timestamp}</span>
                  </div>
                </div>
              ))}
              {/* Static alerts */}
              {data.alerts.map(alert => (
                <div key={alert.id} className={`alert-item ${alert.type}`}>
                  <AlertTriangle size={16} />
                  <div className="alert-content">
                    <span className="alert-message">{alert.message}</span>
                    <span className="alert-time">{alert.time}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="dashboard-card quick-actions">
          <div className="card-header">
            <h2>Quick Actions</h2>
          </div>
          <div className="card-content">
            <div className="action-buttons">
              <Link to="/dashboard/operations/new-booking" className="action-btn">
                <Wrench size={20} />
                <span>New Inspection</span>
              </Link>
              <Link to="/dashboard/operations/inventory" className="action-btn">
                <Package size={20} />
                <span>Inventory</span>
              </Link>
              <Link to="/dashboard/operations/technicians" className="action-btn">
                <Users size={20} />
                <span>Technicians</span>
              </Link>
              <Link to="/dashboard/operations/reports" className="action-btn">
                <TrendingUp size={20} />
                <span>Reports</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function StatCard({ icon: Icon, label, value, trend, color }) {
  const isPositive = color === 'success' || !trend?.includes('-')
  const trendIcon = isPositive ? TrendingUp : TrendingDown

  return (
    <motion.div 
      className={`stat-card ${color}`}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <div className="stat-icon">
        <Icon size={24} />
      </div>
      <div className="stat-content">
        <span className="stat-value">{value}</span>
        <span className="stat-label">{label}</span>
      </div>
      <div className="stat-trend">
        <trendIcon size={14} />
        {trend}
      </div>
    </motion.div>
  )
}