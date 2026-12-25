/**
 * Migration: 20261224_060000_quiz_web_leagues_random_match
 * Additive, idempotent migration for:
 *  - quiz_tournaments (+ quiz_tournaments_prizes, quiz_tournaments_rels, locked docs FK)
 *  - quiz_challenges mode, visibility, matched_at, winner_player_id, quiz_players_id rel
 *  - quiz_attempts tournament_id FK
 * Uses varchar for Payload select columns (matching payload.config.ts beforeSchemaInit).
 */
import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "quiz_tournaments" (
      "id" serial PRIMARY KEY NOT NULL,
      "title" varchar NOT NULL,
      "slug" varchar,
      "description" varchar,
      "format" varchar DEFAULT 'league' NOT NULL,
      "participant_mode" varchar DEFAULT 'group' NOT NULL,
      "visibility" varchar DEFAULT 'public' NOT NULL,
      "status" varchar DEFAULT 'open' NOT NULL,
      "join_code" varchar NOT NULL,
      "created_by_id" integer NOT NULL,
      "host_group_id" integer,
      "starts_at" timestamp(3) with time zone,
      "ends_at" timestamp(3) with time zone,
      "max_participants" numeric DEFAULT 16,
      "winner_group_id" integer,
      "winner_player_id" integer,
      "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
      "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
    );

    CREATE TABLE IF NOT EXISTS "quiz_tournaments_prizes" (
      "_order" integer NOT NULL,
      "_parent_id" integer NOT NULL,
      "id" varchar PRIMARY KEY NOT NULL,
      "period" varchar NOT NULL,
      "place" numeric NOT NULL,
      "amount_kes" numeric,
      "gift" varchar
    );

    CREATE TABLE IF NOT EXISTS "quiz_tournaments_rels" (
      "id" serial PRIMARY KEY NOT NULL,
      "order" integer,
      "parent_id" integer NOT NULL,
      "path" varchar NOT NULL,
      "quizzes_id" integer,
      "quiz_groups_id" integer,
      "quiz_players_id" integer
    );

    CREATE UNIQUE INDEX IF NOT EXISTS "quiz_tournaments_slug_idx" ON "quiz_tournaments" USING btree ("slug");
    CREATE UNIQUE INDEX IF NOT EXISTS "quiz_tournaments_join_code_idx" ON "quiz_tournaments" USING btree ("join_code");
    CREATE INDEX IF NOT EXISTS "quiz_tournaments_status_idx" ON "quiz_tournaments" USING btree ("status");
    CREATE INDEX IF NOT EXISTS "quiz_tournaments_created_by_idx" ON "quiz_tournaments" USING btree ("created_by_id");
    CREATE INDEX IF NOT EXISTS "quiz_tournaments_host_group_idx" ON "quiz_tournaments" USING btree ("host_group_id");
    CREATE INDEX IF NOT EXISTS "quiz_tournaments_winner_group_idx" ON "quiz_tournaments" USING btree ("winner_group_id");
    CREATE INDEX IF NOT EXISTS "quiz_tournaments_winner_player_idx" ON "quiz_tournaments" USING btree ("winner_player_id");
    CREATE INDEX IF NOT EXISTS "quiz_tournaments_updated_at_idx" ON "quiz_tournaments" USING btree ("updated_at");
    CREATE INDEX IF NOT EXISTS "quiz_tournaments_created_at_idx" ON "quiz_tournaments" USING btree ("created_at");

    CREATE INDEX IF NOT EXISTS "quiz_tournaments_prizes_order_idx" ON "quiz_tournaments_prizes" USING btree ("_order");
    CREATE INDEX IF NOT EXISTS "quiz_tournaments_prizes_parent_id_idx" ON "quiz_tournaments_prizes" USING btree ("_parent_id");

    CREATE INDEX IF NOT EXISTS "quiz_tournaments_rels_order_idx" ON "quiz_tournaments_rels" USING btree ("order");
    CREATE INDEX IF NOT EXISTS "quiz_tournaments_rels_parent_idx" ON "quiz_tournaments_rels" USING btree ("parent_id");
    CREATE INDEX IF NOT EXISTS "quiz_tournaments_rels_path_idx" ON "quiz_tournaments_rels" USING btree ("path");
    CREATE INDEX IF NOT EXISTS "quiz_tournaments_rels_quizzes_id_idx" ON "quiz_tournaments_rels" USING btree ("quizzes_id");
    CREATE INDEX IF NOT EXISTS "quiz_tournaments_rels_quiz_groups_id_idx" ON "quiz_tournaments_rels" USING btree ("quiz_groups_id");
    CREATE INDEX IF NOT EXISTS "quiz_tournaments_rels_quiz_players_id_idx" ON "quiz_tournaments_rels" USING btree ("quiz_players_id");

    DO $$ BEGIN
      ALTER TABLE "quiz_tournaments" ADD CONSTRAINT "quiz_tournaments_created_by_id_quiz_players_id_fk"
        FOREIGN KEY ("created_by_id") REFERENCES "public"."quiz_players"("id") ON DELETE set null ON UPDATE no action;
    EXCEPTION WHEN duplicate_object THEN NULL; END $$;

    DO $$ BEGIN
      ALTER TABLE "quiz_tournaments" ADD CONSTRAINT "quiz_tournaments_host_group_id_quiz_groups_id_fk"
        FOREIGN KEY ("host_group_id") REFERENCES "public"."quiz_groups"("id") ON DELETE set null ON UPDATE no action;
    EXCEPTION WHEN duplicate_object THEN NULL; END $$;

    DO $$ BEGIN
      ALTER TABLE "quiz_tournaments" ADD CONSTRAINT "quiz_tournaments_winner_group_id_quiz_groups_id_fk"
        FOREIGN KEY ("winner_group_id") REFERENCES "public"."quiz_groups"("id") ON DELETE set null ON UPDATE no action;
    EXCEPTION WHEN duplicate_object THEN NULL; END $$;

    DO $$ BEGIN
      ALTER TABLE "quiz_tournaments" ADD CONSTRAINT "quiz_tournaments_winner_player_id_quiz_players_id_fk"
        FOREIGN KEY ("winner_player_id") REFERENCES "public"."quiz_players"("id") ON DELETE set null ON UPDATE no action;
    EXCEPTION WHEN duplicate_object THEN NULL; END $$;

    DO $$ BEGIN
      ALTER TABLE "quiz_tournaments_prizes" ADD CONSTRAINT "quiz_tournaments_prizes_parent_id_fk"
        FOREIGN KEY ("_parent_id") REFERENCES "public"."quiz_tournaments"("id") ON DELETE cascade ON UPDATE no action;
    EXCEPTION WHEN duplicate_object THEN NULL; END $$;

    DO $$ BEGIN
      ALTER TABLE "quiz_tournaments_rels" ADD CONSTRAINT "quiz_tournaments_rels_parent_fk"
        FOREIGN KEY ("parent_id") REFERENCES "public"."quiz_tournaments"("id") ON DELETE cascade ON UPDATE no action;
    EXCEPTION WHEN duplicate_object THEN NULL; END $$;

    DO $$ BEGIN
      ALTER TABLE "quiz_tournaments_rels" ADD CONSTRAINT "quiz_tournaments_rels_quizzes_fk"
        FOREIGN KEY ("quizzes_id") REFERENCES "public"."quizzes"("id") ON DELETE cascade ON UPDATE no action;
    EXCEPTION WHEN duplicate_object THEN NULL; END $$;

    DO $$ BEGIN
      ALTER TABLE "quiz_tournaments_rels" ADD CONSTRAINT "quiz_tournaments_rels_quiz_groups_fk"
        FOREIGN KEY ("quiz_groups_id") REFERENCES "public"."quiz_groups"("id") ON DELETE cascade ON UPDATE no action;
    EXCEPTION WHEN duplicate_object THEN NULL; END $$;

    DO $$ BEGIN
      ALTER TABLE "quiz_tournaments_rels" ADD CONSTRAINT "quiz_tournaments_rels_quiz_players_fk"
        FOREIGN KEY ("quiz_players_id") REFERENCES "public"."quiz_players"("id") ON DELETE cascade ON UPDATE no action;
    EXCEPTION WHEN duplicate_object THEN NULL; END $$;

    ALTER TABLE "payload_locked_documents_rels"
      ADD COLUMN IF NOT EXISTS "quiz_tournaments_id" integer;
    CREATE INDEX IF NOT EXISTS "payload_locked_documents_rels_quiz_tournaments_id_idx"
      ON "payload_locked_documents_rels" USING btree ("quiz_tournaments_id");
    DO $$ BEGIN
      ALTER TABLE "payload_locked_documents_rels"
        ADD CONSTRAINT "payload_locked_documents_rels_quiz_tournaments_fk"
        FOREIGN KEY ("quiz_tournaments_id") REFERENCES "public"."quiz_tournaments"("id") ON DELETE cascade ON UPDATE no action;
    EXCEPTION WHEN duplicate_object THEN NULL; END $$;

    ALTER TABLE "quiz_challenges"
      ADD COLUMN IF NOT EXISTS "mode" varchar DEFAULT 'group' NOT NULL,
      ADD COLUMN IF NOT EXISTS "visibility" varchar DEFAULT 'invite-only' NOT NULL,
      ADD COLUMN IF NOT EXISTS "matched_at" timestamp(3) with time zone,
      ADD COLUMN IF NOT EXISTS "winner_player_id" integer;
    CREATE INDEX IF NOT EXISTS "quiz_challenges_mode_idx" ON "quiz_challenges" USING btree ("mode");
    CREATE INDEX IF NOT EXISTS "quiz_challenges_visibility_idx" ON "quiz_challenges" USING btree ("visibility");
    CREATE INDEX IF NOT EXISTS "quiz_challenges_winner_player_idx" ON "quiz_challenges" USING btree ("winner_player_id");
    DO $$ BEGIN
      ALTER TABLE "quiz_challenges" ADD CONSTRAINT "quiz_challenges_winner_player_id_quiz_players_id_fk"
        FOREIGN KEY ("winner_player_id") REFERENCES "public"."quiz_players"("id") ON DELETE set null ON UPDATE no action;
    EXCEPTION WHEN duplicate_object THEN NULL; END $$;

    ALTER TABLE "quiz_challenges_rels"
      ADD COLUMN IF NOT EXISTS "quiz_players_id" integer;
    CREATE INDEX IF NOT EXISTS "quiz_challenges_rels_quiz_players_id_idx"
      ON "quiz_challenges_rels" USING btree ("quiz_players_id");
    DO $$ BEGIN
      ALTER TABLE "quiz_challenges_rels" ADD CONSTRAINT "quiz_challenges_rels_quiz_players_fk"
        FOREIGN KEY ("quiz_players_id") REFERENCES "public"."quiz_players"("id") ON DELETE cascade ON UPDATE no action;
    EXCEPTION WHEN duplicate_object THEN NULL; END $$;

    ALTER TABLE "quiz_attempts"
      ADD COLUMN IF NOT EXISTS "tournament_id" integer;
    CREATE INDEX IF NOT EXISTS "quiz_attempts_tournament_idx"
      ON "quiz_attempts" USING btree ("tournament_id");
    DO $$ BEGIN
      ALTER TABLE "quiz_attempts" ADD CONSTRAINT "quiz_attempts_tournament_id_quiz_tournaments_id_fk"
        FOREIGN KEY ("tournament_id") REFERENCES "public"."quiz_tournaments"("id") ON DELETE set null ON UPDATE no action;
    EXCEPTION WHEN duplicate_object THEN NULL; END $$;
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE "quiz_attempts" DROP CONSTRAINT IF EXISTS "quiz_attempts_tournament_id_quiz_tournaments_id_fk";
    DROP INDEX IF EXISTS "quiz_attempts_tournament_idx";
    ALTER TABLE "quiz_attempts" DROP COLUMN IF EXISTS "tournament_id";

    ALTER TABLE "quiz_challenges_rels" DROP CONSTRAINT IF EXISTS "quiz_challenges_rels_quiz_players_fk";
    DROP INDEX IF EXISTS "quiz_challenges_rels_quiz_players_id_idx";
    ALTER TABLE "quiz_challenges_rels" DROP COLUMN IF EXISTS "quiz_players_id";

    ALTER TABLE "quiz_challenges" DROP CONSTRAINT IF EXISTS "quiz_challenges_winner_player_id_quiz_players_id_fk";
    DROP INDEX IF EXISTS "quiz_challenges_winner_player_idx";
    DROP INDEX IF EXISTS "quiz_challenges_visibility_idx";
    DROP INDEX IF EXISTS "quiz_challenges_mode_idx";
    ALTER TABLE "quiz_challenges"
      DROP COLUMN IF EXISTS "winner_player_id",
      DROP COLUMN IF EXISTS "matched_at",
      DROP COLUMN IF EXISTS "visibility",
      DROP COLUMN IF EXISTS "mode";

    ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT IF EXISTS "payload_locked_documents_rels_quiz_tournaments_fk";
    DROP INDEX IF EXISTS "payload_locked_documents_rels_quiz_tournaments_id_idx";
    ALTER TABLE "payload_locked_documents_rels" DROP COLUMN IF EXISTS "quiz_tournaments_id";

    DROP TABLE IF EXISTS "quiz_tournaments_rels";
    DROP TABLE IF EXISTS "quiz_tournaments_prizes";
    DROP TABLE IF EXISTS "quiz_tournaments";
  `)
}
