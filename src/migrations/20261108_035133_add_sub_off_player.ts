import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "matches_events" ADD COLUMN IF NOT EXISTS "off_ref_id" integer;
  DO $$ BEGIN
   ALTER TABLE "matches_events" ADD CONSTRAINT "matches_events_off_ref_id_squad_players_id_fk" FOREIGN KEY ("off_ref_id") REFERENCES "public"."squad_players"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  CREATE INDEX IF NOT EXISTS "matches_events_off_ref_idx" ON "matches_events" USING btree ("off_ref_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  // Intentionally a no-op: rolling back would drop data.
  await db.execute(sql`SELECT 1`)
}
