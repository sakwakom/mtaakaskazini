import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE IF NOT EXISTS "squad_players_aliases" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"alias" varchar NOT NULL
  );
  
  CREATE TABLE IF NOT EXISTS "import_audits" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"sequence_number" numeric NOT NULL,
  	"idempotency_key" varchar NOT NULL,
  	"payload_hash" varchar NOT NULL,
  	"actor_id" integer NOT NULL,
  	"match_id" integer NOT NULL,
  	"team_id" integer NOT NULL,
  	"side" varchar NOT NULL,
  	"lineup_id" integer,
  	"raw_input" varchar NOT NULL,
  	"previous_lineup_snapshot" jsonb,
  	"ledger" jsonb NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "competitions_entries" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "competitions_rels" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "competitions_entries" CASCADE;
  DROP TABLE "competitions_rels" CASCADE;
  ALTER TABLE "competitions" DROP CONSTRAINT "competitions_parent_id_competitions_id_fk";
  
  DROP INDEX IF EXISTS "competitions_parent_idx";
  DROP INDEX IF EXISTS "competitions_series_idx";
  DROP INDEX IF EXISTS "competitions_active_idx";
  DROP INDEX IF EXISTS "competitions_scope_idx";
  DROP INDEX IF EXISTS "competitions_participants_idx";
  ALTER TABLE "competitions" ADD COLUMN "lineup_rules_shirt_numbers_required" varchar DEFAULT 'starters-only';
  ALTER TABLE "competitions" ADD COLUMN "lineup_rules_allow_duplicate_shirt_numbers" boolean DEFAULT false;
  ALTER TABLE "competitions" ADD COLUMN "lineup_rules_require_captain" boolean DEFAULT false;
  ALTER TABLE "competitions" ADD COLUMN "lineup_rules_min_substitutes" numeric DEFAULT 1;
  ALTER TABLE "competitions" ADD COLUMN "lineup_rules_max_substitutes" numeric;
  ALTER TABLE "lineups_starting" ADD COLUMN "shirt_number" numeric;
  ALTER TABLE "lineups_starting" ADD COLUMN "role" varchar DEFAULT 'none';
  ALTER TABLE "lineups_starting" ADD COLUMN "imported_raw_name" varchar;
  ALTER TABLE "lineups_starting_more" ADD COLUMN "shirt_number" numeric;
  ALTER TABLE "lineups_starting_more" ADD COLUMN "role" varchar DEFAULT 'none';
  ALTER TABLE "lineups_starting_more" ADD COLUMN "imported_raw_name" varchar;
  ALTER TABLE "lineups_substitutes" ADD COLUMN "shirt_number" numeric;
  ALTER TABLE "lineups_substitutes" ADD COLUMN "role" varchar DEFAULT 'none';
  ALTER TABLE "lineups_substitutes" ADD COLUMN "imported_raw_name" varchar;
  ALTER TABLE "lineups" ADD COLUMN "revision" numeric DEFAULT 1;
  ALTER TABLE "lineups" ADD COLUMN "goalkeeper_shirt_number" numeric;
  ALTER TABLE "lineups" ADD COLUMN "goalkeeper_role" varchar DEFAULT 'none';
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "import_audits_id" integer;
  DO $$ BEGIN
   ALTER TABLE "squad_players_aliases" ADD CONSTRAINT "squad_players_aliases_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."squad_players"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "import_audits" ADD CONSTRAINT "import_audits_actor_id_users_id_fk" FOREIGN KEY ("actor_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "import_audits" ADD CONSTRAINT "import_audits_match_id_matches_id_fk" FOREIGN KEY ("match_id") REFERENCES "public"."matches"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "import_audits" ADD CONSTRAINT "import_audits_team_id_teams_id_fk" FOREIGN KEY ("team_id") REFERENCES "public"."teams"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "import_audits" ADD CONSTRAINT "import_audits_lineup_id_lineups_id_fk" FOREIGN KEY ("lineup_id") REFERENCES "public"."lineups"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  CREATE INDEX IF NOT EXISTS "squad_players_aliases_order_idx" ON "squad_players_aliases" USING btree ("_order");
  CREATE INDEX IF NOT EXISTS "squad_players_aliases_parent_id_idx" ON "squad_players_aliases" USING btree ("_parent_id");
  CREATE UNIQUE INDEX IF NOT EXISTS "import_audits_sequence_number_idx" ON "import_audits" USING btree ("sequence_number");
  CREATE UNIQUE INDEX IF NOT EXISTS "import_audits_idempotency_key_idx" ON "import_audits" USING btree ("idempotency_key");
  CREATE INDEX IF NOT EXISTS "import_audits_payload_hash_idx" ON "import_audits" USING btree ("payload_hash");
  CREATE INDEX IF NOT EXISTS "import_audits_actor_idx" ON "import_audits" USING btree ("actor_id");
  CREATE INDEX IF NOT EXISTS "import_audits_match_idx" ON "import_audits" USING btree ("match_id");
  CREATE INDEX IF NOT EXISTS "import_audits_team_idx" ON "import_audits" USING btree ("team_id");
  CREATE INDEX IF NOT EXISTS "import_audits_lineup_idx" ON "import_audits" USING btree ("lineup_id");
  CREATE INDEX IF NOT EXISTS "import_audits_updated_at_idx" ON "import_audits" USING btree ("updated_at");
  CREATE INDEX IF NOT EXISTS "import_audits_created_at_idx" ON "import_audits" USING btree ("created_at");
  DO $$ BEGIN
   ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_import_audits_fk" FOREIGN KEY ("import_audits_id") REFERENCES "public"."import_audits"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  CREATE INDEX IF NOT EXISTS "payload_locked_documents_rels_import_audits_id_idx" ON "payload_locked_documents_rels" USING btree ("import_audits_id");
  ALTER TABLE "competitions" DROP COLUMN IF EXISTS "show_tabs_bracket";
  ALTER TABLE "competitions" DROP COLUMN IF EXISTS "parent_id";
  ALTER TABLE "competitions" DROP COLUMN IF EXISTS "relegated_positions";
  ALTER TABLE "competitions" DROP COLUMN IF EXISTS "lineup_format";
  ALTER TABLE "competitions" DROP COLUMN IF EXISTS "series";
  ALTER TABLE "competitions" DROP COLUMN IF EXISTS "tier";
  ALTER TABLE "competitions" DROP COLUMN IF EXISTS "elimination_rule";
  ALTER TABLE "competitions" DROP COLUMN IF EXISTS "qualify_places";
  ALTER TABLE "competitions" DROP COLUMN IF EXISTS "extra_qualifiers";
  ALTER TABLE "competitions" DROP COLUMN IF EXISTS "stage_meetings";
  ALTER TABLE "competitions" DROP COLUMN IF EXISTS "scope";
  ALTER TABLE "competitions" DROP COLUMN IF EXISTS "participants";
  ALTER TABLE "competitions" DROP COLUMN IF EXISTS "show_in_charts";
  ALTER TABLE "competitions" DROP COLUMN IF EXISTS "promoted_positions";`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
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
  
  ALTER TABLE "squad_players_aliases" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "import_audits" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "squad_players_aliases" CASCADE;
  DROP TABLE "import_audits" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_import_audits_fk";
  
  DROP INDEX IF EXISTS "payload_locked_documents_rels_import_audits_id_idx";
  ALTER TABLE "competitions" ADD COLUMN "show_tabs_bracket" boolean DEFAULT true;
  ALTER TABLE "competitions" ADD COLUMN "parent_id" integer;
  ALTER TABLE "competitions" ADD COLUMN "relegated_positions" varchar;
  ALTER TABLE "competitions" ADD COLUMN "lineup_format" varchar;
  ALTER TABLE "competitions" ADD COLUMN "series" varchar;
  ALTER TABLE "competitions" ADD COLUMN "tier" numeric;
  ALTER TABLE "competitions" ADD COLUMN "elimination_rule" varchar DEFAULT 'none';
  ALTER TABLE "competitions" ADD COLUMN "qualify_places" numeric;
  ALTER TABLE "competitions" ADD COLUMN "extra_qualifiers" numeric;
  ALTER TABLE "competitions" ADD COLUMN "stage_meetings" numeric DEFAULT 1;
  ALTER TABLE "competitions" ADD COLUMN "scope" varchar DEFAULT 'national';
  ALTER TABLE "competitions" ADD COLUMN "participants" varchar DEFAULT 'clubs';
  ALTER TABLE "competitions" ADD COLUMN "show_in_charts" boolean DEFAULT true;
  ALTER TABLE "competitions" ADD COLUMN "promoted_positions" varchar;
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
  CREATE INDEX IF NOT EXISTS "competitions_participants_idx" ON "competitions" USING btree ("participants");
  ALTER TABLE "competitions" DROP COLUMN IF EXISTS "lineup_rules_shirt_numbers_required";
  ALTER TABLE "competitions" DROP COLUMN IF EXISTS "lineup_rules_allow_duplicate_shirt_numbers";
  ALTER TABLE "competitions" DROP COLUMN IF EXISTS "lineup_rules_require_captain";
  ALTER TABLE "competitions" DROP COLUMN IF EXISTS "lineup_rules_min_substitutes";
  ALTER TABLE "competitions" DROP COLUMN IF EXISTS "lineup_rules_max_substitutes";
  ALTER TABLE "lineups_starting" DROP COLUMN IF EXISTS "shirt_number";
  ALTER TABLE "lineups_starting" DROP COLUMN IF EXISTS "role";
  ALTER TABLE "lineups_starting" DROP COLUMN IF EXISTS "imported_raw_name";
  ALTER TABLE "lineups_starting_more" DROP COLUMN IF EXISTS "shirt_number";
  ALTER TABLE "lineups_starting_more" DROP COLUMN IF EXISTS "role";
  ALTER TABLE "lineups_starting_more" DROP COLUMN IF EXISTS "imported_raw_name";
  ALTER TABLE "lineups_substitutes" DROP COLUMN IF EXISTS "shirt_number";
  ALTER TABLE "lineups_substitutes" DROP COLUMN IF EXISTS "role";
  ALTER TABLE "lineups_substitutes" DROP COLUMN IF EXISTS "imported_raw_name";
  ALTER TABLE "lineups" DROP COLUMN IF EXISTS "revision";
  ALTER TABLE "lineups" DROP COLUMN IF EXISTS "goalkeeper_shirt_number";
  ALTER TABLE "lineups" DROP COLUMN IF EXISTS "goalkeeper_role";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN IF EXISTS "import_audits_id";`)
}
