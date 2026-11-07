import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "lineups" ADD COLUMN "goalkeeper_id" integer;
  ALTER TABLE "lineups" ADD COLUMN "goalkeeper_new" varchar;
  DO $$ BEGIN
   ALTER TABLE "lineups" ADD CONSTRAINT "lineups_goalkeeper_id_squad_players_id_fk" FOREIGN KEY ("goalkeeper_id") REFERENCES "public"."squad_players"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  CREATE INDEX IF NOT EXISTS "lineups_goalkeeper_idx" ON "lineups" USING btree ("goalkeeper_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "lineups" DROP CONSTRAINT "lineups_goalkeeper_id_squad_players_id_fk";
  
  DROP INDEX IF EXISTS "lineups_goalkeeper_idx";
  ALTER TABLE "lineups" DROP COLUMN IF EXISTS "goalkeeper_id";
  ALTER TABLE "lineups" DROP COLUMN IF EXISTS "goalkeeper_new";`)
}
