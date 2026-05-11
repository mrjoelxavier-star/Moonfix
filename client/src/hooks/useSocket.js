import { useState, useEffect, useCallback, useRef } from 'react'
import { io } from 'socket.io-client'

const SOCKET_URL = import.meta.env.PROD 
  ? 'https://your-server.com' 
  : 'http://localhost:3001'

// Event emitter for cross-component communication
const eventEmitter = {
  listeners: new Map(),
  on(event, callback) {
    if (!this.listeners.has(event)) this.listeners.set(event, [])
    this.listeners.get(event).push(callback)
  },
  off(event, callback) {
    if (!this.listeners.has(event)) return
    const callbacks = this.listeners.get(event)
    const index = callbacks.indexOf(callback)
    if (index > -1) callbacks.splice(index, 1)
  },
  emit(event, data) {
    if (!this.listeners.has(event)) return
    this.listeners.get(event).forEach(cb => cb(data))
  }
}

export function useSocket() {
  const socketRef = useRef(null)
  const [connected, setConnected] = useState(false)
  const [lastEvent, setLastEvent] = useState(null)
  const [reconnectAttempts, setReconnectAttempts] = useState(0)
  const [rooms, setRooms] = useState(new Set())

  useEffect(() => {
    // Prevent multiple connections
    if (socketRef.current?.connected) return

    socketRef.current = io(SOCKET_URL, {
      transports: ['websocket'],
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      timeout: 10000
    })

    const socket = socketRef.current

    socket.on('connect', () => {
      console.log('🔌 Socket connected')
      setConnected(true)
      setReconnectAttempts(0)
      
      // Rejoin rooms after reconnect
      rooms.forEach(room => socket.emit('join', room))
    })

    socket.on('disconnect', (reason) => {
      console.log('🔌 Socket disconnected:', reason)
      setConnected(false)
    })

    socket.on('connect_error', (error) => {
      console.error('Socket connection error:', error.message)
      setReconnectAttempts(prev => prev + 1)
    })

    socket.on('reconnect', (attemptNumber) => {
      console.log('🔌 Reconnected after', attemptNumber, 'attempts')
    })

    socket.on('error', (error) => {
      console.error('Socket error:', error)
    })

    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect()
        socketRef.current = null
      }
    }
  }, [])

  // Subscribe to events
  const subscribe = useCallback((event, callback) => {
    if (socketRef.current) {
      socketRef.current.on(event, (data) => {
        setLastEvent({ event, data, timestamp: Date.now() })
        eventEmitter.emit(event, data) // Also emit to local event bus
        callback(data)
      })
    }
  }, [])

  // Emit events
  const emit = useCallback((event, data) => {
    if (socketRef.current?.connected) {
      socketRef.current.emit(event, data)
    } else {
      console.warn('Socket not connected, queuing event:', event)
      eventEmitter.emit(event, data) // Fallback to local emit
    }
  }, [])

  // Join room for role-based updates
  const joinRoom = useCallback((room) => {
    if (socketRef.current?.connected) {
      socketRef.current.emit('join', room)
      setRooms(prev => new Set([...prev, room]))
    }
  }, [])

  // Leave room
  const leaveRoom = useCallback((room) => {
    if (socketRef.current?.connected) {
      socketRef.current.emit('leave', room)
      setRooms(prev => {
        const next = new Set(prev)
        next.delete(room)
        return next
      })
    }
  }, [])

  return { 
    connected, 
    lastEvent, 
    reconnectAttempts, 
    rooms: Array.from(rooms),
    subscribe, 
    emit, 
    joinRoom, 
    leaveRoom,
    eventEmitter // Export for cross-component communication
  }
}

// Hook for Operations Dashboard
export function useOperationsLive() {
  const { connected, subscribe, emit, eventEmitter } = useSocket()
  const [bookings, setBookings] = useState([])
  const [technicians, setTechnicians] = useState([])
  const [alerts, setAlerts] = useState([])
  const [filters, setFilters] = useState({ status: '', zone: '', sla: '' })
  const [searchQuery, setSearchQuery] = useState('')

  useEffect(() => {
    // Listen for new bookings
    subscribe('new-booking', (data) => {
      setBookings(prev => [data, ...prev])
      addAlert('info', `New booking: ${data.serviceType}`, `Booking #${data.id}`)
    })

    // Listen for booking status changes
    subscribe('booking-status-changed', (data) => {
      setBookings(prev => prev.map(b => 
        b.bookingId === data.bookingId ? { ...b, status: data.status } : b
      ))
      addAlert('success', `Status: ${data.status}`, `Booking #${data.bookingId}`)
    })

    // Listen for technician assignments
    subscribe('booking-assigned', (data) => {
      setBookings(prev => prev.map(b => 
        b.id === data.bookingId ? { ...b, technicianId: data.technicianId } : b
      ))
      addAlert('success', `Technician assigned`, `Booking #${data.bookingId}`)
    })

    // Listen for technician status changes
    subscribe('tech:status', (data) => {
      setTechnicians(prev => prev.map(t => 
        t.id === data.technicianId ? { ...t, status: data.status } : t
      ))
    })

    // Listen for SLA warnings
    subscribe('sla:warning', (data) => {
      addAlert('warning', `SLA at risk`, `Booking #${data.bookingId}`)
    })

    // Listen for SLA breaches
    subscribe('sla:breached', (data) => {
      addAlert('danger', `SLA BREACHED`, `Booking #${data.bookingId}`)
    })

    // Listen for inventory alerts
    subscribe('inventory:low', (data) => {
      addAlert('warning', `Low stock: ${data.item}`, data.item)
    })
  }, [subscribe])

  function addAlert(type, title, message) {
    setAlerts(prev => [...prev.slice(-9), { 
      id: `${Date.now()}-${Math.random()}`,
      type, 
      title,
      message,
      timestamp: new Date()
    }])
  }

  function clearAlerts() {
    setAlerts([])
  }

  // Filter bookings
  const filteredBookings = bookings.filter(b => {
    if (filters.status && b.status !== filters.status) return false
    if (filters.zone && b.zone !== filters.zone) return false
    if (filters.sla === 'warning' && b.slaStatus !== 'warning') return false
    if (filters.sla === 'breached' && b.slaStatus !== 'breached') return false
    if (searchQuery) {
      const query = searchQuery.toLowerCase()
      return b.customer?.name?.toLowerCase().includes(query) || 
             b.serviceType?.toLowerCase().includes(query) ||
             b.id?.toString().includes(query)
    }
    return true
  })

  return { 
    connected, 
    bookings: filteredBookings, 
    setBookings, 
    technicians, 
    setTechnicians, 
    alerts, 
    clearAlerts,
    filters,
    setFilters,
    searchQuery,
    setSearchQuery,
    emit 
  }
}

// Hook for Technician Mobile
export function useTechnicianLive({ technicianId }) {
  const { connected, subscribe, emit, eventEmitter } = useSocket()
  const [jobQueue, setJobQueue] = useState([])
  const [currentJob, setCurrentJob] = useState(null)
  const [notifications, setNotifications] = useState([])
  const [location, setLocation] = useState(null)
  const [offlineQueue, setOfflineQueue] = useState([])

  useEffect(() => {
    if (!technicianId) return

    // Join technician's room
    emit('join-room', `technician-${technicianId}`)

    // Listen for new job assignments
    subscribe('job:assigned', (data) => {
      if (data.technicianId === technicianId) {
        setJobQueue(prev => [...prev, data])
        addNotification('New job assigned', `${data.customerName} - ${data.serviceType}`)
      }
    })

    // Listen for job cancellations
    subscribe('job:cancelled', (data) => {
      setJobQueue(prev => prev.filter(j => j.bookingId !== data.bookingId))
      addNotification('Job cancelled', `Booking #${data.bookingId}`)
    })

    // Listen for customer updates
    subscribe('customer:updated', (data) => {
      setCurrentJob(prev => prev ? { ...prev, ...data } : null)
    })

    // Listen for urgent jobs
    subscribe('job:urgent', (data) => {
      if (data.technicianId === technicianId) {
        addNotification('URGENT', `Priority job: ${data.serviceType}`)
      }
    })

    return () => {
      emit('leave-room', `technician-${technicianId}`)
    }
  }, [technicianId, subscribe, emit])

  function addNotification(title, message) {
    setNotifications(prev => [...prev.slice(-4), {
      id: Date.now(),
      title,
      message,
      timestamp: new Date()
    }])
  }

  function updateStatus(status) {
    emit('tech:status', { 
      technicianId, 
      status,
      timestamp: new Date().toISOString()
    })
  }

  function updateLocation(latitude, longitude, accuracy) {
    const locData = { 
      technicianId, 
      latitude, 
      longitude, 
      accuracy,
      timestamp: new Date().toISOString()
    }
    setLocation(locData)
    emit('tech:location', locData)
  }

  function startJob(bookingId) {
    emit('job:start', { technicianId, bookingId })
    setCurrentJob(jobQueue.find(j => j.bookingId === bookingId))
  }

  function completeJob(bookingId, data) {
    emit('job:complete', { 
      technicianId, 
      bookingId,
      ...data,
      completedAt: new Date().toISOString()
    })
    setCurrentJob(null)
    setJobQueue(prev => prev.filter(j => j.bookingId !== bookingId))
  }

  return { 
    connected, 
    jobQueue, 
    setJobQueue, 
    currentJob, 
    setCurrentJob, 
    notifications,
    location,
    updateStatus, 
    updateLocation,
    startJob,
    completeJob
  }
}

// Emit helper for manual updates
export function emitUpdate(event, data) {
  eventEmitter.emit(event, data)
}