import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { customerApi } from '../services/api'
import { 
  Phone, 
  Mail, 
  MapPin, 
  Calendar,
  Clock,
  Wrench,
  Shield,
  FileText,
  ChevronLeft,
  Plus,
  Edit
} from 'lucide-react'
import './CustomerProfile.css'

export default function CustomerProfile() {
  const { id } = useParams()
  const [customer, setCustomer] = useState(null)
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('overview')

  useEffect(() => {
    if (id) {
      loadCustomer(id)
    }
  }, [id])

  async function loadCustomer(customerId) {
    try {
      const response = await customerApi.getById(customerId)
      setCustomer(response.data)
    } catch (error) {
      console.error('Failed to load customer:', error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="customer-profile loading">
        <div className="loading-spinner">Loading...</div>
      </div>
    )
  }

  if (!customer) {
    return (
      <div className="customer-profile error">
        <h2>Customer not found</h2>
        <Link to="/dashboard/sales">Back to CRM</Link>
      </div>
    )
  }

  const customerData = customer.customer || customer

  return (
    <div className="customer-profile">
      {/* Header */}
      <div className="profile-header">
        <Link to="/dashboard/sales" className="back-link">
          <ChevronLeft size={20} /> Back to CRM
        </Link>
        <div className="profile-info">
          <h1>{customerData.name}</h1>
          <p>{customerData.phone}</p>
        </div>
        <div className="profile-actions">
          <button className="btn btn-secondary">
            <Edit size={18} /> Edit
          </button>
          <Link to="/booking" className="btn btn-primary">
            <Plus size={18} /> New Booking
          </Link>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="quick-stats">
        <StatCard icon={Phone} label="Phone" value={customerData.phone} />
        <StatCard icon={Mail} label="Email" value={customerData.email || '-'} />
        <StatCard icon={MapPin} label="Zone" value={customerData.zone || '-'} />
        <StatCard icon={Shield} label="AMC Status" value={customer.amc?.length > 0 ? 'Active' : 'None'} color={customer.amc?.length > 0 ? 'success' : 'default'} />
      </div>

      {/* Tabs */}
      <div className="profile-tabs">
        <button 
          className={activeTab === 'overview' ? 'active' : ''} 
          onClick={() => setActiveTab('overview')}
        >
          Overview
        </button>
        <button 
          className={activeTab === 'timeline' ? 'active' : ''} 
          onClick={() => setActiveTab('timeline')}
        >
          Timeline
        </button>
        <button 
          className={activeTab === 'bookings' ? 'active' : ''} 
          onClick={() => setActiveTab('bookings')}
        >
          Bookings
        </button>
      </div>

      {/* Tab Content */}
      <div className="tab-content">
        {activeTab === 'overview' && (
          <motion.div 
            className="overview-tab"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
          >
            {/* Service History */}
            <div className="section">
              <h3>Service History</h3>
              {customer.serviceHistory?.length > 0 ? (
                <div className="history-list">
                  {customer.serviceHistory.map((record, index) => (
                    <div key={index} className="history-item">
                      <div className="history-icon">
                        <Wrench size={16} />
                      </div>
                      <div className="history-details">
                        <span className="history-type">{record.service_type}</span>
                        <span className="history-resolution">{record.resolution}</span>
                        <span className="history-meta">
                          {record.technician_name} • ₹{record.amount} • {new Date(record.created_at).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="no-data">No service history</p>
              )}
            </div>

            {/* AMC Contracts */}
            {customer.amc?.length > 0 && (
              <div className="section">
                <h3>AMC Contracts</h3>
                <div className="amc-list">
                  {customer.amc.map(amc => (
                    <div key={amc.id} className="amc-card">
                      <div className="amc-header">
                        <span className="amc-plan">{amc.plan_type}</span>
                        <span className={`amc-status ${amc.status}`}>{amc.status}</span>
                      </div>
                      <div className="amc-details">
                        <span>{new Date(amc.start_date).toLocaleDateString()} - {new Date(amc.end_date).toLocaleDateString()}</span>
                        <span>₹{amc.total_amount}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Warranties */}
            {customer.warranties?.length > 0 && (
              <div className="section">
                <h3>Warranty Records</h3>
                <div className="warranty-list">
                  {customer.warranties.map(w => (
                    <div key={w.id} className="warranty-card">
                      <span className="warranty-appliance">{w.appliance_type}</span>
                      <span className="warranty-brand">{w.brand} {w.model}</span>
                      <span className="warranty-expiry">Expires: {new Date(w.expiry_date).toLocaleDateString()}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </motion.div>
        )}

        {activeTab === 'timeline' && (
          <motion.div 
            className="timeline-tab"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
          >
            <div className="timeline">
              {/* Combined timeline from bookings */}
              {customer.bookings?.map(booking => (
                <div key={booking.id} className="timeline-item">
                  <div className="timeline-dot" />
                  <div className="timeline-content">
                    <span className="timeline-date">{new Date(booking.created_at).toLocaleDateString()}</span>
                    <span className="timeline-title">{booking.service_type}</span>
                    <span className="timeline-status">{booking.status}</span>
                    <span className="timeline-tech">{booking.technician_name}</span>
                  </div>
                </div>
              ))}
              {(!customer.bookings || customer.bookings.length === 0) && (
                <p className="no-data">No timeline data</p>
              )}
            </div>
          </motion.div>
        )}

        {activeTab === 'bookings' && (
          <motion.div 
            className="bookings-tab"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
          >
            {customer.bookings?.length > 0 ? (
              <div className="bookings-list">
                {customer.bookings.map(booking => (
                  <div key={booking.id} className="booking-card">
                    <div className="booking-header">
                      <span className="booking-id">#{booking.id}</span>
                      <span className={`booking-status ${booking.status}`}>{booking.status}</span>
                    </div>
                    <div className="booking-details">
                      <span>{booking.service_type}</span>
                      <span>{new Date(booking.preferred_date).toLocaleDateString()}</span>
                    </div>
                    <div className="booking-tech">
                      Assigned: {booking.technician_name || 'Unassigned'}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="no-data">No bookings</p>
            )}
          </motion.div>
        )}
      </div>
    </div>
  )
}

function StatCard({ icon: Icon, label, value, color }) {
  return (
    <div className={`stat-card ${color || ''}`}>
      <Icon size={16} />
      <div className="stat-content">
        <span className="stat-label">{label}</span>
        <span className="stat-value">{value}</span>
      </div>
    </div>
  )
}