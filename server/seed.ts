import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Pool } from 'pg';
import dotenv from 'dotenv';
import type { PropertyRecord } from '../src/types';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, '..');
const schemaPath = path.join(__dirname, 'schema.sql');
const dataPath = path.join(projectRoot, 'properties.json');

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL is required to seed PostgreSQL');
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL
});

async function seed() {
  const schema = await fs.readFile(schemaPath, 'utf8');
  const records = JSON.parse(await fs.readFile(dataPath, 'utf8')) as PropertyRecord[];
  const client = await pool.connect();

  try {
    await client.query('BEGIN');
    await client.query(schema);
    await client.query('TRUNCATE TABLE properties');

    for (const record of records) {
      await client.query(
        `INSERT INTO properties (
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
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
        ON CONFLICT (property_id) DO UPDATE SET
          tenant = EXCLUDED.tenant,
          owner_name = EXCLUDED.owner_name,
          property_type = EXCLUDED.property_type,
          ward = EXCLUDED.ward,
          area_sqft = EXCLUDED.area_sqft,
          status = EXCLUDED.status,
          annual_tax_inr = EXCLUDED.annual_tax_inr,
          collection_inr = EXCLUDED.collection_inr,
          registration_date = EXCLUDED.registration_date,
          floor_count = EXCLUDED.floor_count,
          address = EXCLUDED.address`,
        [
          record.property_id,
          record.tenant,
          record.owner_name,
          record.property_type,
          record.ward,
          record.area_sqft,
          record.status,
          record.annual_tax_inr,
          record.collection_inr,
          record.registration_date,
          record.floor_count,
          record.address
        ]
      );
    }

    await client.query('COMMIT');
    console.log(`Seeded ${records.length} properties into PostgreSQL`);
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

seed().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});

