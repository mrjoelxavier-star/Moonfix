import express from 'express'
import { query } from '../config/database.js'
import { authenticate, authorize } from '../middleware/auth.js'

const router = express.Router()

// Get all bookings
router.get('/', authenticate, async (req, res) => {
  try {
    const { status, technician_id, date } = req.query
    
    let queryText = `
      SELECT b.*, c.name as customer_name, c.phone as customer_phone, c.address as customer_address,
             t.name as technician_name
      FROM bookings b
      LEFT JOIN customers c ON b.customer_id = c.id
      LEFT JOIN technicians t ON b.technician_id = t.id
      WHERE 1=1
    `
    const params = []
    let paramCount = 1

    if (status) {
      queryText += ` AND b.status = $${paramCount}`
      params.push(status)
      paramCount++
    }

    if (technician_id) {
      queryText += ` AND b.technician_id = $${paramCount}`
      params.push(technician_id)
      paramCount++
    }

    if (date) {
      queryText += ` AND DATE(b.preferred_date) = $${paramCount}`
      params.push(date)
      paramCount++
    }

    queryText += ' ORDER BY b.created_at DESC'

    const result = await query(queryText, params)
    res.json({ bookings: result.rows })
  } catch (error) {
    console.error('Get bookings error:', error)
    res.status(500).json({ message: 'Failed to fetch bookings' })
  }
})

// Get booking by ID
router.get('/:id', authenticate, async (req, res) => {
  try {
    const { id } = req.params

    const result = await query(
      `SELECT b.*, c.name as customer_name, c.phone as customer_phone, c.email as customer_email,
             c.address as customer_address, t.name as technician_name, t.phone as technician_phone
      FROM bookings b
      LEFT JOIN customers c ON b.customer_id = c.id
      LEFT JOIN technicians t ON b.technician_id = t.id
      WHERE b.id = $1`,
      [id]
    )

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Booking not found' })
    }

    res.json({ booking: result.rows[0] })
  } catch (error) {
    console.error('Get booking error:', error)
    res.status(500).json({ message: 'Failed to fetch booking' })
  }
})

// Get bookings by phone
router.get('/phone/:phone', async (req, res) => {
  try {
    const { phone } = req.params

    const result = await query(
      `SELECT b.*, c.name as customer_name
      FROM bookings b
      JOIN customers c ON b.customer_id = c.id
      WHERE c.phone = $1
      ORDER BY b.created_at DESC
      LIMIT 10`,
      [phone]
    )

    res.json({ bookings: result.rows })
  } catch (error) {
    console.error('Get bookings by phone error:', error)
    res.status(500).json({ message: 'Failed to fetch bookings' })
  }
})

// Update booking
router.patch('/:id', authenticate, async (req, res) => {
  try {
    const { id } = req.params
    const { service_type, service_category, issue, preferred_date, preferred_time, quotation_amount } = req.body

    const updates = []
    const params = []
    let paramCount = 1

    if (service_type) {
      updates.push(`service_type = $${paramCount}`)
      params.push(service_type)
      paramCount++
    }
    if (service_category) {
      updates.push(`service_category = $${paramCount}`)
      params.push(service_category)
      paramCount++
    }
    if (issue !== undefined) {
      updates.push(`issue = $${paramCount}`)
      params.push(issue)
      paramCount++
    }
    if (preferred_date) {
      updates.push(`preferred_date = $${paramCount}`)
      params.push(preferred_date)
      paramCount++
    }
    if (preferred_time) {
      updates.push(`preferred_time = $${paramCount}`)
      params.push(preferred_time)
      paramCount++
    }
    if (quotation_amount) {
      updates.push(`quotation_amount = $${paramCount}`)
      params.push(quotation_amount)
      paramCount++
    }

    if (updates.length === 0) {
      return res.status(400).json({ message: 'No fields to update' })
    }

    updates.push(`updated_at = CURRENT_TIMESTAMP`)
    params.push(id)

    const result = await query(
      `UPDATE bookings SET ${updates.join(', ')} WHERE id = $${paramCount} RETURNING *`,
      params
    )

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Booking not found' })
    }

    res.json({ booking: result.rows[0] })
  } catch (error) {
    console.error('Update booking error:', error)
    res.status(500).json({ message: 'Failed to update booking' })
  }
})

// Assign technician
router.post('/:id/assign', authenticate, authorize('admin', 'operations'), async (req, res) => {
  try {
    const { id } = req.params
    const { technician_id } = req.body

    if (!technician_id) {
      return res.status(400).json({ message: 'Technician ID required' })
    }

    // Calculate SLA deadline (24 hours from now)
    const slaDeadline = new Date()
    slaDeadline.setHours(slaDeadline.getHours() + 24)

    const result = await query(
      `UPDATE bookings 
       SET technician_id = $1, status = 'assigned', assigned_at = CURRENT_TIMESTAMP, 
           sla_deadline = $2, updated_at = CURRENT_TIMESTAMP
       WHERE id = $3
       RETURNING *`,
      [technician_id, slaDeadline, id]
    )

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Booking not found' })
    }

    // Record assignment in service history
    const booking = result.rows[0]
    await query(
      `INSERT INTO service_history (customer_id, booking_id, event_type, description)
       SELECT customer_id, $1, 'technician_assigned', 'Technician assigned to job'
       FROM bookings WHERE id = $1`,
      [id]
    )

    // Emit real-time event
    const io = req.app.get('io')
    if (io) {
      io.emit('booking-assigned', { bookingId: id, technicianId: technician_id })
    }

    res.json({ booking: result.rows[0] })
  } catch (error) {
    console.error('Assign technician error:', error)
    res.status(500).json({ message: 'Failed to assign technician' })
  }
})

// Update booking status
router.patch('/:id/status', authenticate, async (req, res) => {
  try {
    const { id } = req.params
    const { status, amount_collected, payment_mode } = req.body

    const validStatuses = ['pending', 'assigned', 'in_progress', 'completed', 'cancelled']
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ message: 'Invalid status' })
    }

    const updates = ['status = $1', 'updated_at = CURRENT_TIMESTAMP']
    const params = [status]
    let paramCount = 2

    if (status === 'in_progress') {
      updates.push(`started_at = CURRENT_TIMESTAMP`)
    }

    if (status === 'completed') {
      updates.push(`completed_at = CURRENT_TIMESTAMP`)
    }

    if (amount_collected !== undefined) {
      updates.push(`amount_collected = $${paramCount}`)
      params.push(amount_collected)
      paramCount++
    }

    if (payment_mode) {
      updates.push(`payment_mode = $${paramCount}`)
      params.push(payment_mode)
      paramCount++
    }

    params.push(id)

    const result = await query(
      `UPDATE bookings SET ${updates.join(', ')} WHERE id = $${paramCount} RETURNING *`,
      params
    )

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Booking not found' })
    }

    const booking = result.rows[0]

    // Record status change in service history
    await query(
      `INSERT INTO service_history (customer_id, booking_id, service_type, technician_name, resolution, amount)
       SELECT b.customer_id, b.id, b.service_type, t.name, $2, b.amount_collected
       FROM bookings b
       LEFT JOIN technicians t ON b.technician_id = t.id
       WHERE b.id = $1`,
      [id, `Status changed to ${status}`]
    )

    // Create booking timeline entry
    await query(
      `INSERT INTO booking_timeline (booking_id, event_type, description, created_by)
       VALUES ($1, 'status_change', $2, $3)`,
      [id, `Status changed to ${status}`, req.user?.name || 'system']
    )

    // Emit real-time event
    const io = req.app.get('io')
    if (io) {
      io.emit('booking-status-changed', { bookingId: id, status })
    }

    res.json({ booking })
  } catch (error) {
    console.error('Update status error:', error)
    res.status(500).json({ message: 'Failed to update status' })
  }
})

// Get booking timeline
router.get('/:id/timeline', authenticate, async (req, res) => {
  try {
    const { id } = req.params

    const timelineResult = await query(
      `SELECT * FROM booking_timeline WHERE booking_id = $1 ORDER BY created_at DESC`,
      [id]
    )

    res.json({ timeline: timelineResult.rows })
  } catch (error) {
    console.error('Get timeline error:', error)
    res.status(500).json({ message: 'Failed to fetch timeline' })
  }
})

export default router