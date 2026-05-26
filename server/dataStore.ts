import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Pool } from 'pg';
import dotenv from 'dotenv';
import { ALL_TENANTS, filterByTenant } from '../src/lib/analytics';
import type { PropertyRecord } from '../src/types';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, '..');
const jsonPath = path.join(projectRoot, 'properties.json');

let jsonCache: PropertyRecord[] | null = null;

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 5
});

export async function getProperties(tenant = ALL_TENANTS): Promise<{ records: PropertyRecord[]; source: string }> {
  try {
    const postgresRecords = await readFromPostgres(tenant);
    if (postgresRecords.length > 0 || tenant !== ALL_TENANTS) {
      return {
        records: postgresRecords,
        source: 'postgresql'
      };
    }
  } catch {
    // Fallback is part of the project contract.
  }

  const records = await loadJsonProperties();
  return {
    records: filterByTenant(records, tenant),
    source: 'json fallback'
  };
}

export async function loadJsonProperties(): Promise<PropertyRecord[]> {
  if (!jsonCache) {
    const raw = await fs.readFile(jsonPath, 'utf8');
    jsonCache = JSON.parse(raw) as PropertyRecord[];
  }
  return jsonCache;
}

export async function postgresHealth(): Promise<{ connected: boolean; count: number | null; error?: string }> {
  try {
    const result = await pool.query<{ count: string }>('SELECT COUNT(*)::text AS count FROM properties');
    return {
      connected: true,
      count: Number(result.rows[0]?.count ?? 0)
    };
  } catch (error) {
    return {
      connected: false,
      count: null,
      error: error instanceof Error ? error.message : 'Unknown PostgreSQL error'
    };
  }
}

async function readFromPostgres(tenant: string): Promise<PropertyRecord[]> {
  const where = tenant && tenant !== ALL_TENANTS ? 'WHERE tenant = $1' : '';
  const params = tenant && tenant !== ALL_TENANTS ? [tenant] : [];
  const result = await pool.query(
    `SELECT
      property_id,
      tenant,
      owner_name,
      property_type,
      ward,
      area_sqft,
      status,
      annual_tax_inr,
      collection_inr,
      registration_date,
      floor_count,
      address
    FROM properties
    ${where}
    ORDER BY property_id`,
    params
  );

  return result.rows.map(mapRow);
}

function mapRow(row: Record<string, unknown>): PropertyRecord {
  return {
    property_id: String(row.property_id),
    tenant: String(row.tenant),
    owner_name: String(row.owner_name),
    property_type: String(row.property_type),
    ward: String(row.ward),
    area_sqft: Number(row.area_sqft),
    status: String(row.status),
    annual_tax_inr: Number(row.annual_tax_inr),
    collection_inr: Number(row.collection_inr),
    registration_date: normalizeDate(row.registration_date),
    floor_count: Number(row.floor_count),
    address: String(row.address)
  };
}

function normalizeDate(value: unknown): string {
  if (value instanceof Date) {
    return value.toISOString().slice(0, 10);
  }
  return String(value).slice(0, 10);
}

