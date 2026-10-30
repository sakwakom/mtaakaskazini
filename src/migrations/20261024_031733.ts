import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE IF NOT EXISTS "coaches" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"gender" varchar,
  	"nationality" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE IF NOT EXISTS "coach_stints" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"team_id" integer NOT NULL,
  	"coach_id" integer NOT NULL,
  	"role" varchar DEFAULT 'head-coach' NOT NULL,
  	"start_date" timestamp(3) with time zone NOT NULL,
  	"end_date" timestamp(3) with time zone,
  	"end_reason" varchar,
  	"note" varchar,
  	"source_url" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "stadiums" ADD COLUMN "capacity" numeric;
  ALTER TABLE "teams" ADD COLUMN "sport_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "coaches_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "coach_stints_id" integer;
  DO $$ BEGIN
   ALTER TABLE "coach_stints" ADD CONSTRAINT "coach_stints_team_id_teams_id_fk" FOREIGN KEY ("team_id") REFERENCES "public"."teams"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "coach_stints" ADD CONSTRAINT "coach_stints_coach_id_coaches_id_fk" FOREIGN KEY ("coach_id") REFERENCES "public"."coaches"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  CREATE UNIQUE INDEX IF NOT EXISTS "coaches_name_idx" ON "coaches" USING btree ("name");
  CREATE INDEX IF NOT EXISTS "coaches_gender_idx" ON "coaches" USING btree ("gender");
  CREATE INDEX IF NOT EXISTS "coaches_nationality_idx" ON "coaches" USING btree ("nationality");
  CREATE INDEX IF NOT EXISTS "coaches_updated_at_idx" ON "coaches" USING btree ("updated_at");
  CREATE INDEX IF NOT EXISTS "coaches_created_at_idx" ON "coaches" USING btree ("created_at");
  CREATE INDEX IF NOT EXISTS "coach_stints_team_idx" ON "coach_stints" USING btree ("team_id");
  CREATE INDEX IF NOT EXISTS "coach_stints_coach_idx" ON "coach_stints" USING btree ("coach_id");
  CREATE INDEX IF NOT EXISTS "coach_stints_role_idx" ON "coach_stints" USING btree ("role");
  CREATE INDEX IF NOT EXISTS "coach_stints_start_date_idx" ON "coach_stints" USING btree ("start_date");
  CREATE INDEX IF NOT EXISTS "coach_stints_end_date_idx" ON "coach_stints" USING btree ("end_date");
  CREATE INDEX IF NOT EXISTS "coach_stints_end_reason_idx" ON "coach_stints" USING btree ("end_reason");
  CREATE INDEX IF NOT EXISTS "coach_stints_updated_at_idx" ON "coach_stints" USING btree ("updated_at");
  CREATE INDEX IF NOT EXISTS "coach_stints_created_at_idx" ON "coach_stints" USING btree ("created_at");
  DO $$ BEGIN
   ALTER TABLE "teams" ADD CONSTRAINT "teams_sport_id_sports_id_fk" FOREIGN KEY ("sport_id") REFERENCES "public"."sports"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_coaches_fk" FOREIGN KEY ("coaches_id") REFERENCES "public"."coaches"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_coach_stints_fk" FOREIGN KEY ("coach_stints_id") REFERENCES "public"."coach_stints"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  CREATE INDEX IF NOT EXISTS "teams_sport_idx" ON "teams" USING btree ("sport_id");
  CREATE INDEX IF NOT EXISTS "payload_locked_documents_rels_coaches_id_idx" ON "payload_locked_documents_rels" USING btree ("coaches_id");
  CREATE INDEX IF NOT EXISTS "payload_locked_documents_rels_coach_stints_id_idx" ON "payload_locked_documents_rels" USING btree ("coach_stints_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "coaches" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "coach_stints" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "coaches" CASCADE;
  DROP TABLE "coach_stints" CASCADE;
  ALTER TABLE "teams" DROP CONSTRAINT "teams_sport_id_sports_id_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_coaches_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_coach_stints_fk";
  
  DROP INDEX IF EXISTS "teams_sport_idx";
  DROP INDEX IF EXISTS "payload_locked_documents_rels_coaches_id_idx";
  DROP INDEX IF EXISTS "payload_locked_documents_rels_coach_stints_id_idx";
  ALTER TABLE "stadiums" DROP COLUMN IF EXISTS "capacity";
  ALTER TABLE "teams" DROP COLUMN IF EXISTS "sport_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN IF EXISTS "coaches_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN IF EXISTS "coach_stints_id";`)
}
