import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE IF NOT EXISTS "stream_platforms" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"website" varchar,
  	"active" boolean DEFAULT true,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "matches" DROP COLUMN IF EXISTS "stream_platform";
  ALTER TABLE "matches" ADD COLUMN IF NOT EXISTS "stream_platform_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN IF NOT EXISTS "stream_platforms_id" integer;
  CREATE UNIQUE INDEX IF NOT EXISTS "stream_platforms_name_idx" ON "stream_platforms" USING btree ("name");
  CREATE INDEX IF NOT EXISTS "stream_platforms_updated_at_idx" ON "stream_platforms" USING btree ("updated_at");
  CREATE INDEX IF NOT EXISTS "stream_platforms_created_at_idx" ON "stream_platforms" USING btree ("created_at");
  DO $$ BEGIN
   ALTER TABLE "matches" ADD CONSTRAINT "matches_stream_platform_id_stream_platforms_id_fk" FOREIGN KEY ("stream_platform_id") REFERENCES "public"."stream_platforms"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_stream_platforms_fk" FOREIGN KEY ("stream_platforms_id") REFERENCES "public"."stream_platforms"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  CREATE INDEX IF NOT EXISTS "matches_stream_platform_idx" ON "matches" USING btree ("stream_platform_id");
  CREATE INDEX IF NOT EXISTS "payload_locked_documents_rels_stream_platforms_id_idx" ON "payload_locked_documents_rels" USING btree ("stream_platforms_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`SELECT 1;`)
}