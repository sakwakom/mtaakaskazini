import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE IF NOT EXISTS "agent_invites_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"agent_matches_id" integer
  );
  
  CREATE TABLE IF NOT EXISTS "agent_matches_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"users_id" integer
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
  
  ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "credit_balance" numeric DEFAULT 1;
  ALTER TABLE "agent_competitions" ADD COLUMN IF NOT EXISTS "auto_publish_on_complete" boolean DEFAULT false;
  ALTER TABLE "agent_competitions" ADD COLUMN IF NOT EXISTS "anonymize_minors_public" boolean DEFAULT false;
  ALTER TABLE "agent_competitions" ADD COLUMN IF NOT EXISTS "credit_balance" numeric DEFAULT 0;
  ALTER TABLE "agent_competitions" ADD COLUMN IF NOT EXISTS "seat_quota" numeric DEFAULT 5;
  ALTER TABLE "agent_invites" ADD COLUMN IF NOT EXISTS "access_scope" varchar DEFAULT 'all';
  ALTER TABLE "agent_matches" ADD COLUMN IF NOT EXISTS "is_sandbox" boolean DEFAULT false;
  ALTER TABLE "agent_matches" ADD COLUMN IF NOT EXISTS "film_url" varchar;
  ALTER TABLE "agent_matches" ADD COLUMN IF NOT EXISTS "film_formation" varchar;
  ALTER TABLE "agent_matches" ADD COLUMN IF NOT EXISTS "film_notes" varchar;
  ALTER TABLE "agent_matches" ADD COLUMN IF NOT EXISTS "video_segments" jsonb;
  ALTER TABLE "agent_matches" ADD COLUMN IF NOT EXISTS "home_attack_direction1_h" varchar DEFAULT 'ltr';
  ALTER TABLE "agent_matches" ADD COLUMN IF NOT EXISTS "tagging_state" varchar DEFAULT 'queued';
  ALTER TABLE "agent_matches" ADD COLUMN IF NOT EXISTS "ai_job_status" varchar DEFAULT 'none';
  ALTER TABLE "match_event_ledger" ADD COLUMN IF NOT EXISTS "seq" numeric;
  ALTER TABLE "match_event_ledger" ADD COLUMN IF NOT EXISTS "end_x" numeric;
  ALTER TABLE "match_event_ledger" ADD COLUMN IF NOT EXISTS "end_y" numeric;
  ALTER TABLE "match_event_ledger" ADD COLUMN IF NOT EXISTS "video_start_ms" numeric;
  ALTER TABLE "match_event_ledger" ADD COLUMN IF NOT EXISTS "video_end_ms" numeric;
  ALTER TABLE "match_event_ledger" ADD COLUMN IF NOT EXISTS "xg_value" numeric;
  ALTER TABLE "match_event_ledger" ADD COLUMN IF NOT EXISTS "xg_model_version" varchar;
  ALTER TABLE "match_event_ledger" ADD COLUMN IF NOT EXISTS "bbox" jsonb;
  ALTER TABLE "match_event_ledger" ADD COLUMN IF NOT EXISTS "confidence" numeric;
  ALTER TABLE "match_event_ledger" ADD COLUMN IF NOT EXISTS "source" varchar DEFAULT 'manual';
  ALTER TABLE "match_event_ledger" ADD COLUMN IF NOT EXISTS "verification_status" varchar DEFAULT 'verified';
  ALTER TABLE "match_event_ledger" ADD COLUMN IF NOT EXISTS "supersedes_event_uuid" varchar;
  ALTER TABLE "match_event_ledger" ADD COLUMN IF NOT EXISTS "note" varchar;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN IF NOT EXISTS "credit_seat_ledger_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN IF NOT EXISTS "outbox_events_id" integer;
  DO $$ BEGIN
   ALTER TABLE "agent_invites_rels" ADD CONSTRAINT "agent_invites_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."agent_invites"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "agent_invites_rels" ADD CONSTRAINT "agent_invites_rels_agent_matches_fk" FOREIGN KEY ("agent_matches_id") REFERENCES "public"."agent_matches"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "agent_matches_rels" ADD CONSTRAINT "agent_matches_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."agent_matches"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "agent_matches_rels" ADD CONSTRAINT "agent_matches_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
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
  
  CREATE INDEX IF NOT EXISTS "agent_invites_rels_order_idx" ON "agent_invites_rels" USING btree ("order");
  CREATE INDEX IF NOT EXISTS "agent_invites_rels_parent_idx" ON "agent_invites_rels" USING btree ("parent_id");
  CREATE INDEX IF NOT EXISTS "agent_invites_rels_path_idx" ON "agent_invites_rels" USING btree ("path");
  CREATE INDEX IF NOT EXISTS "agent_invites_rels_agent_matches_id_idx" ON "agent_invites_rels" USING btree ("agent_matches_id");
  CREATE INDEX IF NOT EXISTS "agent_matches_rels_order_idx" ON "agent_matches_rels" USING btree ("order");
  CREATE INDEX IF NOT EXISTS "agent_matches_rels_parent_idx" ON "agent_matches_rels" USING btree ("parent_id");
  CREATE INDEX IF NOT EXISTS "agent_matches_rels_path_idx" ON "agent_matches_rels" USING btree ("path");
  CREATE INDEX IF NOT EXISTS "agent_matches_rels_users_id_idx" ON "agent_matches_rels" USING btree ("users_id");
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
  
  CREATE INDEX IF NOT EXISTS "agent_matches_is_sandbox_idx" ON "agent_matches" USING btree ("is_sandbox");
  CREATE INDEX IF NOT EXISTS "agent_matches_tagging_state_idx" ON "agent_matches" USING btree ("tagging_state");
  CREATE INDEX IF NOT EXISTS "match_event_ledger_seq_idx" ON "match_event_ledger" USING btree ("seq");
  CREATE INDEX IF NOT EXISTS "match_event_ledger_supersedes_event_uuid_idx" ON "match_event_ledger" USING btree ("supersedes_event_uuid");
  CREATE INDEX IF NOT EXISTS "payload_locked_documents_rels_credit_seat_ledger_id_idx" ON "payload_locked_documents_rels" USING btree ("credit_seat_ledger_id");
  CREATE INDEX IF NOT EXISTS "payload_locked_documents_rels_outbox_events_id_idx" ON "payload_locked_documents_rels" USING btree ("outbox_events_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`SELECT 1;`)
}
