import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "matches_events" ADD COLUMN IF NOT EXISTS "assist_ref_id" integer;
  DO $$ BEGIN
   ALTER TABLE "matches_events" ADD CONSTRAINT "matches_events_assist_ref_id_squad_players_id_fk" FOREIGN KEY ("assist_ref_id") REFERENCES "public"."squad_players"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  CREATE INDEX IF NOT EXISTS "matches_events_assist_ref_idx" ON "matches_events" USING btree ("assist_ref_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   SELECT 1;`)
}
