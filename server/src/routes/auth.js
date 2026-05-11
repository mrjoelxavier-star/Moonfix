import express from 'express'
import bcrypt from 'bcryptjs'
import pool, { query } from '../config/database.js'
import { generateToken, authenticate, authorize } from '../middleware/auth.js'

const router = express.Router()

// Login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body

    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password required' })
    }

    const result = await query(
      'SELECT id, email, password_hash, name, role, phone, is_active FROM users WHERE email = $1',
      [email]
    )

    if (result.rows.length === 0) {
      return res.status(401).json({ message: 'Invalid credentials' })
    }

    const user = result.rows[0]

    const isValidPassword = await bcrypt.compare(password, user.password_hash)
    if (!isValidPassword) {
      return res.status(401).json({ message: 'Invalid credentials' })
    }

    if (!user.is_active) {
      return res.status(401).json({ message: 'Account is disabled' })
    }

    const token = generateToken(user)

    res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        phone: user.phone
      }
    })
  } catch (error) {
    console.error('Login error:', error)
    res.status(500).json({ message: 'Login failed' })
  }
})

// Get current user
router.get('/me', authenticate, async (req, res) => {
  res.json({ user: req.user })
})

// Logout
router.post('/logout', authenticate, async (req, res) => {
  // In a full implementation, you'd black-list the token
  res.json({ message: 'Logged out successfully' })
})

// Register (admin only in production)
router.post('/register', authenticate, authorize('admin'), async (req, res) => {
  try {
    const { email, password, name, role, phone } = req.body

    const password_hash = await bcrypt.hash(password, 10)

    const result = await query(
      `INSERT INTO users (email, password_hash, name, role, phone)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, email, name, role, phone`,
      [email, password_hash, name, role || 'technician', phone]
    )

    res.status(201).json({ user: result.rows[0] })
  } catch (error) {
    if (error.code === '23505') {
      return res.status(400).json({ message: 'Email already exists' })
    }
    console.error('Registration error:', error)
    res.status(500).json({ message: 'Registration failed' })
  }
})

export default router