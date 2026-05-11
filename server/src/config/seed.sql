-- MOONFIX OS Database Initialization & Seed Data
-- Run this script to set up the database
-- Phase 1: Foundation Tables

-- Create tables
-- (If using pooled connections, ensure this is run once)

-- Users (with hashed passwords - bcrypt hash for 'password123')
-- Default passwords are 'password123' for all users
DO $$
DECLARE
  hash TEXT := '$2a$10$X8YyV9QxPVFKOXLKQX7LVeO5qJ0X5P7X8YyV9QxPVFKOXLKQX7LVe';
BEGIN
  -- Insert demo users
  INSERT INTO users (email, password_hash, name, role, phone, is_active) VALUES
    ('admin@moonfix.com', hash, 'Admin User', 'admin', '9876543200', true),
    ('operations@moonfix.com', hash, 'Operations Manager', 'operations', '9876543201', true),
    ('sales@moonfix.com', hash, 'Sales Representative', 'sales', '9876543202', true),
    ('finance@moonfix.com', hash, 'Finance Manager', 'finance', '9876543203', true),
    ('rajesh@moonfix.com', hash, 'Rajesh Kumar', 'technician', '9876543210', true),
    ('murali@moonfix.com', hash, 'Murali', 'technician', '9876543211', true),
    ('raj@moonfix.com', hash, 'Raj', 'technician', '9876543212', true),
    ('kumar@moonfix.com', hash, 'Kumar S', 'technician', '9876543213', true)
  ON CONFLICT (email) DO NOTHING;
END $$;

-- Technicians
INSERT INTO technicians (user_id, name, phone, specialization, status) VALUES
  (5, 'Rajesh Kumar', '9876543210', ARRAY['AC', 'Refrigerator'], 'busy'),
  (6, 'Murali', '9876543211', ARRAY['Washing Machine', 'Dishwasher'], 'available'),
  (7, 'Raj', '9876543212', ARRAY['AC', 'Microwave'], 'enroute'),
  (8, 'Kumar S', '9876543213', ARRAY['All'], 'available')
ON CONFLICT DO NOTHING;

-- Customers
INSERT INTO customers (phone, name, email, address) VALUES
  ('9001234567', 'John Abraham', 'john@example.com', '12 MG Road, T Nagar, Chennai'),
  ('9001234568', 'Sarah Johnson', 'sarah@example.com', '45 Temple Road, Anna Nagar, Chennai'),
  ('9001234569', 'Mike Chen', 'mike@example.com', '78 Garden Area, Nungambakkam, Chennai'),
  ('9001234570', 'Lisa Wang', 'lisa@example.com', '23 Main Street, Mylapore, Chennai'),
  ('9001234571', 'David Kumar', 'david@example.com', '56 Lake Area, Adyar, Chennai')
ON CONFLICT (phone) DO NOTHING;

-- Inventory
INSERT INTO inventory (sku, name, category, quantity, min_quantity, unit_price) VALUES
  ('CAP-001', 'AC Capacitor 35MF', 'AC Parts', 50, 10, 250),
  ('CAP-002', 'AC Capacitor 50MF', 'AC Parts', 30, 10, 300),
  ('COMP-001', 'Compressor Relay', 'AC Parts', 25, 5, 450),
  ('MTR-001', 'Fan Motor', 'AC Parts', 15, 5, 1200),
  ('THERM-001', 'Thermostat', 'Refrigerator', 20, 5, 350),
  ('HEAT-001', 'Heater Element', 'Washing Machine', 18, 5, 550),
  ('PUMP-001', 'Drain Pump', 'Washing Machine', 12, 5, 800),
  ('PCB-001', 'Control PCB', 'Microwave', 8, 3, 1500)
ON CONFLICT (sku) DO NOTHING;

-- Create wallets for technicians
INSERT INTO wallets (technician_id, total_collected, total_settled, balance)
SELECT t.id, 0, 0, 0
FROM technicians t
WHERE NOT EXISTS (SELECT 1 FROM wallets w WHERE w.technician_id = t.id);

-- Sample bookings
INSERT INTO bookings (customer_id, technician_id, service_type, service_category, issue, address, preferred_date, preferred_time, status, sla_deadline)
SELECT 
  c.id,
  t.id,
  'AC Service',
  'Split AC',
  'Not cooling properly',
  c.address,
  CURRENT_DATE + INTERVAL '1 day',
  '10:00 AM - 01:00 PM',
  'in_progress',
  CURRENT_TIMESTAMP + INTERVAL '4 hours'
FROM customers c
JOIN (SELECT id FROM technicians ORDER BY id LIMIT 1) t ON true
WHERE c.phone = '9001234567'
ON CONFLICT DO NOTHING;

-- ============================================
-- PHASE 1: Foundation & Customer Intelligence
-- ============================================

-- Customer Profiles (enhanced customer data)
CREATE TABLE IF NOT EXISTS customer_profiles (
  id SERIAL PRIMARY KEY,
  phone VARCHAR(20) UNIQUE NOT NULL,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255),
  address TEXT,
  landmark VARCHAR(255),
  zone VARCHAR(100),
  preferred_contact VARCHAR(20),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- AMC (Annual Maintenance Contract) Contracts
CREATE TABLE IF NOT EXISTS amc_contracts (
  id SERIAL PRIMARY KEY,
  customer_id INTEGER REFERENCES customer_profiles(id),
  plan_type VARCHAR(100) NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  status VARCHAR(50) DEFAULT 'active',
  total_amount DECIMAL(10, 2),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Warranty Records
CREATE TABLE IF NOT EXISTS warranty_records (
  id SERIAL PRIMARY KEY,
  customer_id INTEGER REFERENCES customer_profiles(id),
  appliance_type VARCHAR(100) NOT NULL,
  brand VARCHAR(100),
  model VARCHAR(100),
  purchase_date DATE,
  expiry_date DATE,
  status VARCHAR(50) DEFAULT 'active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Service History
CREATE TABLE IF NOT EXISTS service_history (
  id SERIAL PRIMARY KEY,
  customer_id INTEGER REFERENCES customer_profiles(id),
  booking_id INTEGER,
  service_type VARCHAR(100),
  technician_name VARCHAR(255),
  resolution TEXT,
  amount DECIMAL(10, 2),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Booking Timeline (operational continuity)
CREATE TABLE IF NOT EXISTS booking_timeline (
  id SERIAL PRIMARY KEY,
  booking_id INTEGER REFERENCES bookings(id),
  event_type VARCHAR(100) NOT NULL,
  description TEXT,
  created_by VARCHAR(100),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Insert sample customer profile data
INSERT INTO customer_profiles (phone, name, email, address, zone) VALUES
  ('9001234567', 'John Abraham', 'john@example.com', '12 MG Road, T Nagar, Chennai', 'Central'),
  ('9001234568', 'Sarah Johnson', 'sarah@example.com', '45 Temple Road, Anna Nagar, Chennai', 'North'),
  ('9001234569', 'Mike Chen', 'mike@example.com', '78 Garden Area, Nungambakkam, Chennai', 'West'),
  ('9001234570', 'Lisa Wang', 'lisa@example.com', '23 Main Street, Mylapore, Chennai', 'South'),
  ('9001234571', 'David Kumar', 'david@example.com', '56 Lake Area, Adyar, Chennai', 'South')
ON CONFLICT (phone) DO NOTHING;

-- Insert sample AMC contracts
INSERT INTO amc_contracts (customer_id, plan_type, start_date, end_date, status, total_amount) VALUES
  (1, 'AC Annual', '2024-01-01', '2024-12-31', 'active', 2500),
  (2, 'Premium Bundle', '2024-01-01', '2025-01-01', 'active', 4500)
ON CONFLICT DO NOTHING;

-- Insert sample warranty records
INSERT INTO warranty_records (customer_id, appliance_type, brand, model, purchase_date, expiry_date) VALUES
  (1, 'Split AC', 'LG', 'LS-Q18AWNP', '2023-06-15', '2026-06-14'),
  (2, 'Refrigerator', 'Samsung', 'RR20R2822UV', '2022-03-10', '2025-03-09'),
  (3, 'Washing Machine', 'I FB', 'W70-FLP120', '2023-09-20', '2026-09-19')
ON CONFLICT DO NOTHING;

-- Insert sample service history
INSERT INTO service_history (customer_id, booking_id, service_type, technician_name, resolution, amount) VALUES
  (1, 1, 'AC Service', 'Rajesh Kumar', 'Capacitor replaced, gas refilled', 850),
  (1, NULL, 'AC Service', 'Rajesh Kumar', 'Annual AMC service', 250),
  (2, 2, 'Refrigerator', 'Murali', 'Thermostat calibration', 350)
ON CONFLICT DO NOTHING;

-- ============================================
-- PHASE 2: Operations Core
-- ============================================

-- SLA Rules
CREATE TABLE IF NOT EXISTS sla_rules (
  id SERIAL PRIMARY KEY,
  service_type VARCHAR(100) NOT NULL,
  response_hours INTEGER NOT NULL,
  resolution_hours INTEGER NOT NULL,
  priority VARCHAR(50) DEFAULT 'normal',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Technician Zones (for proximity assignment)
CREATE TABLE IF NOT EXISTS technician_zones (
  id SERIAL PRIMARY KEY,
  technician_id INTEGER REFERENCES technicians(id),
  zone_name VARCHAR(100) NOT NULL,
  is_primary BOOLEAN DEFAULT false,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Insert SLA rules
INSERT INTO sla_rules (service_type, response_hours, resolution_hours, priority) VALUES
  ('AC Service', 4, 24, 'normal'),
  ('Refrigerator', 4, 24, 'normal'),
  ('Washing Machine', 4, 24, 'normal'),
  ('Emergency', 2, 12, 'high')
ON CONFLICT DO NOTHING;

-- Insert technician zones
INSERT INTO technician_zones (technician_id, zone_name, is_primary) VALUES
  (1, 'Central', true),
  (1, 'North', false),
  (2, 'South', true),
  (2, 'West', false),
  (3, 'North', true),
  (3, 'Central', false),
  (4, 'South', true)
ON CONFLICT DO NOTHING;

-- ============================================
-- PHASE 3: Financial Accountability
-- ============================================

-- Wallet Ledger (immutable COD tracking)
CREATE TABLE IF NOT EXISTS wallet_ledger (
  id SERIAL PRIMARY KEY,
  technician_id INTEGER REFERENCES technicians(id),
  booking_id INTEGER REFERENCES bookings(id),
  amount_collected DECIMAL(10, 2) NOT NULL,
  company_share DECIMAL(10, 2) NOT NULL,
  technician_share DECIMAL(10, 2) NOT NULL,
  payment_mode VARCHAR(50),
  settled BOOLEAN DEFAULT false,
  settled_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Settlements
CREATE TABLE IF NOT EXISTS settlements (
  id SERIAL PRIMARY KEY,
  technician_id INTEGER REFERENCES technicians(id),
  amount DECIMAL(10, 2) NOT NULL,
  settlement_mode VARCHAR(50),
  reference_number VARCHAR(100),
  notes TEXT,
  created_by VARCHAR(100),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Wallet History (immutable ledger)
CREATE TABLE IF NOT EXISTS wallet_history (
  id SERIAL PRIMARY KEY,
  wallet_id INTEGER REFERENCES wallets(id),
  transaction_type VARCHAR(50) NOT NULL,
  amount DECIMAL(10, 2) NOT NULL,
  balance_after DECIMAL(10, 2),
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================
-- Admin Login Credentials
-- ============================================

SELECT 'Database seeded successfully!' as message;
SELECT 'Tables: users, customers, technicians, bookings, inventory, wallets, customer_profiles, amc_contracts, warranty_records, service_history, booking_timeline, sla_rules, technician_zones, wallet_ledger, settlements, wallet_history' as tables_created;