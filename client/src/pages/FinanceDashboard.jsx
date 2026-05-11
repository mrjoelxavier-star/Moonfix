import { useState, useEffect } from 'react'
import { Wallet, TrendingUp, Clock, AlertTriangle, DollarSign } from 'lucide-react'
import './FinanceDashboard.css'

export default function FinanceDashboard() {
  const [stats, setStats] = useState({
    totalCollection: 124500,
    pendingSettlement: 45000,
    todayCollection: 28500,
    overdueAmount: 12500
  })

  const [wallets, setWallets] = useState([
    { id: 1, technician: 'Rajesh Kumar', collected: 12500, settled: 10000, pending: 2500, status: 'current' },
    { id: 2, technician: 'Murali', collected: 8200, settled: 8200, pending: 0, status: 'settled' },
    { id: 3, technician: 'Raj', collected: 15600, settled: 10000, pending: 5600, status: 'overdue' },
    { id: 4, technician: 'Kumar S', collected: 9800, settled: 9800, pending: 0, status: 'settled' }
  ])

  return (
    <div className="finance-dashboard">
      <div className="dashboard-header">
        <h1>Finance Dashboard</h1>
        <p>Wallet & collection management</p>
      </div>

      <div className="stats-grid">
        <StatCard icon={DollarSign} label="Total Collection" value={`₹${stats.totalCollection.toLocaleString()}`} color="success" />
        <StatCard icon={Clock} label="Pending Settlement" value={`₹${stats.pendingSettlement.toLocaleString()}`} color="warning" />
        <StatCard icon={TrendingUp} label="Today" value={`₹${stats.todayCollection.toLocaleString()}`} color="info" />
        <StatCard icon={AlertTriangle} label="Overdue" value={`₹${stats.overdueAmount.toLocaleString()}`} color="danger" />
      </div>

      <div className="wallets-section">
        <div className="section-header">
          <h2>Technician Wallets</h2>
        </div>
        <div className="wallets-list">
          {wallets.map(wallet => (
            <div key={wallet.id} className={`wallet-card ${wallet.status}`}>
              <div className="wallet-info">
                <h3>{wallet.technician}</h3>
                <span className={`status-badge ${wallet.status}`}>
                  {wallet.status}
                </span>
              </div>
              <div className="wallet-details">
                <div className="wallet-item">
                  <span>Collected</span>
                  <span>₹{wallet.collected}</span>
                </div>
                <div className="wallet-item">
                  <span>Settled</span>
                  <span>₹{wallet.settled}</span>
                </div>
                <div className="wallet-item pending">
                  <span>Pending</span>
                  <span>₹{wallet.pending}</span>
                </div>
              </div>
              {wallet.pending > 0 && (
                <button className="btn btn-primary">Settle Now</button>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function StatCard({ icon: Icon, label, value, color }) {
  return (
    <div className={`stat-card ${color}`}>
      <div className="stat-icon"><Icon size={20} /></div>
      <div className="stat-content">
        <span className="stat-value">{value}</span>
        <span className="stat-label">{label}</span>
      </div>
    </div>
  )
}