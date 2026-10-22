import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "teams" ADD COLUMN IF NOT EXISTS "gender" varchar;
  ALTER TABLE "teams" ALTER COLUMN "gender" SET DEFAULT 'men';
  CREATE INDEX IF NOT EXISTS "teams_gender_idx" ON "teams" USING btree ("gender");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP INDEX IF EXISTS "teams_gender_idx";`)
}
