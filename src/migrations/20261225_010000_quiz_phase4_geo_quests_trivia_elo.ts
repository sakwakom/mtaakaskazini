/**
 * Migration: 20261225_010000_quiz_phase4_geo_quests_trivia_elo
 * Additive, idempotent migration for:
 *  - `quiz_players`: country, county, location_confirmed, elo_rating, elo_matches
 *  - `quiz_groups`: county, show_on_county_board
 *  - `quiz_challenges`: elo_applied
 *  - `quiz_quests` + `quiz_quests_rels`: curated multi-quiz playlists & article links
 *  - `quiz_trivia_nights`: live event-tied trivia nights & JSON team scoreboard
 *  - `payload_locked_documents_rels`: FK columns for quiz_quests and quiz_trivia_nights
 * Uses varchar for Payload select columns (matching payload.config.ts beforeSchemaInit).
 */
import { MigrateDownArgs, MigrateUpArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE "quiz_players"
      ADD COLUMN IF NOT EXISTS "country" varchar DEFAULT 'Kenya',
      ADD COLUMN IF NOT EXISTS "county" varchar,
      ADD COLUMN IF NOT EXISTS "location_confirmed" boolean DEFAULT false,
      ADD COLUMN IF NOT EXISTS "elo_rating" numeric DEFAULT 1200,
      ADD COLUMN IF NOT EXISTS "elo_matches" numeric DEFAULT 0;

    CREATE INDEX IF NOT EXISTS "quiz_players_country_idx" ON "quiz_players" USING btree ("country");
    CREATE INDEX IF NOT EXISTS "quiz_players_county_idx" ON "quiz_players" USING btree ("county");

    ALTER TABLE "quiz_groups"
      ADD COLUMN IF NOT EXISTS "county" varchar,
      ADD COLUMN IF NOT EXISTS "show_on_county_board" boolean DEFAULT false;

    CREATE INDEX IF NOT EXISTS "quiz_groups_county_idx" ON "quiz_groups" USING btree ("county");
    CREATE INDEX IF NOT EXISTS "quiz_groups_show_on_county_board_idx" ON "quiz_groups" USING btree ("show_on_county_board");

    ALTER TABLE "quiz_challenges"
      ADD COLUMN IF NOT EXISTS "elo_applied" boolean DEFAULT false;

    CREATE TABLE IF NOT EXISTS "quiz_quests" (
      "id" serial PRIMARY KEY NOT NULL,
      "title" varchar NOT NULL,
      "slug" varchar NOT NULL,
      "description" varchar,
      "category_id" integer,
      "reward_points" numeric DEFAULT 50,
      "reward_badge_code" varchar,
      "featured" boolean DEFAULT false,
      "status" varchar DEFAULT 'draft',
      "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
      "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
    );
    CREATE UNIQUE INDEX IF NOT EXISTS "quiz_quests_slug_idx" ON "quiz_quests" USING btree ("slug");
    CREATE INDEX IF NOT EXISTS "quiz_quests_category_idx" ON "quiz_quests" USING btree ("category_id");
    CREATE INDEX IF NOT EXISTS "quiz_quests_status_idx" ON "quiz_quests" USING btree ("status");
    CREATE INDEX IF NOT EXISTS "quiz_quests_updated_at_idx" ON "quiz_quests" USING btree ("updated_at");
    CREATE INDEX IF NOT EXISTS "quiz_quests_created_at_idx" ON "quiz_quests" USING btree ("created_at");
    DO $$ BEGIN
      IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'quiz_quests_category_id_fk') THEN
        ALTER TABLE "quiz_quests"
          ADD CONSTRAINT "quiz_quests_category_id_fk"
          FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE set null ON UPDATE no action;
      END IF;
    END $$;

    CREATE TABLE IF NOT EXISTS "quiz_quests_rels" (
      "id" serial PRIMARY KEY NOT NULL,
      "order" integer,
      "parent_id" integer NOT NULL,
      "path" varchar NOT NULL,
      "quizzes_id" integer,
      "articles_id" integer
    );
    CREATE INDEX IF NOT EXISTS "quiz_quests_rels_order_idx" ON "quiz_quests_rels" USING btree ("order");
    CREATE INDEX IF NOT EXISTS "quiz_quests_rels_parent_idx" ON "quiz_quests_rels" USING btree ("parent_id");
    CREATE INDEX IF NOT EXISTS "quiz_quests_rels_path_idx" ON "quiz_quests_rels" USING btree ("path");
    CREATE INDEX IF NOT EXISTS "quiz_quests_rels_quizzes_id_idx" ON "quiz_quests_rels" USING btree ("quizzes_id");
    CREATE INDEX IF NOT EXISTS "quiz_quests_rels_articles_id_idx" ON "quiz_quests_rels" USING btree ("articles_id");
    DO $$ BEGIN
      IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'quiz_quests_rels_parent_fk') THEN
        ALTER TABLE "quiz_quests_rels"
          ADD CONSTRAINT "quiz_quests_rels_parent_fk"
          FOREIGN KEY ("parent_id") REFERENCES "public"."quiz_quests"("id") ON DELETE cascade ON UPDATE no action;
      END IF;
      IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'quiz_quests_rels_quizzes_fk') THEN
        ALTER TABLE "quiz_quests_rels"
          ADD CONSTRAINT "quiz_quests_rels_quizzes_fk"
          FOREIGN KEY ("quizzes_id") REFERENCES "public"."quizzes"("id") ON DELETE cascade ON UPDATE no action;
      END IF;
      IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'quiz_quests_rels_articles_fk') THEN
        ALTER TABLE "quiz_quests_rels"
          ADD CONSTRAINT "quiz_quests_rels_articles_fk"
          FOREIGN KEY ("articles_id") REFERENCES "public"."articles"("id") ON DELETE cascade ON UPDATE no action;
      END IF;
    END $$;

    CREATE TABLE IF NOT EXISTS "quiz_trivia_nights" (
      "id" serial PRIMARY KEY NOT NULL,
      "title" varchar NOT NULL,
      "join_code" varchar NOT NULL,
      "host_id" integer NOT NULL,
      "event_id" integer,
      "quiz_id" integer NOT NULL,
      "status" varchar DEFAULT 'lobby',
      "current_question_index" numeric DEFAULT 0,
      "show_answer" boolean DEFAULT false,
      "entries" jsonb DEFAULT '[]'::jsonb,
      "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
      "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
    );
    CREATE UNIQUE INDEX IF NOT EXISTS "quiz_trivia_nights_join_code_idx" ON "quiz_trivia_nights" USING btree ("join_code");
    CREATE INDEX IF NOT EXISTS "quiz_trivia_nights_host_idx" ON "quiz_trivia_nights" USING btree ("host_id");
    CREATE INDEX IF NOT EXISTS "quiz_trivia_nights_event_idx" ON "quiz_trivia_nights" USING btree ("event_id");
    CREATE INDEX IF NOT EXISTS "quiz_trivia_nights_quiz_idx" ON "quiz_trivia_nights" USING btree ("quiz_id");
    CREATE INDEX IF NOT EXISTS "quiz_trivia_nights_status_idx" ON "quiz_trivia_nights" USING btree ("status");
    CREATE INDEX IF NOT EXISTS "quiz_trivia_nights_updated_at_idx" ON "quiz_trivia_nights" USING btree ("updated_at");
    CREATE INDEX IF NOT EXISTS "quiz_trivia_nights_created_at_idx" ON "quiz_trivia_nights" USING btree ("created_at");
    DO $$ BEGIN
      IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'quiz_trivia_nights_host_id_fk') THEN
        ALTER TABLE "quiz_trivia_nights"
          ADD CONSTRAINT "quiz_trivia_nights_host_id_fk"
          FOREIGN KEY ("host_id") REFERENCES "public"."quiz_players"("id") ON DELETE cascade ON UPDATE no action;
      END IF;
      IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'quiz_trivia_nights_event_id_fk') THEN
        ALTER TABLE "quiz_trivia_nights"
          ADD CONSTRAINT "quiz_trivia_nights_event_id_fk"
          FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE set null ON UPDATE no action;
      END IF;
      IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'quiz_trivia_nights_quiz_id_fk') THEN
        ALTER TABLE "quiz_trivia_nights"
          ADD CONSTRAINT "quiz_trivia_nights_quiz_id_fk"
          FOREIGN KEY ("quiz_id") REFERENCES "public"."quizzes"("id") ON DELETE cascade ON UPDATE no action;
      END IF;
    END $$;

    ALTER TABLE "payload_locked_documents_rels"
      ADD COLUMN IF NOT EXISTS "quiz_quests_id" integer,
      ADD COLUMN IF NOT EXISTS "quiz_trivia_nights_id" integer;
    CREATE INDEX IF NOT EXISTS "payload_locked_documents_rels_quiz_quests_id_idx"
      ON "payload_locked_documents_rels" USING btree ("quiz_quests_id");
    CREATE INDEX IF NOT EXISTS "payload_locked_documents_rels_quiz_trivia_nights_id_idx"
      ON "payload_locked_documents_rels" USING btree ("quiz_trivia_nights_id");
    DO $$ BEGIN
      IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'payload_locked_documents_rels_quiz_quests_fk') THEN
        ALTER TABLE "payload_locked_documents_rels"
          ADD CONSTRAINT "payload_locked_documents_rels_quiz_quests_fk"
          FOREIGN KEY ("quiz_quests_id") REFERENCES "public"."quiz_quests"("id") ON DELETE cascade ON UPDATE no action;
      END IF;
      IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'payload_locked_documents_rels_quiz_trivia_nights_fk') THEN
        ALTER TABLE "payload_locked_documents_rels"
          ADD CONSTRAINT "payload_locked_documents_rels_quiz_trivia_nights_fk"
          FOREIGN KEY ("quiz_trivia_nights_id") REFERENCES "public"."quiz_trivia_nights"("id") ON DELETE cascade ON UPDATE no action;
      END IF;
    END $$;
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE "payload_locked_documents_rels"
      DROP CONSTRAINT IF EXISTS "payload_locked_documents_rels_quiz_trivia_nights_fk",
      DROP CONSTRAINT IF EXISTS "payload_locked_documents_rels_quiz_quests_fk";
    DROP INDEX IF EXISTS "payload_locked_documents_rels_quiz_trivia_nights_id_idx";
    DROP INDEX IF EXISTS "payload_locked_documents_rels_quiz_quests_id_idx";
    ALTER TABLE "payload_locked_documents_rels"
      DROP COLUMN IF EXISTS "quiz_trivia_nights_id",
      DROP COLUMN IF EXISTS "quiz_quests_id";

    DROP TABLE IF EXISTS "quiz_trivia_nights";
    DROP TABLE IF EXISTS "quiz_quests_rels";
    DROP TABLE IF EXISTS "quiz_quests";

    ALTER TABLE "quiz_challenges" DROP COLUMN IF EXISTS "elo_applied";

    DROP INDEX IF EXISTS "quiz_groups_show_on_county_board_idx";
    DROP INDEX IF EXISTS "quiz_groups_county_idx";
    ALTER TABLE "quiz_groups"
      DROP COLUMN IF EXISTS "show_on_county_board",
      DROP COLUMN IF EXISTS "county";

    DROP INDEX IF EXISTS "quiz_players_county_idx";
    DROP INDEX IF EXISTS "quiz_players_country_idx";
    ALTER TABLE "quiz_players"
      DROP COLUMN IF EXISTS "elo_matches",
      DROP COLUMN IF EXISTS "elo_rating",
      DROP COLUMN IF EXISTS "location_confirmed",
      DROP COLUMN IF EXISTS "county",
      DROP COLUMN IF EXISTS "country";
  `)
}
