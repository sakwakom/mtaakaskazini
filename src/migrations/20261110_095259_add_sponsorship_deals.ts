import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE IF NOT EXISTS "stadiums_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"teams_id" integer
  );
  
  CREATE TABLE IF NOT EXISTS "sponsorship_deals" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"team_id" integer NOT NULL,
  	"sponsor" varchar NOT NULL,
  	"category" varchar NOT NULL,
  	"deal_type" varchar DEFAULT 'shirt-front' NOT NULL,
  	"start_date" timestamp(3) with time zone NOT NULL,
  	"end_date" timestamp(3) with time zone,
  	"value_kes" numeric,
  	"source_label" varchar NOT NULL,
  	"source_url" varchar NOT NULL,
  	"notes" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "stadiums" ALTER COLUMN "county" SET NOT NULL;
  ALTER TABLE "stadiums" ADD COLUMN IF NOT EXISTS "location" varchar NOT NULL;
  ALTER TABLE "stadiums" ADD COLUMN IF NOT EXISTS "capacity" numeric;
  ALTER TABLE "stadiums" ADD COLUMN IF NOT EXISTS "hire_cost" numeric;
  ALTER TABLE "stadiums" ADD COLUMN IF NOT EXISTS "map_url" varchar;
  ALTER TABLE "stadiums" ADD COLUMN IF NOT EXISTS "ownership" varchar;
  ALTER TABLE "stadiums" ADD COLUMN IF NOT EXISTS "authority_type" varchar;
  ALTER TABLE "stadiums" ADD COLUMN IF NOT EXISTS "authority_county" varchar;
  ALTER TABLE "stadiums" ADD COLUMN IF NOT EXISTS "managing_authority" varchar;
  ALTER TABLE "stadiums" ADD COLUMN IF NOT EXISTS "private_owner_type" varchar;
  ALTER TABLE "stadiums" ADD COLUMN IF NOT EXISTS "owner_team_id" integer;
  ALTER TABLE "stadiums" ADD COLUMN IF NOT EXISTS "active" boolean DEFAULT true;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN IF NOT EXISTS "sponsorship_deals_id" integer;
  DO $$ BEGIN
   ALTER TABLE "stadiums_rels" ADD CONSTRAINT "stadiums_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."stadiums"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "stadiums_rels" ADD CONSTRAINT "stadiums_rels_teams_fk" FOREIGN KEY ("teams_id") REFERENCES "public"."teams"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "sponsorship_deals" ADD CONSTRAINT "sponsorship_deals_team_id_teams_id_fk" FOREIGN KEY ("team_id") REFERENCES "public"."teams"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  CREATE INDEX IF NOT EXISTS "stadiums_rels_order_idx" ON "stadiums_rels" USING btree ("order");
  CREATE INDEX IF NOT EXISTS "stadiums_rels_parent_idx" ON "stadiums_rels" USING btree ("parent_id");
  CREATE INDEX IF NOT EXISTS "stadiums_rels_path_idx" ON "stadiums_rels" USING btree ("path");
  CREATE INDEX IF NOT EXISTS "stadiums_rels_teams_id_idx" ON "stadiums_rels" USING btree ("teams_id");
  CREATE INDEX IF NOT EXISTS "sponsorship_deals_team_idx" ON "sponsorship_deals" USING btree ("team_id");
  CREATE INDEX IF NOT EXISTS "sponsorship_deals_sponsor_idx" ON "sponsorship_deals" USING btree ("sponsor");
  CREATE INDEX IF NOT EXISTS "sponsorship_deals_updated_at_idx" ON "sponsorship_deals" USING btree ("updated_at");
  CREATE INDEX IF NOT EXISTS "sponsorship_deals_created_at_idx" ON "sponsorship_deals" USING btree ("created_at");
  DO $$ BEGIN
   ALTER TABLE "stadiums" ADD CONSTRAINT "stadiums_owner_team_id_teams_id_fk" FOREIGN KEY ("owner_team_id") REFERENCES "public"."teams"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_sponsorship_deals_fk" FOREIGN KEY ("sponsorship_deals_id") REFERENCES "public"."sponsorship_deals"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  CREATE UNIQUE INDEX IF NOT EXISTS "stadiums_name_idx" ON "stadiums" USING btree ("name");
  CREATE INDEX IF NOT EXISTS "stadiums_constituency_idx" ON "stadiums" USING btree ("constituency");
  CREATE INDEX IF NOT EXISTS "stadiums_ownership_idx" ON "stadiums" USING btree ("ownership");
  CREATE INDEX IF NOT EXISTS "stadiums_authority_type_idx" ON "stadiums" USING btree ("authority_type");
  CREATE INDEX IF NOT EXISTS "stadiums_authority_county_idx" ON "stadiums" USING btree ("authority_county");
  CREATE INDEX IF NOT EXISTS "stadiums_private_owner_type_idx" ON "stadiums" USING btree ("private_owner_type");
  CREATE INDEX IF NOT EXISTS "stadiums_owner_team_idx" ON "stadiums" USING btree ("owner_team_id");
  CREATE INDEX IF NOT EXISTS "payload_locked_documents_rels_sponsorship_deals_id_idx" ON "payload_locked_documents_rels" USING btree ("sponsorship_deals_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  // Intentionally a no-op: rolling back would drop data.
  await db.execute(sql`SELECT 1`)
}
