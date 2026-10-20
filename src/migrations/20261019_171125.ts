import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE IF NOT EXISTS "users" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"role" varchar DEFAULT 'reader' NOT NULL,
  	"bio" varchar,
  	"avatar_id" integer,
  	"twitter" varchar,
  	"linkedin" varchar,
  	"facebook" varchar,
  	"bluesky" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"email" varchar NOT NULL,
  	"reset_password_token" varchar,
  	"reset_password_expiration" timestamp(3) with time zone,
  	"salt" varchar,
  	"hash" varchar,
  	"_verified" boolean,
  	"_verificationtoken" varchar,
  	"login_attempts" numeric DEFAULT 0,
  	"lock_until" timestamp(3) with time zone
  );
  
  CREATE TABLE IF NOT EXISTS "media" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"alt" varchar NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"url" varchar,
  	"thumbnail_u_r_l" varchar,
  	"filename" varchar,
  	"mime_type" varchar,
  	"filesize" numeric,
  	"width" numeric,
  	"height" numeric,
  	"focal_x" numeric,
  	"focal_y" numeric
  );
  
  CREATE TABLE IF NOT EXISTS "categories" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"slug" varchar NOT NULL,
  	"parent_id" integer,
  	"show_in_menu" boolean DEFAULT true,
  	"menu_order" numeric DEFAULT 0,
  	"show_livescore" boolean DEFAULT false,
  	"kind" varchar DEFAULT 'topic',
  	"quiz_only" boolean DEFAULT false,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE IF NOT EXISTS "categories_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"categories_id" integer
  );
  
  CREATE TABLE IF NOT EXISTS "articles_slug_history" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"slug" varchar
  );
  
  CREATE TABLE IF NOT EXISTS "articles_sources" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar NOT NULL,
  	"url" varchar
  );
  
  CREATE TABLE IF NOT EXISTS "articles_corrections" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"date" timestamp(3) with time zone NOT NULL,
  	"note" varchar NOT NULL
  );
  
  CREATE TABLE IF NOT EXISTS "articles" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"custom_slug" varchar,
  	"slug" varchar,
  	"subtitle" varchar,
  	"type" varchar DEFAULT 'news' NOT NULL,
  	"status" varchar DEFAULT 'draft' NOT NULL,
  	"published_at" timestamp(3) with time zone,
  	"author_id" integer NOT NULL,
  	"category_id" integer NOT NULL,
  	"hero_image_id" integer,
  	"image_credit" varchar,
  	"excerpt" varchar,
  	"content" jsonb NOT NULL,
  	"is_editors_pick" boolean DEFAULT false,
  	"is_data_story_of_week" boolean DEFAULT false,
  	"is_premium" boolean DEFAULT false,
  	"is_live" boolean DEFAULT false,
  	"views" numeric DEFAULT 0,
  	"sponsor_name" varchar,
  	"sponsor_logo_id" integer,
  	"sponsor_url" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE IF NOT EXISTS "articles_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"categories_id" integer,
  	"tags_id" integer,
  	"visuals_id" integer
  );
  
  CREATE TABLE IF NOT EXISTS "ads" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"slot" varchar NOT NULL,
  	"image_id" integer NOT NULL,
  	"url" varchar NOT NULL,
  	"alt" varchar,
  	"active" boolean DEFAULT true,
  	"start_date" timestamp(3) with time zone,
  	"end_date" timestamp(3) with time zone,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE IF NOT EXISTS "match_events" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"match_id" integer NOT NULL,
  	"type" varchar DEFAULT 'goal' NOT NULL,
  	"team" varchar NOT NULL,
  	"player" varchar NOT NULL,
  	"player_ref_id" integer,
  	"minute" numeric,
  	"competition_id" integer,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE IF NOT EXISTS "stadiums" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"location" varchar NOT NULL,
  	"county" varchar NOT NULL,
  	"map_url" varchar,
  	"active" boolean DEFAULT true,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE IF NOT EXISTS "ticket_platforms" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"website" varchar,
  	"active" boolean DEFAULT true,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE IF NOT EXISTS "jersey_brands" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"website" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE IF NOT EXISTS "jerseys" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"club" varchar NOT NULL,
  	"kit" varchar,
  	"season" varchar,
  	"image_id" integer NOT NULL,
  	"brand_id" integer NOT NULL,
  	"replica_price" numeric,
  	"fan_price" numeric,
  	"kids_price" numeric,
  	"buy_url" varchar,
  	"active" boolean DEFAULT true,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE IF NOT EXISTS "offers" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"text" varchar NOT NULL,
  	"url" varchar,
  	"active" boolean DEFAULT true,
  	"expires_at" timestamp(3) with time zone,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE IF NOT EXISTS "subscribers" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"email" varchar NOT NULL,
  	"frequency" varchar DEFAULT 'weekly',
  	"status" varchar DEFAULT 'active',
  	"source" varchar DEFAULT 'form',
  	"token" varchar,
  	"unsubscribed_at" timestamp(3) with time zone,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE IF NOT EXISTS "comments" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"article_id" integer NOT NULL,
  	"user_id" integer NOT NULL,
  	"body" varchar NOT NULL,
  	"status" varchar DEFAULT 'approved',
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE IF NOT EXISTS "newsletters_events" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"date" varchar,
  	"url" varchar
  );
  
  CREATE TABLE IF NOT EXISTS "newsletters_jobs" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"company" varchar,
  	"url" varchar
  );
  
  CREATE TABLE IF NOT EXISTS "newsletters_bottom_banners" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"image_id" integer NOT NULL,
  	"url" varchar NOT NULL,
  	"alt" varchar
  );
  
  CREATE TABLE IF NOT EXISTS "newsletters" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"subject" varchar NOT NULL,
  	"preheader" varchar,
  	"intro" varchar,
  	"header_image_id" integer,
  	"sponsor_name" varchar,
  	"sponsor_logo_id" integer,
  	"sponsor_url" varchar,
  	"big_story_id" integer,
  	"mid_banner_image_id" integer,
  	"mid_banner_url" varchar,
  	"sponsored_story_id" integer,
  	"data_story_id" integer,
  	"data_chart_image_id" integer,
  	"audience" varchar DEFAULT 'weekly' NOT NULL,
  	"status" varchar DEFAULT 'draft' NOT NULL,
  	"scheduled_for" timestamp(3) with time zone,
  	"test_email" varchar,
  	"send_test" boolean DEFAULT false,
  	"sent_at" timestamp(3) with time zone,
  	"sent_count" numeric,
  	"failed_count" numeric,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE IF NOT EXISTS "newsletters_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"articles_id" integer
  );
  
  CREATE TABLE IF NOT EXISTS "sports" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"slug" varchar NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE IF NOT EXISTS "competitions" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"sport_id" integer NOT NULL,
  	"country" varchar,
  	"source" varchar DEFAULT 'manual',
  	"api_league_id" numeric,
  	"api_season" numeric,
  	"points_win" numeric DEFAULT 3,
  	"points_draw" numeric DEFAULT 1,
  	"active" boolean DEFAULT true,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE IF NOT EXISTS "matches_tickets" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"tier" varchar,
  	"custom_name" varchar,
  	"price" numeric
  );
  
  CREATE TABLE IF NOT EXISTS "matches_events" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"type" varchar DEFAULT 'goal' NOT NULL,
  	"team" varchar NOT NULL,
  	"player_ref_id" integer,
  	"player" varchar,
  	"minute" numeric
  );
  
  CREATE TABLE IF NOT EXISTS "matches_officials" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"role" varchar NOT NULL,
  	"person_id" integer NOT NULL
  );
  
  CREATE TABLE IF NOT EXISTS "matches" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"status" varchar DEFAULT 'scheduled' NOT NULL,
  	"home_score" numeric,
  	"away_score" numeric,
  	"minute" varchar,
  	"lock_score" boolean DEFAULT false,
  	"events_synced" boolean DEFAULT false,
  	"hidden" boolean DEFAULT false,
  	"api_fixture_id" numeric,
  	"competition_id" integer NOT NULL,
  	"group" varchar,
  	"round" varchar,
  	"home" varchar NOT NULL,
  	"away" varchar NOT NULL,
  	"kickoff" timestamp(3) with time zone NOT NULL,
  	"note" varchar,
  	"venue" varchar,
  	"free_entry" boolean DEFAULT false,
  	"stadium_id" integer,
  	"vvip_price" numeric,
  	"vvip_sold" numeric,
  	"vvip_attended" numeric,
  	"vip_price" numeric,
  	"vip_sold" numeric,
  	"vip_attended" numeric,
  	"regular_price" numeric,
  	"regular_sold" numeric,
  	"regular_attended" numeric,
  	"total_tickets_sold" numeric,
  	"total_attendance" numeric,
  	"sale_channel" varchar,
  	"ticket_platform_id" integer,
  	"ticket_url" varchar,
  	"gate_collection" numeric,
  	"gate_note" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE IF NOT EXISTS "fetch_windows_days" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" varchar,
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE IF NOT EXISTS "fetch_windows" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"label" varchar NOT NULL,
  	"repeat" varchar DEFAULT 'once' NOT NULL,
  	"date" varchar,
  	"start_time" varchar DEFAULT '12:00' NOT NULL,
  	"end_time" varchar DEFAULT '22:00' NOT NULL,
  	"interval_minutes" numeric DEFAULT 10 NOT NULL,
  	"estimated_calls" numeric,
  	"active" boolean DEFAULT true,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE IF NOT EXISTS "live_entries" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"article_id" integer NOT NULL,
  	"kind" varchar DEFAULT 'update',
  	"body" varchar NOT NULL,
  	"image_id" integer,
  	"youtube_url" varchar,
  	"pinned" boolean DEFAULT false,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE IF NOT EXISTS "gate_reports" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"club" varchar NOT NULL,
  	"competition_id" integer,
  	"level" varchar,
  	"season" varchar DEFAULT '2026/27' NOT NULL,
  	"date" timestamp(3) with time zone NOT NULL,
  	"opponent" varchar NOT NULL,
  	"amount_input" varchar,
  	"amount" numeric NOT NULL,
  	"match_id" integer,
  	"home_away" varchar,
  	"kickoff_time" varchar,
  	"stadium_id" integer,
  	"vvip_price" numeric,
  	"vvip_sold" numeric,
  	"vvip_attended" numeric,
  	"vip_price" numeric,
  	"vip_sold" numeric,
  	"vip_attended" numeric,
  	"regular_price" numeric,
  	"regular_sold" numeric,
  	"regular_attended" numeric,
  	"total_tickets_sold" numeric,
  	"total_attendance" numeric,
  	"sale_channel" varchar,
  	"ticket_platform_id" integer,
  	"ticket_url" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE IF NOT EXISTS "visuals_points" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"lat" numeric,
  	"lng" numeric,
  	"value" numeric,
  	"description" varchar
  );
  
  CREATE TABLE IF NOT EXISTS "visuals_timeline" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"date" varchar,
  	"title" varchar,
  	"body" varchar,
  	"image_id" integer
  );
  
  CREATE TABLE IF NOT EXISTS "visuals" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"past_category_id" integer,
  	"kind" varchar DEFAULT 'chart' NOT NULL,
  	"chart_type" varchar DEFAULT 'line',
  	"chart_data" varchar,
  	"x_label" varchar,
  	"y_label" varchar,
  	"value_label" varchar,
  	"embed_url" varchar,
  	"embed_height" numeric DEFAULT 450,
  	"alt_text" varchar,
  	"caption" varchar,
  	"source" varchar,
  	"source_url" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE IF NOT EXISTS "page_views" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"pvid" varchar NOT NULL,
  	"session" varchar NOT NULL,
  	"path" varchar NOT NULL,
  	"title" varchar,
  	"article_id" numeric,
  	"category" varchar,
  	"type" varchar,
  	"source" varchar,
  	"device" varchar,
  	"max_scroll" numeric DEFAULT 0,
  	"seconds" numeric DEFAULT 0,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE IF NOT EXISTS "tags" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"slug" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE IF NOT EXISTS "startup_niches" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"slug" varchar,
  	"order" numeric DEFAULT 0,
  	"active" boolean DEFAULT true,
  	"description" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE IF NOT EXISTS "startup_raises_investors" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"amount" numeric,
  	"lead" boolean DEFAULT false
  );
  
  CREATE TABLE IF NOT EXISTS "startup_raises" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"startup" varchar NOT NULL,
  	"niche_id" integer NOT NULL,
  	"date" timestamp(3) with time zone NOT NULL,
  	"amount" numeric NOT NULL,
  	"round" varchar DEFAULT 'seed' NOT NULL,
  	"source_label" varchar NOT NULL,
  	"source_url" varchar,
  	"country" varchar,
  	"website" varchar,
  	"notes" varchar,
  	"hidden" boolean DEFAULT false,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE IF NOT EXISTS "quiz_orgs" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"slug" varchar,
  	"logo_id" integer,
  	"about" varchar,
  	"website" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE IF NOT EXISTS "quiz_orgs_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"users_id" integer
  );
  
  CREATE TABLE IF NOT EXISTS "quiz_series_prizes" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"period" varchar DEFAULT 'overall' NOT NULL,
  	"place" numeric DEFAULT 1 NOT NULL,
  	"amount_kes" numeric,
  	"gift" varchar
  );
  
  CREATE TABLE IF NOT EXISTS "quiz_series" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"slug" varchar,
  	"description" varchar,
  	"organisation_id" integer,
  	"owner_id" integer,
  	"ended" boolean DEFAULT false,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE IF NOT EXISTS "quizzes_questions_options" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"text" varchar
  );
  
  CREATE TABLE IF NOT EXISTS "quizzes_questions" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"prompt" varchar NOT NULL,
  	"type" varchar DEFAULT 'choice',
  	"correct_option" numeric,
  	"accepted_answers" varchar,
  	"category_id" integer,
  	"explanation" varchar,
  	"source_label" varchar,
  	"source_url" varchar
  );
  
  CREATE TABLE IF NOT EXISTS "quizzes_prizes" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"period" varchar DEFAULT 'overall' NOT NULL,
  	"place" numeric DEFAULT 1 NOT NULL,
  	"amount_kes" numeric,
  	"gift" varchar
  );
  
  CREATE TABLE IF NOT EXISTS "quizzes" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"slug" varchar,
  	"description" varchar,
  	"hero_image_id" integer,
  	"topic" varchar,
  	"category_id" integer,
  	"theme_id" integer,
  	"source" varchar DEFAULT 'manual' NOT NULL,
  	"status" varchar DEFAULT 'draft' NOT NULL,
  	"visibility" varchar DEFAULT 'public' NOT NULL,
  	"owner_id" integer,
  	"organisation_id" integer,
  	"series_id" integer,
  	"play_limit" varchar DEFAULT 'once',
  	"timer_enabled" boolean DEFAULT false,
  	"seconds_per_question" numeric DEFAULT 40,
  	"generated_from" varchar,
  	"attribution" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE IF NOT EXISTS "quizzes_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"categories_id" integer
  );
  
  CREATE TABLE IF NOT EXISTS "quiz_players" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"user_id" integer NOT NULL,
  	"first_name" varchar NOT NULL,
  	"last_name" varchar NOT NULL,
  	"username" varchar NOT NULL,
  	"username_lower" varchar,
  	"phone" varchar NOT NULL,
  	"phone_verified" boolean DEFAULT false,
  	"phone_code_hash" varchar,
  	"phone_code_expires" timestamp(3) with time zone,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE IF NOT EXISTS "quiz_attempts_answers" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"index" numeric,
  	"answer" varchar,
  	"correct" boolean,
  	"ms" numeric,
  	"points" numeric,
  	"timed_out" boolean
  );
  
  CREATE TABLE IF NOT EXISTS "quiz_attempts" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"quiz_id" integer NOT NULL,
  	"series_id" integer,
  	"player_id" integer NOT NULL,
  	"challenge_id" integer,
  	"status" varchar DEFAULT 'in_progress',
  	"current_index" numeric DEFAULT 0,
  	"question_sent_at" timestamp(3) with time zone,
  	"score" numeric DEFAULT 0,
  	"total_ms" numeric DEFAULT 0,
  	"started_at" timestamp(3) with time zone,
  	"finished_at" timestamp(3) with time zone,
  	"day" varchar,
  	"week" varchar,
  	"month" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE IF NOT EXISTS "quiz_groups" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"owner_id" integer NOT NULL,
  	"invite_code" varchar NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE IF NOT EXISTS "quiz_groups_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"quiz_players_id" integer
  );
  
  CREATE TABLE IF NOT EXISTS "quiz_challenges" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"quiz_id" integer NOT NULL,
  	"created_by_id" integer NOT NULL,
  	"join_code" varchar NOT NULL,
  	"status" varchar DEFAULT 'open',
  	"stake_kes" numeric,
  	"stake_note" varchar,
  	"winner_group_id" integer,
  	"settled" boolean DEFAULT false,
  	"settled_note" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE IF NOT EXISTS "quiz_challenges_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"quiz_groups_id" integer
  );
  
  CREATE TABLE IF NOT EXISTS "quiz_payouts" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"quiz_id" integer,
  	"series_id" integer,
  	"scope_title" varchar,
  	"period" varchar NOT NULL,
  	"period_key" varchar NOT NULL,
  	"place" numeric NOT NULL,
  	"player_id" integer NOT NULL,
  	"amount_kes" numeric,
  	"gift" varchar,
  	"status" varchar DEFAULT 'pending',
  	"paid_at" timestamp(3) with time zone,
  	"paid_by_id" integer,
  	"method" varchar,
  	"reference" varchar,
  	"note" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE IF NOT EXISTS "quiz_themes" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"slug" varchar,
  	"description" varchar,
  	"order" numeric DEFAULT 0,
  	"active" boolean DEFAULT true,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE IF NOT EXISTS "quiz_questions_options" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"text" varchar NOT NULL
  );
  
  CREATE TABLE IF NOT EXISTS "quiz_questions" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"hash" varchar NOT NULL,
  	"prompt" varchar NOT NULL,
  	"type" varchar DEFAULT 'choice',
  	"correct_option" numeric,
  	"accepted_answers" varchar,
  	"explanation" varchar,
  	"source_label" varchar,
  	"source_url" varchar,
  	"quiz_id" integer,
  	"status" varchar DEFAULT 'active',
  	"flag_count" numeric DEFAULT 0,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE IF NOT EXISTS "quiz_questions_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"categories_id" integer
  );
  
  CREATE TABLE IF NOT EXISTS "quiz_feedback" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"quiz_id" integer NOT NULL,
  	"question_index" numeric NOT NULL,
  	"prompt" varchar,
  	"reason" varchar,
  	"note" varchar,
  	"player_id" integer NOT NULL,
  	"status" varchar DEFAULT 'open',
  	"response" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE IF NOT EXISTS "job_niches" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"slug" varchar,
  	"sector" varchar DEFAULT 'tech' NOT NULL,
  	"order" numeric DEFAULT 0,
  	"active" boolean DEFAULT true,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE IF NOT EXISTS "jobs_responsibilities" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"text" varchar NOT NULL
  );
  
  CREATE TABLE IF NOT EXISTS "jobs_requirements" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"text" varchar NOT NULL
  );
  
  CREATE TABLE IF NOT EXISTS "jobs" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"slug" varchar,
  	"company_name" varchar NOT NULL,
  	"company_logo_id" integer,
  	"company_url" varchar,
  	"niche_id" integer NOT NULL,
  	"work_mode" varchar DEFAULT 'onsite' NOT NULL,
  	"city" varchar,
  	"country" varchar,
  	"remote_region" varchar,
  	"timezone_note" varchar,
  	"level" varchar DEFAULT 'mid' NOT NULL,
  	"employment" varchar DEFAULT 'full-time' NOT NULL,
  	"pay_min" numeric,
  	"pay_max" numeric,
  	"pay_currency" varchar DEFAULT 'KES',
  	"pay_period" varchar DEFAULT 'month',
  	"pay_band" varchar,
  	"overview" varchar NOT NULL,
  	"apply_url" varchar,
  	"apply_email" varchar,
  	"closes_at" timestamp(3) with time zone,
  	"posted_at" timestamp(3) with time zone,
  	"status" varchar DEFAULT 'draft' NOT NULL,
  	"featured" boolean DEFAULT false,
  	"owner_id" integer,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE IF NOT EXISTS "events" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"slug" varchar,
  	"type" varchar DEFAULT 'conference' NOT NULL,
  	"focus" varchar DEFAULT 'tech' NOT NULL,
  	"format" varchar DEFAULT 'in-person' NOT NULL,
  	"description" varchar NOT NULL,
  	"image_id" integer,
  	"starts_at" timestamp(3) with time zone NOT NULL,
  	"ends_at" timestamp(3) with time zone,
  	"venue" varchar,
  	"city" varchar,
  	"address" varchar,
  	"map_url" varchar,
  	"country" varchar DEFAULT 'Kenya',
  	"online_url" varchar,
  	"is_free" boolean DEFAULT false,
  	"price_from" numeric,
  	"price_currency" varchar DEFAULT 'KES',
  	"ticket_url" varchar,
  	"organiser" varchar NOT NULL,
  	"organiser_url" varchar,
  	"status" varchar DEFAULT 'draft' NOT NULL,
  	"owner_id" integer,
  	"pinned_until" timestamp(3) with time zone,
  	"banner_until" timestamp(3) with time zone,
  	"ticker_until" timestamp(3) with time zone,
  	"ticker_text" varchar,
  	"payment_note" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE IF NOT EXISTS "polls_questions_options" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"key" varchar,
  	"text" varchar
  );
  
  CREATE TABLE IF NOT EXISTS "polls_questions" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"key" varchar,
  	"prompt" varchar NOT NULL,
  	"type" varchar DEFAULT 'choice' NOT NULL,
  	"multi" boolean DEFAULT false,
  	"max_choices" numeric,
  	"hidden_answers" varchar,
  	"merges" varchar
  );
  
  CREATE TABLE IF NOT EXISTS "polls" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"slug" varchar,
  	"description" varchar,
  	"topic" varchar,
  	"hero_image_id" integer,
  	"login_required" boolean DEFAULT true,
  	"results_visibility" varchar DEFAULT 'after-vote',
  	"opens_at" timestamp(3) with time zone,
  	"closes_at" timestamp(3) with time zone,
  	"organisation_id" integer,
  	"owner_id" integer,
  	"status" varchar DEFAULT 'draft' NOT NULL,
  	"ballots" numeric DEFAULT 0,
  	"pinned_until" timestamp(3) with time zone,
  	"payment_note" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE IF NOT EXISTS "poll_votes" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"poll_id" integer NOT NULL,
  	"question_key" varchar NOT NULL,
  	"option_key" varchar,
  	"answer" varchar,
  	"answer_norm" varchar,
  	"voter" varchar NOT NULL,
  	"vote_key" varchar NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE IF NOT EXISTS "past_categories" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"slug" varchar,
  	"order" numeric DEFAULT 0,
  	"active" boolean DEFAULT true,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE IF NOT EXISTS "notification_prefs" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"user_id" integer NOT NULL,
  	"events" boolean DEFAULT false,
  	"quizzes" boolean DEFAULT false,
  	"matches" boolean DEFAULT false,
  	"raises" boolean DEFAULT false,
  	"data_updates" boolean DEFAULT false,
  	"followed_teams" varchar,
  	"last_sent_at" timestamp(3) with time zone,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE IF NOT EXISTS "contact_messages" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"subject" varchar NOT NULL,
  	"subject_other" varchar,
  	"message" varchar NOT NULL,
  	"name" varchar NOT NULL,
  	"email" varchar NOT NULL,
  	"phone" varchar NOT NULL,
  	"user_id" integer,
  	"status" varchar DEFAULT 'new',
  	"note" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE IF NOT EXISTS "teams" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"short_name" varchar,
  	"country" varchar,
  	"logo_id" integer,
  	"api_team_id" numeric,
  	"owner_id" integer,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE IF NOT EXISTS "squad_players" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"team_id" integer NOT NULL,
  	"shirt_number" numeric,
  	"position" varchar,
  	"api_player_id" numeric,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE IF NOT EXISTS "lineups_starting" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"player_id" integer NOT NULL
  );
  
  CREATE TABLE IF NOT EXISTS "lineups_substitutes" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"player_id" integer NOT NULL
  );
  
  CREATE TABLE IF NOT EXISTS "lineups" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"match_id" integer NOT NULL,
  	"side" varchar NOT NULL,
  	"formation" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE IF NOT EXISTS "referees" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"county" varchar,
  	"active" boolean DEFAULT true,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE IF NOT EXISTS "payload_locked_documents" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"global_slug" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE IF NOT EXISTS "payload_locked_documents_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"users_id" integer,
  	"media_id" integer,
  	"categories_id" integer,
  	"articles_id" integer,
  	"ads_id" integer,
  	"match_events_id" integer,
  	"stadiums_id" integer,
  	"ticket_platforms_id" integer,
  	"jersey_brands_id" integer,
  	"jerseys_id" integer,
  	"offers_id" integer,
  	"subscribers_id" integer,
  	"comments_id" integer,
  	"newsletters_id" integer,
  	"sports_id" integer,
  	"competitions_id" integer,
  	"matches_id" integer,
  	"fetch_windows_id" integer,
  	"live_entries_id" integer,
  	"gate_reports_id" integer,
  	"visuals_id" integer,
  	"page_views_id" integer,
  	"tags_id" integer,
  	"startup_niches_id" integer,
  	"startup_raises_id" integer,
  	"quiz_orgs_id" integer,
  	"quiz_series_id" integer,
  	"quizzes_id" integer,
  	"quiz_players_id" integer,
  	"quiz_attempts_id" integer,
  	"quiz_groups_id" integer,
  	"quiz_challenges_id" integer,
  	"quiz_payouts_id" integer,
  	"quiz_themes_id" integer,
  	"quiz_questions_id" integer,
  	"quiz_feedback_id" integer,
  	"job_niches_id" integer,
  	"jobs_id" integer,
  	"events_id" integer,
  	"polls_id" integer,
  	"poll_votes_id" integer,
  	"past_categories_id" integer,
  	"notification_prefs_id" integer,
  	"contact_messages_id" integer,
  	"teams_id" integer,
  	"squad_players_id" integer,
  	"lineups_id" integer,
  	"referees_id" integer
  );
  
  CREATE TABLE IF NOT EXISTS "payload_preferences" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"key" varchar,
  	"value" jsonb,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE IF NOT EXISTS "payload_preferences_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"users_id" integer
  );
  
  CREATE TABLE IF NOT EXISTS "payload_migrations" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar,
  	"batch" numeric,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE IF NOT EXISTS "livescore_settings" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"enabled" boolean DEFAULT true,
  	"daily_limit" numeric DEFAULT 90,
  	"usage_date" varchar,
  	"usage_count" numeric,
  	"last_fetch_at" timestamp(3) with time zone,
  	"last_result" varchar,
  	"plan_blocked_date" varchar,
  	"plan_block_reason" varchar,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE IF NOT EXISTS "analytics_settings" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"first_party_enabled" boolean DEFAULT true,
  	"exclude_staff" boolean DEFAULT true,
  	"retention_days" numeric DEFAULT 180,
  	"require_consent" boolean DEFAULT true,
  	"ga4_id" varchar,
  	"plausible_domain" varchar,
  	"clarity_id" varchar,
  	"meta_pixel_id" varchar,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE IF NOT EXISTS "ticker_settings_items" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"active" boolean DEFAULT true,
  	"kind" varchar DEFAULT 'breaking' NOT NULL,
  	"article_id" integer,
  	"text" varchar,
  	"url" varchar,
  	"starts_at" timestamp(3) with time zone,
  	"ends_at" timestamp(3) with time zone
  );
  
  CREATE TABLE IF NOT EXISTS "ticker_settings" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"enabled" boolean DEFAULT false,
  	"style" varchar DEFAULT 'brand',
  	"speed" varchar DEFAULT 'normal',
  	"dismissible" boolean DEFAULT true,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  DO $$ BEGIN
   ALTER TABLE "users" ADD CONSTRAINT "users_avatar_id_media_id_fk" FOREIGN KEY ("avatar_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "categories" ADD CONSTRAINT "categories_parent_id_categories_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."categories"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "categories_rels" ADD CONSTRAINT "categories_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."categories"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "categories_rels" ADD CONSTRAINT "categories_rels_categories_fk" FOREIGN KEY ("categories_id") REFERENCES "public"."categories"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "articles_slug_history" ADD CONSTRAINT "articles_slug_history_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."articles"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "articles_sources" ADD CONSTRAINT "articles_sources_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."articles"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "articles_corrections" ADD CONSTRAINT "articles_corrections_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."articles"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "articles" ADD CONSTRAINT "articles_author_id_users_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "articles" ADD CONSTRAINT "articles_category_id_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "articles" ADD CONSTRAINT "articles_hero_image_id_media_id_fk" FOREIGN KEY ("hero_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "articles" ADD CONSTRAINT "articles_sponsor_logo_id_media_id_fk" FOREIGN KEY ("sponsor_logo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "articles_rels" ADD CONSTRAINT "articles_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."articles"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "articles_rels" ADD CONSTRAINT "articles_rels_categories_fk" FOREIGN KEY ("categories_id") REFERENCES "public"."categories"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "articles_rels" ADD CONSTRAINT "articles_rels_tags_fk" FOREIGN KEY ("tags_id") REFERENCES "public"."tags"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "articles_rels" ADD CONSTRAINT "articles_rels_visuals_fk" FOREIGN KEY ("visuals_id") REFERENCES "public"."visuals"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "ads" ADD CONSTRAINT "ads_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "match_events" ADD CONSTRAINT "match_events_match_id_matches_id_fk" FOREIGN KEY ("match_id") REFERENCES "public"."matches"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "match_events" ADD CONSTRAINT "match_events_player_ref_id_squad_players_id_fk" FOREIGN KEY ("player_ref_id") REFERENCES "public"."squad_players"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "match_events" ADD CONSTRAINT "match_events_competition_id_competitions_id_fk" FOREIGN KEY ("competition_id") REFERENCES "public"."competitions"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "jerseys" ADD CONSTRAINT "jerseys_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "jerseys" ADD CONSTRAINT "jerseys_brand_id_jersey_brands_id_fk" FOREIGN KEY ("brand_id") REFERENCES "public"."jersey_brands"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "comments" ADD CONSTRAINT "comments_article_id_articles_id_fk" FOREIGN KEY ("article_id") REFERENCES "public"."articles"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "comments" ADD CONSTRAINT "comments_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "newsletters_events" ADD CONSTRAINT "newsletters_events_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."newsletters"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "newsletters_jobs" ADD CONSTRAINT "newsletters_jobs_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."newsletters"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "newsletters_bottom_banners" ADD CONSTRAINT "newsletters_bottom_banners_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "newsletters_bottom_banners" ADD CONSTRAINT "newsletters_bottom_banners_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."newsletters"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "newsletters" ADD CONSTRAINT "newsletters_header_image_id_media_id_fk" FOREIGN KEY ("header_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "newsletters" ADD CONSTRAINT "newsletters_sponsor_logo_id_media_id_fk" FOREIGN KEY ("sponsor_logo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "newsletters" ADD CONSTRAINT "newsletters_big_story_id_articles_id_fk" FOREIGN KEY ("big_story_id") REFERENCES "public"."articles"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "newsletters" ADD CONSTRAINT "newsletters_mid_banner_image_id_media_id_fk" FOREIGN KEY ("mid_banner_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "newsletters" ADD CONSTRAINT "newsletters_sponsored_story_id_articles_id_fk" FOREIGN KEY ("sponsored_story_id") REFERENCES "public"."articles"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "newsletters" ADD CONSTRAINT "newsletters_data_story_id_articles_id_fk" FOREIGN KEY ("data_story_id") REFERENCES "public"."articles"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "newsletters" ADD CONSTRAINT "newsletters_data_chart_image_id_media_id_fk" FOREIGN KEY ("data_chart_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "newsletters_rels" ADD CONSTRAINT "newsletters_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."newsletters"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "newsletters_rels" ADD CONSTRAINT "newsletters_rels_articles_fk" FOREIGN KEY ("articles_id") REFERENCES "public"."articles"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "competitions" ADD CONSTRAINT "competitions_sport_id_sports_id_fk" FOREIGN KEY ("sport_id") REFERENCES "public"."sports"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "matches_tickets" ADD CONSTRAINT "matches_tickets_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."matches"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "matches_events" ADD CONSTRAINT "matches_events_player_ref_id_squad_players_id_fk" FOREIGN KEY ("player_ref_id") REFERENCES "public"."squad_players"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "matches_events" ADD CONSTRAINT "matches_events_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."matches"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "matches_officials" ADD CONSTRAINT "matches_officials_person_id_referees_id_fk" FOREIGN KEY ("person_id") REFERENCES "public"."referees"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "matches_officials" ADD CONSTRAINT "matches_officials_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."matches"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "matches" ADD CONSTRAINT "matches_competition_id_competitions_id_fk" FOREIGN KEY ("competition_id") REFERENCES "public"."competitions"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "matches" ADD CONSTRAINT "matches_stadium_id_stadiums_id_fk" FOREIGN KEY ("stadium_id") REFERENCES "public"."stadiums"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "matches" ADD CONSTRAINT "matches_ticket_platform_id_ticket_platforms_id_fk" FOREIGN KEY ("ticket_platform_id") REFERENCES "public"."ticket_platforms"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "fetch_windows_days" ADD CONSTRAINT "fetch_windows_days_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."fetch_windows"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "live_entries" ADD CONSTRAINT "live_entries_article_id_articles_id_fk" FOREIGN KEY ("article_id") REFERENCES "public"."articles"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "live_entries" ADD CONSTRAINT "live_entries_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "gate_reports" ADD CONSTRAINT "gate_reports_competition_id_competitions_id_fk" FOREIGN KEY ("competition_id") REFERENCES "public"."competitions"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "gate_reports" ADD CONSTRAINT "gate_reports_match_id_matches_id_fk" FOREIGN KEY ("match_id") REFERENCES "public"."matches"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "gate_reports" ADD CONSTRAINT "gate_reports_stadium_id_stadiums_id_fk" FOREIGN KEY ("stadium_id") REFERENCES "public"."stadiums"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "gate_reports" ADD CONSTRAINT "gate_reports_ticket_platform_id_ticket_platforms_id_fk" FOREIGN KEY ("ticket_platform_id") REFERENCES "public"."ticket_platforms"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "visuals_points" ADD CONSTRAINT "visuals_points_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."visuals"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "visuals_timeline" ADD CONSTRAINT "visuals_timeline_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "visuals_timeline" ADD CONSTRAINT "visuals_timeline_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."visuals"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "visuals" ADD CONSTRAINT "visuals_past_category_id_past_categories_id_fk" FOREIGN KEY ("past_category_id") REFERENCES "public"."past_categories"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "startup_raises_investors" ADD CONSTRAINT "startup_raises_investors_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."startup_raises"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "startup_raises" ADD CONSTRAINT "startup_raises_niche_id_startup_niches_id_fk" FOREIGN KEY ("niche_id") REFERENCES "public"."startup_niches"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "quiz_orgs" ADD CONSTRAINT "quiz_orgs_logo_id_media_id_fk" FOREIGN KEY ("logo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "quiz_orgs_rels" ADD CONSTRAINT "quiz_orgs_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."quiz_orgs"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "quiz_orgs_rels" ADD CONSTRAINT "quiz_orgs_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "quiz_series_prizes" ADD CONSTRAINT "quiz_series_prizes_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."quiz_series"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "quiz_series" ADD CONSTRAINT "quiz_series_organisation_id_quiz_orgs_id_fk" FOREIGN KEY ("organisation_id") REFERENCES "public"."quiz_orgs"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "quiz_series" ADD CONSTRAINT "quiz_series_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "quizzes_questions_options" ADD CONSTRAINT "quizzes_questions_options_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."quizzes_questions"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "quizzes_questions" ADD CONSTRAINT "quizzes_questions_category_id_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "quizzes_questions" ADD CONSTRAINT "quizzes_questions_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."quizzes"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "quizzes_prizes" ADD CONSTRAINT "quizzes_prizes_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."quizzes"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "quizzes" ADD CONSTRAINT "quizzes_hero_image_id_media_id_fk" FOREIGN KEY ("hero_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "quizzes" ADD CONSTRAINT "quizzes_category_id_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "quizzes" ADD CONSTRAINT "quizzes_theme_id_quiz_themes_id_fk" FOREIGN KEY ("theme_id") REFERENCES "public"."quiz_themes"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "quizzes" ADD CONSTRAINT "quizzes_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "quizzes" ADD CONSTRAINT "quizzes_organisation_id_quiz_orgs_id_fk" FOREIGN KEY ("organisation_id") REFERENCES "public"."quiz_orgs"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "quizzes" ADD CONSTRAINT "quizzes_series_id_quiz_series_id_fk" FOREIGN KEY ("series_id") REFERENCES "public"."quiz_series"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "quizzes_rels" ADD CONSTRAINT "quizzes_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."quizzes"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "quizzes_rels" ADD CONSTRAINT "quizzes_rels_categories_fk" FOREIGN KEY ("categories_id") REFERENCES "public"."categories"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "quiz_players" ADD CONSTRAINT "quiz_players_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "quiz_attempts_answers" ADD CONSTRAINT "quiz_attempts_answers_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."quiz_attempts"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "quiz_attempts" ADD CONSTRAINT "quiz_attempts_quiz_id_quizzes_id_fk" FOREIGN KEY ("quiz_id") REFERENCES "public"."quizzes"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "quiz_attempts" ADD CONSTRAINT "quiz_attempts_series_id_quiz_series_id_fk" FOREIGN KEY ("series_id") REFERENCES "public"."quiz_series"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "quiz_attempts" ADD CONSTRAINT "quiz_attempts_player_id_quiz_players_id_fk" FOREIGN KEY ("player_id") REFERENCES "public"."quiz_players"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "quiz_attempts" ADD CONSTRAINT "quiz_attempts_challenge_id_quiz_challenges_id_fk" FOREIGN KEY ("challenge_id") REFERENCES "public"."quiz_challenges"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "quiz_groups" ADD CONSTRAINT "quiz_groups_owner_id_quiz_players_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."quiz_players"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "quiz_groups_rels" ADD CONSTRAINT "quiz_groups_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."quiz_groups"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "quiz_groups_rels" ADD CONSTRAINT "quiz_groups_rels_quiz_players_fk" FOREIGN KEY ("quiz_players_id") REFERENCES "public"."quiz_players"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "quiz_challenges" ADD CONSTRAINT "quiz_challenges_quiz_id_quizzes_id_fk" FOREIGN KEY ("quiz_id") REFERENCES "public"."quizzes"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "quiz_challenges" ADD CONSTRAINT "quiz_challenges_created_by_id_quiz_players_id_fk" FOREIGN KEY ("created_by_id") REFERENCES "public"."quiz_players"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "quiz_challenges" ADD CONSTRAINT "quiz_challenges_winner_group_id_quiz_groups_id_fk" FOREIGN KEY ("winner_group_id") REFERENCES "public"."quiz_groups"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "quiz_challenges_rels" ADD CONSTRAINT "quiz_challenges_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."quiz_challenges"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "quiz_challenges_rels" ADD CONSTRAINT "quiz_challenges_rels_quiz_groups_fk" FOREIGN KEY ("quiz_groups_id") REFERENCES "public"."quiz_groups"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "quiz_payouts" ADD CONSTRAINT "quiz_payouts_quiz_id_quizzes_id_fk" FOREIGN KEY ("quiz_id") REFERENCES "public"."quizzes"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "quiz_payouts" ADD CONSTRAINT "quiz_payouts_series_id_quiz_series_id_fk" FOREIGN KEY ("series_id") REFERENCES "public"."quiz_series"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "quiz_payouts" ADD CONSTRAINT "quiz_payouts_player_id_quiz_players_id_fk" FOREIGN KEY ("player_id") REFERENCES "public"."quiz_players"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "quiz_payouts" ADD CONSTRAINT "quiz_payouts_paid_by_id_users_id_fk" FOREIGN KEY ("paid_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "quiz_questions_options" ADD CONSTRAINT "quiz_questions_options_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."quiz_questions"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "quiz_questions" ADD CONSTRAINT "quiz_questions_quiz_id_quizzes_id_fk" FOREIGN KEY ("quiz_id") REFERENCES "public"."quizzes"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "quiz_questions_rels" ADD CONSTRAINT "quiz_questions_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."quiz_questions"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "quiz_questions_rels" ADD CONSTRAINT "quiz_questions_rels_categories_fk" FOREIGN KEY ("categories_id") REFERENCES "public"."categories"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "quiz_feedback" ADD CONSTRAINT "quiz_feedback_quiz_id_quizzes_id_fk" FOREIGN KEY ("quiz_id") REFERENCES "public"."quizzes"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "quiz_feedback" ADD CONSTRAINT "quiz_feedback_player_id_quiz_players_id_fk" FOREIGN KEY ("player_id") REFERENCES "public"."quiz_players"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "jobs_responsibilities" ADD CONSTRAINT "jobs_responsibilities_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."jobs"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "jobs_requirements" ADD CONSTRAINT "jobs_requirements_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."jobs"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "jobs" ADD CONSTRAINT "jobs_company_logo_id_media_id_fk" FOREIGN KEY ("company_logo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "jobs" ADD CONSTRAINT "jobs_niche_id_job_niches_id_fk" FOREIGN KEY ("niche_id") REFERENCES "public"."job_niches"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "jobs" ADD CONSTRAINT "jobs_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "events" ADD CONSTRAINT "events_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "events" ADD CONSTRAINT "events_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "polls_questions_options" ADD CONSTRAINT "polls_questions_options_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."polls_questions"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "polls_questions" ADD CONSTRAINT "polls_questions_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."polls"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "polls" ADD CONSTRAINT "polls_hero_image_id_media_id_fk" FOREIGN KEY ("hero_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "polls" ADD CONSTRAINT "polls_organisation_id_quiz_orgs_id_fk" FOREIGN KEY ("organisation_id") REFERENCES "public"."quiz_orgs"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "polls" ADD CONSTRAINT "polls_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "poll_votes" ADD CONSTRAINT "poll_votes_poll_id_polls_id_fk" FOREIGN KEY ("poll_id") REFERENCES "public"."polls"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "notification_prefs" ADD CONSTRAINT "notification_prefs_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "contact_messages" ADD CONSTRAINT "contact_messages_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "teams" ADD CONSTRAINT "teams_logo_id_media_id_fk" FOREIGN KEY ("logo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "teams" ADD CONSTRAINT "teams_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "squad_players" ADD CONSTRAINT "squad_players_team_id_teams_id_fk" FOREIGN KEY ("team_id") REFERENCES "public"."teams"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "lineups_starting" ADD CONSTRAINT "lineups_starting_player_id_squad_players_id_fk" FOREIGN KEY ("player_id") REFERENCES "public"."squad_players"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "lineups_starting" ADD CONSTRAINT "lineups_starting_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."lineups"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "lineups_substitutes" ADD CONSTRAINT "lineups_substitutes_player_id_squad_players_id_fk" FOREIGN KEY ("player_id") REFERENCES "public"."squad_players"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "lineups_substitutes" ADD CONSTRAINT "lineups_substitutes_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."lineups"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "lineups" ADD CONSTRAINT "lineups_match_id_matches_id_fk" FOREIGN KEY ("match_id") REFERENCES "public"."matches"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."payload_locked_documents"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_media_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_categories_fk" FOREIGN KEY ("categories_id") REFERENCES "public"."categories"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_articles_fk" FOREIGN KEY ("articles_id") REFERENCES "public"."articles"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_ads_fk" FOREIGN KEY ("ads_id") REFERENCES "public"."ads"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_match_events_fk" FOREIGN KEY ("match_events_id") REFERENCES "public"."match_events"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_stadiums_fk" FOREIGN KEY ("stadiums_id") REFERENCES "public"."stadiums"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_ticket_platforms_fk" FOREIGN KEY ("ticket_platforms_id") REFERENCES "public"."ticket_platforms"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_jersey_brands_fk" FOREIGN KEY ("jersey_brands_id") REFERENCES "public"."jersey_brands"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_jerseys_fk" FOREIGN KEY ("jerseys_id") REFERENCES "public"."jerseys"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_offers_fk" FOREIGN KEY ("offers_id") REFERENCES "public"."offers"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_subscribers_fk" FOREIGN KEY ("subscribers_id") REFERENCES "public"."subscribers"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_comments_fk" FOREIGN KEY ("comments_id") REFERENCES "public"."comments"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_newsletters_fk" FOREIGN KEY ("newsletters_id") REFERENCES "public"."newsletters"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_sports_fk" FOREIGN KEY ("sports_id") REFERENCES "public"."sports"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_competitions_fk" FOREIGN KEY ("competitions_id") REFERENCES "public"."competitions"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_matches_fk" FOREIGN KEY ("matches_id") REFERENCES "public"."matches"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_fetch_windows_fk" FOREIGN KEY ("fetch_windows_id") REFERENCES "public"."fetch_windows"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_live_entries_fk" FOREIGN KEY ("live_entries_id") REFERENCES "public"."live_entries"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_gate_reports_fk" FOREIGN KEY ("gate_reports_id") REFERENCES "public"."gate_reports"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_visuals_fk" FOREIGN KEY ("visuals_id") REFERENCES "public"."visuals"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_page_views_fk" FOREIGN KEY ("page_views_id") REFERENCES "public"."page_views"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_tags_fk" FOREIGN KEY ("tags_id") REFERENCES "public"."tags"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_startup_niches_fk" FOREIGN KEY ("startup_niches_id") REFERENCES "public"."startup_niches"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_startup_raises_fk" FOREIGN KEY ("startup_raises_id") REFERENCES "public"."startup_raises"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_quiz_orgs_fk" FOREIGN KEY ("quiz_orgs_id") REFERENCES "public"."quiz_orgs"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_quiz_series_fk" FOREIGN KEY ("quiz_series_id") REFERENCES "public"."quiz_series"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_quizzes_fk" FOREIGN KEY ("quizzes_id") REFERENCES "public"."quizzes"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_quiz_players_fk" FOREIGN KEY ("quiz_players_id") REFERENCES "public"."quiz_players"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_quiz_attempts_fk" FOREIGN KEY ("quiz_attempts_id") REFERENCES "public"."quiz_attempts"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_quiz_groups_fk" FOREIGN KEY ("quiz_groups_id") REFERENCES "public"."quiz_groups"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_quiz_challenges_fk" FOREIGN KEY ("quiz_challenges_id") REFERENCES "public"."quiz_challenges"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_quiz_payouts_fk" FOREIGN KEY ("quiz_payouts_id") REFERENCES "public"."quiz_payouts"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_quiz_themes_fk" FOREIGN KEY ("quiz_themes_id") REFERENCES "public"."quiz_themes"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_quiz_questions_fk" FOREIGN KEY ("quiz_questions_id") REFERENCES "public"."quiz_questions"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_quiz_feedback_fk" FOREIGN KEY ("quiz_feedback_id") REFERENCES "public"."quiz_feedback"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_job_niches_fk" FOREIGN KEY ("job_niches_id") REFERENCES "public"."job_niches"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_jobs_fk" FOREIGN KEY ("jobs_id") REFERENCES "public"."jobs"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_events_fk" FOREIGN KEY ("events_id") REFERENCES "public"."events"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_polls_fk" FOREIGN KEY ("polls_id") REFERENCES "public"."polls"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_poll_votes_fk" FOREIGN KEY ("poll_votes_id") REFERENCES "public"."poll_votes"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_past_categories_fk" FOREIGN KEY ("past_categories_id") REFERENCES "public"."past_categories"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_notification_prefs_fk" FOREIGN KEY ("notification_prefs_id") REFERENCES "public"."notification_prefs"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_contact_messages_fk" FOREIGN KEY ("contact_messages_id") REFERENCES "public"."contact_messages"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_teams_fk" FOREIGN KEY ("teams_id") REFERENCES "public"."teams"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_squad_players_fk" FOREIGN KEY ("squad_players_id") REFERENCES "public"."squad_players"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_lineups_fk" FOREIGN KEY ("lineups_id") REFERENCES "public"."lineups"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_referees_fk" FOREIGN KEY ("referees_id") REFERENCES "public"."referees"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "payload_preferences_rels" ADD CONSTRAINT "payload_preferences_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."payload_preferences"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "payload_preferences_rels" ADD CONSTRAINT "payload_preferences_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "ticker_settings_items" ADD CONSTRAINT "ticker_settings_items_article_id_articles_id_fk" FOREIGN KEY ("article_id") REFERENCES "public"."articles"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  DO $$ BEGIN
   ALTER TABLE "ticker_settings_items" ADD CONSTRAINT "ticker_settings_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."ticker_settings"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  
  CREATE INDEX IF NOT EXISTS "users_avatar_idx" ON "users" USING btree ("avatar_id");
  CREATE INDEX IF NOT EXISTS "users_updated_at_idx" ON "users" USING btree ("updated_at");
  CREATE INDEX IF NOT EXISTS "users_created_at_idx" ON "users" USING btree ("created_at");
  CREATE UNIQUE INDEX IF NOT EXISTS "users_email_idx" ON "users" USING btree ("email");
  CREATE INDEX IF NOT EXISTS "media_updated_at_idx" ON "media" USING btree ("updated_at");
  CREATE INDEX IF NOT EXISTS "media_created_at_idx" ON "media" USING btree ("created_at");
  CREATE UNIQUE INDEX IF NOT EXISTS "media_filename_idx" ON "media" USING btree ("filename");
  CREATE UNIQUE INDEX IF NOT EXISTS "categories_slug_idx" ON "categories" USING btree ("slug");
  CREATE INDEX IF NOT EXISTS "categories_parent_idx" ON "categories" USING btree ("parent_id");
  CREATE INDEX IF NOT EXISTS "categories_updated_at_idx" ON "categories" USING btree ("updated_at");
  CREATE INDEX IF NOT EXISTS "categories_created_at_idx" ON "categories" USING btree ("created_at");
  CREATE INDEX IF NOT EXISTS "categories_rels_order_idx" ON "categories_rels" USING btree ("order");
  CREATE INDEX IF NOT EXISTS "categories_rels_parent_idx" ON "categories_rels" USING btree ("parent_id");
  CREATE INDEX IF NOT EXISTS "categories_rels_path_idx" ON "categories_rels" USING btree ("path");
  CREATE INDEX IF NOT EXISTS "categories_rels_categories_id_idx" ON "categories_rels" USING btree ("categories_id");
  CREATE INDEX IF NOT EXISTS "articles_slug_history_order_idx" ON "articles_slug_history" USING btree ("_order");
  CREATE INDEX IF NOT EXISTS "articles_slug_history_parent_id_idx" ON "articles_slug_history" USING btree ("_parent_id");
  CREATE INDEX IF NOT EXISTS "articles_slug_history_slug_idx" ON "articles_slug_history" USING btree ("slug");
  CREATE INDEX IF NOT EXISTS "articles_sources_order_idx" ON "articles_sources" USING btree ("_order");
  CREATE INDEX IF NOT EXISTS "articles_sources_parent_id_idx" ON "articles_sources" USING btree ("_parent_id");
  CREATE INDEX IF NOT EXISTS "articles_corrections_order_idx" ON "articles_corrections" USING btree ("_order");
  CREATE INDEX IF NOT EXISTS "articles_corrections_parent_id_idx" ON "articles_corrections" USING btree ("_parent_id");
  CREATE UNIQUE INDEX IF NOT EXISTS "articles_slug_idx" ON "articles" USING btree ("slug");
  CREATE INDEX IF NOT EXISTS "articles_author_idx" ON "articles" USING btree ("author_id");
  CREATE INDEX IF NOT EXISTS "articles_category_idx" ON "articles" USING btree ("category_id");
  CREATE INDEX IF NOT EXISTS "articles_hero_image_idx" ON "articles" USING btree ("hero_image_id");
  CREATE INDEX IF NOT EXISTS "articles_sponsor_sponsor_logo_idx" ON "articles" USING btree ("sponsor_logo_id");
  CREATE INDEX IF NOT EXISTS "articles_updated_at_idx" ON "articles" USING btree ("updated_at");
  CREATE INDEX IF NOT EXISTS "articles_created_at_idx" ON "articles" USING btree ("created_at");
  CREATE INDEX IF NOT EXISTS "articles_rels_order_idx" ON "articles_rels" USING btree ("order");
  CREATE INDEX IF NOT EXISTS "articles_rels_parent_idx" ON "articles_rels" USING btree ("parent_id");
  CREATE INDEX IF NOT EXISTS "articles_rels_path_idx" ON "articles_rels" USING btree ("path");
  CREATE INDEX IF NOT EXISTS "articles_rels_categories_id_idx" ON "articles_rels" USING btree ("categories_id");
  CREATE INDEX IF NOT EXISTS "articles_rels_tags_id_idx" ON "articles_rels" USING btree ("tags_id");
  CREATE INDEX IF NOT EXISTS "articles_rels_visuals_id_idx" ON "articles_rels" USING btree ("visuals_id");
  CREATE INDEX IF NOT EXISTS "ads_image_idx" ON "ads" USING btree ("image_id");
  CREATE INDEX IF NOT EXISTS "ads_updated_at_idx" ON "ads" USING btree ("updated_at");
  CREATE INDEX IF NOT EXISTS "ads_created_at_idx" ON "ads" USING btree ("created_at");
  CREATE INDEX IF NOT EXISTS "match_events_match_idx" ON "match_events" USING btree ("match_id");
  CREATE INDEX IF NOT EXISTS "match_events_player_ref_idx" ON "match_events" USING btree ("player_ref_id");
  CREATE INDEX IF NOT EXISTS "match_events_competition_idx" ON "match_events" USING btree ("competition_id");
  CREATE INDEX IF NOT EXISTS "match_events_updated_at_idx" ON "match_events" USING btree ("updated_at");
  CREATE INDEX IF NOT EXISTS "match_events_created_at_idx" ON "match_events" USING btree ("created_at");
  CREATE UNIQUE INDEX IF NOT EXISTS "stadiums_name_idx" ON "stadiums" USING btree ("name");
  CREATE INDEX IF NOT EXISTS "stadiums_updated_at_idx" ON "stadiums" USING btree ("updated_at");
  CREATE INDEX IF NOT EXISTS "stadiums_created_at_idx" ON "stadiums" USING btree ("created_at");
  CREATE UNIQUE INDEX IF NOT EXISTS "ticket_platforms_name_idx" ON "ticket_platforms" USING btree ("name");
  CREATE INDEX IF NOT EXISTS "ticket_platforms_updated_at_idx" ON "ticket_platforms" USING btree ("updated_at");
  CREATE INDEX IF NOT EXISTS "ticket_platforms_created_at_idx" ON "ticket_platforms" USING btree ("created_at");
  CREATE UNIQUE INDEX IF NOT EXISTS "jersey_brands_name_idx" ON "jersey_brands" USING btree ("name");
  CREATE INDEX IF NOT EXISTS "jersey_brands_updated_at_idx" ON "jersey_brands" USING btree ("updated_at");
  CREATE INDEX IF NOT EXISTS "jersey_brands_created_at_idx" ON "jersey_brands" USING btree ("created_at");
  CREATE INDEX IF NOT EXISTS "jerseys_club_idx" ON "jerseys" USING btree ("club");
  CREATE INDEX IF NOT EXISTS "jerseys_image_idx" ON "jerseys" USING btree ("image_id");
  CREATE INDEX IF NOT EXISTS "jerseys_brand_idx" ON "jerseys" USING btree ("brand_id");
  CREATE INDEX IF NOT EXISTS "jerseys_updated_at_idx" ON "jerseys" USING btree ("updated_at");
  CREATE INDEX IF NOT EXISTS "jerseys_created_at_idx" ON "jerseys" USING btree ("created_at");
  CREATE INDEX IF NOT EXISTS "offers_updated_at_idx" ON "offers" USING btree ("updated_at");
  CREATE INDEX IF NOT EXISTS "offers_created_at_idx" ON "offers" USING btree ("created_at");
  CREATE UNIQUE INDEX IF NOT EXISTS "subscribers_email_idx" ON "subscribers" USING btree ("email");
  CREATE UNIQUE INDEX IF NOT EXISTS "subscribers_token_idx" ON "subscribers" USING btree ("token");
  CREATE INDEX IF NOT EXISTS "subscribers_updated_at_idx" ON "subscribers" USING btree ("updated_at");
  CREATE INDEX IF NOT EXISTS "subscribers_created_at_idx" ON "subscribers" USING btree ("created_at");
  CREATE INDEX IF NOT EXISTS "comments_article_idx" ON "comments" USING btree ("article_id");
  CREATE INDEX IF NOT EXISTS "comments_user_idx" ON "comments" USING btree ("user_id");
  CREATE INDEX IF NOT EXISTS "comments_updated_at_idx" ON "comments" USING btree ("updated_at");
  CREATE INDEX IF NOT EXISTS "comments_created_at_idx" ON "comments" USING btree ("created_at");
  CREATE INDEX IF NOT EXISTS "newsletters_events_order_idx" ON "newsletters_events" USING btree ("_order");
  CREATE INDEX IF NOT EXISTS "newsletters_events_parent_id_idx" ON "newsletters_events" USING btree ("_parent_id");
  CREATE INDEX IF NOT EXISTS "newsletters_jobs_order_idx" ON "newsletters_jobs" USING btree ("_order");
  CREATE INDEX IF NOT EXISTS "newsletters_jobs_parent_id_idx" ON "newsletters_jobs" USING btree ("_parent_id");
  CREATE INDEX IF NOT EXISTS "newsletters_bottom_banners_order_idx" ON "newsletters_bottom_banners" USING btree ("_order");
  CREATE INDEX IF NOT EXISTS "newsletters_bottom_banners_parent_id_idx" ON "newsletters_bottom_banners" USING btree ("_parent_id");
  CREATE INDEX IF NOT EXISTS "newsletters_bottom_banners_image_idx" ON "newsletters_bottom_banners" USING btree ("image_id");
  CREATE INDEX IF NOT EXISTS "newsletters_header_image_idx" ON "newsletters" USING btree ("header_image_id");
  CREATE INDEX IF NOT EXISTS "newsletters_sponsor_logo_idx" ON "newsletters" USING btree ("sponsor_logo_id");
  CREATE INDEX IF NOT EXISTS "newsletters_big_story_idx" ON "newsletters" USING btree ("big_story_id");
  CREATE INDEX IF NOT EXISTS "newsletters_mid_banner_image_idx" ON "newsletters" USING btree ("mid_banner_image_id");
  CREATE INDEX IF NOT EXISTS "newsletters_sponsored_story_idx" ON "newsletters" USING btree ("sponsored_story_id");
  CREATE INDEX IF NOT EXISTS "newsletters_data_story_idx" ON "newsletters" USING btree ("data_story_id");
  CREATE INDEX IF NOT EXISTS "newsletters_data_chart_image_idx" ON "newsletters" USING btree ("data_chart_image_id");
  CREATE INDEX IF NOT EXISTS "newsletters_updated_at_idx" ON "newsletters" USING btree ("updated_at");
  CREATE INDEX IF NOT EXISTS "newsletters_created_at_idx" ON "newsletters" USING btree ("created_at");
  CREATE INDEX IF NOT EXISTS "newsletters_rels_order_idx" ON "newsletters_rels" USING btree ("order");
  CREATE INDEX IF NOT EXISTS "newsletters_rels_parent_idx" ON "newsletters_rels" USING btree ("parent_id");
  CREATE INDEX IF NOT EXISTS "newsletters_rels_path_idx" ON "newsletters_rels" USING btree ("path");
  CREATE INDEX IF NOT EXISTS "newsletters_rels_articles_id_idx" ON "newsletters_rels" USING btree ("articles_id");
  CREATE UNIQUE INDEX IF NOT EXISTS "sports_slug_idx" ON "sports" USING btree ("slug");
  CREATE INDEX IF NOT EXISTS "sports_updated_at_idx" ON "sports" USING btree ("updated_at");
  CREATE INDEX IF NOT EXISTS "sports_created_at_idx" ON "sports" USING btree ("created_at");
  CREATE INDEX IF NOT EXISTS "competitions_sport_idx" ON "competitions" USING btree ("sport_id");
  CREATE INDEX IF NOT EXISTS "competitions_updated_at_idx" ON "competitions" USING btree ("updated_at");
  CREATE INDEX IF NOT EXISTS "competitions_created_at_idx" ON "competitions" USING btree ("created_at");
  CREATE INDEX IF NOT EXISTS "matches_tickets_order_idx" ON "matches_tickets" USING btree ("_order");
  CREATE INDEX IF NOT EXISTS "matches_tickets_parent_id_idx" ON "matches_tickets" USING btree ("_parent_id");
  CREATE INDEX IF NOT EXISTS "matches_events_order_idx" ON "matches_events" USING btree ("_order");
  CREATE INDEX IF NOT EXISTS "matches_events_parent_id_idx" ON "matches_events" USING btree ("_parent_id");
  CREATE INDEX IF NOT EXISTS "matches_events_player_ref_idx" ON "matches_events" USING btree ("player_ref_id");
  CREATE INDEX IF NOT EXISTS "matches_officials_order_idx" ON "matches_officials" USING btree ("_order");
  CREATE INDEX IF NOT EXISTS "matches_officials_parent_id_idx" ON "matches_officials" USING btree ("_parent_id");
  CREATE INDEX IF NOT EXISTS "matches_officials_person_idx" ON "matches_officials" USING btree ("person_id");
  CREATE UNIQUE INDEX IF NOT EXISTS "matches_api_fixture_id_idx" ON "matches" USING btree ("api_fixture_id");
  CREATE INDEX IF NOT EXISTS "matches_competition_idx" ON "matches" USING btree ("competition_id");
  CREATE INDEX IF NOT EXISTS "matches_stadium_idx" ON "matches" USING btree ("stadium_id");
  CREATE INDEX IF NOT EXISTS "matches_ticket_platform_idx" ON "matches" USING btree ("ticket_platform_id");
  CREATE INDEX IF NOT EXISTS "matches_updated_at_idx" ON "matches" USING btree ("updated_at");
  CREATE INDEX IF NOT EXISTS "matches_created_at_idx" ON "matches" USING btree ("created_at");
  CREATE INDEX IF NOT EXISTS "fetch_windows_days_order_idx" ON "fetch_windows_days" USING btree ("order");
  CREATE INDEX IF NOT EXISTS "fetch_windows_days_parent_idx" ON "fetch_windows_days" USING btree ("parent_id");
  CREATE INDEX IF NOT EXISTS "fetch_windows_updated_at_idx" ON "fetch_windows" USING btree ("updated_at");
  CREATE INDEX IF NOT EXISTS "fetch_windows_created_at_idx" ON "fetch_windows" USING btree ("created_at");
  CREATE INDEX IF NOT EXISTS "live_entries_article_idx" ON "live_entries" USING btree ("article_id");
  CREATE INDEX IF NOT EXISTS "live_entries_image_idx" ON "live_entries" USING btree ("image_id");
  CREATE INDEX IF NOT EXISTS "live_entries_updated_at_idx" ON "live_entries" USING btree ("updated_at");
  CREATE INDEX IF NOT EXISTS "live_entries_created_at_idx" ON "live_entries" USING btree ("created_at");
  CREATE INDEX IF NOT EXISTS "gate_reports_club_idx" ON "gate_reports" USING btree ("club");
  CREATE INDEX IF NOT EXISTS "gate_reports_competition_idx" ON "gate_reports" USING btree ("competition_id");
  CREATE INDEX IF NOT EXISTS "gate_reports_level_idx" ON "gate_reports" USING btree ("level");
  CREATE INDEX IF NOT EXISTS "gate_reports_season_idx" ON "gate_reports" USING btree ("season");
  CREATE INDEX IF NOT EXISTS "gate_reports_match_idx" ON "gate_reports" USING btree ("match_id");
  CREATE INDEX IF NOT EXISTS "gate_reports_stadium_idx" ON "gate_reports" USING btree ("stadium_id");
  CREATE INDEX IF NOT EXISTS "gate_reports_ticket_platform_idx" ON "gate_reports" USING btree ("ticket_platform_id");
  CREATE INDEX IF NOT EXISTS "gate_reports_updated_at_idx" ON "gate_reports" USING btree ("updated_at");
  CREATE INDEX IF NOT EXISTS "gate_reports_created_at_idx" ON "gate_reports" USING btree ("created_at");
  CREATE INDEX IF NOT EXISTS "visuals_points_order_idx" ON "visuals_points" USING btree ("_order");
  CREATE INDEX IF NOT EXISTS "visuals_points_parent_id_idx" ON "visuals_points" USING btree ("_parent_id");
  CREATE INDEX IF NOT EXISTS "visuals_timeline_order_idx" ON "visuals_timeline" USING btree ("_order");
  CREATE INDEX IF NOT EXISTS "visuals_timeline_parent_id_idx" ON "visuals_timeline" USING btree ("_parent_id");
  CREATE INDEX IF NOT EXISTS "visuals_timeline_image_idx" ON "visuals_timeline" USING btree ("image_id");
  CREATE INDEX IF NOT EXISTS "visuals_past_category_idx" ON "visuals" USING btree ("past_category_id");
  CREATE INDEX IF NOT EXISTS "visuals_updated_at_idx" ON "visuals" USING btree ("updated_at");
  CREATE INDEX IF NOT EXISTS "visuals_created_at_idx" ON "visuals" USING btree ("created_at");
  CREATE UNIQUE INDEX IF NOT EXISTS "page_views_pvid_idx" ON "page_views" USING btree ("pvid");
  CREATE INDEX IF NOT EXISTS "page_views_session_idx" ON "page_views" USING btree ("session");
  CREATE INDEX IF NOT EXISTS "page_views_path_idx" ON "page_views" USING btree ("path");
  CREATE INDEX IF NOT EXISTS "page_views_article_id_idx" ON "page_views" USING btree ("article_id");
  CREATE INDEX IF NOT EXISTS "page_views_updated_at_idx" ON "page_views" USING btree ("updated_at");
  CREATE INDEX IF NOT EXISTS "page_views_created_at_idx" ON "page_views" USING btree ("created_at");
  CREATE UNIQUE INDEX IF NOT EXISTS "tags_title_idx" ON "tags" USING btree ("title");
  CREATE UNIQUE INDEX IF NOT EXISTS "tags_slug_idx" ON "tags" USING btree ("slug");
  CREATE INDEX IF NOT EXISTS "tags_updated_at_idx" ON "tags" USING btree ("updated_at");
  CREATE INDEX IF NOT EXISTS "tags_created_at_idx" ON "tags" USING btree ("created_at");
  CREATE UNIQUE INDEX IF NOT EXISTS "startup_niches_title_idx" ON "startup_niches" USING btree ("title");
  CREATE UNIQUE INDEX IF NOT EXISTS "startup_niches_slug_idx" ON "startup_niches" USING btree ("slug");
  CREATE INDEX IF NOT EXISTS "startup_niches_updated_at_idx" ON "startup_niches" USING btree ("updated_at");
  CREATE INDEX IF NOT EXISTS "startup_niches_created_at_idx" ON "startup_niches" USING btree ("created_at");
  CREATE INDEX IF NOT EXISTS "startup_raises_investors_order_idx" ON "startup_raises_investors" USING btree ("_order");
  CREATE INDEX IF NOT EXISTS "startup_raises_investors_parent_id_idx" ON "startup_raises_investors" USING btree ("_parent_id");
  CREATE INDEX IF NOT EXISTS "startup_raises_startup_idx" ON "startup_raises" USING btree ("startup");
  CREATE INDEX IF NOT EXISTS "startup_raises_niche_idx" ON "startup_raises" USING btree ("niche_id");
  CREATE INDEX IF NOT EXISTS "startup_raises_date_idx" ON "startup_raises" USING btree ("date");
  CREATE INDEX IF NOT EXISTS "startup_raises_updated_at_idx" ON "startup_raises" USING btree ("updated_at");
  CREATE INDEX IF NOT EXISTS "startup_raises_created_at_idx" ON "startup_raises" USING btree ("created_at");
  CREATE UNIQUE INDEX IF NOT EXISTS "quiz_orgs_name_idx" ON "quiz_orgs" USING btree ("name");
  CREATE UNIQUE INDEX IF NOT EXISTS "quiz_orgs_slug_idx" ON "quiz_orgs" USING btree ("slug");
  CREATE INDEX IF NOT EXISTS "quiz_orgs_logo_idx" ON "quiz_orgs" USING btree ("logo_id");
  CREATE INDEX IF NOT EXISTS "quiz_orgs_updated_at_idx" ON "quiz_orgs" USING btree ("updated_at");
  CREATE INDEX IF NOT EXISTS "quiz_orgs_created_at_idx" ON "quiz_orgs" USING btree ("created_at");
  CREATE INDEX IF NOT EXISTS "quiz_orgs_rels_order_idx" ON "quiz_orgs_rels" USING btree ("order");
  CREATE INDEX IF NOT EXISTS "quiz_orgs_rels_parent_idx" ON "quiz_orgs_rels" USING btree ("parent_id");
  CREATE INDEX IF NOT EXISTS "quiz_orgs_rels_path_idx" ON "quiz_orgs_rels" USING btree ("path");
  CREATE INDEX IF NOT EXISTS "quiz_orgs_rels_users_id_idx" ON "quiz_orgs_rels" USING btree ("users_id");
  CREATE INDEX IF NOT EXISTS "quiz_series_prizes_order_idx" ON "quiz_series_prizes" USING btree ("_order");
  CREATE INDEX IF NOT EXISTS "quiz_series_prizes_parent_id_idx" ON "quiz_series_prizes" USING btree ("_parent_id");
  CREATE UNIQUE INDEX IF NOT EXISTS "quiz_series_slug_idx" ON "quiz_series" USING btree ("slug");
  CREATE INDEX IF NOT EXISTS "quiz_series_organisation_idx" ON "quiz_series" USING btree ("organisation_id");
  CREATE INDEX IF NOT EXISTS "quiz_series_owner_idx" ON "quiz_series" USING btree ("owner_id");
  CREATE INDEX IF NOT EXISTS "quiz_series_updated_at_idx" ON "quiz_series" USING btree ("updated_at");
  CREATE INDEX IF NOT EXISTS "quiz_series_created_at_idx" ON "quiz_series" USING btree ("created_at");
  CREATE INDEX IF NOT EXISTS "quizzes_questions_options_order_idx" ON "quizzes_questions_options" USING btree ("_order");
  CREATE INDEX IF NOT EXISTS "quizzes_questions_options_parent_id_idx" ON "quizzes_questions_options" USING btree ("_parent_id");
  CREATE INDEX IF NOT EXISTS "quizzes_questions_order_idx" ON "quizzes_questions" USING btree ("_order");
  CREATE INDEX IF NOT EXISTS "quizzes_questions_parent_id_idx" ON "quizzes_questions" USING btree ("_parent_id");
  CREATE INDEX IF NOT EXISTS "quizzes_questions_category_idx" ON "quizzes_questions" USING btree ("category_id");
  CREATE INDEX IF NOT EXISTS "quizzes_prizes_order_idx" ON "quizzes_prizes" USING btree ("_order");
  CREATE INDEX IF NOT EXISTS "quizzes_prizes_parent_id_idx" ON "quizzes_prizes" USING btree ("_parent_id");
  CREATE UNIQUE INDEX IF NOT EXISTS "quizzes_slug_idx" ON "quizzes" USING btree ("slug");
  CREATE INDEX IF NOT EXISTS "quizzes_hero_image_idx" ON "quizzes" USING btree ("hero_image_id");
  CREATE INDEX IF NOT EXISTS "quizzes_topic_idx" ON "quizzes" USING btree ("topic");
  CREATE INDEX IF NOT EXISTS "quizzes_category_idx" ON "quizzes" USING btree ("category_id");
  CREATE INDEX IF NOT EXISTS "quizzes_theme_idx" ON "quizzes" USING btree ("theme_id");
  CREATE INDEX IF NOT EXISTS "quizzes_status_idx" ON "quizzes" USING btree ("status");
  CREATE INDEX IF NOT EXISTS "quizzes_owner_idx" ON "quizzes" USING btree ("owner_id");
  CREATE INDEX IF NOT EXISTS "quizzes_organisation_idx" ON "quizzes" USING btree ("organisation_id");
  CREATE INDEX IF NOT EXISTS "quizzes_series_idx" ON "quizzes" USING btree ("series_id");
  CREATE INDEX IF NOT EXISTS "quizzes_updated_at_idx" ON "quizzes" USING btree ("updated_at");
  CREATE INDEX IF NOT EXISTS "quizzes_created_at_idx" ON "quizzes" USING btree ("created_at");
  CREATE INDEX IF NOT EXISTS "quizzes_rels_order_idx" ON "quizzes_rels" USING btree ("order");
  CREATE INDEX IF NOT EXISTS "quizzes_rels_parent_idx" ON "quizzes_rels" USING btree ("parent_id");
  CREATE INDEX IF NOT EXISTS "quizzes_rels_path_idx" ON "quizzes_rels" USING btree ("path");
  CREATE INDEX IF NOT EXISTS "quizzes_rels_categories_id_idx" ON "quizzes_rels" USING btree ("categories_id");
  CREATE UNIQUE INDEX IF NOT EXISTS "quiz_players_user_idx" ON "quiz_players" USING btree ("user_id");
  CREATE UNIQUE INDEX IF NOT EXISTS "quiz_players_username_lower_idx" ON "quiz_players" USING btree ("username_lower");
  CREATE UNIQUE INDEX IF NOT EXISTS "quiz_players_phone_idx" ON "quiz_players" USING btree ("phone");
  CREATE INDEX IF NOT EXISTS "quiz_players_updated_at_idx" ON "quiz_players" USING btree ("updated_at");
  CREATE INDEX IF NOT EXISTS "quiz_players_created_at_idx" ON "quiz_players" USING btree ("created_at");
  CREATE INDEX IF NOT EXISTS "quiz_attempts_answers_order_idx" ON "quiz_attempts_answers" USING btree ("_order");
  CREATE INDEX IF NOT EXISTS "quiz_attempts_answers_parent_id_idx" ON "quiz_attempts_answers" USING btree ("_parent_id");
  CREATE INDEX IF NOT EXISTS "quiz_attempts_quiz_idx" ON "quiz_attempts" USING btree ("quiz_id");
  CREATE INDEX IF NOT EXISTS "quiz_attempts_series_idx" ON "quiz_attempts" USING btree ("series_id");
  CREATE INDEX IF NOT EXISTS "quiz_attempts_player_idx" ON "quiz_attempts" USING btree ("player_id");
  CREATE INDEX IF NOT EXISTS "quiz_attempts_challenge_idx" ON "quiz_attempts" USING btree ("challenge_id");
  CREATE INDEX IF NOT EXISTS "quiz_attempts_status_idx" ON "quiz_attempts" USING btree ("status");
  CREATE INDEX IF NOT EXISTS "quiz_attempts_day_idx" ON "quiz_attempts" USING btree ("day");
  CREATE INDEX IF NOT EXISTS "quiz_attempts_week_idx" ON "quiz_attempts" USING btree ("week");
  CREATE INDEX IF NOT EXISTS "quiz_attempts_month_idx" ON "quiz_attempts" USING btree ("month");
  CREATE INDEX IF NOT EXISTS "quiz_attempts_updated_at_idx" ON "quiz_attempts" USING btree ("updated_at");
  CREATE INDEX IF NOT EXISTS "quiz_attempts_created_at_idx" ON "quiz_attempts" USING btree ("created_at");
  CREATE INDEX IF NOT EXISTS "quiz_groups_owner_idx" ON "quiz_groups" USING btree ("owner_id");
  CREATE UNIQUE INDEX IF NOT EXISTS "quiz_groups_invite_code_idx" ON "quiz_groups" USING btree ("invite_code");
  CREATE INDEX IF NOT EXISTS "quiz_groups_updated_at_idx" ON "quiz_groups" USING btree ("updated_at");
  CREATE INDEX IF NOT EXISTS "quiz_groups_created_at_idx" ON "quiz_groups" USING btree ("created_at");
  CREATE INDEX IF NOT EXISTS "quiz_groups_rels_order_idx" ON "quiz_groups_rels" USING btree ("order");
  CREATE INDEX IF NOT EXISTS "quiz_groups_rels_parent_idx" ON "quiz_groups_rels" USING btree ("parent_id");
  CREATE INDEX IF NOT EXISTS "quiz_groups_rels_path_idx" ON "quiz_groups_rels" USING btree ("path");
  CREATE INDEX IF NOT EXISTS "quiz_groups_rels_quiz_players_id_idx" ON "quiz_groups_rels" USING btree ("quiz_players_id");
  CREATE INDEX IF NOT EXISTS "quiz_challenges_quiz_idx" ON "quiz_challenges" USING btree ("quiz_id");
  CREATE INDEX IF NOT EXISTS "quiz_challenges_created_by_idx" ON "quiz_challenges" USING btree ("created_by_id");
  CREATE UNIQUE INDEX IF NOT EXISTS "quiz_challenges_join_code_idx" ON "quiz_challenges" USING btree ("join_code");
  CREATE INDEX IF NOT EXISTS "quiz_challenges_winner_group_idx" ON "quiz_challenges" USING btree ("winner_group_id");
  CREATE INDEX IF NOT EXISTS "quiz_challenges_updated_at_idx" ON "quiz_challenges" USING btree ("updated_at");
  CREATE INDEX IF NOT EXISTS "quiz_challenges_created_at_idx" ON "quiz_challenges" USING btree ("created_at");
  CREATE INDEX IF NOT EXISTS "quiz_challenges_rels_order_idx" ON "quiz_challenges_rels" USING btree ("order");
  CREATE INDEX IF NOT EXISTS "quiz_challenges_rels_parent_idx" ON "quiz_challenges_rels" USING btree ("parent_id");
  CREATE INDEX IF NOT EXISTS "quiz_challenges_rels_path_idx" ON "quiz_challenges_rels" USING btree ("path");
  CREATE INDEX IF NOT EXISTS "quiz_challenges_rels_quiz_groups_id_idx" ON "quiz_challenges_rels" USING btree ("quiz_groups_id");
  CREATE INDEX IF NOT EXISTS "quiz_payouts_quiz_idx" ON "quiz_payouts" USING btree ("quiz_id");
  CREATE INDEX IF NOT EXISTS "quiz_payouts_series_idx" ON "quiz_payouts" USING btree ("series_id");
  CREATE INDEX IF NOT EXISTS "quiz_payouts_player_idx" ON "quiz_payouts" USING btree ("player_id");
  CREATE INDEX IF NOT EXISTS "quiz_payouts_status_idx" ON "quiz_payouts" USING btree ("status");
  CREATE INDEX IF NOT EXISTS "quiz_payouts_paid_by_idx" ON "quiz_payouts" USING btree ("paid_by_id");
  CREATE INDEX IF NOT EXISTS "quiz_payouts_updated_at_idx" ON "quiz_payouts" USING btree ("updated_at");
  CREATE INDEX IF NOT EXISTS "quiz_payouts_created_at_idx" ON "quiz_payouts" USING btree ("created_at");
  CREATE UNIQUE INDEX IF NOT EXISTS "quiz_themes_title_idx" ON "quiz_themes" USING btree ("title");
  CREATE UNIQUE INDEX IF NOT EXISTS "quiz_themes_slug_idx" ON "quiz_themes" USING btree ("slug");
  CREATE INDEX IF NOT EXISTS "quiz_themes_updated_at_idx" ON "quiz_themes" USING btree ("updated_at");
  CREATE INDEX IF NOT EXISTS "quiz_themes_created_at_idx" ON "quiz_themes" USING btree ("created_at");
  CREATE INDEX IF NOT EXISTS "quiz_questions_options_order_idx" ON "quiz_questions_options" USING btree ("_order");
  CREATE INDEX IF NOT EXISTS "quiz_questions_options_parent_id_idx" ON "quiz_questions_options" USING btree ("_parent_id");
  CREATE UNIQUE INDEX IF NOT EXISTS "quiz_questions_hash_idx" ON "quiz_questions" USING btree ("hash");
  CREATE INDEX IF NOT EXISTS "quiz_questions_quiz_idx" ON "quiz_questions" USING btree ("quiz_id");
  CREATE INDEX IF NOT EXISTS "quiz_questions_status_idx" ON "quiz_questions" USING btree ("status");
  CREATE INDEX IF NOT EXISTS "quiz_questions_updated_at_idx" ON "quiz_questions" USING btree ("updated_at");
  CREATE INDEX IF NOT EXISTS "quiz_questions_created_at_idx" ON "quiz_questions" USING btree ("created_at");
  CREATE INDEX IF NOT EXISTS "quiz_questions_rels_order_idx" ON "quiz_questions_rels" USING btree ("order");
  CREATE INDEX IF NOT EXISTS "quiz_questions_rels_parent_idx" ON "quiz_questions_rels" USING btree ("parent_id");
  CREATE INDEX IF NOT EXISTS "quiz_questions_rels_path_idx" ON "quiz_questions_rels" USING btree ("path");
  CREATE INDEX IF NOT EXISTS "quiz_questions_rels_categories_id_idx" ON "quiz_questions_rels" USING btree ("categories_id");
  CREATE INDEX IF NOT EXISTS "quiz_feedback_quiz_idx" ON "quiz_feedback" USING btree ("quiz_id");
  CREATE INDEX IF NOT EXISTS "quiz_feedback_player_idx" ON "quiz_feedback" USING btree ("player_id");
  CREATE INDEX IF NOT EXISTS "quiz_feedback_status_idx" ON "quiz_feedback" USING btree ("status");
  CREATE INDEX IF NOT EXISTS "quiz_feedback_updated_at_idx" ON "quiz_feedback" USING btree ("updated_at");
  CREATE INDEX IF NOT EXISTS "quiz_feedback_created_at_idx" ON "quiz_feedback" USING btree ("created_at");
  CREATE UNIQUE INDEX IF NOT EXISTS "job_niches_title_idx" ON "job_niches" USING btree ("title");
  CREATE UNIQUE INDEX IF NOT EXISTS "job_niches_slug_idx" ON "job_niches" USING btree ("slug");
  CREATE INDEX IF NOT EXISTS "job_niches_updated_at_idx" ON "job_niches" USING btree ("updated_at");
  CREATE INDEX IF NOT EXISTS "job_niches_created_at_idx" ON "job_niches" USING btree ("created_at");
  CREATE INDEX IF NOT EXISTS "jobs_responsibilities_order_idx" ON "jobs_responsibilities" USING btree ("_order");
  CREATE INDEX IF NOT EXISTS "jobs_responsibilities_parent_id_idx" ON "jobs_responsibilities" USING btree ("_parent_id");
  CREATE INDEX IF NOT EXISTS "jobs_requirements_order_idx" ON "jobs_requirements" USING btree ("_order");
  CREATE INDEX IF NOT EXISTS "jobs_requirements_parent_id_idx" ON "jobs_requirements" USING btree ("_parent_id");
  CREATE UNIQUE INDEX IF NOT EXISTS "jobs_slug_idx" ON "jobs" USING btree ("slug");
  CREATE INDEX IF NOT EXISTS "jobs_company_name_idx" ON "jobs" USING btree ("company_name");
  CREATE INDEX IF NOT EXISTS "jobs_company_logo_idx" ON "jobs" USING btree ("company_logo_id");
  CREATE INDEX IF NOT EXISTS "jobs_niche_idx" ON "jobs" USING btree ("niche_id");
  CREATE INDEX IF NOT EXISTS "jobs_work_mode_idx" ON "jobs" USING btree ("work_mode");
  CREATE INDEX IF NOT EXISTS "jobs_level_idx" ON "jobs" USING btree ("level");
  CREATE INDEX IF NOT EXISTS "jobs_pay_band_idx" ON "jobs" USING btree ("pay_band");
  CREATE INDEX IF NOT EXISTS "jobs_status_idx" ON "jobs" USING btree ("status");
  CREATE INDEX IF NOT EXISTS "jobs_owner_idx" ON "jobs" USING btree ("owner_id");
  CREATE INDEX IF NOT EXISTS "jobs_updated_at_idx" ON "jobs" USING btree ("updated_at");
  CREATE INDEX IF NOT EXISTS "jobs_created_at_idx" ON "jobs" USING btree ("created_at");
  CREATE UNIQUE INDEX IF NOT EXISTS "events_slug_idx" ON "events" USING btree ("slug");
  CREATE INDEX IF NOT EXISTS "events_type_idx" ON "events" USING btree ("type");
  CREATE INDEX IF NOT EXISTS "events_focus_idx" ON "events" USING btree ("focus");
  CREATE INDEX IF NOT EXISTS "events_format_idx" ON "events" USING btree ("format");
  CREATE INDEX IF NOT EXISTS "events_image_idx" ON "events" USING btree ("image_id");
  CREATE INDEX IF NOT EXISTS "events_starts_at_idx" ON "events" USING btree ("starts_at");
  CREATE INDEX IF NOT EXISTS "events_city_idx" ON "events" USING btree ("city");
  CREATE INDEX IF NOT EXISTS "events_is_free_idx" ON "events" USING btree ("is_free");
  CREATE INDEX IF NOT EXISTS "events_status_idx" ON "events" USING btree ("status");
  CREATE INDEX IF NOT EXISTS "events_owner_idx" ON "events" USING btree ("owner_id");
  CREATE INDEX IF NOT EXISTS "events_updated_at_idx" ON "events" USING btree ("updated_at");
  CREATE INDEX IF NOT EXISTS "events_created_at_idx" ON "events" USING btree ("created_at");
  CREATE INDEX IF NOT EXISTS "polls_questions_options_order_idx" ON "polls_questions_options" USING btree ("_order");
  CREATE INDEX IF NOT EXISTS "polls_questions_options_parent_id_idx" ON "polls_questions_options" USING btree ("_parent_id");
  CREATE INDEX IF NOT EXISTS "polls_questions_order_idx" ON "polls_questions" USING btree ("_order");
  CREATE INDEX IF NOT EXISTS "polls_questions_parent_id_idx" ON "polls_questions" USING btree ("_parent_id");
  CREATE UNIQUE INDEX IF NOT EXISTS "polls_slug_idx" ON "polls" USING btree ("slug");
  CREATE INDEX IF NOT EXISTS "polls_hero_image_idx" ON "polls" USING btree ("hero_image_id");
  CREATE INDEX IF NOT EXISTS "polls_organisation_idx" ON "polls" USING btree ("organisation_id");
  CREATE INDEX IF NOT EXISTS "polls_owner_idx" ON "polls" USING btree ("owner_id");
  CREATE INDEX IF NOT EXISTS "polls_status_idx" ON "polls" USING btree ("status");
  CREATE INDEX IF NOT EXISTS "polls_updated_at_idx" ON "polls" USING btree ("updated_at");
  CREATE INDEX IF NOT EXISTS "polls_created_at_idx" ON "polls" USING btree ("created_at");
  CREATE INDEX IF NOT EXISTS "poll_votes_poll_idx" ON "poll_votes" USING btree ("poll_id");
  CREATE INDEX IF NOT EXISTS "poll_votes_question_key_idx" ON "poll_votes" USING btree ("question_key");
  CREATE INDEX IF NOT EXISTS "poll_votes_voter_idx" ON "poll_votes" USING btree ("voter");
  CREATE UNIQUE INDEX IF NOT EXISTS "poll_votes_vote_key_idx" ON "poll_votes" USING btree ("vote_key");
  CREATE INDEX IF NOT EXISTS "poll_votes_updated_at_idx" ON "poll_votes" USING btree ("updated_at");
  CREATE INDEX IF NOT EXISTS "poll_votes_created_at_idx" ON "poll_votes" USING btree ("created_at");
  CREATE UNIQUE INDEX IF NOT EXISTS "past_categories_title_idx" ON "past_categories" USING btree ("title");
  CREATE UNIQUE INDEX IF NOT EXISTS "past_categories_slug_idx" ON "past_categories" USING btree ("slug");
  CREATE INDEX IF NOT EXISTS "past_categories_updated_at_idx" ON "past_categories" USING btree ("updated_at");
  CREATE INDEX IF NOT EXISTS "past_categories_created_at_idx" ON "past_categories" USING btree ("created_at");
  CREATE UNIQUE INDEX IF NOT EXISTS "notification_prefs_user_idx" ON "notification_prefs" USING btree ("user_id");
  CREATE INDEX IF NOT EXISTS "notification_prefs_updated_at_idx" ON "notification_prefs" USING btree ("updated_at");
  CREATE INDEX IF NOT EXISTS "notification_prefs_created_at_idx" ON "notification_prefs" USING btree ("created_at");
  CREATE INDEX IF NOT EXISTS "contact_messages_subject_idx" ON "contact_messages" USING btree ("subject");
  CREATE INDEX IF NOT EXISTS "contact_messages_user_idx" ON "contact_messages" USING btree ("user_id");
  CREATE INDEX IF NOT EXISTS "contact_messages_status_idx" ON "contact_messages" USING btree ("status");
  CREATE INDEX IF NOT EXISTS "contact_messages_updated_at_idx" ON "contact_messages" USING btree ("updated_at");
  CREATE INDEX IF NOT EXISTS "contact_messages_created_at_idx" ON "contact_messages" USING btree ("created_at");
  CREATE UNIQUE INDEX IF NOT EXISTS "teams_name_idx" ON "teams" USING btree ("name");
  CREATE INDEX IF NOT EXISTS "teams_logo_idx" ON "teams" USING btree ("logo_id");
  CREATE INDEX IF NOT EXISTS "teams_api_team_id_idx" ON "teams" USING btree ("api_team_id");
  CREATE INDEX IF NOT EXISTS "teams_owner_idx" ON "teams" USING btree ("owner_id");
  CREATE INDEX IF NOT EXISTS "teams_updated_at_idx" ON "teams" USING btree ("updated_at");
  CREATE INDEX IF NOT EXISTS "teams_created_at_idx" ON "teams" USING btree ("created_at");
  CREATE INDEX IF NOT EXISTS "squad_players_name_idx" ON "squad_players" USING btree ("name");
  CREATE INDEX IF NOT EXISTS "squad_players_team_idx" ON "squad_players" USING btree ("team_id");
  CREATE INDEX IF NOT EXISTS "squad_players_api_player_id_idx" ON "squad_players" USING btree ("api_player_id");
  CREATE INDEX IF NOT EXISTS "squad_players_updated_at_idx" ON "squad_players" USING btree ("updated_at");
  CREATE INDEX IF NOT EXISTS "squad_players_created_at_idx" ON "squad_players" USING btree ("created_at");
  CREATE INDEX IF NOT EXISTS "lineups_starting_order_idx" ON "lineups_starting" USING btree ("_order");
  CREATE INDEX IF NOT EXISTS "lineups_starting_parent_id_idx" ON "lineups_starting" USING btree ("_parent_id");
  CREATE INDEX IF NOT EXISTS "lineups_starting_player_idx" ON "lineups_starting" USING btree ("player_id");
  CREATE INDEX IF NOT EXISTS "lineups_substitutes_order_idx" ON "lineups_substitutes" USING btree ("_order");
  CREATE INDEX IF NOT EXISTS "lineups_substitutes_parent_id_idx" ON "lineups_substitutes" USING btree ("_parent_id");
  CREATE INDEX IF NOT EXISTS "lineups_substitutes_player_idx" ON "lineups_substitutes" USING btree ("player_id");
  CREATE INDEX IF NOT EXISTS "lineups_match_idx" ON "lineups" USING btree ("match_id");
  CREATE INDEX IF NOT EXISTS "lineups_updated_at_idx" ON "lineups" USING btree ("updated_at");
  CREATE INDEX IF NOT EXISTS "lineups_created_at_idx" ON "lineups" USING btree ("created_at");
  CREATE UNIQUE INDEX IF NOT EXISTS "referees_name_idx" ON "referees" USING btree ("name");
  CREATE INDEX IF NOT EXISTS "referees_updated_at_idx" ON "referees" USING btree ("updated_at");
  CREATE INDEX IF NOT EXISTS "referees_created_at_idx" ON "referees" USING btree ("created_at");
  CREATE INDEX IF NOT EXISTS "payload_locked_documents_global_slug_idx" ON "payload_locked_documents" USING btree ("global_slug");
  CREATE INDEX IF NOT EXISTS "payload_locked_documents_updated_at_idx" ON "payload_locked_documents" USING btree ("updated_at");
  CREATE INDEX IF NOT EXISTS "payload_locked_documents_created_at_idx" ON "payload_locked_documents" USING btree ("created_at");
  CREATE INDEX IF NOT EXISTS "payload_locked_documents_rels_order_idx" ON "payload_locked_documents_rels" USING btree ("order");
  CREATE INDEX IF NOT EXISTS "payload_locked_documents_rels_parent_idx" ON "payload_locked_documents_rels" USING btree ("parent_id");
  CREATE INDEX IF NOT EXISTS "payload_locked_documents_rels_path_idx" ON "payload_locked_documents_rels" USING btree ("path");
  CREATE INDEX IF NOT EXISTS "payload_locked_documents_rels_users_id_idx" ON "payload_locked_documents_rels" USING btree ("users_id");
  CREATE INDEX IF NOT EXISTS "payload_locked_documents_rels_media_id_idx" ON "payload_locked_documents_rels" USING btree ("media_id");
  CREATE INDEX IF NOT EXISTS "payload_locked_documents_rels_categories_id_idx" ON "payload_locked_documents_rels" USING btree ("categories_id");
  CREATE INDEX IF NOT EXISTS "payload_locked_documents_rels_articles_id_idx" ON "payload_locked_documents_rels" USING btree ("articles_id");
  CREATE INDEX IF NOT EXISTS "payload_locked_documents_rels_ads_id_idx" ON "payload_locked_documents_rels" USING btree ("ads_id");
  CREATE INDEX IF NOT EXISTS "payload_locked_documents_rels_match_events_id_idx" ON "payload_locked_documents_rels" USING btree ("match_events_id");
  CREATE INDEX IF NOT EXISTS "payload_locked_documents_rels_stadiums_id_idx" ON "payload_locked_documents_rels" USING btree ("stadiums_id");
  CREATE INDEX IF NOT EXISTS "payload_locked_documents_rels_ticket_platforms_id_idx" ON "payload_locked_documents_rels" USING btree ("ticket_platforms_id");
  CREATE INDEX IF NOT EXISTS "payload_locked_documents_rels_jersey_brands_id_idx" ON "payload_locked_documents_rels" USING btree ("jersey_brands_id");
  CREATE INDEX IF NOT EXISTS "payload_locked_documents_rels_jerseys_id_idx" ON "payload_locked_documents_rels" USING btree ("jerseys_id");
  CREATE INDEX IF NOT EXISTS "payload_locked_documents_rels_offers_id_idx" ON "payload_locked_documents_rels" USING btree ("offers_id");
  CREATE INDEX IF NOT EXISTS "payload_locked_documents_rels_subscribers_id_idx" ON "payload_locked_documents_rels" USING btree ("subscribers_id");
  CREATE INDEX IF NOT EXISTS "payload_locked_documents_rels_comments_id_idx" ON "payload_locked_documents_rels" USING btree ("comments_id");
  CREATE INDEX IF NOT EXISTS "payload_locked_documents_rels_newsletters_id_idx" ON "payload_locked_documents_rels" USING btree ("newsletters_id");
  CREATE INDEX IF NOT EXISTS "payload_locked_documents_rels_sports_id_idx" ON "payload_locked_documents_rels" USING btree ("sports_id");
  CREATE INDEX IF NOT EXISTS "payload_locked_documents_rels_competitions_id_idx" ON "payload_locked_documents_rels" USING btree ("competitions_id");
  CREATE INDEX IF NOT EXISTS "payload_locked_documents_rels_matches_id_idx" ON "payload_locked_documents_rels" USING btree ("matches_id");
  CREATE INDEX IF NOT EXISTS "payload_locked_documents_rels_fetch_windows_id_idx" ON "payload_locked_documents_rels" USING btree ("fetch_windows_id");
  CREATE INDEX IF NOT EXISTS "payload_locked_documents_rels_live_entries_id_idx" ON "payload_locked_documents_rels" USING btree ("live_entries_id");
  CREATE INDEX IF NOT EXISTS "payload_locked_documents_rels_gate_reports_id_idx" ON "payload_locked_documents_rels" USING btree ("gate_reports_id");
  CREATE INDEX IF NOT EXISTS "payload_locked_documents_rels_visuals_id_idx" ON "payload_locked_documents_rels" USING btree ("visuals_id");
  CREATE INDEX IF NOT EXISTS "payload_locked_documents_rels_page_views_id_idx" ON "payload_locked_documents_rels" USING btree ("page_views_id");
  CREATE INDEX IF NOT EXISTS "payload_locked_documents_rels_tags_id_idx" ON "payload_locked_documents_rels" USING btree ("tags_id");
  CREATE INDEX IF NOT EXISTS "payload_locked_documents_rels_startup_niches_id_idx" ON "payload_locked_documents_rels" USING btree ("startup_niches_id");
  CREATE INDEX IF NOT EXISTS "payload_locked_documents_rels_startup_raises_id_idx" ON "payload_locked_documents_rels" USING btree ("startup_raises_id");
  CREATE INDEX IF NOT EXISTS "payload_locked_documents_rels_quiz_orgs_id_idx" ON "payload_locked_documents_rels" USING btree ("quiz_orgs_id");
  CREATE INDEX IF NOT EXISTS "payload_locked_documents_rels_quiz_series_id_idx" ON "payload_locked_documents_rels" USING btree ("quiz_series_id");
  CREATE INDEX IF NOT EXISTS "payload_locked_documents_rels_quizzes_id_idx" ON "payload_locked_documents_rels" USING btree ("quizzes_id");
  CREATE INDEX IF NOT EXISTS "payload_locked_documents_rels_quiz_players_id_idx" ON "payload_locked_documents_rels" USING btree ("quiz_players_id");
  CREATE INDEX IF NOT EXISTS "payload_locked_documents_rels_quiz_attempts_id_idx" ON "payload_locked_documents_rels" USING btree ("quiz_attempts_id");
  CREATE INDEX IF NOT EXISTS "payload_locked_documents_rels_quiz_groups_id_idx" ON "payload_locked_documents_rels" USING btree ("quiz_groups_id");
  CREATE INDEX IF NOT EXISTS "payload_locked_documents_rels_quiz_challenges_id_idx" ON "payload_locked_documents_rels" USING btree ("quiz_challenges_id");
  CREATE INDEX IF NOT EXISTS "payload_locked_documents_rels_quiz_payouts_id_idx" ON "payload_locked_documents_rels" USING btree ("quiz_payouts_id");
  CREATE INDEX IF NOT EXISTS "payload_locked_documents_rels_quiz_themes_id_idx" ON "payload_locked_documents_rels" USING btree ("quiz_themes_id");
  CREATE INDEX IF NOT EXISTS "payload_locked_documents_rels_quiz_questions_id_idx" ON "payload_locked_documents_rels" USING btree ("quiz_questions_id");
  CREATE INDEX IF NOT EXISTS "payload_locked_documents_rels_quiz_feedback_id_idx" ON "payload_locked_documents_rels" USING btree ("quiz_feedback_id");
  CREATE INDEX IF NOT EXISTS "payload_locked_documents_rels_job_niches_id_idx" ON "payload_locked_documents_rels" USING btree ("job_niches_id");
  CREATE INDEX IF NOT EXISTS "payload_locked_documents_rels_jobs_id_idx" ON "payload_locked_documents_rels" USING btree ("jobs_id");
  CREATE INDEX IF NOT EXISTS "payload_locked_documents_rels_events_id_idx" ON "payload_locked_documents_rels" USING btree ("events_id");
  CREATE INDEX IF NOT EXISTS "payload_locked_documents_rels_polls_id_idx" ON "payload_locked_documents_rels" USING btree ("polls_id");
  CREATE INDEX IF NOT EXISTS "payload_locked_documents_rels_poll_votes_id_idx" ON "payload_locked_documents_rels" USING btree ("poll_votes_id");
  CREATE INDEX IF NOT EXISTS "payload_locked_documents_rels_past_categories_id_idx" ON "payload_locked_documents_rels" USING btree ("past_categories_id");
  CREATE INDEX IF NOT EXISTS "payload_locked_documents_rels_notification_prefs_id_idx" ON "payload_locked_documents_rels" USING btree ("notification_prefs_id");
  CREATE INDEX IF NOT EXISTS "payload_locked_documents_rels_contact_messages_id_idx" ON "payload_locked_documents_rels" USING btree ("contact_messages_id");
  CREATE INDEX IF NOT EXISTS "payload_locked_documents_rels_teams_id_idx" ON "payload_locked_documents_rels" USING btree ("teams_id");
  CREATE INDEX IF NOT EXISTS "payload_locked_documents_rels_squad_players_id_idx" ON "payload_locked_documents_rels" USING btree ("squad_players_id");
  CREATE INDEX IF NOT EXISTS "payload_locked_documents_rels_lineups_id_idx" ON "payload_locked_documents_rels" USING btree ("lineups_id");
  CREATE INDEX IF NOT EXISTS "payload_locked_documents_rels_referees_id_idx" ON "payload_locked_documents_rels" USING btree ("referees_id");
  CREATE INDEX IF NOT EXISTS "payload_preferences_key_idx" ON "payload_preferences" USING btree ("key");
  CREATE INDEX IF NOT EXISTS "payload_preferences_updated_at_idx" ON "payload_preferences" USING btree ("updated_at");
  CREATE INDEX IF NOT EXISTS "payload_preferences_created_at_idx" ON "payload_preferences" USING btree ("created_at");
  CREATE INDEX IF NOT EXISTS "payload_preferences_rels_order_idx" ON "payload_preferences_rels" USING btree ("order");
  CREATE INDEX IF NOT EXISTS "payload_preferences_rels_parent_idx" ON "payload_preferences_rels" USING btree ("parent_id");
  CREATE INDEX IF NOT EXISTS "payload_preferences_rels_path_idx" ON "payload_preferences_rels" USING btree ("path");
  CREATE INDEX IF NOT EXISTS "payload_preferences_rels_users_id_idx" ON "payload_preferences_rels" USING btree ("users_id");
  CREATE INDEX IF NOT EXISTS "payload_migrations_updated_at_idx" ON "payload_migrations" USING btree ("updated_at");
  CREATE INDEX IF NOT EXISTS "payload_migrations_created_at_idx" ON "payload_migrations" USING btree ("created_at");
  CREATE INDEX IF NOT EXISTS "ticker_settings_items_order_idx" ON "ticker_settings_items" USING btree ("_order");
  CREATE INDEX IF NOT EXISTS "ticker_settings_items_parent_id_idx" ON "ticker_settings_items" USING btree ("_parent_id");
  CREATE INDEX IF NOT EXISTS "ticker_settings_items_article_idx" ON "ticker_settings_items" USING btree ("article_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "users" CASCADE;
  DROP TABLE "media" CASCADE;
  DROP TABLE "categories" CASCADE;
  DROP TABLE "categories_rels" CASCADE;
  DROP TABLE "articles_slug_history" CASCADE;
  DROP TABLE "articles_sources" CASCADE;
  DROP TABLE "articles_corrections" CASCADE;
  DROP TABLE "articles" CASCADE;
  DROP TABLE "articles_rels" CASCADE;
  DROP TABLE "ads" CASCADE;
  DROP TABLE "match_events" CASCADE;
  DROP TABLE "stadiums" CASCADE;
  DROP TABLE "ticket_platforms" CASCADE;
  DROP TABLE "jersey_brands" CASCADE;
  DROP TABLE "jerseys" CASCADE;
  DROP TABLE "offers" CASCADE;
  DROP TABLE "subscribers" CASCADE;
  DROP TABLE "comments" CASCADE;
  DROP TABLE "newsletters_events" CASCADE;
  DROP TABLE "newsletters_jobs" CASCADE;
  DROP TABLE "newsletters_bottom_banners" CASCADE;
  DROP TABLE "newsletters" CASCADE;
  DROP TABLE "newsletters_rels" CASCADE;
  DROP TABLE "sports" CASCADE;
  DROP TABLE "competitions" CASCADE;
  DROP TABLE "matches_tickets" CASCADE;
  DROP TABLE "matches_events" CASCADE;
  DROP TABLE "matches_officials" CASCADE;
  DROP TABLE "matches" CASCADE;
  DROP TABLE "fetch_windows_days" CASCADE;
  DROP TABLE "fetch_windows" CASCADE;
  DROP TABLE "live_entries" CASCADE;
  DROP TABLE "gate_reports" CASCADE;
  DROP TABLE "visuals_points" CASCADE;
  DROP TABLE "visuals_timeline" CASCADE;
  DROP TABLE "visuals" CASCADE;
  DROP TABLE "page_views" CASCADE;
  DROP TABLE "tags" CASCADE;
  DROP TABLE "startup_niches" CASCADE;
  DROP TABLE "startup_raises_investors" CASCADE;
  DROP TABLE "startup_raises" CASCADE;
  DROP TABLE "quiz_orgs" CASCADE;
  DROP TABLE "quiz_orgs_rels" CASCADE;
  DROP TABLE "quiz_series_prizes" CASCADE;
  DROP TABLE "quiz_series" CASCADE;
  DROP TABLE "quizzes_questions_options" CASCADE;
  DROP TABLE "quizzes_questions" CASCADE;
  DROP TABLE "quizzes_prizes" CASCADE;
  DROP TABLE "quizzes" CASCADE;
  DROP TABLE "quizzes_rels" CASCADE;
  DROP TABLE "quiz_players" CASCADE;
  DROP TABLE "quiz_attempts_answers" CASCADE;
  DROP TABLE "quiz_attempts" CASCADE;
  DROP TABLE "quiz_groups" CASCADE;
  DROP TABLE "quiz_groups_rels" CASCADE;
  DROP TABLE "quiz_challenges" CASCADE;
  DROP TABLE "quiz_challenges_rels" CASCADE;
  DROP TABLE "quiz_payouts" CASCADE;
  DROP TABLE "quiz_themes" CASCADE;
  DROP TABLE "quiz_questions_options" CASCADE;
  DROP TABLE "quiz_questions" CASCADE;
  DROP TABLE "quiz_questions_rels" CASCADE;
  DROP TABLE "quiz_feedback" CASCADE;
  DROP TABLE "job_niches" CASCADE;
  DROP TABLE "jobs_responsibilities" CASCADE;
  DROP TABLE "jobs_requirements" CASCADE;
  DROP TABLE "jobs" CASCADE;
  DROP TABLE "events" CASCADE;
  DROP TABLE "polls_questions_options" CASCADE;
  DROP TABLE "polls_questions" CASCADE;
  DROP TABLE "polls" CASCADE;
  DROP TABLE "poll_votes" CASCADE;
  DROP TABLE "past_categories" CASCADE;
  DROP TABLE "notification_prefs" CASCADE;
  DROP TABLE "contact_messages" CASCADE;
  DROP TABLE "teams" CASCADE;
  DROP TABLE "squad_players" CASCADE;
  DROP TABLE "lineups_starting" CASCADE;
  DROP TABLE "lineups_substitutes" CASCADE;
  DROP TABLE "lineups" CASCADE;
  DROP TABLE "referees" CASCADE;
  DROP TABLE "payload_locked_documents" CASCADE;
  DROP TABLE "payload_locked_documents_rels" CASCADE;
  DROP TABLE "payload_preferences" CASCADE;
  DROP TABLE "payload_preferences_rels" CASCADE;
  DROP TABLE "payload_migrations" CASCADE;
  DROP TABLE "livescore_settings" CASCADE;
  DROP TABLE "analytics_settings" CASCADE;
  DROP TABLE "ticker_settings_items" CASCADE;
  DROP TABLE "ticker_settings" CASCADE;`)
}
