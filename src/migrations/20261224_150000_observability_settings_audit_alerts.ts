/**
 * Migration: 20261224_150000_observability_settings_audit_alerts
 * Additive, idempotent migration for:
 *  - `observability_settings` global + `observability_settings_alert_recipients` array table
 *  - `audit_logs` collection table + `payload_locked_documents_rels.audit_logs_id` FK
 *  - New `error_logs` columns (`source`, `entity_id`, `offline_queue_size`, `resolved`) + indexes
 * Uses varchar for Payload select columns (matching payload.config.ts beforeSchemaInit).
 */
import { MigrateDownArgs, MigrateUpArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "observability_settings" (
      "id" serial PRIMARY KEY NOT NULL,
      "email_alerts_enabled" boolean DEFAULT true,
      "cooldown_minutes" numeric DEFAULT 15,
      "updated_at" timestamp(3) with time zone,
      "created_at" timestamp(3) with time zone
    );

    CREATE TABLE IF NOT EXISTS "observability_settings_alert_recipients" (
      "_order" integer NOT NULL,
      "_parent_id" integer NOT NULL,
      "id" varchar PRIMARY KEY NOT NULL,
      "email" varchar NOT NULL,
      "name" varchar,
      "min_severity" varchar DEFAULT 'error' NOT NULL,
      "active" boolean DEFAULT true
    );

    CREATE INDEX IF NOT EXISTS "observability_settings_alert_recipients_order_idx"
      ON "observability_settings_alert_recipients" USING btree ("_order");
    CREATE INDEX IF NOT EXISTS "observability_settings_alert_recipients_parent_id_idx"
      ON "observability_settings_alert_recipients" USING btree ("_parent_id");

    DO $$ BEGIN
      IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'observability_settings_alert_recipients_parent_id_fk'
      ) THEN
        ALTER TABLE "observability_settings_alert_recipients"
          ADD CONSTRAINT "observability_settings_alert_recipients_parent_id_fk"
          FOREIGN KEY ("_parent_id") REFERENCES "public"."observability_settings"("id")
          ON DELETE cascade ON UPDATE no action;
      END IF;
    END $$;

    CREATE TABLE IF NOT EXISTS "audit_logs" (
      "id" serial PRIMARY KEY NOT NULL,
      "category" varchar NOT NULL,
      "action" varchar NOT NULL,
      "summary" varchar NOT NULL,
      "entity_id" varchar,
      "entity_uuid" varchar,
      "rule_code" varchar,
      "actor_user_id" integer,
      "actor_email" varchar,
      "before_snapshot" jsonb,
      "after_snapshot" jsonb,
      "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
      "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
    );

    CREATE INDEX IF NOT EXISTS "audit_logs_category_idx" ON "audit_logs" USING btree ("category");
    CREATE INDEX IF NOT EXISTS "audit_logs_action_idx" ON "audit_logs" USING btree ("action");
    CREATE INDEX IF NOT EXISTS "audit_logs_entity_id_idx" ON "audit_logs" USING btree ("entity_id");
    CREATE INDEX IF NOT EXISTS "audit_logs_entity_uuid_idx" ON "audit_logs" USING btree ("entity_uuid");
    CREATE INDEX IF NOT EXISTS "audit_logs_rule_code_idx" ON "audit_logs" USING btree ("rule_code");
    CREATE INDEX IF NOT EXISTS "audit_logs_actor_user_idx" ON "audit_logs" USING btree ("actor_user_id");
    CREATE INDEX IF NOT EXISTS "audit_logs_actor_email_idx" ON "audit_logs" USING btree ("actor_email");
    CREATE INDEX IF NOT EXISTS "audit_logs_updated_at_idx" ON "audit_logs" USING btree ("updated_at");
    CREATE INDEX IF NOT EXISTS "audit_logs_created_at_idx" ON "audit_logs" USING btree ("created_at");

    DO $$ BEGIN
      IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'audit_logs_actor_user_id_users_id_fk'
      ) THEN
        ALTER TABLE "audit_logs"
          ADD CONSTRAINT "audit_logs_actor_user_id_users_id_fk"
          FOREIGN KEY ("actor_user_id") REFERENCES "public"."users"("id")
          ON DELETE set null ON UPDATE no action;
      END IF;
    END $$;

    ALTER TABLE "payload_locked_documents_rels"
      ADD COLUMN IF NOT EXISTS "audit_logs_id" integer;
    CREATE INDEX IF NOT EXISTS "payload_locked_documents_rels_audit_logs_id_idx"
      ON "payload_locked_documents_rels" USING btree ("audit_logs_id");
    DO $$ BEGIN
      IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'payload_locked_documents_rels_audit_logs_fk'
      ) THEN
        ALTER TABLE "payload_locked_documents_rels"
          ADD CONSTRAINT "payload_locked_documents_rels_audit_logs_fk"
          FOREIGN KEY ("audit_logs_id") REFERENCES "public"."audit_logs"("id")
          ON DELETE cascade ON UPDATE no action;
      END IF;
    END $$;

    ALTER TABLE "error_logs"
      ADD COLUMN IF NOT EXISTS "source" varchar DEFAULT 'server-api' NOT NULL,
      ADD COLUMN IF NOT EXISTS "entity_id" varchar,
      ADD COLUMN IF NOT EXISTS "offline_queue_size" numeric,
      ADD COLUMN IF NOT EXISTS "resolved" boolean DEFAULT false NOT NULL;

    CREATE INDEX IF NOT EXISTS "error_logs_source_idx" ON "error_logs" USING btree ("source");
    CREATE INDEX IF NOT EXISTS "error_logs_entity_id_idx" ON "error_logs" USING btree ("entity_id");
    CREATE INDEX IF NOT EXISTS "error_logs_resolved_idx" ON "error_logs" USING btree ("resolved");
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    DROP INDEX IF EXISTS "error_logs_resolved_idx";
    DROP INDEX IF EXISTS "error_logs_entity_id_idx";
    DROP INDEX IF EXISTS "error_logs_source_idx";
    ALTER TABLE "error_logs"
      DROP COLUMN IF EXISTS "resolved",
      DROP COLUMN IF EXISTS "offline_queue_size",
      DROP COLUMN IF EXISTS "entity_id",
      DROP COLUMN IF EXISTS "source";

    ALTER TABLE "payload_locked_documents_rels"
      DROP CONSTRAINT IF EXISTS "payload_locked_documents_rels_audit_logs_fk";
    DROP INDEX IF EXISTS "payload_locked_documents_rels_audit_logs_id_idx";
    ALTER TABLE "payload_locked_documents_rels"
      DROP COLUMN IF EXISTS "audit_logs_id";

    DROP TABLE IF EXISTS "audit_logs";
    DROP TABLE IF EXISTS "observability_settings_alert_recipients";
    DROP TABLE IF EXISTS "observability_settings";
  `)
}
