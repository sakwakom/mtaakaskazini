import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE IF NOT EXISTS "squad_players_injuries" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"type_id" integer NOT NULL,
  	"reported_on" timestamp(3) with time zone NOT NULL,
  	"returned_on" timestamp(3) with time zone,
  	"note" varchar
  );
  
  ALTER TABLE "squad_players" ADD COLUMN "date_of_birth" timestamp(3) with time zone;
  DO $$ BEGIN
   ALTER TABLE "squad_players_injuries" ADD CONSTRAINT "squad_players_injuries_type_id_injury_types_id_fk" FOREIGN KEY ("type_id") REFERENCES "public"."injury_types"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "squad_players_injuries" ADD CONSTRAINT "squad_players_injuries_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."squad_players"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  CREATE INDEX IF NOT EXISTS "squad_players_injuries_order_idx" ON "squad_players_injuries" USING btree ("_order");
  CREATE INDEX IF NOT EXISTS "squad_players_injuries_parent_id_idx" ON "squad_players_injuries" USING btree ("_parent_id");
  CREATE INDEX IF NOT EXISTS "squad_players_injuries_type_idx" ON "squad_players_injuries" USING btree ("type_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "squad_players_injuries" CASCADE;
  ALTER TABLE "squad_players" DROP COLUMN IF EXISTS "date_of_birth";`)
}
