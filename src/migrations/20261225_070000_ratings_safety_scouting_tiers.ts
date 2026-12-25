/**
 * Migration: 20261225_070000_ratings_safety_scouting_tiers
 * Additive, idempotent migration for:
 *  - `users`: scouting_tier, verified_pro, brand_display_name, brand_handle, brand_url, brand_logo_id
 *  - `quiz_players`: solo_rating, solo_matches, birth_year, age_band, is_minor,
 *    guardian_verified, guardian_team_id, public_leaderboard_opt_in
 *  - `quizzes`: difficulty_avg_pct, difficulty_attempts
 *  - `scouting_tier_permissions` global table (free/pro/enterprise tabs)
 * Uses varchar for Payload select columns (matching payload.config.ts beforeSchemaInit).
 */
import { MigrateDownArgs, MigrateUpArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE "users"
      ADD COLUMN IF NOT EXISTS "scouting_tier" varchar DEFAULT 'free',
      ADD COLUMN IF NOT EXISTS "verified_pro" boolean DEFAULT false,
      ADD COLUMN IF NOT EXISTS "brand_display_name" varchar,
      ADD COLUMN IF NOT EXISTS "brand_handle" varchar,
      ADD COLUMN IF NOT EXISTS "brand_url" varchar,
      ADD COLUMN IF NOT EXISTS "brand_logo_id" integer;

    CREATE INDEX IF NOT EXISTS "users_brand_logo_idx" ON "users" USING btree ("brand_logo_id");
    DO $$ BEGIN
      IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'users_brand_logo_id_media_id_fk') THEN
        ALTER TABLE "users"
          ADD CONSTRAINT "users_brand_logo_id_media_id_fk"
          FOREIGN KEY ("brand_logo_id") REFERENCES "public"."media"("id")
          ON DELETE set null ON UPDATE no action;
      END IF;
    END $$;

    ALTER TABLE "quiz_players"
      ADD COLUMN IF NOT EXISTS "solo_rating" numeric DEFAULT 1200,
      ADD COLUMN IF NOT EXISTS "solo_matches" numeric DEFAULT 0,
      ADD COLUMN IF NOT EXISTS "birth_year" numeric,
      ADD COLUMN IF NOT EXISTS "age_band" varchar DEFAULT '18+',
      ADD COLUMN IF NOT EXISTS "is_minor" boolean DEFAULT false,
      ADD COLUMN IF NOT EXISTS "guardian_verified" boolean DEFAULT false,
      ADD COLUMN IF NOT EXISTS "guardian_team_id" integer,
      ADD COLUMN IF NOT EXISTS "public_leaderboard_opt_in" boolean DEFAULT true;

    CREATE INDEX IF NOT EXISTS "quiz_players_solo_rating_idx" ON "quiz_players" USING btree ("solo_rating");
    CREATE INDEX IF NOT EXISTS "quiz_players_is_minor_idx" ON "quiz_players" USING btree ("is_minor");
    CREATE INDEX IF NOT EXISTS "quiz_players_public_leaderboard_opt_in_idx"
      ON "quiz_players" USING btree ("public_leaderboard_opt_in");
    CREATE INDEX IF NOT EXISTS "quiz_players_guardian_team_idx" ON "quiz_players" USING btree ("guardian_team_id");
    DO $$ BEGIN
      IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'quiz_players_guardian_team_id_teams_id_fk') THEN
        ALTER TABLE "quiz_players"
          ADD CONSTRAINT "quiz_players_guardian_team_id_teams_id_fk"
          FOREIGN KEY ("guardian_team_id") REFERENCES "public"."teams"("id")
          ON DELETE set null ON UPDATE no action;
      END IF;
    END $$;

    ALTER TABLE "quizzes"
      ADD COLUMN IF NOT EXISTS "difficulty_avg_pct" numeric DEFAULT 60,
      ADD COLUMN IF NOT EXISTS "difficulty_attempts" numeric DEFAULT 0;

    CREATE TABLE IF NOT EXISTS "scouting_tier_permissions" (
      "id" serial PRIMARY KEY NOT NULL,
      "free_access_advanced_metrics" boolean DEFAULT true,
      "free_side_by_side_compare" boolean DEFAULT false,
      "free_download_cards" boolean DEFAULT true,
      "free_co_brand_cards" boolean DEFAULT false,
      "free_white_label_mode" boolean DEFAULT false,
      "free_export_raw_stats" boolean DEFAULT false,
      "free_request_custom_video" boolean DEFAULT false,
      "free_monthly_export_limit" numeric DEFAULT 5,
      "pro_access_advanced_metrics" boolean DEFAULT true,
      "pro_side_by_side_compare" boolean DEFAULT true,
      "pro_download_cards" boolean DEFAULT true,
      "pro_co_brand_cards" boolean DEFAULT true,
      "pro_white_label_mode" boolean DEFAULT false,
      "pro_export_raw_stats" boolean DEFAULT true,
      "pro_request_custom_video" boolean DEFAULT false,
      "pro_monthly_export_limit" numeric DEFAULT 50,
      "enterprise_access_advanced_metrics" boolean DEFAULT true,
      "enterprise_side_by_side_compare" boolean DEFAULT true,
      "enterprise_download_cards" boolean DEFAULT true,
      "enterprise_co_brand_cards" boolean DEFAULT true,
      "enterprise_white_label_mode" boolean DEFAULT true,
      "enterprise_export_raw_stats" boolean DEFAULT true,
      "enterprise_request_custom_video" boolean DEFAULT true,
      "enterprise_monthly_export_limit" numeric DEFAULT 0,
      "updated_at" timestamp(3) with time zone,
      "created_at" timestamp(3) with time zone
    );
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    DROP TABLE IF EXISTS "scouting_tier_permissions";

    ALTER TABLE "quizzes"
      DROP COLUMN IF EXISTS "difficulty_attempts",
      DROP COLUMN IF EXISTS "difficulty_avg_pct";

    ALTER TABLE "quiz_players"
      DROP CONSTRAINT IF EXISTS "quiz_players_guardian_team_id_teams_id_fk";
    DROP INDEX IF EXISTS "quiz_players_guardian_team_idx";
    DROP INDEX IF EXISTS "quiz_players_public_leaderboard_opt_in_idx";
    DROP INDEX IF EXISTS "quiz_players_is_minor_idx";
    DROP INDEX IF EXISTS "quiz_players_solo_rating_idx";
    ALTER TABLE "quiz_players"
      DROP COLUMN IF EXISTS "public_leaderboard_opt_in",
      DROP COLUMN IF EXISTS "guardian_team_id",
      DROP COLUMN IF EXISTS "guardian_verified",
      DROP COLUMN IF EXISTS "is_minor",
      DROP COLUMN IF EXISTS "age_band",
      DROP COLUMN IF EXISTS "birth_year",
      DROP COLUMN IF EXISTS "solo_matches",
      DROP COLUMN IF EXISTS "solo_rating";

    ALTER TABLE "users"
      DROP CONSTRAINT IF EXISTS "users_brand_logo_id_media_id_fk";
    DROP INDEX IF EXISTS "users_brand_logo_idx";
    ALTER TABLE "users"
      DROP COLUMN IF EXISTS "brand_logo_id",
      DROP COLUMN IF EXISTS "brand_url",
      DROP COLUMN IF EXISTS "brand_handle",
      DROP COLUMN IF EXISTS "brand_display_name",
      DROP COLUMN IF EXISTS "verified_pro",
      DROP COLUMN IF EXISTS "scouting_tier";
  `)
}
