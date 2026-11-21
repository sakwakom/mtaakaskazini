import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "competitions" ADD COLUMN "rugby_points_walkover_penalty" numeric DEFAULT 2;
  ALTER TABLE "matches" ADD COLUMN "walkover_team" varchar;
  ALTER TABLE "matches" ADD COLUMN "parking_fee" numeric;
  ALTER TABLE "matches" ADD COLUMN "parking_payment" varchar;
  ALTER TABLE "matches" ADD COLUMN "stream_platform" varchar;
  ALTER TABLE "matches" ADD COLUMN "stream_cost" numeric;
  ALTER TABLE "matches" ADD COLUMN "stream_url" varchar;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`SELECT 1;`)
}