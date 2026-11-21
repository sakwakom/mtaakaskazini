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
  await db.execute(sql`
   ALTER TABLE "competitions" DROP COLUMN IF EXISTS "rugby_points_walkover_penalty";
  ALTER TABLE "matches" DROP COLUMN IF EXISTS "walkover_team";
  ALTER TABLE "matches" DROP COLUMN IF EXISTS "parking_fee";
  ALTER TABLE "matches" DROP COLUMN IF EXISTS "parking_payment";
  ALTER TABLE "matches" DROP COLUMN IF EXISTS "stream_platform";
  ALTER TABLE "matches" DROP COLUMN IF EXISTS "stream_cost";
  ALTER TABLE "matches" DROP COLUMN IF EXISTS "stream_url";`)
}
