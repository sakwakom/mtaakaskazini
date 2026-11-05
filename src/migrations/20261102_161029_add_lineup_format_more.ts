import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE IF NOT EXISTS "lineups_starting_more" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"player_id" integer
  );
  
  ALTER TABLE "lineups" ADD COLUMN IF NOT EXISTS "format" varchar;
  DO $$ BEGIN
   ALTER TABLE "lineups_starting_more" ADD CONSTRAINT "lineups_starting_more_player_id_squad_players_id_fk" FOREIGN KEY ("player_id") REFERENCES "public"."squad_players"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "lineups_starting_more" ADD CONSTRAINT "lineups_starting_more_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."lineups"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  CREATE INDEX IF NOT EXISTS "lineups_starting_more_order_idx" ON "lineups_starting_more" USING btree ("_order");
  CREATE INDEX IF NOT EXISTS "lineups_starting_more_parent_id_idx" ON "lineups_starting_more" USING btree ("_parent_id");
  CREATE INDEX IF NOT EXISTS "lineups_starting_more_player_idx" ON "lineups_starting_more" USING btree ("player_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  // Intentionally a no-op: rolling back would drop data.
  await db.execute(sql`SELECT 1`)
}
