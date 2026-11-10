import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "matches" ADD COLUMN IF NOT EXISTS "paybill_number" varchar;
  ALTER TABLE "matches" ADD COLUMN IF NOT EXISTS "paybill_account" varchar;
  ALTER TABLE "gate_reports" ADD COLUMN IF NOT EXISTS "paybill_number" varchar;
  ALTER TABLE "gate_reports" ADD COLUMN IF NOT EXISTS "paybill_account" varchar;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  // Intentionally a no-op: rolling back would drop data.
  await db.execute(sql`SELECT 1`)
}
