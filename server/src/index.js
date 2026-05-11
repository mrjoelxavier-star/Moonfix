import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import morgan from 'morgan'
import http from 'http'
import { Server } from 'socket.io'
import dotenv from 'dotenv'

import authRoutes from './routes/auth.js'
import publicRoutes from './routes/public.js'
import customerRoutes from './routes/customers.js'
import bookingsRoutes from './routes/bookings.js'
import techniciansRoutes from './routes/technicians.js'
import inventoryRoutes from './routes/inventory.js'
import walletRoutes from './routes/wallet.js'
import analyticsRoutes from './routes/analytics.js'

dotenv.config()

const app = express()
const server = http.createServer(app)

// Socket.IO for real-time updates
const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    methods: ['GET', 'POST']
  }
})

// Middleware
app.use(helmet())
app.use(cors())
app.use(morgan('dev'))
app.use(express.json())
app.use(express.urlencoded({ extended: true }))

// Make io available to routes
app.set('io', io)

// Routes
app.use('/api/auth', authRoutes)
app.use('/api/public', publicRoutes)
app.use('/api/customers', customerRoutes)
app.use('/api/bookings', bookingsRoutes)
app.use('/api/technicians', techniciansRoutes)
app.use('/api/inventory', inventoryRoutes)
app.use('/api/wallet', walletRoutes)
app.use('/api/analytics', analyticsRoutes)

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() })
});

// Socket.IO connection handling
io.on('connection', (socket) => {
  console.log('Client connected:', socket.id)

  socket.on('join-room', (room) => {
    socket.join(room)
    console.log(`Socket ${socket.id} joined room: ${room}`)
  })

  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id)
  })
})

// Error handling
app.use((err, req, res, next) => {
  console.error(err.stack)
  res.status(500).json({ 
    message: 'Internal server error',
    error: process.env.NODE_ENV === 'development' ? err.message : undefined
  })
})

// 404 handler
app.use((req, res) => {
  res.status(404).json({ message: 'Route not found' })
})

const PORT = process.env.PORT || 3001

server.listen(PORT, () => {
  console.log(`🚀 MOONFIX OS Server running on port ${PORT}`)
})

export { app, io }