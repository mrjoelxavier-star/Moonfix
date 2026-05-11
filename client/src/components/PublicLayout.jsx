import { Outlet, Link, useLocation } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import './PublicLayout.css'

export default function PublicLayout() {
  const location = useLocation()
  const [scrolled, setScrolled] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 50)
    }
    window.addEventListener('scroll', handleScroll)
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  useEffect(() => {
    setMobileMenuOpen(false)
  }, [location.pathname])

  return (
    <div className="public-layout">
      {/* Glowing Moon Background */}
      <div className="moon-bg">
        <div className="moon-glow" />
      </div>

      {/* Navigation */}
      <header className={`public-nav ${scrolled ? 'scrolled' : ''}`}>
        <div className="nav-container">
          <Link to="/" className="nav-logo">
            <span className="logo-icon">●</span>
            <span className="logo-text">MOONFIX</span>
          </Link>

          <nav className={`nav-links ${mobileMenuOpen ? 'open' : ''}`}>
            <Link to="/" className={location.pathname === '/' ? 'active' : ''}>Home</Link>
            <Link to="/booking" className={location.pathname === '/booking' ? 'active' : ''}>Book Service</Link>
            <a href="#services">Services</a>
            <a href="#about">About</a>
            <Link to="/login" className="nav-login-btn">
              Login
            </Link>
          </nav>

          <button 
            className="mobile-menu-toggle"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Toggle menu"
          >
            <span></span>
            <span></span>
            <span></span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <AnimatePresence mode="wait">
        <motion.main
          key={location.pathname}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          transition={{ duration: 0.4, ease: [0.4, 0, 0.2, 1] }}
        >
          <Outlet />
        </motion.main>
      </AnimatePresence>

      {/* Footer */}
      <footer className="public-footer">
        <div className="footer-container">
          <div className="footer-brand">
            <span className="logo-icon">●</span>
            <span className="logo-text">MOONFIX OS</span>
            <p className="footer-tagline">Enterprise Operational Excellence</p>
          </div>
          <div className="footer-links">
            <div className="footer-col">
              <h4>Services</h4>
              <a href="#">AC Repair</a>
              <a href="#">Refrigerator</a>
              <a href="#">Washing Machine</a>
              <a href="#">Dishwasher</a>
            </div>
            <div className="footer-col">
              <h4>Company</h4>
              <a href="#">About Us</a>
              <a href="#">Careers</a>
              <a href="#">Contact</a>
            </div>
            <div className="footer-col">
              <h4>Legal</h4>
              <a href="#">Privacy</a>
              <a href="#">Terms</a>
              <a href="#">SLA</a>
            </div>
          </div>
        </div>
        <div className="footer-bottom">
          <p>© 2024 MOONFIX OS. All rights reserved.</p>
        </div>
      </footer>
    </div>
  )
}