import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "lineups" ADD COLUMN IF NOT EXISTS "complete" boolean DEFAULT false;
  CREATE INDEX IF NOT EXISTS "lineups_complete_idx" ON "lineups" USING btree ("complete");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  // Intentionally a no-op: rolling back would drop columns that hold data.
  await db.execute(sql`SELECT 1`)
}
