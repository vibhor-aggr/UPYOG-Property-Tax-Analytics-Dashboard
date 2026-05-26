CREATE TABLE IF NOT EXISTS properties (
  property_id TEXT PRIMARY KEY,
  tenant TEXT NOT NULL,
  owner_name TEXT NOT NULL,
  property_type TEXT NOT NULL,
  ward TEXT NOT NULL,
  area_sqft INTEGER NOT NULL,
  status TEXT NOT NULL,
  annual_tax_inr NUMERIC(12, 2) NOT NULL,
  collection_inr NUMERIC(12, 2) NOT NULL,
  registration_date DATE NOT NULL,
  floor_count INTEGER NOT NULL,
  address TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_properties_tenant ON properties (tenant);
CREATE INDEX IF NOT EXISTS idx_properties_status ON properties (status);
CREATE INDEX IF NOT EXISTS idx_properties_tenant_status ON properties (tenant, status);

