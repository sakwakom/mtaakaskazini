import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "matches" ADD COLUMN "sport_id" integer;
  ALTER TABLE "matches" ADD COLUMN "is_neutral" boolean DEFAULT false;
  ALTER TABLE "matches" ADD COLUMN "leg" numeric;
  DO $$ BEGIN
   ALTER TABLE "matches" ADD CONSTRAINT "matches_sport_id_sports_id_fk" FOREIGN KEY ("sport_id") REFERENCES "public"."sports"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  CREATE INDEX IF NOT EXISTS "matches_sport_idx" ON "matches" USING btree ("sport_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "matches" DROP CONSTRAINT "matches_sport_id_sports_id_fk";
  
  DROP INDEX IF EXISTS "matches_sport_idx";
  ALTER TABLE "matches" DROP COLUMN IF EXISTS "sport_id";
  ALTER TABLE "matches" DROP COLUMN IF EXISTS "is_neutral";
  ALTER TABLE "matches" DROP COLUMN IF EXISTS "leg";`)
}
