import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "competitions" ADD COLUMN "scope" varchar DEFAULT 'national';
  ALTER TABLE "competitions" ADD COLUMN "participants" varchar DEFAULT 'clubs';
  ALTER TABLE "competitions" ADD COLUMN "show_in_charts" boolean DEFAULT true;
  ALTER TABLE "competitions" ADD COLUMN "promoted_positions" varchar;
  CREATE INDEX IF NOT EXISTS "competitions_active_idx" ON "competitions" USING btree ("active");
  CREATE INDEX IF NOT EXISTS "competitions_scope_idx" ON "competitions" USING btree ("scope");
  CREATE INDEX IF NOT EXISTS "competitions_participants_idx" ON "competitions" USING btree ("participants");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP INDEX IF EXISTS "competitions_active_idx";
  DROP INDEX IF EXISTS "competitions_scope_idx";
  DROP INDEX IF EXISTS "competitions_participants_idx";
  ALTER TABLE "competitions" DROP COLUMN IF EXISTS "scope";
  ALTER TABLE "competitions" DROP COLUMN IF EXISTS "participants";
  ALTER TABLE "competitions" DROP COLUMN IF EXISTS "show_in_charts";
  ALTER TABLE "competitions" DROP COLUMN IF EXISTS "promoted_positions";`)
}
