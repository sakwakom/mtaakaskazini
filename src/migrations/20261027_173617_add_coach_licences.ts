import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE IF NOT EXISTS "coaches_licences" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"licence" varchar NOT NULL,
  	"other_name" varchar,
  	"year_obtained" numeric,
  	"expires_on" timestamp(3) with time zone
  );
  
  DO $$ BEGIN
   ALTER TABLE "coaches_licences" ADD CONSTRAINT "coaches_licences_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."coaches"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  CREATE INDEX IF NOT EXISTS "coaches_licences_order_idx" ON "coaches_licences" USING btree ("_order");
  CREATE INDEX IF NOT EXISTS "coaches_licences_parent_id_idx" ON "coaches_licences" USING btree ("_parent_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "coaches_licences" CASCADE;`)
}
