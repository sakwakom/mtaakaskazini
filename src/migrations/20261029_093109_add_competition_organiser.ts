import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "competitions" ADD COLUMN IF NOT EXISTS "organiser" varchar;
  CREATE INDEX IF NOT EXISTS "competitions_organiser_idx" ON "competitions" USING btree ("organiser");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  // Intentionally a no-op: rolling back would drop columns that hold data.
  await db.execute(sql`SELECT 1`)
}
