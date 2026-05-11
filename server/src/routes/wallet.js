import express from 'express'
import { query, transaction } from '../config/database.js'
import { authenticate, authorize } from '../middleware/auth.js'

const router = express.Router()

// Get technician wallet
router.get('/technician/:id', authenticate, async (req, res) => {
  try {
    const { id } = req.params
    const result = await query(
      `SELECT w.*, t.name as technician_name
       FROM wallets w
       JOIN technicians t ON w.technician_id = t.id
       WHERE w.technician_id = $1`,
      [id]
    )

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Wallet not found' })
    }

    res.json({ wallet: result.rows[0] })
  } catch (error) {
    console.error('Get wallet error:', error)
    res.status(500).json({ message: 'Failed to fetch wallet' })
  }
})

// Get all wallets (admin)
router.get('/all', authenticate, authorize('admin', 'finance'), async (req, res) => {
  try {
    const result = await query(
      `SELECT w.*, t.name as technician_name,
             (w.total_collected - w.total_settled) as pending_amount
       FROM wallets w
       JOIN technicians t ON w.technician_id = t.id
       ORDER BY pending_amount DESC`
    )
    res.json({ wallets: result.rows })
  } catch (error) {
    console.error('Get all wallets error:', error)
    res.status(500).json({ message: 'Failed to fetch wallets' })
  }
})

// Get pending settlements
router.get('/pending', authenticate, authorize('admin', 'finance'), async (req, res) => {
  try {
    const result = await query(
      `SELECT w.*, t.name as technician_name,
             (w.total_collected - w.total_settled) as pending_settlement
       FROM wallets w
       JOIN technicians t ON w.technician_id = t.id
       WHERE w.balance > 0
       ORDER BY pending_settlement DESC`
    )
    res.json({ wallets: result.rows })
  } catch (error) {
    console.error('Get pending error:', error)
    res.status(500).json({ message: 'Failed to fetch pending' })
  }
})

// Record collection
router.post('/collect', authenticate, authorize('admin', 'operations', 'technician'), async (req, res) => {
  try {
    const { technician_id, booking_id, amount, payment_mode } = req.body

    if (!technician_id || !amount) {
      return res.status(400).json({ message: 'Technician ID and amount required' })
    }

    await transaction(async (client) => {
      // Get wallet
      let walletResult = await client.query(
        'SELECT * FROM wallets WHERE technician_id = $1',
        [technician_id]
      )

      if (walletResult.rows.length === 0) {
        // Create wallet if doesn't exist
        walletResult = await client.query(
          'INSERT INTO wallets (technician_id, total_collected, total_settled, balance) VALUES ($1, 0, 0, 0) RETURNING *',
          [technician_id]
        )
      }

      const wallet = walletResult.rows[0]
      const companyShare = amount * 0.70 // Company takes 70%
      const techShare = amount * 0.30 // Tech keeps 30%

      // Update wallet balance
      await client.query(
        `UPDATE wallets 
         SET total_collected = total_collected + $1, balance = balance + $1, updated_at = CURRENT_TIMESTAMP
         WHERE id = $2`,
        [amount, wallet.id]
      )

      // Update booking if amount collected
      if (booking_id) {
        await client.query(
          `UPDATE bookings SET amount_collected = $1, payment_mode = $2, updated_at = CURRENT_TIMESTAMP
           WHERE id = $3`,
          [amount, payment_mode || 'COD', booking_id]
        )
      }

      // Create immutable wallet ledger entry
      await client.query(
        `INSERT INTO wallet_ledger (technician_id, booking_id, amount_collected, company_share, technician_share, payment_mode)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [technician_id, booking_id, amount, companyShare, techShare, payment_mode || 'COD']
      )

      // Create immutable history entry
      await client.query(
        `INSERT INTO wallet_history (wallet_id, transaction_type, amount, balance_after, notes)
         VALUES ($1, 'collection', $2, $3, $4)`,
        [wallet.id, amount, wallet.balance + amount, `Collection for booking ${booking_id}`]
      )
    })

    res.json({ message: 'Collection recorded successfully' })
  } catch (error) {
    console.error('Collection error:', error)
    res.status(500).json({ message: 'Failed to record collection' })
  }
})

// Settle amount
router.post('/:id/settle', authenticate, authorize('admin', 'finance'), async (req, res) => {
  try {
    const { id } = req.params
    const { amount, notes } = req.body

    if (!amount) {
      return res.status(400).json({ message: 'Amount required' })
    }

    await transaction(async (client) => {
      // Check wallet balance
      const walletResult = await client.query(
        'SELECT * FROM wallets WHERE id = $1',
        [id]
      )

      if (walletResult.rows.length === 0) {
        throw new Error('Wallet not found')
      }

      const wallet = walletResult.rows[0]
      const availableBalance = wallet.total_collected - wallet.total_settled

      if (amount > availableBalance) {
        throw new Error('Insufficient balance')
      }

      // Update wallet
      await client.query(
        `UPDATE wallets 
         SET total_settled = total_settled + $1, balance = balance - $1, updated_at = CURRENT_TIMESTAMP
         WHERE id = $2`,
        [amount, id]
      )

      // Create immutable settlement record
      await client.query(
        `INSERT INTO wallet_transactions (wallet_id, amount, type, notes)
         VALUES ($1, $2, 'settlement', $3)`,
        [id, amount, notes]
      )
    })

    res.json({ message: 'Settlement recorded successfully' })
  } catch (error) {
    console.error('Settlement error:', error)
    res.status(500).json({ message: 'Failed to record settlement' })
  }
})

export default router