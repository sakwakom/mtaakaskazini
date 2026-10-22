import os
import csv
import psycopg2

# 1. Paste your Supabase URI connection string here
DB_URL ="postgresql://postgres.oszxqphxgfbfumtldsbl:SakwaProject2026@aws-1-eu-west-1.pooler.supabase.com:5432/postgres"

# 2. Define the output folder
OUTPUT_FOLDER = "supabase_csv_exports"
os.makedirs(OUTPUT_FOLDER, exist_ok=True)

# 3. The 90 tables to export
TABLES_TO_EXPORT = [
    "articles_sources", "match_events", "matches_events", "matches_officials", "referees",
    "ads", "offers", "articles", "comments", "sports", "matches", "fetch_windows_days",
    "newsletters", "media", "newsletters_events", "newsletters_jobs", "payload_preferences",
    "payload_migrations", "payload_locked_documents", "livescore_settings", "fetch_windows",
    "live_entries", "categories", "users", "payload_preferences_rels", "competitions",
    "visuals_points", "visuals_timeline", "analytics_settings", "visuals", "page_views",
    "tags", "startup_niches", "startup_raises_investors", "ticker_settings", "startup_raises",
    "quiz_orgs", "quiz_orgs_rels", "quiz_series", "quiz_players", "quiz_groups", "quiz_groups_rels",
    "job_niches", "jobs", "payload_locked_documents_rels", "categories_rels", "polls",
    "quiz_themes", "past_categories", "quiz_questions_rels", "stadiums", "ticket_platforms",
    "jersey_brands", "jerseys", "lineups", "notification_prefs", "teams", "contact_messages",
    "matches_tickets", "gate_reports", "lineups_starting", "newsletters_rels", "subscribers",
    "articles_rels", "articles_corrections", "quiz_payouts", "quizzes", "events",
    "quiz_series_prizes", "quizzes_prizes", "quiz_attempts", "quizzes_questions",
    "jobs_responsibilities", "jobs_requirements", "articles_slug_history", "poll_votes",
    "quiz_challenges", "polls_questions", "squad_players", "newsletters_bottom_banners",
    "polls_questions_options", "lineups_substitutes", "ticker_settings_items", "quizzes_rels",
    "quiz_attempts_answers", "quizzes_questions_options", "quiz_questions", "quiz_feedback",
    "quiz_challenges_rels", "quiz_questions_options"
]

def main():
    # Deduplicate list just in case
    unique_tables = list(set(TABLES_TO_EXPORT))
    success_count = 0
    
    print("Connecting to Supabase Database...")
    try:
        conn = psycopg2.connect(DB_URL)
        cur = conn.cursor()
    except Exception as e:
        print(f"❌ Connection failed: {e}")
        return

    for idx, table in enumerate(unique_tables, 1):
        print(f"[{idx}/{len(unique_tables)}] Exporting {table}...")
        file_path = os.path.join(OUTPUT_FOLDER, f"{table}.csv")
        
        try:
            # Safely fetch columns and rows from public schema
            cur.execute(f'SELECT * FROM public."{table}"')
            
            # Fetch all column headers
            colnames = [desc[0] for desc in cur.description]
            
            # Write out locally line by line using native csv library
            with open(file_path, 'w', newline='', encoding='utf-8') as f:
                writer = csv.writer(f)
                writer.writerow(colnames)  # Write header
                writer.writerows(cur.fetchall())  # Write all data rows
                
            success_count += 1
        except Exception as e:
            print(f"❌ Failed to export {table}. Error: {e}")
            # Reset connection state in case transaction aborted
            conn.rollback()

    cur.close()
    conn.close()
    print(f"\n All set! Successfully exported {success_count} tables to the '{OUTPUT_FOLDER}' directory.")

if __name__ == "__main__":
    main()
