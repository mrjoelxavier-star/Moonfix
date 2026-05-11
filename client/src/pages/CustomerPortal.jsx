import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { bookingsApi, publicApi } from '../services/api'
import { 
  Home,
  Clock,
  CheckCircle,
  MapPin,
  Phone,
  Wrench,
  Package,
  ChevronRight,
  Calendar,
  DollarSign,
  Truck,
  AlertCircle
} from 'lucide-react'
import './CustomerPortal.css'

export default function CustomerPortal() {
  const { phone } = useParams()
  
  const [bookings, setBookings] = useState([])
  const [selectedBooking, setSelectedBooking] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (phone) {
      loadBookings()
    }
  }, [phone])

  async function loadBookings() {
    try {
      setLoading(true)
      // Try API first
      try {
        const response = await bookingsApi.getByPhone(phone)
        if (response.data?.length > 0) {
          setBookings(response.data)
          setSelectedBooking(response.data[0])
          return
        }
      } catch (e) {
        console.log('Using demo data')
      }
      
      // Demo data
      setBookings([
        {
          id: 1247,
          service_type: 'AC Service',
          status: 'in_progress',
          preferred_date: new Date().toISOString(),
          preferred_time: '10:00 AM',
          address: '123 Main Street, Chennai',
          technician: { name: 'Rajesh Kumar', phone: '9876543210' },
          amount_collected: 0,
          timeline: [
            { status: 'pending', time: new Date(Date.now() - 2*60*60*1000), note: 'Booking created' },
            { status: 'assigned', time: new Date(Date.now() - 60*60*1000), note: 'Technician assigned' },
            { status: 'in_progress', time: new Date(), note: 'Technician arrived' }
          ]
        },
        {
          id: 1243,
          service_type: 'Refrigerator',
          status: 'completed',
          preferred_date: new Date(Date.now() - 7*24*60*60*1000).toISOString(),
          preferred_time: '2:00 PM',
          address: '123 Main Street, Chennai',
          technician: { name: 'Murali' },
          amount_collected: 650,
          timeline: [
            { status: 'pending', time: new Date(Date.now() - 7*24*60*60*1000), note: 'Service completed' },
            { status: 'completed', time: new Date(Date.now() - 7*24*60*60*1000), note: 'Payment collected' }
          ]
        }
      ])
      setSelectedBooking({
        id: 1247,
        service_type: 'AC Service',
        status: 'in_progress',
        preferred_date: new Date().toISOString(),
        preferred_time: '10:00 AM',
        address: '123 Main Street, Chennai',
        technician: { name: 'Rajesh Kumar', phone: '9876543210' },
        amount_collected: 0,
        timeline: [
          { status: 'pending', time: new Date(Date.now() - 2*60*60*1000), note: 'Booking created' },
          { status: 'assigned', time: new Date(Date.now() - 60*60*1000), note: 'Technician assigned - Rajesh Kumar' },
          { status: 'in_progress', time: new Date(), note: 'Technician arrived, work in progress' }
        ]
      })
    } catch (error) {
      console.error('Load error:', error)
    } finally {
      setLoading(false)
    }
  }

  function getStatusIcon(status) {
    switch(status) {
      case 'completed': return <CheckCircle size={16} />
      case 'in_progress': return <Wrench size={16} />
      case 'assigned': return <Truck size={16} />
      case 'pending': return <Clock size={16} />
      default: return <Clock size={16} />
    }
  }

  function getStatusColor(status) {
    switch(status) {
      case 'completed': return 'success'
      case 'in_progress': return 'info'
      case 'assigned': return 'warning'
      case 'pending': return 'default'
      default: return 'default'
    }
  }

  if (loading) {
    return (
      <div className="customer-portal loading">
        <div className="loading-spinner">Loading your bookings...</div>
      </div>
    )
  }

  return (
    <div className="customer-portal">
      {/* Header */}
      <div className="portal-header">
        <div className="logo">
          <span className="moon-icon">🌙</span>
          <span>MOONFIX</span>
        </div>
        <Link to="/" className="btn-home">
          <Home size={20} />
        </Link>
      </div>

      {/* Active Booking */}
      {selectedBooking && selectedBooking.status !== 'completed' && (
        <motion.div 
          className="active-booking"
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
        >
          <div className="booking-card-header">
            <div className="service-info">
              <h1>{selectedBooking.service_type}</h1>
              <span className="booking-id">#{selectedBooking.id}</span>
            </div>
            <div className={`status-badge ${getStatusColor(selectedBooking.status)}`}>
              {getStatusIcon(selectedBooking.status)}
              {selectedBooking.status.replace('_', ' ')}
            </div>
          </div>

          <div className="booking-details">
            <div className="detail-row">
              <Calendar size={16} />
              <span>
                {new Date(selectedBooking.preferred_date).toLocaleDateString('en-IN', { 
                  weekday: 'long', month: 'short', day: 'numeric' 
                })} at {selectedBooking.preferred_time}
              </span>
            </div>
            <div className="detail-row">
              <MapPin size={16} />
              <span>{selectedBooking.address}</span>
            </div>
            {selectedBooking.technician && (
              <div className="detail-row tech">
                <Wrench size={16} />
                <span>{selectedBooking.technician.name}</span>
                {selectedBooking.technician.phone && (
                  <a href={`tel:${selectedBooking.technician.phone}`}>
                    <Phone size={16} />
                  </a>
                )}
              </div>
            )}
          </div>

          {/* Progress Timeline */}
          <div className="booking-timeline">
            {selectedBooking.timeline?.map((event, index) => (
              <div key={index} className={`timeline-event ${index === selectedBooking.timeline.length - 1 ? 'current' : ''}`}>
                <div className="timeline-dot">
                  {getStatusIcon(event.status)}
                </div>
                <div className="timeline-content">
                  <span className="timeline-note">{event.note}</span>
                  <span className="timeline-time">
                    {new Date(event.time).toLocaleTimeString('en-IN', { 
                      hour: '2-digit', minute: '2-digit' 
                    })}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      )}

      {/* Past Bookings */}
      <div className="past-bookings">
        <h2>Service History</h2>
        <div className="bookings-list">
          {bookings.map(booking => (
            <div 
              key={booking.id} 
              className="booking-item"
              onClick={() => setSelectedBooking(booking)}
            >
              <div className="item-main">
                <span className="item-service">{booking.service_type}</span>
                <span className="item-date">
                  {new Date(booking.preferred_date).toLocaleDateString('en-IN', { 
                    month: 'short', day: 'numeric' 
                  })}
                </span>
              </div>
              <div className="item-meta">
                <span className={`item-status ${getStatusColor(booking.status)}`}>
                  {booking.status.replace('_', ' ')}
                </span>
                {booking.amount_collected > 0 && (
                  <span className="item-amount">₹{booking.amount_collected}</span>
                )}
              </div>
              <ChevronRight size={18} className="item-arrow" />
            </div>
          ))}
        </div>
      </div>

      {/* Actions */}
      <div className="portal-actions">
        <Link to={`/booking?phone=${phone}`} className="btn-new-booking">
          <Wrench size={20} />
          Book New Service
        </Link>
      </div>
    </div>
  )
}