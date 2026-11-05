import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE IF NOT EXISTS "squad_players_club_history" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"club_name" varchar NOT NULL,
  	"team_id" integer,
  	"move_type" varchar,
  	"from_date" timestamp(3) with time zone,
  	"to_date" timestamp(3) with time zone
  );
  
  ALTER TABLE "squad_players" ADD COLUMN IF NOT EXISTS "nationality" varchar;
  DO $$ BEGIN
   ALTER TABLE "squad_players_club_history" ADD CONSTRAINT "squad_players_club_history_team_id_teams_id_fk" FOREIGN KEY ("team_id") REFERENCES "public"."teams"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "squad_players_club_history" ADD CONSTRAINT "squad_players_club_history_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."squad_players"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  CREATE INDEX IF NOT EXISTS "squad_players_club_history_order_idx" ON "squad_players_club_history" USING btree ("_order");
  CREATE INDEX IF NOT EXISTS "squad_players_club_history_parent_id_idx" ON "squad_players_club_history" USING btree ("_parent_id");
  CREATE INDEX IF NOT EXISTS "squad_players_club_history_team_idx" ON "squad_players_club_history" USING btree ("team_id");
  CREATE INDEX IF NOT EXISTS "squad_players_nationality_idx" ON "squad_players" USING btree ("nationality");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  // Intentionally a no-op: rolling back would drop data.
  await db.execute(sql`SELECT 1`)
}

