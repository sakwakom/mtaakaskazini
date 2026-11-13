import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../../src/payload.config.ts'

const payload = await getPayload({ config })
const client = payload.db.pool

try {
  console.log('Checking for missing stadium columns and adding them...')
  
  const query = `
    -- Add all columns from Stadiums.ts (if they don't exist)
    ALTER TABLE "stadiums" ADD COLUMN IF NOT EXISTS "location" varchar DEFAULT 'Unknown';
    ALTER TABLE "stadiums" ADD COLUMN IF NOT EXISTS "constituency" varchar;
    ALTER TABLE "stadiums" ADD COLUMN IF NOT EXISTS "county" varchar;
    ALTER TABLE "stadiums" ADD COLUMN IF NOT EXISTS "capacity" integer;
    ALTER TABLE "stadiums" ADD COLUMN IF NOT EXISTS "hire_cost" integer;
    ALTER TABLE "stadiums" ADD COLUMN IF NOT EXISTS "map_url" varchar;
    ALTER TABLE "stadiums" ADD COLUMN IF NOT EXISTS "ownership" varchar;
    ALTER TABLE "stadiums" ADD COLUMN IF NOT EXISTS "authority_type" varchar;
    ALTER TABLE "stadiums" ADD COLUMN IF NOT EXISTS "authority_county" varchar;
    ALTER TABLE "stadiums" ADD COLUMN IF NOT EXISTS "managing_authority" varchar;
    ALTER TABLE "stadiums" ADD COLUMN IF NOT EXISTS "private_owner_type" varchar;
    ALTER TABLE "stadiums" ADD COLUMN IF NOT EXISTS "owner_team_id" integer;
    ALTER TABLE "stadiums" ADD COLUMN IF NOT EXISTS "active" boolean DEFAULT true;
  `

  await client.query(query)
  console.log('✅ Successfully added ALL missing columns to the stadiums table!')
} catch (e) {
  console.error('❌ Failed to add columns:', e)
}
process.exit(0)
