import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { CheckCircle, Home, Calendar, Phone, FileText } from 'lucide-react'
import './BookingConfirmationPage.css'

export default function BookingConfirmationPage() {
  const navigate = useNavigate()
  const [booking, setBooking] = useState(null)

  useEffect(() => {
    const bookingId = sessionStorage.getItem('booking_id')
    if (!bookingId) {
      navigate('/booking')
      return
    }

    // In production, fetch booking details
    setBooking({
      id: bookingId,
      status: 'confirmed',
      serviceType: 'AC Service',
      createdAt: new Date().toISOString()
    })
  }, [])

  if (!booking) return null

  return (
    <div className="confirmation-page">
      <motion.div 
        className="confirmation-card"
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5 }}
      >
        <div className="success-icon">
          <CheckCircle size={64} />
        </div>
        
        <h1>Booking Confirmed!</h1>
        <p className="confirmation-subtitle">
          Your service request has been received and is being processed
        </p>

        <div className="booking-id">
          <span className="label">Booking ID</span>
          <span className="value">MF{booking.id.slice(0, 8).toUpperCase()}</span>
        </div>

        <div className="next-steps">
          <h3>What happens next?</h3>
          <ul>
            <li>
              <span className="step-number">1</span>
              <span>Our team will contact you to confirm the appointment</span>
            </li>
            <li>
              <span className="step-number">2</span>
              <span>A technician will be assigned based on your location</span>
            </li>
            <li>
              <span className="step-number">3</span>
              <span>You'll receive an SMS with technician details before arrival</span>
            </li>
          </ul>
        </div>

        <div className="confirmation-actions">
          <Link to="/" className="btn btn-secondary">
            <Home size={18} />
            Back to Home
          </Link>
          <Link to="/booking" className="btn btn-primary">
            <Calendar size={18} />
            Book Another
          </Link>
        </div>
      </motion.div>
    </div>
  )
}