import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE "events" ADD COLUMN IF NOT EXISTS "organiser" varchar;
    ALTER TABLE "events" ADD COLUMN IF NOT EXISTS "organiser_url" varchar;
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE "events" DROP COLUMN IF EXISTS "organiser_url";
    ALTER TABLE "events" DROP COLUMN IF EXISTS "organiser";
  `)
}
