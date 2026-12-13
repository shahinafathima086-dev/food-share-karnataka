CREATE TABLE IF NOT EXISTS ngos (
  id BIGSERIAL PRIMARY KEY,
  name VARCHAR(180) NOT NULL,
  registration_number VARCHAR(100) NOT NULL UNIQUE,
  contact_person VARCHAR(150) NOT NULL,
  email VARCHAR(254) NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  phone VARCHAR(20) NOT NULL,
  district VARCHAR(100) NOT NULL,
  address TEXT NOT NULL,
  service_type VARCHAR(120) NOT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'Pending Verification' CHECK (status IN ('Pending Verification','Verified','Rejected')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS donations (
  id BIGSERIAL PRIMARY KEY,
  donor VARCHAR(180) NOT NULL,
  provider_type VARCHAR(100),
  food VARCHAR(180) NOT NULL,
  food_category VARCHAR(100),
  quantity NUMERIC(10,2) NOT NULL CHECK (quantity > 0),
  quantity_unit VARCHAR(40),
  contact VARCHAR(30) NOT NULL,
  prepared_at TIMESTAMPTZ NOT NULL,
  deadline TIMESTAMPTZ NOT NULL,
  district VARCHAR(100) NOT NULL,
  address TEXT NOT NULL,
  details TEXT,
  status VARCHAR(30) NOT NULL DEFAULT 'Available' CHECK (status IN ('Available','Requested','Collected','Expired')),
  requested_by BIGINT REFERENCES ngos(id),
  collected_by BIGINT REFERENCES ngos(id),
  distribution_status VARCHAR(40) NOT NULL DEFAULT 'Not Distributed',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS contact_messages (
  id BIGSERIAL PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  email VARCHAR(254) NOT NULL,
  message TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS donations_status_deadline_idx ON donations(status, deadline);
CREATE INDEX IF NOT EXISTS ngos_status_idx ON ngos(status);

