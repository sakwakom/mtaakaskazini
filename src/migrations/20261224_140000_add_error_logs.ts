/**
 * Migration: 20261224_140000_add_error_logs
 * Additive, idempotent migration creating `error_logs` table + locked-docs FK column.
 * Uses varchar for Payload select columns (matching payload.config.ts beforeSchemaInit).
 */
import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "error_logs" (
      "id" serial PRIMARY KEY NOT NULL,
      "layer" varchar DEFAULT 'client-crash' NOT NULL,
      "severity" varchar DEFAULT 'error' NOT NULL,
      "request_id" varchar,
      "route" varchar,
      "workspace" varchar,
      "rule_code" varchar,
      "record_uuid" varchar,
      "message" varchar NOT NULL,
      "component_stack" varchar,
      "stack_trace" varchar,
      "view_mode" varchar,
      "pending_queue_size" numeric,
      "context" jsonb,
      "actor_user_id" varchar,
      "ip_hash" varchar,
      "user_agent" varchar,
      "resolved_at" timestamp(3) with time zone,
      "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
      "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
    );

    CREATE INDEX IF NOT EXISTS "error_logs_layer_idx" ON "error_logs" USING btree ("layer");
    CREATE INDEX IF NOT EXISTS "error_logs_severity_idx" ON "error_logs" USING btree ("severity");
    CREATE INDEX IF NOT EXISTS "error_logs_request_id_idx" ON "error_logs" USING btree ("request_id");
    CREATE INDEX IF NOT EXISTS "error_logs_route_idx" ON "error_logs" USING btree ("route");
    CREATE INDEX IF NOT EXISTS "error_logs_workspace_idx" ON "error_logs" USING btree ("workspace");
    CREATE INDEX IF NOT EXISTS "error_logs_rule_code_idx" ON "error_logs" USING btree ("rule_code");
    CREATE INDEX IF NOT EXISTS "error_logs_record_uuid_idx" ON "error_logs" USING btree ("record_uuid");
    CREATE INDEX IF NOT EXISTS "error_logs_actor_user_id_idx" ON "error_logs" USING btree ("actor_user_id");
    CREATE INDEX IF NOT EXISTS "error_logs_updated_at_idx" ON "error_logs" USING btree ("updated_at");
    CREATE INDEX IF NOT EXISTS "error_logs_created_at_idx" ON "error_logs" USING btree ("created_at");

    ALTER TABLE "payload_locked_documents_rels"
      ADD COLUMN IF NOT EXISTS "error_logs_id" integer;
    CREATE INDEX IF NOT EXISTS "payload_locked_documents_rels_error_logs_id_idx"
      ON "payload_locked_documents_rels" USING btree ("error_logs_id");
    DO $$ BEGIN
      ALTER TABLE "payload_locked_documents_rels"
        ADD CONSTRAINT "payload_locked_documents_rels_error_logs_fk"
        FOREIGN KEY ("error_logs_id") REFERENCES "public"."error_logs"("id") ON DELETE cascade ON UPDATE no action;
    EXCEPTION WHEN duplicate_object THEN NULL; END $$;
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT IF EXISTS "payload_locked_documents_rels_error_logs_fk";
    DROP INDEX IF EXISTS "payload_locked_documents_rels_error_logs_id_idx";
    ALTER TABLE "payload_locked_documents_rels" DROP COLUMN IF EXISTS "error_logs_id";

    DROP TABLE IF EXISTS "error_logs";
  `)
}
