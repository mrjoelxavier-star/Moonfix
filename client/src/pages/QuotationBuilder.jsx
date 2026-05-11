import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { bookingsApi, inventoryApi } from '../services/api'
import { 
  Calculator,
  Package,
  Clock,
  DollarSign,
  Check,
  X,
  ChevronLeft,
  Plus,
  Minus,
 RefreshCw,
  AlertTriangle,
  Save
} from 'lucide-react'
import './QuotationBuilder.css'

// Service packages with suggested parts
const SERVICE_PACKAGES = {
  'AC Service': {
    'Split AC': {
      basic: { name: 'Basic Service', price: 499, parts: ['Air Filter', 'Net Cleaning'], time: '1h' },
      standard: { name: 'Standard Service', price: 799, parts: ['Air Filter', 'Net Cleaning', 'Coil Cleaning'], time: '1.5h' },
      comprehensive: { name: 'Comprehensive', price: 1299, parts: ['Air Filter', 'Net Cleaning', 'Coil Cleaning', 'Gas Top-up', 'Thermostat Check'], time: '2h' }
    },
    'Window AC': {
      basic: { name: 'Basic Service', price: 399, parts: ['Air Filter', 'Net Cleaning'], time: '1h' },
      standard: { name: 'Standard Service', price: 699, parts: ['Air Filter', 'Net Cleaning', 'Coil Cleaning'], time: '1.5h' },
      comprehensive: { name: 'Comprehensive', price: 1099, parts: ['Air Filter', 'Net Cleaning', 'Coil Cleaning', 'Gas Top-up'], time: '2h' }
    },
    'Central AC': {
      basic: { name: 'Basic Service', price: 1499, parts: ['Filter', 'Coil Inspection'], time: '2h' },
      standard: { name: 'Standard Service', price: 2499, parts: ['Filter', 'Coil Cleaning', 'Duct Check'], time: '3h' },
      comprehensive: { name: 'Comprehensive', price: 3999, parts: ['Filter', 'Coil Cleaning', 'Duct Cleaning', 'Gas Top-up', 'Thermostat Calibration'], time: '4h' }
    }
  },
  'Refrigerator': {
    'Single Door': {
      basic: { name: 'Basic Service', price: 349, parts: ['Door Gasket', 'Light Check'], time: '1h' },
      standard: { name: 'Standard Service', price: 599, parts: ['Door Gasket', 'Light Check', 'Cooling Coil'], time: '1.5h' },
      comprehensive: { name: 'Comprehensive', price: 999, parts: ['Door Gasket', 'Light Check', 'Cooling Coil', 'Compressor Check', 'Gas Top-up'], time: '2h' }
    },
    'Double Door': {
      basic: { name: 'Basic Service', price: 499, parts: ['Door Gasket', 'Light Check'], time: '1.5h' },
      standard: { name: 'Standard Service', price: 899, parts: ['Door Gasket', 'Light Check', 'Cooling Coil', 'Ice Maker'], time: '2h' },
      comprehensive: { name: 'Comprehensive', price: 1499, parts: ['Door Gasket', 'Light Check', 'Cooling Coil', 'Compressor', 'Dual Gas'], time: '3h' }
    }
  },
  'Washing Machine': {
    'Front Load': {
      basic: { name: 'Basic Service', price: 449, parts: ['Filter', 'Drain Check'], time: '1h' },
      standard: { name: 'Standard Service', price: 749, parts: ['Filter', 'Drain Check', 'Bearing Check'], time: '1.5h' },
      comprehensive: { name: 'Comprehensive', price: 1249, parts: ['Filter', 'Drain Check', 'Bearing', 'Seal', 'Motor Check'], time: '2h' }
    },
    'Top Load': {
      basic: { name: 'Basic Service', price: 399, parts: ['Filter', 'Drain Check'], time: '1h' },
      standard: { name: 'Standard Service', price: 699, parts: ['Filter', 'Drain Check', 'Agitator'], time: '1.5h' },
      comprehensive: { name: 'Comprehensive', price: 1149, parts: ['Filter', 'Drain Check', 'Agitator', 'Seal', 'Motor'], time: '2h' }
    }
  },
  'Microwave': {
    'Solo': {
      basic: { name: 'Basic Service', price: 249, parts: ['Door Switch', 'Light'], time: '45m' },
      standard: { name: 'Standard Service', price: 449, parts: ['Door Switch', 'Light', 'Magnetron Check'], time: '1h' },
      comprehensive: { name: 'Comprehensive', price: 699, parts: ['Door Switch', 'Light', 'Magnetron', 'Control Panel'], time: '1.5h' }
    },
    'Convection': {
      basic: { name: 'Basic Service', price: 399, parts: ['Door Switch', 'Light', 'Fan'], time: '1h' },
      standard: { name: 'Standard Service', price: 699, parts: ['Door Switch', 'Light', 'Fan', 'Magnetron'], time: '1.5h' },
      comprehensive: { name: 'Comprehensive', price: 1099, parts: ['Door Switch', 'Light', 'Fan', 'Magnetron', 'Heater'], time: '2h' }
    }
  }
}

// Common spare parts inventory
const SPARE_PARTS = [
  { id: 'ac_cap', name: 'AC Capacitor', price: 450, category: 'Electrical' },
  { id: 'ac_motor', name: 'AC Motor Fan', price: 1200, category: 'Mechanical' },
  { id: 'ac_remote', name: 'Remote Control', price: 350, category: 'Accessories' },
  { id: 'ref_comp', name: 'Compressor', price: 2500, category: 'Mechanical' },
  { id: 'ref_gas', name: 'Refrigerant Gas', price: 800, category: 'Consumable' },
  { id: 'wm_bearing', name: 'Washing Machine Bearing', price: 600, category: 'Mechanical' },
  { id: 'wm_seal', name: 'Door Seal', price: 450, category: 'Mechanical' },
  { id: 'wm_pump', name: 'Drain Pump', price: 850, category: 'Mechanical' },
  { id: 'mw_mag', name: 'Magnetron', price: 950, category: 'Electrical' },
  { id: 'gen_gasket', name: 'Door Gasket', price: 350, category: 'Mechanical' }
]

export default function QuotationBuilder() {
  const { id } = useParams()
  const navigate = useNavigate()
  
  const [booking, setBooking] = useState(null)
  const [serviceType, setServiceType] = useState('')
  const [serviceCategory, setServiceCategory] = useState('')
  const [packageType, setPackageType] = useState('standard')
  const [selectedParts, setSelectedParts] = useState([])
  const [laborCharge, setLaborCharge] = useState(0)
  const [discount, setDiscount] = useState(0)
  const [notes, setNotes] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [availableParts, setAvailableParts] = useState([])

  useEffect(() => {
    loadQuotation()
    loadInventory()
  }, [id])

  async function loadQuotation() {
    try {
      setLoading(true)
      // For new quotation, use demo data
      if (!id || id === 'new') {
        setBooking({
          id: 'NEW',
          customer: 'Demo Customer',
          phone: '9876543210',
          address: '123 Main Street, Chennai',
          service_type: '',
          category: ''
        })
        setLoading(false)
        return
      }
      
      const response = await bookingsApi.getById(id)
      if (response.data) {
        setBooking(response.data)
        setServiceType(response.data.service_type)
        
        // Pre-fill package
        if (SERVICE_PACKAGES[response.data.service_type]) {
          const categories = Object.keys(SERVICE_PACKAGES[response.data.service_type])
          if (categories.length > 0) {
            setServiceCategory(categories[0])
          }
        }
      }
    } catch (error) {
      console.error('Load error:', error)
    } finally {
      setLoading(false)
    }
  }

  async function loadInventory() {
    try {
      const response = await inventoryApi.getAll()
      if (response.data) {
        setAvailableParts(response.data.slice(0, 10))
      }
    } catch (error) {
      console.log('Using demo inventory')
    }
  }

  // Calculate totals
  const currentPackage = serviceType && serviceCategory && SERVICE_PACKAGES[serviceType]?.[serviceCategory]?.[packageType]
  const partsTotal = selectedParts.reduce((sum, part) => sum + part.price, 0)
  const subtotal = (currentPackage?.price || 0) + partsTotal + laborCharge
  const discountAmount = subtotal * (discount / 100)
  const grandTotal = subtotal - discountAmount

  // Handlers
  function togglePart(part) {
    setSelectedParts(prev => {
      const exists = prev.find(p => p.id === part.id)
      if (exists) {
        return prev.filter(p => p.id !== part.id)
      }
      return [...prev, part]
    })
  }

  async function saveQuotation() {
    try {
      setSaving(true)
      
      const quotation = {
        booking_id: id,
        service_type: serviceType,
        category: serviceCategory,
        package_type: packageType,
        package_price: currentPackage?.price,
        parts: selectedParts,
        parts_total: partsTotal,
        labor_charge: laborCharge,
        discount_percent: discount,
        total: grandTotal,
        estimated_time: currentPackage?.time,
        notes,
        created_at: new Date()
      }

      // In production: await bookingsApi.createQuotation(quotation)
      console.log('Quotation saved:', quotation)
      
      // Show success and navigate
      alert('Quotation saved successfully!')
      navigate('/dashboard/operations')
    } catch (error) {
      console.error('Save error:', error)
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return <div className="quotation-builder loading">Loading...</div>
  }

  return (
    <div className="quotation-builder">
      {/* Header */}
      <div className="builder-header">
        <div className="header-nav">
          <button onClick={() => navigate(-1)} className="btn-back">
            <ChevronLeft size={20} />
            Back
          </button>
          <h1>Quotation Builder</h1>
        </div>
        <div className="header-info">
          <span className="customer">{booking?.customer}</span>
          <span className="phone">{booking?.phone}</span>
        </div>
      </div>

      <div className="builder-content">
        {/* Left Panel - Selection */}
        <div className="selection-panel">
          {/* Service Type */}
          <section className="selection-section">
            <h3>Service Type</h3>
            <div className="type-selector">
              {Object.keys(SERVICE_PACKAGES).map(type => (
                <button
                  key={type}
                  className={`type-btn ${serviceType === type ? 'active' : ''}`}
                  onClick={() => {
                    setServiceType(type)
                    setServiceCategory('')
                    setSelectedParts([])
                  }}
                >
                  {type}
                </button>
              ))}
            </div>
          </section>

          {/* Category */}
          {serviceType && (
            <section className="selection-section">
              <h3>Category</h3>
              <div className="category-selector">
                {Object.keys(SERVICE_PACKAGES[serviceType] || {}).map(cat => (
                  <button
                    key={cat}
                    className={`cat-btn ${serviceCategory === cat ? 'active' : ''}`}
                    onClick={() => setServiceCategory(cat)}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* Package */}
          {serviceType && serviceCategory && (
            <section className="selection-section">
              <h3>Service Package</h3>
              <div className="package-selector">
                {Object.entries(SERVICE_PACKAGES[serviceType]?.[serviceCategory] || {}).map(([key, pkg]) => (
                  <button
                    key={key}
                    className={`pkg-btn ${packageType === key ? 'active' : ''}`}
                    onClick={() => setPackageType(key)}
                  >
                    <div className="pkg-header">
                      <span className="pkg-name">{pkg.name}</span>
                      <span className="pkg-price">₹{pkg.price}</span>
                    </div>
                    <div className="pkg-details">
                      <span><Package size={12} /> {pkg.parts.length} parts</span>
                      <span><Clock size={12} /> {pkg.time}</span>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* Spare Parts */}
          {serviceType && (
            <section className="selection-section">
              <h3>Recommended Spare Parts</h3>
              <div className="parts-selector">
                {SPARE_PARTS.slice(0, 6).map(part => (
                  <button
                    key={part.id}
                    className={`part-btn ${selectedParts.find(p => p.id === part.id) ? 'active' : ''}`}
                    onClick={() => togglePart(part)}
                  >
                    <div className="part-info">
                      <span className="part-name">{part.name}</span>
                      <span className="part-category">{part.category}</span>
                    </div>
                    <div className="part-action">
                      <span className="part-price">₹{part.price}</span>
                      {selectedParts.find(p => p.id === part.id) ? <Check size={14} /> : <Plus size={14} />}
                    </div>
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* Labor */}
          <section className="selection-section">
            <h3>Extra Labor Charges</h3>
            <div className="labor-input">
              <DollarSign size={18} />
              <input
                type="number"
                value={laborCharge}
                onChange={(e) => setLaborCharge(parseFloat(e.target.value) || 0)}
                placeholder="0"
              />
            </div>
          </section>

          {/* Discount */}
          <section className="selection-section">
            <h3>Discount</h3>
            <div className="discount-input">
              <input
                type="number"
                value={discount}
                onChange={(e) => setDiscount(parseFloat(e.target.value) || 0)}
                placeholder="0"
                min="0"
                max="50"
              />
              <span>%</span>
            </div>
          </section>
        </div>

        {/* Right Panel - Summary */}
        <div className="summary-panel">
          <motion.div 
            className="summary-card"
            initial={{ y: 20 }}
            animate={{ y: 0 }}
          >
            <h3>Quotation Summary</h3>
            
            <div className="summary-items">
              <div className="summary-item">
                <span>Service Package ({currentPackage?.name})</span>
                <span>₹{currentPackage?.price || 0}</span>
              </div>
              
              {selectedParts.length > 0 && (
                <div className="summary-parts">
                  <span>Spare Parts ({selectedParts.length})</span>
                  <span>₹{partsTotal}</span>
                </div>
              )}
              
              {selectedParts.map(part => (
                <div key={part.id} className="summary-part-item">
                  <span>{part.name}</span>
                  <span>₹{part.price}</span>
                </div>
              ))}
              
              {laborCharge > 0 && (
                <div className="summary-item">
                  <span>Extra Labor</span>
                  <span>₹{laborCharge}</span>
                </div>
              )}
              
              {discount > 0 && (
                <div className="summary-item discount">
                  <span>Discount ({discount}%)</span>
                  <span>-₹{discountAmount.toFixed(0)}</span>
                </div>
              )}
            </div>

            <div className="summary-total">
              <span>Grand Total</span>
              <span>₹{grandTotal.toFixed(0)}</span>
            </div>

            <div className="summary-time">
              <Clock size={16} />
              <span>Estimated Time: {currentPackage?.time || '-'}</span>
            </div>

            {/* Notes */}
            <div className="summary-notes">
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Add notes for technician..."
              />
            </div>

            {/* Actions */}
            <div className="summary-actions">
              <button 
                className="btn-save"
                onClick={saveQuotation}
                disabled={saving || !serviceType}
              >
                <Save size={18} />
                {saving ? 'Saving...' : 'Save Quotation'}
              </button>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  )
}