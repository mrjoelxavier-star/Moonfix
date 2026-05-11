import { useState, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import { Wrench, MapPin, Clock, Package, DollarSign, CheckCircle, AlertCircle } from 'lucide-react'
import './TechnicianDashboard.css'

export default function TechnicianDashboard() {
  const { user } = useAuth()
  const [todayJobs, setTodayJobs] = useState([])
  const [walletData, setWalletData] = useState({ balance: 0, pending: 0, collected: 0 })

  useEffect(() => {
    loadDashboard()
  }, [])

  function loadDashboard() {
    setTodayJobs([
      { id: 1, customer: 'John Abraham', address: '12 MG Road, T Nagar', service: 'AC Service', status: 'completed', time: '9:00 AM', amount: 450 },
      { id: 2, customer: 'Sarah Johnson', address: '45 Temple Road, Anna Nagar', service: 'Refrigerator', status: 'in_progress', time: '11:00 AM', amount: 350 },
      { id: 3, customer: 'Mike Chen', address: '78 Garden Area, Nungambakkam', service: 'Washing Machine', status: 'pending', time: '2:00 PM', amount: 500 },
      { id: 4, customer: 'Lisa Wang', address: '23 Main Street, Mylapore', service: 'Dishwasher', status: 'pending', time: '4:00 PM', amount: 400 }
    ])

    setWalletData({
      balance: 2450,
      pending: 850,
      collected: 3200
    })
  }

  function getStatusColor(status) {
    switch(status) {
      case 'completed': return 'success'
      case 'in_progress': return 'info'
      case 'pending': return 'warning'
      case 'delayed': return 'danger'
      default: return ''
    }
  }

  return (
    <div className="technician-dashboard">
      <div className="dashboard-header">
        <div>
          <h1>Today's Route</h1>
          <p>{new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
        </div>
        <div className="jobs-summary">
          <span className="completed-count">{todayJobs.filter(j => j.status === 'completed').length}</span>
          <span>/</span>
          <span>{todayJobs.length}</span>
          <span>jobs</span>
        </div>
      </div>

      {/* Wallet Card */}
      <div className="wallet-card">
        <div className="wallet-header">
          <DollarSign size={20} />
          <span>Wallet</span>
        </div>
        <div className="wallet-balance">
          <span className="balance-label">Today's Collection</span>
          <span className="balance-amount">₹{walletData.collected}</span>
        </div>
        <div className="wallet-details">
          <div className="wallet-item">
            <span>Settled</span>
            <span>₹{walletData.collected - walletData.pending}</span>
          </div>
          <div className="wallet-item pending">
            <span>Pending</span>
            <span>₹{walletData.pending}</span>
          </div>
        </div>
      </div>

      {/* Jobs List */}
      <div className="jobs-section">
        <h2>Assigned Jobs</h2>
        <div className="jobs-list">
          {todayJobs.map(job => (
            <div key={job.id} className={`job-card ${job.status}`}>
              <div className="job-time">
                <Clock size={14} />
                {job.time}
              </div>
              <div className="job-header">
                <h3>{job.customer}</h3>
                <span className={`status-badge ${getStatusColor(job.status)}`}>
                  {job.status.replace('_', ' ')}
                </span>
              </div>
              <div className="job-address">
                <MapPin size={14} />
                {job.address}
              </div>
              <div className="job-details">
                <span className="job-service">{job.service}</span>
                <span className="job-amount">₹{job.amount}</span>
              </div>
              {job.status !== 'completed' && (
                <div className="job-actions">
                  <button className="btn btn-primary">Start Job</button>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}