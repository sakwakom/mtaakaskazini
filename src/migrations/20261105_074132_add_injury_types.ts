import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE IF NOT EXISTS "injury_types" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"active" boolean DEFAULT true,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  DROP INDEX IF EXISTS "squad_players_nationality_idx";
  DROP INDEX IF EXISTS "coaches_nationality_idx";
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "injury_types_id" integer;
  CREATE UNIQUE INDEX IF NOT EXISTS "injury_types_name_idx" ON "injury_types" USING btree ("name");
  CREATE INDEX IF NOT EXISTS "injury_types_updated_at_idx" ON "injury_types" USING btree ("updated_at");
  CREATE INDEX IF NOT EXISTS "injury_types_created_at_idx" ON "injury_types" USING btree ("created_at");
  DO $$ BEGIN
   ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_injury_types_fk" FOREIGN KEY ("injury_types_id") REFERENCES "public"."injury_types"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  CREATE INDEX IF NOT EXISTS "payload_locked_documents_rels_injury_types_id_idx" ON "payload_locked_documents_rels" USING btree ("injury_types_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "injury_types" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "injury_types" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_injury_types_fk";
  
  DROP INDEX IF EXISTS "payload_locked_documents_rels_injury_types_id_idx";
  CREATE INDEX IF NOT EXISTS "squad_players_nationality_idx" ON "squad_players" USING btree ("nationality");
  CREATE INDEX IF NOT EXISTS "coaches_nationality_idx" ON "coaches" USING btree ("nationality");
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN IF EXISTS "injury_types_id";`)
}
