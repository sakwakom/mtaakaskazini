import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "stadiums" ADD COLUMN IF NOT EXISTS "constituency" varchar;
  ALTER TABLE "stadiums" ADD COLUMN IF NOT EXISTS "private_owner_type" varchar;
  ALTER TABLE "stadiums" ADD COLUMN IF NOT EXISTS "owner_team_id" integer;
  ALTER TABLE "matches" ADD COLUMN IF NOT EXISTS "free_venue_use" boolean DEFAULT false;
  DO $$ BEGIN
   ALTER TABLE "stadiums" ADD CONSTRAINT "stadiums_owner_team_id_teams_id_fk" FOREIGN KEY ("owner_team_id") REFERENCES "public"."teams"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  CREATE INDEX IF NOT EXISTS "stadiums_constituency_idx" ON "stadiums" USING btree ("constituency");
  CREATE INDEX IF NOT EXISTS "stadiums_private_owner_type_idx" ON "stadiums" USING btree ("private_owner_type");
  CREATE INDEX IF NOT EXISTS "stadiums_owner_team_idx" ON "stadiums" USING btree ("owner_team_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  // Intentionally a no-op: rolling back would drop data.
  await db.execute(sql`SELECT 1`)
}

