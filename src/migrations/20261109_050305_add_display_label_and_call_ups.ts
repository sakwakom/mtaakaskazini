import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE IF NOT EXISTS "call_ups_players" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"player_id" integer NOT NULL,
  	"status" varchar DEFAULT 'called',
  	"note" varchar
  );
  
  CREATE TABLE IF NOT EXISTS "call_ups" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"team_id" integer NOT NULL,
  	"title" varchar NOT NULL,
  	"date" timestamp(3) with time zone NOT NULL,
  	"competition_id" integer,
  	"match_id" integer,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "stadiums_rels" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "stadiums_rels" CASCADE;
  ALTER TABLE "stadiums" DROP CONSTRAINT "stadiums_owner_team_id_teams_id_fk";
  
  DROP INDEX IF EXISTS "stadiums_name_idx";
  DROP INDEX IF EXISTS "stadiums_constituency_idx";
  DROP INDEX IF EXISTS "stadiums_ownership_idx";
  DROP INDEX IF EXISTS "stadiums_authority_type_idx";
  DROP INDEX IF EXISTS "stadiums_authority_county_idx";
  DROP INDEX IF EXISTS "stadiums_private_owner_type_idx";
  DROP INDEX IF EXISTS "stadiums_owner_team_idx";
  ALTER TABLE "stadiums" ALTER COLUMN "county" DROP NOT NULL;
  ALTER TABLE "squad_players" ADD COLUMN "display_label" varchar;
  ALTER TABLE "lineups" ADD COLUMN "copy_from_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "call_ups_id" integer;
  DO $$ BEGIN
   ALTER TABLE "call_ups_players" ADD CONSTRAINT "call_ups_players_player_id_squad_players_id_fk" FOREIGN KEY ("player_id") REFERENCES "public"."squad_players"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "call_ups_players" ADD CONSTRAINT "call_ups_players_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."call_ups"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "call_ups" ADD CONSTRAINT "call_ups_team_id_teams_id_fk" FOREIGN KEY ("team_id") REFERENCES "public"."teams"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "call_ups" ADD CONSTRAINT "call_ups_competition_id_competitions_id_fk" FOREIGN KEY ("competition_id") REFERENCES "public"."competitions"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "call_ups" ADD CONSTRAINT "call_ups_match_id_matches_id_fk" FOREIGN KEY ("match_id") REFERENCES "public"."matches"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  CREATE INDEX IF NOT EXISTS "call_ups_players_order_idx" ON "call_ups_players" USING btree ("_order");
  CREATE INDEX IF NOT EXISTS "call_ups_players_parent_id_idx" ON "call_ups_players" USING btree ("_parent_id");
  CREATE INDEX IF NOT EXISTS "call_ups_players_player_idx" ON "call_ups_players" USING btree ("player_id");
  CREATE INDEX IF NOT EXISTS "call_ups_team_idx" ON "call_ups" USING btree ("team_id");
  CREATE INDEX IF NOT EXISTS "call_ups_date_idx" ON "call_ups" USING btree ("date");
  CREATE INDEX IF NOT EXISTS "call_ups_competition_idx" ON "call_ups" USING btree ("competition_id");
  CREATE INDEX IF NOT EXISTS "call_ups_match_idx" ON "call_ups" USING btree ("match_id");
  CREATE INDEX IF NOT EXISTS "call_ups_updated_at_idx" ON "call_ups" USING btree ("updated_at");
  CREATE INDEX IF NOT EXISTS "call_ups_created_at_idx" ON "call_ups" USING btree ("created_at");
  DO $$ BEGIN
   ALTER TABLE "lineups" ADD CONSTRAINT "lineups_copy_from_id_lineups_id_fk" FOREIGN KEY ("copy_from_id") REFERENCES "public"."lineups"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_call_ups_fk" FOREIGN KEY ("call_ups_id") REFERENCES "public"."call_ups"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  CREATE INDEX IF NOT EXISTS "lineups_copy_from_idx" ON "lineups" USING btree ("copy_from_id");
  CREATE INDEX IF NOT EXISTS "payload_locked_documents_rels_call_ups_id_idx" ON "payload_locked_documents_rels" USING btree ("call_ups_id");
  ALTER TABLE "stadiums" DROP COLUMN IF EXISTS "location";
  ALTER TABLE "stadiums" DROP COLUMN IF EXISTS "capacity";
  ALTER TABLE "stadiums" DROP COLUMN IF EXISTS "hire_cost";
  ALTER TABLE "stadiums" DROP COLUMN IF EXISTS "map_url";
  ALTER TABLE "stadiums" DROP COLUMN IF EXISTS "ownership";
  ALTER TABLE "stadiums" DROP COLUMN IF EXISTS "authority_type";
  ALTER TABLE "stadiums" DROP COLUMN IF EXISTS "authority_county";
  ALTER TABLE "stadiums" DROP COLUMN IF EXISTS "managing_authority";
  ALTER TABLE "stadiums" DROP COLUMN IF EXISTS "private_owner_type";
  ALTER TABLE "stadiums" DROP COLUMN IF EXISTS "owner_team_id";
  ALTER TABLE "stadiums" DROP COLUMN IF EXISTS "active";`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE IF NOT EXISTS "stadiums_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"teams_id" integer
  );
  
  ALTER TABLE "call_ups_players" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "call_ups" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "call_ups_players" CASCADE;
  DROP TABLE "call_ups" CASCADE;
  ALTER TABLE "lineups" DROP CONSTRAINT "lineups_copy_from_id_lineups_id_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_call_ups_fk";
  
  DROP INDEX IF EXISTS "lineups_copy_from_idx";
  DROP INDEX IF EXISTS "payload_locked_documents_rels_call_ups_id_idx";
  ALTER TABLE "stadiums" ALTER COLUMN "county" SET NOT NULL;
  ALTER TABLE "stadiums" ADD COLUMN "location" varchar NOT NULL;
  ALTER TABLE "stadiums" ADD COLUMN "capacity" numeric;
  ALTER TABLE "stadiums" ADD COLUMN "hire_cost" numeric;
  ALTER TABLE "stadiums" ADD COLUMN "map_url" varchar;
  ALTER TABLE "stadiums" ADD COLUMN "ownership" varchar;
  ALTER TABLE "stadiums" ADD COLUMN "authority_type" varchar;
  ALTER TABLE "stadiums" ADD COLUMN "authority_county" varchar;
  ALTER TABLE "stadiums" ADD COLUMN "managing_authority" varchar;
  ALTER TABLE "stadiums" ADD COLUMN "private_owner_type" varchar;
  ALTER TABLE "stadiums" ADD COLUMN "owner_team_id" integer;
  ALTER TABLE "stadiums" ADD COLUMN "active" boolean DEFAULT true;
  DO $$ BEGIN
   ALTER TABLE "stadiums_rels" ADD CONSTRAINT "stadiums_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."stadiums"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "stadiums_rels" ADD CONSTRAINT "stadiums_rels_teams_fk" FOREIGN KEY ("teams_id") REFERENCES "public"."teams"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  CREATE INDEX IF NOT EXISTS "stadiums_rels_order_idx" ON "stadiums_rels" USING btree ("order");
  CREATE INDEX IF NOT EXISTS "stadiums_rels_parent_idx" ON "stadiums_rels" USING btree ("parent_id");
  CREATE INDEX IF NOT EXISTS "stadiums_rels_path_idx" ON "stadiums_rels" USING btree ("path");
  CREATE INDEX IF NOT EXISTS "stadiums_rels_teams_id_idx" ON "stadiums_rels" USING btree ("teams_id");
  DO $$ BEGIN
   ALTER TABLE "stadiums" ADD CONSTRAINT "stadiums_owner_team_id_teams_id_fk" FOREIGN KEY ("owner_team_id") REFERENCES "public"."teams"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  CREATE UNIQUE INDEX IF NOT EXISTS "stadiums_name_idx" ON "stadiums" USING btree ("name");
  CREATE INDEX IF NOT EXISTS "stadiums_constituency_idx" ON "stadiums" USING btree ("constituency");
  CREATE INDEX IF NOT EXISTS "stadiums_ownership_idx" ON "stadiums" USING btree ("ownership");
  CREATE INDEX IF NOT EXISTS "stadiums_authority_type_idx" ON "stadiums" USING btree ("authority_type");
  CREATE INDEX IF NOT EXISTS "stadiums_authority_county_idx" ON "stadiums" USING btree ("authority_county");
  CREATE INDEX IF NOT EXISTS "stadiums_private_owner_type_idx" ON "stadiums" USING btree ("private_owner_type");
  CREATE INDEX IF NOT EXISTS "stadiums_owner_team_idx" ON "stadiums" USING btree ("owner_team_id");
  ALTER TABLE "squad_players" DROP COLUMN IF EXISTS "display_label";
  ALTER TABLE "lineups" DROP COLUMN IF EXISTS "copy_from_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN IF EXISTS "call_ups_id";`)
}
