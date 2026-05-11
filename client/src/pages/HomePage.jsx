import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { publicApi } from '../services/api'
import { Wrench, CheckCircle, Users, Clock, ArrowRight, Star, Shield, Zap } from 'lucide-react'
import './HomePage.css'

export default function HomePage() {
  const [stats, setStats] = useState({
    servicesCompleted: 0,
    activeTechnicians: 0,
    satisfaction: 0,
    responseRate: 0
  })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadStats()
    loadDemoStats()
  }, [])

  async function loadStats() {
    try {
      const response = await publicApi.getStats()
      setStats(response.data)
    } catch (error) {
      console.log('Using demo stats')
    } finally {
      setLoading(false)
    }
  }

  function loadDemoStats() {
    // Animate counters for demo
    const targets = { servicesCompleted: 15420, activeTechnicians: 48, satisfaction: 98, responseRate: 99 }
    const duration = 2000
    const steps = 60
    const interval = duration / steps
    let step = 0

    const timer = setInterval(() => {
      step++
      const progress = step / steps
      const eased = 1 - Math.pow(1 - progress, 3) // Ease out cubic

      setStats({
        servicesCompleted: Math.floor(targets.servicesCompleted * eased),
        activeTechnicians: Math.floor(targets.activeTechnicians * eased),
        satisfaction: Math.floor(targets.satisfaction * eased),
        responseRate: Math.floor(targets.responseRate * eased)
      })

      if (step >= steps) clearInterval(timer)
    }, interval)
  }

  return (
    <div className="home-page">
      {/* Hero Section */}
      <section className="hero">
        <div className="hero-content container">
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: [0.4, 0, 0.2, 1] }}
          >
            <span className="hero-badge">Enterprise Service Platform</span>
            <h1 className="hero-title">
              Appliance Service<br />
              <span className="hero-title-accent">Operations</span><br />
              Reimagined
            </h1>
            <p className="hero-description">
              MOONFIX OS orchestrates your entire service operation — from customer inquiry 
              to technician dispatch, inventory management, and financial reconciliation. 
              One synchronized platform.
            </p>
            <div className="hero-actions">
              <Link to="/booking" className="btn btn-primary btn-large">
                Book Service
                <ArrowRight size={20} />
              </Link>
              <a href="#services" className="btn btn-secondary btn-large">
                Explore Services
              </a>
            </div>
          </motion.div>
        </div>

        {/* Hero Stats */}
        <div className="hero-stats">
          <div className="stats-grid container">
            <StatCounter 
              icon={CheckCircle}
              label="Services Completed"
              value={stats.servicesCompleted}
              suffix="+"
            />
            <StatCounter 
              icon={Users}
              label="Active Technicians"
              value={stats.activeTechnicians}
            />
            <StatCounter 
              icon={Star}
              label="Customer Satisfaction"
              value={stats.satisfaction}
              suffix="%"
            />
            <StatCounter 
              icon={Zap}
              label="Response Success"
              value={stats.responseRate}
              suffix="%"
            />
          </div>
        </div>
      </section>

      {/* Services Section */}
      <section id="services" className="services-section">
        <div className="container">
          <div className="section-header">
            <span className="section-label">Our Services</span>
            <h2>Comprehensive Appliance Solutions</h2>
            <p>End-to-end service for residential and commercial appliances</p>
          </div>

          <div className="services-grid">
            <ServiceCard 
              icon={Wrench}
              title="AC Repair & Service"
              description="Split AC, Window AC, Central AC — installation, repair, and annual maintenance"
              services={['Split AC Service', 'Window AC Service', 'Central AC', 'AC Gas Top-up']}
            />
            <ServiceCard 
              icon={Zap}
              title="Refrigerator Service"
              description="All refrigerator types — single door, double door, side-by-side"
              services={['Single Door', 'Double Door', 'Side-by-Side', 'Deep Freezer']}
            />
            <ServiceCard 
              icon={Users}
              title="Washing Machine"
              description="Fully automatic, semi-automatic, and dryer services"
              services={['Front Load', 'Top Load', 'Semi Automatic', 'Dryer Service']}
            />
            <ServiceCard 
              icon={Shield}
              title="Dishwasher & Microwave"
              description="Built-in appliance specialists"
              services={['Dishwasher', 'Microwave Ovens', 'Built-in Hobs', 'Chimneys']}
            />
          </div>
        </div>
      </section>

      {/* Why Choose Section */}
      <section id="about" className="why-section">
        <div className="container">
          <div className="why-content">
            <div className="why-text">
              <span className="section-label">Why MOONFIX</span>
              <h2>Operational Excellence Through Synchronization</h2>
              <p>
                Traditional service companies suffer from fragmentation — customer calls disappear, 
                technician movements become invisible, inventory and finances drift apart. MOONFIX OS eliminates 
                this chaos by creating one continuously synchronized operational intelligence network.
              </p>
              <ul className="why-features">
                <li>
                  <CheckCircle size={20} />
                  <span>Real-time technician tracking & SLA monitoring</span>
                </li>
                <li>
                  <CheckCircle size={20} />
                  <span>Automated inventory synchronization</span>
                </li>
                <li>
                  <CheckCircle size={20} />
                  <span>Digital wallet & COD accountability</span>
                </li>
                <li>
                  <CheckCircle size={20} />
                  <span>Predictive analytics & early warning</span>
                </li>
              </ul>
            </div>
            <div className="why-visual">
              <div className="visual-card">
                <div className="visual-icon">●</div>
                <h3>MOONFIX OS</h3>
                <p>Enterprise Operational Platform</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="cta-section">
        <div className="container">
          <div className="cta-card">
            <h2>Ready to Transform Your Operations?</h2>
            <p>Experience the future of appliance service management</p>
            <Link to="/booking" className="btn btn-primary btn-large">
              Get Started
              <ArrowRight size={20} />
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}

function StatCounter({ icon: Icon, label, value, suffix = '' }) {
  const formatted = value.toLocaleString() + suffix
  
  return (
    <motion.div 
      className="stat-card"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6 }}
    >
      <div className="stat-icon">
        <Icon size={24} />
      </div>
      <div className="stat-value">{formatted}</div>
      <div className="stat-label">{label}</div>
    </motion.div>
  )
}

function ServiceCard({ icon: Icon, title, description, services }) {
  return (
    <motion.div 
      className="service-card"
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.6 }}
    >
      <div className="service-icon">
        <Icon size={28} />
      </div>
      <h3>{title}</h3>
      <p>{description}</p>
      <ul className="service-list">
        {services.map(service => (
          <li key={service}>{service}</li>
        ))}
      </ul>
      <Link to="/booking" className="service-link">
        Book Now <ArrowRight size={16} />
      </Link>
    </motion.div>
  )
}