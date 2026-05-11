import { useState, useEffect } from 'react'
import { Users, Phone, FileText, Clock, TrendingUp, AlertCircle } from 'lucide-react'
import './SalesDashboard.css'

export default function SalesDashboard() {
  const [stats, setStats] = useState({
    newInquiries: 12,
    followUps: 8,
    quotations: 5,
    conversions: 3
  })
  const [inquiries, setInquiries] = useState([
    { id: 1, customer: 'John Abraham', phone: '9876543210', service: 'AC Service', status: 'new', date: 'Today' },
    { id: 2, customer: 'Sarah Johnson', phone: '9876543211', service: 'Refrigerator', status: 'followup', date: 'Yesterday' },
    { id: 3, customer: 'Mike Chen', phone: '9876543212', service: 'Washing Machine', status: 'quoted', date: '2 days ago' }
  ])

  return (
    <div className="sales-dashboard">
      <div className="dashboard-header">
        <h1>Sales CRM</h1>
        <p>Inquiry management & follow-ups</p>
      </div>

      <div className="stats-grid">
        <StatCard icon={Phone} label="New Inquiries" value={stats.newInquiries} color="info" />
        <StatCard icon={Clock} label="Follow-ups Due" value={stats.followUps} color="warning" />
        <StatCard icon={FileText} label="Quotations" value={stats.quotations} color="success" />
        <StatCard icon={TrendingUp} label="Conversions" value={stats.conversions} color="success" />
      </div>

      <div className="inquiries-section">
        <div className="section-header">
          <h2>Recent Inquiries</h2>
          <button className="btn btn-primary">New Inquiry</button>
        </div>
        <div className="inquiries-list">
          {inquiries.map(inquiry => (
            <div key={inquiry.id} className="inquiry-card">
              <div className="inquiry-main">
                <h3>{inquiry.customer}</h3>
                <span className="inquiry-service">{inquiry.service}</span>
              </div>
              <div className="inquiry-details">
                <span>{inquiry.phone}</span>
                <span>{inquiry.date}</span>
              </div>
              <div className="inquiry-actions">
                <button className="btn btn-secondary">View</button>
                <button className="btn btn-primary">Schedule</button>
              </div>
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