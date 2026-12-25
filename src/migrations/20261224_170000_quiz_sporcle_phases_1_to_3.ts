/**
 * Migration: 20261224_170000_quiz_sporcle_phases_1_to_3
 * Additive, idempotent migration for Sporcle-inspired quiz upgrades (Phases 1–3):
 *  - `quiz_players`: rank, streak_count, longest_streak, last_played_day, points_balance
 *  - `quiz_players_badges`: persistent earned badges (survive quiz retirement)
 *  - `quiz_players_rels`: one-way followers relationship
 *  - `quizzes`: format_mode, ignore_default_words, editors_pick, play_count, kudos_count
 *  - `quizzes_rels`: quiz_players_id for kudosPlayers
 *  - `quiz_attempts`: helpers_used, minefield_ended; `quiz_attempts_answers`: revealed
 *  - `quiz_points_ledger`: append-only KI Points ledger + payload_locked_documents_rels FK
 * Uses varchar for Payload select columns (matching payload.config.ts beforeSchemaInit).
 */
import { MigrateDownArgs, MigrateUpArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE "quiz_players"
      ADD COLUMN IF NOT EXISTS "rank" varchar DEFAULT 'kurutu',
      ADD COLUMN IF NOT EXISTS "streak_count" numeric DEFAULT 0,
      ADD COLUMN IF NOT EXISTS "longest_streak" numeric DEFAULT 0,
      ADD COLUMN IF NOT EXISTS "last_played_day" varchar,
      ADD COLUMN IF NOT EXISTS "points_balance" numeric DEFAULT 0;

    CREATE INDEX IF NOT EXISTS "quiz_players_rank_idx" ON "quiz_players" USING btree ("rank");
    CREATE INDEX IF NOT EXISTS "quiz_players_last_played_day_idx" ON "quiz_players" USING btree ("last_played_day");

    CREATE TABLE IF NOT EXISTS "quiz_players_badges" (
      "_order" integer NOT NULL,
      "_parent_id" integer NOT NULL,
      "id" varchar PRIMARY KEY NOT NULL,
      "code" varchar NOT NULL,
      "label" varchar NOT NULL,
      "description" varchar,
      "awarded_at" timestamp(3) with time zone
    );
    CREATE INDEX IF NOT EXISTS "quiz_players_badges_order_idx" ON "quiz_players_badges" USING btree ("_order");
    CREATE INDEX IF NOT EXISTS "quiz_players_badges_parent_id_idx" ON "quiz_players_badges" USING btree ("_parent_id");
    DO $$ BEGIN
      IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'quiz_players_badges_parent_id_fk') THEN
        ALTER TABLE "quiz_players_badges"
          ADD CONSTRAINT "quiz_players_badges_parent_id_fk"
          FOREIGN KEY ("_parent_id") REFERENCES "public"."quiz_players"("id") ON DELETE cascade ON UPDATE no action;
      END IF;
    END $$;

    CREATE TABLE IF NOT EXISTS "quiz_players_rels" (
      "id" serial PRIMARY KEY NOT NULL,
      "order" integer,
      "parent_id" integer NOT NULL,
      "path" varchar NOT NULL,
      "quiz_players_id" integer
    );
    CREATE INDEX IF NOT EXISTS "quiz_players_rels_order_idx" ON "quiz_players_rels" USING btree ("order");
    CREATE INDEX IF NOT EXISTS "quiz_players_rels_parent_idx" ON "quiz_players_rels" USING btree ("parent_id");
    CREATE INDEX IF NOT EXISTS "quiz_players_rels_path_idx" ON "quiz_players_rels" USING btree ("path");
    CREATE INDEX IF NOT EXISTS "quiz_players_rels_quiz_players_id_idx" ON "quiz_players_rels" USING btree ("quiz_players_id");
    DO $$ BEGIN
      IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'quiz_players_rels_parent_fk') THEN
        ALTER TABLE "quiz_players_rels"
          ADD CONSTRAINT "quiz_players_rels_parent_fk"
          FOREIGN KEY ("parent_id") REFERENCES "public"."quiz_players"("id") ON DELETE cascade ON UPDATE no action;
      END IF;
      IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'quiz_players_rels_quiz_players_fk') THEN
        ALTER TABLE "quiz_players_rels"
          ADD CONSTRAINT "quiz_players_rels_quiz_players_fk"
          FOREIGN KEY ("quiz_players_id") REFERENCES "public"."quiz_players"("id") ON DELETE cascade ON UPDATE no action;
      END IF;
    END $$;

    ALTER TABLE "quizzes"
      ADD COLUMN IF NOT EXISTS "format_mode" varchar DEFAULT 'classic',
      ADD COLUMN IF NOT EXISTS "ignore_default_words" boolean DEFAULT true,
      ADD COLUMN IF NOT EXISTS "editors_pick" boolean DEFAULT false,
      ADD COLUMN IF NOT EXISTS "play_count" numeric DEFAULT 0,
      ADD COLUMN IF NOT EXISTS "kudos_count" numeric DEFAULT 0;

    ALTER TABLE "quizzes_rels"
      ADD COLUMN IF NOT EXISTS "quiz_players_id" integer;
    CREATE INDEX IF NOT EXISTS "quizzes_rels_quiz_players_id_idx" ON "quizzes_rels" USING btree ("quiz_players_id");
    DO $$ BEGIN
      IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'quizzes_rels_quiz_players_fk') THEN
        ALTER TABLE "quizzes_rels"
          ADD CONSTRAINT "quizzes_rels_quiz_players_fk"
          FOREIGN KEY ("quiz_players_id") REFERENCES "public"."quiz_players"("id") ON DELETE cascade ON UPDATE no action;
      END IF;
    END $$;

    ALTER TABLE "quiz_attempts"
      ADD COLUMN IF NOT EXISTS "helpers_used" jsonb,
      ADD COLUMN IF NOT EXISTS "minefield_ended" boolean DEFAULT false;

    ALTER TABLE "quiz_attempts_answers"
      ADD COLUMN IF NOT EXISTS "revealed" boolean;

    CREATE TABLE IF NOT EXISTS "quiz_points_ledger" (
      "id" serial PRIMARY KEY NOT NULL,
      "player_id" integer NOT NULL,
      "delta" numeric NOT NULL,
      "reason" varchar NOT NULL,
      "balance_after" numeric NOT NULL,
      "quiz_id" integer,
      "attempt_id" integer,
      "idempotency_key" varchar,
      "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
      "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
    );
    CREATE UNIQUE INDEX IF NOT EXISTS "quiz_points_ledger_idempotency_key_idx" ON "quiz_points_ledger" USING btree ("idempotency_key");
    CREATE INDEX IF NOT EXISTS "quiz_points_ledger_player_idx" ON "quiz_points_ledger" USING btree ("player_id");
    CREATE INDEX IF NOT EXISTS "quiz_points_ledger_reason_idx" ON "quiz_points_ledger" USING btree ("reason");
    CREATE INDEX IF NOT EXISTS "quiz_points_ledger_updated_at_idx" ON "quiz_points_ledger" USING btree ("updated_at");
    CREATE INDEX IF NOT EXISTS "quiz_points_ledger_created_at_idx" ON "quiz_points_ledger" USING btree ("created_at");
    DO $$ BEGIN
      IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'quiz_points_ledger_player_id_fk') THEN
        ALTER TABLE "quiz_points_ledger"
          ADD CONSTRAINT "quiz_points_ledger_player_id_fk"
          FOREIGN KEY ("player_id") REFERENCES "public"."quiz_players"("id") ON DELETE cascade ON UPDATE no action;
      END IF;
      IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'quiz_points_ledger_quiz_id_fk') THEN
        ALTER TABLE "quiz_points_ledger"
          ADD CONSTRAINT "quiz_points_ledger_quiz_id_fk"
          FOREIGN KEY ("quiz_id") REFERENCES "public"."quizzes"("id") ON DELETE set null ON UPDATE no action;
      END IF;
      IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'quiz_points_ledger_attempt_id_fk') THEN
        ALTER TABLE "quiz_points_ledger"
          ADD CONSTRAINT "quiz_points_ledger_attempt_id_fk"
          FOREIGN KEY ("attempt_id") REFERENCES "public"."quiz_attempts"("id") ON DELETE set null ON UPDATE no action;
      END IF;
    END $$;

    ALTER TABLE "payload_locked_documents_rels"
      ADD COLUMN IF NOT EXISTS "quiz_points_ledger_id" integer;
    CREATE INDEX IF NOT EXISTS "payload_locked_documents_rels_quiz_points_ledger_id_idx"
      ON "payload_locked_documents_rels" USING btree ("quiz_points_ledger_id");
    DO $$ BEGIN
      IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'payload_locked_documents_rels_quiz_points_ledger_fk') THEN
        ALTER TABLE "payload_locked_documents_rels"
          ADD CONSTRAINT "payload_locked_documents_rels_quiz_points_ledger_fk"
          FOREIGN KEY ("quiz_points_ledger_id") REFERENCES "public"."quiz_points_ledger"("id") ON DELETE cascade ON UPDATE no action;
      END IF;
    END $$;
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT IF EXISTS "payload_locked_documents_rels_quiz_points_ledger_fk";
    DROP INDEX IF EXISTS "payload_locked_documents_rels_quiz_points_ledger_id_idx";
    ALTER TABLE "payload_locked_documents_rels" DROP COLUMN IF EXISTS "quiz_points_ledger_id";
    DROP TABLE IF EXISTS "quiz_points_ledger";

    ALTER TABLE "quiz_attempts_answers" DROP COLUMN IF EXISTS "revealed";
    ALTER TABLE "quiz_attempts" DROP COLUMN IF EXISTS "minefield_ended", DROP COLUMN IF EXISTS "helpers_used";

    ALTER TABLE "quizzes_rels" DROP CONSTRAINT IF EXISTS "quizzes_rels_quiz_players_fk";
    DROP INDEX IF EXISTS "quizzes_rels_quiz_players_id_idx";
    ALTER TABLE "quizzes_rels" DROP COLUMN IF EXISTS "quiz_players_id";
    ALTER TABLE "quizzes"
      DROP COLUMN IF EXISTS "kudos_count",
      DROP COLUMN IF EXISTS "play_count",
      DROP COLUMN IF EXISTS "editors_pick",
      DROP COLUMN IF EXISTS "ignore_default_words",
      DROP COLUMN IF EXISTS "format_mode";

    DROP TABLE IF EXISTS "quiz_players_rels";
    DROP TABLE IF EXISTS "quiz_players_badges";
    DROP INDEX IF EXISTS "quiz_players_last_played_day_idx";
    DROP INDEX IF EXISTS "quiz_players_rank_idx";
    ALTER TABLE "quiz_players"
      DROP COLUMN IF EXISTS "points_balance",
      DROP COLUMN IF EXISTS "last_played_day",
      DROP COLUMN IF EXISTS "longest_streak",
      DROP COLUMN IF EXISTS "streak_count",
      DROP COLUMN IF EXISTS "rank";
  `)
}
