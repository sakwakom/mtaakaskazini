import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "match_events" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "match_events" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT IF EXISTS "payload_locked_documents_rels_match_events_fk";
  
  DROP INDEX IF EXISTS "payload_locked_documents_rels_match_events_id_idx";
  ALTER TABLE "stadiums" ALTER COLUMN "location" SET DEFAULT 'Unknown';
  CREATE INDEX IF NOT EXISTS "matches_status_idx" ON "matches" USING btree ("status");
  CREATE INDEX IF NOT EXISTS "matches_kickoff_idx" ON "matches" USING btree ("kickoff");
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN IF EXISTS "match_events_id";`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE IF NOT EXISTS "match_events" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"match_id" integer NOT NULL,
  	"type" varchar DEFAULT 'goal' NOT NULL,
  	"team" varchar NOT NULL,
  	"player" varchar NOT NULL,
  	"player_ref_id" integer,
  	"minute" numeric,
  	"competition_id" integer,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  DROP INDEX IF EXISTS "matches_status_idx";
  DROP INDEX IF EXISTS "matches_kickoff_idx";
  ALTER TABLE "stadiums" ALTER COLUMN "location" DROP DEFAULT;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "match_events_id" integer;
  DO $$ BEGIN
   ALTER TABLE "match_events" ADD CONSTRAINT "match_events_match_id_matches_id_fk" FOREIGN KEY ("match_id") REFERENCES "public"."matches"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "match_events" ADD CONSTRAINT "match_events_player_ref_id_squad_players_id_fk" FOREIGN KEY ("player_ref_id") REFERENCES "public"."squad_players"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "match_events" ADD CONSTRAINT "match_events_competition_id_competitions_id_fk" FOREIGN KEY ("competition_id") REFERENCES "public"."competitions"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  CREATE INDEX IF NOT EXISTS "match_events_match_idx" ON "match_events" USING btree ("match_id");
  CREATE INDEX IF NOT EXISTS "match_events_player_ref_idx" ON "match_events" USING btree ("player_ref_id");
  CREATE INDEX IF NOT EXISTS "match_events_competition_idx" ON "match_events" USING btree ("competition_id");
  CREATE INDEX IF NOT EXISTS "match_events_updated_at_idx" ON "match_events" USING btree ("updated_at");
  CREATE INDEX IF NOT EXISTS "match_events_created_at_idx" ON "match_events" USING btree ("created_at");
  DO $$ BEGIN
   ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_match_events_fk" FOREIGN KEY ("match_events_id") REFERENCES "public"."match_events"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  CREATE INDEX IF NOT EXISTS "payload_locked_documents_rels_match_events_id_idx" ON "payload_locked_documents_rels" USING btree ("match_events_id");`)
}
