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
  
  ALTER TABLE "stadiums" ADD COLUMN "ownership" varchar;
  ALTER TABLE "stadiums" ADD COLUMN "authority_type" varchar;
  ALTER TABLE "stadiums" ADD COLUMN "managing_authority" varchar;
  ALTER TABLE "teams" ADD COLUMN "county" varchar;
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
  
  CREATE INDEX IF NOT EXISTS "stadiums_rels_order_idx" ON "stadiums_rels" USING btree ("order");
  CREATE INDEX IF NOT EXISTS "stadiums_rels_parent_idx" ON "stadiums_rels" USING btree ("parent_id");
  CREATE INDEX IF NOT EXISTS "stadiums_rels_path_idx" ON "stadiums_rels" USING btree ("path");
  CREATE INDEX IF NOT EXISTS "stadiums_rels_teams_id_idx" ON "stadiums_rels" USING btree ("teams_id");
  CREATE INDEX IF NOT EXISTS "stadiums_ownership_idx" ON "stadiums" USING btree ("ownership");
  CREATE INDEX IF NOT EXISTS "stadiums_authority_type_idx" ON "stadiums" USING btree ("authority_type");
  CREATE INDEX IF NOT EXISTS "teams_county_idx" ON "teams" USING btree ("county");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "stadiums_rels" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "stadiums_rels" CASCADE;
  DROP INDEX IF EXISTS "stadiums_ownership_idx";
  DROP INDEX IF EXISTS "stadiums_authority_type_idx";
  DROP INDEX IF EXISTS "teams_county_idx";
  ALTER TABLE "stadiums" DROP COLUMN IF EXISTS "ownership";
  ALTER TABLE "stadiums" DROP COLUMN IF EXISTS "authority_type";
  ALTER TABLE "stadiums" DROP COLUMN IF EXISTS "managing_authority";
  ALTER TABLE "teams" DROP COLUMN IF EXISTS "county";`)
}
