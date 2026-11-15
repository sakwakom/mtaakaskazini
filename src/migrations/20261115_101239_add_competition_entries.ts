import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE IF NOT EXISTS "competitions_entries" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"team_id" integer NOT NULL,
  	"eliminated" boolean DEFAULT false,
  	"out_round" varchar
  );
  
  ALTER TABLE "competitions" ADD COLUMN "series" varchar;
  ALTER TABLE "competitions" ADD COLUMN "tier" numeric;
  DO $$ BEGIN
   ALTER TABLE "competitions_entries" ADD CONSTRAINT "competitions_entries_team_id_teams_id_fk" FOREIGN KEY ("team_id") REFERENCES "public"."teams"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "competitions_entries" ADD CONSTRAINT "competitions_entries_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."competitions"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  CREATE INDEX IF NOT EXISTS "competitions_entries_order_idx" ON "competitions_entries" USING btree ("_order");
  CREATE INDEX IF NOT EXISTS "competitions_entries_parent_id_idx" ON "competitions_entries" USING btree ("_parent_id");
  CREATE INDEX IF NOT EXISTS "competitions_entries_team_idx" ON "competitions_entries" USING btree ("team_id");
  CREATE INDEX IF NOT EXISTS "competitions_series_idx" ON "competitions" USING btree ("series");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "competitions_entries" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "competitions_entries" CASCADE;
  DROP INDEX IF EXISTS "competitions_series_idx";
  ALTER TABLE "competitions" DROP COLUMN IF EXISTS "series";
  ALTER TABLE "competitions" DROP COLUMN IF EXISTS "tier";`)
}
