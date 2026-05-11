import express from 'express'
import { query } from '../config/database.js'
import { authenticate, authorize } from '../middleware/auth.js'

const router = express.Router()

// Get intelligent assignment recommendation
router.get('/recommend', authenticate, authorize('admin', 'operations'), async (req, res) => {
  try {
    const { service_type, zone, priority } = req.query

    // Get all available technicians with their scores
    const techResult = await query(`
      SELECT 
        t.id,
        t.name,
        t.status,
        t.specialization,
        tz.zone_name,
        COALESCE(
          (SELECT COUNT(*) FROM bookings b 
           WHERE b.technician_id = t.id 
           AND b.status IN ('assigned', 'in_progress')
           AND DATE(b.preferred_date) = CURRENT_DATE
          ), 0
        ) as current_jobs,
        COALESCE(
          (SELECT COUNT(*) FROM bookings b 
           WHERE b.technician_id = t.id 
           AND b.status = 'completed'
           AND DATE(b.preferred_date) = CURRENT_DATE
          ), 0
        ) as completed_today,
        COALESCE(
          (SELECT AVG(b.amount_collected) FROM bookings b 
           WHERE b.technician_id = t.id 
           AND b.amount_collected IS NOT NULL
           AND b.created_at > NOW() - INTERVAL '30 days'
          ), 0
        ) as avg_collection
      FROM technicians t
      LEFT JOIN technician_zones tz ON t.id = tz.technician_id AND tz.is_primary = true
      WHERE t.status IN ('available', 'enroute')
    `)

    // Score and rank technicians
    const scored = techResult.rows.map(tech => {
      let score = 100

      // Factor 1: Specialization match (major boost)
      if (service_type && tech.specialization?.includes(service_type)) {
        score += 30
      } else if (service_type && tech.specialization?.includes('All')) {
        score += 15
      }

      // Factor 2: Zone match (if zone provided)
      if (zone && tech.zone_name === zone) {
        score += 20
      }

      // Factor 3: Workload (inverse - fewer jobs is better)
      score -= (tech.current_jobs * 10)

      // Factor 4: Priority job (reduce workload consideration)
      if (priority === 'high' && tech.current_jobs >= 3) {
        score -= 20
      }

      // Factor 5: Efficiency bonus (higher avg collection = more reliable)
      if (tech.avg_collection > 500) score += 10

      return { ...tech, score }
    })

    // Sort by score
    scored.sort((a, b) => b.score - a.score)

    // Get top 3 recommendations
    const recommendations = scored.slice(0, 3).map(tech => ({
      ...tech,
      reason: getRecommendationReason(tech, service_type, zone)
    }))

    res.json({ recommendations })
  } catch (error) {
    console.error('Recommend error:', error)
    res.status(500).json({ message: 'Failed to get recommendations' })
  }
})

function getRecommendationReason(tech, service_type, zone) {
  const reasons = []
  if (service_type && tech.specialization?.includes(service_type)) {
    reasons.push(`Specialized in ${service_type}`)
  }
  if (zone && tech.zone_name === zone) {
    reasons.push(`In your area`)
  }
  if (tech.current_jobs === 0) {
    reasons.push(`Available now`)
  } else if (tech.current_jobs <= 2) {
    reasons.push(`${tech.current_jobs} active job(s)`)
  }
  if (tech.status === 'available') {
    reasons.push(`Marked available`)
  }
  return reasons.join(' • ') || 'Available for service'
}

// Get SLA rules
router.get('/sla', authenticate, async (req, res) => {
  try {
    const result = await query('SELECT * FROM sla_rules ORDER BY priority DESC, service_type')
    res.json({ rules: result.rows })
  } catch (error) {
    console.error('Get SLA error:', error)
    res.status(500).json({ message: 'Failed to fetch SLA rules' })
  }
})

// Calculate SLA status for booking
router.get('/sla/:bookingId', authenticate, async (req, res) => {
  try {
    const { bookingId } = req.params

    const bookingResult = await query(`
      SELECT b.*, sr.response_hours, sr.resolution_hours
      FROM bookings b
      LEFT JOIN sla_rules sr ON sr.service_type = b.service_type
      WHERE b.id = $1
    `, [bookingId])

    if (bookingResult.rows.length === 0) {
      return res.status(404).json({ message: 'Booking not found' })
    }

    const booking = bookingResult.rows[0]
    const responseHours = booking.response_hours || 4
    const resolutionHours = booking.resolution_hours || 24

    // Calculate SLA status
    let status = 'ok'
    let timeRemaining = null

    if (booking.status === 'pending') {
      const assignedDeadline = new Date(booking.created_at)
      assignedDeadline.setHours(assignedDeadline.getHours() + responseHours)
      const now = new Date()
      
      if (now > assignedDeadline) {
        status = 'breached'
      } else {
        timeRemaining = Math.round((assignedDeadline - now) / (1000 * 60 * 60 * 24))
        if (timeRemaining < 1) {
          status = 'critical'
        } else if (timeRemaining < responseHours / 2) {
          status = 'warning'
        }
      }
    } else if (booking.status === 'in_progress') {
      const resolutionDeadline = new Date(booking.started_at || booking.assigned_at)
      resolutionDeadline.setHours(resolutionDeadline.getHours() + resolutionHours)
      const now = new Date()
      
      if (now > resolutionDeadline) {
        status = 'breached'
      } else {
        timeRemaining = Math.round((resolutionDeadline - now) / (1000 * 60 * 60 * 24))
        if (timeRemaining < 1) {
          status = 'critical'
        } else if (timeRemaining < resolutionHours / 4) {
          status = 'warning'
        }
      }
    }

    res.json({
      bookingId: booking.id,
      status,
      responseDeadline: new Date(booking.created_at.getTime() + responseHours * 60 * 60 * 1000),
      resolutionDeadline: booking.started_at 
        ? new Date(booking.started_at.getTime() + resolutionHours * 60 * 60 * 1000)
        : new Date(booking.assigned_at?.getTime() + resolutionHours * 60 * 60 * 1000),
      timeRemaining: timeRemaining ? `${timeRemaining}h` : null
    })
  } catch (error) {
    console.error('SLA status error:', error)
    res.status(500).json({ message: 'Failed to get SLA status' })
  }
})

// Get all technicians
router.get('/', authenticate, async (req, res) => {
  try {
    const result = await query(
      `SELECT t.*, u.name as user_name, u.phone as user_phone, u.email as user_email
       FROM technicians t
       LEFT JOIN users u ON t.user_id = u.id
       ORDER BY t.name`
    )
    res.json({ technicians: result.rows })
  } catch (error) {
    console.error('Get technicians error:', error)
    res.status(500).json({ message: 'Failed to fetch technicians' })
  }
})

// Get available technicians
router.get('/available', authenticate, async (req, res) => {
  try {
    const result = await query(
      `SELECT t.*, u.name as user_name
       FROM technicians t
       LEFT JOIN users u ON t.user_id = u.id
       WHERE t.status = 'available'
       ORDER BY t.name`
    )
    res.json({ technicians: result.rows })
  } catch (error) {
    console.error('Get available technicians error:', error)
    res.status(500).json({ message: 'Failed to fetch technicians' })
  }
})

// Get technician by ID
router.get('/:id', authenticate, async (req, res) => {
  try {
    const { id } = req.params
    const result = await query(
      `SELECT t.*, u.name as user_name, u.email as user_email, u.phone as user_phone
       FROM technicians t
       LEFT JOIN users u ON t.user_id = u.id
       WHERE t.id = $1`,
      [id]
    )

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Technician not found' })
    }

    res.json({ technician: result.rows[0] })
  } catch (error) {
    console.error('Get technician error:', error)
    res.status(500).json({ message: 'Failed to fetch technician' })
  }
})

// Update technician status
router.patch('/:id/status', authenticate, async (req, res) => {
  try {
    const { id } = req.params
    const { status } = req.body

    const validStatuses = ['available', 'busy', 'enroute', 'offline']
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ message: 'Invalid status' })
    }

    const result = await query(
      `UPDATE technicians SET status = $1, updated_at = CURRENT_TIMESTAMP 
       WHERE id = $2 RETURNING *`,
      [status, id]
    )

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Technician not found' })
    }

    res.json({ technician: result.rows[0] })
  } catch (error) {
    console.error('Update status error:', error)
    res.status(500).json({ message: 'Failed to update status' })
  }
})

// Update technician location
router.patch('/:id/location', authenticate, async (req, res) => {
  try {
    const { id } = req.params
    const { latitude, longitude } = req.body

    const result = await query(
      `UPDATE technicians 
       SET current_latitude = $1, current_longitude = $2, location_updated_at = CURRENT_TIMESTAMP,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $3 RETURNING *`,
      [latitude, longitude, id]
    )

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Technician not found' })
    }

    res.json({ technician: result.rows[0] })
  } catch (error) {
    console.error('Update location error:', error)
    res.status(500).json({ message: 'Failed to update location' })
  }
})

export default router