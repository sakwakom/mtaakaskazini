import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "startup_raises" ALTER COLUMN "amount" SET DEFAULT 0;
  ALTER TABLE "startup_raises_investors" ADD COLUMN IF NOT EXISTS "role" varchar DEFAULT 'investor';
  ALTER TABLE "startup_raises" ADD COLUMN IF NOT EXISTS "startup_profile_id" integer;
  ALTER TABLE "startup_raises" ADD COLUMN IF NOT EXISTS "hide_amount" boolean DEFAULT false;
  ALTER TABLE "startup_raises" ADD COLUMN IF NOT EXISTS "instrument" varchar DEFAULT 'equity' NOT NULL;
  ALTER TABLE "startup_raises" ADD COLUMN IF NOT EXISTS "deal_structure" varchar;
  ALTER TABLE "startup_raises" ADD COLUMN IF NOT EXISTS "fx_protected" boolean DEFAULT false;
  ALTER TABLE "startup_raises" ADD COLUMN IF NOT EXISTS "use_of_funds" varchar;
  ALTER TABLE "startup_raises" ADD COLUMN IF NOT EXISTS "allow_duplicate" boolean DEFAULT false;
  DO $$ BEGIN
   ALTER TABLE "startup_raises" ADD CONSTRAINT "startup_raises_startup_profile_id_startups_id_fk" FOREIGN KEY ("startup_profile_id") REFERENCES "public"."startups"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  CREATE INDEX IF NOT EXISTS "startup_raises_startup_profile_idx" ON "startup_raises" USING btree ("startup_profile_id");
  CREATE INDEX IF NOT EXISTS "startup_raises_instrument_idx" ON "startup_raises" USING btree ("instrument");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "startup_raises" DROP CONSTRAINT IF EXISTS "startup_raises_startup_profile_id_startups_id_fk";
  
  DROP INDEX IF EXISTS "startup_raises_startup_profile_idx";
  DROP INDEX IF EXISTS "startup_raises_instrument_idx";
  ALTER TABLE "startup_raises" ALTER COLUMN "amount" DROP DEFAULT;
  ALTER TABLE "startup_raises_investors" DROP COLUMN IF EXISTS "role";
  ALTER TABLE "startup_raises" DROP COLUMN IF EXISTS "startup_profile_id";
  ALTER TABLE "startup_raises" DROP COLUMN IF EXISTS "hide_amount";
  ALTER TABLE "startup_raises" DROP COLUMN IF EXISTS "instrument";
  ALTER TABLE "startup_raises" DROP COLUMN IF EXISTS "deal_structure";
  ALTER TABLE "startup_raises" DROP COLUMN IF EXISTS "fx_protected";
  ALTER TABLE "startup_raises" DROP COLUMN IF EXISTS "use_of_funds";
  ALTER TABLE "startup_raises" DROP COLUMN IF EXISTS "allow_duplicate";`)
}
