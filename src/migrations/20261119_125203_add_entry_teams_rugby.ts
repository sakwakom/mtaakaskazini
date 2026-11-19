import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE IF NOT EXISTS "competitions_rels" (
    "id" serial PRIMARY KEY NOT NULL,
    "order" integer,
    "parent_id" integer NOT NULL,
    "path" varchar NOT NULL,
    "teams_id" integer
  );

  ALTER TABLE "competitions_entries" ADD COLUMN IF NOT EXISTS "points_adjust" numeric DEFAULT 0;
  ALTER TABLE "competitions" ADD COLUMN IF NOT EXISTS "rugby_points_enabled" boolean DEFAULT false;
  ALTER TABLE "competitions" ADD COLUMN IF NOT EXISTS "rugby_points_bonus_tries" numeric DEFAULT 4;
  ALTER TABLE "competitions" ADD COLUMN IF NOT EXISTS "rugby_points_bonus_try_points" numeric DEFAULT 1;
  ALTER TABLE "competitions" ADD COLUMN IF NOT EXISTS "rugby_points_bonus_loss_margin" numeric DEFAULT 7;
  ALTER TABLE "competitions" ADD COLUMN IF NOT EXISTS "rugby_points_bonus_loss_points" numeric DEFAULT 1;
  ALTER TABLE "competitions" ADD COLUMN IF NOT EXISTS "elimination_rule" varchar DEFAULT 'none';
  ALTER TABLE "competitions" ADD COLUMN IF NOT EXISTS "qualify_places" numeric;
  ALTER TABLE "competitions" ADD COLUMN IF NOT EXISTS "extra_qualifiers" numeric;
  ALTER TABLE "competitions" ADD COLUMN IF NOT EXISTS "stage_meetings" numeric DEFAULT 1;
  ALTER TABLE "matches" ADD COLUMN IF NOT EXISTS "home_tries" numeric;
  ALTER TABLE "matches" ADD COLUMN IF NOT EXISTS "away_tries" numeric;
  ALTER TABLE "matches" ADD COLUMN IF NOT EXISTS "home_pens" numeric;
  ALTER TABLE "matches" ADD COLUMN IF NOT EXISTS "away_pens" numeric;
  DO $$ BEGIN
   ALTER TABLE "competitions_rels" ADD CONSTRAINT "competitions_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."competitions"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;

  DO $$ BEGIN
   ALTER TABLE "competitions_rels" ADD CONSTRAINT "competitions_rels_teams_fk" FOREIGN KEY ("teams_id") REFERENCES "public"."teams"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;

  CREATE INDEX IF NOT EXISTS "competitions_rels_order_idx" ON "competitions_rels" USING btree ("order");
  CREATE INDEX IF NOT EXISTS "competitions_rels_parent_idx" ON "competitions_rels" USING btree ("parent_id");
  CREATE INDEX IF NOT EXISTS "competitions_rels_path_idx" ON "competitions_rels" USING btree ("path");
  CREATE INDEX IF NOT EXISTS "competitions_rels_teams_id_idx" ON "competitions_rels" USING btree ("teams_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`SELECT 1;`)
}