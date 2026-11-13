import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../../src/payload.config.ts'

const payload = await getPayload({ config })

const query = `
  CREATE TABLE IF NOT EXISTS "stadiums_rels" (
    "id" serial PRIMARY KEY NOT NULL,
    "order" integer,
    "parent_id" integer,
    "path" varchar,
    "teams_id" integer
  );

  DO $$ BEGIN
    ALTER TABLE "stadiums_rels" ADD CONSTRAINT "stadiums_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."stadiums"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
    WHEN duplicate_object THEN null;
  END $$;

  DO $$ BEGIN
    ALTER TABLE "stadiums_rels" ADD CONSTRAINT "stadiums_rels_teams_fk" FOREIGN KEY ("teams_id") REFERENCES "public"."teams"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
    WHEN duplicate_object THEN null;
  END $$;
`

try {
  await payload.db.pool.query(query)
  console.log('✅ Successfully created missing stadiums_rels table in the database!')
} catch (e) {
  console.error('❌ Failed to create table:', e)
}

process.exit(0)
