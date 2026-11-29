import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE IF NOT EXISTS "teams_honours" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"trophy" varchar NOT NULL,
  	"titles" numeric,
  	"years" varchar
  );
  
  DO $$ BEGIN
   ALTER TABLE "teams_honours" ADD CONSTRAINT "teams_honours_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."teams"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  CREATE INDEX IF NOT EXISTS "teams_honours_order_idx" ON "teams_honours" USING btree ("_order");
  CREATE INDEX IF NOT EXISTS "teams_honours_parent_id_idx" ON "teams_honours" USING btree ("_parent_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   SELECT 1;`)
}
