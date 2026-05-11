import jwt from 'jsonwebtoken'
import pool, { query } from '../config/database.js'

const JWT_SECRET = process.env.JWT_SECRET || 'moonfix-secret-key-change-in-production'

export async function authenticate(req, res, next) {
  try {
    const authHeader = req.headers.authorization
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'No token provided' })
    }

    const token = authHeader.split(' ')[1]
    
    const decoded = jwt.verify(token, JWT_SECRET)
    
    // Get user from database
    const result = await query(
      'SELECT id, email, name, role, phone, branch_id, is_active FROM users WHERE id = $1',
      [decoded.userId]
    )

    if (result.rows.length === 0) {
      return res.status(401).json({ message: 'User not found' })
    }

    const user = result.rows[0]

    if (!user.is_active) {
      return res.status(401).json({ message: 'Account is disabled' })
    }

    req.user = user
    next()
  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({ message: 'Invalid token' })
    }
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ message: 'Token expired' })
    }
    next(error)
  }
}

export function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: 'Not authenticated' })
    }

    if (!roles.includes(req.user.role) && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Insufficient permissions' })
    }

    next()
  }
}

export function generateToken(user) {
  return jwt.sign(
    { userId: user.id, email: user.email, role: user.role },
    JWT_SECRET,
    { expiresIn: '7d' }
  )
}

export { JWT_SECRET }