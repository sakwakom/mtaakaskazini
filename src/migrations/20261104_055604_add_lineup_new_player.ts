import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "lineups_starting" ALTER COLUMN "player_id" DROP NOT NULL;
  ALTER TABLE "lineups_substitutes" ALTER COLUMN "player_id" DROP NOT NULL;
  ALTER TABLE "lineups_starting" ADD COLUMN IF NOT EXISTS "new_name" varchar;
  ALTER TABLE "lineups_starting" ADD COLUMN IF NOT EXISTS "new_position" varchar;
  ALTER TABLE "lineups_starting_more" ADD COLUMN IF NOT EXISTS "new_name" varchar;
  ALTER TABLE "lineups_starting_more" ADD COLUMN IF NOT EXISTS "new_position" varchar;
  ALTER TABLE "lineups_substitutes" ADD COLUMN IF NOT EXISTS "new_name" varchar;
  ALTER TABLE "lineups_substitutes" ADD COLUMN IF NOT EXISTS "new_position" varchar;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  // Intentionally a no-op: rolling back would drop data.
  await db.execute(sql`SELECT 1`)
}
