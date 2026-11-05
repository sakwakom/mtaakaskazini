import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "competitions" ADD COLUMN IF NOT EXISTS "logo_id" integer;
  ALTER TABLE "competitions" ADD COLUMN IF NOT EXISTS "parent_id" integer;
  ALTER TABLE "competitions" ADD COLUMN IF NOT EXISTS "relegated_positions" varchar;
  DO $$ BEGIN
   ALTER TABLE "competitions" ADD CONSTRAINT "competitions_logo_id_media_id_fk" FOREIGN KEY ("logo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "competitions" ADD CONSTRAINT "competitions_parent_id_competitions_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."competitions"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  CREATE INDEX IF NOT EXISTS "competitions_logo_idx" ON "competitions" USING btree ("logo_id");
  CREATE INDEX IF NOT EXISTS "competitions_parent_idx" ON "competitions" USING btree ("parent_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  // Intentionally a no-op: rolling back would drop data.
  await db.execute(sql`SELECT 1`)
}

