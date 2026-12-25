import { MigrateDownArgs, MigrateUpArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "matrix_saved_views" (
      "id" serial PRIMARY KEY NOT NULL,
      "name" varchar NOT NULL,
      "entity_slug" varchar NOT NULL,
      "search" varchar DEFAULT '',
      "filters" jsonb DEFAULT '{}'::jsonb,
      "sort" varchar DEFAULT '',
      "visibility" varchar DEFAULT 'shared' NOT NULL,
      "created_by_id" integer NOT NULL,
      "created_by_name" varchar,
      "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
      "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
    );

    CREATE INDEX IF NOT EXISTS "matrix_saved_views_entity_slug_idx"
      ON "matrix_saved_views" USING btree ("entity_slug");
    CREATE INDEX IF NOT EXISTS "matrix_saved_views_created_by_idx"
      ON "matrix_saved_views" USING btree ("created_by_id");
    CREATE INDEX IF NOT EXISTS "matrix_saved_views_updated_at_idx"
      ON "matrix_saved_views" USING btree ("updated_at");
    CREATE INDEX IF NOT EXISTS "matrix_saved_views_created_at_idx"
      ON "matrix_saved_views" USING btree ("created_at");

    DO $$ BEGIN
      IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'matrix_saved_views_created_by_id_users_id_fk'
      ) THEN
        ALTER TABLE "matrix_saved_views"
          ADD CONSTRAINT "matrix_saved_views_created_by_id_users_id_fk"
          FOREIGN KEY ("created_by_id") REFERENCES "public"."users"("id")
          ON DELETE set null ON UPDATE no action;
      END IF;
    END $$;

    ALTER TABLE "payload_locked_documents_rels"
      ADD COLUMN IF NOT EXISTS "matrix_saved_views_id" integer;

    CREATE INDEX IF NOT EXISTS "payload_locked_documents_rels_matrix_saved_views_id_idx"
      ON "payload_locked_documents_rels" USING btree ("matrix_saved_views_id");

    DO $$ BEGIN
      IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'payload_locked_documents_rels_matrix_saved_views_fk'
      ) THEN
        ALTER TABLE "payload_locked_documents_rels"
          ADD CONSTRAINT "payload_locked_documents_rels_matrix_saved_views_fk"
          FOREIGN KEY ("matrix_saved_views_id") REFERENCES "public"."matrix_saved_views"("id")
          ON DELETE cascade ON UPDATE no action;
      END IF;
    END $$;

    CREATE TABLE IF NOT EXISTS "site_controls" (
      "id" serial PRIMARY KEY NOT NULL,
      "pages_livescores" boolean DEFAULT true,
      "pages_quiz" boolean DEFAULT true,
      "pages_polls" boolean DEFAULT true,
      "pages_jobs" boolean DEFAULT true,
      "pages_events" boolean DEFAULT true,
      "pages_startups" boolean DEFAULT true,
      "pages_gate_tracker" boolean DEFAULT true,
      "pages_data_trove" boolean DEFAULT true,
      "pages_data" boolean DEFAULT true,
      "pages_our_stories" boolean DEFAULT true,
      "pages_features" boolean DEFAULT true,
      "pages_pata_grao" boolean DEFAULT true,
      "pages_jerseys" boolean DEFAULT true,
      "pages_demo" boolean DEFAULT true,
      "nav_top_utility_bar" boolean DEFAULT true,
      "nav_section_sub_nav" boolean DEFAULT true,
      "nav_the_analyst" boolean DEFAULT true,
      "nav_features" boolean DEFAULT true,
      "nav_livescores" boolean DEFAULT true,
      "nav_quiz" boolean DEFAULT true,
      "nav_polls" boolean DEFAULT true,
      "nav_jobs" boolean DEFAULT true,
      "nav_events" boolean DEFAULT true,
      "nav_newsletter_link" boolean DEFAULT true,
      "nav_subscribe" boolean DEFAULT true,
      "nav_search" boolean DEFAULT true,
      "sections_ticker_tape" boolean DEFAULT true,
      "sections_offer_ticker" boolean DEFAULT true,
      "sections_event_banner" boolean DEFAULT true,
      "sections_global_charts_enabled" boolean DEFAULT true,
      "sections_ad_home_top" boolean DEFAULT true,
      "sections_ad_home_middle" boolean DEFAULT true,
      "sections_ad_sidebar" boolean DEFAULT true,
      "sections_ad_above_footer" boolean DEFAULT true,
      "sections_home_most_read" boolean DEFAULT true,
      "sections_home_top_picks" boolean DEFAULT true,
      "sections_home_livescore" boolean DEFAULT true,
      "sections_home_latest_strip" boolean DEFAULT true,
      "sections_home_feature_band" boolean DEFAULT true,
      "sections_home_data_story" boolean DEFAULT true,
      "sections_home_our_people" boolean DEFAULT true,
      "sections_home_categories" boolean DEFAULT true,
      "sections_home_sponsored" boolean DEFAULT true,
      "sections_footer_newsletter" boolean DEFAULT true,
      "sections_preference_center" boolean DEFAULT true,
      "maintenance_banner_enabled" boolean DEFAULT false,
      "maintenance_banner_text" varchar,
      "updated_by_name" varchar,
      "updated_at" timestamp(3) with time zone,
      "created_at" timestamp(3) with time zone
    );

    ALTER TABLE "visuals"
      ADD COLUMN IF NOT EXISTS "is_published" boolean DEFAULT false,
      ADD COLUMN IF NOT EXISTS "target_page" varchar,
      ADD COLUMN IF NOT EXISTS "custom_path" varchar,
      ADD COLUMN IF NOT EXISTS "slot_position" varchar DEFAULT 'middle',
      ADD COLUMN IF NOT EXISTS "sort_order" numeric DEFAULT 0,
      ADD COLUMN IF NOT EXISTS "data_mode" varchar DEFAULT 'snapshot',
      ADD COLUMN IF NOT EXISTS "source_entity" varchar,
      ADD COLUMN IF NOT EXISTS "live_query_config" jsonb;

    CREATE INDEX IF NOT EXISTS "visuals_pushed_page_slot_idx"
      ON "visuals" USING btree ("is_published", "target_page", "slot_position", "sort_order");
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    DROP INDEX IF EXISTS "visuals_pushed_page_slot_idx";

    ALTER TABLE "visuals"
      DROP COLUMN IF EXISTS "live_query_config",
      DROP COLUMN IF EXISTS "source_entity",
      DROP COLUMN IF EXISTS "data_mode",
      DROP COLUMN IF EXISTS "sort_order",
      DROP COLUMN IF EXISTS "slot_position",
      DROP COLUMN IF EXISTS "custom_path",
      DROP COLUMN IF EXISTS "target_page",
      DROP COLUMN IF EXISTS "is_published";

    DROP TABLE IF EXISTS "site_controls";

    ALTER TABLE "payload_locked_documents_rels"
      DROP CONSTRAINT IF EXISTS "payload_locked_documents_rels_matrix_saved_views_fk";
    DROP INDEX IF EXISTS "payload_locked_documents_rels_matrix_saved_views_id_idx";
    ALTER TABLE "payload_locked_documents_rels"
      DROP COLUMN IF EXISTS "matrix_saved_views_id";

    DROP TABLE IF EXISTS "matrix_saved_views";
  `)
}
