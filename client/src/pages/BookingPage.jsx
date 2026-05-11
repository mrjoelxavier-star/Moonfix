import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { publicApi } from '../services/api'
import { Phone, MapPin, Calendar, Wrench, ChevronRight, Check, AlertCircle, Shield, FileText, Clock } from 'lucide-react'
import './BookingPage.css'

const SERVICE_TYPES = [
  { id: 'ac', name: 'AC Service', icon: '❄️', categories: ['Split AC', 'Window AC', 'Central AC', 'Tower AC'] },
  { id: 'refrigerator', name: 'Refrigerator', icon: '🧊', categories: ['Single Door', 'Double Door', 'Side-by-Side', 'Deep Freezer'] },
  { id: 'washing', name: 'Washing Machine', icon: '👕', categories: ['Front Load', 'Top Load', 'Semi Automatic', 'Dryer'] },
  { id: 'microwave', name: 'Microwave', icon: '🍽️', categories: ['Solo', 'Grill', 'Convection', 'Built-in'] },
  { id: 'dishwasher', name: 'Dishwasher', icon: '🍴', categories: ['Free Standing', 'Built-in'] },
  { id: 'waterheater', name: 'Water Heater', icon: '🚿', categories: ['Instant', 'Storage', 'Solar'] }
]

export default function BookingPage() {
  const navigate = useNavigate()
  const [step, setStep] = useState(1)
  const [loading, setLoading] = useState(false)
  const [existingCustomer, setExistingCustomer] = useState(null)
  const [error, setError] = useState('')

  const [formData, setFormData] = useState({
    phone: '',
    name: '',
    email: '',
    address: '',
    landmark: '',
    serviceType: '',
    serviceCategory: '',
    issue: '',
    preferredDate: '',
    preferredTime: ''
  })

  // Check phone for duplicate detection
  useEffect(() => {
    if (formData.phone.length >= 10) {
      checkPhone()
    } else {
      setExistingCustomer(null)
    }
  }, [formData.phone])

  async function checkPhone() {
    try {
      // Try full lookup first (new endpoint)
      const response = await publicApi.getCustomer(formData.phone)
      if (response.data.exists) {
        setExistingCustomer(response.data)
        setFormData(prev => ({
          ...prev,
          name: response.data.profile.name || prev.name,
          email: response.data.profile.email || prev.email,
          address: response.data.profile.address || prev.address
        }))
        return
      }
      
      // Fallback to basic check
      const basicResponse = await publicApi.checkPhone(formData.phone)
      if (basicResponse.data.exists) {
        setExistingCustomer({ ...basicResponse.data, profile: basicResponse.data.customer })
        setFormData(prev => ({
          ...prev,
          name: basicResponse.data.customer.name || prev.name,
          email: basicResponse.data.customer.email || prev.email,
          address: basicResponse.data.customer.address || prev.address
        }))
      } else {
        setExistingCustomer(null)
      }
    } catch (err) {
      setExistingCustomer(null)
    }
  }

  function handleChange(e) {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
    setError('')
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')

    if (step === 1 && !formData.phone) {
      setError('Please enter your phone number')
      return
    }
    if (step === 1 && !formData.name) {
      setError('Please enter your name')
      return
    }

    if (step === 2 && !formData.serviceType) {
      setError('Please select a service type')
      return
    }

    if (step === 3 && !formData.preferredDate) {
      setError('Please select a preferred date')
      return
    }

    if (step < 4) {
      setStep(step + 1)
      return
    }

    // Submit booking
    setLoading(true)
    try {
      const response = await publicApi.createBooking(formData)
      sessionStorage.setItem('booking_id', response.data.booking.id)
      navigate('/booking/confirmation')
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create booking')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="booking-page">
      <div className="booking-container">
        {/* Progress Steps */}
        <div className="booking-progress">
          <ProgressStep number={1} label="Contact" active={step >= 1} completed={step > 1} icon={Phone} />
          <ProgressStep number={2} label="Service" active={step >= 2} completed={step > 2} icon={Wrench} />
          <ProgressStep number={3} label="Schedule" active={step >= 3} completed={step > 3} icon={Calendar} />
          <ProgressStep number={4} label="Confirm" active={step >= 4} completed={step > 4} icon={Check} />
        </div>

        {/* Error Message */}
        <AnimatePresence>
          {error && (
            <motion.div 
              className="booking-error"
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
            >
              <AlertCircle size={18} />
              {error}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Existing Customer Alert */}
        <AnimatePresence>
          {existingCustomer && existingCustomer.exists && (
            <motion.div 
              className="existing-customer"
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
            >
              <Check size={18} />
              <div className="existing-customer-content">
                <span>Welcome back, {existingCustomer.profile?.name || existingCustomer.name}!</span>
                {existingCustomer.amc?.length > 0 && (
                  <span className="amc-badge">
                    <Shield size={12} />
                    Active AMC: {existingCustomer.amc[0].plan_type}
                  </span>
                )}
                {existingCustomer.serviceHistory?.length > 0 && (
                  <span className="service-count">
                    <FileText size={12} />
                    {existingCustomer.serviceHistory.length} previous services
                  </span>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* AMC Expiry Warning */}
        <AnimatePresence>
          {existingCustomer && existingCustomer.amc?.some(amc => {
            const endDate = new Date(amc.end_date)
            const daysLeft = Math.ceil((endDate - new Date()) / (1000 * 60 * 60 * 24))
            return daysLeft <= 30
          }) && (
            <motion.div 
              className="amc-warning"
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
            >
              <AlertCircle size={18} />
              <span>Your AMC is expiring soon! Renew to avoid service charges.</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Form Steps */}
        <form onSubmit={handleSubmit}>
          <AnimatePresence mode="wait">
            {step === 1 && (
              <motion.div
                key="step1"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="booking-step"
              >
                <h2>Contact Information</h2>
                <p>We'll use this to identify your account and track service history</p>

                <div className="form-group">
                  <label>Phone Number *</label>
                  <input
                    type="tel"
                    name="phone"
                    placeholder="Enter 10-digit phone number"
                    value={formData.phone}
                    onChange={handleChange}
                    maxLength={10}
                  />
                </div>

                <div className="form-group">
                  <label>Your Name *</label>
                  <input
                    type="text"
                    name="name"
                    placeholder="Full name"
                    value={formData.name}
                    onChange={handleChange}
                  />
                </div>

                <div className="form-group">
                  <label>Email Address</label>
                  <input
                    type="email"
                    name="email"
                    placeholder="email@example.com"
                    value={formData.email}
                    onChange={handleChange}
                  />
                </div>

                <div className="form-group">
                  <label>Address *</label>
                  <textarea
                    name="address"
                    placeholder="Full service address"
                    value={formData.address}
                    onChange={handleChange}
                    rows={3}
                  />
                </div>

                <div className="form-group">
                  <label>Landmark (Optional)</label>
                  <input
                    type="text"
                    name="landmark"
                    placeholder="Nearby landmark"
                    value={formData.landmark}
                    onChange={handleChange}
                  />
                </div>
              </motion.div>
            )}

            {step === 2 && (
              <motion.div
                key="step2"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="booking-step"
              >
                <h2>Select Service</h2>
                <p>Choose the appliance type and describe the issue</p>

                <div className="service-grid">
                  {SERVICE_TYPES.map(service => (
                    <button
                      key={service.id}
                      type="button"
                      className={`service-option ${formData.serviceType === service.id ? 'selected' : ''}`}
                      onClick={() => setFormData(prev => ({ ...prev, serviceType: service.id }))}
                    >
                      <span className="service-icon">{service.icon}</span>
                      <span className="service-name">{service.name}</span>
                    </button>
                  ))}
                </div>

                {formData.serviceType && (
                  <motion.div 
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    className="category-select"
                  >
                    <label>Appliance Category</label>
                    <select
                      name="serviceCategory"
                      value={formData.serviceCategory}
                      onChange={handleChange}
                    >
                      <option value="">Select category</option>
                      {SERVICE_TYPES.find(s => s.id === formData.serviceType)?.categories.map(cat => (
                        <option key={cat} value={cat}>{cat}</option>
                      ))}
                    </select>
                  </motion.div>
                )}

                <div className="form-group">
                  <label>Describe the Issue</label>
                  <textarea
                    name="issue"
                    placeholder="Describe what's wrong with your appliance..."
                    value={formData.issue}
                    onChange={handleChange}
                    rows={4}
                  />
                </div>
              </motion.div>
            )}

            {step === 3 && (
              <motion.div
                key="step3"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="booking-step"
              >
                <h2>Schedule Appointment</h2>
                <p>Choose your preferred date and time slot</p>

                <div className="form-group">
                  <label>Preferred Date *</label>
                  <input
                    type="date"
                    name="preferredDate"
                    value={formData.preferredDate}
                    onChange={handleChange}
                    min={new Date().toISOString().split('T')[0]}
                  />
                </div>

                <div className="form-group">
                  <label>Preferred Time Slot</label>
                  <div className="time-slots">
                    {['9 AM - 12 PM', '12 PM - 3 PM', '3 PM - 6 PM', '6 PM - 9 PM'].map(slot => (
                      <button
                        key={slot}
                        type="button"
                        className={`time-slot ${formData.preferredTime === slot ? 'selected' : ''}`}
                        onClick={() => setFormData(prev => ({ ...prev, preferredTime: slot }))}
                      >
                        {slot}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Summary Card */}
                <div className="booking-summary">
                  <h3>Service Summary</h3>
                  <div className="summary-item">
                    <span>Service Type:</span>
                    <span>{SERVICE_TYPES.find(s => s.id === formData.serviceType)?.name}</span>
                  </div>
                  {formData.serviceCategory && (
                    <div className="summary-item">
                      <span>Category:</span>
                      <span>{formData.serviceCategory}</span>
                    </div>
                  )}
                  {formData.issue && (
                    <div className="summary-item">
                      <span>Issue:</span>
                      <span>{formData.issue}</span>
                    </div>
                  )}
                </div>
              </motion.div>
            )}

            {step === 4 && (
              <motion.div
                key="step4"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="booking-step"
              >
                <h2>Confirm Booking</h2>
                <p>Review your service request details</p>

                <div className="confirmation-card">
                  <div className="confirm-section">
                    <h4>Customer Details</h4>
                    <p><strong>Name:</strong> {formData.name}</p>
                    <p><strong>Phone:</strong> {formData.phone}</p>
                    {formData.email && <p><strong>Email:</strong> {formData.email}</p>}
                  </div>

                  <div className="confirm-section">
                    <h4>Service Address</h4>
                    <p>{formData.address}</p>
                    {formData.landmark && <p><small>Landmark: {formData.landmark}</small></p>}
                  </div>

                  <div className="confirm-section">
                    <h4>Service Details</h4>
                    <p><strong>Type:</strong> {SERVICE_TYPES.find(s => s.id === formData.serviceType)?.name}</p>
                    {formData.serviceCategory && <p><strong>Category:</strong> {formData.serviceCategory}</p>}
                    {formData.issue && <p><strong>Issue:</strong> {formData.issue}</p>}
                  </div>

                  <div className="confirm-section">
                    <h4>Appointment</h4>
                    <p><strong>Date:</strong> {new Date(formData.preferredDate).toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
                    {formData.preferredTime && <p><strong>Time:</strong> {formData.preferredTime}</p>}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Navigation Buttons */}
          <div className="booking-actions">
            {step > 1 && (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setStep(step - 1)}
              >
                Back
              </button>
            )}
            <button
              type="submit"
              className="btn btn-primary"
              disabled={loading}
            >
              {loading ? 'Processing...' : step === 4 ? 'Confirm Booking' : 'Continue'}
              <ChevronRight size={18} />
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

function ProgressStep({ number, label, active, completed, icon: Icon }) {
  return (
    <div className={`progress-step ${active ? 'active' : ''} ${completed ? 'completed' : ''}`}>
      <div className="step-indicator">
        {completed ? <Check size={16} /> : <span>{number}</span>}
      </div>
      <span className="step-label">{label}</span>
    </div>
  )
}