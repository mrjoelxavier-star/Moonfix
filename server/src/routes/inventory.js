import express from 'express'
import { query } from '../config/database.js'
import { authenticate, authorize } from '../middleware/auth.js'

const router = express.Router()

// Get all inventory
router.get('/', authenticate, async (req, res) => {
  try {
    const { category } = req.query
    
    let queryText = 'SELECT * FROM inventory'
    const params = []

    if (category) {
      queryText += ' WHERE category = $1'
      params.push(category)
    }

    queryText += ' ORDER BY name'

    const result = await query(queryText, params)
    res.json({ inventory: result.rows })
  } catch (error) {
    console.error('Get inventory error:', error)
    res.status(500).json({ message: 'Failed to fetch inventory' })
  }
})

// Get low stock items
router.get('/low-stock', authenticate, async (req, res) => {
  try {
    const result = await query(
      'SELECT * FROM inventory WHERE quantity <= min_quantity ORDER BY quantity'
    )
    res.json({ inventory: result.rows })
  } catch (error) {
    console.error('Get low stock error:', error)
    res.status(500).json({ message: 'Failed to fetch low stock items' })
  }
})

// Get inventory item by ID
router.get('/:id', authenticate, async (req, res) => {
  try {
    const { id } = req.params
    const result = await query('SELECT * FROM inventory WHERE id = $1', [id])

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Item not found' })
    }

    res.json({ item: result.rows[0] })
  } catch (error) {
    console.error('Get inventory item error:', error)
    res.status(500).json({ message: 'Failed to fetch item' })
  }
})

// Reserve inventory for job
router.post('/reserve', authenticate, authorize('admin', 'operations', 'technician'), async (req, res) => {
  try {
    const { inventory_id, quantity, technician_id, booking_id } = req.body

    if (!inventory_id || !quantity) {
      return res.status(400).json({ message: 'Inventory ID and quantity required' })
    }

    // Check availability
    const item = await query('SELECT * FROM inventory WHERE id = $1', [inventory_id])
    if (item.rows.length === 0) {
      return res.status(404).json({ message: 'Item not found' })
    }

    if (item.rows[0].quantity < quantity) {
      return res.status(400).json({ message: 'Insufficient stock' })
    }

    // Reserve (deduct from available)
    await query(
      'UPDATE inventory SET quantity = quantity - $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
      [quantity, inventory_id]
    )

    // Record movement
    await query(
      `INSERT INTO inventory_movements (inventory_id, technician_id, booking_id, quantity, type)
       VALUES ($1, $2, $3, $4, 'reserved')`,
      [inventory_id, technician_id, booking_id, quantity]
    )

    res.json({ message: 'Inventory reserved successfully' })
  } catch (error) {
    console.error('Reserve inventory error:', error)
    res.status(500).json({ message: 'Failed to reserve inventory' })
  }
})

// Adjust stock
router.patch('/:id/adjust', authenticate, authorize('admin', 'operations'), async (req, res) => {
  try {
    const { id } = req.params
    const { quantity, notes } = req.body

    const result = await query(
      `UPDATE inventory SET quantity = COALESCE($1, quantity), updated_at = CURRENT_TIMESTAMP 
       WHERE id = $2 RETURNING *`,
      [quantity, id]
    )

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Item not found' })
    }

    // Record movement
    await query(
      `INSERT INTO inventory_movements (inventory_id, quantity, type, notes)
       VALUES ($1, $2, 'adjustment', $3)`,
      [id, quantity, notes]
    )

    res.json({ item: result.rows[0] })
  } catch (error) {
    console.error('Adjust stock error:', error)
    res.status(500).json({ message: 'Failed to adjust stock' })
  }
})

export default router