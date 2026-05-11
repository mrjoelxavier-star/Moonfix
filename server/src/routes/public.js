import express from 'express'
import { query } from '../config/database.js'

const router = express.Router()

// Get public stats for homepage
router.get('/stats', async (req, res) => {
  try {
    // In production, calculate from actual data
    const stats = {
      servicesCompleted: 15420,
      activeTechnicians: 48,
      satisfaction: 98,
      responseRate: 99
    }
    res.json(stats)
  } catch (error) {
    console.error('Stats error:', error)
    res.status(500).json({ message: 'Failed to fetch stats' })
  }
})

// Check phone for duplicate detection
router.get('/check-phone', async (req, res) => {
  try {
    const { phone } = req.query

    if (!phone) {
      return res.status(400).json({ message: 'Phone number required' })
    }

    const result = await query(
      'SELECT id, name, email, address FROM customers WHERE phone = $1',
      [phone]
    )

    if (result.rows.length > 0) {
      return res.json({
        exists: true,
        customer: result.rows[0]
      })
    }

    res.json({ exists: false })
  } catch (error) {
    console.error('Check phone error:', error)
    res.status(500).json({ message: 'Failed to check phone' })
  }
})

// Customer lookup - full details including AMC, warranty, history
router.get('/customer/:phone', async (req, res) => {
  try {
    const { phone } = req.params

    // Get customer profile
    const profileResult = await query(
      `SELECT * FROM customer_profiles WHERE phone = $1`,
      [phone]
    )

    if (profileResult.rows.length === 0) {
      return res.json({ exists: false })
    }

    const customerId = profileResult.rows[0].id
    const profile = profileResult.rows[0]

    // Get active AMC contracts
    const amcResult = await query(
      `SELECT * FROM amc_contracts 
       WHERE customer_id = $1 AND status = 'active' AND end_date >= CURRENT_DATE
       ORDER BY end_date`,
      [customerId]
    )

    // Get warranty records
    const warrantyResult = await query(
      `SELECT * FROM warranty_records 
       WHERE customer_id = $1 AND status = 'active' AND expiry_date >= CURRENT_DATE
       ORDER BY expiry_date`,
      [customerId]
    )

    // Get service history
    const historyResult = await query(
      `SELECT service_type, technician_name, resolution, amount, created_at
       FROM service_history 
       WHERE customer_id = $1
       ORDER BY created_at DESC
       LIMIT 5`,
      [customerId]
    )

    res.json({
      exists: true,
      profile,
      amc: amcResult.rows,
      warranties: warrantyResult.rows,
      serviceHistory: historyResult.rows
    })
  } catch (error) {
    console.error('Customer lookup error:', error)
    res.status(500).json({ message: 'Failed to lookup customer' })
  }
})

// Create booking
router.post('/bookings', async (req, res) => {
  try {
    const { 
      phone, 
      name, 
      email, 
      address, 
      landmark,
      serviceType, 
      serviceCategory, 
      issue,
      preferredDate, 
      preferredTime 
    } = req.body

    // Validate required fields
    if (!phone || !name || !address || !serviceType) {
      return res.status(400).json({ message: 'Missing required fields' })
    }

    // Find or create customer
    let customerResult = await query(
      'SELECT id FROM customers WHERE phone = $1',
      [phone]
    )

    let customerId

    if (customerResult.rows.length === 0) {
      const newCustomer = await query(
        `INSERT INTO customers (phone, name, email, address, landmark)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING id`,
        [phone, name, email, address, landmark]
      )
      customerId = newCustomer.rows[0].id
    } else {
      customerId = customerResult.rows[0].id
      // Update customer info
      await query(
        `UPDATE customers SET name = $1, email = $2, address = $3, landmark = $4, updated_at = CURRENT_TIMESTAMP
         WHERE id = $5`,
        [name, email, address, landmark, customerId]
      )
    }

    // Create booking
    const bookingResult = await query(
      `INSERT INTO bookings (customer_id, service_type, service_category, issue, address, landmark, preferred_date, preferred_time, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'pending')
       RETURNING *`,
      [customerId, serviceType, serviceCategory, issue, address, landmark, preferredDate, preferredTime]
    )

    const booking = bookingResult.rows[0]

    // Record service history event
    await query(
      `INSERT INTO service_history (customer_id, booking_id, event_type, description)
       VALUES ($1, $2, 'booking_created', 'Service request submitted')`,
      [customerId, booking.id]
    )

    // Emit real-time event
    const io = req.app.get('io')
    if (io) {
      io.emit('new-booking', { bookingId: booking.id, serviceType })
    }

    res.status(201).json({ booking })
  } catch (error) {
    console.error('Create booking error:', error)
    res.status(500).json({ message: 'Failed to create booking' })
  }
})

export default router