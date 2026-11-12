import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "stadiums" ALTER COLUMN "location" DROP NOT NULL;
  ALTER TABLE "stadiums" ALTER COLUMN "county" DROP NOT NULL;
  ALTER TABLE "stadiums" ADD COLUMN "country" varchar DEFAULT 'Kenya' NOT NULL;
  CREATE INDEX IF NOT EXISTS "stadiums_country_idx" ON "stadiums" USING btree ("country");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP INDEX IF EXISTS "stadiums_country_idx";
  ALTER TABLE "stadiums" ALTER COLUMN "location" SET NOT NULL;
  ALTER TABLE "stadiums" ALTER COLUMN "county" SET NOT NULL;
  ALTER TABLE "stadiums" DROP COLUMN IF EXISTS "country";`)
}
