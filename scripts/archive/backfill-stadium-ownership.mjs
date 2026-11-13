import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../../src/payload.config.ts'

const payload = await getPayload({ config })

const query = `
  -- Backfill ownership to 'public' where it is null
  UPDATE "stadiums" SET "ownership" = 'public' WHERE "ownership" IS NULL;
  
  -- Backfill authority type to 'county-government' where it is null
  UPDATE "stadiums" SET "authority_type" = 'county-government' WHERE "authority_type" IS NULL;
  
  -- Ensure all stadiums are active
  UPDATE "stadiums" SET "active" = true WHERE "active" IS NULL;
  
  -- Optional: If location is somehow still null, ensure it says Unknown
  UPDATE "stadiums" SET "location" = 'Unknown' WHERE "location" IS NULL;
`

try {
  await payload.db.pool.query(query)
  console.log('✅ Successfully backfilled ownership, authority, and active status!')
} catch (e) {
  console.error('❌ Failed to backfill data:', e)
}

process.exit(0)
