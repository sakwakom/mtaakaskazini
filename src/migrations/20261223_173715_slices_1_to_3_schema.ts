import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload: _payload, req: _req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE IF NOT EXISTS "users_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"teams_id" integer
  );
  
  CREATE TABLE IF NOT EXISTS "credit_seat_ledger" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"seq" numeric NOT NULL,
  	"idempotency_key" varchar NOT NULL,
  	"correlation_id" varchar NOT NULL,
  	"account_key" varchar NOT NULL,
  	"counterparty_key" varchar NOT NULL,
  	"entry_type" varchar NOT NULL,
  	"delta" numeric NOT NULL,
  	"balance_after" numeric NOT NULL,
  	"agent_competition_id" integer,
  	"agent_match_id" integer,
  	"actor_id" integer,
  	"recorded_at" timestamp(3) with time zone NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE IF NOT EXISTS "outbox_events" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"idempotency_key" varchar NOT NULL,
  	"event_type" varchar NOT NULL,
  	"topic" varchar NOT NULL,
  	"aggregate_id" varchar NOT NULL,
  	"payload" jsonb NOT NULL,
  	"status" varchar DEFAULT 'pending' NOT NULL,
  	"attempts" numeric DEFAULT 0,
  	"next_attempt_at" timestamp(3) with time zone,
  	"dispatched_at" timestamp(3) with time zone,
  	"last_error" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE IF NOT EXISTS "organizations" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"org_type" varchar DEFAULT 'club' NOT NULL,
  	"is_youth_default" boolean DEFAULT false,
  	"country" varchar DEFAULT 'Kenya',
  	"county" varchar,
  	"logo_id" integer,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE IF NOT EXISTS "organizations_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"users_id" integer
  );
  
  CREATE TABLE IF NOT EXISTS "club_obligations" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"idempotency_key" varchar NOT NULL,
  	"obligation_id" varchar NOT NULL,
  	"team_id" integer NOT NULL,
  	"member_key" varchar NOT NULL,
  	"entry_type" varchar NOT NULL,
  	"amount_minor" numeric NOT NULL,
  	"currency" varchar DEFAULT 'KES' NOT NULL,
  	"reverses_key" varchar,
  	"note" varchar,
  	"actor_id" integer,
  	"recorded_at" timestamp(3) with time zone NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE SEQUENCE IF NOT EXISTS "credit_seat_ledger_seq" START WITH 1 INCREMENT BY 1;
  DO $$
  DECLARE max_seq bigint;
  BEGIN
    SELECT COALESCE(MAX("seq")::bigint, 0) INTO max_seq FROM "credit_seat_ledger";
    IF max_seq > 0 THEN
      PERFORM setval('credit_seat_ledger_seq', max_seq, true);
    END IF;
  END $$;
  DROP INDEX IF EXISTS "match_event_ledger_seq_idx";
  ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "can_view_minors" boolean DEFAULT false;
  ALTER TABLE "articles" ADD COLUMN IF NOT EXISTS "submitted_by_team_id" integer;
  ALTER TABLE "stadiums" ADD COLUMN IF NOT EXISTS "lat" numeric;
  ALTER TABLE "stadiums" ADD COLUMN IF NOT EXISTS "lng" numeric;
  ALTER TABLE "teams" ADD COLUMN IF NOT EXISTS "organization_id" integer;
  ALTER TABLE "teams" ADD COLUMN IF NOT EXISTS "age_group" varchar DEFAULT 'senior';
  ALTER TABLE "teams" ADD COLUMN IF NOT EXISTS "is_youth" boolean DEFAULT false;
  ALTER TABLE "squad_players" ADD COLUMN IF NOT EXISTS "is_minor" boolean DEFAULT false;
  ALTER TABLE "agent_competitions" ADD COLUMN IF NOT EXISTS "age_group" varchar DEFAULT 'senior';
  ALTER TABLE "agent_invites" ADD COLUMN IF NOT EXISTS "can_view_minors" boolean DEFAULT false;
  ALTER TABLE "agent_invites" ADD COLUMN IF NOT EXISTS "email_status" varchar DEFAULT 'pending';
  ALTER TABLE "agent_invites" ADD COLUMN IF NOT EXISTS "email_sent_at" timestamp(3) with time zone;
  ALTER TABLE "agent_matches" ADD COLUMN IF NOT EXISTS "custom_competition_name" varchar;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN IF NOT EXISTS "credit_seat_ledger_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN IF NOT EXISTS "outbox_events_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN IF NOT EXISTS "organizations_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN IF NOT EXISTS "club_obligations_id" integer;
  DO $$ BEGIN
   ALTER TABLE "users_rels" ADD CONSTRAINT "users_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "users_rels" ADD CONSTRAINT "users_rels_teams_fk" FOREIGN KEY ("teams_id") REFERENCES "public"."teams"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "credit_seat_ledger" ADD CONSTRAINT "credit_seat_ledger_agent_competition_id_agent_competitions_id_fk" FOREIGN KEY ("agent_competition_id") REFERENCES "public"."agent_competitions"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "credit_seat_ledger" ADD CONSTRAINT "credit_seat_ledger_agent_match_id_agent_matches_id_fk" FOREIGN KEY ("agent_match_id") REFERENCES "public"."agent_matches"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "credit_seat_ledger" ADD CONSTRAINT "credit_seat_ledger_actor_id_users_id_fk" FOREIGN KEY ("actor_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "organizations" ADD CONSTRAINT "organizations_logo_id_media_id_fk" FOREIGN KEY ("logo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "organizations_rels" ADD CONSTRAINT "organizations_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."organizations"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "organizations_rels" ADD CONSTRAINT "organizations_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "club_obligations" ADD CONSTRAINT "club_obligations_team_id_teams_id_fk" FOREIGN KEY ("team_id") REFERENCES "public"."teams"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "club_obligations" ADD CONSTRAINT "club_obligations_actor_id_users_id_fk" FOREIGN KEY ("actor_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  CREATE INDEX IF NOT EXISTS "users_rels_order_idx" ON "users_rels" USING btree ("order");
  CREATE INDEX IF NOT EXISTS "users_rels_parent_idx" ON "users_rels" USING btree ("parent_id");
  CREATE INDEX IF NOT EXISTS "users_rels_path_idx" ON "users_rels" USING btree ("path");
  CREATE INDEX IF NOT EXISTS "users_rels_teams_id_idx" ON "users_rels" USING btree ("teams_id");
  CREATE INDEX IF NOT EXISTS "credit_seat_ledger_seq_idx" ON "credit_seat_ledger" USING btree ("seq");
  CREATE UNIQUE INDEX IF NOT EXISTS "credit_seat_ledger_idempotency_key_idx" ON "credit_seat_ledger" USING btree ("idempotency_key");
  CREATE INDEX IF NOT EXISTS "credit_seat_ledger_correlation_id_idx" ON "credit_seat_ledger" USING btree ("correlation_id");
  CREATE INDEX IF NOT EXISTS "credit_seat_ledger_account_key_idx" ON "credit_seat_ledger" USING btree ("account_key");
  CREATE INDEX IF NOT EXISTS "credit_seat_ledger_counterparty_key_idx" ON "credit_seat_ledger" USING btree ("counterparty_key");
  CREATE INDEX IF NOT EXISTS "credit_seat_ledger_entry_type_idx" ON "credit_seat_ledger" USING btree ("entry_type");
  CREATE INDEX IF NOT EXISTS "credit_seat_ledger_agent_competition_idx" ON "credit_seat_ledger" USING btree ("agent_competition_id");
  CREATE INDEX IF NOT EXISTS "credit_seat_ledger_agent_match_idx" ON "credit_seat_ledger" USING btree ("agent_match_id");
  CREATE INDEX IF NOT EXISTS "credit_seat_ledger_actor_idx" ON "credit_seat_ledger" USING btree ("actor_id");
  CREATE INDEX IF NOT EXISTS "credit_seat_ledger_updated_at_idx" ON "credit_seat_ledger" USING btree ("updated_at");
  CREATE INDEX IF NOT EXISTS "credit_seat_ledger_created_at_idx" ON "credit_seat_ledger" USING btree ("created_at");
  CREATE UNIQUE INDEX IF NOT EXISTS "outbox_events_idempotency_key_idx" ON "outbox_events" USING btree ("idempotency_key");
  CREATE INDEX IF NOT EXISTS "outbox_events_event_type_idx" ON "outbox_events" USING btree ("event_type");
  CREATE INDEX IF NOT EXISTS "outbox_events_topic_idx" ON "outbox_events" USING btree ("topic");
  CREATE INDEX IF NOT EXISTS "outbox_events_aggregate_id_idx" ON "outbox_events" USING btree ("aggregate_id");
  CREATE INDEX IF NOT EXISTS "outbox_events_status_idx" ON "outbox_events" USING btree ("status");
  CREATE INDEX IF NOT EXISTS "outbox_events_updated_at_idx" ON "outbox_events" USING btree ("updated_at");
  CREATE INDEX IF NOT EXISTS "outbox_events_created_at_idx" ON "outbox_events" USING btree ("created_at");
  CREATE UNIQUE INDEX IF NOT EXISTS "organizations_name_idx" ON "organizations" USING btree ("name");
  CREATE INDEX IF NOT EXISTS "organizations_org_type_idx" ON "organizations" USING btree ("org_type");
  CREATE INDEX IF NOT EXISTS "organizations_is_youth_default_idx" ON "organizations" USING btree ("is_youth_default");
  CREATE INDEX IF NOT EXISTS "organizations_county_idx" ON "organizations" USING btree ("county");
  CREATE INDEX IF NOT EXISTS "organizations_logo_idx" ON "organizations" USING btree ("logo_id");
  CREATE INDEX IF NOT EXISTS "organizations_updated_at_idx" ON "organizations" USING btree ("updated_at");
  CREATE INDEX IF NOT EXISTS "organizations_created_at_idx" ON "organizations" USING btree ("created_at");
  CREATE INDEX IF NOT EXISTS "organizations_rels_order_idx" ON "organizations_rels" USING btree ("order");
  CREATE INDEX IF NOT EXISTS "organizations_rels_parent_idx" ON "organizations_rels" USING btree ("parent_id");
  CREATE INDEX IF NOT EXISTS "organizations_rels_path_idx" ON "organizations_rels" USING btree ("path");
  CREATE INDEX IF NOT EXISTS "organizations_rels_users_id_idx" ON "organizations_rels" USING btree ("users_id");
  CREATE UNIQUE INDEX IF NOT EXISTS "club_obligations_idempotency_key_idx" ON "club_obligations" USING btree ("idempotency_key");
  CREATE INDEX IF NOT EXISTS "club_obligations_obligation_id_idx" ON "club_obligations" USING btree ("obligation_id");
  CREATE INDEX IF NOT EXISTS "club_obligations_team_idx" ON "club_obligations" USING btree ("team_id");
  CREATE INDEX IF NOT EXISTS "club_obligations_member_key_idx" ON "club_obligations" USING btree ("member_key");
  CREATE INDEX IF NOT EXISTS "club_obligations_entry_type_idx" ON "club_obligations" USING btree ("entry_type");
  CREATE INDEX IF NOT EXISTS "club_obligations_reverses_key_idx" ON "club_obligations" USING btree ("reverses_key");
  CREATE INDEX IF NOT EXISTS "club_obligations_actor_idx" ON "club_obligations" USING btree ("actor_id");
  CREATE INDEX IF NOT EXISTS "club_obligations_recorded_at_idx" ON "club_obligations" USING btree ("recorded_at");
  CREATE INDEX IF NOT EXISTS "club_obligations_updated_at_idx" ON "club_obligations" USING btree ("updated_at");
  CREATE INDEX IF NOT EXISTS "club_obligations_created_at_idx" ON "club_obligations" USING btree ("created_at");
  DO $$ BEGIN
   ALTER TABLE "articles" ADD CONSTRAINT "articles_submitted_by_team_id_teams_id_fk" FOREIGN KEY ("submitted_by_team_id") REFERENCES "public"."teams"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "teams" ADD CONSTRAINT "teams_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_credit_seat_ledger_fk" FOREIGN KEY ("credit_seat_ledger_id") REFERENCES "public"."credit_seat_ledger"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_outbox_events_fk" FOREIGN KEY ("outbox_events_id") REFERENCES "public"."outbox_events"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_organizations_fk" FOREIGN KEY ("organizations_id") REFERENCES "public"."organizations"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_club_obligations_fk" FOREIGN KEY ("club_obligations_id") REFERENCES "public"."club_obligations"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  CREATE INDEX IF NOT EXISTS "articles_submitted_by_team_idx" ON "articles" USING btree ("submitted_by_team_id");
  CREATE INDEX IF NOT EXISTS "teams_organization_idx" ON "teams" USING btree ("organization_id");
  CREATE INDEX IF NOT EXISTS "teams_age_group_idx" ON "teams" USING btree ("age_group");
  CREATE INDEX IF NOT EXISTS "teams_is_youth_idx" ON "teams" USING btree ("is_youth");
  CREATE INDEX IF NOT EXISTS "squad_players_is_minor_idx" ON "squad_players" USING btree ("is_minor");
  CREATE INDEX IF NOT EXISTS "agent_competitions_age_group_idx" ON "agent_competitions" USING btree ("age_group");
  CREATE INDEX IF NOT EXISTS "agent_invites_invited_email_idx" ON "agent_invites" USING btree ("invited_email");
  CREATE INDEX IF NOT EXISTS "payload_locked_documents_rels_credit_seat_ledger_id_idx" ON "payload_locked_documents_rels" USING btree ("credit_seat_ledger_id");
  CREATE INDEX IF NOT EXISTS "payload_locked_documents_rels_outbox_events_id_idx" ON "payload_locked_documents_rels" USING btree ("outbox_events_id");
  CREATE INDEX IF NOT EXISTS "payload_locked_documents_rels_organizations_id_idx" ON "payload_locked_documents_rels" USING btree ("organizations_id");
  CREATE INDEX IF NOT EXISTS "payload_locked_documents_rels_club_obligations_id_idx" ON "payload_locked_documents_rels" USING btree ("club_obligations_id");
  CREATE UNIQUE INDEX IF NOT EXISTS "match_event_ledger_seq_idx" ON "match_event_ledger" USING btree ("seq");`)
}

export async function down({ db, payload: _payload, req: _req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`SELECT 1;`)
}
