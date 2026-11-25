import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE IF NOT EXISTS "competitions_entries" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"team_id" integer NOT NULL,
  	"eliminated" boolean DEFAULT false,
  	"out_round" varchar,
  	"points_adjust" numeric DEFAULT 0
  );
  
  CREATE TABLE IF NOT EXISTS "competitions_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"teams_id" integer
  );
  
  ALTER TABLE "articles" ADD COLUMN IF NOT EXISTS "mega_menu_featured" boolean DEFAULT false;
  ALTER TABLE "competitions" ADD COLUMN IF NOT EXISTS "show_tabs_bracket" boolean DEFAULT true;
  ALTER TABLE "competitions" ADD COLUMN IF NOT EXISTS "parent_id" integer;
  ALTER TABLE "competitions" ADD COLUMN IF NOT EXISTS "relegated_positions" varchar;
  ALTER TABLE "competitions" ADD COLUMN IF NOT EXISTS "lineup_format" varchar;
  ALTER TABLE "competitions" ADD COLUMN IF NOT EXISTS "series" varchar;
  ALTER TABLE "competitions" ADD COLUMN IF NOT EXISTS "tier" numeric;
  ALTER TABLE "competitions" ADD COLUMN IF NOT EXISTS "elimination_rule" varchar DEFAULT 'none';
  ALTER TABLE "competitions" ADD COLUMN IF NOT EXISTS "qualify_places" numeric;
  ALTER TABLE "competitions" ADD COLUMN IF NOT EXISTS "extra_qualifiers" numeric;
  ALTER TABLE "competitions" ADD COLUMN IF NOT EXISTS "stage_meetings" numeric DEFAULT 1;
  ALTER TABLE "competitions" ADD COLUMN IF NOT EXISTS "scope" varchar DEFAULT 'national';
  ALTER TABLE "competitions" ADD COLUMN IF NOT EXISTS "participants" varchar DEFAULT 'clubs';
  ALTER TABLE "competitions" ADD COLUMN IF NOT EXISTS "show_in_charts" boolean DEFAULT true;
  ALTER TABLE "competitions" ADD COLUMN IF NOT EXISTS "promoted_positions" varchar;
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
  
  CREATE INDEX IF NOT EXISTS "competitions_entries_order_idx" ON "competitions_entries" USING btree ("_order");
  CREATE INDEX IF NOT EXISTS "competitions_entries_parent_id_idx" ON "competitions_entries" USING btree ("_parent_id");
  CREATE INDEX IF NOT EXISTS "competitions_entries_team_idx" ON "competitions_entries" USING btree ("team_id");
  CREATE INDEX IF NOT EXISTS "competitions_rels_order_idx" ON "competitions_rels" USING btree ("order");
  CREATE INDEX IF NOT EXISTS "competitions_rels_parent_idx" ON "competitions_rels" USING btree ("parent_id");
  CREATE INDEX IF NOT EXISTS "competitions_rels_path_idx" ON "competitions_rels" USING btree ("path");
  CREATE INDEX IF NOT EXISTS "competitions_rels_teams_id_idx" ON "competitions_rels" USING btree ("teams_id");
  DO $$ BEGIN
   ALTER TABLE "competitions" ADD CONSTRAINT "competitions_parent_id_competitions_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."competitions"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  CREATE INDEX IF NOT EXISTS "competitions_parent_idx" ON "competitions" USING btree ("parent_id");
  CREATE INDEX IF NOT EXISTS "competitions_series_idx" ON "competitions" USING btree ("series");
  CREATE INDEX IF NOT EXISTS "competitions_active_idx" ON "competitions" USING btree ("active");
  CREATE INDEX IF NOT EXISTS "competitions_scope_idx" ON "competitions" USING btree ("scope");
  CREATE INDEX IF NOT EXISTS "competitions_participants_idx" ON "competitions" USING btree ("participants");`)
}

export async function down(_args: MigrateDownArgs): Promise<void> {
  // intentionally empty: migrations here never roll back by dropping data
}
