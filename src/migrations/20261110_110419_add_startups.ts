import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE IF NOT EXISTS "startups_founders" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"role" varchar,
  	"bio" varchar,
  	"linkedin" varchar
  );
  
  CREATE TABLE IF NOT EXISTS "startups_metrics" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"value" varchar NOT NULL,
  	"label" varchar NOT NULL
  );
  
  CREATE TABLE IF NOT EXISTS "startups" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"slug" varchar,
  	"status" varchar DEFAULT 'live' NOT NULL,
  	"tagline" varchar NOT NULL,
  	"description" varchar,
  	"logo_id" integer,
  	"niche_id" integer NOT NULL,
  	"country" varchar,
  	"city" varchar,
  	"website" varchar,
  	"linkedin" varchar,
  	"x_handle" varchar,
  	"founded_year" numeric,
  	"team_size" varchar,
  	"stage" varchar,
  	"bootstrapped" boolean DEFAULT false,
  	"seeking" boolean DEFAULT false,
  	"seeking_stage" varchar,
  	"seeking_amount" numeric,
  	"seeking_note" varchar,
  	"contact_email" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN IF NOT EXISTS "startups_id" integer;
  DO $$ BEGIN
   ALTER TABLE "startups_founders" ADD CONSTRAINT "startups_founders_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."startups"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "startups_metrics" ADD CONSTRAINT "startups_metrics_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."startups"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "startups" ADD CONSTRAINT "startups_logo_id_media_id_fk" FOREIGN KEY ("logo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "startups" ADD CONSTRAINT "startups_niche_id_startup_niches_id_fk" FOREIGN KEY ("niche_id") REFERENCES "public"."startup_niches"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  CREATE INDEX IF NOT EXISTS "startups_founders_order_idx" ON "startups_founders" USING btree ("_order");
  CREATE INDEX IF NOT EXISTS "startups_founders_parent_id_idx" ON "startups_founders" USING btree ("_parent_id");
  CREATE INDEX IF NOT EXISTS "startups_metrics_order_idx" ON "startups_metrics" USING btree ("_order");
  CREATE INDEX IF NOT EXISTS "startups_metrics_parent_id_idx" ON "startups_metrics" USING btree ("_parent_id");
  CREATE INDEX IF NOT EXISTS "startups_name_idx" ON "startups" USING btree ("name");
  CREATE UNIQUE INDEX IF NOT EXISTS "startups_slug_idx" ON "startups" USING btree ("slug");
  CREATE INDEX IF NOT EXISTS "startups_status_idx" ON "startups" USING btree ("status");
  CREATE INDEX IF NOT EXISTS "startups_logo_idx" ON "startups" USING btree ("logo_id");
  CREATE INDEX IF NOT EXISTS "startups_niche_idx" ON "startups" USING btree ("niche_id");
  CREATE INDEX IF NOT EXISTS "startups_country_idx" ON "startups" USING btree ("country");
  CREATE INDEX IF NOT EXISTS "startups_seeking_idx" ON "startups" USING btree ("seeking");
  CREATE INDEX IF NOT EXISTS "startups_updated_at_idx" ON "startups" USING btree ("updated_at");
  CREATE INDEX IF NOT EXISTS "startups_created_at_idx" ON "startups" USING btree ("created_at");
  DO $$ BEGIN
   ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_startups_fk" FOREIGN KEY ("startups_id") REFERENCES "public"."startups"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  CREATE INDEX IF NOT EXISTS "payload_locked_documents_rels_startups_id_idx" ON "payload_locked_documents_rels" USING btree ("startups_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  // Intentionally a no-op: rolling back would drop data.
  await db.execute(sql`SELECT 1`)
}
