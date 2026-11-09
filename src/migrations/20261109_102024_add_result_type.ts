import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "matches" ADD COLUMN IF NOT EXISTS "result_type" varchar DEFAULT 'normal';
  ALTER TABLE "matches" ADD COLUMN IF NOT EXISTS "abandoned_at" numeric;
  ALTER TABLE "matches" ADD COLUMN IF NOT EXISTS "result_reason" varchar;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  // Intentionally a no-op: rolling back would drop data.
  await db.execute(sql`SELECT 1`)
}
