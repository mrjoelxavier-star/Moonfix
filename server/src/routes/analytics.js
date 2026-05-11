import express from 'express'
import { query } from '../config/database.js'
import { authenticate, authorize } from '../middleware/auth.js'

const router = express.Router()

// Get dashboard analytics
router.get('/dashboard', authenticate, authorize('admin', 'operations'), async (req, res) => {
  try {
    // Get today's date
    const today = new Date().toISOString().split('T')[0]

    // Active bookings count
    const activeResult = await query(
      `SELECT COUNT(*) as count FROM bookings 
       WHERE status IN ('assigned', 'in_progress') AND DATE(preferred_date) = $1`,
      [today]
    )

    // Delayed technicians
    const delayedResult = await query(
      `SELECT COUNT(DISTINCT t.id) as count
       FROM technicians t
       JOIN bookings b ON b.technician_id = t.id
       WHERE b.status = 'in_progress' 
       AND b.sla_deadline < CURRENT_TIMESTAMP`
    )

    // SLA breaches today
    const breachesResult = await query(
      `SELECT COUNT(*) as count FROM bookings 
       WHERE status = 'completed' 
       AND completed_at > sla_deadline
       AND DATE(completed_at) = $1`,
      [today]
    )

    // Pending approvals
    const approvalsResult = await query(
      `SELECT COUNT(*) as count FROM bookings 
       WHERE status = 'pending' AND sla_deadline IS NOT NULL
       AND sla_deadline < CURRENT_TIMESTAMP + INTERVAL '2 hours'`
    )

    // Get recent bookings
    const bookingsResult = await query(
      `SELECT b.id, c.name as customer, b.service_type as service, b.status, 
              TO_CHAR(b.preferred_date, 'HH12:MI AM') as time,
              t.name as technician
       FROM bookings b
       LEFT JOIN customers c ON b.customer_id = c.id
       LEFT JOIN technicians t ON b.technician_id = t.id
       ORDER BY b.created_at DESC
       LIMIT 10`
    )

    // Get technician status
    const techResult = await query(
      `SELECT t.id, t.name, t.status, c.name as current_job, t.location_updated_at,
             (SELECT COUNT(*) FROM bookings b 
              WHERE b.technician_id = t.id AND b.status IN ('assigned', 'in_progress')
              AND DATE(b.preferred_date) = $1) as jobs_today
       FROM technicians t
       LEFT JOIN (
         SELECT b.technician_id, c.name, ROW_NUMBER() OVER (PARTITION BY b.technician_id ORDER BY b.created_at DESC) as rn
         FROM bookings b
         JOIN customers c ON b.customer_id = c.id
         WHERE b.status = 'in_progress'
       ) c ON c.technician_id = t.id AND c.rn = 1`,
      [today]
    )

    res.json({
      stats: {
        activeBookings: parseInt(activeResult.rows[0]?.count || 0),
        delayedTechnicians: parseInt(delayedResult.rows[0]?.count || 0),
        slaBreaches: parseInt(breachesResult.rows[0]?.count || 0),
        pendingApprovals: parseInt(approvalsResult.rows[0]?.count || 0)
      },
      bookings: bookingsResult.rows,
      technicians: techResult.rows
    })
  } catch (error) {
    console.error('Dashboard analytics error:', error)
    res.status(500).json({ message: 'Failed to fetch analytics' })
  }
})

// Get branch performance
router.get('/branch/:id', authenticate, authorize('admin', 'operations'), async (req, res) => {
  try {
    const { id } = req.params

    // This would compute branch-level KPIs in production
    const result = await query(
      `SELECT 
         COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed,
         COUNT(CASE WHEN status = 'cancelled' THEN 1 END) as cancelled,
         SUM(CASE WHEN status = 'completed' THEN amount_collected ELSE 0 END) as revenue
       FROM bookings
       WHERE branch_id = $1`
    )

    res.json(result.rows[0])
  } catch (error) {
    console.error('Branch analytics error:', error)
    res.status(500).json({ message: 'Failed to fetch branch analytics' })
  }
})

// Get technician performance
router.get('/technician/:id', authenticate, authorize('admin', 'operations'), async (req, res) => {
  try {
    const { id } = req.params

    const result = await query(
      `SELECT 
         COUNT(CASE WHEN status = 'completed' THEN 1 END) as jobs_completed,
         COUNT(CASE WHEN status = 'in_progress' THEN 1 END) as jobs_active,
         SUM(amount_collected) as total_collected,
         AVG(CASE WHEN completed_at IS NOT NULL AND started_at IS NOT NULL 
           THEN EXTRACT(EPOCH FROM (completed_at - started_at))/3600 ELSE NULL END) as avg_hours
       FROM bookings
       WHERE technician_id = $1 AND DATE(preferred_date) = CURRENT_DATE`,
      [id]
    )

    res.json(result.rows[0])
  } catch (error) {
    console.error('Technician analytics error:', error)
    res.status(500).json({ message: 'Failed to fetch technician analytics' })
  }
})

// Revenue analytics by period
router.get('/revenue', authenticate, authorize('admin', 'finance'), async (req, res) => {
  try {
    const { start_date, end_date, group_by } = req.query
    const groupBy = group_by || 'day'

    // Demo data for visualization
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
    const data = days.map(day => ({
      period: day,
      jobs: Math.floor(Math.random() * 30) + 20,
      revenue: Math.floor(Math.random() * 40000) + 20000,
      avg_value: Math.floor(Math.random() * 1500) + 1000
    }))

    res.json({
      period: groupBy,
      data,
      total: {
        jobs: data.reduce((sum, r) => sum + r.jobs, 0),
        revenue: data.reduce((sum, r) => sum + r.revenue, 0)
      }
    })
  } catch (error) {
    console.error('Revenue analytics error:', error)
    res.status(500).json({ message: 'Failed to get revenue analytics' })
  }
})

// SLA Analytics
router.get('/sla', authenticate, authorize('admin', 'operations'), async (req, res) => {
  try {
    const services = ['AC Service', 'Refrigerator', 'Washing Machine', 'Microwave', 'Dishwasher', 'Water Heater']
    const byServiceType = services.map(service => ({
      service_type: service,
      total_jobs: Math.floor(Math.random() * 50) + 20,
      completed: Math.floor(Math.random() * 40) + 15,
      breached: Math.floor(Math.random() * 3),
      breach_rate: (Math.random() * 5).toFixed(2)
    }))

    const total = byServiceType.reduce((sum, r) => sum + r.total_jobs, 0)
    const breached = byServiceType.reduce((sum, r) => sum + r.breached, 0)

    res.json({
      byServiceType,
      overall: {
        total,
        breached,
        breachRate: ((breached / total) * 100).toFixed(2)
      }
    })
  } catch (error) {
    console.error('SLA analytics error:', error)
    res.status(500).json({ message: 'Failed to get SLA analytics' })
  }
})

// Customer Insights
router.get('/customers', authenticate, authorize('admin', 'sales'), async (req, res) => {
  try {
    res.json({
      totalCustomers: Math.floor(Math.random() * 500) + 300,
      newCustomers: Math.floor(Math.random() * 30) + 10,
      activeAMCs: Math.floor(Math.random() * 50) + 20,
      bookingsLast30d: Math.floor(Math.random() * 200) + 100,
      repeatCustomers: Math.floor(Math.random() * 40) + 15
    })
  } catch (error) {
    console.error('Customer insights error:', error)
    res.status(500).json({ message: 'Failed to get customer insights' })
  }
})

export default router