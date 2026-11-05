import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "squad_players" ADD COLUMN IF NOT EXISTS "same_person_id" integer;
  DO $$ BEGIN
   ALTER TABLE "squad_players" ADD CONSTRAINT "squad_players_same_person_id_squad_players_id_fk" FOREIGN KEY ("same_person_id") REFERENCES "public"."squad_players"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  CREATE INDEX IF NOT EXISTS "squad_players_same_person_idx" ON "squad_players" USING btree ("same_person_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  // Intentionally a no-op: rolling back would drop data.
  await db.execute(sql`SELECT 1`)
}
