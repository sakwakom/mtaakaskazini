import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE IF NOT EXISTS "users_roles" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" varchar,
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE IF NOT EXISTS "agent_competitions" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"sport_id" integer NOT NULL,
  	"gender" varchar DEFAULT 'men',
  	"format" varchar DEFAULT 'league',
  	"season" varchar,
  	"owner_id" integer NOT NULL,
  	"approval_status" varchar DEFAULT 'draft',
  	"promoted_competition_id" integer,
  	"review_note" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE IF NOT EXISTS "agent_competitions_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"users_id" integer
  );
  
  CREATE TABLE IF NOT EXISTS "agent_invites" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"token" varchar NOT NULL,
  	"role_to_grant" varchar DEFAULT 'team-agent' NOT NULL,
  	"team_id" integer,
  	"team_name" varchar,
  	"agent_competition_id" integer,
  	"created_by_id" integer NOT NULL,
  	"invited_email" varchar,
  	"status" varchar DEFAULT 'pending',
  	"accepted_by_id" integer,
  	"accepted_at" timestamp(3) with time zone,
  	"expires_at" timestamp(3) with time zone,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE IF NOT EXISTS "agent_matches" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"sport_id" integer NOT NULL,
  	"sport_kind" varchar DEFAULT 'football' NOT NULL,
  	"kickoff" timestamp(3) with time zone NOT NULL,
  	"global_match_id" integer,
  	"competition_id" integer,
  	"agent_competition_id" integer,
  	"home_team_id" integer,
  	"away_team_id" integer,
  	"home_name" varchar NOT NULL,
  	"away_name" varchar NOT NULL,
  	"collection_mode" varchar DEFAULT 'single-agent' NOT NULL,
  	"created_by_id" integer NOT NULL,
  	"home_agent_id" integer,
  	"away_agent_id" integer,
  	"live_sync_approved" boolean DEFAULT false,
  	"approval_status" varchar DEFAULT 'draft',
  	"review_note" varchar,
  	"status" varchar DEFAULT 'scheduled',
  	"current_minute" numeric DEFAULT 0,
  	"home_score" numeric DEFAULT 0,
  	"away_score" numeric DEFAULT 0,
  	"home_roster" jsonb,
  	"away_roster" jsonb,
  	"compiled_stats" jsonb,
  	"last_compiled_at" timestamp(3) with time zone,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE IF NOT EXISTS "match_event_ledger" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"event_uuid" varchar NOT NULL,
  	"agent_match_id" integer NOT NULL,
  	"sport_kind" varchar NOT NULL,
  	"team_side" varchar NOT NULL,
  	"player_slot" varchar,
  	"squad_player_id" integer,
  	"player_name" varchar,
  	"category" varchar NOT NULL,
  	"event_type" varchar NOT NULL,
  	"outcome" varchar,
  	"sub_type" varchar,
  	"secondary_player_slot" varchar,
  	"secondary_player_name" varchar,
  	"minute" numeric NOT NULL,
  	"second" numeric DEFAULT 0,
  	"period" varchar DEFAULT '1H',
  	"pitch_x" numeric,
  	"pitch_y" numeric,
  	"ledger_status" varchar DEFAULT 'resolved' NOT NULL,
  	"linked_event_uuid" varchar,
  	"revokes_event_uuid" varchar,
  	"recorded_by_id" integer NOT NULL,
  	"recorded_at" timestamp(3) with time zone NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "agent_tier" varchar DEFAULT 'free';
  ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "verified_agent" boolean DEFAULT false;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN IF NOT EXISTS "agent_competitions_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN IF NOT EXISTS "agent_invites_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN IF NOT EXISTS "agent_matches_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN IF NOT EXISTS "match_event_ledger_id" integer;
  DO $$ BEGIN
   ALTER TABLE "users_roles" ADD CONSTRAINT "users_roles_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "agent_competitions" ADD CONSTRAINT "agent_competitions_sport_id_sports_id_fk" FOREIGN KEY ("sport_id") REFERENCES "public"."sports"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "agent_competitions" ADD CONSTRAINT "agent_competitions_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "agent_competitions" ADD CONSTRAINT "agent_competitions_promoted_competition_id_competitions_id_fk" FOREIGN KEY ("promoted_competition_id") REFERENCES "public"."competitions"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "agent_competitions_rels" ADD CONSTRAINT "agent_competitions_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."agent_competitions"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "agent_competitions_rels" ADD CONSTRAINT "agent_competitions_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "agent_invites" ADD CONSTRAINT "agent_invites_team_id_teams_id_fk" FOREIGN KEY ("team_id") REFERENCES "public"."teams"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "agent_invites" ADD CONSTRAINT "agent_invites_agent_competition_id_agent_competitions_id_fk" FOREIGN KEY ("agent_competition_id") REFERENCES "public"."agent_competitions"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "agent_invites" ADD CONSTRAINT "agent_invites_created_by_id_users_id_fk" FOREIGN KEY ("created_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "agent_invites" ADD CONSTRAINT "agent_invites_accepted_by_id_users_id_fk" FOREIGN KEY ("accepted_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "agent_matches" ADD CONSTRAINT "agent_matches_sport_id_sports_id_fk" FOREIGN KEY ("sport_id") REFERENCES "public"."sports"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "agent_matches" ADD CONSTRAINT "agent_matches_global_match_id_matches_id_fk" FOREIGN KEY ("global_match_id") REFERENCES "public"."matches"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "agent_matches" ADD CONSTRAINT "agent_matches_competition_id_competitions_id_fk" FOREIGN KEY ("competition_id") REFERENCES "public"."competitions"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "agent_matches" ADD CONSTRAINT "agent_matches_agent_competition_id_agent_competitions_id_fk" FOREIGN KEY ("agent_competition_id") REFERENCES "public"."agent_competitions"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "agent_matches" ADD CONSTRAINT "agent_matches_home_team_id_teams_id_fk" FOREIGN KEY ("home_team_id") REFERENCES "public"."teams"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "agent_matches" ADD CONSTRAINT "agent_matches_away_team_id_teams_id_fk" FOREIGN KEY ("away_team_id") REFERENCES "public"."teams"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "agent_matches" ADD CONSTRAINT "agent_matches_created_by_id_users_id_fk" FOREIGN KEY ("created_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "agent_matches" ADD CONSTRAINT "agent_matches_home_agent_id_users_id_fk" FOREIGN KEY ("home_agent_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "agent_matches" ADD CONSTRAINT "agent_matches_away_agent_id_users_id_fk" FOREIGN KEY ("away_agent_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "match_event_ledger" ADD CONSTRAINT "match_event_ledger_agent_match_id_agent_matches_id_fk" FOREIGN KEY ("agent_match_id") REFERENCES "public"."agent_matches"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "match_event_ledger" ADD CONSTRAINT "match_event_ledger_squad_player_id_squad_players_id_fk" FOREIGN KEY ("squad_player_id") REFERENCES "public"."squad_players"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "match_event_ledger" ADD CONSTRAINT "match_event_ledger_recorded_by_id_users_id_fk" FOREIGN KEY ("recorded_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  CREATE INDEX IF NOT EXISTS "users_roles_order_idx" ON "users_roles" USING btree ("order");
  CREATE INDEX IF NOT EXISTS "users_roles_parent_idx" ON "users_roles" USING btree ("parent_id");
  CREATE INDEX IF NOT EXISTS "agent_competitions_sport_idx" ON "agent_competitions" USING btree ("sport_id");
  CREATE INDEX IF NOT EXISTS "agent_competitions_owner_idx" ON "agent_competitions" USING btree ("owner_id");
  CREATE INDEX IF NOT EXISTS "agent_competitions_approval_status_idx" ON "agent_competitions" USING btree ("approval_status");
  CREATE INDEX IF NOT EXISTS "agent_competitions_promoted_competition_idx" ON "agent_competitions" USING btree ("promoted_competition_id");
  CREATE INDEX IF NOT EXISTS "agent_competitions_updated_at_idx" ON "agent_competitions" USING btree ("updated_at");
  CREATE INDEX IF NOT EXISTS "agent_competitions_created_at_idx" ON "agent_competitions" USING btree ("created_at");
  CREATE INDEX IF NOT EXISTS "agent_competitions_rels_order_idx" ON "agent_competitions_rels" USING btree ("order");
  CREATE INDEX IF NOT EXISTS "agent_competitions_rels_parent_idx" ON "agent_competitions_rels" USING btree ("parent_id");
  CREATE INDEX IF NOT EXISTS "agent_competitions_rels_path_idx" ON "agent_competitions_rels" USING btree ("path");
  CREATE INDEX IF NOT EXISTS "agent_competitions_rels_users_id_idx" ON "agent_competitions_rels" USING btree ("users_id");
  CREATE UNIQUE INDEX IF NOT EXISTS "agent_invites_token_idx" ON "agent_invites" USING btree ("token");
  CREATE INDEX IF NOT EXISTS "agent_invites_team_idx" ON "agent_invites" USING btree ("team_id");
  CREATE INDEX IF NOT EXISTS "agent_invites_agent_competition_idx" ON "agent_invites" USING btree ("agent_competition_id");
  CREATE INDEX IF NOT EXISTS "agent_invites_created_by_idx" ON "agent_invites" USING btree ("created_by_id");
  CREATE INDEX IF NOT EXISTS "agent_invites_status_idx" ON "agent_invites" USING btree ("status");
  CREATE INDEX IF NOT EXISTS "agent_invites_accepted_by_idx" ON "agent_invites" USING btree ("accepted_by_id");
  CREATE INDEX IF NOT EXISTS "agent_invites_updated_at_idx" ON "agent_invites" USING btree ("updated_at");
  CREATE INDEX IF NOT EXISTS "agent_invites_created_at_idx" ON "agent_invites" USING btree ("created_at");
  CREATE INDEX IF NOT EXISTS "agent_matches_sport_idx" ON "agent_matches" USING btree ("sport_id");
  CREATE INDEX IF NOT EXISTS "agent_matches_kickoff_idx" ON "agent_matches" USING btree ("kickoff");
  CREATE INDEX IF NOT EXISTS "agent_matches_global_match_idx" ON "agent_matches" USING btree ("global_match_id");
  CREATE INDEX IF NOT EXISTS "agent_matches_competition_idx" ON "agent_matches" USING btree ("competition_id");
  CREATE INDEX IF NOT EXISTS "agent_matches_agent_competition_idx" ON "agent_matches" USING btree ("agent_competition_id");
  CREATE INDEX IF NOT EXISTS "agent_matches_home_team_idx" ON "agent_matches" USING btree ("home_team_id");
  CREATE INDEX IF NOT EXISTS "agent_matches_away_team_idx" ON "agent_matches" USING btree ("away_team_id");
  CREATE INDEX IF NOT EXISTS "agent_matches_created_by_idx" ON "agent_matches" USING btree ("created_by_id");
  CREATE INDEX IF NOT EXISTS "agent_matches_home_agent_idx" ON "agent_matches" USING btree ("home_agent_id");
  CREATE INDEX IF NOT EXISTS "agent_matches_away_agent_idx" ON "agent_matches" USING btree ("away_agent_id");
  CREATE INDEX IF NOT EXISTS "agent_matches_live_sync_approved_idx" ON "agent_matches" USING btree ("live_sync_approved");
  CREATE INDEX IF NOT EXISTS "agent_matches_approval_status_idx" ON "agent_matches" USING btree ("approval_status");
  CREATE INDEX IF NOT EXISTS "agent_matches_status_idx" ON "agent_matches" USING btree ("status");
  CREATE INDEX IF NOT EXISTS "agent_matches_updated_at_idx" ON "agent_matches" USING btree ("updated_at");
  CREATE INDEX IF NOT EXISTS "agent_matches_created_at_idx" ON "agent_matches" USING btree ("created_at");
  CREATE UNIQUE INDEX IF NOT EXISTS "match_event_ledger_event_uuid_idx" ON "match_event_ledger" USING btree ("event_uuid");
  CREATE INDEX IF NOT EXISTS "match_event_ledger_agent_match_idx" ON "match_event_ledger" USING btree ("agent_match_id");
  CREATE INDEX IF NOT EXISTS "match_event_ledger_squad_player_idx" ON "match_event_ledger" USING btree ("squad_player_id");
  CREATE INDEX IF NOT EXISTS "match_event_ledger_category_idx" ON "match_event_ledger" USING btree ("category");
  CREATE INDEX IF NOT EXISTS "match_event_ledger_event_type_idx" ON "match_event_ledger" USING btree ("event_type");
  CREATE INDEX IF NOT EXISTS "match_event_ledger_ledger_status_idx" ON "match_event_ledger" USING btree ("ledger_status");
  CREATE INDEX IF NOT EXISTS "match_event_ledger_linked_event_uuid_idx" ON "match_event_ledger" USING btree ("linked_event_uuid");
  CREATE INDEX IF NOT EXISTS "match_event_ledger_revokes_event_uuid_idx" ON "match_event_ledger" USING btree ("revokes_event_uuid");
  CREATE INDEX IF NOT EXISTS "match_event_ledger_recorded_by_idx" ON "match_event_ledger" USING btree ("recorded_by_id");
  CREATE INDEX IF NOT EXISTS "match_event_ledger_updated_at_idx" ON "match_event_ledger" USING btree ("updated_at");
  CREATE INDEX IF NOT EXISTS "match_event_ledger_created_at_idx" ON "match_event_ledger" USING btree ("created_at");
  DO $$ BEGIN
   ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_agent_competitions_fk" FOREIGN KEY ("agent_competitions_id") REFERENCES "public"."agent_competitions"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_agent_invites_fk" FOREIGN KEY ("agent_invites_id") REFERENCES "public"."agent_invites"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_agent_matches_fk" FOREIGN KEY ("agent_matches_id") REFERENCES "public"."agent_matches"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_match_event_ledger_fk" FOREIGN KEY ("match_event_ledger_id") REFERENCES "public"."match_event_ledger"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  CREATE INDEX IF NOT EXISTS "payload_locked_documents_rels_agent_competitions_id_idx" ON "payload_locked_documents_rels" USING btree ("agent_competitions_id");
  CREATE INDEX IF NOT EXISTS "payload_locked_documents_rels_agent_invites_id_idx" ON "payload_locked_documents_rels" USING btree ("agent_invites_id");
  CREATE INDEX IF NOT EXISTS "payload_locked_documents_rels_agent_matches_id_idx" ON "payload_locked_documents_rels" USING btree ("agent_matches_id");
  CREATE INDEX IF NOT EXISTS "payload_locked_documents_rels_match_event_ledger_id_idx" ON "payload_locked_documents_rels" USING btree ("match_event_ledger_id");`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`SELECT 1;`)
}