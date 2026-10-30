import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE IF NOT EXISTS "ticket_clicks" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"match_id" integer NOT NULL,
  	"competition_id" integer,
  	"platform_id" integer,
  	"host" varchar,
  	"source" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "stadiums" ADD COLUMN IF NOT EXISTS "hire_cost" numeric;
  ALTER TABLE "stadiums" ADD COLUMN IF NOT EXISTS "authority_county" varchar;
  ALTER TABLE "matches" ADD COLUMN IF NOT EXISTS "created_by_id" integer;
  ALTER TABLE "matches" ADD COLUMN IF NOT EXISTS "fixture_note" varchar;
  ALTER TABLE "matches" ADD COLUMN IF NOT EXISTS "venue_hire_cost" numeric;
  ALTER TABLE "matches" ADD COLUMN IF NOT EXISTS "early_bird_price" numeric;
  ALTER TABLE "matches" ADD COLUMN IF NOT EXISTS "early_bird_applies_to" varchar;
  ALTER TABLE "matches" ADD COLUMN IF NOT EXISTS "early_bird_opens_at" timestamp(3) with time zone;
  ALTER TABLE "matches" ADD COLUMN IF NOT EXISTS "early_bird_closes_at" timestamp(3) with time zone;
  ALTER TABLE "matches" ADD COLUMN IF NOT EXISTS "early_bird_quantity" numeric;
  ALTER TABLE "matches" ADD COLUMN IF NOT EXISTS "early_bird_sold" numeric;
  ALTER TABLE "matches" ADD COLUMN IF NOT EXISTS "flash_sale_price" numeric;
  ALTER TABLE "matches" ADD COLUMN IF NOT EXISTS "flash_sale_applies_to" varchar;
  ALTER TABLE "matches" ADD COLUMN IF NOT EXISTS "flash_sale_opens_at" timestamp(3) with time zone;
  ALTER TABLE "matches" ADD COLUMN IF NOT EXISTS "flash_sale_closes_at" timestamp(3) with time zone;
  ALTER TABLE "matches" ADD COLUMN IF NOT EXISTS "flash_sale_quantity" numeric;
  ALTER TABLE "matches" ADD COLUMN IF NOT EXISTS "flash_sale_sold" numeric;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN IF NOT EXISTS "ticket_clicks_id" integer;
  DO $$ BEGIN
   ALTER TABLE "ticket_clicks" ADD CONSTRAINT "ticket_clicks_match_id_matches_id_fk" FOREIGN KEY ("match_id") REFERENCES "public"."matches"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "ticket_clicks" ADD CONSTRAINT "ticket_clicks_competition_id_competitions_id_fk" FOREIGN KEY ("competition_id") REFERENCES "public"."competitions"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "ticket_clicks" ADD CONSTRAINT "ticket_clicks_platform_id_ticket_platforms_id_fk" FOREIGN KEY ("platform_id") REFERENCES "public"."ticket_platforms"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  CREATE INDEX IF NOT EXISTS "ticket_clicks_match_idx" ON "ticket_clicks" USING btree ("match_id");
  CREATE INDEX IF NOT EXISTS "ticket_clicks_competition_idx" ON "ticket_clicks" USING btree ("competition_id");
  CREATE INDEX IF NOT EXISTS "ticket_clicks_platform_idx" ON "ticket_clicks" USING btree ("platform_id");
  CREATE INDEX IF NOT EXISTS "ticket_clicks_host_idx" ON "ticket_clicks" USING btree ("host");
  CREATE INDEX IF NOT EXISTS "ticket_clicks_source_idx" ON "ticket_clicks" USING btree ("source");
  CREATE INDEX IF NOT EXISTS "ticket_clicks_updated_at_idx" ON "ticket_clicks" USING btree ("updated_at");
  CREATE INDEX IF NOT EXISTS "ticket_clicks_created_at_idx" ON "ticket_clicks" USING btree ("created_at");
  DO $$ BEGIN
   ALTER TABLE "matches" ADD CONSTRAINT "matches_created_by_id_users_id_fk" FOREIGN KEY ("created_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_ticket_clicks_fk" FOREIGN KEY ("ticket_clicks_id") REFERENCES "public"."ticket_clicks"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  CREATE INDEX IF NOT EXISTS "stadiums_authority_county_idx" ON "stadiums" USING btree ("authority_county");
  CREATE INDEX IF NOT EXISTS "matches_created_by_idx" ON "matches" USING btree ("created_by_id");
  CREATE INDEX IF NOT EXISTS "payload_locked_documents_rels_ticket_clicks_id_idx" ON "payload_locked_documents_rels" USING btree ("ticket_clicks_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  // Intentionally a no-op: rolling back would drop columns and tables that hold data.
  await db.execute(sql`SELECT 1`)
}
