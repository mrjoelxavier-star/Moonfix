import express from 'express'
import { query, transaction } from '../config/database.js'

const router = express.Router()

// Customer lookup - returns profile, AMC, warranty, and service history
router.get('/lookup', async (req, res) => {
  try {
    const { phone } = req.query

    if (!phone) {
      return res.status(400).json({ message: 'Phone number required' })
    }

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
      `SELECT * FROM service_history 
       WHERE customer_id = $1
       ORDER BY created_at DESC
       LIMIT 5`,
      [customerId]
    )

    // Get last booking
    const lastBookingResult = await query(
      `SELECT b.id, b.service_type, b.status, b.created_at, t.name as technician_name
       FROM bookings b
       LEFT JOIN technicians t ON b.technician_id = t.id
       WHERE b.customer_id = (
         SELECT id FROM customers WHERE phone = $1
       )
       ORDER BY b.created_at DESC
       LIMIT 1`,
      [phone]
    )

    res.json({
      exists: true,
      profile,
      amc: amcResult.rows,
      warranties: warrantyResult.rows,
      serviceHistory: historyResult.rows,
      lastBooking: lastBookingResult.rows[0] || null
    })
  } catch (error) {
    console.error('Customer lookup error:', error)
    res.status(500).json({ message: 'Failed to lookup customer' })
  }
})

// Get customer by ID
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params

    const profileResult = await query(
      'SELECT * FROM customer_profiles WHERE id = $1',
      [id]
    )

    if (profileResult.rows.length === 0) {
      return res.status(404).json({ message: 'Customer not found' })
    }

    const customer = profileResult.rows[0]

    // Get AMC contracts
    const amcResult = await query(
      'SELECT * FROM amc_contracts WHERE customer_id = $1 ORDER BY end_date',
      [id]
    )

    // Get warranty records
    const warrantyResult = await query(
      'SELECT * FROM warranty_records WHERE customer_id = $1 ORDER BY expiry_date',
      [id]
    )

    // Get service history
    const historyResult = await query(
      'SELECT * FROM service_history WHERE customer_id = $1 ORDER BY created_at DESC',
      [id]
    )

    // Get all bookings
    const bookingsResult = await query(
      `SELECT b.*, t.name as technician_name
       FROM bookings b
       LEFT JOIN technicians t ON b.technician_id = t.id
       WHERE b.customer_id = (SELECT id FROM customers WHERE phone = $1)
       ORDER BY b.created_at DESC`,
      [customer.phone]
    )

    res.json({
      customer,
      amc: amcResult.rows,
      warranties: warrantyResult.rows,
      serviceHistory: historyResult.rows,
      bookings: bookingsResult.rows
    })
  } catch (error) {
    console.error('Get customer error:', error)
    res.status(500).json({ message: 'Failed to fetch customer' })
  }
})

// Get customer timeline (CRM view)
router.get('/:id/timeline', async (req, res) => {
  try {
    const { id } = req.params

    // Get booking timeline
    const timelineResult = await query(
      `SELECT bt.event_type, bt.description, bt.created_at, bt.created_by
       FROM booking_timeline bt
       WHERE bt.booking_id IN (
         SELECT b.id FROM bookings b 
         WHERE b.customer_id = (SELECT id FROM customers WHERE phone = (
           SELECT phone FROM customer_profiles WHERE id = $1
         ))
       )
       ORDER BY bt.created_at DESC`,
      [id]
    )

    // Get service history as timeline
    const historyResult = await query(
      `SELECT 'service_completed' as event_type, 
              service_type || ' - ' || resolution as description,
              created_at,
              technician_name as created_by
       FROM service_history 
       WHERE customer_id = $1
       ORDER BY created_at DESC`,
      [id]
    )

    // Combine and sort
    const timeline = [...timelineResult.rows, ...historyResult.rows]
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))

    res.json({ timeline })
  } catch (error) {
    console.error('Get timeline error:', error)
    res.status(500).json({ message: 'Failed to fetch timeline' })
  }
})

// Update customer profile
router.patch('/:id', async (req, res) => {
  try {
    const { id } = req.params
    const { name, email, address, landmark, zone, preferred_contact } = req.body

    const updates = []
    const params = []
    let paramCount = 1

    if (name) {
      updates.push(`name = $${paramCount}`)
      params.push(name)
      paramCount++
    }
    if (email !== undefined) {
      updates.push(`email = $${paramCount}`)
      params.push(email)
      paramCount++
    }
    if (address !== undefined) {
      updates.push(`address = $${paramCount}`)
      params.push(address)
      paramCount++
    }
    if (landmark !== undefined) {
      updates.push(`landmark = $${paramCount}`)
      params.push(landmark)
      paramCount++
    }
    if (zone) {
      updates.push(`zone = $${paramCount}`)
      params.push(zone)
      paramCount++
    }
    if (preferred_contact) {
      updates.push(`preferred_contact = $${paramCount}`)
      params.push(preferred_contact)
      paramCount++
    }

    if (updates.length === 0) {
      return res.status(400).json({ message: 'No fields to update' })
    }

    updates.push(`updated_at = CURRENT_TIMESTAMP`)
    params.push(id)

    const result = await query(
      `UPDATE customer_profiles SET ${updates.join(', ')} WHERE id = $${paramCount} RETURNING *`,
      params
    )

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Customer not found' })
    }

    res.json({ customer: result.rows[0] })
  } catch (error) {
    console.error('Update customer error:', error)
    res.status(500).json({ message: 'Failed to update customer' })
  }
})

// Create customer profile (from booking)
router.post('/', async (req, res) => {
  try {
    const { phone, name, email, address, landmark, zone } = req.body

    if (!phone || !name) {
      return res.status(400).json({ message: 'Phone and name required' })
    }

    const result = await query(
      `INSERT INTO customer_profiles (phone, name, email, address, landmark, zone)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (phone) DO UPDATE SET name = $2, email = $3, address = $4, landmark = $5, zone = $6, updated_at = CURRENT_TIMESTAMP
       RETURNING *`,
      [phone, name, email, address, landmark, zone]
    )

    res.json({ customer: result.rows[0] })
  } catch (error) {
    console.error('Create customer error:', error)
    res.status(500).json({ message: 'Failed to create customer' })
  }
})

export default router