import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "matches_events" ALTER COLUMN "team" DROP NOT NULL;
  ALTER TABLE "matches" ALTER COLUMN "home" DROP NOT NULL;
  ALTER TABLE "matches" ALTER COLUMN "away" DROP NOT NULL;
  ALTER TABLE "competitions" ADD COLUMN "format" varchar DEFAULT 'league';
  ALTER TABLE "competitions" ADD COLUMN "gender" varchar DEFAULT 'men';
  ALTER TABLE "competitions" ADD COLUMN "season" varchar;
  ALTER TABLE "matches_events" ADD COLUMN "team_ref_id" integer;
  ALTER TABLE "matches" ADD COLUMN "home_team_id" integer;
  ALTER TABLE "matches" ADD COLUMN "away_team_id" integer;
  ALTER TABLE "squad_players" ADD COLUMN "gender" varchar;
  ALTER TABLE "referees" ADD COLUMN "gender" varchar;
  DO $$ BEGIN
   ALTER TABLE "matches_events" ADD CONSTRAINT "matches_events_team_ref_id_teams_id_fk" FOREIGN KEY ("team_ref_id") REFERENCES "public"."teams"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "matches" ADD CONSTRAINT "matches_home_team_id_teams_id_fk" FOREIGN KEY ("home_team_id") REFERENCES "public"."teams"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "matches" ADD CONSTRAINT "matches_away_team_id_teams_id_fk" FOREIGN KEY ("away_team_id") REFERENCES "public"."teams"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  CREATE INDEX IF NOT EXISTS "competitions_country_idx" ON "competitions" USING btree ("country");
  CREATE INDEX IF NOT EXISTS "competitions_format_idx" ON "competitions" USING btree ("format");
  CREATE INDEX IF NOT EXISTS "competitions_gender_idx" ON "competitions" USING btree ("gender");
  CREATE INDEX IF NOT EXISTS "competitions_season_idx" ON "competitions" USING btree ("season");
  CREATE INDEX IF NOT EXISTS "matches_events_team_ref_idx" ON "matches_events" USING btree ("team_ref_id");
  CREATE INDEX IF NOT EXISTS "matches_home_team_idx" ON "matches" USING btree ("home_team_id");
  CREATE INDEX IF NOT EXISTS "matches_away_team_idx" ON "matches" USING btree ("away_team_id");
  CREATE INDEX IF NOT EXISTS "matches_home_idx" ON "matches" USING btree ("home");
  CREATE INDEX IF NOT EXISTS "matches_away_idx" ON "matches" USING btree ("away");
  CREATE INDEX IF NOT EXISTS "squad_players_position_idx" ON "squad_players" USING btree ("position");
  CREATE INDEX IF NOT EXISTS "squad_players_gender_idx" ON "squad_players" USING btree ("gender");
  CREATE INDEX IF NOT EXISTS "referees_gender_idx" ON "referees" USING btree ("gender");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "matches_events" DROP CONSTRAINT "matches_events_team_ref_id_teams_id_fk";
  
  ALTER TABLE "matches" DROP CONSTRAINT "matches_home_team_id_teams_id_fk";
  
  ALTER TABLE "matches" DROP CONSTRAINT "matches_away_team_id_teams_id_fk";
  
  DROP INDEX IF EXISTS "competitions_country_idx";
  DROP INDEX IF EXISTS "competitions_format_idx";
  DROP INDEX IF EXISTS "competitions_gender_idx";
  DROP INDEX IF EXISTS "competitions_season_idx";
  DROP INDEX IF EXISTS "matches_events_team_ref_idx";
  DROP INDEX IF EXISTS "matches_home_team_idx";
  DROP INDEX IF EXISTS "matches_away_team_idx";
  DROP INDEX IF EXISTS "matches_home_idx";
  DROP INDEX IF EXISTS "matches_away_idx";
  DROP INDEX IF EXISTS "squad_players_position_idx";
  DROP INDEX IF EXISTS "squad_players_gender_idx";
  DROP INDEX IF EXISTS "referees_gender_idx";
  ALTER TABLE "matches_events" ALTER COLUMN "team" SET NOT NULL;
  ALTER TABLE "matches" ALTER COLUMN "home" SET NOT NULL;
  ALTER TABLE "matches" ALTER COLUMN "away" SET NOT NULL;
  ALTER TABLE "competitions" DROP COLUMN IF EXISTS "format";
  ALTER TABLE "competitions" DROP COLUMN IF EXISTS "gender";
  ALTER TABLE "competitions" DROP COLUMN IF EXISTS "season";
  ALTER TABLE "matches_events" DROP COLUMN IF EXISTS "team_ref_id";
  ALTER TABLE "matches" DROP COLUMN IF EXISTS "home_team_id";
  ALTER TABLE "matches" DROP COLUMN IF EXISTS "away_team_id";
  ALTER TABLE "squad_players" DROP COLUMN IF EXISTS "gender";
  ALTER TABLE "referees" DROP COLUMN IF EXISTS "gender";`)
}
