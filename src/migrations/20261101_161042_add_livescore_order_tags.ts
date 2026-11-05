import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "competitions" ADD COLUMN IF NOT EXISTS "display_order" numeric;
  ALTER TABLE "competitions" ADD COLUMN IF NOT EXISTS "listing" varchar DEFAULT 'main';
  ALTER TABLE "matches" ADD COLUMN IF NOT EXISTS "is_derby" boolean DEFAULT false;
  ALTER TABLE "matches" ADD COLUMN IF NOT EXISTS "is_relegation_battle" boolean DEFAULT false;
  ALTER TABLE "teams" ADD COLUMN IF NOT EXISTS "is_national" boolean DEFAULT false;
  CREATE INDEX IF NOT EXISTS "competitions_listing_idx" ON "competitions" USING btree ("listing");
  CREATE INDEX IF NOT EXISTS "teams_is_national_idx" ON "teams" USING btree ("is_national");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  // Intentionally a no-op: rolling back would drop data.
  await db.execute(sql`SELECT 1`)
}

