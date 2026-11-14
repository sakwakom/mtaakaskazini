import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "competitions" ADD COLUMN "show_tabs_standings" boolean DEFAULT true;
  ALTER TABLE "competitions" ADD COLUMN "show_tabs_scorers" boolean DEFAULT true;
  ALTER TABLE "competitions" ADD COLUMN "show_tabs_assists" boolean DEFAULT false;
  ALTER TABLE "competitions" ADD COLUMN "show_tabs_cleansheets" boolean DEFAULT true;
  ALTER TABLE "competitions" ADD COLUMN "show_tabs_gkcleansheets" boolean DEFAULT true;
  ALTER TABLE "competitions" ADD COLUMN "show_tabs_fixtures" boolean DEFAULT true;
  ALTER TABLE "competitions" ADD COLUMN "show_tabs_results" boolean DEFAULT true;
  ALTER TABLE "competitions" ADD COLUMN "show_tabs_teamstats" boolean DEFAULT true;
  ALTER TABLE "competitions" ADD COLUMN "show_tabs_scorelines" boolean DEFAULT true;
  ALTER TABLE "competitions" ADD COLUMN "show_tabs_bracket" boolean DEFAULT true;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   SELECT 1;`)
}
