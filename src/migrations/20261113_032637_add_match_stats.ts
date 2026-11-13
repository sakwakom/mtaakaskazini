import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE IF NOT EXISTS "matches_period_scores" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar NOT NULL,
  	"home" numeric NOT NULL,
  	"away" numeric NOT NULL
  );
  
  CREATE TABLE IF NOT EXISTS "matches_team_stats" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"key" varchar NOT NULL,
  	"home" numeric,
  	"away" numeric,
  	"home_of" numeric,
  	"away_of" numeric
  );
  
  DO $$ BEGIN
   ALTER TABLE "matches_period_scores" ADD CONSTRAINT "matches_period_scores_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."matches"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "matches_team_stats" ADD CONSTRAINT "matches_team_stats_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."matches"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  CREATE INDEX IF NOT EXISTS "matches_period_scores_order_idx" ON "matches_period_scores" USING btree ("_order");
  CREATE INDEX IF NOT EXISTS "matches_period_scores_parent_id_idx" ON "matches_period_scores" USING btree ("_parent_id");
  CREATE INDEX IF NOT EXISTS "matches_team_stats_order_idx" ON "matches_team_stats" USING btree ("_order");
  CREATE INDEX IF NOT EXISTS "matches_team_stats_parent_id_idx" ON "matches_team_stats" USING btree ("_parent_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   SELECT 1`)
}
