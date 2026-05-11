import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { analyticsApi, walletApi, inventoryApi } from '../services/api'
import { 
  TrendingUp,
  Users,
  Wrench,
  DollarSign,
  Package,
  Clock,
  AlertTriangle,
  CheckCircle,
  Activity,
  BarChart3
} from 'lucide-react'
import './ExecutiveDashboard.css'

export default function ExecutiveDashboard() {
  const [data, setData] = useState({
    kpis: {
      revenue: 245000,
      revenueGrowth: 12,
      jobsCompleted: 342,
      jobsGrowth: 8,
      activeTechnicians: 12,
      slaCompliance: 96.5,
      customerSatisfaction: 4.5
    },
    dailyTrend: [],
    zonePerformance: [],
    topTechnicians: [],
    loading: true
  })

  useEffect(() => {
    loadDashboard()
  }, [])

  async function loadDashboard() {
    try {
      // Demo data for executive view
      setData({
        kpis: {
          revenue: 245000,
          revenueGrowth: 12,
          jobsCompleted: 342,
          jobsGrowth: 8,
          activeTechnicians: 12,
          slaCompliance: 96.5,
          customerSatisfaction: 4.5
        },
        dailyTrend: [
          { day: 'Mon', revenue: 32000, jobs: 42 },
          { day: 'Tue', revenue: 28000, jobs: 38 },
          { day: 'Wed', revenue: 35000, jobs: 48 },
          { day: 'Thu', revenue: 41000, jobs: 55 },
          { day: 'Fri', revenue: 38000, jobs: 52 },
          { day: 'Sat', revenue: 45000, jobs: 62 },
          { day: 'Sun', revenue: 26000, jobs: 35 }
        ],
        zonePerformance: [
          { zone: 'Central', jobs: 95, revenue: 72000 },
          { zone: 'South', jobs: 82, revenue: 58000 },
          { zone: 'North', jobs: 76, revenue: 52000 },
          { zone: 'West', jobs: 65, revenue: 45000 },
          { zone: 'East', jobs: 45, revenue: 32000 }
        ],
        topTechnicians: [
          { name: 'Kumar S', jobs: 45, revenue: 42000, rating: 4.8 },
          { name: 'Rajesh', jobs: 42, revenue: 38000, rating: 4.7 },
          { name: 'Murali', jobs: 38, revenue: 35000, rating: 4.6 }
        ],
        loading: false
      })
    } catch (error) {
      console.error('Failed to load:', error)
      setData(prev => ({ ...prev, loading: false }))
    }
  }

  return (
    <div className="executive-dashboard">
      <div className="dashboard-header">
        <div>
          <h1>Executive Overview</h1>
          <p>Enterprise operational intelligence</p>
        </div>
        <div className="header-period">
          Last 7 Days
        </div>
      </div>

      {/* KPI Row */}
      <div className="kpi-row">
        <KpiCard 
          icon={DollarSign}
          label="Total Revenue"
          value={`₹${(data.kpis.revenue / 1000).toFixed(0)}k`}
          change={`+${data.kpis.revenueGrowth}%`}
          color="success"
        />
        <KpiCard 
          icon={CheckCircle}
          label="Jobs Completed"
          value={data.kpis.jobsCompleted}
          change={`+${data.kpis.jobsGrowth}%`}
          color="info"
        />
        <KpiCard 
          icon={Users}
          label="Active Techs"
          value={data.kpis.activeTechnicians}
          change="0"
          color="default"
        />
        <KpiCard 
          icon={Activity}
          label="SLA Compliance"
          value={`${data.kpis.slaCompliance}%`}
          change="+2%"
          color="success"
        />
        <KpiCard 
          icon={TrendingUp}
          label="Customer Rating"
          value={`${data.kpis.customerSatisfaction}/5`}
          change="+0.2"
          color="warning"
        />
      </div>

      {/* Charts Grid */}
      <div className="charts-grid">
        {/* Daily Trend */}
        <div className="dashboard-card trend-chart">
          <div className="card-header">
            <h2>Daily Revenue & Jobs</h2>
            <BarChart3 size={18} />
          </div>
          <div className="chart-content">
            <div className="bar-chart">
              {data.dailyTrend.map((day, index) => (
                <div key={day.day} className="bar-item">
                  <div className="bar-container">
                    <motion.div 
                      className="bar"
                      initial={{ height: 0 }}
                      animate={{ height: `${(day.revenue / 50000) * 100}%` }}
                      transition={{ delay: index * 0.1, duration: 0.5 }}
                    />
                  </div>
                  <span className="bar-label">{day.day}</span>
                  <span className="bar-value">₹{(day.revenue / 1000).toFixed(0)}k</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Zone Performance */}
        <div className="dashboard-card zone-performance">
          <div className="card-header">
            <h2>Zone Performance</h2>
            <Package size={18} />
          </div>
          <div className="card-content">
            {data.zonePerformance.map(zone => (
              <div key={zone.zone} className="zone-item">
                <div className="zone-info">
                  <span className="zone-name">{zone.zone}</span>
                  <span className="zone-jobs">{zone.jobs} jobs</span>
                </div>
                <div className="zone-bar">
                  <div 
                    className="zone-progress"
                    style={{ width: `${(zone.jobs / 100) * 100}%` }}
                  />
                </div>
                <span className="zone-revenue">₹{(zone.revenue / 1000).toFixed(0)}k</span>
              </div>
            ))}
          </div>
        </div>

        {/* Top Technicians */}
        <div className="dashboard-card top-technicians">
          <div className="card-header">
            <h2>Top Performers</h2>
            <Wrench size={18} />
          </div>
          <div className="card-content">
            {data.topTechnicians.map((tech, index) => (
              <div key={tech.name} className="tech-rank">
                <span className="rank-number">{index + 1}</span>
                <div className="tech-info">
                  <span className="tech-name">{tech.name}</span>
                  <span className="tech-stats">{tech.jobs} jobs • ₹{(tech.revenue / 1000).toFixed(0)}k</span>
                </div>
                <span className="tech-rating">★ {tech.rating}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Alerts & Warnings */}
        <div className="dashboard-card alerts-summary">
          <div className="card-header">
            <h2>Operational Alerts</h2>
            <AlertTriangle size={18} />
          </div>
          <div className="card-content">
            <div className="alert-item warning">
              <AlertTriangle size={16} />
              <span>2 technicians approaching workload limit</span>
            </div>
            <div className="alert-item info">
              <Package size={16} />
              <span>3 inventory items below minimum</span>
            </div>
            <div className="alert-item success">
              <CheckCircle size={16} />
              <span>SLA compliance improved by 5%</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function KpiCard({ icon: Icon, label, value, change, color }) {
  const isPositive = change?.startsWith('+')
  
  return (
    <motion.div 
      className={`kpi-card ${color || ''}`}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <div className="kpi-icon">
        <Icon size={20} />
      </div>
      <div className="kpi-content">
        <span className="kpi-value">{value}</span>
        <span className="kpi-label">{label}</span>
      </div>
      <span className={`kpi-change ${isPositive ? 'positive' : 'negative'}`}>
        {change}
      </span>
    </motion.div>
  )
}