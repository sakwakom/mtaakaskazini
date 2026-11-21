import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "notification_prefs" ADD COLUMN "polls" boolean DEFAULT false;
  ALTER TABLE "notification_prefs" ADD COLUMN "jobs" boolean DEFAULT false;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "notification_prefs" DROP COLUMN IF EXISTS "polls";
  ALTER TABLE "notification_prefs" DROP COLUMN IF EXISTS "jobs";`)
}
